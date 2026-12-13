import { Link, NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../AuthContext.jsx';

export default function Navbar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  return (
    <header className="navbar">
      <Link to="/" className="brand">
        ⚽ Play<span>Pal</span>
      </Link>
      <nav>
        <NavLink to="/" end>Explore</NavLink>
        {user ? (
          <>
            <NavLink to="/my-games">My Games</NavLink>
            <NavLink to="/profile">{user.name.split(' ')[0]}</NavLink>
            <Link to="/games/new" className="btn btn-small">+ Host a game</Link>
            <button
              className="btn btn-small btn-ghost"
              onClick={() => {
                logout();
                navigate('/');
              }}
            >
              Log out
            </button>
          </>
        ) : (
          <>
            <NavLink to="/login">Log in</NavLink>
            <Link to="/register" className="btn btn-small">Sign up</Link>
          </>
        )}
      </nav>
    </header>
  );
}
