import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import api, { errorMessage } from '../api';
import MapPicker from '../components/MapPicker.jsx';
import { SKILL_LEVELS, SPORTS, capitalize, getUserLocation, toLocalInput } from '../utils';

// One form for both CREATE (/games/new) and UPDATE (/games/:id/edit).
export default function GameForm() {
  const { id } = useParams();
  const isEdit = Boolean(id);
  const navigate = useNavigate();

  const tomorrowEvening = new Date();
  tomorrowEvening.setDate(tomorrowEvening.getDate() + 1);
  tomorrowEvening.setHours(18, 0, 0, 0);

  const [form, setForm] = useState({
    sport: 'football',
    venueName: '',
    address: '',
    dateTime: toLocalInput(tomorrowEvening),
    durationMins: 60,
    totalSpots: 10,
    skillLevel: 'any',
    costPerHead: 0,
    notes: '',
  });
  const [pin, setPin] = useState(null); // { lat, lng } of the venue
  const [center, setCenter] = useState(null); // where the picker map starts
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (isEdit) {
      // Load the existing game into the form.
      api
        .get(`/games/${id}`)
        .then(({ data: g }) => {
          setForm({
            sport: g.sport,
            venueName: g.venueName,
            address: g.address || '',
            dateTime: toLocalInput(g.dateTime),
            durationMins: g.durationMins,
            totalSpots: g.totalSpots,
            skillLevel: g.skillLevel,
            costPerHead: g.costPerHead,
            notes: g.notes || '',
          });
          const p = { lat: g.location.coordinates[1], lng: g.location.coordinates[0] };
          setPin(p);
          setCenter(p);
        })
        .catch((err) => setError(errorMessage(err)));
    } else {
      api
        .get('/config')
        .then((res) => getUserLocation(res.data.center))
        .catch(() => getUserLocation({ lat: 12.9716, lng: 77.5946 }))
        .then((loc) => setCenter({ lat: loc.lat, lng: loc.lng }));
    }
  }, [id, isEdit]);

  const set = (key) => (e) => setForm({ ...form, [key]: e.target.value });

  async function handleSubmit(e) {
    e.preventDefault();
    if (!pin) return setError('Click on the map to mark where the game is');
    setSaving(true);
    setError('');
    const body = {
      ...form,
      dateTime: new Date(form.dateTime).toISOString(), // local time -> UTC for the server
      durationMins: Number(form.durationMins),
      totalSpots: Number(form.totalSpots),
      costPerHead: Number(form.costPerHead),
      lat: pin.lat,
      lng: pin.lng,
    };
    try {
      const { data } = isEdit ? await api.put(`/games/${id}`, body) : await api.post('/games', body);
      navigate(`/games/${data._id}`);
    } catch (err) {
      setError(errorMessage(err));
      setSaving(false);
    }
  }

  return (
    <div className="narrow">
      <h1>{isEdit ? 'Edit game' : 'Host a game'}</h1>
      <form className="card form" onSubmit={handleSubmit}>
        <div className="grid-2">
          <label>
            Sport
            <select value={form.sport} onChange={set('sport')}>
              {Object.entries(SPORTS).map(([key, s]) => (
                <option key={key} value={key}>{s.emoji} {s.label}</option>
              ))}
            </select>
          </label>
          <label>
            Date & time
            <input type="datetime-local" value={form.dateTime} onChange={set('dateTime')} required />
          </label>
        </div>

        <label>
          Venue name
          <input value={form.venueName} onChange={set('venueName')} placeholder="e.g. Greenfield Turf" required maxLength={80} />
        </label>
        <label>
          <span>Address / landmark <span className="muted">(optional)</span></span>
          <input value={form.address} onChange={set('address')} placeholder="e.g. Behind the metro station" maxLength={160} />
        </label>

        <div>
          <span className="label">Venue on the map</span>
          {center ? (
            <MapPicker value={pin} center={center} sport={form.sport} onChange={setPin} />
          ) : (
            <div className="map map-picker map-loading">Loading map…</div>
          )}
        </div>

        <div className="grid-2">
          <label>
            Total players (including you)
            <input type="number" min="2" max="50" value={form.totalSpots} onChange={set('totalSpots')} required />
          </label>
          <label>
            Duration (minutes)
            <input type="number" min="15" max="480" step="15" value={form.durationMins} onChange={set('durationMins')} />
          </label>
          <label>
            Skill level
            <select value={form.skillLevel} onChange={set('skillLevel')}>
              <option value="any">Any level</option>
              {SKILL_LEVELS.map((s) => <option key={s} value={s}>{capitalize(s)}</option>)}
            </select>
          </label>
          <label>
            Cost per head (₹)
            <input type="number" min="0" max="5000" value={form.costPerHead} onChange={set('costPerHead')} />
          </label>
        </div>

        <label>
          <span>Notes <span className="muted">(optional)</span></span>
          <textarea rows="3" value={form.notes} onChange={set('notes')} maxLength={300} placeholder="Bring a ball, bibs provided, etc." />
        </label>

        {error && <p className="error">{error}</p>}
        <div className="row">
          <button className="btn" disabled={saving}>{saving ? 'Saving…' : isEdit ? 'Save changes' : 'Create game'}</button>
          <button type="button" className="btn btn-ghost" onClick={() => navigate(-1)}>Cancel</button>
        </div>
      </form>
    </div>
  );
}
