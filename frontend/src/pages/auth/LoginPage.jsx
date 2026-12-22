import { useState, useEffect } from 'react';
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';

/* Self-contained inline SVG icons so icons always render without external icon fonts */
const Icons = {
  Logo: () => (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path d="M12 4L3 8.5L12 13L21 8.5L12 4Z" stroke="currentColor" strokeWidth="1.75" strokeLinejoin="round" />
      <path d="M7 11V16C7 17.6569 9.23858 19 12 19C14.7614 19 17 17.6569 17 16V11" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M20 12.5V16.5" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" />
      <path d="M19.5 3.5L20 5L21.5 5.5L20 6L19.5 7.5L19 6L17.5 5.5L19 5L19.5 3.5Z" fill="currentColor" />
    </svg>
  ),
  File: ({ className = 'w-4 h-4' }) => (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
      <polyline points="14 2 14 8 20 8" />
      <line x1="8" y1="13" x2="16" y2="13" />
      <line x1="8" y1="17" x2="13" y2="17" />
    </svg>
  ),
  Verified: ({ className = 'w-4 h-4' }) => (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" />
      <polyline points="22 4 12 14.01 9 11.01" />
    </svg>
  ),
  Sparkle: ({ className = 'w-4 h-4' }) => (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M12 3l1.9 5.1L19 10l-5.1 1.9L12 17l-1.9-5.1L5 10l5.1-1.9L12 3z" />
      <path d="M19 3l.7 1.8L21.5 5.5l-1.8.7L19 8l-.7-1.8-1.8-.7 1.8-.7L19 3z" />
    </svg>
  ),
  Clock: ({ className = 'w-4 h-4' }) => (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <circle cx="12" cy="12" r="10" />
      <polyline points="12 6 12 12 16 14" />
    </svg>
  ),
  Alert: ({ className = 'w-4 h-4' }) => (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <circle cx="12" cy="12" r="10" />
      <line x1="12" y1="8" x2="12" y2="12" />
      <line x1="12" y1="16" x2="12.01" y2="16" />
    </svg>
  ),
  User: ({ className = 'w-4 h-4' }) => (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
      <circle cx="12" cy="7" r="4" />
    </svg>
  ),
  Lock: ({ className = 'w-4 h-4' }) => (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <rect x="3" y="11" width="18" height="11" rx="2" ry="2" />
      <path d="M7 11V7a5 5 0 0 1 10 0v4" />
    </svg>
  ),
  Eye: ({ className = 'w-4 h-4' }) => (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
      <circle cx="12" cy="12" r="3" />
    </svg>
  ),
  EyeOff: ({ className = 'w-4 h-4' }) => (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94" />
      <path d="M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19" />
      <line x1="1" y1="1" x2="23" y2="23" />
    </svg>
  ),
  ArrowRight: ({ className = 'w-4 h-4' }) => (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <line x1="5" y1="12" x2="19" y2="12" />
      <polyline points="12 5 19 12 12 19" />
    </svg>
  ),
};

