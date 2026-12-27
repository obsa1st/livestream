import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { FileDown, FileSpreadsheet } from 'lucide-react';
import api, { API_URL } from '../services/api';
import { socket } from '../services/socket';
import MatchClock from '../components/MatchClock';
import { useAuth } from '../context/AuthContext';

export default function MatchDetailPage() {
  const { id } = useParams();
  const { user } = useAuth();
  const canSeeOfficials = user?.role === 'referee';
  const [report, setReport] = useState(null);
  const [loading, setLoading] = useState(true);
  const [latestEvent, setLatestEvent] = useState(null);

  const fetchReport = async () => {
    try {
      const res = await api.get(`/fixtures/${id}/report`);
      setReport(res.data);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchReport();
    socket.emit('join_match', Number(id));

    const onUpdate = (payload) => {
      if (String(payload?.fixture?.id || payload?.fixture_id) === String(id)) {
        if (payload?.latest_event) {
          setLatestEvent(payload.latest_event);
        }
        fetchReport();
      }
    };

    socket.on('match_updated', onUpdate);
    socket.on('lineup_updated', onUpdate);

    return () => {
      socket.emit('leave_match', Number(id));
      socket.off('match_updated', onUpdate);
      socket.off('lineup_updated', onUpdate);
    };
  }, [id]);

  if (loading) return <div className="py-16 text-center text-slate-400">Loading match center...</div>;
  if (!report) return <div className="py-16 text-center text-rose-400">Match not found.</div>;

  const { fixture, statistics } = report;
  const homeLineup = (fixture.lineups || []).filter((l) => l.team_id === fixture.home_team_id);
  const awayLineup = (fixture.lineups || []).filter((l) => l.team_id === fixture.away_team_id);

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 space-y-8">
      {/* Scoreboard Header */}
      <div className="rounded-2xl border border-slate-800 bg-gradient-to-b from-slate-900 to-slate-950 p-6 sm:p-8">
        <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
          <div className="text-xs font-semibold uppercase tracking-wider text-slate-400">
            {fixture.competition?.name} • {fixture.venue || 'TBD'}
          </div>
          <div className="flex gap-2">
            <a
              href={`${API_URL}/fixtures/${fixture.id}/report/pdf`}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-900 px-3 py-1.5 text-xs font-medium text-slate-200 hover:bg-slate-800"
            >
              <FileDown className="h-3.5 w-3.5 text-rose-400" /> Export PDF
            </a>
            <a
              href={`${API_URL}/fixtures/${fixture.id}/report/excel`}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-900 px-3 py-1.5 text-xs font-medium text-slate-200 hover:bg-slate-800"
            >
              <FileSpreadsheet className="h-3.5 w-3.5 text-emerald-400" /> Export Excel
            </a>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 items-center gap-4">
          <div className="text-center sm:text-right">
            <h2 className="text-xl sm:text-3xl font-extrabold text-white">{fixture.home_team?.name}</h2>
            <p className="text-xs text-slate-400 mt-1">Coach: {fixture.home_team?.coach_name || '-'}</p>
          </div>

          <div className="flex flex-col items-center gap-3">
            <div className="rounded-2xl border border-slate-800 bg-slate-950 px-6 py-3 font-mono text-3xl sm:text-5xl font-black text-white">
              {fixture.home_score} <span className="text-slate-600">-</span> {fixture.away_score}
            </div>
            <MatchClock fixture={fixture} />
          </div>

          <div className="text-center sm:text-left">
            <h2 className="text-xl sm:text-3xl font-extrabold text-white">{fixture.away_team?.name}</h2>
            <p className="text-xs text-slate-400 mt-1">Coach: {fixture.away_team?.coach_name || '-'}</p>
          </div>
        </div>
      </div>

      {/* Live Event Alert */}
      {latestEvent && (
        <div className="rounded-xl border border-emerald-500/40 bg-emerald-950/40 px-4 py-3 text-sm text-emerald-100 flex items-center justify-between">
          <div>
            <span className="font-bold uppercase text-emerald-400 mr-2">Just Happened:</span>
            <span className="font-mono text-emerald-300 mr-2">{latestEvent.minute}&apos;</span>
            <span className="uppercase font-semibold">{latestEvent.event_type.replace('_', ' ')}</span>
            {latestEvent.player?.full_name ? ` — ${latestEvent.player.full_name}` : ''}
          </div>
          <button onClick={() => setLatestEvent(null)} className="text-xs text-slate-400 hover:text-white">
            Dismiss
          </button>
        </div>
      )}

      {/* Events & Stats Grid */}
      <div className="grid gap-6 lg:grid-cols-3">
        {/* Timeline */}
        <div className="lg:col-span-2 rounded-2xl border border-slate-800 bg-slate-900/60 p-6">
          <h3 className="text-base font-bold text-white mb-4">Live Match Timeline</h3>
          {fixture.events?.length === 0 ? (
            <p className="text-sm text-slate-400">No events recorded yet.</p>
          ) : (
            <div className="space-y-2.5">
              {fixture.events.map((ev) => {
                const isHome = ev.team_id === fixture.home_team_id;
                const isAway = ev.team_id === fixture.away_team_id;

                if (!isHome && !isAway) {
                  return (
                    <div
                      key={ev.id}
                      className="flex items-center justify-center gap-2 rounded-xl border border-slate-800/80 bg-slate-950/60 px-4 py-2 text-xs text-slate-300"
                    >
                      <span className="font-mono font-bold text-emerald-400">
                        {ev.minute}{ev.extra_minute > 0 ? `+${ev.extra_minute}` : ''}&apos;
                      </span>
                      <span className="uppercase font-semibold">{ev.event_type.replace('_', ' ')}</span>
                      {ev.notes && <span className="text-slate-400">— {ev.notes}</span>}
                    </div>
                  );
                }

                return (
                  <div key={ev.id} className="grid grid-cols-2 gap-3 items-center">
                    <div className={isHome ? 'flex justify-end' : ''}>
                      {isHome && (
                        <div className="inline-flex items-center gap-2 rounded-xl border border-slate-800/80 bg-slate-950/70 px-3 py-2 text-sm text-right">
                          <span className="font-medium text-white">
                            {ev.player?.full_name || ev.notes || ev.event_type.replace('_', ' ')}
                          </span>
                          {ev.assist_player && (
                            <span className="text-xs text-slate-400">
                              ({ev.event_type === 'substitution' ? `Out: ${ev.assist_player.full_name}` : `Ast: ${ev.assist_player.full_name}`})
                            </span>
                          )}
                          <span className="rounded bg-slate-800 px-2 py-0.5 text-[11px] uppercase font-semibold text-slate-200">
                            {ev.event_type.replace('_', ' ')}
                          </span>
                          <span className="font-mono text-xs font-bold text-emerald-400">
                            {ev.minute}{ev.extra_minute > 0 ? `+${ev.extra_minute}` : ''}&apos;
                          </span>
                        </div>
                      )}
                    </div>

                    <div className={isAway ? 'flex justify-start' : ''}>
                      {isAway && (
                        <div className="inline-flex items-center gap-2 rounded-xl border border-slate-800/80 bg-slate-950/70 px-3 py-2 text-sm text-left">
                          <span className="font-mono text-xs font-bold text-emerald-400">
                            {ev.minute}{ev.extra_minute > 0 ? `+${ev.extra_minute}` : ''}&apos;
                          </span>
                          <span className="rounded bg-slate-800 px-2 py-0.5 text-[11px] uppercase font-semibold text-slate-200">
                            {ev.event_type.replace('_', ' ')}
                          </span>
                          <span className="font-medium text-white">
                            {ev.player?.full_name || ev.notes || ev.event_type.replace('_', ' ')}
                          </span>
                          {ev.assist_player && (
                            <span className="text-xs text-slate-400">
                              ({ev.event_type === 'substitution' ? `Out: ${ev.assist_player.full_name}` : `Ast: ${ev.assist_player.full_name}`})
                            </span>
                          )}
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Team Statistics */}
        <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-6">
          <h3 className="text-base font-bold text-white mb-4">Match Statistics</h3>
          <div className="space-y-3">
            {Object.keys(statistics.home).map((metric) => (
              <div key={metric} className="flex items-center justify-between text-sm border-b border-slate-800/60 pb-2">
                <span className="font-mono font-bold text-white w-10">{statistics.home[metric]}</span>
                <span className="text-xs uppercase tracking-wider text-slate-400">
                  {metric.replace('_', ' ')}
                </span>
                <span className="font-mono font-bold text-white w-10 text-right">{statistics.away[metric]}</span>
              </div>
            ))}
          </div>

          {canSeeOfficials && (
            <>
              <h4 className="text-sm font-bold text-white mt-6 mb-2">Match Officials</h4>
              <div className="space-y-1.5 text-xs text-slate-300">
                {fixture.officials?.length ? (
                  fixture.officials.map((o) => (
                    <div key={o.id} className="flex justify-between">
                      <span className="text-slate-400 uppercase">{o.role.replace('_', ' ')}</span>
                      <span className="font-medium text-white">{o.referee?.name}</span>
                    </div>
                  ))
                ) : (
                  <p className="text-slate-500">No officials assigned.</p>
                )}
              </div>
            </>
          )}
        </div>
      </div>

      {/* Lineups */}
      <div className="grid gap-6 md:grid-cols-2">
        {[
          { label: fixture.home_team?.name, list: homeLineup },
          { label: fixture.away_team?.name, list: awayLineup },
        ].map((side) => (
          <div key={side.label} className="rounded-2xl border border-slate-800 bg-slate-900/60 p-6">
            <h3 className="text-base font-bold text-white mb-4">{side.label} Lineup</h3>
            {side.list.length === 0 ? (
              <p className="text-sm text-slate-400">Lineup not submitted yet.</p>
            ) : (
              <div className="space-y-2 text-sm">
                {side.list.map((l) => (
                  <div key={l.id} className="flex items-center justify-between rounded-lg bg-slate-950/60 px-3 py-2">
                    <div className="flex items-center gap-2.5">
                      <span className="font-mono text-xs font-bold text-emerald-400 w-6">#{l.shirt_number}</span>
                      <span className="text-white font-medium">
                        {l.player?.full_name} {l.is_captain ? '(C)' : ''}
                      </span>
                    </div>
                    <span className="text-xs text-slate-400">
                      {l.is_starter ? 'Starter' : 'Sub'} • {l.position_slot || l.player?.position}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
