import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import api, { API_URL } from '../services/api';
import LiveScoreboardCard from '../components/LiveScoreboardCard';

const CACHE_KEY = 'fmcs_fixtures_cache';
const DEFAULT_PROD_API = 'https://livestream-tx94.onrender.com/api';

function readCachedFixtures() {
  try {
    const raw = localStorage.getItem(CACHE_KEY);
    const parsed = raw ? JSON.parse(raw) : null;
    return Array.isArray(parsed) && parsed.length > 0 ? parsed : null;
  } catch {
    return null;
  }
}

export default function PublicScoreboardPage() {
  // Show the last known fixtures instantly on repeat visits while fresh
  // data loads in the background.
  const [fixtures, setFixtures] = useState(() => readCachedFixtures() || []);
  const [filter, setFilter] = useState('all');
  const [loading, setLoading] = useState(() => !readCachedFixtures());
  const [slow, setSlow] = useState(false);
  const [error, setError] = useState(false);
  const [liveBanner, setLiveBanner] = useState(null);
  const firstLoadRef = useRef(true);

  const loadFixtures = useCallback(async () => {
    setError(false);
    const slowTimer = setTimeout(() => setSlow(true), 4000);
    try {
      // Reuse the fetch index.html started in parallel with the bundle,
      // but only when it targeted the same API this build uses.
      let data = null;
      if (firstLoadRef.current && window.__fixturesPromise && API_URL === DEFAULT_PROD_API) {
        data = await window.__fixturesPromise;
        window.__fixturesPromise = null;
      }
      if (!Array.isArray(data)) {
        const res = await api.get('/fixtures');
        data = res.data;
      }
      setFixtures(data);
    } catch {
      setError(true);
    } finally {
      firstLoadRef.current = false;
      clearTimeout(slowTimer);
      setSlow(false);
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadFixtures();
  }, [loadFixtures]);

  // Keep the instant-load cache fresh, including live socket updates.
  useEffect(() => {
    if (fixtures.length === 0) return;
    try {
      localStorage.setItem(CACHE_KEY, JSON.stringify(fixtures));
    } catch {
      // Storage full/blocked: caching is best-effort only.
    }
  }, [fixtures]);

  useEffect(() => {
    // Load socket.io after first paint so it is not part of the initial
    // bundle a visitor has to download before seeing scores.
    let cancelled = false;
    let socketRef = null;

    const onMatchUpdated = (payload) => {
      if (!payload?.fixture) return;
      setFixtures((prev) =>
        prev.map((f) => (f.id === payload.fixture.id ? { ...f, ...payload.fixture } : f))
      );
      if (payload.latest_event) {
        setLiveBanner({
          fixture: payload.fixture,
          event: payload.latest_event,
        });
      }
    };

    const onFixtureDeleted = (payload) => {
      if (!payload?.fixture_id) return;
      setFixtures((prev) => prev.filter((f) => f.id !== payload.fixture_id));
    };

    import('../services/socket').then(({ socket }) => {
      if (cancelled) return;
      socketRef = socket;
      socket.on('match_updated', onMatchUpdated);
      socket.on('fixture_deleted', onFixtureDeleted);
    });

    return () => {
      cancelled = true;
      if (socketRef) {
        socketRef.off('match_updated', onMatchUpdated);
        socketRef.off('fixture_deleted', onFixtureDeleted);
      }
    };
  }, []);

  const filtered = useMemo(() => {
    // Live matches always come first, then upcoming (soonest first),
    // postponed, finished (most recent first), cancelled last.
    const rank = (f) => {
      if (['first_half', 'second_half', 'halftime', 'paused'].includes(f.status)) return 0;
      if (f.status === 'scheduled') return 1;
      if (f.status === 'postponed') return 2;
      if (f.status === 'full_time') return 3;
      return 4;
    };
    return fixtures
      .filter((f) => {
        if (filter === 'live') return rank(f) === 0;
        if (filter === 'upcoming') return ['scheduled', 'postponed'].includes(f.status);
        if (filter === 'finished') return f.status === 'full_time';
        return true;
      })
      .sort((a, b) => {
        const byRank = rank(a) - rank(b);
        if (byRank !== 0) return byRank;
        const aTime = new Date(a.scheduled_at).getTime() || 0;
        const bTime = new Date(b.scheduled_at).getTime() || 0;
        // Finished: newest first. Everything else: soonest first.
        return a.status === 'full_time' ? bTime - aTime : aTime - bTime;
      });
  }, [fixtures, filter]);

  const postponed = fixtures.filter((f) => f.status === 'postponed');
  const formatDayTime = (value) =>
    value
      ? new Date(value).toLocaleString(undefined, {
          weekday: 'long',
          day: 'numeric',
          month: 'long',
          year: 'numeric',
          hour: 'numeric',
          minute: '2-digit',
        })
      : null;

  return (
    <div className="mx-auto max-w-7xl px-4 py-8">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-8">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-white">Live Match Center</h1>
          <p className="text-sm text-slate-400">Real-time scores, match clocks, and upcoming fixtures</p>
        </div>

        <div className="flex flex-wrap gap-2">
          {['all', 'live', 'upcoming', 'finished'].map((tab) => (
            <button
              key={tab}
              onClick={() => setFilter(tab)}
              className={`rounded-lg px-3.5 py-1.5 text-xs font-semibold uppercase tracking-wider transition ${
                filter === tab
                  ? 'bg-emerald-500 text-slate-950'
                  : 'bg-slate-900 text-slate-300 border border-slate-800 hover:bg-slate-800'
              }`}
            >
              {tab}
            </button>
          ))}
        </div>
      </div>

      {liveBanner && (
        <div className="mb-6 rounded-xl border border-emerald-500/40 bg-emerald-950/40 px-4 py-3 text-sm text-emerald-100 flex items-center justify-between gap-3">
          <div>
            <span className="font-bold uppercase text-emerald-400 mr-2">Live Event:</span>
            <span className="font-semibold">
              {liveBanner.fixture.home_team?.short_code} {liveBanner.fixture.home_score} - {liveBanner.fixture.away_score}{' '}
              {liveBanner.fixture.away_team?.short_code}
            </span>
            <span className="mx-2 text-slate-400">•</span>
            <span className="font-mono text-emerald-300">{liveBanner.event.minute}&apos;</span>{' '}
            <span className="uppercase font-semibold">{liveBanner.event.event_type.replace('_', ' ')}</span>
            {liveBanner.event.player?.full_name ? ` — ${liveBanner.event.player.full_name}` : ''}
          </div>
          <button
            onClick={() => setLiveBanner(null)}
            className="text-xs text-slate-400 hover:text-white"
          >
            Dismiss
          </button>
        </div>
      )}

      {postponed.length > 0 && (
        <div className="mb-6 space-y-3" role="alert">
          {postponed.map((f) => {
            const was = formatDayTime(f.original_scheduled_at || f.scheduled_at);
            const hasNewDate =
              f.original_scheduled_at && f.scheduled_at !== f.original_scheduled_at;
            return (
              <div
                key={f.id}
                className="rounded-2xl border border-amber-500/50 bg-amber-950/40 px-5 py-4"
              >
                <div className="flex flex-wrap items-center gap-2">
                  <span className="rounded-full bg-amber-500 px-2.5 py-0.5 text-xs font-extrabold uppercase tracking-wider text-slate-950">
                    Match Postponed
                  </span>
                  <span className="font-bold text-white">
                    {f.home_team?.name} vs {f.away_team?.name}
                  </span>
                </div>
                <p className="mt-2 text-sm text-amber-100">
                  {f.postpone_message || 'This match has been postponed by the admin.'}
                </p>
                <p className="mt-1 text-sm text-slate-300">
                  Was scheduled: <span className="font-semibold text-white">{was}</span>
                  {f.venue ? ` • ${f.venue}` : ''}
                </p>
                <p className="text-sm text-slate-300">
                  New date &amp; time:{' '}
                  <span className="font-semibold text-emerald-300">
                    {hasNewDate ? formatDayTime(f.scheduled_at) : 'To be announced'}
                  </span>
                </p>
              </div>
            );
          })}
        </div>
      )}

      {loading ? (
        <div aria-busy="true">
          <div className="grid gap-5 md:grid-cols-2">
            <div className="h-44 animate-pulse rounded-2xl border border-slate-800 bg-slate-900/70" />
            <div className="h-44 animate-pulse rounded-2xl border border-slate-800 bg-slate-900/70" />
            <div className="h-44 animate-pulse rounded-2xl border border-slate-800 bg-slate-900/70" />
            <div className="h-44 animate-pulse rounded-2xl border border-slate-800 bg-slate-900/70" />
          </div>
          <p className="mt-6 text-center text-sm text-slate-400">
            {slow
              ? 'The server is waking up — this can take a few seconds on the first visit. Hang tight…'
              : 'Loading fixtures...'}
          </p>
        </div>
      ) : error && fixtures.length === 0 ? (
        <div className="rounded-2xl border border-slate-800 bg-slate-900/50 p-12 text-center text-slate-400">
          <p>Couldn&apos;t load fixtures. The server may still be waking up.</p>
          <button
            onClick={() => {
              setLoading(true);
              loadFixtures();
            }}
            className="mt-4 rounded-lg bg-emerald-500 px-4 py-2 text-sm font-semibold text-slate-950 hover:bg-emerald-400"
          >
            Try again
          </button>
        </div>
      ) : filtered.length === 0 ? (
        <div className="rounded-2xl border border-slate-800 bg-slate-900/50 p-12 text-center text-slate-400">
          No fixtures found for this filter.
        </div>
      ) : (
        <div className="grid gap-5 md:grid-cols-2">
          {filtered.map((fixture) => (
            <LiveScoreboardCard key={fixture.id} fixture={fixture} />
          ))}
        </div>
      )}
    </div>
  );
}
