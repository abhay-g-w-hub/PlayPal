import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api, { errorMessage } from '../api';
import { useAuth } from '../AuthContext.jsx';
import GameCard from '../components/GameCard.jsx';

export default function MyGames() {
  const { user } = useAuth();
  const [games, setGames] = useState(null);
  const [tab, setTab] = useState('upcoming');
  const [error, setError] = useState('');

  useEffect(() => {
    api
      .get('/games/mine')
      .then((res) => setGames(res.data))
      .catch((err) => setError(errorMessage(err)));
  }, []);

  if (error) return <p className="error center">{error}</p>;
  if (!games) return <p className="center muted">Loading…</p>;

  const now = new Date();
  const upcoming = games.filter((g) => new Date(g.dateTime) >= now);
  const past = games.filter((g) => new Date(g.dateTime) < now).reverse(); // most recent first
  const shown = tab === 'upcoming' ? upcoming : past;
  const hostingCount = upcoming.filter((g) => g.host?._id === user._id).length;

  return (
    <div className="narrow">
      <h1>My Games</h1>
      <p className="muted">
        {upcoming.length} upcoming · hosting {hostingCount} · {past.length} played
      </p>

      <div className="tabs">
        <button className={tab === 'upcoming' ? 'active' : ''} onClick={() => setTab('upcoming')}>
          Upcoming ({upcoming.length})
        </button>
        <button className={tab === 'past' ? 'active' : ''} onClick={() => setTab('past')}>
          Past ({past.length})
        </button>
      </div>

      {shown.length === 0 ? (
        <div className="card empty">
          {tab === 'upcoming' ? (
            <>No upcoming games. <Link to="/">Find one nearby</Link> or <Link to="/games/new">host your own</Link>.</>
          ) : (
            'No past games yet.'
          )}
        </div>
      ) : (
        <div className="stack">
          {shown.map((g) => (
            <div key={g._id} className="my-game">
              {g.host?._id === user._id && <span className="tag">You're hosting</span>}
              <GameCard game={g} />
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