export default function LoginPage() {
  const { login, isAuthenticated, sessionExpired, clearExpiredFlag } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams] = useSearchParams();

  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [fieldErrors, setFieldErrors] = useState({});
  const [authError, setAuthError] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const redirectTo = location.state?.from?.pathname || '/dashboard';
  const showExpiredBanner =
    sessionExpired ||
    Boolean(location.state?.sessionExpired) ||
    searchParams.get('reason') === 'expired';

  useEffect(() => {
    if (isAuthenticated) {
      navigate(redirectTo, { replace: true });
    }
  }, [isAuthenticated, navigate, redirectTo]);

  const validate = () => {
    const errors = {};
    if (!identifier.trim()) {
      errors.identifier = 'Username or email is required.';
    }
    if (!password) {
      errors.password = 'Password is required.';
    }
    setFieldErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (isSubmitting) return;

    setAuthError(null);
    clearExpiredFlag();

    if (!validate()) return;

    setIsSubmitting(true);
    try {
      await login({
        identifier: identifier.trim(),
        password,
      });
      navigate(redirectTo, { replace: true });
    } catch (err) {
      setAuthError({
        code: err.code || 'NETWORK_ERROR',
        message: err.message || 'Unable to sign in. Please try again.',
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <main className="min-h-screen grid grid-cols-1 lg:grid-cols-[55%_45%] font-['Instrument_Sans',system-ui,sans-serif] antialiased">
      {/* LEFT PANEL: Visual Showcase */}
      <section
        aria-label="MassarAI Workspace Overview"
        className="hidden relative overflow-hidden bg-dark-surface-container-lowest text-dark-on-surface sm:flex flex-col justify-between p-page-margin sm:p-gutter-xl lg:p-section"
      >
        <div aria-hidden="true" className="absolute inset-0 bg-geometric-grid pointer-events-none" />
        <div aria-hidden="true" className="absolute inset-0 bg-emerald-ambient pointer-events-none" />

        {/* Brand Header */}
        <header className="relative z-10 flex flex-wrap items-center gap-gutter-md">
          <div className="flex items-center gap-gutter-sm">
            <div className="w-9 h-9 rounded-md bg-dark-secondary-container border border-dark-outline-variant flex items-center justify-center text-dark-primary">
              <Icons.Logo />
            </div>
            <span className="font-['Plus_Jakarta_Sans',system-ui,sans-serif] text-title-lg font-bold text-dark-on-surface tracking-tight">
              MassarAI
            </span>
          </div>

          <span
            role="status"
            className="inline-flex items-center px-gutter-sm py-1 rounded-full bg-dark-secondary-container border border-dark-outline-variant text-dark-on-secondary-container text-label-sm font-medium"
          >
            Teacher Workspace
          </span>
        </header>

        {/* Center Headline & Floating Preview Card */}
        <div className="relative z-10 my-gutter-xl lg:my-auto py-gutter-lg flex flex-col gap-gutter-xl max-w-xl">
          <div className="flex flex-col gap-gutter-md">
            <h1 className="font-['Plus_Jakarta_Sans',system-ui,sans-serif] text-display-lg-mobile lg:text-display-lg font-bold text-dark-on-surface text-balance">
              Less Excel. More Teaching.
            </h1>
            <p className="text-body-lg text-dark-on-surface-variant text-pretty max-w-prose">
              Import Massar sheets in seconds, automate normalized grading, and get AI pedagogical
              insights for every class.
            </p>
          </div>

          <article className="w-full rounded-lg bg-dark-surface-container/85 backdrop-blur-md border border-dark-outline-variant p-gutter-lg flex flex-col gap-gutter-md shadow-2xl">
            <header className="flex flex-wrap items-center justify-between gap-gutter-sm pb-gutter-md border-b border-dark-outline-variant">
              <div className="inline-flex items-center gap-gutter-sm px-gutter-sm py-1 rounded-md bg-dark-surface-container-low border border-dark-outline-variant">
                <Icons.File className="w-4 h-4 text-dark-primary shrink-0" />
                <span className="font-['Source_Code_Pro',ui-monospace,monospace] text-mono-sm text-dark-on-surface">
                  2BAC_PC1_Massar.xlsx · Validated
                </span>
              </div>
              <span className="inline-flex items-center gap-1.5 text-dark-primary text-label-sm font-medium">
                <Icons.Verified className="w-4 h-4 shrink-0" />
                <span>Synced</span>
              </span>
            </header>

            <div className="flex items-baseline justify-between gap-gutter-md">
              <div className="flex flex-col gap-gutter-xs">
                <span className="text-label-md text-dark-on-surface-variant">
                  Class Average
                </span>
                <span className="font-['Plus_Jakarta_Sans',system-ui,sans-serif] text-headline-lg font-bold text-dark-on-surface tabular-nums">
                  14.8 / 20
                </span>
              </div>
              <span className="text-label-sm text-dark-on-surface-variant tabular-nums">
                34 Students · Semester 1
              </span>
            </div>

            <div className="flex items-center gap-gutter-sm px-gutter-md py-gutter-sm rounded-md bg-dark-secondary-container/75 border border-dark-outline-variant">
              <Icons.Sparkle className="w-4 h-4 text-dark-primary shrink-0" />
              <p className="text-body-sm text-dark-on-secondary-container">
                AI Insight: 3 students need early math support
              </p>
            </div>
          </article>
        </div>

        {/* Bottom Feature Strip */}
        <footer className="relative z-10 pt-gutter-md border-t border-dark-outline-variant/60">
          <p className="text-label-md text-dark-on-surface-variant">
            Massar Compatible · Automated Grading · AI Assistant
          </p>
        </footer>
      </section>

      {/* RIGHT PANEL: Teacher Login Form */}
      <section
        aria-label="Teacher Sign In"
        className="bg-light-surface flex flex-col justify-center items-center p-page-margin sm:p-gutter-xl lg:p-section"
      >
        <div className="w-full max-w-sm flex flex-col gap-gutter-xl">
          <header className="flex flex-col gap-gutter-sm">
            <h2 className="font-['Plus_Jakarta_Sans',system-ui,sans-serif] text-headline-lg font-bold text-light-on-surface">
              Welcome back
            </h2>
            <p className="text-body-md text-light-on-surface-variant text-pretty">
              Sign in with your authorized teacher credentials to access your dashboard.
            </p>
          </header>

          {/* Expired Session Banner */}
          {showExpiredBanner && !authError && (
            <div
              role="status"
              className="flex items-start gap-gutter-sm rounded-md border border-amber-300 bg-amber-50 px-gutter-md py-3 text-body-sm text-amber-950"
            >
              <Icons.Clock className="w-4 h-4 text-amber-600 mt-0.5 shrink-0" />
              <span>Your session has expired. Please sign in again to continue.</span>
            </div>
          )}

          {/* Auth / Server Error Banner */}
          {authError && (
            <div
              role="alert"
              className="flex items-start gap-gutter-sm rounded-md border border-light-error/30 bg-light-error-container px-gutter-md py-3 text-body-sm text-light-on-error-container"
            >
              <Icons.Alert className="w-4 h-4 text-light-error mt-0.5 shrink-0" />
              <span>{authError.message}</span>
            </div>
          )}

          <form className="flex flex-col gap-gutter-lg" onSubmit={handleSubmit} noValidate>
            {/* 1. Username or Email */}
            <div className="flex flex-col gap-gutter-xs w-full">
              <label htmlFor="identifier-input" className="text-label-md font-medium text-light-on-surface">
                Username or Email
              </label>
              <div className="relative flex items-center">
                <span
                  aria-hidden="true"
                  className="absolute left-3.5 text-light-on-surface-variant flex items-center pointer-events-none"
                >
                  <Icons.User className="w-4 h-4" />
                </span>
                <input
                  id="identifier-input"
                  type="text"
                  name="identifier"
                  autoComplete="username"
                  required
                  disabled={isSubmitting}
                  value={identifier}
                  onChange={(e) => {
                    setIdentifier(e.target.value);
                    if (fieldErrors.identifier) {
                      setFieldErrors((prev) => ({ ...prev, identifier: undefined }));
                    }
                  }}
                  onBlur={() => setIdentifier((val) => val.trim())}
                  placeholder="prof.hmichi or teacher@school.ma"
                  aria-invalid={Boolean(fieldErrors.identifier)}
                  className={`w-full pl-10 pr-gutter-md py-3 rounded-2xl border bg-light-surface text-light-on-surface text-body-md placeholder:text-light-on-surface-variant focus:outline-none focus:ring-1 transition-colors duration-state-change ease-state-change disabled:bg-light-surface-container-low disabled:text-light-outline ${
                    fieldErrors.identifier
                      ? 'border-light-error focus:border-light-error focus:ring-light-error'
                      : 'border-light-outline-variant focus:border-light-primary focus:ring-light-primary'
                  }`}
                />
              </div>
              {fieldErrors.identifier && (
                <span className="text-label-sm text-light-error">
                  {fieldErrors.identifier}
                </span>
              )}
            </div>

            {/* 2. Password + Forgot Password link */}
            <div className="flex flex-col gap-gutter-xs w-full">
              <div className="flex items-center justify-between gap-2">
                <label htmlFor="password-input" className="text-label-md font-medium text-light-on-surface">
                  Password
                </label>
                <Link
                  to="/forgot-password"
                  className="text-label-sm font-medium text-light-primary hover:text-light-primary-container hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary rounded-sm"
                >
                  Forgot password?
                </Link>
              </div>
              <div className="relative flex items-center">
                <span
                  aria-hidden="true"
                  className="absolute left-3.5 text-light-on-surface-variant flex items-center pointer-events-none"
                >
                  <Icons.Lock className="w-4 h-4" />
                </span>
                <input
                  id="password-input"
                  type={showPassword ? 'text' : 'password'}
                  name="password"
                  autoComplete="current-password"
                  required
                  disabled={isSubmitting}
                  value={password}
                  onChange={(e) => {
                    setPassword(e.target.value);
                    if (fieldErrors.password) {
                      setFieldErrors((prev) => ({ ...prev, password: undefined }));
                    }
                  }}
                  placeholder="Enter your password"
                  aria-invalid={Boolean(fieldErrors.password)}
                  className={`w-full pl-10 pr-11 py-3 rounded-2xl border bg-light-surface text-light-on-surface text-body-md placeholder:text-light-on-surface-variant focus:outline-none focus:ring-1 transition-colors duration-state-change ease-state-change disabled:bg-light-surface-container-low disabled:text-light-outline ${
                    fieldErrors.password
                      ? 'border-light-error focus:border-light-error focus:ring-light-error'
                      : 'border-light-outline-variant focus:border-light-primary focus:ring-light-primary'
                  }`}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  disabled={isSubmitting}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  aria-pressed={showPassword}
                  className="absolute right-2.5 p-1.5 rounded-sm text-light-on-surface-variant hover:text-light-on-surface hover:bg-light-surface-container-low focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary transition-colors duration-state-change ease-state-change"
                >
                  {showPassword ? (
                    <Icons.EyeOff className="w-4 h-4" />
                  ) : (
                    <Icons.Eye className="w-4 h-4" />
                  )}
                </button>
              </div>
              {fieldErrors.password && (
                <span className="text-label-sm text-light-error">
                  {fieldErrors.password}
                </span>
              )}
            </div>

            {/* Primary CTA + Register link */}
            <div className="pt-gutter-xs flex flex-col gap-gutter-md">
              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full inline-flex items-center justify-center gap-gutter-sm px-gutter-lg py-3.5 rounded-md bg-light-primary text-light-on-primary text-label-lg font-semibold hover:bg-light-primary-container focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary focus-visible:ring-offset-2 disabled:opacity-60 disabled:cursor-not-allowed transition-colors duration-state-change ease-state-change"
              >
                {isSubmitting ? (
                  <>
                    <span className="h-4 w-4 animate-spin rounded-full border-2 border-light-on-primary border-t-transparent" />
                    <span>Signing in...</span>
                  </>
                ) : (
                  <>
                    <span>Sign in to Workspace</span>
                    <Icons.ArrowRight className="w-4 h-4" />
                  </>
                )}
              </button>

              {/* Register link */}
              <p className="text-center text-body-sm text-light-on-surface-variant">
                Don&apos;t have an account?{' '}
                <Link
                  to="/register"
                  className="font-semibold text-light-primary hover:text-light-primary-container hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary rounded-sm"
                >
                  Register
                </Link>
              </p>

              <p className="text-center text-label-sm text-light-on-surface-variant/80">
                Authorized teacher access only · Protected workspace
              </p>
            </div>
          </form>
        </div>
      </section>
    </main>
  );
}