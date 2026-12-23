import { useState, useEffect, useMemo, useCallback } from "react";
import { useOutletContext, useNavigate } from "react-router-dom";
import {
  User,
  Building2,
  Sliders,
  ShieldCheck,
  Sparkles,
  Lock,
  Eye,
  EyeOff,
  Check,
  X,
  Save,
  RotateCcw,
  LogOut,
  CheckCircle2,
  GraduationCap,
  AlertTriangle,
} from "lucide-react";
import { useAuth } from "../../context/AuthContext";
import { useClassData } from "../../context/ClassDataContext";

const PROFILE_STORAGE_KEY = "massarai_teacher_profile";
const PREFS_STORAGE_KEY = "massarai_teacher_prefs";

const DEFAULT_PROFILE = {
  fullName: "Prof. Nadia Hmichi",
  email: "hmichi@school.ma",
  username: "prof.hmichi",
  teacherId: "T-MA-20481",
  school: "Lycée Qualifiant Ibn Sina",
  academy: "AREF Béni Mellal-Khénifra",
  city: "Khouribga",
  subject: "Physics & Chemistry",
  academicYear: "2026 / 2027",
  classes: ["2BAC PC1", "1BAC SE2", "TC S1"],
};

const DEFAULT_PREFS = {
  examCount: 1,
  atRiskThreshold: 10.0,
  honorThreshold: 14.0,
  iaWeights: {
    participation: 5,
    behavior: 5,
    absence: 5,
    notebook: 5,
  },
  aiLanguage: "FR",
  aiTone: "Formal Massar",
  autoGroundClassStats: true,
  includeAttendanceInRemarks: true,
};

const TABS = [
  { id: "profile", label: "Profile & School", Icon: User },
  { id: "grading", label: "Massar Grading", Icon: Sliders },
  { id: "security", label: "Security", Icon: ShieldCheck },
  { id: "ai", label: "AI Preferences", Icon: Sparkles },
];

const SUBJECT_OPTIONS = [
  "Physics & Chemistry",
  "Mathematics",
  "Life & Earth Sciences (SVT)",
  "Computer Science",
  "French",
  "Arabic",
  "English",
  "Philosophy",
];

const AI_LANGUAGES = [
  { code: "FR", label: "Français" },
  { code: "AR", label: "العربية" },
  { code: "DARIJA", label: "Darija" },
  { code: "EN", label: "English" },
];

const AI_TONES = [
  {
    id: "Formal Massar",
    desc: "Official academic phrasing ready to paste into Massar.",
  },
  {
    id: "Encouraging",
    desc: "Warm, motivating feedback focused on student growth.",
  },
  {
    id: "Direct & Concise",
    desc: "Short 1-sentence remarks highlighting key gaps.",
  },
];

function evaluatePassword(pw) {
  return [
    { id: "len", label: "At least 8 characters", pass: pw.length >= 8 },
    {
      id: "upper",
      label: "At least 1 uppercase letter (A-Z)",
      pass: /[A-Z]/.test(pw),
    },
    {
      id: "lower",
      label: "At least 1 lowercase letter (a-z)",
      pass: /[a-z]/.test(pw),
    },
    { id: "digit", label: "At least 1 number (0-9)", pass: /\d/.test(pw) },
    {
      id: "special",
      label: "At least 1 special character (!@#$...)",
      pass: /[^A-Za-z0-9]/.test(pw),
    },
  ];
}

