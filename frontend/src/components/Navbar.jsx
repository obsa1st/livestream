import { Link, NavLink } from 'react-router-dom';
import { Shield, Trophy, Radio, Users, LogOut, LogIn } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export default function Navbar() {
  const { user, logout } = useAuth();

  const navClass = ({ isActive }) =>
    `px-3 py-1.5 rounded-lg text-sm font-medium transition ${
      isActive ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40' : 'text-slate-300 hover:text-white hover:bg-slate-800'
    }`;

  return (
    <header className="sticky top-0 z-40 border-b border-slate-800 bg-slate-950/90 backdrop-blur">
      <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3">
        <Link to="/" className="flex items-center gap-2.5 text-white font-bold tracking-tight text-lg">
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-500 text-slate-950">
            <Radio className="h-5 w-5" />
          </span>
          <span>PitchControl</span>
        </Link>

        <nav className="flex items-center gap-2">
          <NavLink to="/" className={navClass} end>
            Scoreboard
          </NavLink>
          <NavLink to="/standings" className={navClass}>
            <span className="inline-flex items-center gap-1.5">
              <Trophy className="h-4 w-4" /> Standings
            </span>
          </NavLink>
          <NavLink to="/teams" className={navClass}>
            Teams
          </NavLink>

          {user && (user.role === 'referee' || user.role === 'admin') && (
            <NavLink to="/referee" className={navClass}>
              Referee Console
            </NavLink>
          )}

          {user && (user.role === 'team_manager' || user.role === 'admin') && (
            <NavLink to="/manager" className={navClass}>
              <span className="inline-flex items-center gap-1.5">
                <Users className="h-4 w-4" /> Squad & Lineup
              </span>
            </NavLink>
          )}

          {user && user.role === 'admin' && (
            <NavLink to="/admin" className={navClass}>
              <span className="inline-flex items-center gap-1.5">
                <Shield className="h-4 w-4" /> Admin
              </span>
            </NavLink>
          )}
        </nav>

        <div className="flex items-center gap-3">
          {user ? (
            <>
              <div className="hidden sm:block text-right">
                <div className="text-xs font-semibold text-white">{user.name}</div>
                <div className="text-[11px] uppercase tracking-wider text-emerald-400">
                  {user.role.replace('_', ' ')}
                </div>
              </div>
              <button
                onClick={logout}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-900 px-3 py-1.5 text-xs font-medium text-slate-200 hover:bg-slate-800"
              >
                <LogOut className="h-3.5 w-3.5" /> Logout
              </button>
            </>
          ) : (
            <Link
              to="/login"
              className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-500 px-3.5 py-1.5 text-xs font-semibold text-slate-950 hover:bg-emerald-400"
            >
              <LogIn className="h-3.5 w-3.5" /> Sign In
            </Link>
          )}
        </div>
      </div>
    </header>
  );
}
