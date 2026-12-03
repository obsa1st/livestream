import { useEffect, useState } from 'react';
import { Shield, MapPin, Users } from 'lucide-react';
import api from '../services/api';

export default function TeamsPage() {
  const [teams, setTeams] = useState([]);
  const [selectedTeam, setSelectedTeam] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .get('/teams')
      .then((res) => {
        setTeams(res.data);
        if (res.data.length > 0) {
          loadTeamDetail(res.data[0].id);
        }
      })
      .finally(() => setLoading(false));
  }, []);

  const loadTeamDetail = async (teamId) => {
    const res = await api.get(`/teams/${teamId}`);
    setSelectedTeam(res.data);
  };

  if (loading) {
    return <div className="py-16 text-center text-slate-400">Loading teams...</div>;
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold text-white">Teams &amp; Squads</h1>
        <p className="text-sm text-slate-400">Read-only directory of registered teams, stadiums, and player profiles</p>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-3">
          {teams.map((t) => {
            const active = selectedTeam?.id === t.id;
            return (
              <button
                key={t.id}
                onClick={() => loadTeamDetail(t.id)}
                className={`w-full text-left rounded-xl border p-4 transition ${
                  active
                    ? 'border-emerald-500/60 bg-emerald-950/20'
                    : 'border-slate-800 bg-slate-900/70 hover:border-slate-700'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="font-bold text-white flex items-center gap-2">
                    <Shield className="h-4 w-4 text-emerald-400" />
                    {t.name}
                  </span>
                  <span className="font-mono text-xs text-slate-400">{t.short_code}</span>
                </div>
                <div className="mt-1.5 flex items-center justify-between text-xs text-slate-400">
                  <span className="inline-flex items-center gap-1">
                    <MapPin className="h-3 w-3" /> {t.stadium || 'TBD'}
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <Users className="h-3 w-3" /> {t.players_count ?? 0} players
                  </span>
                </div>
              </button>
            );
          })}
        </div>

        <div className="lg:col-span-2">
          {selectedTeam ? (
            <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-6">
              <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-800 pb-4 mb-4">
                <div>
                  <h2 className="text-xl font-extrabold text-white">
                    {selectedTeam.name} ({selectedTeam.short_code})
                  </h2>
                  <p className="text-xs text-slate-400 mt-1">
                    City: {selectedTeam.city || '-'} • Stadium: {selectedTeam.stadium || '-'} • Coach:{' '}
                    {selectedTeam.coach_name || '-'}
                  </p>
                </div>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="border-b border-slate-800 text-xs uppercase text-slate-400">
                    <tr>
                      <th className="py-2 pr-3">#</th>
                      <th className="py-2 pr-3">Player</th>
                      <th className="py-2 pr-3">Position</th>
                      <th className="py-2">Nationality</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/70">
                    {(selectedTeam.players || []).map((p) => (
                      <tr key={p.id}>
                        <td className="py-2.5 pr-3 font-mono font-bold text-emerald-400">#{p.squad_number}</td>
                        <td className="py-2.5 pr-3 font-medium text-white">{p.full_name}</td>
                        <td className="py-2.5 pr-3">
                          <span className="rounded bg-slate-800 px-2 py-0.5 text-xs font-semibold text-slate-200">
                            {p.position}
                          </span>
                        </td>
                        <td className="py-2.5 text-slate-400">{p.nationality || '-'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {(selectedTeam.staff || []).length > 0 && (
                <div className="mt-6 border-t border-slate-800 pt-4">
                  <h3 className="text-sm font-bold text-white mb-2">Coaching &amp; Technical Staff</h3>
                  <div className="grid gap-2 sm:grid-cols-2 text-xs">
                    {selectedTeam.staff.map((s) => (
                      <div key={s.id} className="flex items-center justify-between rounded-lg bg-slate-950/70 px-3 py-2">
                        <span className="font-semibold text-white">{s.name}</span>
                        <span className="uppercase text-emerald-400">{s.role.replace('_', ' ')}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          ) : (
            <div className="rounded-2xl border border-slate-800 bg-slate-900/50 p-10 text-center text-slate-400">
              Select a team to view its squad.
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
