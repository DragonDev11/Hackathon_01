import { Link, useNavigate, useLocation } from "react-router-dom";
import {
  GraduationCap,
  ArrowLeft,
  LayoutDashboard,
  Home,
  Sparkles,
  Compass,
} from "lucide-react";
import { useAuth } from "../context/AuthContext";

export default function NotFoundPage() {
  const { isAuthenticated } = useAuth() || {};
  const navigate = useNavigate();
  const location = useLocation();

  return (
    <div className="min-h-screen bg-light-background bg-geometric-grid flex flex-col justify-between px-4 py-8">
      {/* Top Brand */}
      <header className="mx-auto w-full max-w-5xl flex items-center justify-between">
        <Link
          to={isAuthenticated ? "/dashboard" : "/"}
          className="flex items-center gap-2.5"
        >
          <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-light-primary text-light-on-primary shadow-sm">
            <GraduationCap className="h-5 w-5" />
          </span>
          <span className="font-headline text-lg font-bold tracking-tight text-light-on-surface">
            Massar<span className="text-light-primary">AI</span>
          </span>
        </Link>
      </header>

      {/* Center Card */}
      <main className="mx-auto my-auto w-full max-w-lg py-12">
        <div className="rounded-2xl border border-light-outline-variant/80 bg-light-surface p-8 sm:p-10 text-center shadow-sm space-y-6">
          <div className="mx-auto inline-flex h-14 w-14 items-center justify-center rounded-2xl bg-light-secondary-container text-light-primary">
            <Compass className="h-7 w-7" />
          </div>

          <div className="space-y-2">
            <span className="inline-block rounded-xl bg-light-surface-container-low px-3 py-1 font-mono tabular-nums text-xs font-semibold text-light-on-surface-variant">
              ERROR 404 • {location.pathname}
            </span>
            <h1 className="font-headline text-2xl sm:text-3xl font-bold text-light-on-surface">
              Page not found
            </h1>
            <p className="text-sm text-light-on-surface-variant leading-relaxed">
              The route you tried to open doesn&apos;t exist or may have moved.
              Head back to your workspace to keep managing your classes.
            </p>
          </div>

          <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-2">
            <button
              type="button"
              onClick={() => navigate(-1)}
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-2xl border border-light-outline-variant bg-light-surface-container-low px-5 py-2.5 text-sm font-semibold text-light-on-surface hover:bg-light-surface transition-colors"
            >
              <ArrowLeft className="h-4 w-4" />
              Go Back
            </button>

            <Link
              to={isAuthenticated ? "/dashboard" : "/"}
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-2xl bg-light-primary px-5 py-2.5 text-sm font-semibold text-light-on-primary hover:bg-light-primary-container transition-colors shadow-sm"
            >
              {isAuthenticated ? (
                <>
                  <LayoutDashboard className="h-4 w-4" />
                  Back to Dashboard
                </>
              ) : (
                <>
                  <Home className="h-4 w-4" />
                  Back to Home
                </>
              )}
            </Link>
          </div>

          {isAuthenticated && (
            <div className="pt-4 border-t border-light-outline-variant/60 flex flex-wrap items-center justify-center gap-2 text-xs">
              <span className="text-light-on-surface-variant">
                Quick jumps:
              </span>
              <Link
                to="/gradebook"
                className="rounded-xl bg-light-surface-container-low px-3 py-1 font-semibold text-light-on-surface hover:text-light-primary transition-colors"
              >
                Gradebook
              </Link>
              <Link
                to="/import-export"
                className="rounded-xl bg-light-surface-container-low px-3 py-1 font-semibold text-light-on-surface hover:text-light-primary transition-colors"
              >
                Import / Export
              </Link>
              <Link
                to="/chatai"
                className="inline-flex items-center gap-1 rounded-xl bg-light-secondary-container/70 px-3 py-1 font-semibold text-light-on-secondary-container hover:bg-light-secondary-container transition-colors"
              >
                <Sparkles className="h-3 w-3" />
                AI Chat
              </Link>
            </div>
          )}
        </div>
      </main>

      {/* Footer */}
      <footer className="text-center text-xs text-light-on-surface-variant">
        MassarAI • Student Management &amp; Pedagogical Assistant
      </footer>
    </div>
  );
}