export default function ProfilePage() {
  const outlet = useOutletContext() || {};
  const setHeaderActions = outlet.setHeaderActions;
  const { user, logout } = useAuth() || {};
  const { resetDemoData } = useClassData();
  const navigate = useNavigate();

  const [activeTab, setActiveTab] = useState("profile");
  const [toast, setToast] = useState(null);

  const [profile, setProfile] = useState(() => {
    try {
      const saved = localStorage.getItem(PROFILE_STORAGE_KEY);
      if (saved) return { ...DEFAULT_PROFILE, ...JSON.parse(saved) };
    } catch {
      // ignore storage errors
    }
    return {
      ...DEFAULT_PROFILE,
      fullName: user?.name || user?.fullName || DEFAULT_PROFILE.fullName,
      email: user?.email || DEFAULT_PROFILE.email,
    };
  });

  const [prefs, setPrefs] = useState(() => {
    try {
      const saved = localStorage.getItem(PREFS_STORAGE_KEY);
      if (saved) return { ...DEFAULT_PREFS, ...JSON.parse(saved) };
    } catch {
      // ignore storage errors
    }
    return DEFAULT_PREFS;
  });

  const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false);

  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showCurrentPw, setShowCurrentPw] = useState(false);
  const [showNewPw, setShowNewPw] = useState(false);
  const [showConfirmPw, setShowConfirmPw] = useState(false);
  const [passwordStatus, setPasswordStatus] = useState(null);

  const passwordRules = useMemo(
    () => evaluatePassword(newPassword),
    [newPassword],
  );
  const allPasswordRulesMet = passwordRules.every((r) => r.pass);
  const passwordsMatch =
    newPassword.length > 0 && newPassword === confirmPassword;

  const iaTotalWeight =
    Number(prefs.iaWeights.participation) +
    Number(prefs.iaWeights.behavior) +
    Number(prefs.iaWeights.absence) +
    Number(prefs.iaWeights.notebook);

  const initials = useMemo(() => {
    const cleaned = profile.fullName.replace(/^Prof\.?\s*/i, "").trim();
    const parts = cleaned.split(/\s+/);
    return ((parts[0]?.[0] || "N") + (parts[1]?.[0] || "H")).toUpperCase();
  }, [profile.fullName]);

  const showToast = useCallback((message, tone = "success") => {
    setToast({ message, tone });
    setTimeout(() => setToast(null), 2600);
  }, []);

  const handleSaveAll = useCallback(() => {
    if (iaTotalWeight !== 20) {
      showToast("Integrated Activities weights must total 20/20.", "error");
      setActiveTab("grading");
      return;
    }
    try {
      localStorage.setItem(PROFILE_STORAGE_KEY, JSON.stringify(profile));
      localStorage.setItem(PREFS_STORAGE_KEY, JSON.stringify(prefs));
    } catch {
      // ignore storage quota issues
    }
    setHasUnsavedChanges(false);
    showToast("Profile & MassarAI preferences saved.");
  }, [profile, prefs, iaTotalWeight, showToast]);

  const handleResetGradingDefaults = () => {
    setPrefs((prev) => ({
      ...prev,
      examCount: DEFAULT_PREFS.examCount,
      atRiskThreshold: DEFAULT_PREFS.atRiskThreshold,
      honorThreshold: DEFAULT_PREFS.honorThreshold,
      iaWeights: { ...DEFAULT_PREFS.iaWeights },
    }));
    setHasUnsavedChanges(true);
    showToast("Restored official Massar grading defaults.");
  };

  const handleResetDemoClasses = () => {
    resetDemoData();
    showToast("All class rosters reset to clean demo data.");
  };

  const handlePasswordSubmit = (e) => {
    e.preventDefault();
    if (!currentPassword.trim()) {
      setPasswordStatus({
        type: "error",
        text: "Enter your current password first.",
      });
      return;
    }
    if (!allPasswordRulesMet) {
      setPasswordStatus({
        type: "error",
        text: "New password does not meet all 5 CDC security rules.",
      });
      return;
    }
    if (!passwordsMatch) {
      setPasswordStatus({
        type: "error",
        text: "Password confirmation does not match.",
      });
      return;
    }
    setCurrentPassword("");
    setNewPassword("");
    setConfirmPassword("");
    setPasswordStatus({
      type: "success",
      text: "Password updated locally for this demo session.",
    });
  };

  const handleSignOut = () => {
    logout?.();
    navigate("/login", { replace: true });
  };

  useEffect(() => {
    if (!setHeaderActions) return;
    setHeaderActions(
      <button
        type="button"
        onClick={handleSaveAll}
        className={`inline-flex items-center gap-1.5 rounded-2xl px-4 py-2 text-xs font-semibold transition-all shadow-sm ${
          hasUnsavedChanges
            ? "bg-light-primary text-light-on-primary hover:bg-light-primary-container"
            : "border border-light-outline-variant bg-light-surface text-light-on-surface hover:bg-light-surface-container-low"
        }`}
      >
        <Save className="h-4 w-4" />
        <span>{hasUnsavedChanges ? "Save Changes" : "Saved"}</span>
      </button>,
    );
    return () => setHeaderActions(null);
  }, [setHeaderActions, handleSaveAll, hasUnsavedChanges]);

  const updateProfileField = (field, value) => {
    setProfile((prev) => ({ ...prev, [field]: value }));
    setHasUnsavedChanges(true);
  };

  const updatePrefField = (field, value) => {
    setPrefs((prev) => ({ ...prev, [field]: value }));
    setHasUnsavedChanges(true);
  };

  const updateIaWeight = (key, value) => {
    const num = Math.max(0, Math.min(20, Number(value) || 0));
    setPrefs((prev) => ({
      ...prev,
      iaWeights: { ...prev.iaWeights, [key]: num },
    }));
    setHasUnsavedChanges(true);
  };

  return (
    <div className="min-h-[calc(100vh-4rem)] bg-light-background px-4 sm:px-6 lg:px-8 py-6">
      <div className="mx-auto max-w-5xl space-y-6">
        {toast && (
          <div
            className={`fixed bottom-5 right-5 z-50 flex items-center gap-2 rounded-2xl px-4 py-3 text-sm font-medium shadow-lg border ${
              toast.tone === "error"
                ? "bg-light-error-container text-light-on-error-container border-light-error/30"
                : "bg-dark-surface-container-lowest text-dark-on-surface border-dark-primary/40"
            }`}
          >
            {toast.tone === "error" ? (
              <AlertTriangle className="h-4 w-4 shrink-0" />
            ) : (
              <CheckCircle2 className="h-4 w-4 shrink-0 text-dark-primary" />
            )}
            <span>{toast.message}</span>
          </div>
        )}

        <section className="relative overflow-hidden rounded-2xl bg-dark-surface-container-lowest border border-dark-outline-variant/70 p-6 text-dark-on-surface shadow-sm">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-5">
            <div className="flex items-center gap-4">
              <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl bg-dark-primary-container text-light-on-primary-container font-headline text-xl font-bold shadow-md">
                {initials}
              </div>
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="font-headline text-xl font-bold text-dark-on-surface">
                    {profile.fullName}
                  </h2>
                  <span className="rounded-xl bg-dark-secondary-container px-2.5 py-0.5 font-mono text-[11px] font-semibold text-dark-primary">
                    {profile.teacherId}
                  </span>
                </div>
                <p className="text-sm text-dark-on-surface-variant">
                  {profile.subject} • {profile.school}, {profile.city}
                </p>
                <div className="flex flex-wrap items-center gap-2 pt-1">
                  {profile.classes.map((cls) => (
                    <span
                      key={cls}
                      className="inline-flex items-center gap-1 rounded-xl bg-dark-surface-container px-2.5 py-1 font-mono text-[11px] text-dark-on-surface"
                    >
                      <GraduationCap className="h-3 w-3 text-dark-primary" />
                      {cls}
                    </span>
                  ))}
                </div>
              </div>
            </div>

            <div className="flex sm:flex-col items-start sm:items-end gap-2">
              <button
                type="button"
                onClick={handleResetDemoClasses}
                className="inline-flex items-center gap-1.5 rounded-2xl bg-dark-surface-container px-3.5 py-2 text-xs font-semibold text-dark-primary hover:bg-dark-secondary-container transition-colors"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Reset Demo Data
              </button>
              <button
                type="button"
                onClick={handleSignOut}
                className="inline-flex items-center gap-1.5 rounded-2xl border border-dark-outline-variant px-3.5 py-2 text-xs font-semibold text-dark-on-surface-variant hover:border-dark-tertiary hover:text-dark-tertiary transition-colors"
              >
                <LogOut className="h-3.5 w-3.5" />
                Sign Out
              </button>
            </div>
          </div>
        </section>

        <div className="flex flex-wrap gap-2 border-b border-light-outline-variant/70 pb-3">
          {TABS.map(({ id, label, Icon }) => {
            const active = activeTab === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => setActiveTab(id)}
                className={`inline-flex items-center gap-2 rounded-2xl px-4 py-2.5 text-xs sm:text-sm font-semibold transition-all ${
                  active
                    ? "bg-light-primary text-light-on-primary shadow-sm"
                    : "bg-light-surface border border-light-outline-variant/70 text-light-on-surface-variant hover:text-light-on-surface hover:bg-light-surface-container-low"
                }`}
              >
                <Icon className="h-4 w-4" />
                {label}
              </button>
            );
          })}
        </div>

        {activeTab === "profile" && (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="lg:col-span-2 rounded-2xl border border-light-outline-variant/80 bg-light-surface p-6 space-y-5 shadow-xs">
              <div>
                <h3 className="font-headline text-base font-bold text-light-on-surface">
                  Teacher Information
                </h3>
                <p className="text-xs text-light-on-surface-variant mt-0.5">
                  Used on exported Massar Excel sheets and parent
                  communications.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-light-on-surface-variant">
                    Full Name
                  </label>
                  <input
                    type="text"
                    value={profile.fullName}
                    onChange={(e) =>
                      updateProfileField("fullName", e.target.value)
                    }
                    className="w-full rounded-2xl border border-light-outline-variant bg-light-surface-container-low px-3.5 py-2.5 text-sm text-light-on-surface focus:border-light-primary focus:ring-2 focus:ring-light-primary/20 outline-none"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-light-on-surface-variant">
                    School Email
                  </label>
                  <input
                    type="email"
                    value={profile.email}
                    onChange={(e) =>
                      updateProfileField("email", e.target.value)
                    }
                    className="w-full rounded-2xl border border-light-outline-variant bg-light-surface-container-low px-3.5 py-2.5 text-sm text-light-on-surface focus:border-light-primary focus:ring-2 focus:ring-light-primary/20 outline-none"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-light-on-surface-variant">
                    Primary Subject
                  </label>
                  <select
                    value={profile.subject}
                    onChange={(e) =>
                      updateProfileField("subject", e.target.value)
                    }
                    className="w-full rounded-2xl border border-light-outline-variant bg-light-surface-container-low px-3.5 py-2.5 text-sm text-light-on-surface focus:border-light-primary focus:ring-2 focus:ring-light-primary/20 outline-none"
                  >
                    {SUBJECT_OPTIONS.map((subj) => (
                      <option key={subj} value={subj}>
                        {subj}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-light-on-surface-variant">
                    Massar Username
                  </label>
                  <input
                    type="text"
                    value={profile.username}
                    onChange={(e) =>
                      updateProfileField("username", e.target.value)
                    }
                    className="w-full rounded-2xl border border-light-outline-variant bg-light-surface-container-low px-3.5 py-2.5 font-mono text-sm text-light-on-surface focus:border-light-primary focus:ring-2 focus:ring-light-primary/20 outline-none"
                  />
                </div>
              </div>
            </div>

            <div className="rounded-2xl border border-light-outline-variant/80 bg-light-surface p-6 space-y-4 shadow-xs">
              <div className="flex items-center gap-2">
                <Building2 className="h-4 w-4 text-light-primary" />
                <h3 className="font-headline text-base font-bold text-light-on-surface">
                  Establishment
                </h3>
              </div>

              <div className="space-y-3.5">
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-light-on-surface-variant">
                    School / Lycée Name
                  </label>
                  <input
                    type="text"
                    value={profile.school}
                    onChange={(e) =>
                      updateProfileField("school", e.target.value)
                    }
                    className="w-full rounded-2xl border border-light-outline-variant bg-light-surface-container-low px-3.5 py-2.5 text-sm text-light-on-surface focus:border-light-primary focus:ring-2 focus:ring-light-primary/20 outline-none"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-light-on-surface-variant">
                    Regional Academy (AREF)
                  </label>
                  <input
                    type="text"
                    value={profile.academy}
                    onChange={(e) =>
                      updateProfileField("academy", e.target.value)
                    }
                    className="w-full rounded-2xl border border-light-outline-variant bg-light-surface-container-low px-3.5 py-2.5 text-sm text-light-on-surface focus:border-light-primary focus:ring-2 focus:ring-light-primary/20 outline-none"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-light-on-surface-variant">
                    City
                  </label>
                  <input
                    type="text"
                    value={profile.city}
                    onChange={(e) => updateProfileField("city", e.target.value)}
                    className="w-full rounded-2xl border border-light-outline-variant bg-light-surface-container-low px-3.5 py-2.5 text-sm text-light-on-surface focus:border-light-primary focus:ring-2 focus:ring-light-primary/20 outline-none"
                  />
                </div>
              </div>
            </div>
          </div>
        )}

        {activeTab === "grading" && (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="lg:col-span-2 rounded-2xl border border-light-outline-variant/80 bg-light-surface p-6 space-y-6 shadow-xs">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <h3 className="font-headline text-base font-bold text-light-on-surface">
                    Integrated Activities (IA) Normalization Caps
                  </h3>
                  <p className="text-xs text-light-on-surface-variant mt-0.5">
                    Participation scales positively; Behavior, Absence, and
                    Notebook apply inverse penalties. Total must equal 20/20.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleResetGradingDefaults}
                  className="inline-flex items-center gap-1.5 rounded-2xl border border-light-outline-variant px-3 py-1.5 text-xs font-semibold text-light-on-surface-variant hover:text-light-on-surface hover:bg-light-surface-container-low"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  Defaults
                </button>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                {[
                  {
                    key: "participation",
                    label: "Participation (P)",
                    type: "Positive",
                  },
                  { key: "behavior", label: "Behavior (B)", type: "Inverse" },
                  { key: "absence", label: "Absence (A)", type: "Inverse" },
                  { key: "notebook", label: "Notebook (N)", type: "Inverse" },
                ].map((item) => (
                  <div
                    key={item.key}
                    className="rounded-2xl border border-light-outline-variant/70 bg-light-surface-container-low p-3.5 space-y-2"
                  >
                    <div className="text-xs font-semibold text-light-on-surface">
                      {item.label}
                    </div>
                    <input
                      type="number"
                      min="0"
                      max="20"
                      value={prefs.iaWeights[item.key]}
                      onChange={(e) => updateIaWeight(item.key, e.target.value)}
                      className="w-full rounded-xl border border-light-outline-variant bg-light-surface px-3 py-1.5 font-mono tabular-nums text-sm font-bold text-light-on-surface focus:border-light-primary outline-none"
                    />
                    <div className="text-[10px] font-mono text-light-on-surface-variant">
                      {item.type} • max /{prefs.iaWeights[item.key]}
                    </div>
                  </div>
                ))}
              </div>

              <div
                className={`flex items-center justify-between rounded-2xl px-4 py-3 text-xs font-semibold ${
                  iaTotalWeight === 20
                    ? "bg-light-secondary-container/70 text-light-on-secondary-container"
                    : "bg-light-error-container text-light-on-error-container"
                }`}
              >
                <span>Integrated Activities Total Cap (IA_T)</span>
                <span className="font-mono tabular-nums text-sm">
                  {iaTotalWeight} / 20
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-light-outline-variant/60">
                <div className="space-y-2">
                  <div className="flex justify-between text-xs font-semibold">
                    <span className="text-light-on-surface-variant">
                      At-Risk Alert Threshold
                    </span>
                    <span className="font-mono tabular-nums text-light-error">
                      &lt; {prefs.atRiskThreshold.toFixed(1)}/20
                    </span>
                  </div>
                  <input
                    type="range"
                    min="8"
                    max="12"
                    step="0.5"
                    value={prefs.atRiskThreshold}
                    onChange={(e) =>
                      updatePrefField("atRiskThreshold", Number(e.target.value))
                    }
                    className="w-full accent-light-primary"
                  />
                </div>

                <div className="space-y-2">
                  <div className="flex justify-between text-xs font-semibold">
                    <span className="text-light-on-surface-variant">
                      Distinction / Honor Threshold
                    </span>
                    <span className="font-mono tabular-nums text-light-primary">
                      &ge; {prefs.honorThreshold.toFixed(1)}/20
                    </span>
                  </div>
                  <input
                    type="range"
                    min="12"
                    max="18"
                    step="0.5"
                    value={prefs.honorThreshold}
                    onChange={(e) =>
                      updatePrefField("honorThreshold", Number(e.target.value))
                    }
                    className="w-full accent-light-primary"
                  />
                </div>
              </div>
            </div>

            <div className="rounded-2xl bg-dark-surface-container-lowest p-6 text-dark-on-surface border border-dark-outline-variant/60 space-y-4">
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-dark-primary">
                <Sliders className="h-3.5 w-3.5" />
                Active /20 Formula
              </span>
              <div className="rounded-xl bg-dark-surface-container-low p-3.5 font-mono text-xs space-y-2 text-dark-on-surface">
                <p>E_T = (OE + IE) / 2</p>
                <p>IA_T = P + B + A + N</p>
                <p className="text-dark-primary font-bold">
                  GPA = (IA_T + &Sigma;E_T) / (n + 1)
                </p>
              </div>
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-dark-on-surface-variant">
                  Number of Semester Exams (n)
                </label>
                <select
                  value={prefs.examCount}
                  onChange={(e) =>
                    updatePrefField("examCount", Number(e.target.value))
                  }
                  className="w-full rounded-2xl border border-dark-outline-variant bg-dark-surface-container px-3 py-2 font-mono text-sm text-dark-on-surface outline-none focus:border-dark-primary"
                >
                  {[1, 2, 3, 4].map((n) => (
                    <option key={n} value={n}>
                      n = {n} exam{n > 1 ? "s" : ""} (divisor: {n + 1})
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>
        )}

        {activeTab === "security" && (
          <form
            onSubmit={handlePasswordSubmit}
            className="grid grid-cols-1 lg:grid-cols-3 gap-6"
          >
            <div className="lg:col-span-2 rounded-2xl border border-light-outline-variant/80 bg-light-surface p-6 space-y-4 shadow-xs">
              <div>
                <h3 className="font-headline text-base font-bold text-light-on-surface">
                  Change Teacher Password
                </h3>
                <p className="text-xs text-light-on-surface-variant mt-0.5">
                  Enforces MassarAI CDC Section IV.1 strong password policy.
                </p>
              </div>

              {passwordStatus && (
                <div
                  className={`rounded-2xl px-4 py-3 text-xs font-medium ${
                    passwordStatus.type === "error"
                      ? "bg-light-error-container text-light-on-error-container"
                      : "bg-light-secondary-container text-light-on-secondary-container"
                  }`}
                >
                  {passwordStatus.text}
                </div>
              )}

              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-light-on-surface-variant">
                  Current Password
                </label>
                <div className="relative">
                  <Lock className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-light-on-surface-variant" />
                  <input
                    type={showCurrentPw ? "text" : "password"}
                    value={currentPassword}
                    onChange={(e) => setCurrentPassword(e.target.value)}
                    placeholder="Enter current password"
                    className="w-full rounded-2xl border border-light-outline-variant bg-light-surface-container-low pl-10 pr-10 py-2.5 text-sm text-light-on-surface focus:border-light-primary focus:ring-2 focus:ring-light-primary/20 outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => setShowCurrentPw((v) => !v)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-light-on-surface-variant hover:text-light-on-surface"
                  >
                    {showCurrentPw ? (
                      <EyeOff className="h-4 w-4" />
                    ) : (
                      <Eye className="h-4 w-4" />
                    )}
                  </button>
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-light-on-surface-variant">
                  New Password
                </label>
                <div className="relative">
                  <Lock className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-light-on-surface-variant" />
                  <input
                    type={showNewPw ? "text" : "password"}
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    placeholder="Create a strong password"
                    className="w-full rounded-2xl border border-light-outline-variant bg-light-surface-container-low pl-10 pr-10 py-2.5 text-sm text-light-on-surface focus:border-light-primary focus:ring-2 focus:ring-light-primary/20 outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => setShowNewPw((v) => !v)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-light-on-surface-variant hover:text-light-on-surface"
                  >
                    {showNewPw ? (
                      <EyeOff className="h-4 w-4" />
                    ) : (
                      <Eye className="h-4 w-4" />
                    )}
                  </button>
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-light-on-surface-variant">
                  Confirm New Password
                </label>
                <div className="relative">
                  <Lock className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-light-on-surface-variant" />
                  <input
                    type={showConfirmPw ? "text" : "password"}
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="Repeat new password"
                    className="w-full rounded-2xl border border-light-outline-variant bg-light-surface-container-low pl-10 pr-10 py-2.5 text-sm text-light-on-surface focus:border-light-primary focus:ring-2 focus:ring-light-primary/20 outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => setShowConfirmPw((v) => !v)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-light-on-surface-variant hover:text-light-on-surface"
                  >
                    {showConfirmPw ? (
                      <EyeOff className="h-4 w-4" />
                    ) : (
                      <Eye className="h-4 w-4" />
                    )}
                  </button>
                </div>
                {confirmPassword.length > 0 && (
                  <p
                    className={`text-xs font-medium ${
                      passwordsMatch ? "text-light-primary" : "text-light-error"
                    }`}
                  >
                    {passwordsMatch
                      ? "Passwords match."
                      : "Passwords do not match."}
                  </p>
                )}
              </div>

              <div className="pt-2">
                <button
                  type="submit"
                  className="inline-flex items-center gap-2 rounded-2xl bg-light-primary px-5 py-2.5 text-sm font-semibold text-light-on-primary hover:bg-light-primary-container transition-colors shadow-sm"
                >
                  <ShieldCheck className="h-4 w-4" />
                  Update Password
                </button>
              </div>
            </div>

            <div className="rounded-2xl border border-light-outline-variant/80 bg-light-surface p-6 space-y-3 shadow-xs">
              <h4 className="font-headline text-sm font-bold text-light-on-surface">
                Password Policy Checklist
              </h4>
              <ul className="space-y-2.5">
                {passwordRules.map((rule) => (
                  <li
                    key={rule.id}
                    className={`flex items-center gap-2 text-xs ${
                      rule.pass
                        ? "text-light-primary font-semibold"
                        : "text-light-on-surface-variant"
                    }`}
                  >
                    <span
                      className={`inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full ${
                        rule.pass
                          ? "bg-light-secondary-container text-light-primary"
                          : "bg-light-surface-container-low text-light-on-surface-variant"
                      }`}
                    >
                      {rule.pass ? (
                        <Check className="h-3 w-3" />
                      ) : (
                        <X className="h-3 w-3" />
                      )}
                    </span>
                    {rule.label}
                  </li>
                ))}
              </ul>
            </div>
          </form>
        )}

        {activeTab === "ai" && (
          <div className="rounded-2xl border border-light-outline-variant/80 bg-light-surface p-6 space-y-6 shadow-xs">
            <div>
              <h3 className="font-headline text-base font-bold text-light-on-surface">
                MassarAI Pedagogical Assistant Defaults
              </h3>
              <p className="text-xs text-light-on-surface-variant mt-0.5">
                Configure how AI Chat generates Massar report card remarks and
                remediation plans.
              </p>
            </div>

            <div className="space-y-2">
              <label className="text-xs font-semibold text-light-on-surface-variant">
                Default Response Language
              </label>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                {AI_LANGUAGES.map((lang) => (
                  <button
                    key={lang.code}
                    type="button"
                    onClick={() => updatePrefField("aiLanguage", lang.code)}
                    className={`rounded-2xl border px-4 py-2.5 text-sm font-semibold transition-all ${
                      prefs.aiLanguage === lang.code
                        ? "border-light-primary bg-light-secondary-container/70 text-light-on-secondary-container"
                        : "border-light-outline-variant bg-light-surface-container-low text-light-on-surface-variant hover:text-light-on-surface"
                    }`}
                  >
                    {lang.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-2">
              <label className="text-xs font-semibold text-light-on-surface-variant">
                Remark Style &amp; Tone
              </label>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                {AI_TONES.map((tone) => (
                  <button
                    key={tone.id}
                    type="button"
                    onClick={() => updatePrefField("aiTone", tone.id)}
                    className={`text-left rounded-2xl border p-4 transition-all ${
                      prefs.aiTone === tone.id
                        ? "border-light-primary bg-light-secondary-container/50"
                        : "border-light-outline-variant bg-light-surface-container-low hover:border-light-primary/50"
                    }`}
                  >
                    <div className="font-headline text-sm font-bold text-light-on-surface">
                      {tone.id}
                    </div>
                    <p className="mt-1 text-xs text-light-on-surface-variant">
                      {tone.desc}
                    </p>
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-3 pt-2 border-t border-light-outline-variant/60">
              {[
                {
                  key: "autoGroundClassStats",
                  title: "Auto-ground AI prompts in active class averages",
                  desc: "Automatically share class GPA, pass rate, and at-risk count when chatting.",
                },
                {
                  key: "includeAttendanceInRemarks",
                  title: "Mention attendance in report card remarks",
                  desc: "Include gentle attendance feedback for students with 3+ absences.",
                },
              ].map((toggle) => (
                <label
                  key={toggle.key}
                  className="flex items-center justify-between gap-4 rounded-2xl border border-light-outline-variant/70 bg-light-surface-container-low px-4 py-3 cursor-pointer"
                >
                  <div>
                    <div className="text-sm font-semibold text-light-on-surface">
                      {toggle.title}
                    </div>
                    <div className="text-xs text-light-on-surface-variant">
                      {toggle.desc}
                    </div>
                  </div>
                  <input
                    type="checkbox"
                    checked={Boolean(prefs[toggle.key])}
                    onChange={(e) =>
                      updatePrefField(toggle.key, e.target.checked)
                    }
                    className="h-5 w-5 rounded-lg border-light-outline-variant text-light-primary focus:ring-light-primary"
                  />
                </label>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
