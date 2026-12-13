import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { MapContainer, Marker, TileLayer } from 'react-leaflet';
import api, { errorMessage } from '../api';
import { useAuth } from '../AuthContext.jsx';
import { capitalize, formatWhen, sportIcon, sportLabel, toLatLng } from '../utils';

export default function GameDetails() {
  const { id } = useParams();
  const { user } = useAuth();
  const navigate = useNavigate();
  const [game, setGame] = useState(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const load = () =>
    api
      .get(`/games/${id}`)
      .then((res) => setGame(res.data))
      .catch((err) => setError(errorMessage(err)));

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  // Join / leave / delete all follow the same pattern: call the API, then reload.
  async function act(request) {
    setBusy(true);
    setError('');
    try {
      await request();
      await load();
    } catch (err) {
      setError(errorMessage(err));
      await load(); // e.g. someone else took the last spot - show the latest state
    }
    setBusy(false);
  }

  async function handleDelete() {
    if (!window.confirm('Delete this game? Everyone who joined will lose their spot.')) return;
    try {
      await api.delete(`/games/${id}`);
      navigate('/my-games');
    } catch (err) {
      setError(errorMessage(err));
    }
  }

  if (!game) return error ? <p className="error center">{error}</p> : <p className="center muted">Loading…</p>;

  const isHost = user && game.host?._id === user._id;
  const hasJoined = user && game.players.some((p) => p._id === user._id);
  const isPast = new Date(game.dateTime) < new Date();
  const joined = game.totalSpots - game.spotsLeft;

  return (
    <div className="details">
      <div>
        <Link to="/" className="muted small">← Back to explore</Link>
        <h1>{sportLabel(game.sport)} at {game.venueName}</h1>
        <p className="muted">
          Hosted by <strong>{game.host?.name || 'a deleted user'}</strong>
          {isPast && ' · This game has finished'}
        </p>

        <div className="card facts">
          <div><span>🕒 When</span>{formatWhen(game.dateTime)} ({game.durationMins} min)</div>
          <div><span>📍 Where</span>{game.venueName}{game.address && ` - ${game.address}`}</div>
          <div><span>🎯 Level</span>{capitalize(game.skillLevel)}</div>
          <div><span>💰 Cost</span>{game.costPerHead ? `₹${game.costPerHead} per head` : 'Free'}</div>
          <div>
            <span>👥 Players</span>
            <div>
              {joined}/{game.totalSpots}
              <span className={`badge ${game.status === 'full' ? 'badge-full' : 'badge-open'}`}>
                {game.status === 'full' ? 'Full' : `${game.spotsLeft} left`}
              </span>
            </div>
          </div>
          {game.notes && <div><span>📝 Notes</span>{game.notes}</div>}
        </div>

        {error && <p className="error">{error}</p>}

        {/* Action buttons depend on who is looking at the game */}
        <div className="row">
          {!user && !isPast && <Link to="/login" className="btn">Log in to join</Link>}
          {user && !isHost && !hasJoined && !isPast && (
            <button className="btn" disabled={busy || game.status === 'full'} onClick={() => act(() => api.post(`/games/${id}/join`))}>
              {game.status === 'full' ? 'Game is full' : busy ? 'Joining…' : 'Join game'}
            </button>
          )}
          {user && !isHost && hasJoined && !isPast && (
            <button className="btn btn-ghost" disabled={busy} onClick={() => act(() => api.post(`/games/${id}/leave`))}>
              {busy ? 'Leaving…' : 'Leave game'}
            </button>
          )}
          {isHost && (
            <>
              {!isPast && <Link to={`/games/${id}/edit`} className="btn">Edit game</Link>}
              <button className="btn btn-danger" onClick={handleDelete}>Delete game</button>
            </>
          )}
        </div>
        {hasJoined && !isHost && !isPast && <p className="success">✅ You're in! See you on the field.</p>}

        <h2>Players ({joined})</h2>
        <ul className="players">
          {game.players.map((p) => (
            <li key={p._id}>
              <span className="avatar">{p.name.charAt(0)}</span>
              <div>
                <strong>{p.name}</strong>
                {p._id === game.host?._id && <span className="badge badge-open">Host</span>}
                <div className="muted small">{capitalize(p.skillLevel)}</div>
              </div>
            </li>
          ))}
        </ul>
      </div>

      <MapContainer center={toLatLng(game)} zoom={15} className="map map-details">
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
          url="https://tile.openstreetmap.org/{z}/{x}/{y}.png"
        />
        <Marker position={toLatLng(game)} icon={sportIcon(game.sport, game.status === 'full')} />
      </MapContainer>
    </div>
  );
}
