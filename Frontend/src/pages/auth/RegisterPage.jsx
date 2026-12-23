import { useState, useEffect, useMemo } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  GraduationCap,
  FileText,
  CheckCircle2,
  Sparkles,
  AlertCircle,
  User,
  Mail,
  Lock,
  Eye,
  EyeOff,
  ArrowRight,
  Check,
  X,
} from "lucide-react";
import { useAuth } from "../../context/AuthContext";

const PASSWORD_RULES = [
  {
    id: "length",
    label: "At least 8 characters",
    test: (pw) => pw.length >= 8,
  },
  {
    id: "upper",
    label: "One uppercase letter (A–Z)",
    test: (pw) => /[A-Z]/.test(pw),
  },
  {
    id: "lower",
    label: "One lowercase letter (a–z)",
    test: (pw) => /[a-z]/.test(pw),
  },
  { id: "digit", label: "One number (0–9)", test: (pw) => /\d/.test(pw) },
  {
    id: "special",
    label: "One special character (!@#$...)",
    test: (pw) => /[^A-Za-z\d]/.test(pw),
  },
];

export default function RegisterPage() {
  const { register, isAuthenticated } = useAuth();
  const navigate = useNavigate();

  const [fullName, setFullName] = useState("");
  const [username, setUsername] = useState("");
  const [subjectName, setSubjectName] = useState("Physics & Chemistry");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [fieldErrors, setFieldErrors] = useState({});
  const [formError, setFormError] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const ruleStatus = useMemo(
    () =>
      PASSWORD_RULES.map((rule) => ({ ...rule, passed: rule.test(password) })),
    [password],
  );
  const allRulesPassed = ruleStatus.every((r) => r.passed);
  const hasConfirmInput = confirmPassword.length > 0;
  const passwordsMatch = hasConfirmInput && password === confirmPassword;

  useEffect(() => {
    if (isAuthenticated) {
      navigate("/dashboard", { replace: true });
    }
  }, [isAuthenticated, navigate]);

  const clearFieldError = (field) => {
    if (fieldErrors[field]) {
      setFieldErrors((prev) => ({ ...prev, [field]: undefined }));
    }
  };

  const validate = () => {
    const errors = {};
    const trimmedName = fullName.trim();
    const trimmedUsername = username.trim();

    if (!trimmedName) {
      errors.fullName = "Full name is required.";
    }
    if (!trimmedUsername) {
      errors.username = "Username is required.";
    } else if (trimmedUsername.length < 3) {
      errors.username = "Username must be at least 3 characters.";
    }
    if (!password) {
      errors.password = "Password is required.";
    } else if (!allRulesPassed) {
      errors.password = "Password does not meet all security requirements.";
    }
    if (!confirmPassword) {
      errors.confirmPassword = "Please confirm your password.";
    } else if (confirmPassword !== password) {
      errors.confirmPassword = "Passwords do not match.";
    }

    setFieldErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (isSubmitting) return;

    setFormError(null);
    if (!validate()) return;

    setIsSubmitting(true);
    try {
      await register({
        full_name: fullName.trim(),
        username: username.trim(),
        subjectName: subjectName.trim() || undefined,
        password,
      });
      navigate("/dashboard", { replace: true });
    } catch (err) {
      setFormError(
        err.message || "Unable to create account. Please try again.",
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <main className="min-h-screen grid grid-cols-1 lg:grid-cols-[55%_45%] font-['Instrument_Sans',system-ui,sans-serif] antialiased">
      {/* LEFT PANEL: Visual Showcase */}
      <section
        aria-label="Noqta Workspace Overview"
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
              Noqta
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
              Your Classes, Ready in Seconds.
            </h1>
            <p className="text-body-lg text-dark-on-surface-variant text-pretty max-w-prose">
              Create your teacher account to import Massar sheets, automate
              normalized grading, and get AI pedagogical insights from day one.
            </p>
          </div>

          <article className="w-full rounded-lg bg-dark-surface-container/85 backdrop-blur-md border border-dark-outline-variant p-gutter-lg flex flex-col gap-gutter-md shadow-2xl">
            <header className="flex flex-wrap items-center justify-between gap-gutter-sm pb-gutter-md border-b border-dark-outline-variant">
              <div className="inline-flex items-center gap-gutter-sm px-gutter-sm py-1 rounded-md bg-dark-surface-container-low border border-dark-outline-variant">
                <FileText
                  className="w-4 h-4 text-dark-primary shrink-0"
                  aria-hidden="true"
                />
                <span className="font-['Source_Code_Pro',ui-monospace,monospace] text-mono-sm text-dark-on-surface">
                  1BAC_SE2_Massar.xlsx · Ready
                </span>
              </div>
              <span className="inline-flex items-center gap-1.5 text-dark-primary text-label-sm font-medium">
                <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>Auto-Mapped</span>
              </span>
            </header>

            <div className="flex items-baseline justify-between gap-gutter-md">
              <div className="flex flex-col gap-gutter-xs">
                <span className="text-label-md text-dark-on-surface-variant">
                  Roster Imported
                </span>
                <span className="font-['Plus_Jakarta_Sans',system-ui,sans-serif] text-headline-lg font-bold text-dark-on-surface tabular-nums">
                  38 Students
                </span>
              </div>
              <span className="text-label-sm text-dark-on-surface-variant tabular-nums">
                Normalized / 20 · Term 1
              </span>
            </div>

            <div className="flex items-center gap-gutter-sm px-gutter-md py-gutter-sm rounded-md bg-dark-secondary-container/75 border border-dark-outline-variant">
              <Sparkles
                className="w-4 h-4 text-dark-primary shrink-0"
                aria-hidden="true"
              />
              <p className="text-body-sm text-dark-on-secondary-container">
                AI Setup: Coefficients, rosters &amp; grade scales synced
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

      {/* RIGHT PANEL: Register Form */}
      <section
        aria-label="Teacher Registration"
        className="bg-light-surface flex flex-col justify-center items-center p-page-margin sm:p-gutter-xl lg:p-section"
      >
        <div className="w-full max-w-sm flex flex-col gap-gutter-xl">
          <header className="flex flex-col gap-gutter-sm">
            <h2 className="font-['Plus_Jakarta_Sans',system-ui,sans-serif] text-headline-lg font-bold text-light-on-surface">
              Create your account
            </h2>
            <p className="text-body-md text-light-on-surface-variant text-pretty">
              Register with your official school email to set up your Noqta
              teacher workspace.
            </p>
          </header>

          {/* Form Error Banner */}
          {formError && (
            <div
              role="alert"
              className="flex items-start gap-gutter-sm rounded-md border border-light-error/30 bg-light-error-container px-gutter-md py-3 text-body-sm text-light-on-error-container"
            >
              <AlertCircle
                className="w-4 h-4 text-light-error mt-0.5 shrink-0"
                aria-hidden="true"
              />
              <span>{formError}</span>
            </div>
          )}

          <form
            className="flex flex-col gap-gutter-lg"
            onSubmit={handleSubmit}
            noValidate
          >
            {/* 1. Full Name */}
            <div className="flex flex-col gap-gutter-xs w-full">
              <label
                htmlFor="fullName-input"
                className="text-label-md font-medium text-light-on-surface"
              >
                Full Name
              </label>
              <div className="relative flex items-center">
                <span
                  aria-hidden="true"
                  className="absolute left-3.5 text-light-on-surface-variant flex items-center pointer-events-none"
                >
                  <User className="w-4 h-4" />
                </span>
                <input
                  id="fullName-input"
                  type="text"
                  name="fullName"
                  autoComplete="name"
                  required
                  disabled={isSubmitting}
                  value={fullName}
                  onChange={(e) => {
                    setFullName(e.target.value);
                    clearFieldError("fullName");
                  }}
                  onBlur={() => setFullName((val) => val.trim())}
                  placeholder="Nadia Hmichi"
                  aria-invalid={Boolean(fieldErrors.fullName)}
                  className={`w-full pl-10 pr-gutter-md py-3 rounded-2xl border bg-light-surface text-light-on-surface text-body-md placeholder:text-light-on-surface-variant focus:outline-none focus:ring-1 transition-colors duration-state-change ease-state-change disabled:bg-light-surface-container-low disabled:text-light-outline ${
                    fieldErrors.fullName
                      ? "border-light-error focus:border-light-error focus:ring-light-error"
                      : "border-light-outline-variant focus:border-light-primary focus:ring-light-primary"
                  }`}
                />
              </div>
              {fieldErrors.fullName && (
                <span className="text-label-sm text-light-error">
                  {fieldErrors.fullName}
                </span>
              )}
            </div>

            {/* 2. Username */}
            <div className="flex flex-col gap-gutter-xs w-full">
              <label
                htmlFor="username-input"
                className="text-label-md font-medium text-light-on-surface"
              >
                Username
              </label>
              <div className="relative flex items-center">
                <span
                  aria-hidden="true"
                  className="absolute left-3.5 text-light-on-surface-variant flex items-center pointer-events-none"
                >
                  <Mail className="w-4 h-4" />
                </span>
                <input
                  id="username-input"
                  type="text"
                  name="username"
                  autoComplete="username"
                  required
                  disabled={isSubmitting}
                  value={username}
                  onChange={(e) => {
                    setUsername(e.target.value);
                    clearFieldError("username");
                  }}
                  onBlur={() => setUsername((val) => val.trim())}
                  placeholder="prof.hmichi"
                  aria-invalid={Boolean(fieldErrors.username)}
                  className={`w-full pl-10 pr-gutter-md py-3 rounded-2xl border bg-light-surface text-light-on-surface text-body-md placeholder:text-light-on-surface-variant focus:outline-none focus:ring-1 transition-colors duration-state-change ease-state-change disabled:bg-light-surface-container-low disabled:text-light-outline ${
                    fieldErrors.username
                      ? "border-light-error focus:border-light-error focus:ring-light-error"
                      : "border-light-outline-variant focus:border-light-primary focus:ring-light-primary"
                  }`}
                />
              </div>
              {fieldErrors.username && (
                <span className="text-label-sm text-light-error">
                  {fieldErrors.username}
                </span>
              )}
            </div>

            {/* 2b. Subject */}
            <div className="flex flex-col gap-gutter-xs w-full">
              <label
                htmlFor="subject-input"
                className="text-label-md font-medium text-light-on-surface"
              >
                Subject Taught
              </label>
              <input
                id="subject-input"
                type="text"
                name="subjectName"
                disabled={isSubmitting}
                value={subjectName}
                onChange={(e) => setSubjectName(e.target.value)}
                placeholder="e.g. Mathematics, Physics & Chemistry"
                className="w-full px-gutter-md py-3 rounded-2xl border border-light-outline-variant bg-light-surface text-light-on-surface text-body-md placeholder:text-light-on-surface-variant focus:border-light-primary focus:outline-none focus:ring-1 focus:ring-light-primary"
              />
            </div>

            {/* 3. Password + Live Rules */}
            <div className="flex flex-col gap-gutter-xs w-full">
              <label
                htmlFor="register-password-input"
                className="text-label-md font-medium text-light-on-surface"
              >
                Password
              </label>
              <div className="relative flex items-center">
                <span
                  aria-hidden="true"
                  className="absolute left-3.5 text-light-on-surface-variant flex items-center pointer-events-none"
                >
                  <Lock className="w-4 h-4" />
                </span>
                <input
                  id="register-password-input"
                  type={showPassword ? "text" : "password"}
                  name="password"
                  autoComplete="new-password"
                  required
                  disabled={isSubmitting}
                  value={password}
                  onChange={(e) => {
                    setPassword(e.target.value);
                    clearFieldError("password");
                  }}
                  placeholder="Create a password"
                  aria-invalid={Boolean(fieldErrors.password)}
                  aria-describedby="password-rules"
                  className={`w-full pl-10 pr-11 py-3 rounded-2xl border bg-light-surface text-light-on-surface text-body-md placeholder:text-light-on-surface-variant focus:outline-none focus:ring-1 transition-colors duration-state-change ease-state-change disabled:bg-light-surface-container-low disabled:text-light-outline ${
                    fieldErrors.password
                      ? "border-light-error focus:border-light-error focus:ring-light-error"
                      : "border-light-outline-variant focus:border-light-primary focus:ring-light-primary"
                  }`}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  disabled={isSubmitting}
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  aria-pressed={showPassword}
                  className="absolute right-2.5 p-1.5 rounded-sm text-light-on-surface-variant hover:text-light-on-surface hover:bg-light-surface-container-low focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary transition-colors duration-state-change ease-state-change"
                >
                  {showPassword ? (
                    <EyeOff className="w-4 h-4" aria-hidden="true" />
                  ) : (
                    <Eye className="w-4 h-4" aria-hidden="true" />
                  )}
                </button>
              </div>

              {/* Visible Password Rules Checklist */}
              <ul
                id="password-rules"
                aria-label="Password requirements"
                className="mt-1.5 rounded-md bg-light-surface-container-low border border-light-outline-variant/60 px-3 py-2.5 grid grid-cols-1 gap-1.5"
              >
                {ruleStatus.map((rule) => (
                  <li
                    key={rule.id}
                    className={`flex items-center gap-2 text-label-sm transition-colors ${
                      rule.passed
                        ? "text-light-primary font-medium"
                        : "text-light-on-surface-variant"
                    }`}
                  >
                    {rule.passed ? (
                      <Check
                        className="w-3.5 h-3.5 shrink-0 text-light-primary"
                        aria-hidden="true"
                      />
                    ) : (
                      <span
                        aria-hidden="true"
                        className="w-3.5 h-3.5 shrink-0 flex items-center justify-center"
                      >
                        <span className="w-1.5 h-1.5 rounded-full bg-light-outline/60" />
                      </span>
                    )}
                    <span>{rule.label}</span>
                  </li>
                ))}
              </ul>

              {fieldErrors.password && (
                <span className="text-label-sm text-light-error">
                  {fieldErrors.password}
                </span>
              )}
            </div>

            {/* 4. Confirm Password + Live Matcher */}
            <div className="flex flex-col gap-gutter-xs w-full">
              <label
                htmlFor="register-confirm-input"
                className="text-label-md font-medium text-light-on-surface"
              >
                Confirm Password
              </label>
              <div className="relative flex items-center">
                <span
                  aria-hidden="true"
                  className="absolute left-3.5 text-light-on-surface-variant flex items-center pointer-events-none"
                >
                  <Lock className="w-4 h-4" />
                </span>
                <input
                  id="register-confirm-input"
                  type={showConfirmPassword ? "text" : "password"}
                  name="confirmPassword"
                  autoComplete="new-password"
                  required
                  disabled={isSubmitting}
                  value={confirmPassword}
                  onChange={(e) => {
                    setConfirmPassword(e.target.value);
                    clearFieldError("confirmPassword");
                  }}
                  placeholder="Re-enter your password"
                  aria-invalid={
                    Boolean(fieldErrors.confirmPassword) ||
                    (hasConfirmInput && !passwordsMatch)
                  }
                  className={`w-full pl-10 pr-11 py-3 rounded-2xl border bg-light-surface text-light-on-surface text-body-md placeholder:text-light-on-surface-variant focus:outline-none focus:ring-1 transition-colors duration-state-change ease-state-change disabled:bg-light-surface-container-low disabled:text-light-outline ${
                    fieldErrors.confirmPassword ||
                    (hasConfirmInput && !passwordsMatch)
                      ? "border-light-error focus:border-light-error focus:ring-light-error"
                      : passwordsMatch
                        ? "border-light-primary focus:border-light-primary focus:ring-light-primary"
                        : "border-light-outline-variant focus:border-light-primary focus:ring-light-primary"
                  }`}
                />
                <button
                  type="button"
                  onClick={() => setShowConfirmPassword((prev) => !prev)}
                  disabled={isSubmitting}
                  aria-label={
                    showConfirmPassword
                      ? "Hide confirm password"
                      : "Show confirm password"
                  }
                  aria-pressed={showConfirmPassword}
                  className="absolute right-2.5 p-1.5 rounded-sm text-light-on-surface-variant hover:text-light-on-surface hover:bg-light-surface-container-low focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary transition-colors duration-state-change ease-state-change"
                >
                  {showConfirmPassword ? (
                    <EyeOff className="w-4 h-4" aria-hidden="true" />
                  ) : (
                    <Eye className="w-4 h-4" aria-hidden="true" />
                  )}
                </button>
              </div>

              {/* Live Password Match Status */}
              {hasConfirmInput && (
                <p
                  role="status"
                  className={`flex items-center gap-1.5 text-label-sm font-medium ${
                    passwordsMatch ? "text-light-primary" : "text-light-error"
                  }`}
                >
                  {passwordsMatch ? (
                    <>
                      <Check
                        className="w-3.5 h-3.5 shrink-0"
                        aria-hidden="true"
                      />
                      <span>Passwords match</span>
                    </>
                  ) : (
                    <>
                      <X className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                      <span>Passwords do not match</span>
                    </>
                  )}
                </p>
              )}

              {fieldErrors.confirmPassword && !hasConfirmInput && (
                <span className="text-label-sm text-light-error">
                  {fieldErrors.confirmPassword}
                </span>
              )}
            </div>

            {/* Primary CTA & Sign-in link */}
            <div className="pt-gutter-xs flex flex-col gap-gutter-md">
              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full inline-flex items-center justify-center gap-gutter-sm px-gutter-lg py-3.5 rounded-md bg-light-primary text-light-on-primary text-label-lg font-semibold hover:bg-light-primary-container focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary focus-visible:ring-offset-2 disabled:opacity-60 disabled:cursor-not-allowed transition-colors duration-state-change ease-state-change"
              >
                {isSubmitting ? (
                  <>
                    <span className="h-4 w-4 animate-spin rounded-full border-2 border-light-on-primary border-t-transparent" />
                    <span>Creating account...</span>
                  </>
                ) : (
                  <>
                    <span>Create Workspace Account</span>
                    <ArrowRight className="w-4 h-4" aria-hidden="true" />
                  </>
                )}
              </button>

              <p className="text-center text-body-sm text-light-on-surface-variant">
                Already have an account?{" "}
                <Link
                  to="/login"
                  className="font-semibold text-light-primary hover:text-light-primary-container hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary rounded-sm"
                >
                  Sign in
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
