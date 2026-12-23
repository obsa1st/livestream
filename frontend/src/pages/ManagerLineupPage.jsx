import { useEffect, useState } from 'react';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';

const STAFF_ROLES = [
  { value: 'head_coach', label: 'Head Coach' },
  { value: 'assistant_coach', label: 'Assistant Coach' },
  { value: 'goalkeeper_coach', label: 'Goalkeeper Coach' },
  { value: 'fitness_coach', label: 'Fitness Coach' },
  { value: 'physiotherapist', label: 'Physiotherapist' },
  { value: 'team_doctor', label: 'Team Doctor' },
  { value: 'analyst', label: 'Performance Analyst' },
];

export default function ManagerLineupPage() {
  const { user } = useAuth();
  const [tab, setTab] = useState('lineup');
  const [fixtures, setFixtures] = useState([]);
  const [teams, setTeams] = useState([]);
  const [selectedTeamId, setSelectedTeamId] = useState(user?.team_id ? String(user.team_id) : '');
  const [selectedFixtureId, setSelectedFixtureId] = useState('');
  const [players, setPlayers] = useState([]);
  const [staff, setStaff] = useState([]);
  const [regWindow, setRegWindow] = useState({ is_currently_open: true, starts_at: null, ends_at: null });
  const [lineupMap, setLineupMap] = useState({});
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  const [playerForm, setPlayerForm] = useState({
    first_name: '',
    last_name: '',
    squad_number: '',
    position: 'MID',
    nationality: '',
    date_of_birth: '',
  });

  const [staffForm, setStaffForm] = useState({
    name: '',
    role: 'head_coach',
    nationality: '',
  });

  useEffect(() => {
    Promise.all([api.get('/fixtures'), api.get('/teams'), api.get('/registration-window')]).then(([fRes, tRes, rwRes]) => {
      setFixtures(fRes.data);
      setTeams(tRes.data);
      setRegWindow(rwRes.data);
      if (user?.team_id) {
        setSelectedTeamId(String(user.team_id));
      } else if (tRes.data.length > 0) {
        setSelectedTeamId(String(tRes.data[0].id));
      }
    });
  }, [user]);

  const teamFixtures = fixtures.filter(
    (f) => String(f.home_team_id) === String(selectedTeamId) || String(f.away_team_id) === String(selectedTeamId)
  );

  useEffect(() => {
    if (teamFixtures.length > 0) {
      if (!teamFixtures.some((f) => String(f.id) === String(selectedFixtureId))) {
        setSelectedFixtureId(String(teamFixtures[0].id));
      }
    } else {
      setSelectedFixtureId('');
    }
  }, [selectedTeamId, fixtures]);

  const loadTeamRoster = async (teamId) => {
    if (!teamId) return;
    const [pRes, sRes] = await Promise.all([
      api.get('/players', { params: { team_id: teamId } }),
      api.get('/team-staff', { params: { team_id: teamId } }),
    ]);
    setPlayers(pRes.data);
    setStaff(sRes.data);
  };

  useEffect(() => {
    loadTeamRoster(selectedTeamId);
  }, [selectedTeamId]);

  useEffect(() => {
    if (!selectedFixtureId || !selectedTeamId) {
      setLineupMap({});
      return;
    }
    api.get(`/fixtures/${selectedFixtureId}/lineups`).then((res) => {
      const map = {};
      res.data
        .filter((l) => String(l.team_id) === String(selectedTeamId))
        .forEach((l) => {
          map[l.player_id] = {
            selected: true,
            is_starter: l.is_starter,
            is_captain: l.is_captain,
          };
        });
      setLineupMap(map);
    });
  }, [selectedFixtureId, selectedTeamId]);

  const togglePlayer = (playerId, field) => {
    setLineupMap((prev) => {
      const cur = prev[playerId] || { selected: false, is_starter: true, is_captain: false };
      return {
        ...prev,
        [playerId]: { ...cur, [field]: !cur[field] },
      };
    });
  };

  const handleSaveLineup = async () => {
    setMessage('');
    setError('');
    const payloadPlayers = players
      .filter((p) => lineupMap[p.id]?.selected)
      .map((p) => ({
        player_id: p.id,
        is_starter: Boolean(lineupMap[p.id]?.is_starter),
        position_slot: p.position,
        shirt_number: p.squad_number,
        is_captain: Boolean(lineupMap[p.id]?.is_captain),
      }));

    try {
      await api.post(`/fixtures/${selectedFixtureId}/lineups`, {
        team_id: Number(selectedTeamId),
        players: payloadPlayers,
      });
      setMessage('Matchday lineup saved and broadcasted.');
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to save lineup.');
    }
  };

  const handleRegisterPlayer = async (e) => {
    e.preventDefault();
    setMessage('');
    setError('');
    try {
      await api.post('/players', {
        ...playerForm,
        team_id: Number(selectedTeamId),
        squad_number: Number(playerForm.squad_number),
        date_of_birth: playerForm.date_of_birth || null,
      });
      setPlayerForm({ first_name: '', last_name: '', squad_number: '', position: 'MID', nationality: '', date_of_birth: '' });
      setMessage('Player registered successfully.');
      loadTeamRoster(selectedTeamId);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to register player.');
    }
  };

  const handleDeletePlayer = async (playerId) => {
    if (!window.confirm('Remove this player from the squad?')) return;
    await api.delete(`/players/${playerId}`);
    loadTeamRoster(selectedTeamId);
  };

  const handleRegisterStaff = async (e) => {
    e.preventDefault();
    setMessage('');
    setError('');
    try {
      await api.post('/team-staff', {
        ...staffForm,
        team_id: Number(selectedTeamId),
      });
      setStaffForm({ name: '', role: 'assistant_coach', nationality: '' });
      setMessage('Coaching staff member registered.');
      loadTeamRoster(selectedTeamId);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to register staff.');
    }
  };

  const handleDeleteStaff = async (staffId) => {
    if (!window.confirm('Remove this staff member?')) return;
    await api.delete(`/team-staff/${staffId}`);
    loadTeamRoster(selectedTeamId);
  };

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-white">Team Manager Portal</h1>
          <p className="text-sm text-slate-400">Register players, manage coaching staff, and submit matchday lineups</p>
        </div>

        <div className="w-full sm:w-64">
          <label className="block text-[11px] uppercase text-slate-400 mb-1">Managed Team</label>
          <select
            disabled={user?.role === 'team_manager'}
            value={selectedTeamId}
            onChange={(e) => setSelectedTeamId(e.target.value)}
            className="w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-sm text-white disabled:opacity-70"
          >
            {teams.map((t) => (
              <option key={t.id} value={t.id}>
                {t.name} ({t.short_code})
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="flex gap-2 overflow-x-auto pb-1">
        {[
          { key: 'lineup', label: 'Matchday Lineup' },
          { key: 'players', label: `Register Players (${players.length})` },
          { key: 'staff', label: `Coach & Staff (${staff.length})` },
        ].map((t) => (
          <button
            key={t.key}
            onClick={() => {
              setTab(t.key);
              setMessage('');
              setError('');
            }}
            className={`shrink-0 rounded-lg px-4 py-2 text-xs font-bold uppercase tracking-wider ${
              tab === t.key ? 'bg-emerald-500 text-slate-950' : 'bg-slate-900 text-slate-300 border border-slate-800'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {message && (
        <div className="rounded-lg border border-emerald-500/40 bg-emerald-950/40 px-4 py-2.5 text-sm text-emerald-300">
          {message}
        </div>
      )}
      {error && (
        <div className="rounded-lg border border-rose-500/40 bg-rose-950/40 px-4 py-2.5 text-sm text-rose-300">
          {error}
        </div>
      )}

      {tab === 'lineup' && (
        <div className="space-y-4">
          {teamFixtures.length === 0 ? (
            <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-8 text-center text-slate-400">
              Your team does not have any scheduled matches yet.
            </div>
          ) : (
            <>
              <div>
                <label className="block text-xs uppercase text-slate-400 mb-1">Select Your Team&apos;s Match</label>
                <select
                  value={selectedFixtureId}
                  onChange={(e) => setSelectedFixtureId(e.target.value)}
                  className="w-full sm:w-96 rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-sm text-white"
                >
                  {teamFixtures.map((f) => (
                    <option key={f.id} value={f.id}>
                      {f.home_team?.name} vs {f.away_team?.name} ({f.status})
                    </option>
                  ))}
                </select>
              </div>

              <div className="rounded-2xl border border-slate-800 bg-slate-900/70 overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="border-b border-slate-800 bg-slate-950/60 text-xs uppercase text-slate-400">
                    <tr>
                      <th className="px-4 py-3">In Squad</th>
                      <th className="px-4 py-3">#</th>
                      <th className="px-4 py-3">Player</th>
                      <th className="px-4 py-3">Pos</th>
                      <th className="px-4 py-3">Starter</th>
                      <th className="px-4 py-3">Captain</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/80">
                    {players.map((p) => {
                      const state = lineupMap[p.id] || { selected: false, is_starter: true, is_captain: false };
                      return (
                        <tr key={p.id} className="hover:bg-slate-800/40">
                          <td className="px-4 py-2.5">
                            <input
                              type="checkbox"
                              checked={state.selected}
                              onChange={() => togglePlayer(p.id, 'selected')}
                            />
                          </td>
                          <td className="px-4 py-2.5 font-mono text-emerald-400">#{p.squad_number}</td>
                          <td className="px-4 py-2.5 font-medium text-white">{p.full_name}</td>
                          <td className="px-4 py-2.5 text-slate-400">{p.position}</td>
                          <td className="px-4 py-2.5">
                            <input
                              type="checkbox"
                              disabled={!state.selected}
                              checked={state.is_starter}
                              onChange={() => togglePlayer(p.id, 'is_starter')}
                            />
                          </td>
                          <td className="px-4 py-2.5">
                            <input
                              type="checkbox"
                              disabled={!state.selected}
                              checked={state.is_captain}
                              onChange={() => togglePlayer(p.id, 'is_captain')}
                            />
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              <button
                onClick={handleSaveLineup}
                className="rounded-lg bg-emerald-500 px-5 py-2.5 text-sm font-bold text-slate-950 hover:bg-emerald-400"
              >
                Save &amp; Publish Lineup
              </button>
            </>
          )}
        </div>
      )}

      {tab === 'players' && (
        <div className="space-y-4">
          <div
            className={`rounded-xl border px-4 py-3 text-sm flex flex-wrap items-center justify-between gap-2 ${
              regWindow.is_currently_open
                ? 'border-emerald-500/40 bg-emerald-950/30 text-emerald-200'
                : 'border-rose-500/40 bg-rose-950/30 text-rose-200'
            }`}
          >
            <div>
              <span className="font-bold uppercase mr-2">
                Player Registration is {regWindow.is_currently_open ? 'OPEN' : 'CLOSED'}
              </span>
              {(regWindow.starts_at || regWindow.ends_at) && (
                <span className="text-xs text-slate-300">
                  Window: {regWindow.starts_at ? new Date(regWindow.starts_at).toLocaleString() : 'Now'} →{' '}
                  {regWindow.ends_at ? new Date(regWindow.ends_at).toLocaleString() : 'Open-ended'}
                </span>
              )}
            </div>
          </div>

          <div className="grid gap-6 lg:grid-cols-3">
            <form onSubmit={handleRegisterPlayer} className="rounded-2xl border border-slate-800 bg-slate-900/70 p-5 space-y-3">
              <h2 className="font-bold text-white">Register New Player</h2>
              {!regWindow.is_currently_open && user?.role === 'team_manager' && (
                <p className="text-xs text-rose-300">
                  Registration is currently closed by Admin. You cannot add new players until Admin opens the window.
                </p>
              )}
            <input
              required
              placeholder="First Name"
              value={playerForm.first_name}
              onChange={(e) => setPlayerForm({ ...playerForm, first_name: e.target.value })}
              className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white"
            />
            <input
              required
              placeholder="Last Name"
              value={playerForm.last_name}
              onChange={(e) => setPlayerForm({ ...playerForm, last_name: e.target.value })}
              className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white"
            />
            <div className="grid grid-cols-2 gap-3">
              <input
                required
                type="number"
                min={1}
                max={99}
                placeholder="Squad #"
                value={playerForm.squad_number}
                onChange={(e) => setPlayerForm({ ...playerForm, squad_number: e.target.value })}
                className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white"
              />
              <select
                value={playerForm.position}
                onChange={(e) => setPlayerForm({ ...playerForm, position: e.target.value })}
                className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white"
              >
                <option value="GK">GK</option>
                <option value="DEF">DEF</option>
                <option value="MID">MID</option>
                <option value="FWD">FWD</option>
              </select>
            </div>
            <input
              placeholder="Nationality"
              value={playerForm.nationality}
              onChange={(e) => setPlayerForm({ ...playerForm, nationality: e.target.value })}
              className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white"
            />
            <div>
              <label className="block text-xs text-slate-400 mb-1">Date of Birth</label>
              <input
                type="date"
                value={playerForm.date_of_birth}
                onChange={(e) => setPlayerForm({ ...playerForm, date_of_birth: e.target.value })}
                onClick={(e) => e.currentTarget.showPicker?.()}
                className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white [color-scheme:dark] cursor-pointer"
              />
            </div>
            <button
              type="submit"
              disabled={!regWindow.is_currently_open && user?.role === 'team_manager'}
              className="w-full rounded-lg bg-emerald-500 py-2 text-sm font-bold text-slate-950 disabled:opacity-40 disabled:cursor-not-allowed"
            >
              Register Player
            </button>
          </form>

          <div className="lg:col-span-2 rounded-2xl border border-slate-800 bg-slate-900/70 p-5 space-y-2 text-sm">
            <h2 className="font-bold text-white mb-3">Registered Squad ({players.length})</h2>
            {players.map((p) => (
              <div key={p.id} className="flex items-center justify-between rounded-lg bg-slate-950/70 px-3 py-2">
                <div className="flex items-center gap-3">
                  <span className="font-mono font-bold text-emerald-400">#{p.squad_number}</span>
                  <span className="font-semibold text-white">{p.full_name}</span>
                  <span className="rounded bg-slate-800 px-2 py-0.5 text-xs text-slate-300">{p.position}</span>
                  <span className="text-xs text-slate-400">{p.nationality || ''}</span>
                </div>
                <button
                  type="button"
                  onClick={() => handleDeletePlayer(p.id)}
                  className="rounded border border-rose-500/40 bg-rose-950/40 px-2.5 py-1 text-xs font-semibold text-rose-300 hover:bg-rose-900/50"
                >
                  Remove
                </button>
              </div>
            ))}
          </div>
        </div>
        </div>
      )}

      {tab === 'staff' && (
        <div className="grid gap-6 lg:grid-cols-3">
          <form onSubmit={handleRegisterStaff} className="rounded-2xl border border-slate-800 bg-slate-900/70 p-5 space-y-3">
            <h2 className="font-bold text-white">Register Coach / Staff</h2>
            <input
              required
              placeholder="Full Name"
              value={staffForm.name}
              onChange={(e) => setStaffForm({ ...staffForm, name: e.target.value })}
              className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white"
            />
            <select
              value={staffForm.role}
              onChange={(e) => setStaffForm({ ...staffForm, role: e.target.value })}
              className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white"
            >
              {STAFF_ROLES.map((r) => (
                <option key={r.value} value={r.value}>
                  {r.label}
                </option>
              ))}
            </select>
            <input
              placeholder="Nationality"
              value={staffForm.nationality}
              onChange={(e) => setStaffForm({ ...staffForm, nationality: e.target.value })}
              className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white"
            />
            <button type="submit" className="w-full rounded-lg bg-emerald-500 py-2 text-sm font-bold text-slate-950">
              Register Staff Member
            </button>
          </form>

          <div className="lg:col-span-2 rounded-2xl border border-slate-800 bg-slate-900/70 p-5 space-y-2 text-sm">
            <h2 className="font-bold text-white mb-3">Coaching &amp; Technical Staff ({staff.length})</h2>
            {staff.length === 0 ? (
              <p className="text-slate-400">No coaching staff registered yet.</p>
            ) : (
              staff.map((s) => (
                <div key={s.id} className="flex items-center justify-between rounded-lg bg-slate-950/70 px-3 py-2">
                  <div>
                    <span className="font-semibold text-white">{s.name}</span>
                    <span className="ml-2 rounded bg-slate-800 px-2 py-0.5 text-xs uppercase text-emerald-300">
                      {s.role.replace('_', ' ')}
                    </span>
                    {s.nationality && <span className="ml-2 text-xs text-slate-400">{s.nationality}</span>}
                  </div>
                  <button
                    type="button"
                    onClick={() => handleDeleteStaff(s.id)}
                    className="rounded border border-rose-500/40 bg-rose-950/40 px-2.5 py-1 text-xs font-semibold text-rose-300 hover:bg-rose-900/50"
                  >
                    Remove
                  </button>
                </div>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
}
