import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function ProtectedRoute({ children }) {
  const { isAuthenticated, isCheckingSession, sessionExpired } = useAuth();
  const location = useLocation();

  if (isCheckingSession) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-canvas text-ink">
        <div className="flex items-center gap-3 text-muted text-sm font-medium">
          <span className="h-5 w-5 animate-spin border-2 border-border-strong border-t-transparent" />
          Verifying teacher session...
        </div>
      </div>
    );
  }

  if (!isAuthenticated) {
    return (
      <Navigate
        to="/login"
        replace
        state={{
          from: location,
          sessionExpired,
        }}
      />
    );
  }

  return children;
}
