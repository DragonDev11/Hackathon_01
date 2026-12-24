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
    <div className="min-h-screen bg-canvas bg-geometric-grid flex flex-col justify-between px-4 py-8">
      {/* Top Brand */}
      <header className="mx-auto w-full max-w-5xl flex items-center justify-between">
        <Link
          to={isAuthenticated ? "/dashboard" : "/"}
          className="flex items-center gap-2.5"
        >
          <span className="flex h-10 w-10 items-center justify-center border border-[var(--btn-primary-bg)] bg-[var(--btn-primary-bg)] text-[var(--btn-primary-ink)]">
            <GraduationCap className="h-5 w-5" strokeWidth={1.6} />
          </span>
          <span className="font-headline text-lg font-bold tracking-tight text-ink">
            Noqta
          </span>
        </Link>
      </header>

      {/* Center Card */}
      <main className="mx-auto my-auto w-full max-w-lg py-12">
        <div className="border border-border-strong bg-surface p-8 sm:p-10 text-center space-y-6">
          <div className="mx-auto inline-flex h-14 w-14 items-center justify-center border border-border-strong bg-rail text-ink">
            <Compass className="h-7 w-7" strokeWidth={1.5} />
          </div>

          <div className="space-y-2">
            <span className="inline-block border border-border-strong bg-rail px-3 py-1 font-mono tabular-nums text-xs font-semibold text-muted">
              ERROR 404 • {location.pathname}
            </span>
            <h1 className="font-headline text-2xl sm:text-3xl font-bold text-ink">
              Page not found
            </h1>
            <p className="text-sm text-muted leading-relaxed">
              The route you tried to open doesn&apos;t exist or may have moved.
              Head back to your workspace to keep managing your classes.
            </p>
          </div>

          <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-2">
            <button
              type="button"
              onClick={() => navigate(-1)}
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 border border-border-strong bg-surface px-5 py-2.5 text-sm font-semibold text-ink hover:bg-subtle transition-colors"
            >
              <ArrowLeft className="h-4 w-4" strokeWidth={1.7} />
              Go Back
            </button>

            <Link
              to={isAuthenticated ? "/dashboard" : "/"}
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 border border-[var(--btn-primary-bg)] bg-[var(--btn-primary-bg)] px-5 py-2.5 text-sm font-semibold text-[var(--btn-primary-ink)] hover:bg-[var(--btn-primary-hover)] transition-colors"
            >
              {isAuthenticated ? (
                <>
                  <LayoutDashboard className="h-4 w-4" strokeWidth={1.7} />
                  Back to Dashboard
                </>
              ) : (
                <>
                  <Home className="h-4 w-4" strokeWidth={1.7} />
                  Back to Home
                </>
              )}
            </Link>
          </div>

          {isAuthenticated && (
            <div className="pt-4 border-t border-hairline flex flex-wrap items-center justify-center gap-2 text-xs">
              <span className="text-muted">Quick jumps:</span>
              <Link
                to="/gradebook"
                className="border border-hairline bg-rail px-3 py-1 font-semibold text-ink hover:border-border-strong transition-colors"
              >
                Gradebook
              </Link>
              <Link
                to="/import-export"
                className="border border-hairline bg-rail px-3 py-1 font-semibold text-ink hover:border-border-strong transition-colors"
              >
                Import / Export
              </Link>
              <Link
                to="/chatai"
                className="inline-flex items-center gap-1 border border-border-strong bg-surface px-3 py-1 font-semibold text-ink hover:bg-subtle transition-colors"
              >
                <Sparkles className="h-3 w-3" />
                AI Chat
              </Link>
            </div>
          )}
        </div>
      </main>

      {/* Footer */}
      <footer className="text-center text-xs text-muted">
        Noqta • Student Management &amp; Pedagogical Assistant
      </footer>
    </div>
  );
}
