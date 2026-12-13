import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Circle, MapContainer, Marker, Popup, TileLayer, useMap } from 'react-leaflet';
import api, { errorMessage } from '../api';
import GameCard from '../components/GameCard.jsx';
import { SKILL_LEVELS, SPORTS, capitalize, formatWhen, sportIcon, sportLabel, toLatLng, youIcon } from '../utils';
import { getUserLocation } from '../utils';
import { useAuth } from '../AuthContext.jsx';

// Re-centres the map when the user's location is found.
function Recenter({ center }) {
  const map = useMap();
  useEffect(() => {
    map.setView([center.lat, center.lng]);
  }, [center, map]);
  return null;
}

// Converts the "When" filter into a from/to date range (in the user's own time zone).
function dateRange(when) {
  const start = new Date();
  start.setHours(0, 0, 0, 0);
  if (when === 'today' || when === 'tomorrow') {
    if (when === 'tomorrow') start.setDate(start.getDate() + 1);
    const end = new Date(start);
    end.setDate(end.getDate() + 1);
    return { from: (when === 'today' ? new Date() : start).toISOString(), to: end.toISOString() };
  }
  if (when === 'week') {
    const end = new Date(start);
    end.setDate(end.getDate() + 7);
    return { to: end.toISOString() };
  }
  return {};
}

export default function Explore() {
  const { user } = useAuth();
  const [center, setCenter] = useState(null); // where the search is centred
  const [approximate, setApproximate] = useState(false);
  const [filters, setFilters] = useState({ sport: '', skillLevel: '', when: 'any', radiusKm: '10', openOnly: false });
  const [games, setGames] = useState([]);
  const [hovered, setHovered] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  // 1. Find the user's location (or the default city centre).
  useEffect(() => {
    api
      .get('/config')
      .then((res) => getUserLocation(res.data.center))
      .catch(() => getUserLocation({ lat: 12.9716, lng: 77.5946 }))
      .then((loc) => {
        setCenter({ lat: loc.lat, lng: loc.lng });
        setApproximate(loc.approximate);
      });
  }, []);

  // 2. Fetch nearby games whenever the location or filters change.
  useEffect(() => {
    if (!center) return;
    setLoading(true);
    const params = {
      lat: center.lat,
      lng: center.lng,
      radiusKm: filters.radiusKm,
      ...(filters.sport && { sport: filters.sport }),
      ...(filters.skillLevel && { skillLevel: filters.skillLevel }),
      ...(filters.openOnly && { openOnly: 'true' }),
      ...dateRange(filters.when),
    };
    api
      .get('/games', { params })
      .then((res) => {
        setGames(res.data);
        setError('');
      })
      .catch((err) => setError(errorMessage(err)))
      .finally(() => setLoading(false));
  }, [center, filters]);

  const set = (key) => (e) =>
    setFilters({ ...filters, [key]: e.target.type === 'checkbox' ? e.target.checked : e.target.value });

  return (
    <div>
      <section className="hero">
        <div>
          <h1>Find a game near you</h1>
          <p className="muted">
            Short of players? Host a game. Free this evening? Join one.
            {approximate && ' (Showing the default city - allow location access to see games around you.)'}
          </p>
        </div>
        <Link to={user ? '/games/new' : '/login'} className="btn">+ Host a game</Link>
      </section>

      <div className="filters card">
        <select value={filters.sport} onChange={set('sport')} aria-label="Sport">
          <option value="">All sports</option>
          {Object.entries(SPORTS).map(([key, s]) => (
            <option key={key} value={key}>{s.emoji} {s.label}</option>
          ))}
        </select>
        <select value={filters.when} onChange={set('when')} aria-label="When">
          <option value="any">Any day</option>
          <option value="today">Today</option>
          <option value="tomorrow">Tomorrow</option>
          <option value="week">Next 7 days</option>
        </select>
        <select value={filters.skillLevel} onChange={set('skillLevel')} aria-label="Skill level">
          <option value="">Any skill level</option>
          {SKILL_LEVELS.map((s) => <option key={s} value={s}>{capitalize(s)}</option>)}
        </select>
        <select value={filters.radiusKm} onChange={set('radiusKm')} aria-label="Distance">
          {['2', '5', '10', '25', '50'].map((r) => <option key={r} value={r}>Within {r} km</option>)}
        </select>
        <label className="check">
          <input type="checkbox" checked={filters.openOnly} onChange={set('openOnly')} /> Only games with spots
        </label>
      </div>

      {error && <p className="error">{error}</p>}

      <div className="explore">
        <div className="map-wrap">
          {center ? (
            <MapContainer center={[center.lat, center.lng]} zoom={13} className="map">
              <TileLayer
                attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
                url="https://tile.openstreetmap.org/{z}/{x}/{y}.png"
              />
              <Recenter center={center} />
              <Marker position={[center.lat, center.lng]} icon={youIcon}>
                <Popup>{approximate ? 'City centre' : 'You are here'}</Popup>
              </Marker>
              <Circle
                center={[center.lat, center.lng]}
                radius={Number(filters.radiusKm) * 1000}
                pathOptions={{ color: '#16a34a', weight: 1, fillOpacity: 0.04 }}
              />
              {games.map((g) => (
                <Marker
                  key={g._id}
                  position={toLatLng(g)}
                  icon={sportIcon(g.sport, g.status === 'full')}
                  zIndexOffset={hovered === g._id ? 1000 : 0}
                >
                  <Popup>
                    <strong>{sportLabel(g.sport)}</strong>
                    <br />
                    {g.venueName}
                    <br />
                    {formatWhen(g.dateTime)} · {g.status === 'full' ? 'Full' : `${g.spotsLeft} spots left`}
                    <br />
                    <Link to={`/games/${g._id}`}>View game →</Link>
                  </Popup>
                </Marker>
              ))}
            </MapContainer>
          ) : (
            <div className="map map-loading">Finding your location…</div>
          )}
        </div>

        <div className="game-list">
          <h2>
            {loading ? 'Searching…' : `${games.length} game${games.length === 1 ? '' : 's'} nearby`}
          </h2>
          {!loading && games.length === 0 && (
            <div className="card empty">
              No games match these filters. Try a bigger distance, or <Link to="/games/new">host one</Link>!
            </div>
          )}
          {games.map((g) => (
            <GameCard key={g._id} game={g} from={center} highlight={hovered === g._id} onHover={setHovered} />
          ))}
        </div>
      </div>
    </div>
  );
}
