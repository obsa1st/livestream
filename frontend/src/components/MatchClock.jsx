import { memo, useEffect, useRef, useState } from 'react';

function MatchClock({ fixture, compact = false }) {
  const clock = fixture?.clock_state || {
    is_running: false,
    elapsed_seconds: 0,
    period: 'PRE',
    stoppage_minutes: 0,
  };

  const [elapsed, setElapsed] = useState(Math.max(0, Math.floor(clock.elapsed_seconds || 0)));
  // Anchor to wall-clock time so the display stays correct even when the
  // browser throttles timers in a background tab.
  const anchorRef = useRef({ base: Math.max(0, Math.floor(clock.elapsed_seconds || 0)), at: Date.now() });

  useEffect(() => {
    const base = Math.max(0, Math.floor(clock.elapsed_seconds || 0));
    anchorRef.current = { base, at: Date.now() };
    setElapsed(base);
  }, [clock.elapsed_seconds, fixture?.status, fixture?.updated_at]);

  useEffect(() => {
    if (!clock.is_running) return;
    const tick = () => {
      if (document.hidden) return;
      const { base, at } = anchorRef.current;
      setElapsed(base + Math.floor((Date.now() - at) / 1000));
    };
    const id = setInterval(tick, 1000);
    document.addEventListener('visibilitychange', tick);
    return () => {
      clearInterval(id);
      document.removeEventListener('visibilitychange', tick);
    };
  }, [clock.is_running]);

  const totalSeconds = Math.max(0, Math.floor(elapsed));
  const mins = Math.floor(totalSeconds / 60);
  const secs = totalSeconds % 60;
  const formatted = `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;

  const statusBadge = () => {
    switch (fixture?.status) {
      case 'first_half':
      case 'second_half':
        return (
          <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/20 px-2.5 py-0.5 text-xs font-semibold text-emerald-300 border border-emerald-500/30">
            <span className="h-2 w-2 rounded-full bg-emerald-400 animate-pulse" />
            LIVE {clock.period}
          </span>
        );
      case 'halftime':
        return <span className="rounded-full bg-amber-500/20 px-2.5 py-0.5 text-xs font-semibold text-amber-300">HALF TIME</span>;
      case 'paused':
        return <span className="rounded-full bg-orange-500/20 px-2.5 py-0.5 text-xs font-semibold text-orange-300">PAUSED</span>;
      case 'full_time':
        return <span className="rounded-full bg-slate-700 px-2.5 py-0.5 text-xs font-semibold text-slate-200">FULL TIME</span>;
      case 'postponed':
        return <span className="rounded-full bg-amber-500/20 px-2.5 py-0.5 text-xs font-semibold text-amber-300 border border-amber-500/30">POSTPONED</span>;
      case 'cancelled':
        return <span className="rounded-full bg-rose-500/20 px-2.5 py-0.5 text-xs font-semibold text-rose-300 border border-rose-500/30">CANCELLED</span>;
      default:
        return <span className="rounded-full bg-slate-800 px-2.5 py-0.5 text-xs font-semibold text-slate-400">SCHEDULED</span>;
    }
  };

  if (compact) {
    return (
      <div className="flex items-center gap-2">
        {statusBadge()}
        {fixture?.status !== 'scheduled' && fixture?.status !== 'full_time' && (
          <span className="font-mono text-sm font-bold text-white">
            {formatted}
            {clock.stoppage_minutes > 0 && (
              <span className="ml-1 text-xs text-amber-400">+{clock.stoppage_minutes}</span>
            )}
          </span>
        )}
      </div>
    );
  }

  return (
    <div className="flex flex-col items-center gap-1.5">
      {statusBadge()}
      <div className="font-mono text-3xl font-extrabold tracking-tight text-white">
        {fixture?.status === 'scheduled' ? '00:00' : formatted}
        {clock.stoppage_minutes > 0 && (
          <span className="ml-2 text-lg font-bold text-amber-400">+{clock.stoppage_minutes}&apos;</span>
        )}
      </div>
    </div>
  );
}

export default memo(MatchClock);
