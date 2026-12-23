import { useEffect, useState } from 'react';
import api from '../services/api';
import { socket } from '../services/socket';

export default function StandingsPage() {
  const [competitions, setCompetitions] = useState([]);
  const [selectedId, setSelectedId] = useState('');
  const [standings, setStandings] = useState([]);
  const [includeLive, setIncludeLive] = useState(true);

  useEffect(() => {
    api.get('/competitions').then((res) => {
      setCompetitions(res.data);
      if (res.data.length > 0) {
        setSelectedId(String(res.data[0].id));
      }
    });
  }, []);

  useEffect(() => {
    if (!selectedId) return;
    api
      .get(`/competitions/${selectedId}/standings`, { params: { include_live: includeLive } })
      .then((res) => setStandings(res.data.standings));

    socket.emit('join_competition', Number(selectedId));

    const onStandingsUpdated = (payload) => {
      if (String(payload.competition_id) === String(selectedId) && includeLive) {
        setStandings(payload.standings);
      }
    };

    socket.on('standings_updated', onStandingsUpdated);
    return () => socket.off('standings_updated', onStandingsUpdated);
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
            {standings.map((row) => (
              <tr key={row.team_id} className="hover:bg-slate-800/40">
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
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
