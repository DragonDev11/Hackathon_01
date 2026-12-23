import { useState, useEffect, useCallback, useMemo } from "react";
import { useOutletContext, Link } from "react-router-dom";
import {
  Plus,
  Trash2,
  Save,
  Scale,
  Calendar,
  BookOpen,
  Layers,
  Activity,
  ChevronDown,
  ChevronUp,
  AlertTriangle,
  CheckCircle2,
  Table2,
  X,
  Info,
} from "lucide-react";
import { api } from "../../services/api";
import { useClassData } from "../../context/ClassDataContext";
import {
  sumWeights,
  clampSyncedWeights,
  balanceWeightsEvenly,
  round2,
} from "../../utils/weightUtils";

function WeightSliderRow({
  label,
  sublabel,
  value,
  maxAllowed,
  onChange,
  children,
}) {
  const numVal = Number(value) || 0;
  const remaining = round2(Math.max(0, maxAllowed - numVal));

  return (
    <div className="rounded-2xl border border-light-outline-variant/70 bg-light-surface-container-low p-3.5 space-y-2.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="min-w-0 flex-1">
          <div className="text-xs font-bold text-light-on-surface truncate">
            {label}
          </div>
          {sublabel && (
            <div className="text-[11px] text-light-on-surface-variant">
              {sublabel}
            </div>
          )}
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {children}
          <div className="flex items-center gap-1 rounded-xl border border-light-outline-variant bg-light-surface px-2 py-1">
            <input
              type="number"
              min="0"
              max="100"
              step="0.5"
              value={numVal}
              onChange={(e) => onChange(e.target.value)}
              className="w-14 bg-transparent text-right font-mono tabular-nums text-xs font-bold text-light-on-surface outline-none"
            />
            <span className="text-[11px] font-mono text-light-on-surface-variant">
              %
            </span>
          </div>
        </div>
      </div>

      <div className="flex items-center gap-3">
        <input
          type="range"
          min="0"
          max="100"
          step="0.5"
          value={numVal}
          onChange={(e) => onChange(e.target.value)}
          className="flex-1 h-2 cursor-pointer"
        />
        <span className="text-[10px] font-mono tabular-nums text-light-on-surface-variant w-24 text-right">
          {remaining > 0 ? `+${remaining}% free` : "capped 100%"}
        </span>
      </div>
    </div>
  );
}

