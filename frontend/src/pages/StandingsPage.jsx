import { memo, useEffect, useRef, useState } from 'react';
import api from '../services/api';
import { socket } from '../services/socket';

const CACHE_KEY = 'oro-live-standings-cache';

function readCache() {
  try {
    return JSON.parse(localStorage.getItem(CACHE_KEY)) || {};
  } catch {
    return {};
  }
}

const StandingRow = memo(function StandingRow({ row }) {
  return (
    <tr className="hover:bg-slate-800/40">
      <td className="px-3 sm:px-4 py-3 font-mono text-slate-400">{row.position}</td>
      <td className="px-3 sm:px-4 py-3 font-semibold text-white">
        <span className="sm:hidden">{row.short_code}</span>
        <span className="hidden sm:inline">{row.team_name}</span>
        <span className="hidden sm:inline ml-1.5 font-mono text-xs text-slate-500">{row.short_code}</span>
      </td>
      <td className="px-2 sm:px-3 py-3 text-center">{row.played}</td>
      <td className="px-2 sm:px-3 py-3 text-center">{row.won}</td>
      <td className="px-2 sm:px-3 py-3 text-center">{row.drawn}</td>
      <td className="px-2 sm:px-3 py-3 text-center">{row.lost}</td>
      <td className="hidden sm:table-cell px-3 py-3 text-center">{row.goals_for}</td>
      <td className="hidden sm:table-cell px-3 py-3 text-center">{row.goals_against}</td>
      <td className="px-2 sm:px-3 py-3 text-center font-mono">
        {row.goal_difference > 0 ? `+${row.goal_difference}` : row.goal_difference}
      </td>
      <td className="px-3 sm:px-4 py-3 text-center font-mono text-base font-extrabold text-emerald-400">
        {row.points}
      </td>
    </tr>
  );
});

export default function StandingsPage() {
  const cacheRef = useRef(readCache());
  const [competitions, setCompetitions] = useState(cacheRef.current.competitions || []);
  // Start from the last-viewed competition so the table request fires
  // immediately, in parallel with the competitions list (no waterfall).
  const [selectedId, setSelectedId] = useState(cacheRef.current.selectedId || '');
  const [standings, setStandings] = useState(
    () => cacheRef.current.tables?.[`${cacheRef.current.selectedId}:true`] || []
  );
  const [includeLive, setIncludeLive] = useState(true);
  const [loading, setLoading] = useState(standings.length === 0);

  const saveCache = (patch) => {
    cacheRef.current = { ...cacheRef.current, ...patch };
    try {
      localStorage.setItem(CACHE_KEY, JSON.stringify(cacheRef.current));
    } catch {
      // storage full/unavailable: cache is only an optimization
    }
  };

  useEffect(() => {
    api.get('/competitions').then((res) => {
      setCompetitions(res.data);
      saveCache({ competitions: res.data });
      if (res.data.length > 0) {
        setSelectedId((prev) =>
          prev && res.data.some((c) => String(c.id) === String(prev))
            ? prev
            : String(res.data[0].id)
        );
      }
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!selectedId) return;
    const key = `${selectedId}:${includeLive}`;
    const cached = cacheRef.current.tables?.[key];
    if (cached) {
      setStandings(cached);
      setLoading(false);
    } else {
      setLoading(true);
    }
    saveCache({ selectedId });

    let cancelled = false;
    api
      .get(`/competitions/${selectedId}/standings`, { params: { include_live: includeLive } })
      .then((res) => {
        if (cancelled) return;
        setStandings(res.data.standings);
        setLoading(false);
        saveCache({
          tables: { ...(cacheRef.current.tables || {}), [key]: res.data.standings },
        });
      })
      .catch(() => {
        if (!cancelled) setLoading(false);
      });

    socket.emit('join_competition', Number(selectedId));

    const onStandingsUpdated = (payload) => {
      if (String(payload.competition_id) === String(selectedId) && includeLive) {
        setStandings(payload.standings);
        saveCache({
          tables: { ...(cacheRef.current.tables || {}), [key]: payload.standings },
        });
      }
    };

    socket.on('standings_updated', onStandingsUpdated);
    return () => {
      cancelled = true;
      socket.off('standings_updated', onStandingsUpdated);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedId, includeLive]);

  return (
    <div className="mx-auto max-w-6xl px-4 py-8">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-6">
        <div>
          <h1 className="text-2xl font-extrabold text-white">League Standings</h1>
          <p className="text-sm text-slate-400">Automatically calculated points and goal difference</p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <select
            value={selectedId}
            onChange={(e) => setSelectedId(e.target.value)}
            className="rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-sm text-white"
          >
            {competitions.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name} ({c.season})
              </option>
            ))}
          </select>

          <label className="inline-flex items-center gap-2 text-xs text-slate-300 cursor-pointer">
            <input
              type="checkbox"
              checked={includeLive}
              onChange={(e) => setIncludeLive(e.target.checked)}
              className="rounded border-slate-700 bg-slate-900 text-emerald-500"
            />
            Include live matches
          </label>
        </div>
      </div>

      <div className="overflow-x-auto rounded-2xl border border-slate-800 bg-slate-900/70">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-slate-800 bg-slate-950/60 text-xs uppercase tracking-wider text-slate-400">
            <tr>
              <th className="px-3 sm:px-4 py-3">#</th>
              <th className="px-3 sm:px-4 py-3">Team</th>
              <th className="px-2 sm:px-3 py-3 text-center">P</th>
              <th className="px-2 sm:px-3 py-3 text-center">W</th>
              <th className="px-2 sm:px-3 py-3 text-center">D</th>
              <th className="px-2 sm:px-3 py-3 text-center">L</th>
              <th className="hidden sm:table-cell px-3 py-3 text-center">GF</th>
              <th className="hidden sm:table-cell px-3 py-3 text-center">GA</th>
              <th className="px-2 sm:px-3 py-3 text-center">GD</th>
              <th className="px-3 sm:px-4 py-3 text-center font-bold text-white">PTS</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-800/80">
            {loading && standings.length === 0
              ? Array.from({ length: 8 }).map((_, i) => (
                  <tr key={i} className="animate-pulse">
                    <td className="px-3 sm:px-4 py-3">
                      <div className="h-4 w-5 rounded bg-slate-800" />
                    </td>
                    <td className="px-3 sm:px-4 py-3">
                      <div className="h-4 w-28 rounded bg-slate-800" />
                    </td>
                    {Array.from({ length: 8 }).map((__, j) => (
                      <td key={j} className="px-2 sm:px-3 py-3">
                        <div className="mx-auto h-4 w-6 rounded bg-slate-800" />
                      </td>
                    ))}
                  </tr>
                ))
              : standings.map((row) => <StandingRow key={row.team_id} row={row} />)}
          </tbody>
        </table>
        {!loading && standings.length === 0 && (
          <p className="px-4 py-8 text-center text-sm text-slate-400">
            No standings yet for this competition.
          </p>
        )}
      </div>
    </div>
  );
}
