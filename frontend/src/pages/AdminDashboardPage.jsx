import { useEffect, useState } from 'react';
import api from '../services/api';

export default function AdminDashboardPage() {
  const [tab, setTab] = useState('fixtures');
  const [competitions, setCompetitions] = useState([]);
  const [teams, setTeams] = useState([]);
  const [referees, setReferees] = useState([]);
  const [fixtures, setFixtures] = useState([]);
  const [users, setUsers] = useState([]);

  const [teamForm, setTeamForm] = useState({ competition_id: '', name: '', short_code: '', city: '', stadium: '', coach_name: '' });
  const [editingTeamId, setEditingTeamId] = useState(null);
  const [compForm, setCompForm] = useState({ name: '', short_name: '', type: 'league', season: '2026/2027', status: 'active' });
  const [editingCompId, setEditingCompId] = useState(null);
  const [refForm, setRefForm] = useState({ name: '', license_level: 'FIFA', nationality: '' });
  const [fixtureForm, setFixtureForm] = useState({
    competition_id: '',
    home_team_id: '',
    away_team_id: '',
    matchday: 1,
    venue: '',
    scheduled_at: '',
    status: 'scheduled',
  });
  const [editingFixtureId, setEditingFixtureId] = useState(null);
  const [regWindow, setRegWindow] = useState({ is_open: true, starts_at: '', ends_at: '', is_currently_open: true });
  const [regMessage, setRegMessage] = useState('');
  const [postponeTarget, setPostponeTarget] = useState(null);
  const [postponeForm, setPostponeForm] = useState({ scheduled_at: '', message: '' });
  const [postingPostpone, setPostingPostpone] = useState(false);

  const loadAll = async () => {
    const [c, t, r, f, u, rw] = await Promise.all([
      api.get('/competitions'),
      api.get('/teams'),
      api.get('/referees'),
      api.get('/fixtures'),
      api.get('/users'),
      api.get('/registration-window'),
    ]);
    setCompetitions(c.data);
    setTeams(t.data);
    setReferees(r.data);
    setFixtures(f.data);
    setUsers(u.data);
    setRegWindow({
      is_open: Boolean(rw.data.is_open),
      starts_at: rw.data.starts_at ? new Date(rw.data.starts_at).toISOString().slice(0, 16) : '',
      ends_at: rw.data.ends_at ? new Date(rw.data.ends_at).toISOString().slice(0, 16) : '',
      is_currently_open: Boolean(rw.data.is_currently_open),
    });
  };

  useEffect(() => {
    loadAll();
  }, []);

  const saveTeam = async (e) => {
    e.preventDefault();
    const payload = {
      ...teamForm,
      competition_id: teamForm.competition_id ? Number(teamForm.competition_id) : null,
    };
    if (editingTeamId) {
      await api.put(`/teams/${editingTeamId}`, payload);
      setEditingTeamId(null);
    } else {
      await api.post('/teams', payload);
    }
    setTeamForm({ competition_id: '', name: '', short_code: '', city: '', stadium: '', coach_name: '' });
    loadAll();
  };

  const startEditTeam = (t) => {
    setEditingTeamId(t.id);
    setTeamForm({
      competition_id: t.competition_id ? String(t.competition_id) : '',
      name: t.name || '',
      short_code: t.short_code || '',
      city: t.city || '',
      stadium: t.stadium || '',
      coach_name: t.coach_name || '',
    });
  };

  const cancelEditTeam = () => {
    setEditingTeamId(null);
    setTeamForm({ competition_id: '', name: '', short_code: '', city: '', stadium: '', coach_name: '' });
  };

  const deleteTeam = async (teamId) => {
    if (!window.confirm('Are you sure you want to delete this team?')) return;
    await api.delete(`/teams/${teamId}`);
    if (editingTeamId === teamId) cancelEditTeam();
    loadAll();
  };

  const saveCompetition = async (e) => {
    e.preventDefault();
    if (editingCompId) {
      await api.put(`/competitions/${editingCompId}`, compForm);
      setEditingCompId(null);
    } else {
      await api.post('/competitions', compForm);
    }
    setCompForm({ name: '', short_name: '', type: 'league', season: '2026/2027', status: 'active' });
    loadAll();
  };

  const startEditCompetition = (c) => {
    setEditingCompId(c.id);
    setCompForm({
      name: c.name || '',
      short_name: c.short_name || '',
      type: c.type || 'league',
      season: c.season || '2026/2027',
      status: c.status || 'active',
    });
  };

  const cancelEditCompetition = () => {
    setEditingCompId(null);
    setCompForm({ name: '', short_name: '', type: 'league', season: '2026/2027', status: 'active' });
  };

  const deleteCompetition = async (compId) => {
    if (!window.confirm('Are you sure you want to delete this competition?')) return;
    await api.delete(`/competitions/${compId}`);
    if (editingCompId === compId) cancelEditCompetition();
    loadAll();
  };

  const createReferee = async (e) => {
    e.preventDefault();
    await api.post('/referees', refForm);
    setRefForm({ name: '', license_level: 'FIFA', nationality: '' });
    loadAll();
  };

  const saveFixture = async (e) => {
    e.preventDefault();
    if (editingFixtureId) {
      await api.put(`/fixtures/${editingFixtureId}`, fixtureForm);
      setEditingFixtureId(null);
    } else {
      await api.post('/fixtures', fixtureForm);
    }
    setFixtureForm({
      competition_id: '',
      home_team_id: '',
      away_team_id: '',
      matchday: 1,
      venue: '',
      scheduled_at: '',
      status: 'scheduled',
    });
    loadAll();
  };

  const startEditFixture = (f) => {
    setEditingFixtureId(f.id);
    const localDt = f.scheduled_at ? new Date(f.scheduled_at).toISOString().slice(0, 16) : '';
    setFixtureForm({
      competition_id: String(f.competition_id),
      home_team_id: String(f.home_team_id),
      away_team_id: String(f.away_team_id),
      matchday: f.matchday || 1,
      venue: f.venue || '',
      scheduled_at: localDt,
      status: ['scheduled', 'postponed', 'cancelled'].includes(f.status) ? f.status : 'scheduled',
    });
  };

  const cancelEditFixture = () => {
    setEditingFixtureId(null);
    setFixtureForm({
      competition_id: '',
      home_team_id: '',
      away_team_id: '',
      matchday: 1,
      venue: '',
      scheduled_at: '',
      status: 'scheduled',
    });
  };

  const openPostpone = (fixture) => {
    setPostponeTarget(fixture);
    setPostponeForm({ scheduled_at: '', message: '' });
  };

  const postponeFixture = async (e) => {
    e.preventDefault();
    if (!postponeTarget || postingPostpone) return;
    setPostingPostpone(true);
    try {
      const res = await api.post(`/fixtures/${postponeTarget.id}/postpone`, {
        scheduled_at: postponeForm.scheduled_at || null,
        message: postponeForm.message.trim() || null,
      });
      setFixtures((prev) => prev.map((f) => (f.id === res.data.id ? { ...f, ...res.data } : f)));
      setPostponeTarget(null);
    } finally {
      setPostingPostpone(false);
    }
  };

  const deleteFixture = async (fixtureId) => {
    if (!window.confirm('Are you sure you want to delete this match?')) return;
    await api.delete(`/fixtures/${fixtureId}`);
    if (editingFixtureId === fixtureId) cancelEditFixture();
    loadAll();
  };

  const approveUser = async (userId) => {
    await api.post(`/users/${userId}/approve`);
    loadAll();
  };

  const pauseUser = async (userId) => {
    await api.post(`/users/${userId}/pause`);
    loadAll();
  };

  const rejectUser = async (userId) => {
    await api.post(`/users/${userId}/reject`);
    loadAll();
  };

  const deleteUser = async (userId) => {
    if (!window.confirm('Are you sure you want to permanently delete this user?')) return;
    await api.delete(`/users/${userId}`);
    loadAll();
  };

  const saveRegistrationWindow = async (e) => {
    e.preventDefault();
    setRegMessage('');
    const res = await api.put('/registration-window', {
      is_open: Boolean(regWindow.is_open),
      starts_at: regWindow.starts_at || null,
      ends_at: regWindow.ends_at || null,
    });
    setRegWindow({
      is_open: Boolean(res.data.is_open),
      starts_at: res.data.starts_at ? new Date(res.data.starts_at).toISOString().slice(0, 16) : '',
      ends_at: res.data.ends_at ? new Date(res.data.ends_at).toISOString().slice(0, 16) : '',
      is_currently_open: Boolean(res.data.is_currently_open),
    });
    setRegMessage('Player registration schedule updated.');
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold text-white">Admin Control Center</h1>
        <p className="text-sm text-slate-400">Manage competitions, teams, referees, fixtures, and user roles</p>
      </div>

      <div className="flex gap-2 overflow-x-auto pb-1">
        {['fixtures', 'teams', 'competitions', 'referees', 'users', 'registration'].map((t) => (
          <button
            key={t}
            onClick={() => setTab(t)}
            className={`shrink-0 rounded-lg px-4 py-2 text-xs font-bold uppercase tracking-wider ${
              tab === t ? 'bg-emerald-500 text-slate-950' : 'bg-slate-900 text-slate-300 border border-slate-800'
            }`}
          >
            {t}
          </button>
        ))}
      </div>

      {tab === 'fixtures' && (
        <div className="grid gap-6 lg:grid-cols-3">
          <form onSubmit={saveFixture} className="rounded-2xl border border-slate-800 bg-slate-900/70 p-5 space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="font-bold text-white">{editingFixtureId ? 'Edit Match' : 'Schedule Fixture'}</h2>
              {editingFixtureId && (
                <button type="button" onClick={cancelEditFixture} className="text-xs text-slate-400 hover:text-white">
                  Cancel
                </button>
              )}
            </div>
            <select
              required
              value={fixtureForm.competition_id}
              onChange={(e) => setFixtureForm({ ...fixtureForm, competition_id: e.target.value })}
              className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white"
            >
              <option value="">Select Competition</option>
              {competitions.map((c) => (
                <option key={c.id} value={c.id}>{c.name}</option>
              ))}
            </select>
            <select
              required
              value={fixtureForm.home_team_id}
              onChange={(e) => setFixtureForm({ ...fixtureForm, home_team_id: e.target.value })}
              className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white"
            >
              <option value="">Home Team</option>
              {teams.map((t) => (
                <option key={t.id} value={t.id}>{t.name}</option>
              ))}
            </select>
            <select
              required
              value={fixtureForm.away_team_id}
              onChange={(e) => setFixtureForm({ ...fixtureForm, away_team_id: e.target.value })}
              className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white"
            >
              <option value="">Away Team</option>
              {teams.map((t) => (
                <option key={t.id} value={t.id}>{t.name}</option>
              ))}
            </select>
            <input
              type="text"
              placeholder="Venue"
              value={fixtureForm.venue}
              onChange={(e) => setFixtureForm({ ...fixtureForm, venue: e.target.value })}
              className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white"
            />
            <div>
              <label className="block text-xs text-slate-400 mb-1">Match Date &amp; Time</label>
              <input
                type="datetime-local"
                required
                value={fixtureForm.scheduled_at}
                onChange={(e) => setFixtureForm({ ...fixtureForm, scheduled_at: e.target.value })}
                onClick={(e) => e.currentTarget.showPicker?.()}
                className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white [color-scheme:dark] cursor-pointer"
              />
            </div>
            {editingFixtureId && (
              <select
                value={fixtureForm.status}
                onChange={(e) => setFixtureForm({ ...fixtureForm, status: e.target.value })}
                className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white"
              >
                <option value="scheduled">Scheduled</option>
                <option value="postponed">Postponed</option>
                <option value="cancelled">Cancelled</option>
              </select>
            )}
            <button type="submit" className="w-full rounded-lg bg-emerald-500 py-2 text-sm font-bold text-slate-950">
              {editingFixtureId ? 'Save Match Changes' : 'Create Fixture'}
            </button>
          </form>

          <div className="lg:col-span-2 rounded-2xl border border-slate-800 bg-slate-900/70 p-5">
            <h2 className="font-bold text-white mb-3">All Fixtures ({fixtures.length})</h2>
            <div className="space-y-2 text-sm">
              {fixtures.map((f) => (
                <div key={f.id} className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-slate-950/70 px-3 py-2.5">
                  <div>
                    <div className="font-semibold text-white">
                      {f.home_team?.name} vs {f.away_team?.name}
                    </div>
                    <div className="text-xs text-slate-400">
                      {f.venue || 'TBD'} • {new Date(f.scheduled_at).toLocaleString()} •{' '}
                      <span className="font-mono uppercase text-emerald-400">{f.status}</span>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => startEditFixture(f)}
                      className="rounded border border-slate-700 bg-slate-900 px-2.5 py-1 text-xs font-semibold text-slate-200 hover:bg-slate-800"
                    >
                      Edit
                    </button>
                    {f.status !== 'postponed' && f.status !== 'full_time' && (
                      <button
                        type="button"
                        onClick={() => openPostpone(f)}
                        className="rounded border border-amber-500/40 bg-amber-950/40 px-2.5 py-1 text-xs font-semibold text-amber-300 hover:bg-amber-900/50"
                      >
                        Postpone
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => deleteFixture(f.id)}
                      className="rounded border border-rose-500/40 bg-rose-950/40 px-2.5 py-1 text-xs font-semibold text-rose-300 hover:bg-rose-900/50"
                    >
                      Delete
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {tab === 'teams' && (
        <div className="grid gap-6 lg:grid-cols-3">
          <form onSubmit={saveTeam} className="rounded-2xl border border-slate-800 bg-slate-900/70 p-5 space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="font-bold text-white">{editingTeamId ? 'Edit Team' : 'Add Team'}</h2>
              {editingTeamId && (
                <button type="button" onClick={cancelEditTeam} className="text-xs text-slate-400 hover:text-white">
                  Cancel
                </button>
              )}
            </div>
            <select
              value={teamForm.competition_id}
              onChange={(e) => setTeamForm({ ...teamForm, competition_id: e.target.value })}
              className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white"
            >
              <option value="">Select Competition (Optional)</option>
              {competitions.map((c) => (
                <option key={c.id} value={c.id}>{c.name} ({c.season})</option>
              ))}
            </select>
            <input required placeholder="Team Name" value={teamForm.name} onChange={(e) => setTeamForm({ ...teamForm, name: e.target.value })} className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white" />
            <input required maxLength={5} placeholder="Short Code (e.g. MUN)" value={teamForm.short_code} onChange={(e) => setTeamForm({ ...teamForm, short_code: e.target.value.toUpperCase() })} className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white" />
            <input placeholder="City" value={teamForm.city} onChange={(e) => setTeamForm({ ...teamForm, city: e.target.value })} className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white" />
            <input placeholder="Stadium" value={teamForm.stadium} onChange={(e) => setTeamForm({ ...teamForm, stadium: e.target.value })} className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white" />
            <input placeholder="Coach Name" value={teamForm.coach_name} onChange={(e) => setTeamForm({ ...teamForm, coach_name: e.target.value })} className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white" />
            <button type="submit" className="w-full rounded-lg bg-emerald-500 py-2 text-sm font-bold text-slate-950">
              {editingTeamId ? 'Save Team Changes' : 'Create Team'}
            </button>
          </form>

          <div className="lg:col-span-2 rounded-2xl border border-slate-800 bg-slate-900/70 p-5 space-y-2 text-sm">
            <h2 className="font-bold text-white mb-3">Registered Teams ({teams.length})</h2>
            {teams.map((t) => (
              <div key={t.id} className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-slate-950/70 px-3 py-2.5">
                <div>
                  <span className="font-semibold text-white">{t.name} ({t.short_code})</span>
                  <div className="text-xs text-slate-400">
                    {t.competition ? `${t.competition.name} • ` : ''}{t.stadium || 'TBD'} • Coach: {t.coach_name || '-'} • {t.players_count ?? 0} players
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => startEditTeam(t)}
                    className="rounded border border-slate-700 bg-slate-900 px-2.5 py-1 text-xs font-semibold text-slate-200 hover:bg-slate-800"
                  >
                    Edit
                  </button>
                  <button
                    type="button"
                    onClick={() => deleteTeam(t.id)}
                    className="rounded border border-rose-500/40 bg-rose-950/40 px-2.5 py-1 text-xs font-semibold text-rose-300 hover:bg-rose-900/50"
                  >
                    Delete
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {tab === 'competitions' && (
        <div className="grid gap-6 lg:grid-cols-3">
          <form onSubmit={saveCompetition} className="rounded-2xl border border-slate-800 bg-slate-900/70 p-5 space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="font-bold text-white">{editingCompId ? 'Edit Competition' : 'Add Competition'}</h2>
              {editingCompId && (
                <button type="button" onClick={cancelEditCompetition} className="text-xs text-slate-400 hover:text-white">
                  Cancel
                </button>
              )}
            </div>
            <input required placeholder="Name" value={compForm.name} onChange={(e) => setCompForm({ ...compForm, name: e.target.value })} className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white" />
            <input required placeholder="Short Name" value={compForm.short_name} onChange={(e) => setCompForm({ ...compForm, short_name: e.target.value })} className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white" />
            <select value={compForm.type} onChange={(e) => setCompForm({ ...compForm, type: e.target.value })} className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white">
              <option value="league">League</option>
              <option value="cup">Cup</option>
            </select>
            <input required placeholder="Season (e.g. 2026/2027)" value={compForm.season} onChange={(e) => setCompForm({ ...compForm, season: e.target.value })} className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white" />
            <select value={compForm.status} onChange={(e) => setCompForm({ ...compForm, status: e.target.value })} className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white">
              <option value="upcoming">Upcoming</option>
              <option value="active">Active</option>
              <option value="completed">Completed</option>
            </select>
            <button type="submit" className="w-full rounded-lg bg-emerald-500 py-2 text-sm font-bold text-slate-950">
              {editingCompId ? 'Save Competition Changes' : 'Create Competition'}
            </button>
          </form>

          <div className="lg:col-span-2 rounded-2xl border border-slate-800 bg-slate-900/70 p-5 space-y-2 text-sm">
            <h2 className="font-bold text-white mb-3">Competitions ({competitions.length})</h2>
            {competitions.map((c) => (
              <div key={c.id} className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-slate-950/70 px-3 py-2.5">
                <div>
                  <span className="font-semibold text-white">{c.name} ({c.short_name})</span>
                  <div className="text-xs text-slate-400">
                    {c.season} • <span className="uppercase text-emerald-400">{c.type} • {c.status}</span>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => startEditCompetition(c)}
                    className="rounded border border-slate-700 bg-slate-900 px-2.5 py-1 text-xs font-semibold text-slate-200 hover:bg-slate-800"
                  >
                    Edit
                  </button>
                  <button
                    type="button"
                    onClick={() => deleteCompetition(c.id)}
                    className="rounded border border-rose-500/40 bg-rose-950/40 px-2.5 py-1 text-xs font-semibold text-rose-300 hover:bg-rose-900/50"
                  >
                    Delete
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {tab === 'referees' && (
        <div className="grid gap-6 lg:grid-cols-3">
          <form onSubmit={createReferee} className="rounded-2xl border border-slate-800 bg-slate-900/70 p-5 space-y-3">
            <h2 className="font-bold text-white">Add Referee</h2>
            <input required placeholder="Full Name" value={refForm.name} onChange={(e) => setRefForm({ ...refForm, name: e.target.value })} className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white" />
            <input required placeholder="License Level" value={refForm.license_level} onChange={(e) => setRefForm({ ...refForm, license_level: e.target.value })} className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white" />
            <input placeholder="Nationality" value={refForm.nationality} onChange={(e) => setRefForm({ ...refForm, nationality: e.target.value })} className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white" />
            <button type="submit" className="w-full rounded-lg bg-emerald-500 py-2 text-sm font-bold text-slate-950">Add Referee</button>
          </form>

          <div className="lg:col-span-2 rounded-2xl border border-slate-800 bg-slate-900/70 p-5 space-y-2 text-sm">
            <h2 className="font-bold text-white mb-3">Officials Pool ({referees.length})</h2>
            {referees.map((r) => (
              <div key={r.id} className="flex justify-between rounded-lg bg-slate-950/70 px-3 py-2">
                <span className="font-semibold text-white">{r.name}</span>
                <span className="text-xs text-slate-400">{r.license_level} • {r.nationality || 'Intl'}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {tab === 'users' && (
        <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-5 space-y-2 text-sm">
          <h2 className="font-bold text-white mb-3">System Users ({users.length})</h2>
          {users.map((u) => (
            <div key={u.id} className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-slate-950/70 px-3 py-2.5">
              <div>
                <span className="font-semibold text-white">{u.name}</span>{' '}
                <span className="text-slate-400 font-normal">({u.username || u.email})</span>
                <div className="text-xs text-slate-400 mt-0.5">
                  <span className="uppercase text-emerald-400 font-semibold">{u.role}</span>
                  {u.team ? ` • ${u.team.name}` : ''}
                  {' • '}
                  <span
                    className={`uppercase font-semibold ${
                      u.approval_status === 'pending'
                        ? 'text-amber-300'
                        : u.approval_status === 'paused'
                        ? 'text-orange-400'
                        : u.approval_status === 'rejected'
                        ? 'text-rose-400'
                        : 'text-emerald-300'
                    }`}
                  >
                    {u.approval_status || 'approved'}
                  </span>
                </div>
              </div>

              {u.role !== 'admin' && (
                <div className="flex flex-wrap items-center gap-2">
                  {u.approval_status !== 'approved' && (
                    <button
                      type="button"
                      onClick={() => approveUser(u.id)}
                      className="rounded border border-emerald-500/40 bg-emerald-950/40 px-2.5 py-1 text-xs font-semibold text-emerald-300 hover:bg-emerald-900/50"
                    >
                      {u.approval_status === 'paused' ? 'Release' : 'Approve'}
                    </button>
                  )}
                  {u.approval_status === 'approved' && (
                    <button
                      type="button"
                      onClick={() => pauseUser(u.id)}
                      className="rounded border border-amber-500/40 bg-amber-950/40 px-2.5 py-1 text-xs font-semibold text-amber-300 hover:bg-amber-900/50"
                    >
                      Pause
                    </button>
                  )}
                  {u.approval_status !== 'rejected' && (
                    <button
                      type="button"
                      onClick={() => rejectUser(u.id)}
                      className="rounded border border-rose-500/40 bg-rose-950/40 px-2.5 py-1 text-xs font-semibold text-rose-300 hover:bg-rose-900/50"
                    >
                      Reject
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => deleteUser(u.id)}
                    className="rounded border border-slate-700 bg-slate-900 px-2.5 py-1 text-xs font-semibold text-rose-400 hover:bg-rose-950/50"
                  >
                    Delete
                  </button>
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {tab === 'registration' && (
        <div className="max-w-xl rounded-2xl border border-slate-800 bg-slate-900/70 p-6 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-lg font-bold text-white">Player Registration Window</h2>
              <p className="text-xs text-slate-400">
                Open or close player registration and schedule start/end dates for Team Managers
              </p>
            </div>
            <span
              className={`rounded-full px-3 py-1 text-xs font-bold uppercase ${
                regWindow.is_currently_open
                  ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'
                  : 'bg-rose-500/20 text-rose-300 border border-rose-500/40'
              }`}
            >
              {regWindow.is_currently_open ? 'OPEN' : 'CLOSED'}
            </span>
          </div>

          {regMessage && (
            <div className="rounded-lg border border-emerald-500/40 bg-emerald-950/40 px-3 py-2 text-sm text-emerald-300">
              {regMessage}
            </div>
          )}

          <form onSubmit={saveRegistrationWindow} className="space-y-4">
            <label className="flex items-center gap-3 rounded-lg border border-slate-800 bg-slate-950 px-4 py-3 cursor-pointer">
              <input
                type="checkbox"
                checked={regWindow.is_open}
                onChange={(e) => setRegWindow({ ...regWindow, is_open: e.target.checked })}
              />
              <span className="text-sm font-semibold text-white">
                Enable Player Registration (Open for Team Managers)
              </span>
            </label>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-xs text-slate-400 mb-1">Start Date &amp; Time</label>
                <input
                  type="datetime-local"
                  value={regWindow.starts_at}
                  onChange={(e) => setRegWindow({ ...regWindow, starts_at: e.target.value })}
                  onClick={(e) => e.currentTarget.showPicker?.()}
                  className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white [color-scheme:dark] cursor-pointer"
                />
              </div>
              <div>
                <label className="block text-xs text-slate-400 mb-1">End Date &amp; Time</label>
                <input
                  type="datetime-local"
                  value={regWindow.ends_at}
                  onChange={(e) => setRegWindow({ ...regWindow, ends_at: e.target.value })}
                  onClick={(e) => e.currentTarget.showPicker?.()}
                  className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white [color-scheme:dark] cursor-pointer"
                />
              </div>
            </div>

            <button
              type="submit"
              className="w-full rounded-lg bg-emerald-500 py-2.5 text-sm font-bold text-slate-950 hover:bg-emerald-400"
            >
              Save Registration Schedule
            </button>
          </form>
        </div>
      )}
    
      {postponeTarget && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 backdrop-blur-sm px-4"
          onClick={() => setPostponeTarget(null)}
          role="dialog"
          aria-modal="true"
          aria-label="Postpone match and notify public"
        >
          <form
            onSubmit={postponeFixture}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md rounded-3xl border border-amber-500/30 bg-slate-900 p-6 shadow-2xl space-y-4"
          >
            <div>
              <h2 className="text-lg font-extrabold text-white">Postpone Match</h2>
              <p className="mt-1 text-sm text-slate-300">
                {postponeTarget.home_team?.name} vs {postponeTarget.away_team?.name}
              </p>
              <p className="text-xs text-slate-400">
                Scheduled: {new Date(postponeTarget.scheduled_at).toLocaleString(undefined, {
                  weekday: 'long', day: 'numeric', month: 'long', year: 'numeric',
                  hour: 'numeric', minute: '2-digit',
                })}
              </p>
              <p className="mt-2 text-xs text-amber-300">
                This notice will be posted to all public users immediately.
              </p>
            </div>

            <div>
              <label className="block text-xs text-slate-400 mb-1">
                New Date &amp; Time (leave empty if not decided yet)
              </label>
              <input
                type="datetime-local"
                value={postponeForm.scheduled_at}
                onChange={(e) => setPostponeForm({ ...postponeForm, scheduled_at: e.target.value })}
                onClick={(e) => e.currentTarget.showPicker?.()}
                className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white [color-scheme:dark] cursor-pointer"
              />
            </div>

            <div>
              <label className="block text-xs text-slate-400 mb-1">Message to Public (optional)</label>
              <input
                type="text"
                maxLength={255}
                placeholder="e.g. Postponed due to heavy rain"
                value={postponeForm.message}
                onChange={(e) => setPostponeForm({ ...postponeForm, message: e.target.value })}
                className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white"
              />
            </div>

            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setPostponeTarget(null)}
                className="flex-1 rounded-lg border border-slate-700 bg-slate-800 py-2.5 text-sm font-bold text-white hover:bg-slate-700"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={postingPostpone}
                className="flex-1 rounded-lg bg-amber-500 py-2.5 text-sm font-bold text-slate-950 hover:bg-amber-400 disabled:opacity-60"
              >
                {postingPostpone ? 'Posting…' : 'Postpone & Notify Public'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