function SumBadge({ sum }) {
  const rounded = round2(sum);
  const ok = Math.abs(rounded - 100) <= 0.05;
  const under = rounded < 99.95;
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-xl px-2.5 py-1 font-mono tabular-nums text-[11px] font-bold ${
        ok
          ? "bg-light-secondary-container text-light-on-secondary-container"
          : under
            ? "border border-border-strong bg-rail text-ink"
            : "bg-light-error-container text-light-on-error-container"
      }`}
    >
      Total: {rounded.toFixed(1)}%
      {!ok && under && " (< 100%)"}
    </span>
  );
}

export default function SemestersSettingsPage() {
  const outlet = useOutletContext() || {};
  const setHeaderActions = outlet.setHeaderActions;

  const {
    years,
    selectedYear,
    selectedYearId,
    setSelectedYearId,
    selectedSemester,
    selectedSemesterId,
    setSelectedSemesterId,
    activityTypes,
    gradingConfig,
    refreshAcademic,
    refreshClassDetails,
    selectedClassId,
  } = useClassData();

  // Local editable drafts
  const [semDrafts, setSemDrafts] = useState([]);
  const [examsWeight, setExamsWeight] = useState(50);
  const [activitiesWeight, setActivitiesWeight] = useState(50);
  const [passingGrade, setPassingGrade] = useState(10);
  const [examDrafts, setExamDrafts] = useState([]);
  const [activityDrafts, setActivityDrafts] = useState([]);
  const [expandedExams, setExpandedExams] = useState({});

  // UI state
  const [saving, setSaving] = useState(false);
  const [dirtyYear, setDirtyYear] = useState(false);
  const [dirtySem, setDirtySem] = useState(false);
  const [toast, setToast] = useState(null);
  const [errorBanner, setErrorBanner] = useState(null);

  // Add controls
  const [newYearStart, setNewYearStart] = useState(new Date().getFullYear());
  const [showNewYearForm, setShowNewYearForm] = useState(false);
  const [newExamTitle, setNewExamTitle] = useState("");
  const [newSubTitles, setNewSubTitles] = useState({});
  const [selectedActivityTypeId, setSelectedActivityTypeId] = useState("");
  const [newActivityTypeName, setNewActivityTypeName] = useState("");
  const [newActivityTypeInverse, setNewActivityTypeInverse] = useState(false);
  const [conflictModal, setConflictModal] = useState(null);

  const notify = useCallback((message, tone = "success") => {
    setToast({ message, tone });
    setTimeout(() => setToast(null), 3000);
  }, []);

  // Hydrate year semesters draft
  useEffect(() => {
    if (!selectedYear) {
      setSemDrafts([]);
      return;
    }
    setSemDrafts(
      (selectedYear.semesters || []).map((s) => ({
        id: s.id,
        number: s.number,
        weight: Number(s.weight ?? 0),
        gradeCount: s.gradeCount ?? 0,
      })),
    );
    setDirtyYear(false);
  }, [selectedYear]);

  // Hydrate active semester draft
  useEffect(() => {
    if (!selectedSemester) {
      setExamDrafts([]);
      setActivityDrafts([]);
      return;
    }
    setExamsWeight(Number(selectedSemester.examsWeight ?? 50));
    setActivitiesWeight(Number(selectedSemester.activitiesWeight ?? 50));
    setExamDrafts(
      (selectedSemester.exams || []).map((ex) => ({
        id: ex.id,
        number: ex.number,
        title: ex.title || `Exam ${ex.number}`,
        weight: Number(ex.weight ?? 0),
        gradeCount: ex.gradeCount ?? 0,
        subExams: (ex.subExams || []).map((sub) => ({
          id: sub.id,
          number: sub.number,
          title: sub.title,
          weight: Number(sub.weight ?? 0),
          maxScore: Number(sub.maxScore ?? 20),
          gradeCount: sub.gradeCount ?? 0,
        })),
      })),
    );
    setActivityDrafts(
      (selectedSemester.activities || []).map((act) => ({
        id: act.id,
        number: act.number,
        activityTypeId: act.activityTypeId,
        activityTypeName: act.activityTypeName,
        inverseScoring: Boolean(act.inverseScoring),
        weight: Number(act.weight ?? 0),
        maxScore: Number(act.maxScore ?? 5),
        gradeCount: act.gradeCount ?? 0,
      })),
    );
    // Auto-expand first exam
    if (selectedSemester.exams?.length > 0) {
      setExpandedExams((prev) =>
        Object.keys(prev).length === 0
          ? { [selectedSemester.exams[0].id]: true }
          : prev,
      );
    }
    setDirtySem(false);
  }, [selectedSemester]);

  useEffect(() => {
    if (gradingConfig?.passingGrade != null) {
      setPassingGrade(Number(gradingConfig.passingGrade));
    }
  }, [gradingConfig]);

  useEffect(() => {
    if (!selectedActivityTypeId && activityTypes.length > 0) {
      setSelectedActivityTypeId(String(activityTypes[0].id));
    }
  }, [activityTypes, selectedActivityTypeId]);

  const semWeightSum = useMemo(() => sumWeights(semDrafts), [semDrafts]);
  const examWeightSum = useMemo(() => sumWeights(examDrafts), [examDrafts]);
  const activityWeightSum = useMemo(
    () => sumWeights(activityDrafts),
    [activityDrafts],
  );
  const splitSum = useMemo(
    () => round2(Number(examsWeight) + Number(activitiesWeight)),
    [examsWeight, activitiesWeight],
  );

  // Synced Save All handler
  const handleSaveYearWeights = useCallback(async () => {
    if (!selectedYear) return;
    if (semWeightSum > 100.01) {
      setErrorBanner("Semester weights cannot exceed 100%.");
      return;
    }
    setSaving(true);
    setErrorBanner(null);
    try {
      await api.updateSemesterWeights(selectedYear.id, {
        semesters: semDrafts.map((s) => ({ id: s.id, weight: s.weight })),
      });
      await refreshAcademic();
      if (selectedClassId && selectedSemesterId) {
        await refreshClassDetails(selectedClassId, selectedSemesterId);
      }
      setDirtyYear(false);
      notify("Semester weights saved.");
    } catch (err) {
      setErrorBanner(err.message);
    } finally {
      setSaving(false);
    }
  }, [
    selectedYear,
    semDrafts,
    semWeightSum,
    refreshAcademic,
    refreshClassDetails,
    selectedClassId,
    selectedSemesterId,
    notify,
  ]);

  const handleSaveSemesterStructure = useCallback(async () => {
    if (!selectedSemester) return;
    if (splitSum > 100.01) {
      setErrorBanner("Exams weight + Activities weight cannot exceed 100%.");
      return;
    }
    if (examWeightSum > 100.01) {
      setErrorBanner("Exam weights cannot exceed 100%.");
      return;
    }
    for (const ex of examDrafts) {
      if (sumWeights(ex.subExams) > 100.01) {
        setErrorBanner(`Sub-exam weights for "${ex.title}" cannot exceed 100%.`);
        return;
      }
    }
    if (activityWeightSum > 100.01) {
      setErrorBanner("Integrated activity weights cannot exceed 100%.");
      return;
    }

    setSaving(true);
    setErrorBanner(null);
    try {
      await api.updateSemesterStructure(selectedSemester.id, {
        activitiesWeight: round2(activitiesWeight),
        examsWeight: round2(examsWeight),
        exams: examDrafts.map((ex) => ({
          id: ex.id,
          title: ex.title,
          weight: ex.weight,
        })),
        subExams: examDrafts.flatMap((ex) =>
          ex.subExams.map((sub) => ({
            id: sub.id,
            title: sub.title,
            weight: sub.weight,
            maxScore: sub.maxScore,
          })),
        ),
        activities: activityDrafts.map((act) => ({
          id: act.id,
          weight: act.weight,
          maxScore: act.maxScore,
          inverseScoring: act.inverseScoring,
        })),
      });

      if (gradingConfig) {
        await api.updateGradingConfig({
          ...gradingConfig,
          passingGrade: Math.max(0, Math.min(20, Number(passingGrade) || 10)),
        });
      }

      await refreshAcademic();
      if (selectedClassId) {
        await refreshClassDetails(selectedClassId, selectedSemester.id);
      }
      setDirtySem(false);
      notify(`Saved Semester ${selectedSemester.number} structure & weights.`);
    } catch (err) {
      setErrorBanner(err.message);
    } finally {
      setSaving(false);
    }
  }, [
    selectedSemester,
    splitSum,
    examWeightSum,
    activityWeightSum,
    examsWeight,
    activitiesWeight,
    examDrafts,
    activityDrafts,
    gradingConfig,
    passingGrade,
    refreshAcademic,
    refreshClassDetails,
    selectedClassId,
    notify,
  ]);

  const handleSaveAll = useCallback(async () => {
    if (dirtyYear) await handleSaveYearWeights();
    if (dirtySem || !dirtyYear) await handleSaveSemesterStructure();
  }, [dirtyYear, dirtySem, handleSaveYearWeights, handleSaveSemesterStructure]);

  // Inject header actions
  useEffect(() => {
    if (!setHeaderActions) return;
    setHeaderActions(
      <div className="flex items-center gap-2">
        <Link
          to="/gradebook"
          className="hidden sm:inline-flex items-center gap-1.5 rounded-2xl border border-light-outline-variant bg-light-surface px-3.5 py-2 text-xs font-semibold text-light-on-surface hover:bg-light-surface-container-low transition-colors"
        >
          <Table2 className="h-4 w-4" />
          Open Gradebook
        </Link>
        <button
          type="button"
          disabled={saving || !selectedSemester}
          onClick={handleSaveAll}
          className={`inline-flex items-center gap-1.5 rounded-2xl px-4 py-2 text-xs font-semibold transition-all shadow-sm disabled:opacity-50 ${
            dirtyYear || dirtySem
              ? "bg-light-primary text-light-on-primary hover:bg-light-primary-container"
              : "border border-light-outline-variant bg-light-surface text-light-on-surface hover:bg-light-surface-container-low"
          }`}
        >
          <Save className="h-4 w-4" />
          <span>{saving ? "Saving..." : dirtyYear || dirtySem ? "Save All Settings" : "Saved"}</span>
        </button>
      </div>,
    );
    return () => setHeaderActions(null);
  }, [setHeaderActions, saving, selectedSemester, dirtyYear, dirtySem, handleSaveAll]);

  // Mutations
  const handleCreateYear = async (e) => {
    e.preventDefault();
    setErrorBanner(null);
    const start = Number(newYearStart);
    try {
      const created = await api.createYear(start, start + 1);
      await refreshAcademic();
      setSelectedYearId(created.id);
      if (created.semesters?.[0]) {
        setSelectedSemesterId(created.semesters[0].id);
      }
      setShowNewYearForm(false);
      notify(`Created school year ${start}/${start + 1}.`);
    } catch (err) {
      setErrorBanner(err.message);
    }
  };

  const handleAddSemester = async () => {
    if (!selectedYear) return;
    setErrorBanner(null);
    try {
      const created = await api.addSemester(selectedYear.id);
      await refreshAcademic();
      setSelectedSemesterId(created.id);
      notify(`Added Semester ${created.number}. Adjust weights or click Even Split.`);
    } catch (err) {
      setErrorBanner(err.message);
    }
  };

  const handleDeleteWithConflict = async (type, item, deleteFn) => {
    setErrorBanner(null);
    try {
      await deleteFn();
      await refreshAcademic();
      if (selectedClassId && selectedSemesterId) {
        await refreshClassDetails(selectedClassId, selectedSemesterId);
      }
      notify(`Removed ${type} "${item.label}".`);
    } catch (err) {
      if (err.status === 409 && item.assessmentIds?.length) {
        setConflictModal({
          type,
          label: item.label,
          message: err.message,
          assessmentIds: item.assessmentIds,
          retryFn: deleteFn,
        });
      } else {
        setErrorBanner(err.message);
      }
    }
  };

  const handleClearAndRetryDelete = async () => {
    if (!conflictModal) return;
    setSaving(true);
    try {
      for (const aId of conflictModal.assessmentIds) {
        await api.clearGradesForAssessment(aId);
      }
      await conflictModal.retryFn();
      await refreshAcademic();
      if (selectedClassId && selectedSemesterId) {
        await refreshClassDetails(selectedClassId, selectedSemesterId);
      }
      notify(`Cleared grades and deleted ${conflictModal.type} "${conflictModal.label}".`);
      setConflictModal(null);
    } catch (err) {
      setErrorBanner(err.message);
      setConflictModal(null);
    } finally {
      setSaving(false);
    }
  };

  const handleAddExam = async () => {
    if (!selectedSemester) return;
    setErrorBanner(null);
    try {
      const created = await api.addExam(
        selectedSemester.id,
        newExamTitle.trim() || undefined,
      );
      setNewExamTitle("");
      await refreshAcademic();
      setExpandedExams((prev) => ({ ...prev, [created.id]: true }));
      notify(`Added ${created.title}.`);
    } catch (err) {
      setErrorBanner(err.message);
    }
  };

  const handleAddSubExam = async (examId) => {
    setErrorBanner(null);
    const title = (newSubTitles[examId] || "").trim() || undefined;
    try {
      await api.addSubExam(examId, title);
      setNewSubTitles((prev) => ({ ...prev, [examId]: "" }));
      await refreshAcademic();
      notify("Added sub-exam.");
    } catch (err) {
      setErrorBanner(err.message);
    }
  };

  const handleAddActivity = async () => {
    if (!selectedSemester || !selectedActivityTypeId) return;
    setErrorBanner(null);
    try {
      await api.addActivity(selectedSemester.id, Number(selectedActivityTypeId));
      await refreshAcademic();
      notify("Added integrated activity to semester.");
    } catch (err) {
      setErrorBanner(err.message);
    }
  };

  const handleCreateActivityType = async () => {
    if (!newActivityTypeName.trim()) return;
    setErrorBanner(null);
    try {
      const created = await api.createActivityType({
        name: newActivityTypeName.trim(),
        inverseScoring: newActivityTypeInverse,
      });
      if (selectedSemester) {
        await api.addActivity(selectedSemester.id, created.id);
      }
      setNewActivityTypeName("");
      setNewActivityTypeInverse(false);
      await refreshAcademic();
      setSelectedActivityTypeId(String(created.id));
      notify(`Created & added activity "${created.name}".`);
    } catch (err) {
      setErrorBanner(err.message);
    }
  };

  // Paired GPA split slider handlers
  const handleExamsWeightChange = (val) => {
    const num = Math.max(0, Math.min(100, Number(val) || 0));
    setExamsWeight(round2(num));
    setActivitiesWeight(round2(Math.max(0, 100 - num)));
    setDirtySem(true);
  };

  const handleActivitiesWeightChange = (val) => {
    const num = Math.max(0, Math.min(100, Number(val) || 0));
    setActivitiesWeight(round2(num));
    setExamsWeight(round2(Math.max(0, 100 - num)));
    setDirtySem(true);
  };

  // Empty school year state
  if (years.length === 0) {
    return (
      <div className="min-h-[calc(100vh-4rem)] bg-light-background px-4 sm:px-6 lg:px-8 py-12">
        <div className="mx-auto max-w-lg rounded-2xl border border-light-outline-variant bg-light-surface p-8 text-center space-y-4 shadow-xs">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-light-secondary-container text-light-primary">
            <Calendar className="h-6 w-6" />
          </div>
          <h2 className="font-headline text-lg font-bold text-light-on-surface">
            Initialize Your First School Year
          </h2>
          <p className="text-xs text-light-on-surface-variant">
            Create an academic year to configure semesters, weighted exams, sub-exams, and integrated activities.
          </p>
          {errorBanner && (
            <div className="rounded-xl bg-light-error-container px-3 py-2 text-xs text-light-on-error-container">
              {errorBanner}
            </div>
          )}
          <form onSubmit={handleCreateYear} className="flex items-center justify-center gap-2 pt-2">
            <input
              type="number"
              min="2020"
              max="2040"
              value={newYearStart}
              onChange={(e) => setNewYearStart(Number(e.target.value))}
              className="w-24 rounded-2xl border border-light-outline-variant bg-light-surface-container-low px-3 py-2 font-mono text-sm text-center outline-none focus:border-light-primary"
            />
            <span className="font-mono text-sm text-light-on-surface-variant">
              / {Number(newYearStart) + 1}
            </span>
            <button
              type="submit"
              className="rounded-2xl bg-light-primary px-5 py-2 text-xs font-semibold text-light-on-primary hover:bg-light-primary-container shadow-sm"
            >
              Create Year
            </button>
          </form>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-[calc(100vh-4rem)] bg-light-background px-4 sm:px-6 lg:px-8 py-6">
      <div className="mx-auto max-w-6xl space-y-6">
        {toast && (
          <div className="fixed bottom-5 right-5 z-50 flex items-center gap-2 rounded-2xl bg-dark-surface-container-lowest border border-dark-primary/40 px-4 py-3 text-xs font-semibold text-dark-on-surface shadow-lg">
            <CheckCircle2 className="h-4 w-4 text-dark-primary" />
            {toast.message}
          </div>
        )}

        {errorBanner && (
          <div className="rounded-2xl border border-light-error/30 bg-light-error-container px-4 py-3 text-xs font-semibold text-light-on-error-container flex items-center justify-between gap-3">
            <span className="inline-flex items-center gap-2">
              <AlertTriangle className="h-4 w-4 shrink-0" />
              {errorBanner}
            </span>
            <button type="button" onClick={() => setErrorBanner(null)}>
              <X className="h-4 w-4" />
            </button>
          </div>
        )}

        {/* Dark Formula & Summary Hero */}
        <section className="rounded-2xl bg-dark-surface-container-lowest border border-dark-outline-variant/60 p-5 sm:p-6 text-dark-on-surface space-y-4">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div>
              <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-dark-primary">
                <Scale className="h-3.5 w-3.5" />
                Weighted Grading Engine (Java BigDecimal • Bounded [0, 20.00])
              </span>
              <h2 className="font-headline text-xl font-bold mt-1">
                {selectedYear?.startYear}/{selectedYear?.endYear} Academic Structure
              </h2>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <select
                value={selectedYearId ?? ""}
                onChange={(e) => setSelectedYearId(e.target.value)}
                className="rounded-2xl border border-dark-outline-variant bg-dark-surface-container px-3 py-2 font-mono text-xs text-dark-on-surface outline-none focus:border-dark-primary"
              >
                {years.map((y) => (
                  <option key={y.id} value={y.id}>
                    {y.startYear}/{y.endYear} ({y.semesters?.length || 0} sem.)
                  </option>
                ))}
              </select>
              <button
                type="button"
                onClick={() => setShowNewYearForm((v) => !v)}
                className="inline-flex items-center gap-1 rounded-2xl bg-dark-secondary-container px-3 py-2 text-xs font-semibold text-dark-primary hover:opacity-90"
              >
                <Plus className="h-3.5 w-3.5" />
                New Year
              </button>
            </div>
          </div>

          {showNewYearForm && (
            <form
              onSubmit={handleCreateYear}
              className="flex flex-wrap items-center gap-2 rounded-2xl bg-dark-surface-container-low p-3 border border-dark-outline-variant/60"
            >
              <span className="text-xs text-dark-on-surface-variant">Start Year:</span>
              <input
                type="number"
                min="2020"
                max="2040"
                value={newYearStart}
                onChange={(e) => setNewYearStart(Number(e.target.value))}
                className="w-24 rounded-xl border border-dark-outline-variant bg-dark-surface-container px-2.5 py-1.5 font-mono text-xs text-dark-on-surface outline-none"
              />
              <span className="font-mono text-xs text-dark-primary">
                → {Number(newYearStart)}/{Number(newYearStart) + 1}
              </span>
              <button
                type="submit"
                className="rounded-xl bg-dark-primary px-3.5 py-1.5 text-xs font-semibold text-dark-on-primary"
              >
                Create
              </button>
              <button
                type="button"
                onClick={() => setShowNewYearForm(false)}
                className="rounded-xl px-2.5 py-1.5 text-xs text-dark-on-surface-variant hover:text-dark-on-surface"
              >
                Cancel
              </button>
            </form>
          )}

          <div className="grid grid-cols-2 md:grid-cols-4 gap-3 font-mono text-xs">
            <div className="rounded-xl bg-dark-surface-container-low p-3">
              <div className="text-dark-on-surface-variant text-[10px] uppercase">Semesters</div>
              <div className="text-lg font-bold text-dark-primary tabular-nums mt-0.5">
                {semDrafts.length}
              </div>
              <div className="text-[10px] text-dark-on-surface-variant">Σ {semWeightSum.toFixed(1)}%</div>
            </div>
            <div className="rounded-xl bg-dark-surface-container-low p-3">
              <div className="text-dark-on-surface-variant text-[10px] uppercase">Exams (S{selectedSemester?.number})</div>
              <div className="text-lg font-bold text-dark-on-surface tabular-nums mt-0.5">
                {examDrafts.length}
              </div>
              <div className="text-[10px] text-dark-primary">{examsWeight}% of Sem GPA</div>
            </div>
            <div className="rounded-xl bg-dark-surface-container-low p-3">
              <div className="text-dark-on-surface-variant text-[10px] uppercase">Activities (S{selectedSemester?.number})</div>
              <div className="text-lg font-bold text-dark-on-surface tabular-nums mt-0.5">
                {activityDrafts.length}
              </div>
              <div className="text-[10px] text-dark-primary">{activitiesWeight}% of Sem GPA</div>
            </div>
            <div className="rounded-xl bg-dark-surface-container-low p-3">
              <div className="text-dark-on-surface-variant text-[10px] uppercase">Active Formula</div>
              <div className="text-[11px] text-dark-primary mt-1 leading-snug">
                GPA = {examsWeight}%·E + {activitiesWeight}%·IA
              </div>
              <div className="text-[10px] text-dark-on-surface-variant mt-0.5">
                Pass ≥ {Number(passingGrade).toFixed(2)}/20
              </div>
            </div>
          </div>
        </section>

        {/* Section 1: Semesters per School Year + Weights */}
        <section className="rounded-2xl border border-light-outline-variant/80 bg-light-surface p-5 sm:p-6 space-y-4 shadow-xs">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-light-secondary-container text-light-primary">
                <Calendar className="h-4 w-4" />
              </span>
              <div>
                <h3 className="font-headline text-base font-bold text-light-on-surface">
                  Semesters per School Year
                </h3>
                <p className="text-xs text-light-on-surface-variant">
                  Minimum 2 semesters (SRS III.20). Each slider sets how much that semester contributes to the Yearly GPA.
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <SumBadge sum={semWeightSum} />
              <button
                type="button"
                onClick={() => {
                  setSemDrafts((prev) => balanceWeightsEvenly(prev));
                  setDirtyYear(true);
                }}
                className="rounded-xl border border-light-outline-variant px-3 py-1.5 text-xs font-semibold text-light-on-surface hover:bg-light-surface-container-low"
              >
                Even Split
              </button>
              <button
                type="button"
                onClick={handleAddSemester}
                className="inline-flex items-center gap-1 rounded-xl bg-light-primary px-3 py-1.5 text-xs font-semibold text-light-on-primary hover:bg-light-primary-container"
              >
                <Plus className="h-3.5 w-3.5" />
                Add Semester
              </button>
              {dirtyYear && (
                <button
                  type="button"
                  onClick={handleSaveYearWeights}
                  disabled={saving}
                  className="inline-flex items-center gap-1 rounded-xl bg-dark-surface-container-lowest px-3 py-1.5 text-xs font-semibold text-dark-primary"
                >
                  <Save className="h-3.5 w-3.5" />
                  Save Weights
                </button>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {semDrafts.map((sem) => {
              const others = semDrafts
                .filter((s) => s.id !== sem.id)
                .reduce((acc, s) => acc + (Number(s.weight) || 0), 0);
              const isSelected = sem.id === selectedSemester?.id;
              return (
                <WeightSliderRow
                  key={sem.id}
                  label={`Semester ${sem.number}`}
                  sublabel={
                    sem.gradeCount > 0
                      ? `${sem.gradeCount} recorded grade(s)`
                      : "No grades yet"
                  }
                  value={sem.weight}
                  maxAllowed={Math.max(0, 100 - others)}
                  onChange={(val) => {
                    setSemDrafts((prev) => clampSyncedWeights(prev, sem.id, val));
                    setDirtyYear(true);
                  }}
                >
                  <button
                    type="button"
                    onClick={() => setSelectedSemesterId(sem.id)}
                    className={`rounded-xl px-2.5 py-1 text-[11px] font-semibold transition-colors ${
                      isSelected
                        ? "bg-light-primary text-light-on-primary"
                        : "border border-light-outline-variant bg-light-surface text-light-on-surface-variant hover:text-light-on-surface"
                    }`}
                  >
                    {isSelected ? "Editing" : "Configure"}
                  </button>
                  <button
                    type="button"
                    disabled={semDrafts.length <= 2}
                    onClick={() =>
                      handleDeleteWithConflict(
                        "semester",
                        { label: `Semester ${sem.number}` },
                        () => api.deleteSemester(sem.id),
                      )
                    }
                    className="rounded-xl p-1.5 text-light-on-surface-variant hover:bg-light-error-container hover:text-light-on-error-container disabled:opacity-30 disabled:cursor-not-allowed"
                    title={
                      semDrafts.length <= 2
                        ? "Minimum 2 semesters required"
                        : `Delete Semester ${sem.number}`
                    }
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </WeightSliderRow>
              );
            })}
          </div>
        </section>

        {/* Active Semester Tabs */}
        {semDrafts.length > 0 && (
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap gap-2">
              {semDrafts.map((sem) => (
                <button
                  key={sem.id}
                  type="button"
                  onClick={() => setSelectedSemesterId(sem.id)}
                  className={`rounded-2xl px-4 py-2 text-xs sm:text-sm font-semibold transition-all ${
                    sem.id === selectedSemester?.id
                      ? "bg-light-primary text-light-on-primary shadow-sm"
                      : "border border-light-outline-variant bg-light-surface text-light-on-surface-variant hover:text-light-on-surface"
                  }`}
                >
                  Semester {sem.number}
                  <span className="ml-2 font-mono text-[11px] opacity-80">
                    ({sem.weight}%)
                  </span>
                </button>
              ))}
            </div>
            {dirtySem && (
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-ink border border-border-strong bg-surface px-3 py-1.5">
                <Info className="h-3.5 w-3.5" />
                Unsaved changes in Semester {selectedSemester?.number}
              </span>
            )}
          </div>
        )}

        {/* Section 2: Semester GPA Split (Exams vs Integrated Activities) */}
        {selectedSemester && (
          <section className="rounded-2xl border border-light-outline-variant/80 bg-light-surface p-5 sm:p-6 space-y-4 shadow-xs">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-light-secondary-container text-light-primary">
                  <Scale className="h-4 w-4" />
                </span>
                <div>
                  <h3 className="font-headline text-base font-bold text-light-on-surface">
                    Semester {selectedSemester.number} GPA Balance
                  </h3>
                  <p className="text-xs text-light-on-surface-variant">
                    Control how much Exams vs. Integrated Activities weigh in the final Semester GPA (/20).
                  </p>
                </div>
              </div>
              <SumBadge sum={splitSum} />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-center">
              <WeightSliderRow
                label="Exams Total Weight"
                sublabel="Applies to weighted sum of all exams"
                value={examsWeight}
                maxAllowed={100}
                onChange={handleExamsWeightChange}
              />
              <WeightSliderRow
                label="Integrated Activities Weight"
                sublabel="Applies to normalized P/B/A/N activities"
                value={activitiesWeight}
                maxAllowed={100}
                onChange={handleActivitiesWeightChange}
              />
              <div className="rounded-2xl border border-light-outline-variant/70 bg-light-surface-container-low p-3.5 space-y-2">
                <label className="text-xs font-bold text-light-on-surface">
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
                    setDirtySem(true);
                  }}
                  className="w-full rounded-xl border border-light-outline-variant bg-light-surface px-3 py-1.5 font-mono tabular-nums text-sm font-bold text-light-on-surface outline-none focus:border-light-primary"
                />
                <div className="text-[11px] text-light-on-surface-variant">
                  Students below this GPA are flagged At-Risk.
                </div>
              </div>
            </div>
          </section>
        )}

        {/* Section 3: Exams & Sub-Exams */}
        {selectedSemester && (
          <section className="rounded-2xl border border-light-outline-variant/80 bg-light-surface p-5 sm:p-6 space-y-4 shadow-xs">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-light-secondary-container text-light-primary">
                  <BookOpen className="h-4 w-4" />
                </span>
                <div>
                  <h3 className="font-headline text-base font-bold text-light-on-surface">
                    Exams per Semester ({examDrafts.length})
                  </h3>
                  <p className="text-xs text-light-on-surface-variant">
                    Minimum 1 exam (SRS III.22). Expand any exam to customize sub-exams (e.g. Official, Integrated, Lab).
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <SumBadge sum={examWeightSum} />
                <button
                  type="button"
                  onClick={() => {
                    setExamDrafts((prev) => balanceWeightsEvenly(prev));
                    setDirtySem(true);
                  }}
                  className="rounded-xl border border-light-outline-variant px-3 py-1.5 text-xs font-semibold text-light-on-surface hover:bg-light-surface-container-low"
                >
                  Even Split
                </button>
              </div>
            </div>

            {/* Add Exam Row */}
            <div className="flex flex-wrap items-center gap-2">
              <input
                type="text"
                value={newExamTitle}
                onChange={(e) => setNewExamTitle(e.target.value)}
                placeholder={`New exam title (e.g. Exam ${examDrafts.length + 1})`}
                className="flex-1 min-w-52 rounded-2xl border border-light-outline-variant bg-light-surface-container-low px-3.5 py-2 text-xs text-light-on-surface outline-none focus:border-light-primary"
              />
              <button
                type="button"
                onClick={handleAddExam}
                className="inline-flex items-center gap-1.5 rounded-2xl bg-light-primary px-4 py-2 text-xs font-semibold text-light-on-primary hover:bg-light-primary-container"
              >
                <Plus className="h-4 w-4" />
                Add Exam
              </button>
            </div>

            <div className="space-y-3">
              {examDrafts.map((exam) => {
                const othersSum = examDrafts
                  .filter((e) => e.id !== exam.id)
                  .reduce((acc, e) => acc + (Number(e.weight) || 0), 0);
                const subSum = sumWeights(exam.subExams);
                const isOpen = Boolean(expandedExams[exam.id]);

                return (
                  <div
                    key={exam.id}
                    className="rounded-2xl border border-light-outline-variant bg-light-surface overflow-hidden"
                  >
                    <div className="p-4 space-y-3">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2 min-w-0 flex-1">
                          <span className="rounded-xl bg-light-secondary-container px-2.5 py-1 font-mono text-[11px] font-bold text-light-on-secondary-container">
                            E{exam.number}
                          </span>
                          <input
                            type="text"
                            value={exam.title}
                            onChange={(e) => {
                              const title = e.target.value;
                              setExamDrafts((prev) =>
                                prev.map((ex) =>
                                  ex.id === exam.id ? { ...ex, title } : ex,
                                ),
                              );
                              setDirtySem(true);
                            }}
                            className="flex-1 min-w-32 rounded-xl border border-light-outline-variant bg-light-surface-container-low px-3 py-1.5 text-xs font-bold text-light-on-surface outline-none focus:border-light-primary"
                          />
                        </div>

                        <div className="flex items-center gap-2">
                          <div className="flex items-center gap-1 rounded-xl border border-light-outline-variant bg-light-surface-container-low px-2 py-1">
                            <input
                              type="number"
                              min="0"
                              max="100"
                              step="0.5"
                              value={exam.weight}
                              onChange={(e) => {
                                setExamDrafts((prev) =>
                                  clampSyncedWeights(prev, exam.id, e.target.value),
                                );
                                setDirtySem(true);
                              }}
                              className="w-14 bg-transparent text-right font-mono tabular-nums text-xs font-bold text-light-on-surface outline-none"
                            />
                            <span className="text-[11px] font-mono text-light-on-surface-variant">
                              %
                            </span>
                          </div>

                          <button
                            type="button"
                            onClick={() =>
                              setExpandedExams((prev) => ({
                                ...prev,
                                [exam.id]: !prev[exam.id],
                              }))
                            }
                            className="inline-flex items-center gap-1 rounded-xl border border-light-outline-variant px-2.5 py-1 text-[11px] font-semibold text-light-on-surface-variant hover:text-light-on-surface"
                          >
                            <Layers className="h-3 w-3 text-light-primary" />
                            {exam.subExams.length} sub
                            {isOpen ? (
                              <ChevronUp className="h-3 w-3" />
                            ) : (
                              <ChevronDown className="h-3 w-3" />
                            )}
                          </button>

                          <button
                            type="button"
                            disabled={examDrafts.length <= 1}
                            onClick={() =>
                              handleDeleteWithConflict(
                                "exam",
                                {
                                  label: exam.title,
                                  assessmentIds: [
                                    exam.id,
                                    ...exam.subExams.map((s) => s.id),
                                  ],
                                },
                                () => api.deleteExam(exam.id),
                              )
                            }
                            className="rounded-xl p-1.5 text-light-on-surface-variant hover:bg-light-error-container hover:text-light-on-error-container disabled:opacity-30 disabled:cursor-not-allowed"
                            title={
                              examDrafts.length <= 1
                                ? "Minimum 1 exam per semester"
                                : `Delete ${exam.title}`
                            }
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>

                      <div className="flex items-center gap-3">
                        <input
                          type="range"
                          min="0"
                          max="100"
                          step="0.5"
                          value={exam.weight}
                          onChange={(e) => {
                            setExamDrafts((prev) =>
                              clampSyncedWeights(prev, exam.id, e.target.value),
                            );
                            setDirtySem(true);
                          }}
                          className="flex-1 h-2 accent-light-primary cursor-pointer"
                        />
                        <span className="text-[10px] font-mono tabular-nums text-light-on-surface-variant w-24 text-right">
                          {round2(Math.max(0, 100 - othersSum - exam.weight)) > 0
                            ? `+${round2(100 - othersSum - exam.weight)}% free`
                            : "capped 100%"}
                        </span>
                      </div>
                    </div>

                    {/* Sub-Exams Drawer */}
                    {isOpen && (
                      <div className="border-t border-light-outline-variant/60 bg-light-surface-container-low/60 p-4 space-y-3">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="text-[11px] font-semibold uppercase tracking-wider text-light-on-surface-variant">
                            Sub-Exams inside {exam.title}
                          </span>
                          <div className="flex items-center gap-2">
                            <SumBadge sum={subSum} />
                            <button
                              type="button"
                              onClick={() => {
                                setExamDrafts((prev) =>
                                  prev.map((ex) =>
                                    ex.id === exam.id
                                      ? {
                                          ...ex,
                                          subExams: balanceWeightsEvenly(ex.subExams),
                                        }
                                      : ex,
                                  ),
                                );
                                setDirtySem(true);
                              }}
                              className="rounded-xl border border-light-outline-variant bg-light-surface px-2.5 py-1 text-[11px] font-semibold text-light-on-surface hover:bg-light-surface-container"
                            >
                              Even Split
                            </button>
                          </div>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                          {exam.subExams.map((sub) => {
                            const subOthers = exam.subExams
                              .filter((s) => s.id !== sub.id)
                              .reduce((acc, s) => acc + (Number(s.weight) || 0), 0);
                            return (
                              <div
                                key={sub.id}
                                className="rounded-xl border border-light-outline-variant/70 bg-light-surface p-3 space-y-2"
                              >
                                <div className="flex items-center gap-2">
                                  <input
                                    type="text"
                                    value={sub.title}
                                    onChange={(e) => {
                                      const title = e.target.value;
                                      setExamDrafts((prev) =>
                                        prev.map((ex) =>
                                          ex.id === exam.id
                                            ? {
                                                ...ex,
                                                subExams: ex.subExams.map((s) =>
                                                  s.id === sub.id ? { ...s, title } : s,
                                                ),
                                              }
                                            : ex,
                                        ),
                                      );
                                      setDirtySem(true);
                                    }}
                                    className="flex-1 min-w-0 rounded-lg border border-light-outline-variant bg-light-surface-container-low px-2.5 py-1 text-xs font-semibold text-light-on-surface outline-none focus:border-light-primary"
                                  />
                                  <div className="flex items-center gap-1 text-[11px] font-mono text-light-on-surface-variant shrink-0">
                                    <span>/</span>
                                    <input
                                      type="number"
                                      min="1"
                                      max="20"
                                      step="1"
                                      value={sub.maxScore}
                                      onChange={(e) => {
                                        const ms = Math.max(
                                          1,
                                          Math.min(20, Number(e.target.value) || 20),
                                        );
                                        setExamDrafts((prev) =>
                                          prev.map((ex) =>
                                            ex.id === exam.id
                                              ? {
                                                  ...ex,
                                                  subExams: ex.subExams.map((s) =>
                                                    s.id === sub.id
                                                      ? { ...s, maxScore: ms }
                                                      : s,
                                                  ),
                                                }
                                              : ex,
                                          ),
                                        );
                                        setDirtySem(true);
                                      }}
                                      className="w-11 rounded-lg border border-light-outline-variant bg-light-surface-container-low px-1 py-0.5 text-center font-bold text-light-on-surface outline-none"
                                    />
                                  </div>
                                  <button
                                    type="button"
                                    disabled={exam.subExams.length <= 1}
                                    onClick={() =>
                                      handleDeleteWithConflict(
                                        "sub-exam",
                                        {
                                          label: sub.title,
                                          assessmentIds: [sub.id],
                                        },
                                        () => api.deleteSubExam(sub.id),
                                      )
                                    }
                                    className="rounded-lg p-1 text-light-on-surface-variant hover:bg-light-error-container hover:text-light-on-error-container disabled:opacity-30"
                                  >
                                    <Trash2 className="h-3 w-3" />
                                  </button>
                                </div>

                                <div className="flex items-center gap-2">
                                  <input
                                    type="range"
                                    min="0"
                                    max="100"
                                    step="0.5"
                                    value={sub.weight}
                                    onChange={(e) => {
                                      setExamDrafts((prev) =>
                                        prev.map((ex) =>
                                          ex.id === exam.id
                                            ? {
                                                ...ex,
                                                subExams: clampSyncedWeights(
                                                  ex.subExams,
                                                  sub.id,
                                                  e.target.value,
                                                ),
                                              }
                                            : ex,
                                        ),
                                      );
                                      setDirtySem(true);
                                    }}
                                    className="flex-1 h-1.5 accent-light-primary cursor-pointer"
                                  />
                                  <span className="font-mono tabular-nums text-[11px] font-bold text-light-on-surface w-12 text-right">
                                    {Number(sub.weight).toFixed(1)}%
                                  </span>
                                  <span className="sr-only">{subOthers}</span>
                                </div>
                              </div>
                            );
                          })}
                        </div>

                        <div className="flex flex-wrap items-center gap-2 pt-1">
                          <input
                            type="text"
                            value={newSubTitles[exam.id] || ""}
                            onChange={(e) =>
                              setNewSubTitles((prev) => ({
                                ...prev,
                                [exam.id]: e.target.value,
                              }))
                            }
                            placeholder="Add sub-exam (e.g. Lab Work, Quiz)"
                            className="flex-1 min-w-44 rounded-xl border border-light-outline-variant bg-light-surface px-3 py-1.5 text-xs outline-none focus:border-light-primary"
                          />
                          <button
                            type="button"
                            onClick={() => handleAddSubExam(exam.id)}
                            className="inline-flex items-center gap-1 rounded-xl border border-light-primary/40 bg-light-secondary-container/60 px-3 py-1.5 text-xs font-semibold text-light-on-secondary-container hover:bg-light-secondary-container"
                          >
                            <Plus className="h-3.5 w-3.5" />
                            Add Sub-Exam
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </section>
        )}

        {/* Section 4: Integrated Activities */}
        {selectedSemester && (
          <section className="rounded-2xl border border-light-outline-variant/80 bg-light-surface p-5 sm:p-6 space-y-4 shadow-xs">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-light-secondary-container text-light-primary">
                  <Activity className="h-4 w-4" />
                </span>
                <div>
                  <h3 className="font-headline text-base font-bold text-light-on-surface">
                    Integrated Activities ({activityDrafts.length})
                  </h3>
                  <p className="text-xs text-light-on-surface-variant">
                    Direct (+) rewards higher scores; Inverse (−) penalizes infractions/absences relative to the class maximum.
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <SumBadge sum={activityWeightSum} />
                <button
                  type="button"
                  onClick={() => {
                    setActivityDrafts((prev) => balanceWeightsEvenly(prev));
                    setDirtySem(true);
                  }}
                  className="rounded-xl border border-light-outline-variant px-3 py-1.5 text-xs font-semibold text-light-on-surface hover:bg-light-surface-container-low"
                >
                  Even Split
                </button>
              </div>
            </div>

            {/* Add Existing or New Activity */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
              <div className="flex items-center gap-2 rounded-2xl border border-light-outline-variant/70 bg-light-surface-container-low p-2.5">
                <select
                  value={selectedActivityTypeId}
                  onChange={(e) => setSelectedActivityTypeId(e.target.value)}
                  className="flex-1 rounded-xl border border-light-outline-variant bg-light-surface px-3 py-1.5 text-xs font-medium outline-none"
                >
                  {activityTypes.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.name} ({t.inverseScoring ? "Inverse −" : "Direct +"})
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  onClick={handleAddActivity}
                  className="inline-flex items-center gap-1 rounded-xl bg-light-primary px-3 py-1.5 text-xs font-semibold text-light-on-primary hover:bg-light-primary-container shrink-0"
                >
                  <Plus className="h-3.5 w-3.5" />
                  Add
                </button>
              </div>

              <div className="flex flex-wrap items-center gap-2 rounded-2xl border border-light-outline-variant/70 bg-light-surface-container-low p-2.5">
                <input
                  type="text"
                  value={newActivityTypeName}
                  onChange={(e) => setNewActivityTypeName(e.target.value)}
                  placeholder="Or create custom (e.g. Homework)"
                  className="flex-1 min-w-36 rounded-xl border border-light-outline-variant bg-light-surface px-3 py-1.5 text-xs outline-none focus:border-light-primary"
                />
                <label className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-light-on-surface-variant cursor-pointer">
                  <input
                    type="checkbox"
                    checked={newActivityTypeInverse}
                    onChange={(e) => setNewActivityTypeInverse(e.target.checked)}
                    className="rounded border-light-outline-variant accent-light-primary"
                  />
                  Inverse
                </label>
                <button
                  type="button"
                  onClick={handleCreateActivityType}
                  disabled={!newActivityTypeName.trim()}
                  className="inline-flex items-center gap-1 rounded-xl border border-light-primary/40 bg-light-secondary-container/70 px-3 py-1.5 text-xs font-semibold text-light-on-secondary-container disabled:opacity-40"
                >
                  Create &amp; Add
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {activityDrafts.map((act) => {
                const others = activityDrafts
                  .filter((a) => a.id !== act.id)
                  .reduce((acc, a) => acc + (Number(a.weight) || 0), 0);
                return (
                  <WeightSliderRow
                    key={act.id}
                    label={act.activityTypeName}
                    sublabel={`${act.inverseScoring ? "Inverse penalty (−)" : "Direct reward (+)"} • Max /${act.maxScore}${act.gradeCount > 0 ? ` • ${act.gradeCount} grade(s)` : ""}`}
                    value={act.weight}
                    maxAllowed={Math.max(0, 100 - others)}
                    accent={act.inverseScoring ? "amber" : "emerald"}
                    onChange={(val) => {
                      setActivityDrafts((prev) =>
                        clampSyncedWeights(prev, act.id, val),
                      );
                      setDirtySem(true);
                    }}
                  >
                    <button
                      type="button"
                      onClick={() => {
                        setActivityDrafts((prev) =>
                          prev.map((a) =>
                            a.id === act.id
                              ? { ...a, inverseScoring: !a.inverseScoring }
                              : a,
                          ),
                        );
                        setDirtySem(true);
                      }}
                      className={`rounded-xl px-2 py-1 text-[10px] font-bold ${
                        act.inverseScoring
                          ? "border border-border-strong bg-rail text-ink"
                          : "bg-light-secondary-container text-light-on-secondary-container"
                      }`}
                      title="Toggle Direct vs Inverse scoring"
                    >
                      {act.inverseScoring ? "− Inv" : "+ Dir"}
                    </button>

                    <div className="flex items-center gap-0.5 text-[11px] font-mono">
                      <span className="text-light-on-surface-variant">/</span>
                      <input
                        type="number"
                        min="1"
                        max="20"
                        step="1"
                        value={act.maxScore}
                        onChange={(e) => {
                          const ms = Math.max(
                            1,
                            Math.min(20, Number(e.target.value) || 5),
                          );
                          setActivityDrafts((prev) =>
                            prev.map((a) =>
                              a.id === act.id ? { ...a, maxScore: ms } : a,
                            ),
                          );
                          setDirtySem(true);
                        }}
                        className="w-10 rounded-lg border border-light-outline-variant bg-light-surface px-1 py-0.5 text-center font-bold outline-none"
                      />
                    </div>

                    <button
                      type="button"
                      onClick={() =>
                        handleDeleteWithConflict(
                          "activity",
                          {
                            label: act.activityTypeName,
                            assessmentIds: [act.id],
                          },
                          () => api.deleteActivity(act.id),
                        )
                      }
                      className="rounded-xl p-1.5 text-light-on-surface-variant hover:bg-light-error-container hover:text-light-on-error-container"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </WeightSliderRow>
                );
              })}
            </div>

            <div className="pt-2 flex justify-end">
              <button
                type="button"
                disabled={saving}
                onClick={handleSaveSemesterStructure}
                className="inline-flex items-center gap-2 rounded-2xl bg-light-primary px-6 py-2.5 text-xs font-semibold text-light-on-primary hover:bg-light-primary-container shadow-sm disabled:opacity-50"
              >
                <Save className="h-4 w-4" />
                {saving ? "Saving..." : `Save Semester ${selectedSemester.number} Structure`}
              </button>
            </div>
          </section>
        )}
      </div>

      {/* HTTP 409 Safe Deletion Confirmation Modal */}
      {conflictModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="fixed inset-0 bg-black/50 backdrop-blur-xs"
            onClick={() => setConflictModal(null)}
          />
          <div className="relative z-10 w-full max-w-md rounded-2xl border border-light-outline-variant bg-light-surface p-6 shadow-2xl space-y-4">
            <div className="flex items-start gap-3">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-light-error-container text-light-error">
                <AlertTriangle className="h-5 w-5" />
              </span>
              <div>
                <h3 className="font-headline text-base font-bold text-light-on-surface">
                  Grades Still Exist
                </h3>
                <p className="text-xs text-light-on-surface-variant mt-1">
                  {conflictModal.message}
                </p>
              </div>
            </div>

            <p className="text-xs text-light-on-surface-variant rounded-xl bg-light-surface-container-low p-3">
              To protect student records, deletion is blocked until those grades are removed. You can clear them and delete{" "}
              <strong className="text-light-on-surface">{conflictModal.label}</strong> now.
            </p>

            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setConflictModal(null)}
                className="rounded-2xl border border-light-outline-variant px-4 py-2 text-xs font-semibold text-light-on-surface"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={saving}
                onClick={handleClearAndRetryDelete}
                className="rounded-2xl bg-light-error px-4 py-2 text-xs font-semibold text-light-on-error hover:opacity-90 disabled:opacity-50"
              >
                Clear Grades &amp; Delete
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
