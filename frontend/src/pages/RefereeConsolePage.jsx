import { useEffect, useRef, useState } from 'react';
import { Play, Pause, Flag, Clock, Trash2, PlusCircle } from 'lucide-react';
import api from '../services/api';
import { socket } from '../services/socket';
import MatchClock from '../components/MatchClock';

const EVENT_TYPES = [
  'goal',
  'penalty_goal',
  'own_goal',
  'missed_penalty',
  'yellow_card',
  'red_card',
  'second_yellow',
  'substitution',
  'foul',
  'corner',
  'offside',
  'injury',
];


// Merge a server fixture into local state without losing the player
// lists, which control/broadcast payloads do not include.
function mergeFixture(prev, next) {
  if (!prev || !next) return next;
  return {
    ...prev,
    ...next,
    home_team: { ...prev.home_team, ...next.home_team, players: next.home_team?.players || prev.home_team?.players },
    away_team: { ...prev.away_team, ...next.away_team, players: next.away_team?.players || prev.away_team?.players },
    lineups: next.lineups || prev.lineups,
    officials: next.officials || prev.officials,
  };
}

function currentElapsed(fixture) {
  const clock = fixture?.clock_state || {};
  let elapsed = Math.max(0, Math.floor(clock.elapsed_seconds || 0));
  if (clock.is_running && clock.server_time) {
    elapsed += Math.max(0, Math.floor((Date.now() - new Date(clock.server_time).getTime()) / 1000));
  }
  return elapsed;
}

// Apply a control action locally first so the button responds instantly;
// the server response then reconciles, and errors roll back.
function optimisticControl(fixture, action, extra = {}) {
  const elapsed = currentElapsed(fixture);
  const clock = { ...(fixture.clock_state || {}), elapsed_seconds: elapsed };
  const next = { ...fixture, clock_state: clock };
  switch (action) {
    case 'start':
      next.status = 'first_half';
      Object.assign(clock, { is_running: true, elapsed_seconds: 0, period: '1H', current_minute: 1 });
      break;
    case 'pause':
      next.status = 'paused';
      clock.is_running = false;
      break;
    case 'resume':
      next.status = elapsed >= 2700 ? 'second_half' : 'first_half';
      clock.is_running = true;
      clock.period = elapsed >= 2700 ? '2H' : '1H';
      break;
    case 'halftime':
      next.status = 'halftime';
      Object.assign(clock, { is_running: false, elapsed_seconds: 2700, period: 'HT' });
      break;
    case 'start_second_half':
      next.status = 'second_half';
      Object.assign(clock, { is_running: true, elapsed_seconds: 2700, period: '2H', current_minute: 46 });
      break;
    case 'end':
      next.status = 'full_time';
      Object.assign(clock, { is_running: false, period: 'FT' });
      break;
    case 'set_stoppage_time':
      clock.stoppage_minutes = Number(extra.stoppage_minutes || 0);
      break;
    default:
      break;
  }
  clock.server_time = new Date().toISOString();
  return next;
}

function applyScore(fixture, eventType, teamId, delta) {
  if (!teamId) return fixture;
  const next = { ...fixture };
  const isHome = String(teamId) === String(fixture.home_team_id);
  if (['goal', 'penalty_goal'].includes(eventType)) {
    if (isHome) next.home_score = Math.max(0, next.home_score + delta);
    else next.away_score = Math.max(0, next.away_score + delta);
  } else if (eventType === 'own_goal') {
    if (isHome) next.away_score = Math.max(0, next.away_score + delta);
    else next.home_score = Math.max(0, next.home_score + delta);
  }
  return next;
}

