import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import api, { errorMessage } from '../api';
import { useAuth } from '../AuthContext.jsx';
import { SKILL_LEVELS, SPORTS, capitalize } from '../utils';

// READ, UPDATE and DELETE for the logged-in user's own account.
export default function Profile() {
  const { user, setUser, logout } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({
    name: user.name,
    city: user.city || '',
    skillLevel: user.skillLevel,
    sports: user.sports || [],
    password: '',
  });
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  const toggleSport = (s) =>
    setForm({ ...form, sports: form.sports.includes(s) ? form.sports.filter((x) => x !== s) : [...form.sports, s] });

  async function handleSave(e) {
    e.preventDefault();
    setMessage('');
    setError('');
    try {
      const body = { ...form };
      if (!body.password) delete body.password; // only send a password if it's being changed
      const { data } = await api.put('/users/me', body);
      setUser(data);
      setForm({ ...form, password: '' });
      setMessage('Profile saved');
    } catch (err) {
      setError(errorMessage(err));
    }
  }

  async function handleDelete() {
    if (!window.confirm('Delete your account? Games you host will be deleted too. This cannot be undone.')) return;
    try {
      await api.delete('/users/me');
      logout();
      navigate('/');
    } catch (err) {
      setError(errorMessage(err));
    }
  }

  return (
    <div className="narrow">
      <h1>My profile</h1>
      <p className="muted">{user.email} · member since {new Date(user.createdAt).toLocaleDateString()}</p>

      <form className="card form" onSubmit={handleSave}>
        <div className="grid-2">
          <label>
            Name
            <input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required />
          </label>
          <label>
            City
            <input value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })} />
          </label>
        </div>
        <label>
          Skill level
          <select value={form.skillLevel} onChange={(e) => setForm({ ...form, skillLevel: e.target.value })}>
            {SKILL_LEVELS.map((s) => <option key={s} value={s}>{capitalize(s)}</option>)}
          </select>
        </label>
        <div>
          <span className="label">Sports I play</span>
          <div className="chips">
            {Object.entries(SPORTS).map(([key, s]) => (
              <button type="button" key={key} className={`chip ${form.sports.includes(key) ? 'on' : ''}`} onClick={() => toggleSport(key)}>
                {s.emoji} {s.label}
              </button>
            ))}
          </div>
        </div>
        <label>
          <span>New password <span className="muted">(leave blank to keep the current one)</span></span>
          <input type="password" minLength={6} value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} />
        </label>

        {message && <p className="success">{message}</p>}
        {error && <p className="error">{error}</p>}
        <div className="row">
          <button className="btn">Save changes</button>
        </div>
      </form>

      <div className="card danger-zone">
        <strong>Delete account</strong>
        <p className="muted small">Removes your account, deletes games you host and frees your spots in other games.</p>
        <button className="btn btn-danger" onClick={handleDelete}>Delete my account</button>
      </div>
    </div>
  );
}
