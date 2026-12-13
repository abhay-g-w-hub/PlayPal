import { Link } from 'react-router-dom';
import { capitalize, distanceKm, formatDistance, formatWhen, sportLabel, toLatLng } from '../utils';

// One game in a list. `from` (optional) = user's location, to show distance.
export default function GameCard({ game, from, highlight, onHover }) {
  const [lat, lng] = toLatLng(game);
  const joined = game.totalSpots - game.spotsLeft;

  return (
    <Link
      to={`/games/${game._id}`}
      className={`card game-card ${highlight ? 'highlight' : ''}`}
      onMouseEnter={() => onHover?.(game._id)}
      onMouseLeave={() => onHover?.(null)}
    >
      <div className="game-card-top">
        <strong>{sportLabel(game.sport)}</strong>
        <span className={`badge ${game.status === 'full' ? 'badge-full' : 'badge-open'}`}>
          {game.status === 'full' ? 'Full' : `${game.spotsLeft} spot${game.spotsLeft === 1 ? '' : 's'} left`}
        </span>
      </div>
      <div className="game-card-venue">{game.venueName}</div>
      <div className="muted small">
        🕒 {formatWhen(game.dateTime)}
        {from && <> · 📍 {formatDistance(distanceKm(from, { lat, lng }))}</>}
      </div>
      <div className="spots-bar">
        <div style={{ width: `${(joined / game.totalSpots) * 100}%` }} />
      </div>
      <div className="muted small">
        {joined}/{game.totalSpots} players · {capitalize(game.skillLevel)} ·{' '}
        {game.costPerHead ? `₹${game.costPerHead}/head` : 'Free'}
        {game.host?.name && <> · Host: {game.host.name}</>}
      </div>
    </Link>
  );
}
