import { memo, useState } from 'react';
import { Link } from 'react-router-dom';
import { MapPin, Calendar, ChevronDown, ChevronUp } from 'lucide-react';
import MatchClock from './MatchClock';

const EVENT_ICON = {
  goal: '⚽',
  penalty_goal: '⚽(P)',
  own_goal: '⚽(OG)',
  yellow_card: '🟨',
  red_card: '🟥',
  second_yellow: '🟨🟥',
  substitution: '🔄',
  foul: '⚠️',
  corner: '🚩',
  offside: '🏳️',
  injury: '🩹',
};

// Memoized: when one match updates over the socket, the other cards
// keep their fixture object identity and skip re-rendering.
function LiveScoreboardCard({ fixture }) {
  const [showEvents, setShowEvents] = useState(false);
  const isLive = ['first_half', 'second_half', 'halftime', 'paused'].includes(fixture.status);
  const events = fixture.events || [];

  return (
    <Link
      to={`/matches/${fixture.id}`}
      className={`block rounded-2xl border p-5 transition hover:border-emerald-500/50 ${
        isLive
          ? 'border-emerald-500/40 bg-gradient-to-br from-slate-900 via-slate-900 to-emerald-950/30 shadow-lg shadow-emerald-950/20'
          : 'border-slate-800 bg-slate-900/70'
      }`}
    >
      <div className="flex items-center justify-between text-xs text-slate-400 mb-4">
        <span className="font-semibold uppercase tracking-wider text-slate-300">
          {fixture.competition?.short_name || 'COMP'} {fixture.matchday ? `• MD ${fixture.matchday}` : ''}
        </span>
        <MatchClock fixture={fixture} compact />
      </div>

      <div className="grid grid-cols-3 items-center gap-2 sm:gap-4">
        <div className="text-right min-w-0">
          <div className="text-sm sm:text-lg font-bold text-white truncate">
            {fixture.home_team?.name}
          </div>
          <div className="text-[11px] sm:text-xs font-mono text-slate-400">{fixture.home_team?.short_code}</div>
        </div>

        <div className="flex items-center justify-center">
          <div className="rounded-xl bg-slate-950 border border-slate-800 px-3 sm:px-4 py-1.5 sm:py-2 font-mono text-xl sm:text-2xl font-extrabold text-white tracking-wider whitespace-nowrap">
            {fixture.home_score} <span className="text-slate-600">:</span> {fixture.away_score}
          </div>
        </div>

        <div className="text-left min-w-0">
          <div className="text-sm sm:text-lg font-bold text-white truncate">
            {fixture.away_team?.name}
          </div>
          <div className="text-[11px] sm:text-xs font-mono text-slate-400">{fixture.away_team?.short_code}</div>
        </div>
      </div>

      {fixture.status === 'postponed' && (
        <div className="mt-4 rounded-xl border border-amber-500/40 bg-amber-950/40 px-3.5 py-2.5 text-center text-xs text-amber-100">
          {fixture.postpone_message || 'This match has been postponed.'}
          {fixture.original_scheduled_at &&
          fixture.scheduled_at !== fixture.original_scheduled_at ? (
            <span className="block mt-1 font-semibold text-emerald-300">
              New date: {new Date(fixture.scheduled_at).toLocaleString()}
            </span>
          ) : (
            <span className="block mt-1 font-semibold text-amber-300">New date to be announced</span>
          )}
        </div>
      )}

      {events.length > 0 && (
        <div className="mt-4 border-t border-slate-800/80 pt-3">
          <button
            type="button"
            onClick={(e) => {
              e.preventDefault();
              e.stopPropagation();
              setShowEvents((prev) => !prev);
            }}
            className="w-full flex items-center justify-center gap-1.5 rounded-lg border border-slate-800 bg-slate-950/70 py-1.5 text-xs font-semibold text-slate-300 hover:text-white hover:border-slate-700 transition"
          >
            {showEvents ? (
              <>
                <ChevronUp className="h-3.5 w-3.5 text-emerald-400" />
                Hide Events ({events.length})
              </>
            ) : (
              <>
                <ChevronDown className="h-3.5 w-3.5 text-emerald-400" />
                Show Events ({events.length})
              </>
            )}
          </button>

          {showEvents && (
            <div className="mt-3 grid grid-cols-2 gap-3">
              {/* Home Team Events (Left Side) */}
              <div className="space-y-1.5">
                {events
                  .filter((ev) => ev.team_id === fixture.home_team_id)
                  .map((ev) => (
                    <div
                      key={ev.id}
                      className="flex items-center justify-end gap-1.5 rounded-lg bg-slate-950/70 border border-slate-800/80 px-2.5 py-1 text-xs text-right"
                    >
                      <span className="text-white truncate">
                        {ev.player?.full_name || ev.event_type.replace('_', ' ')}
                      </span>
                      <span className="shrink-0">{EVENT_ICON[ev.event_type] || '•'}</span>
                      <span className="font-mono font-bold text-emerald-400 shrink-0">
                        {ev.minute}{ev.extra_minute > 0 ? `+${ev.extra_minute}` : ''}&apos;
                      </span>
                    </div>
                  ))}
              </div>

              {/* Away Team Events (Right Side) */}
              <div className="space-y-1.5">
                {events
                  .filter((ev) => ev.team_id === fixture.away_team_id)
                  .map((ev) => (
                    <div
                      key={ev.id}
                      className="flex items-center justify-start gap-1.5 rounded-lg bg-slate-950/70 border border-slate-800/80 px-2.5 py-1 text-xs text-left"
                    >
                      <span className="font-mono font-bold text-emerald-400 shrink-0">
                        {ev.minute}{ev.extra_minute > 0 ? `+${ev.extra_minute}` : ''}&apos;
                      </span>
                      <span className="shrink-0">{EVENT_ICON[ev.event_type] || '•'}</span>
                      <span className="text-white truncate">
                        {ev.player?.full_name || ev.event_type.replace('_', ' ')}
                      </span>
                    </div>
                  ))}
              </div>
            </div>
          )}
        </div>
      )}

      <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-slate-800/80 pt-3 text-xs text-slate-400">
        <span className="inline-flex items-center gap-1">
          <MapPin className="h-3.5 w-3.5" /> {fixture.venue || 'TBD'}
        </span>
        <span className="inline-flex items-center gap-1">
          <Calendar className="h-3.5 w-3.5" />
          {new Date(fixture.scheduled_at).toLocaleString()}
        </span>
      </div>
    </Link>
  );
}

export default memo(LiveScoreboardCard);
