import { Navigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function ProtectedRoute({ roles, children }) {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div className="flex min-h-[50vh] items-center justify-center text-slate-400">
        Loading session...
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  if (roles && !roles.includes(user.role)) {
    return (
      <div className="mx-auto max-w-xl mt-16 rounded-xl border border-rose-500/30 bg-rose-950/30 p-6 text-center">
        <h2 className="text-lg font-semibold text-rose-300">Access Restricted</h2>
        <p className="mt-1 text-sm text-slate-300">
          Your account role ({user.role}) does not have permission to view this console.
        </p>
      </div>
    );
  }

  return children;
}
