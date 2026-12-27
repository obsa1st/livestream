import { Suspense, lazy, useEffect } from 'react';
import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import Navbar from './components/Navbar';
import ProtectedRoute from './components/ProtectedRoute';
import PublicScoreboardPage from './pages/PublicScoreboardPage';

// Only the landing page ships in the initial bundle. Every other route is
// downloaded on demand, so public visitors never pay for the Admin,
// Referee or Manager screens.
const StandingsPage = lazy(() => import('./pages/StandingsPage'));
const TeamsPage = lazy(() => import('./pages/TeamsPage'));
const MatchDetailPage = lazy(() => import('./pages/MatchDetailPage'));
const LoginPage = lazy(() => import('./pages/LoginPage'));
const RefereeConsolePage = lazy(() => import('./pages/RefereeConsolePage'));
const ManagerLineupPage = lazy(() => import('./pages/ManagerLineupPage'));
const AdminDashboardPage = lazy(() => import('./pages/AdminDashboardPage'));

function PageFallback() {
  return (
    <div className="mx-auto max-w-7xl px-4 py-8" aria-busy="true">
      <div className="h-8 w-56 animate-pulse rounded-lg bg-slate-800" />
      <div className="mt-3 h-4 w-80 max-w-full animate-pulse rounded bg-slate-800/70" />
      <div className="mt-8 grid gap-5 md:grid-cols-2">
        <div className="h-44 animate-pulse rounded-2xl border border-slate-800 bg-slate-900/70" />
        <div className="h-44 animate-pulse rounded-2xl border border-slate-800 bg-slate-900/70" />
      </div>
    </div>
  );
}

export default function App() {
  // Warm the two most likely next routes once the browser is idle, so
  // tapping Standings/Teams feels instant without slowing first load.
  useEffect(() => {
    const warm = () => {
      import('./pages/StandingsPage');
      import('./pages/TeamsPage');
      // Prefetch the data those pages need into the API cache.
      import('./services/api').then(({ default: api }) => {
        api.get('/competitions').catch(() => {});
        api.get('/teams').catch(() => {});
      });
    };
    if ('requestIdleCallback' in window) {
      const id = window.requestIdleCallback(warm, { timeout: 4000 });
      return () => window.cancelIdleCallback(id);
    }
    const id = setTimeout(warm, 2500);
    return () => clearTimeout(id);
  }, []);

  return (
    <AuthProvider>
      <BrowserRouter>
        <div className="min-h-screen bg-slate-950 text-slate-100 pb-20 md:pb-6">
          <Navbar />
          <Suspense fallback={<PageFallback />}>
            <Routes>
              <Route path="/" element={<PublicScoreboardPage />} />
              <Route path="/standings" element={<StandingsPage />} />
              <Route path="/teams" element={<TeamsPage />} />
              <Route path="/matches/:id" element={<MatchDetailPage />} />
              <Route path="/login" element={<LoginPage />} />

              <Route
                path="/referee"
                element={
                  <ProtectedRoute roles={['referee']}>
                    <RefereeConsolePage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/manager"
                element={
                  <ProtectedRoute roles={['team_manager']}>
                    <ManagerLineupPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/admin"
                element={
                  <ProtectedRoute roles={['admin']}>
                    <AdminDashboardPage />
                  </ProtectedRoute>
                }
              />
            </Routes>
          </Suspense>
        </div>
      </BrowserRouter>
    </AuthProvider>
  );
}
