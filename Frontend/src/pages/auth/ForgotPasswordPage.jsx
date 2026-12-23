import { useState, useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  GraduationCap,
  Shield,
  ShieldCheck,
  KeyRound,
  ArrowLeft,
  Mail,
  CheckCircle2,
  AlertCircle,
  ArrowRight,
} from "lucide-react";
import { useAuth } from "../../context/AuthContext";

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export default function ForgotPasswordPage() {
  const { requestPasswordReset, isAuthenticated } = useAuth();
  const navigate = useNavigate();

  const [email, setEmail] = useState("");
  const [fieldError, setFieldError] = useState(null);
  const [serverError, setServerError] = useState(null);
  const [isSent, setIsSent] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (isAuthenticated) {
      navigate("/dashboard", { replace: true });
    }
  }, [isAuthenticated, navigate]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (isSubmitting) return;

    const trimmed = email.trim();
    setServerError(null);

    if (!trimmed) {
      setFieldError("School email is required.");
      return;
    }
    if (!EMAIL_REGEX.test(trimmed)) {
      setFieldError("Please enter a valid school email address.");
      return;
    }

    setFieldError(null);
    setIsSubmitting(true);
    try {
      if (typeof requestPasswordReset === "function") {
        await requestPasswordReset({ email: trimmed });
      }
      setIsSent(true);
    } catch (err) {
      setServerError(
        err.message || "Unable to send reset link. Please try again.",
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <main className="min-h-screen grid grid-cols-1 lg:grid-cols-[55%_45%] font-['Instrument_Sans',system-ui,sans-serif] antialiased">
      {/* LEFT PANEL: Visual Showcase */}
      <section
        aria-label="MassarAI Workspace Security"
        className="hidden relative overflow-hidden bg-dark-surface-container-lowest text-dark-on-surface sm:flex flex-col justify-between p-page-margin sm:p-gutter-xl lg:p-section"
      >
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-geometric-grid pointer-events-none"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-emerald-ambient pointer-events-none"
        />

        {/* Brand Header */}
        <header className="relative z-10 flex flex-wrap items-center gap-gutter-md">
          <div className="flex items-center gap-gutter-sm">
            <div className="w-9 h-9 rounded-md bg-dark-secondary-container border border-dark-outline-variant flex items-center justify-center text-dark-primary">
              <GraduationCap className="w-5 h-5" aria-hidden="true" />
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

        {/* Center Headline & Floating Security Preview Card */}
        <div className="relative z-10 my-gutter-xl lg:my-auto py-gutter-lg flex flex-col gap-gutter-xl max-w-xl">
          <div className="flex flex-col gap-gutter-md">
            <h1 className="font-['Plus_Jakarta_Sans',system-ui,sans-serif] text-display-lg-mobile lg:text-display-lg font-bold text-dark-on-surface text-balance">
              Secure Access. Zero Downtime.
            </h1>
            <p className="text-body-lg text-dark-on-surface-variant text-pretty max-w-prose">
              Recover your teacher workspace credentials quickly so you can get
              back to your classes, Massar sheets, and grading.
            </p>
          </div>

          <article className="w-full rounded-lg bg-dark-surface-container/85 backdrop-blur-md border border-dark-outline-variant p-gutter-lg flex flex-col gap-gutter-md shadow-2xl">
            <header className="flex flex-wrap items-center justify-between gap-gutter-sm pb-gutter-md border-b border-dark-outline-variant">
              <div className="inline-flex items-center gap-gutter-sm px-gutter-sm py-1 rounded-md bg-dark-surface-container-low border border-dark-outline-variant">
                <Shield
                  className="w-4 h-4 text-dark-primary shrink-0"
                  aria-hidden="true"
                />
                <span className="font-['Source_Code_Pro',ui-monospace,monospace] text-mono-sm text-dark-on-surface">
                  prof.hmichi@school.ma
                </span>
              </div>
              <span className="inline-flex items-center gap-1.5 text-dark-primary text-label-sm font-medium">
                <ShieldCheck className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>Verified</span>
              </span>
            </header>

            <div className="flex items-baseline justify-between gap-gutter-md">
              <div className="flex flex-col gap-gutter-xs">
                <span className="text-label-md text-dark-on-surface-variant">
                  Account Recovery
                </span>
                <span className="font-['Plus_Jakarta_Sans',system-ui,sans-serif] text-headline-lg font-bold text-dark-on-surface">
                  Protected
                </span>
              </div>
              <span className="text-label-sm text-dark-on-surface-variant tabular-nums">
                15 min link expiry
              </span>
            </div>

            <div className="flex items-center gap-gutter-sm px-gutter-md py-gutter-sm rounded-md bg-dark-secondary-container/75 border border-dark-outline-variant">
              <KeyRound
                className="w-4 h-4 text-dark-primary shrink-0"
                aria-hidden="true"
              />
              <p className="text-body-sm text-dark-on-secondary-container">
                Encrypted reset links preserve all student grades &amp; sheets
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

      {/* RIGHT PANEL: Forgot Password Form */}
      <section
        aria-label="Reset Password"
        className="bg-light-surface flex flex-col justify-center items-center p-page-margin sm:p-gutter-xl lg:p-section"
      >
        <div className="w-full max-w-sm flex flex-col gap-gutter-xl">
          {/* Back to sign in */}
          <div>
            <Link
              to="/login"
              className="inline-flex items-center gap-gutter-xs text-label-md font-medium text-light-on-surface-variant hover:text-light-primary transition-colors duration-state-change"
            >
              <ArrowLeft className="w-4 h-4" aria-hidden="true" />
              <span>Back to sign in</span>
            </Link>
          </div>

          {/* Header */}
          <header className="flex flex-col gap-gutter-sm">
            <h2 className="font-['Plus_Jakarta_Sans',system-ui,sans-serif] text-headline-lg font-bold text-light-on-surface">
              Reset your password
            </h2>
            <p className="text-body-md text-light-on-surface-variant text-pretty">
              Enter your authorized school email and we will send you a secure
              reset link.
            </p>
          </header>

          {/* Server Error Banner */}
          {serverError && (
            <div
              role="alert"
              className="flex items-start gap-gutter-sm rounded-md border border-light-error/30 bg-light-error-container px-gutter-md py-3 text-body-sm text-light-on-error-container"
            >
              <AlertCircle
                className="w-4 h-4 text-light-error mt-0.5 shrink-0"
                aria-hidden="true"
              />
              <span>{serverError}</span>
            </div>
          )}

          {/* Form */}
          <form
            className="flex flex-col gap-gutter-lg"
            onSubmit={handleSubmit}
            noValidate
          >
            {/* School Email */}
            <div className="flex flex-col gap-gutter-xs w-full">
              <label
                htmlFor="recovery-email-input"
                className="text-label-md font-medium text-light-on-surface"
              >
                School Email
              </label>
              <div className="relative flex items-center">
                <span
                  aria-hidden="true"
                  className="absolute left-3.5 text-light-on-surface-variant flex items-center pointer-events-none"
                >
                  <Mail className="w-4 h-4" />
                </span>
                <input
                  id="recovery-email-input"
                  type="email"
                  name="email"
                  inputMode="email"
                  autoComplete="email"
                  required
                  disabled={isSubmitting}
                  value={email}
                  onChange={(e) => {
                    setEmail(e.target.value);
                    if (fieldError) setFieldError(null);
                    if (isSent) setIsSent(false);
                  }}
                  onBlur={() => setEmail((val) => val.trim())}
                  placeholder="teacher@school.ma"
                  aria-invalid={Boolean(fieldError)}
                  className={`w-full pl-10 pr-gutter-md py-3 rounded-2xl border bg-light-surface text-light-on-surface text-body-md placeholder:text-light-on-surface-variant focus:outline-none focus:ring-1 transition-colors duration-state-change ease-state-change disabled:bg-light-surface-container-low disabled:text-light-outline ${
                    fieldError
                      ? "border-light-error focus:border-light-error focus:ring-light-error"
                      : "border-light-outline-variant focus:border-light-primary focus:ring-light-primary"
                  }`}
                />
              </div>
              {fieldError && (
                <span className="text-label-sm text-light-error">
                  {fieldError}
                </span>
              )}
            </div>

            {/* Confirmation Banner */}
            {isSent && (
              <div
                role="status"
                className="flex items-start gap-gutter-sm px-gutter-md py-gutter-sm rounded-md bg-light-secondary-container text-light-on-secondary-container border border-light-outline-variant"
              >
                <CheckCircle2
                  className="w-4 h-4 text-light-primary shrink-0 mt-0.5"
                  aria-hidden="true"
                />
                <p className="text-body-sm">
                  If an authorized account matches that school email, a reset
                  link has been sent. Please check your school inbox within 15
                  minutes.
                </p>
              </div>
            )}

            {/* Primary CTA */}
            <div className="pt-gutter-xs flex flex-col gap-gutter-md">
              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full inline-flex items-center justify-center gap-gutter-sm px-gutter-lg py-3.5 rounded-md bg-light-primary text-light-on-primary text-label-lg font-semibold hover:bg-light-primary-container focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary focus-visible:ring-offset-2 disabled:opacity-60 disabled:cursor-not-allowed transition-colors duration-state-change ease-state-change"
              >
                {isSubmitting ? (
                  <>
                    <span className="h-4 w-4 animate-spin rounded-full border-2 border-light-on-primary border-t-transparent" />
                    <span>Sending link...</span>
                  </>
                ) : (
                  <>
                    <span>
                      {isSent ? "Resend Reset Link" : "Send Reset Link"}
                    </span>
                    <ArrowRight className="w-4 h-4" aria-hidden="true" />
                  </>
                )}
              </button>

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
