import { useState, useEffect, useMemo, useCallback } from "react";
import { useOutletContext, useNavigate, Link } from "react-router-dom";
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
  LogOut,
  CheckCircle2,
  GraduationCap,
  AlertTriangle,
  Plus,
  Pencil,
  Trash2,
  SlidersHorizontal,
} from "lucide-react";
import { api } from "../../services/api";
import { useAuth } from "../../context/AuthContext";
import { useClassData } from "../../context/ClassDataContext";

const PREFS_STORAGE_KEY = "massarai_teacher_prefs";

const DEFAULT_AI_PREFS = {
  aiLanguage: "FR",
  aiTone: "Formal Massar",
  autoGroundClassStats: true,
  includeAttendanceInRemarks: true,
};

const TABS = [
  { id: "profile", label: "Profile & School", Icon: User },
  { id: "grading", label: "Grading Defaults", Icon: Sliders },
  { id: "security", label: "Security", Icon: ShieldCheck },
  { id: "ai", label: "AI Preferences", Icon: Sparkles },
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
  const { user, professorProfile, refreshProfile, logout } = useAuth() || {};
  const {
    selectedYearId,
    selectedYearLabel,
    classes,
    gradingConfig,
    refreshAcademic,
    refreshClasses,
  } = useClassData();
  const navigate = useNavigate();

  const [activeTab, setActiveTab] = useState("profile");
  const [toast, setToast] = useState(null);
  const [saving, setSaving] = useState(false);

  // Profile & school form
  const [form, setForm] = useState({
    name: "",
    familyName: "",
    subjectName: "",
    gender: "MALE",
    schoolName: "",
    academy: "",
    province: "",
    municipality: "",
    city: "",
  });
  const [dirty, setDirty] = useState(false);

  // Grading defaults
  const [passingGrade, setPassingGrade] = useState(10);
  const [activityWeight, setActivityWeight] = useState(50);
  const [examWeightPercent, setExamWeightPercent] = useState(50);

  // Class CRUD
  const [newClassName, setNewClassName] = useState("");
  const [newClassLevel, setNewClassLevel] = useState("");
  const [editingClassId, setEditingClassId] = useState(null);
  const [editClassName, setEditClassName] = useState("");
  const [editClassLevel, setEditClassLevel] = useState("");
  const [classError, setClassError] = useState(null);

  // AI prefs (local)
  const [aiPrefs, setAiPrefs] = useState(() => {
    try {
      const saved = localStorage.getItem(PREFS_STORAGE_KEY);
      if (saved) return { ...DEFAULT_AI_PREFS, ...JSON.parse(saved) };
    } catch {
      // ignore
    }
    return DEFAULT_AI_PREFS;
  });

  // Password state
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showCurrentPw, setShowCurrentPw] = useState(false);
  const [showNewPw, setShowNewPw] = useState(false);
  const [showConfirmPw, setShowConfirmPw] = useState(false);
  const [passwordStatus, setPasswordStatus] = useState(null);

  const showToast = useCallback((message, tone = "success") => {
    setToast({ message, tone });
    setTimeout(() => setToast(null), 2800);
  }, []);

  useEffect(() => {
    if (user?.id && selectedYearId) {
      refreshProfile(user.id, selectedYearId).catch(() => {});
    }
  }, [user?.id, selectedYearId, refreshProfile]);

  useEffect(() => {
    const prof = professorProfile?.professor || user;
    const school = professorProfile?.school || {};
    if (prof) {
      setForm({
        name: prof.name || "",
        familyName: prof.familyName || "",
        subjectName: prof.subjectName || "",
        gender: prof.gender || "MALE",
        schoolName: school.name || "",
        academy: school.academy || "",
        province: school.province || "",
        municipality: school.municipality || "",
        city: school.city || "",
      });
    }
  }, [professorProfile, user]);

  useEffect(() => {
    if (gradingConfig) {
      setPassingGrade(Number(gradingConfig.passingGrade ?? 10));
      setActivityWeight(Number(gradingConfig.activityWeight ?? 50));
      setExamWeightPercent(Number(gradingConfig.examWeightPercent ?? 50));
    }
  }, [gradingConfig]);

  const passwordRules = useMemo(
    () => evaluatePassword(newPassword),
    [newPassword],
  );
  const allPasswordRulesMet = passwordRules.every((r) => r.pass);
  const passwordsMatch =
    newPassword.length > 0 && newPassword === confirmPassword;

  const fullName = [form.name, form.familyName].filter(Boolean).join(" ").trim() || user?.username || "Teacher";
  const initials =
    fullName
      .split(/\s+/)
      .slice(0, 2)
      .map((p) => p[0])
      .join("")
      .toUpperCase() || "TR";

  const handleSaveAll = useCallback(async () => {
    setSaving(true);
    try {
      if (user?.id) {
        await api.updateProfile(user.id, {
          name: form.name.trim(),
          familyName: form.familyName.trim(),
          gender: form.gender || null,
          subjectName: form.subjectName.trim(),
          schoolName: form.schoolName.trim(),
          academy: form.academy.trim() || null,
          province: form.province.trim() || null,
          municipality: form.municipality.trim() || null,
          city: form.city.trim() || null,
        });
        await refreshProfile(user.id, selectedYearId);
      }
      if (gradingConfig) {
        const aw = Math.max(0, Math.min(100, Number(activityWeight) || 0));
        const ew = Math.max(0, Math.min(100 - aw, Number(examWeightPercent) || 0));
        await api.updateGradingConfig({
          ...gradingConfig,
          passingGrade: Math.max(0, Math.min(20, Number(passingGrade) || 10)),
          activityWeight: aw,
          examWeightPercent: ew,
        });
        await refreshAcademic();
      }
      try {
        localStorage.setItem(PREFS_STORAGE_KEY, JSON.stringify(aiPrefs));
      } catch {
        // ignore
      }
      setDirty(false);
      showToast("Profile, school, and grading defaults saved to PostgreSQL.");
    } catch (err) {
      showToast(err.message, "error");
    } finally {
      setSaving(false);
    }
  }, [
    user?.id,
    selectedYearId,
    form,
    gradingConfig,
    passingGrade,
    activityWeight,
    examWeightPercent,
    aiPrefs,
    refreshProfile,
    refreshAcademic,
    showToast,
  ]);

  useEffect(() => {
    if (!setHeaderActions) return;
    setHeaderActions(
      <button
        type="button"
        onClick={handleSaveAll}
        disabled={saving}
        className="inline-flex items-center gap-1.5 border border-[var(--btn-primary-bg)] bg-[var(--btn-primary-bg)] px-4 py-2 text-xs font-semibold text-[var(--btn-primary-ink)] hover:bg-[var(--btn-primary-hover)] transition-colors disabled:opacity-40"
      >
        <Save className="h-4 w-4" strokeWidth={1.7} />
        <span>{saving ? "Saving..." : dirty ? "Save Changes" : "Saved"}</span>
      </button>,
    );
    return () => setHeaderActions(null);
  }, [setHeaderActions, handleSaveAll, saving, dirty]);

  const handleCreateClass = async (e) => {
    e.preventDefault();
    if (!newClassName.trim()) return;
    setClassError(null);
    try {
      await api.createClass({
        name: newClassName.trim(),
        level: newClassLevel.trim() || null,
        schoolId: professorProfile?.school?.id || null,
        schoolYearId: selectedYearId,
      });
      setNewClassName("");
      setNewClassLevel("");
      await refreshClasses(selectedYearId);
      if (user?.id) await refreshProfile(user.id, selectedYearId);
      showToast("Class created.");
    } catch (err) {
      setClassError(err.message);
    }
  };

  const handleSaveClassEdit = async (clsId) => {
    setClassError(null);
    try {
      await api.updateClass(clsId, {
        name: editClassName.trim(),
        level: editClassLevel.trim() || null,
        schoolYearId: selectedYearId,
      });
      setEditingClassId(null);
      await refreshClasses(selectedYearId);
      showToast("Class updated.");
    } catch (err) {
      setClassError(err.message);
    }
  };

  const handleDeleteClass = async (cls) => {
    setClassError(null);
    try {
      await api.deleteClass(cls.id, selectedYearId);
      await refreshClasses(selectedYearId);
      if (user?.id) await refreshProfile(user.id, selectedYearId);
      showToast(`Deleted class "${cls.name}".`);
    } catch (err) {
      setClassError(err.message);
    }
  };

  const handlePasswordSubmit = async (e) => {
    e.preventDefault();
    setPasswordStatus(null);
    if (!currentPassword.trim()) {
      setPasswordStatus({ type: "error", text: "Enter your current password." });
      return;
    }
    if (!allPasswordRulesMet) {
      setPasswordStatus({
        type: "error",
        text: "New password does not meet all 5 security rules.",
      });
      return;
    }
    if (!passwordsMatch) {
      setPasswordStatus({ type: "error", text: "Passwords do not match." });
      return;
    }
    try {
      await api.changePassword(user.id, {
        currentPassword,
        newPassword,
      });
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
      setPasswordStatus({
        type: "success",
        text: "Password updated securely with PBKDF2-HMAC-SHA256 in PostgreSQL.",
      });
    } catch (err) {
      setPasswordStatus({ type: "error", text: err.message });
    }
  };

  const handleSignOut = () => {
    logout?.();
    navigate("/login", { replace: true });
  };

  const totalStudents = classes.reduce((sum, c) => sum + (c.studentCount || 0), 0);

  return (
    <div className="min-h-[calc(100vh-4rem)] bg-canvas px-4 sm:px-6 lg:px-8 py-6">
      <div className="mx-auto max-w-5xl space-y-6">
        {toast && (
          <div
            className={`fixed bottom-5 right-5 z-50 flex items-center gap-2 px-4 py-3 text-xs font-semibold border border-border-strong ${
              toast.tone === "error"
                ? "border-l-[3px] border-l-ink bg-surface text-ink"
                : "bg-[var(--btn-primary-bg)] text-[var(--btn-primary-ink)] border-[var(--btn-primary-bg)]"
            }`}
          >
            {toast.tone === "error" ? (
              <AlertTriangle className="h-4 w-4 shrink-0" />
            ) : (
              <CheckCircle2 className="h-4 w-4 shrink-0" />
            )}
            <span>{toast.message}</span>
          </div>
        )}

        {/* Monochrome Header Hero */}
        <section className="border border-border-strong bg-surface p-6 text-ink">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-5">
            <div className="flex items-center gap-4">
              <div className="flex h-16 w-16 shrink-0 items-center justify-center border border-[var(--btn-primary-bg)] bg-[var(--btn-primary-bg)] text-[var(--btn-primary-ink)] font-headline text-xl font-bold">
                {initials}
              </div>
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="font-headline text-xl font-bold text-ink">
                    {fullName}
                  </h2>
                  <span className="border border-border-strong bg-rail px-2.5 py-0.5 font-mono text-[11px] font-semibold text-ink">
                    @{user?.username}
                  </span>
                </div>
                <p className="text-sm text-muted">
                  {form.subjectName || "Subject not set"} •{" "}
                  {form.schoolName || "School not set"}
                  {form.city ? `, ${form.city}` : ""}
                </p>
                <div className="flex flex-wrap items-center gap-2 pt-1 text-[11px] font-mono text-ink">
                  <span className="inline-flex items-center gap-1 border border-hairline bg-rail px-2.5 py-1">
                    <GraduationCap className="h-3 w-3" />
                    {classes.length} class(es)
                  </span>
                  <span className="inline-flex items-center gap-1 border border-hairline bg-rail px-2.5 py-1">
                    {totalStudents} active student(s)
                  </span>
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={handleSignOut}
              className="inline-flex items-center gap-1.5 self-start border border-border-strong bg-surface px-3.5 py-2 text-xs font-semibold text-ink hover:bg-subtle transition-colors"
            >
              <LogOut className="h-3.5 w-3.5" strokeWidth={1.7} />
              Sign Out
            </button>
          </div>
        </section>

        {/* Tabs */}
        <div className="flex flex-wrap gap-2 border-b border-hairline pb-3">
          {TABS.map(({ id, label, Icon }) => {
            const active = activeTab === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => setActiveTab(id)}
                className={`inline-flex items-center gap-2 border px-4 py-2.5 text-xs sm:text-sm font-semibold transition-colors ${
                  active
                    ? "border-[var(--btn-primary-bg)] bg-[var(--btn-primary-bg)] text-[var(--btn-primary-ink)]"
                    : "border-border-strong bg-surface text-ink hover:bg-subtle"
                }`}
              >
                <Icon className="h-4 w-4" strokeWidth={1.7} />
                {label}
              </button>
            );
          })}
        </div>

        {/* Tab 1: Profile, School & Class CRUD */}
        {activeTab === "profile" && (
          <div className="space-y-6">
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              <div className="lg:col-span-2 border border-border-strong bg-surface p-6 space-y-4">
                <h3 className="font-headline text-base font-bold text-ink">
                  Teacher Information
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <label className="text-xs font-semibold text-muted">
                      First Name
                    </label>
                    <input
                      type="text"
                      value={form.name}
                      onChange={(e) => {
                        setForm({ ...form, name: e.target.value });
                        setDirty(true);
                      }}
                      className="w-full border border-border-strong bg-surface px-3.5 py-2.5 text-sm text-ink outline-none focus:border-ink"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-xs font-semibold text-muted">
                      Family Name
                    </label>
                    <input
                      type="text"
                      value={form.familyName}
                      onChange={(e) => {
                        setForm({ ...form, familyName: e.target.value });
                        setDirty(true);
                      }}
                      className="w-full border border-border-strong bg-surface px-3.5 py-2.5 text-sm text-ink outline-none focus:border-ink"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-xs font-semibold text-muted">
                      Subject Taught
                    </label>
                    <input
                      type="text"
                      value={form.subjectName}
                      onChange={(e) => {
                        setForm({ ...form, subjectName: e.target.value });
                        setDirty(true);
                      }}
                      className="w-full border border-border-strong bg-surface px-3.5 py-2.5 text-sm text-ink outline-none focus:border-ink"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-xs font-semibold text-muted">
                      Gender
                    </label>
                    <select
                      value={form.gender}
                      onChange={(e) => {
                        setForm({ ...form, gender: e.target.value });
                        setDirty(true);
                      }}
                      className="w-full border border-border-strong bg-surface px-3.5 py-2.5 text-sm text-ink outline-none focus:border-ink"
                    >
                      <option value="MALE">Male</option>
                      <option value="FEMALE">Female</option>
                    </select>
                  </div>
                </div>
              </div>

              <div className="border border-border-strong bg-surface p-6 space-y-3.5">
                <div className="flex items-center gap-2">
                  <Building2 className="h-4 w-4 text-ink" strokeWidth={1.7} />
                  <h3 className="font-headline text-base font-bold text-ink">
                    School / Establishment
                  </h3>
                </div>
                {[
                  { key: "schoolName", label: "School Name" },
                  { key: "academy", label: "Academy (AREF)" },
                  { key: "province", label: "Province" },
                  { key: "city", label: "City" },
                ].map((f) => (
                  <div key={f.key} className="space-y-1">
                    <label className="text-xs font-semibold text-muted">
                      {f.label}
                    </label>
                    <input
                      type="text"
                      value={form[f.key]}
                      onChange={(e) => {
                        setForm({ ...form, [f.key]: e.target.value });
                        setDirty(true);
                      }}
                      className="w-full border border-border-strong bg-surface px-3.5 py-2 text-sm text-ink outline-none focus:border-ink"
                    />
                  </div>
                ))}
              </div>
            </div>

            {/* Classes Management CRUD */}
            <div className="border border-border-strong bg-surface p-6 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="font-headline text-base font-bold text-ink">
                    Classes Taught{selectedYearLabel ? ` — ${selectedYearLabel}` : ""} ({classes.length})
                  </h3>
                  <p className="text-xs text-muted">
                    Create, rename, or remove empty classes. Classes containing students are protected (HTTP 409).
                  </p>
                </div>
              </div>

              {classError && (
                <div className="border border-border-strong border-l-[3px] border-l-ink bg-rail px-3 py-2 text-xs font-semibold text-ink">
                  {classError}
                </div>
              )}

              <form onSubmit={handleCreateClass} className="flex flex-wrap items-center gap-2">
                <input
                  type="text"
                  value={newClassName}
                  onChange={(e) => setNewClassName(e.target.value)}
                  placeholder="Class name (e.g. 3APIC-1)"
                  className="flex-1 min-w-44 border border-border-strong bg-surface px-3.5 py-2 text-xs text-ink outline-none focus:border-ink"
                />
                <input
                  type="text"
                  value={newClassLevel}
                  onChange={(e) => setNewClassLevel(e.target.value)}
                  placeholder="Level (optional)"
                  className="w-44 border border-border-strong bg-surface px-3.5 py-2 text-xs text-ink outline-none focus:border-ink"
                />
                <button
                  type="submit"
                  className="inline-flex items-center gap-1 border border-[var(--btn-primary-bg)] bg-[var(--btn-primary-bg)] px-4 py-2 text-xs font-semibold text-[var(--btn-primary-ink)] hover:bg-[var(--btn-primary-hover)] transition-colors"
                >
                  <Plus className="h-3.5 w-3.5" />
                  Add Class
                </button>
              </form>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                {classes.map((cls) => {
                  const isEditing = editingClassId === cls.id;
                  return (
                    <div
                      key={cls.id}
                      className="border border-hairline bg-rail p-3 space-y-2"
                    >
                      {isEditing ? (
                        <div className="space-y-2">
                          <input
                            type="text"
                            value={editClassName}
                            onChange={(e) => setEditClassName(e.target.value)}
                            className="w-full border border-border-strong bg-surface px-2.5 py-1 text-xs text-ink outline-none"
                          />
                          <input
                            type="text"
                            value={editClassLevel}
                            onChange={(e) => setEditClassLevel(e.target.value)}
                            placeholder="Level"
                            className="w-full border border-hairline bg-surface px-2.5 py-1 text-xs text-ink outline-none"
                          />
                          <div className="flex justify-end gap-1">
                            <button
                              type="button"
                              onClick={() => handleSaveClassEdit(cls.id)}
                              className="border border-[var(--btn-primary-bg)] bg-[var(--btn-primary-bg)] p-1 text-[var(--btn-primary-ink)]"
                            >
                              <Check className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => setEditingClassId(null)}
                              className="border border-border-strong bg-surface p-1 text-ink hover:bg-subtle"
                            >
                              <X className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </div>
                      ) : (
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <div className="font-mono text-xs font-bold text-ink truncate">
                              {cls.name}
                            </div>
                            <div className="text-[11px] text-muted">
                              {cls.studentCount} active student(s)
                              {cls.level ? ` • ${cls.level}` : ""}
                            </div>
                          </div>
                          <div className="flex items-center gap-0.5 shrink-0">
                            <button
                              type="button"
                              onClick={() => {
                                setEditingClassId(cls.id);
                                setEditClassName(cls.name);
                                setEditClassLevel(cls.level || "");
                              }}
                              className="p-1 text-muted hover:text-ink"
                            >
                              <Pencil className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDeleteClass(cls)}
                              className="p-1 text-muted hover:text-ink"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {/* Tab 2: Grading Defaults */}
        {activeTab === "grading" && (
          <div className="border border-border-strong bg-surface p-6 space-y-5">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div>
                <h3 className="font-headline text-base font-bold text-ink">
                  Global Grading Defaults
                </h3>
                <p className="text-xs text-muted mt-0.5">
                  Configure default passing grade and split. For per-semester exams, sub-exams, and activity sliders, open Semesters Settings.
                </p>
              </div>
              <Link
                to="/semesters"
                className="inline-flex items-center gap-1.5 border border-[var(--btn-primary-bg)] bg-[var(--btn-primary-bg)] px-4 py-2 text-xs font-semibold text-[var(--btn-primary-ink)] hover:bg-[var(--btn-primary-hover)] transition-colors"
              >
                <SlidersHorizontal className="h-4 w-4" strokeWidth={1.7} />
                Open Semesters Settings
              </Link>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-muted">
                  Passing Grade (/20)
                </label>
                <input
                  type="number"
                  min="0"
                  max="20"
                  step="0.25"
                  value={passingGrade}
                  onChange={(e) => {
                    setPassingGrade(e.target.value);
                    setDirty(true);
                  }}
                  className="w-full border border-border-strong bg-surface px-3.5 py-2.5 font-mono text-sm font-bold text-ink outline-none focus:border-ink"
                />
              </div>
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-muted">
                  Default Exams Weight (%)
                </label>
                <input
                  type="number"
                  min="0"
                  max="100"
                  value={examWeightPercent}
                  onChange={(e) => {
                    const ew = Math.max(0, Math.min(100, Number(e.target.value) || 0));
                    setExamWeightPercent(ew);
                    setActivityWeight(100 - ew);
                    setDirty(true);
                  }}
                  className="w-full border border-border-strong bg-surface px-3.5 py-2.5 font-mono text-sm font-bold text-ink outline-none focus:border-ink"
                />
              </div>
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-muted">
                  Default Activities Weight (%)
                </label>
                <input
                  type="number"
                  min="0"
                  max="100"
                  value={activityWeight}
                  onChange={(e) => {
                    const aw = Math.max(0, Math.min(100, Number(e.target.value) || 0));
                    setActivityWeight(aw);
                    setExamWeightPercent(100 - aw);
                    setDirty(true);
                  }}
                  className="w-full border border-border-strong bg-surface px-3.5 py-2.5 font-mono text-sm font-bold text-ink outline-none focus:border-ink"
                />
              </div>
            </div>
          </div>
        )}

        {/* Tab 3: Security */}
        {activeTab === "security" && (
          <form
            onSubmit={handlePasswordSubmit}
            className="grid grid-cols-1 lg:grid-cols-3 gap-6"
          >
            <div className="lg:col-span-2 border border-border-strong bg-surface p-6 space-y-4">
              <div>
                <h3 className="font-headline text-base font-bold text-ink">
                  Change Teacher Password
                </h3>
                <p className="text-xs text-muted mt-0.5">
                  Persisted with salted PBKDF2-HMAC-SHA256 hashing in PostgreSQL (SRS IV.1).
                </p>
              </div>

              {passwordStatus && (
                <div
                  className={`border border-border-strong px-4 py-3 text-xs font-medium ${
                    passwordStatus.type === "error"
                      ? "border-l-[3px] border-l-ink bg-rail text-ink"
                      : "bg-[var(--btn-primary-bg)] text-[var(--btn-primary-ink)] border-[var(--btn-primary-bg)]"
                  }`}
                >
                  {passwordStatus.text}
                </div>
              )}

              {[
                {
                  label: "Current Password",
                  value: currentPassword,
                  set: setCurrentPassword,
                  show: showCurrentPw,
                  toggle: () => setShowCurrentPw((v) => !v),
                  placeholder: "Enter current password",
                },
                {
                  label: "New Password",
                  value: newPassword,
                  set: setNewPassword,
                  show: showNewPw,
                  toggle: () => setShowNewPw((v) => !v),
                  placeholder: "Create a strong password",
                },
                {
                  label: "Confirm New Password",
                  value: confirmPassword,
                  set: setConfirmPassword,
                  show: showConfirmPw,
                  toggle: () => setShowConfirmPw((v) => !v),
                  placeholder: "Repeat new password",
                },
              ].map((field) => (
                <div key={field.label} className="space-y-1.5">
                  <label className="text-xs font-semibold text-muted">
                    {field.label}
                  </label>
                  <div className="relative">
                    <Lock className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-muted" />
                    <input
                      type={field.show ? "text" : "password"}
                      value={field.value}
                      onChange={(e) => field.set(e.target.value)}
                      placeholder={field.placeholder}
                      className="w-full border border-border-strong bg-surface pl-10 pr-10 py-2.5 text-sm text-ink outline-none focus:border-ink"
                    />
                    <button
                      type="button"
                      onClick={field.toggle}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-muted hover:text-ink"
                    >
                      {field.show ? (
                        <EyeOff className="h-4 w-4" />
                      ) : (
                        <Eye className="h-4 w-4" />
                      )}
                    </button>
                  </div>
                </div>
              ))}

              <button
                type="submit"
                className="inline-flex items-center gap-2 border border-[var(--btn-primary-bg)] bg-[var(--btn-primary-bg)] px-5 py-2.5 text-sm font-semibold text-[var(--btn-primary-ink)] hover:bg-[var(--btn-primary-hover)] transition-colors"
              >
                <ShieldCheck className="h-4 w-4" strokeWidth={1.7} />
                Update Password
              </button>
            </div>

            <div className="border border-border-strong bg-surface p-6 space-y-3">
              <h4 className="font-headline text-sm font-bold text-ink">
                Password Policy Checklist
              </h4>
              <ul className="space-y-2.5">
                {passwordRules.map((rule) => (
                  <li
                    key={rule.id}
                    className={`flex items-center gap-2 text-xs ${
                      rule.pass
                        ? "text-ink font-semibold"
                        : "text-muted"
                    }`}
                  >
                    <span
                      className={`inline-flex h-5 w-5 shrink-0 items-center justify-center border ${
                        rule.pass
                          ? "border-[var(--btn-primary-bg)] bg-[var(--btn-primary-bg)] text-[var(--btn-primary-ink)]"
                          : "border-hairline bg-rail text-muted"
                      }`}
                    >
                      {rule.pass ? <Check className="h-3 w-3" /> : <X className="h-3 w-3" />}
                    </span>
                    {rule.label}
                  </li>
                ))}
              </ul>
            </div>
          </form>
        )}

        {/* Tab 4: AI Preferences */}
        {activeTab === "ai" && (
          <div className="border border-border-strong bg-surface p-6 space-y-6">
            <div>
              <h3 className="font-headline text-base font-bold text-ink">
                Noqta Pedagogical Assistant Defaults
              </h3>
              <p className="text-xs text-muted mt-0.5">
                Configure how AI Chat generates Massar report card remarks and remediation plans.
              </p>
            </div>

            <div className="space-y-2">
              <label className="text-xs font-semibold text-muted">
                Default Response Language
              </label>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                {AI_LANGUAGES.map((lang) => (
                  <button
                    key={lang.code}
                    type="button"
                    onClick={() => {
                      setAiPrefs((prev) => ({ ...prev, aiLanguage: lang.code }));
                      setDirty(true);
                    }}
                    className={`border px-4 py-2.5 text-sm font-semibold transition-colors ${
                      aiPrefs.aiLanguage === lang.code
                        ? "border-[var(--btn-primary-bg)] bg-[var(--btn-primary-bg)] text-[var(--btn-primary-ink)]"
                        : "border-border-strong bg-surface text-ink hover:bg-subtle"
                    }`}
                  >
                    {lang.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-2">
              <label className="text-xs font-semibold text-muted">
                Remark Style &amp; Tone
              </label>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                {AI_TONES.map((tone) => (
                  <button
                    key={tone.id}
                    type="button"
                    onClick={() => {
                      setAiPrefs((prev) => ({ ...prev, aiTone: tone.id }));
                      setDirty(true);
                    }}
                    className={`text-left border p-4 transition-colors ${
                      aiPrefs.aiTone === tone.id
                        ? "border-[var(--btn-primary-bg)] bg-[var(--btn-primary-bg)] text-[var(--btn-primary-ink)]"
                        : "border-border-strong bg-surface text-ink hover:bg-rail"
                    }`}
                  >
                    <div className="font-headline text-sm font-bold">
                      {tone.id}
                    </div>
                    <p
                      className={`mt-1 text-xs ${
                        aiPrefs.aiTone === tone.id ? "opacity-80" : "text-muted"
                      }`}
                    >
                      {tone.desc}
                    </p>
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
