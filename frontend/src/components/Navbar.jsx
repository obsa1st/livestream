import { useEffect, useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { Shield, Trophy, Radio, Users, LogOut, Menu, X, Download, Braces, Github } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export default function Navbar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [installPrompt, setInstallPrompt] = useState(null);
  const [developerOpen, setDeveloperOpen] = useState(false);
  const [developerPhoto, setDeveloperPhoto] = useState(null);

  useEffect(() => {
    const handler = (e) => {
      e.preventDefault();
      setInstallPrompt(e);
    };
    window.addEventListener('beforeinstallprompt', handler);
    return () => window.removeEventListener('beforeinstallprompt', handler);
  }, []);

  useEffect(() => {
    if (!developerOpen) return;
    const onKey = (e) => {
      if (e.key === 'Escape') setDeveloperOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [developerOpen]);

  const openDeveloper = () => {
    closeMenu();
    setDeveloperOpen(true);
    // Load the embedded photo only on tap, keeping it out of first load.
    if (!developerPhoto) {
      import('../assets/developerPhoto').then((mod) => setDeveloperPhoto(mod.default));
    }
  };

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
          <button type="button" onClick={openDeveloper} className={navClass({ isActive: false })}>
            <span className="inline-flex items-center gap-1.5">
              <Braces className="h-4 w-4" /> Developer
            </span>
          </button>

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
            {user && (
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
          <button
            type="button"
            onClick={openDeveloper}
            className="px-3 py-2 rounded-lg text-sm font-medium transition block w-full text-left text-slate-300 hover:text-white hover:bg-slate-800"
          >
            <span className="inline-flex items-center gap-1.5">
              <Braces className="h-4 w-4" /> Developer
            </span>
          </button>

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

          {user && (
          <div className="border-t border-slate-800 pt-3 flex items-center justify-between">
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
          </div>
          )}
        </div>
      )}
    </header>

    {/* Mobile Bottom Navigation Bar */}
    <nav className="md:hidden fixed bottom-0 inset-x-0 z-40 border-t border-slate-800/90 bg-slate-950/95 backdrop-blur-lg">
      <div className={`grid items-center ${user ? 'grid-cols-5' : 'grid-cols-4'}`}>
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
        ) : null}
        {/* Developer tab at the bottom-right, beside Teams */}
        <button type="button" onClick={openDeveloper} className={mobileTabClass({ isActive: false })}>
          <Braces className="h-4 w-4" />
          <span>Developer</span>
        </button>
      </div>
    </nav>
    
    {developerOpen && (
      <div
        className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 backdrop-blur-sm px-4"
        onClick={() => setDeveloperOpen(false)}
        role="dialog"
        aria-modal="true"
        aria-label="Developer information"
      >
        <div
          className="relative w-full max-w-sm rounded-3xl border border-slate-800 bg-slate-900 p-6 text-center shadow-2xl"
          onClick={(e) => e.stopPropagation()}
        >
          <button
            type="button"
            onClick={() => setDeveloperOpen(false)}
            className="absolute right-4 top-4 rounded-lg border border-slate-800 bg-slate-950 p-1.5 text-slate-400 hover:text-white"
            aria-label="Close developer information"
          >
            <X className="h-4 w-4" />
          </button>

          <img
            src={developerPhoto || 'https://avatars.githubusercontent.com/u/167961819?v=4'}
            alt="Developer photo"
            loading="lazy"
            className="mx-auto h-28 w-28 rounded-full border-4 border-emerald-500/50 object-cover object-top"
          />
          <h2 className="mt-4 text-xl font-extrabold tracking-tight text-white">obsa</h2>
          <p className="mt-1 text-sm font-semibold uppercase tracking-wider text-emerald-400">
            Developer
          </p>
          <p className="mt-3 text-sm leading-relaxed text-slate-400">
            Developer of PitchControl — the Football Match Control System for live scores,
            match clocks, standings and fixtures.
          </p>

          <div className="mt-5 space-y-2 text-left text-sm">
            <div className="flex items-center justify-between rounded-xl border border-slate-800 bg-slate-950/70 px-3.5 py-2.5">
              <span className="text-slate-500">GitHub</span>
              <span className="font-semibold text-slate-200">@obsa1st</span>
            </div>
            <div className="flex items-center justify-between rounded-xl border border-slate-800 bg-slate-950/70 px-3.5 py-2.5">
              <span className="text-slate-500">Project</span>
              <span className="font-semibold text-slate-200">PitchControl</span>
            </div>
            <div className="flex items-center justify-between rounded-xl border border-slate-800 bg-slate-950/70 px-3.5 py-2.5">
              <span className="text-slate-500">Built with</span>
              <span className="font-semibold text-slate-200">React • Laravel • Socket.IO</span>
            </div>
          </div>

          <a
            href="https://github.com/obsa1st"
            target="_blank"
            rel="noreferrer"
            className="mt-5 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-500 px-4 py-2.5 text-sm font-semibold text-slate-950 hover:bg-emerald-400"
          >
            <Github className="h-4 w-4" /> View GitHub Profile
          </a>
        </div>
      </div>
    )}
    </>
  );
}
