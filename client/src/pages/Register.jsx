import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { errorMessage } from '../api';
import { useAuth } from '../AuthContext.jsx';
import { SKILL_LEVELS, SPORTS, capitalize } from '../utils';

export default function Register() {
  const { register } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ name: '', email: '', password: '', city: '', skillLevel: 'beginner', sports: [] });
  const [error, setError] = useState('');

  const set = (key) => (e) => setForm({ ...form, [key]: e.target.value });
  const toggleSport = (s) =>
    setForm({ ...form, sports: form.sports.includes(s) ? form.sports.filter((x) => x !== s) : [...form.sports, s] });

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    try {
      await register(form);
      navigate('/');
    } catch (err) {
      setError(errorMessage(err));
    }
  }

  return (
    <div className="auth">
      <h1>Join PlayPal</h1>
      <form className="card form" onSubmit={handleSubmit}>
        <label>
          Name
          <input value={form.name} onChange={set('name')} required autoFocus />
        </label>
        <label>
          Email
          <input type="email" value={form.email} onChange={set('email')} required />
        </label>
        <label>
          <span>Password <span className="muted">(at least 6 characters)</span></span>
          <input type="password" minLength={6} value={form.password} onChange={set('password')} required />
        </label>
        <div className="grid-2">
          <label>
            City
            <input value={form.city} onChange={set('city')} />
          </label>
          <label>
            Skill level
            <select value={form.skillLevel} onChange={set('skillLevel')}>
              {SKILL_LEVELS.map((s) => <option key={s} value={s}>{capitalize(s)}</option>)}
            </select>
          </label>
        </div>
        <div>
          <span className="label">Sports you play</span>
          <div className="chips">
            {Object.entries(SPORTS).map(([key, s]) => (
              <button type="button" key={key} className={`chip ${form.sports.includes(key) ? 'on' : ''}`} onClick={() => toggleSport(key)}>
                {s.emoji} {s.label}
              </button>
            ))}
          </div>
        </div>
        {error && <p className="error">{error}</p>}
        <button className="btn">Create account</button>
        <p className="muted small">
          Already have an account? <Link to="/login">Log in</Link>
        </p>
      </form>
    </div>
  );
}
