import { useEffect, useState } from 'react';
import api from '../services/api';
import { socket } from '../services/socket';
import LiveScoreboardCard from '../components/LiveScoreboardCard';

export default function PublicScoreboardPage() {
  const [fixtures, setFixtures] = useState([]);
  const [filter, setFilter] = useState('all');
  const [loading, setLoading] = useState(true);
  const [liveBanner, setLiveBanner] = useState(null);

  const loadFixtures = async () => {
    try {
      const res = await api.get('/fixtures');
      setFixtures(res.data);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadFixtures();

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

    socket.on('match_updated', onMatchUpdated);
    socket.on('fixture_deleted', onFixtureDeleted);
    return () => {
      socket.off('match_updated', onMatchUpdated);
      socket.off('fixture_deleted', onFixtureDeleted);
    };
  }, []);

  const filtered = fixtures.filter((f) => {
    if (filter === 'live') return ['first_half', 'second_half', 'halftime', 'paused'].includes(f.status);
    if (filter === 'upcoming') return f.status === 'scheduled';
    if (filter === 'finished') return f.status === 'full_time';
    return true;
  });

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

      {loading ? (
        <div className="text-center py-16 text-slate-400">Loading fixtures...</div>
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
