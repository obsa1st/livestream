import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';

export default function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [mode, setMode] = useState('login'); // 'login' | 'signup'
  const [competitions, setCompetitions] = useState([]);

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [signupForm, setSignupForm] = useState({
    name: '',
    email: '',
    password: '',
    competition_id: '',
    team_name: '',
    team_short_code: '',
  });

  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  useEffect(() => {
    api.get('/competitions').then((res) => setCompetitions(res.data));
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    try {
      const user = await login(email, password);
      if (user.role === 'referee') navigate('/referee');
      else if (user.role === 'team_manager') navigate('/manager');
      else if (user.role === 'admin') navigate('/admin');
      else navigate('/');
    } catch (err) {
      setError(err.response?.data?.message || 'Login failed');
    }
  };

  const handleSignup = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    try {
      const res = await api.post('/auth/register', {
        ...signupForm,
        role: 'team_manager',
        competition_id: Number(signupForm.competition_id),
      });
      setSuccess(res.data.message || 'Registration submitted! Wait for admin approval.');
      setSignupForm({ name: '', email: '', password: '', competition_id: '', team_name: '', team_short_code: '' });
    } catch (err) {
      setError(err.response?.data?.message || 'Registration failed');
    }
  };

  const fillDemo = (demoEmail) => {
    setMode('login');
    setEmail(demoEmail);
    setPassword('password');
  };

  return (
    <div className="mx-auto max-w-md px-4 py-14">
      <div className="rounded-2xl border border-slate-800 bg-slate-900/80 p-7 shadow-xl">
        <div className="flex gap-2 mb-5">
          <button
            type="button"
            onClick={() => {
              setMode('login');
              setError('');
              setSuccess('');
            }}
            className={`flex-1 rounded-lg py-2 text-xs font-bold uppercase tracking-wider ${
              mode === 'login' ? 'bg-emerald-500 text-slate-950' : 'bg-slate-950 text-slate-300 border border-slate-800'
            }`}
          >
            Sign In
          </button>
          <button
            type="button"
            onClick={() => {
              setMode('signup');
              setError('');
              setSuccess('');
            }}
            className={`flex-1 rounded-lg py-2 text-xs font-bold uppercase tracking-wider ${
              mode === 'signup' ? 'bg-emerald-500 text-slate-950' : 'bg-slate-950 text-slate-300 border border-slate-800'
            }`}
          >
            Team Manager Sign Up
          </button>
        </div>

        <h1 className="text-2xl font-extrabold text-white">
          {mode === 'login' ? 'Sign In' : 'Team Manager Registration'}
        </h1>
        <p className="mt-1 text-sm text-slate-400">
          {mode === 'login'
            ? 'Access role-based match control consoles'
            : 'Register with your own email & password (requires Admin approval)'}
        </p>

        {error && (
          <div className="mt-4 rounded-lg border border-rose-500/40 bg-rose-950/40 px-3 py-2 text-sm text-rose-300">
            {error}
          </div>
        )}
        {success && (
          <div className="mt-4 rounded-lg border border-emerald-500/40 bg-emerald-950/40 px-3 py-2 text-sm text-emerald-300">
            {success}
          </div>
        )}

        {mode === 'login' ? (
          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            <div>
              <label className="block text-xs font-semibold uppercase text-slate-400 mb-1">Email</label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold uppercase text-slate-400 mb-1">Password</label>
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white"
              />
            </div>
            <button
              type="submit"
              className="w-full rounded-lg bg-emerald-500 py-2.5 text-sm font-bold text-slate-950 hover:bg-emerald-400"
            >
              Sign In
            </button>
          </form>
        ) : (
          <form onSubmit={handleSignup} className="mt-6 space-y-4">
            <div>
              <label className="block text-xs font-semibold uppercase text-slate-400 mb-1">Full Name</label>
              <input
                type="text"
                required
                value={signupForm.name}
                onChange={(e) => setSignupForm({ ...signupForm, name: e.target.value })}
                className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold uppercase text-slate-400 mb-1">Your Email</label>
              <input
                type="email"
                required
                value={signupForm.email}
                onChange={(e) => setSignupForm({ ...signupForm, email: e.target.value })}
                className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold uppercase text-slate-400 mb-1">Password (min 6 chars)</label>
              <input
                type="password"
                required
                minLength={6}
                value={signupForm.password}
                onChange={(e) => setSignupForm({ ...signupForm, password: e.target.value })}
                className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold uppercase text-slate-400 mb-1">Select Competition</label>
              <select
                required
                value={signupForm.competition_id}
                onChange={(e) => setSignupForm({ ...signupForm, competition_id: e.target.value })}
                className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white"
              >
                <option value="">-- Choose Competition --</option>
                {competitions.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name} ({c.season})
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold uppercase text-slate-400 mb-1">Team Name</label>
              <input
                type="text"
                required
                placeholder="Enter your team name"
                value={signupForm.team_name}
                onChange={(e) => setSignupForm({ ...signupForm, team_name: e.target.value })}
                className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold uppercase text-slate-400 mb-1">Team Short Code (Optional)</label>
              <input
                type="text"
                maxLength={5}
                placeholder="e.g. MUN"
                value={signupForm.team_short_code}
                onChange={(e) => setSignupForm({ ...signupForm, team_short_code: e.target.value.toUpperCase() })}
                className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white"
              />
            </div>
            <button
              type="submit"
              className="w-full rounded-lg bg-emerald-500 py-2.5 text-sm font-bold text-slate-950 hover:bg-emerald-400"
            >
              Submit Registration
            </button>
          </form>
        )}

        <div className="mt-6 border-t border-slate-800 pt-4">
          <div className="text-xs font-semibold uppercase text-slate-400 mb-2">Seeded Demo Accounts (password: password)</div>
          <div className="grid grid-cols-2 gap-2 text-xs">
            <button onClick={() => fillDemo('admin@fmcs.test')} className="rounded border border-slate-700 bg-slate-950 py-1.5 text-slate-200 hover:bg-slate-800">
              Admin
            </button>
            <button onClick={() => fillDemo('referee@fmcs.test')} className="rounded border border-slate-700 bg-slate-950 py-1.5 text-slate-200 hover:bg-slate-800">
              Referee
            </button>
            <button onClick={() => fillDemo('manager@fmcs.test')} className="rounded border border-slate-700 bg-slate-950 py-1.5 text-slate-200 hover:bg-slate-800">
              Team Manager
            </button>
            <button onClick={() => fillDemo('viewer@fmcs.test')} className="rounded border border-slate-700 bg-slate-950 py-1.5 text-slate-200 hover:bg-slate-800">
              Public Viewer
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