export default function RefereeConsolePage() {
  const [fixtures, setFixtures] = useState([]);
  const [selectedId, setSelectedId] = useState('');
  const [fixture, setFixture] = useState(null);
  const [stoppageInput, setStoppageInput] = useState(0);
  const [pendingAction, setPendingAction] = useState(null);
  const [recording, setRecording] = useState(false);
  const [deletingId, setDeletingId] = useState(null);
  const [actionError, setActionError] = useState('');
  const fixturesRef = useRef([]);

  const [eventForm, setEventForm] = useState({
    team_id: '',
    player_id: '',
    assist_player_id: '',
    event_type: 'goal',
    minute: 1,
    extra_minute: 0,
    period: '1H',
    notes: '',
  });

  useEffect(() => {
    api.get('/fixtures').then((res) => {
      fixturesRef.current = res.data;
      setFixtures(res.data);
      const active = res.data.find((f) => f.status !== 'full_time') || res.data[0];
      if (active) {
        // Show the match instantly from the list; detail loads behind it.
        setFixture(active);
        setSelectedId(String(active.id));
      }
    });
  }, []);

  const loadFixture = async (id) => {
    if (!id) return;
    const res = await api.get(`/fixtures/${id}`);
    setFixture((prev) => mergeFixture(prev?.id === res.data.id ? prev : null, res.data));
    setEventForm((prev) => ({
      ...prev,
      team_id: String(res.data.home_team_id),
      minute: res.data.clock_state?.current_minute || 1,
      period: res.data.clock_state?.period === '2H' ? '2H' : '1H',
    }));
  };

  useEffect(() => {
    if (!selectedId) return;
    const fromList = fixturesRef.current.find((f) => String(f.id) === String(selectedId));
    if (fromList) setFixture((prev) => (prev?.id === fromList.id ? prev : fromList));
    loadFixture(selectedId);
    socket.emit('join_match', Number(selectedId));

    const onUpdate = (payload) => {
      if (String(payload?.fixture?.id) === String(selectedId)) {
        setFixture((prev) => mergeFixture(prev, payload.fixture));
      }
    };
    socket.on('match_updated', onUpdate);
    return () => {
      socket.emit('leave_match', Number(selectedId));
      socket.off('match_updated', onUpdate);
    };
  }, [selectedId]);

  const sendControl = async (action, extra = {}) => {
    if (!fixture || pendingAction) return;
    const previous = fixture;
    setActionError('');
    setPendingAction(action);
    setFixture(optimisticControl(fixture, action, extra));
    try {
      const res = await api.post(`/fixtures/${selectedId}/control`, { action, ...extra });
      setFixture((prev) => mergeFixture(prev, res.data));
    } catch {
      setFixture(previous);
      setActionError('That action could not be saved. Check your connection and try again.');
    } finally {
      setPendingAction(null);
    }
  };

  const handleRecordEvent = async (e) => {
    e.preventDefault();
    if (!fixture || recording) return;
    const previous = fixture;
    const payload = {
      ...eventForm,
      team_id: eventForm.team_id ? Number(eventForm.team_id) : null,
      player_id: eventForm.player_id ? Number(eventForm.player_id) : null,
      assist_player_id: eventForm.assist_player_id ? Number(eventForm.assist_player_id) : null,
      minute: Number(eventForm.minute),
      extra_minute: Number(eventForm.extra_minute),
    };
    const player = activePlayers.find((pl) => String(pl.id) === String(payload.player_id));
    const optimistic = applyScore(
      {
        ...fixture,
        events: [
          ...(fixture.events || []),
          { ...payload, id: `temp-${Date.now()}`, player: player || null },
        ],
      },
      payload.event_type,
      payload.team_id,
      1
    );
    setActionError('');
    setRecording(true);
    setFixture(optimistic);
    try {
      const res = await api.post(`/fixtures/${selectedId}/events`, payload);
      // The response already carries the updated fixture; no second
      // reload request is needed.
      if (res.data?.fixture) setFixture((prev) => mergeFixture(prev, res.data.fixture));
    } catch {
      setFixture(previous);
      setActionError('The event could not be saved. Check your connection and try again.');
    } finally {
      setRecording(false);
    }
  };

  const handleDeleteEvent = async (eventId) => {
    if (!fixture || deletingId) return;
    const previous = fixture;
    const removed = (fixture.events || []).find((ev) => ev.id === eventId);
    setActionError('');
    setDeletingId(eventId);
    setFixture(
      applyScore(
        { ...fixture, events: (fixture.events || []).filter((ev) => ev.id !== eventId) },
        removed?.event_type,
        removed?.team_id,
        -1
      )
    );
    try {
      await api.delete(`/fixtures/${selectedId}/events/${eventId}`);
    } catch {
      setFixture(previous);
      setActionError('The event could not be deleted. Check your connection and try again.');
    } finally {
      setDeletingId(null);
    }
  };

  const activePlayers =
    !fixture
      ? []
      : String(eventForm.team_id) === String(fixture.home_team_id)
      ? fixture.home_team?.players || []
      : fixture.away_team?.players || [];

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-white">Referee Live Match Console</h1>
          <p className="text-sm text-slate-400">Control match clock, stoppage time, and live match events</p>
        </div>

        <select
          value={selectedId}
          onChange={(e) => setSelectedId(e.target.value)}
          className="rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-sm text-white"
        >
          {fixtures.map((f) => (
            <option key={f.id} value={f.id}>
              {f.home_team?.short_code} vs {f.away_team?.short_code} ({f.status})
            </option>
          ))}
        </select>
      </div>

      {(pendingAction || actionError) && (
        <div
          className={`rounded-xl border px-4 py-2.5 text-sm ${
            actionError
              ? 'border-rose-500/40 bg-rose-950/40 text-rose-200'
              : 'border-slate-800 bg-slate-900/70 text-slate-300'
          }`}
          role="status"
        >
          {actionError || 'Saving…'}
        </div>
      )}

      {fixture && (
        <>
          {/* Match Clock & State Controls */}
          <div className="rounded-2xl border border-slate-800 bg-slate-900/80 p-6 grid gap-6 md:grid-cols-3 items-center">
            <div className="text-center md:text-left">
              <div className="text-xs uppercase text-slate-400">Live Scoreboard</div>
              <div className="mt-1 text-2xl font-black text-white">
                {fixture.home_team?.short_code} {fixture.home_score} - {fixture.away_score} {fixture.away_team?.short_code}
              </div>
            </div>

            <div className="flex justify-center">
              <MatchClock fixture={fixture} />
            </div>

            <div className="flex flex-wrap justify-center md:justify-end gap-2">
              {fixture.status === 'scheduled' && (
                <button
                  disabled={Boolean(pendingAction)}
                  onClick={() => sendControl('start')}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-500 px-4 py-2 text-xs font-bold text-slate-950 hover:bg-emerald-400 disabled:opacity-60"
                >
                  <Play className="h-4 w-4" /> Start Match
                </button>
              )}
              {['first_half', 'second_half'].includes(fixture.status) && (
                <button
                  disabled={Boolean(pendingAction)}
                  onClick={() => sendControl('pause')}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-amber-500 px-3.5 py-2 text-xs font-bold text-slate-950 hover:bg-amber-400"
                >
                  <Pause className="h-4 w-4" /> Pause
                </button>
              )}
              {fixture.status === 'paused' && (
                <button
                  disabled={Boolean(pendingAction)}
                  onClick={() => sendControl('resume')}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-500 px-3.5 py-2 text-xs font-bold text-slate-950 hover:bg-emerald-400"
                >
                  <Play className="h-4 w-4" /> Resume
                </button>
              )}
              {fixture.status === 'first_half' && (
                <button
                  disabled={Boolean(pendingAction)}
                  onClick={() => sendControl('halftime')}
                  className="rounded-lg border border-slate-700 bg-slate-800 px-3.5 py-2 text-xs font-bold text-white hover:bg-slate-700"
                >
                  Half-Time
                </button>
              )}
              {fixture.status === 'halftime' && (
                <button
                  disabled={Boolean(pendingAction)}
                  onClick={() => sendControl('start_second_half')}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-500 px-3.5 py-2 text-xs font-bold text-slate-950 hover:bg-emerald-400"
                >
                  <Play className="h-4 w-4" /> Start 2nd Half
                </button>
              )}
              {['first_half', 'second_half', 'paused', 'halftime'].includes(fixture.status) && (
                <button
                  disabled={Boolean(pendingAction)}
                  onClick={() => sendControl('end')}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-rose-600 px-3.5 py-2 text-xs font-bold text-white hover:bg-rose-500"
                >
                  <Flag className="h-4 w-4" /> End Match
                </button>
              )}
            </div>
          </div>

          {/* Stoppage Time & Event Recorder */}
          <div className="grid gap-6 lg:grid-cols-2">
            <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-6 space-y-5">
              <div className="flex items-center justify-between border-b border-slate-800 pb-4">
                <span className="inline-flex items-center gap-2 text-sm font-bold text-white">
                  <Clock className="h-4 w-4 text-amber-400" /> Stoppage Time
                </span>
                <div className="flex items-center gap-2">
                  <input
                    type="number"
                    min={0}
                    max={30}
                    value={stoppageInput}
                    onChange={(e) => setStoppageInput(e.target.value)}
                    className="w-20 rounded-lg border border-slate-700 bg-slate-950 px-2.5 py-1.5 text-sm text-white"
                  />
                  <button
                  disabled={Boolean(pendingAction)}
                  onClick={() => sendControl('set_stoppage_time', { stoppage_minutes: Number(stoppageInput) })}
                    className="rounded-lg bg-amber-500 px-3 py-1.5 text-xs font-bold text-slate-950 hover:bg-amber-400"
                  >
                    Set +Min
                  </button>
                </div>
              </div>

              <form onSubmit={handleRecordEvent} className="space-y-4">
                <h3 className="text-base font-bold text-white flex items-center gap-2">
                  <PlusCircle className="h-4 w-4 text-emerald-400" /> Record Match Event
                </h3>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs text-slate-400 mb-1">Event Type</label>
                    <select
                      value={eventForm.event_type}
                      onChange={(e) => setEventForm({ ...eventForm, event_type: e.target.value })}
                      className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white"
                    >
                      {EVENT_TYPES.map((t) => (
                        <option key={t} value={t}>
                          {t.replace('_', ' ').toUpperCase()}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs text-slate-400 mb-1">Team</label>
                    <select
                      value={eventForm.team_id}
                      onChange={(e) => setEventForm({ ...eventForm, team_id: e.target.value, player_id: '', assist_player_id: '' })}
                      className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white"
                    >
                      <option value={fixture.home_team_id}>{fixture.home_team?.name}</option>
                      <option value={fixture.away_team_id}>{fixture.away_team?.name}</option>
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs text-slate-400 mb-1">
                      {eventForm.event_type === 'substitution' ? 'Player In' : 'Player'}
                    </label>
                    <select
                      value={eventForm.player_id}
                      onChange={(e) => setEventForm({ ...eventForm, player_id: e.target.value })}
                      className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white"
                    >
                      <option value="">-- Optional --</option>
                      {activePlayers.map((p) => (
                        <option key={p.id} value={p.id}>
                          #{p.squad_number} {p.full_name} ({p.position})
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs text-slate-400 mb-1">
                      {eventForm.event_type === 'substitution' ? 'Player Out' : 'Assist Player'}
                    </label>
                    <select
                      value={eventForm.assist_player_id}
                      onChange={(e) => setEventForm({ ...eventForm, assist_player_id: e.target.value })}
                      className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white"
                    >
                      <option value="">-- Optional --</option>
                      {activePlayers.map((p) => (
                        <option key={p.id} value={p.id}>
                          #{p.squad_number} {p.full_name}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="block text-xs text-slate-400 mb-1">Minute</label>
                    <input
                      type="number"
                      min={1}
                      max={150}
                      required
                      value={eventForm.minute}
                      onChange={(e) => setEventForm({ ...eventForm, minute: e.target.value })}
                      className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white"
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-slate-400 mb-1">Extra Min (+)</label>
                    <input
                      type="number"
                      min={0}
                      max={30}
                      value={eventForm.extra_minute}
                      onChange={(e) => setEventForm({ ...eventForm, extra_minute: e.target.value })}
                      className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white"
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-slate-400 mb-1">Period</label>
                    <select
                      value={eventForm.period}
                      onChange={(e) => setEventForm({ ...eventForm, period: e.target.value })}
                      className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white"
                    >
                      <option value="1H">1H</option>
                      <option value="2H">2H</option>
                      <option value="ET1">ET1</option>
                      <option value="ET2">ET2</option>
                    </select>
                  </div>
                </div>

                <input
                  type="text"
                  placeholder="Optional referee notes..."
                  value={eventForm.notes}
                  onChange={(e) => setEventForm({ ...eventForm, notes: e.target.value })}
                  className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white"
                />

                <button
                  type="submit"
                  disabled={recording}
                  className="w-full rounded-lg bg-emerald-500 py-2.5 text-sm font-bold text-slate-950 hover:bg-emerald-400 disabled:opacity-60"
                >
                  {recording ? 'Recording…' : 'Record Event & Broadcast Live'}
                </button>
              </form>
            </div>

            {/* Recorded Events Log */}
            <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-6">
              <h3 className="text-base font-bold text-white mb-4">Recorded Events</h3>
              <div className="space-y-2.5 max-h-[460px] overflow-y-auto pr-1">
                {(fixture.events || []).map((ev) => (
                  <div
                    key={ev.id}
                    className="flex items-center justify-between rounded-xl border border-slate-800 bg-slate-950/70 px-3.5 py-2.5 text-sm"
                  >
                    <div>
                      <span className="font-mono text-xs font-bold text-emerald-400 mr-2">
                        {ev.minute}{ev.extra_minute > 0 ? `+${ev.extra_minute}` : ''}&apos;
                      </span>
                      <span className="font-semibold text-white uppercase text-xs mr-2">
                        {ev.event_type.replace('_', ' ')}
                      </span>
                      <span className="text-slate-300">{ev.player?.full_name || ev.notes || ''}</span>
                    </div>
                    <button
                      disabled={deletingId === ev.id}
                      onClick={() => handleDeleteEvent(ev.id)}
                      className="text-slate-500 hover:text-rose-400"
                      title="Delete event"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
