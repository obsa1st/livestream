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
  const [loginRole, setLoginRole] = useState('');
  const [signupForm, setSignupForm] = useState({
    role: 'team_manager',
    name: '',
    username: '',
    password: '',
    competition_id: '',
    team_name: '',
    team_short_code: '',
    license_level: 'National',
    nationality: '',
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
      const user = await login(email, password, loginRole || null);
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
      const payload = {
        role: signupForm.role,
        name: signupForm.name,
        username: signupForm.username,
        password: signupForm.password,
      };
      if (signupForm.role === 'team_manager') {
        payload.competition_id = Number(signupForm.competition_id);
        payload.team_name = signupForm.team_name;
        payload.team_short_code = signupForm.team_short_code;
      } else {
        payload.license_level = signupForm.license_level;
        payload.nationality = signupForm.nationality;
      }

      const res = await api.post('/auth/register', payload);
      setSuccess(res.data.message || 'Registration submitted! Wait for admin approval.');
      setSignupForm({
        role: signupForm.role,
        name: '',
        username: '',
        password: '',
        competition_id: '',
        team_name: '',
        team_short_code: '',
        license_level: 'National',
        nationality: '',
      });
    } catch (err) {
      setError(err.response?.data?.message || 'Registration failed');
    }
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
            Sign Up
          </button>
        </div>

        <h1 className="text-2xl font-extrabold text-white">
          {mode === 'login'
            ? 'Sign In'
            : signupForm.role === 'referee'
            ? 'Referee Registration'
            : 'Team Manager Registration'}
        </h1>
        <p className="mt-1 text-sm text-slate-400">
          {mode === 'login'
            ? 'Access role-based match control consoles'
            : 'Register by your role with username & password (requires Admin approval)'}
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
              <label className="block text-xs font-semibold uppercase text-slate-400 mb-1">
                Username or Email
              </label>
              <input
                type="text"
                required
                placeholder="Enter username or email"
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
            <div>
              <label className="block text-xs font-semibold uppercase text-slate-400 mb-1">Account Role</label>
              <select
                value={loginRole}
                onChange={(e) => setLoginRole(e.target.value)}
                className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white"
              >
                <option value="">Auto (Username / Email)</option>
                <option value="admin">Admin</option>
                <option value="referee">Referee</option>
                <option value="team_manager">Team Manager</option>
              </select>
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
              <label className="block text-xs font-semibold uppercase text-slate-400 mb-1">Select Your Role</label>
              <select
                value={signupForm.role}
                onChange={(e) => setSignupForm({ ...signupForm, role: e.target.value })}
                className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white"
              >
                <option value="team_manager">Team Manager</option>
                <option value="referee">Referee / Match Official</option>
              </select>
            </div>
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
              <label className="block text-xs font-semibold uppercase text-slate-400 mb-1">Username</label>
              <input
                type="text"
                required
                placeholder="Choose a username (letters, numbers, _ or -)"
                value={signupForm.username}
                onChange={(e) => setSignupForm({ ...signupForm, username: e.target.value })}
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

            {signupForm.role === 'team_manager' ? (
              <>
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
              </>
            ) : (
              <>
                <div>
                  <label className="block text-xs font-semibold uppercase text-slate-400 mb-1">License Level</label>
                  <select
                    value={signupForm.license_level}
                    onChange={(e) => setSignupForm({ ...signupForm, license_level: e.target.value })}
                    className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white"
                  >
                    <option value="FIFA">FIFA</option>
                    <option value="FIFA Elite">FIFA Elite</option>
                    <option value="National">National</option>
                    <option value="Regional">Regional</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold uppercase text-slate-400 mb-1">Nationality (Optional)</label>
                  <input
                    type="text"
                    placeholder="e.g. Ethiopia"
                    value={signupForm.nationality}
                    onChange={(e) => setSignupForm({ ...signupForm, nationality: e.target.value })}
                    className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white"
                  />
                </div>
              </>
            )}

            <button
              type="submit"
              className="w-full rounded-lg bg-emerald-500 py-2.5 text-sm font-bold text-slate-950 hover:bg-emerald-400"
            >
              Submit Registration
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
