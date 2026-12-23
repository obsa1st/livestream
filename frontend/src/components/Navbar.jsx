import { useEffect, useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { Shield, Trophy, Radio, Users, LogOut, LogIn, Menu, X, Download } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export default function Navbar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [installPrompt, setInstallPrompt] = useState(null);

  useEffect(() => {
    const handler = (e) => {
      e.preventDefault();
      setInstallPrompt(e);
    };
    window.addEventListener('beforeinstallprompt', handler);
    return () => window.removeEventListener('beforeinstallprompt', handler);
  }, []);

  const handleInstall = async () => {
    if (!installPrompt) return;
    installPrompt.prompt();
    await installPrompt.userChoice;
    setInstallPrompt(null);
  };

  const navClass = ({ isActive }) =>
    `px-3 py-2 rounded-lg text-sm font-medium transition block ${
      isActive
        ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'
        : 'text-slate-300 hover:text-white hover:bg-slate-800'
    }`;

  const closeMenu = () => setMobileOpen(false);

  const handleLogout = async () => {
    closeMenu();
    await logout();
    navigate('/');
  };

  const mobileTabClass = ({ isActive }) =>
    `flex flex-col items-center justify-center gap-0.5 py-2 text-[11px] font-semibold transition ${
      isActive ? 'text-emerald-400' : 'text-slate-400 hover:text-slate-200'
    }`;

  return (
    <>
    <header className="sticky top-0 z-40 border-b border-slate-800 bg-slate-950/95 backdrop-blur">
      <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3">
        <Link to="/" onClick={closeMenu} className="flex items-center gap-2.5 text-white font-bold tracking-tight text-lg">
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-500 text-slate-950">
            <Radio className="h-5 w-5" />
          </span>
          <span>PitchControl</span>
        </Link>

        {/* Desktop Nav */}
        <nav className="hidden md:flex items-center gap-1.5">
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

          {user && user.role === 'referee' && (
            <NavLink to="/referee" className={navClass}>
              Referee Console
            </NavLink>
          )}

          {user && user.role === 'team_manager' && (
            <NavLink to="/manager" className={navClass}>
              <span className="inline-flex items-center gap-1.5">
                <Users className="h-4 w-4" /> Squad &amp; Lineup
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

        <div className="flex items-center gap-2">
          {installPrompt && (
            <button
              type="button"
              onClick={handleInstall}
              className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-500/40 bg-emerald-500/15 px-2.5 py-1.5 text-xs font-semibold text-emerald-300 hover:bg-emerald-500/25"
            >
              <Download className="h-3.5 w-3.5" />
              <span>Install App</span>
            </button>
          )}
          <div className="hidden md:flex items-center gap-3">
            {user ? (
              <>
                <div className="text-right">
                  <div className="text-xs font-semibold text-white">{user.name}</div>
                  <div className="text-[11px] uppercase tracking-wider text-emerald-400">
                    {user.role.replace('_', ' ')}
                  </div>
                </div>
                <button
                  onClick={handleLogout}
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

          {/* Mobile Hamburger Button */}
          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            className="md:hidden inline-flex items-center justify-center rounded-lg border border-slate-800 bg-slate-900 p-2 text-slate-200 hover:bg-slate-800"
            aria-label="Toggle navigation menu"
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="md:hidden border-t border-slate-800 bg-slate-950 px-4 py-3 space-y-2">
          <NavLink to="/" onClick={closeMenu} className={navClass} end>
            Scoreboard
          </NavLink>
          <NavLink to="/standings" onClick={closeMenu} className={navClass}>
            Standings
          </NavLink>
          <NavLink to="/teams" onClick={closeMenu} className={navClass}>
            Teams
          </NavLink>

          {user && user.role === 'referee' && (
            <NavLink to="/referee" onClick={closeMenu} className={navClass}>
              Referee Console
            </NavLink>
          )}

          {user && user.role === 'team_manager' && (
            <NavLink to="/manager" onClick={closeMenu} className={navClass}>
              Squad &amp; Lineup
            </NavLink>
          )}

          {user && user.role === 'admin' && (
            <NavLink to="/admin" onClick={closeMenu} className={navClass}>
              Admin
            </NavLink>
          )}

          <div className="border-t border-slate-800 pt-3 flex items-center justify-between">
            {user ? (
              <>
                <div>
                  <div className="text-xs font-semibold text-white">{user.name}</div>
                  <div className="text-[11px] uppercase tracking-wider text-emerald-400">
                    {user.role.replace('_', ' ')}
                  </div>
                </div>
                <button
                  onClick={handleLogout}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-900 px-3 py-1.5 text-xs font-medium text-slate-200"
                >
                  <LogOut className="h-3.5 w-3.5" /> Logout
                </button>
              </>
            ) : (
              <Link
                to="/login"
                onClick={closeMenu}
                className="w-full text-center rounded-lg bg-emerald-500 px-3.5 py-2 text-xs font-semibold text-slate-950"
              >
                Sign In / Team Manager Sign Up
              </Link>
            )}
          </div>
        </div>
      )}
    </header>

    {/* Mobile Bottom Navigation Bar */}
    <nav className="md:hidden fixed bottom-0 inset-x-0 z-40 border-t border-slate-800/90 bg-slate-950/95 backdrop-blur-lg">
      <div className="grid grid-cols-4 items-center">
        <NavLink to="/" className={mobileTabClass} end>
          <Radio className="h-4 w-4" />
          <span>Scores</span>
        </NavLink>
        <NavLink to="/standings" className={mobileTabClass}>
          <Trophy className="h-4 w-4" />
          <span>Table</span>
        </NavLink>
        <NavLink to="/teams" className={mobileTabClass}>
          <Users className="h-4 w-4" />
          <span>Teams</span>
        </NavLink>
        {user?.role === 'admin' ? (
          <NavLink to="/admin" className={mobileTabClass}>
            <Shield className="h-4 w-4" />
            <span>Admin</span>
          </NavLink>
        ) : user?.role === 'referee' ? (
          <NavLink to="/referee" className={mobileTabClass}>
            <Radio className="h-4 w-4" />
            <span>Referee</span>
          </NavLink>
        ) : user?.role === 'team_manager' ? (
          <NavLink to="/manager" className={mobileTabClass}>
            <Users className="h-4 w-4" />
            <span>Squad</span>
          </NavLink>
        ) : (
          <NavLink to="/login" className={mobileTabClass}>
            <LogIn className="h-4 w-4" />
            <span>Sign In</span>
          </NavLink>
        )}
      </div>
    </nav>
    </>
  );
}
