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
    <div className="border border-hairline bg-surface p-3.5 space-y-2.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="min-w-0 flex-1">
          <div className="text-xs font-bold text-ink truncate">
            {label}
          </div>
          {sublabel && (
            <div className="text-[11px] text-muted">
              {sublabel}
            </div>
          )}
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {children}
          <div className="flex items-center gap-1 border border-border-strong bg-surface px-2 py-1">
            <input
              type="number"
              min="0"
              max="100"
              step="0.5"
              value={numVal}
              onChange={(e) => onChange(e.target.value)}
              className="w-14 bg-transparent text-right font-mono tabular-nums text-xs font-bold text-ink outline-none"
            />
            <span className="text-[11px] font-mono text-muted">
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
          className="flex-1 cursor-pointer"
        />
        <span className="text-[10px] font-mono tabular-nums text-muted w-24 text-right">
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
      className={`inline-flex items-center gap-1 px-2.5 py-1 border font-mono tabular-nums text-[11px] font-bold ${
        ok
          ? "border-border-strong bg-surface text-ink"
          : under
            ? "border-border-strong bg-rail text-ink"
            : "border-[var(--btn-primary-bg)] bg-[var(--btn-primary-bg)] text-[var(--btn-primary-ink)]"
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
        await refreshClassDetails(selectedClassId, selectedSemesterId, selectedYearId);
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
    selectedYearId,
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
        await refreshClassDetails(selectedClassId, selectedSemester.id, selectedYearId);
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
    selectedYearId,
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
          className="hidden sm:inline-flex items-center gap-1.5 border border-border-strong bg-surface px-3.5 py-2 text-xs font-semibold text-ink hover:bg-subtle transition-colors"
        >
          <Table2 className="h-4 w-4" strokeWidth={1.7} />
          Open Gradebook
        </Link>
        <button
          type="button"
          disabled={saving || !selectedSemester}
          onClick={handleSaveAll}
          className="inline-flex items-center gap-1.5 border border-[var(--btn-primary-bg)] bg-[var(--btn-primary-bg)] px-4 py-2 text-xs font-semibold text-[var(--btn-primary-ink)] hover:bg-[var(--btn-primary-hover)] transition-colors disabled:opacity-40"
        >
          <Save className="h-4 w-4" strokeWidth={1.7} />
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
        await refreshClassDetails(selectedClassId, selectedSemesterId, selectedYearId);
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
        await refreshClassDetails(selectedClassId, selectedSemesterId, selectedYearId);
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
      <div className="min-h-[calc(100vh-4rem)] bg-canvas px-4 sm:px-6 lg:px-8 py-12">
        <div className="mx-auto max-w-lg border border-border-strong bg-surface p-8 text-center space-y-4">
          <div className="mx-auto flex h-12 w-12 items-center justify-center border border-border-strong bg-rail text-ink">
            <Calendar className="h-6 w-6" strokeWidth={1.6} />
          </div>
          <h2 className="font-headline text-lg font-bold text-ink">
            Initialize Your First School Year
          </h2>
          <p className="text-xs text-muted">
            Create an academic year to configure semesters, weighted exams, sub-exams, and integrated activities.
          </p>
          {errorBanner && (
            <div className="border border-border-strong bg-surface px-3 py-2 text-xs font-semibold text-ink">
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
              className="w-24 border border-border-strong bg-surface px-3 py-2 font-mono text-sm text-center text-ink outline-none"
            />
            <span className="font-mono text-sm text-muted">
              / {Number(newYearStart) + 1}
            </span>
            <button
              type="submit"
              className="border border-[var(--btn-primary-bg)] bg-[var(--btn-primary-bg)] px-5 py-2 text-xs font-semibold text-[var(--btn-primary-ink)] hover:bg-[var(--btn-primary-hover)]"
            >
              Create Year
            </button>
          </form>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-[calc(100vh-4rem)] bg-canvas px-4 sm:px-6 lg:px-8 py-6">
      <div className="mx-auto max-w-6xl space-y-6">
        {toast && (
          <div className="fixed bottom-5 right-5 z-50 flex items-center gap-2 border border-[var(--btn-primary-bg)] bg-[var(--btn-primary-bg)] px-4 py-3 text-xs font-semibold text-[var(--btn-primary-ink)]">
            <CheckCircle2 className="h-4 w-4" strokeWidth={1.7} />
            {toast.message}
          </div>
        )}

        {errorBanner && (
          <div className="border border-border-strong border-l-[3px] border-l-ink bg-surface px-4 py-3 text-xs font-semibold text-ink flex items-center justify-between gap-3">
            <span className="inline-flex items-center gap-2">
              <AlertTriangle className="h-4 w-4 shrink-0" strokeWidth={1.7} />
              {errorBanner}
            </span>
            <button type="button" onClick={() => setErrorBanner(null)} className="hover:opacity-70">
              <X className="h-4 w-4" />
            </button>
          </div>
        )}

        {/* Formula & Summary Header */}
        <section className="bg-surface border border-border-strong p-5 sm:p-6 text-ink space-y-4">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div>
              <span className="inline-flex items-center gap-1.5 text-[11px] font-mono font-semibold uppercase tracking-wider text-muted">
                <Scale className="h-3.5 w-3.5 text-ink" strokeWidth={1.7} />
                Weighted Grading Engine
              </span>
              <h2 className="font-headline text-xl font-bold mt-1 text-ink">
                {selectedYear?.startYear}/{selectedYear?.endYear} Academic Structure
              </h2>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <select
                value={selectedYearId ?? ""}
                onChange={(e) => setSelectedYearId(e.target.value)}
                className="border border-border-strong bg-surface px-3 py-2 font-mono text-xs text-ink outline-none"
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
                className="inline-flex items-center gap-1 border border-[var(--btn-primary-bg)] bg-[var(--btn-primary-bg)] px-3 py-2 text-xs font-semibold text-[var(--btn-primary-ink)] hover:bg-[var(--btn-primary-hover)] transition-colors"
              >
                <Plus className="h-3.5 w-3.5" strokeWidth={2} />
                New Year
              </button>
            </div>
          </div>

          {showNewYearForm && (
            <form
              onSubmit={handleCreateYear}
              className="flex flex-wrap items-center gap-2 bg-rail p-3 border border-border-strong"
            >
              <span className="text-xs text-muted">Start Year:</span>
              <input
                type="number"
                min="2020"
                max="2040"
                value={newYearStart}
                onChange={(e) => setNewYearStart(Number(e.target.value))}
                className="w-24 border border-border-strong bg-surface px-2.5 py-1.5 font-mono text-xs text-ink outline-none"
              />
              <span className="font-mono text-xs font-semibold text-ink">
                → {Number(newYearStart)}/{Number(newYearStart) + 1}
              </span>
              <button
                type="submit"
                className="border border-[var(--btn-primary-bg)] bg-[var(--btn-primary-bg)] px-3.5 py-1.5 text-xs font-semibold text-[var(--btn-primary-ink)] hover:bg-[var(--btn-primary-hover)]"
              >
                Create
              </button>
              <button
                type="button"
                onClick={() => setShowNewYearForm(false)}
                className="border border-border-strong bg-surface px-2.5 py-1.5 text-xs font-semibold text-ink hover:bg-subtle"
              >
                Cancel
              </button>
            </form>
          )}

          <div className="grid grid-cols-2 md:grid-cols-4 border border-border-strong divide-y md:divide-y-0 md:divide-x divide-hairline font-mono text-xs bg-rail">
            <div className="p-3">
              <div className="text-muted text-[10px] uppercase">Semesters</div>
              <div className="text-lg font-bold text-ink tabular-nums mt-0.5">
                {semDrafts.length}
              </div>
              <div className="text-[10px] text-muted">Σ {semWeightSum.toFixed(1)}%</div>
            </div>
            <div className="p-3">
              <div className="text-muted text-[10px] uppercase">Exams (S{selectedSemester?.number})</div>
              <div className="text-lg font-bold text-ink tabular-nums mt-0.5">
                {examDrafts.length}
              </div>
              <div className="text-[10px] text-ink">{examsWeight}% of Sem GPA</div>
            </div>
            <div className="p-3">
              <div className="text-muted text-[10px] uppercase">Activities (S{selectedSemester?.number})</div>
              <div className="text-lg font-bold text-ink tabular-nums mt-0.5">
                {activityDrafts.length}
              </div>
              <div className="text-[10px] text-ink">{activitiesWeight}% of Sem GPA</div>
            </div>
            <div className="p-3">
              <div className="text-muted text-[10px] uppercase">Active Formula</div>
              <div className="text-[11px] font-semibold text-ink mt-1 leading-snug">
                GPA = {examsWeight}%·E + {activitiesWeight}%·IA
              </div>
              <div className="text-[10px] text-muted mt-0.5">
                Pass ≥ {Number(passingGrade).toFixed(2)}/20
              </div>
            </div>
          </div>
        </section>

        {/* Section 1: Semesters per School Year + Weights */}
        <section className="border border-border-strong bg-surface p-5 sm:p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <span className="flex h-9 w-9 items-center justify-center border border-border-strong bg-rail text-ink">
                <Calendar className="h-4 w-4" strokeWidth={1.6} />
              </span>
              <div>
                <h3 className="font-headline text-base font-bold text-ink">
                  Semesters per School Year
                </h3>
                <p className="text-xs text-muted">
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
                className="border border-border-strong bg-surface px-3 py-1.5 text-xs font-semibold text-ink hover:bg-subtle transition-colors"
              >
                Even Split
              </button>
              <button
                type="button"
                onClick={handleAddSemester}
                className="inline-flex items-center gap-1 border border-[var(--btn-primary-bg)] bg-[var(--btn-primary-bg)] px-3 py-1.5 text-xs font-semibold text-[var(--btn-primary-ink)] hover:bg-[var(--btn-primary-hover)] transition-colors"
              >
                <Plus className="h-3.5 w-3.5" strokeWidth={2} />
                Add Semester
              </button>
              {dirtyYear && (
                <button
                  type="button"
                  onClick={handleSaveYearWeights}
                  disabled={saving}
                  className="inline-flex items-center gap-1 border border-border-strong bg-surface px-3 py-1.5 text-xs font-semibold text-ink hover:bg-subtle transition-colors"
                >
                  <Save className="h-3.5 w-3.5" strokeWidth={1.7} />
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
                    className={`border px-2.5 py-1 text-[11px] font-semibold transition-colors ${
                      isSelected
                        ? "border-[var(--btn-primary-bg)] bg-[var(--btn-primary-bg)] text-[var(--btn-primary-ink)]"
                        : "border-border-strong bg-surface text-ink hover:bg-subtle"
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
                    className="border border-hairline p-1.5 text-muted hover:border-border-strong hover:text-ink disabled:opacity-30 disabled:cursor-not-allowed"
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
                  className={`border px-4 py-2 text-xs sm:text-sm font-semibold transition-colors ${
                    sem.id === selectedSemester?.id
                      ? "border-[var(--btn-primary-bg)] bg-[var(--btn-primary-bg)] text-[var(--btn-primary-ink)]"
                      : "border-border-strong bg-surface text-ink hover:bg-subtle"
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
          <section className="border border-border-strong bg-surface p-5 sm:p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <span className="flex h-9 w-9 items-center justify-center border border-border-strong bg-rail text-ink">
                  <Scale className="h-4 w-4" strokeWidth={1.6} />
                </span>
                <div>
                  <h3 className="font-headline text-base font-bold text-ink">
                    Semester {selectedSemester.number} GPA Balance
                  </h3>
                  <p className="text-xs text-muted">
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
              <div className="border border-hairline bg-surface p-3.5 space-y-2">
                <label className="text-xs font-bold text-ink">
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
                  className="w-full border border-border-strong bg-surface px-3 py-1.5 font-mono tabular-nums text-sm font-bold text-ink outline-none"
                />
                <div className="text-[11px] text-muted">
                  Students below this GPA are flagged At-Risk.
                </div>
              </div>
            </div>
          </section>
        )}

        {/* Section 3: Exams & Sub-Exams */}
        {selectedSemester && (
          <section className="border border-border-strong bg-surface p-5 sm:p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <span className="flex h-9 w-9 items-center justify-center border border-border-strong bg-rail text-ink">
                  <BookOpen className="h-4 w-4" strokeWidth={1.6} />
                </span>
                <div>
                  <h3 className="font-headline text-base font-bold text-ink">
                    Exams per Semester ({examDrafts.length})
                  </h3>
                  <p className="text-xs text-muted">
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
                  className="border border-border-strong bg-surface px-3 py-1.5 text-xs font-semibold text-ink hover:bg-subtle transition-colors"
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
                className="flex-1 min-w-52 border border-border-strong bg-surface px-3.5 py-2 text-xs text-ink placeholder:text-muted outline-none"
              />
              <button
                type="button"
                onClick={handleAddExam}
                className="inline-flex items-center gap-1.5 border border-[var(--btn-primary-bg)] bg-[var(--btn-primary-bg)] px-4 py-2 text-xs font-semibold text-[var(--btn-primary-ink)] hover:bg-[var(--btn-primary-hover)] transition-colors"
              >
                <Plus className="h-4 w-4" strokeWidth={2} />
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
                    className="border border-border-strong bg-surface overflow-hidden"
                  >
                    <div className="p-4 space-y-3">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2 min-w-0 flex-1">
                          <span className="border border-border-strong bg-rail px-2.5 py-1 font-mono text-[11px] font-bold text-ink">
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
                            className="flex-1 min-w-32 border border-hairline bg-surface px-3 py-1.5 text-xs font-bold text-ink outline-none focus:border-border-strong"
                          />
                        </div>

                        <div className="flex items-center gap-2">
                          <div className="flex items-center gap-1 border border-border-strong bg-surface px-2 py-1">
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
                              className="w-14 bg-transparent text-right font-mono tabular-nums text-xs font-bold text-ink outline-none"
                            />
                            <span className="text-[11px] font-mono text-muted">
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
                            className="inline-flex items-center gap-1 border border-border-strong bg-surface px-2.5 py-1 text-[11px] font-semibold text-ink hover:bg-subtle"
                          >
                            <Layers className="h-3 w-3 text-ink" />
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
                            className="border border-hairline p-1.5 text-muted hover:border-border-strong hover:text-ink disabled:opacity-30 disabled:cursor-not-allowed"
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
                          className="flex-1 cursor-pointer"
                        />
                        <span className="text-[10px] font-mono tabular-nums text-muted w-24 text-right">
                          {round2(Math.max(0, 100 - othersSum - exam.weight)) > 0
                            ? `+${round2(100 - othersSum - exam.weight)}% free`
                            : "capped 100%"}
                        </span>
                      </div>
                    </div>

                    {/* Sub-Exams Drawer */}
                    {isOpen && (
                      <div className="border-t border-border-strong bg-rail p-4 space-y-3">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="text-[11px] font-mono font-semibold uppercase tracking-wider text-muted">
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
                              className="border border-border-strong bg-surface px-2.5 py-1 text-[11px] font-semibold text-ink hover:bg-subtle"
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
                                className="border border-hairline bg-surface p-3 space-y-2"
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
                                    className="flex-1 min-w-0 border border-hairline bg-surface px-2.5 py-1 text-xs font-semibold text-ink outline-none focus:border-border-strong"
                                  />
                                  <div className="flex items-center gap-1 text-[11px] font-mono text-muted shrink-0">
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
                                      className="w-11 border border-border-strong bg-surface px-1 py-0.5 text-center font-bold text-ink outline-none"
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
                                    className="border border-hairline p-1 text-muted hover:border-border-strong hover:text-ink disabled:opacity-30"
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
                                    className="flex-1 cursor-pointer"
                                  />
                                  <span className="font-mono tabular-nums text-[11px] font-bold text-ink w-12 text-right">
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
                            className="flex-1 min-w-44 border border-border-strong bg-surface px-3 py-1.5 text-xs text-ink placeholder:text-muted outline-none"
                          />
                          <button
                            type="button"
                            onClick={() => handleAddSubExam(exam.id)}
                            className="inline-flex items-center gap-1 border border-border-strong bg-surface px-3 py-1.5 text-xs font-semibold text-ink hover:bg-subtle"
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
          <section className="border border-border-strong bg-surface p-5 sm:p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <span className="flex h-9 w-9 items-center justify-center border border-border-strong bg-rail text-ink">
                  <Activity className="h-4 w-4" strokeWidth={1.6} />
                </span>
                <div>
                  <h3 className="font-headline text-base font-bold text-ink">
                    Integrated Activities ({activityDrafts.length})
                  </h3>
                  <p className="text-xs text-muted">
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
                  className="border border-border-strong bg-surface px-3 py-1.5 text-xs font-semibold text-ink hover:bg-subtle transition-colors"
                >
                  Even Split
                </button>
              </div>
            </div>

            {/* Add Existing or New Activity */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
              <div className="flex items-center gap-2 border border-hairline bg-rail p-2.5">
                <select
                  value={selectedActivityTypeId}
                  onChange={(e) => setSelectedActivityTypeId(e.target.value)}
                  className="flex-1 border border-border-strong bg-surface px-3 py-1.5 text-xs font-medium text-ink outline-none"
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
                  className="inline-flex items-center gap-1 border border-[var(--btn-primary-bg)] bg-[var(--btn-primary-bg)] px-3 py-1.5 text-xs font-semibold text-[var(--btn-primary-ink)] hover:bg-[var(--btn-primary-hover)] shrink-0"
                >
                  <Plus className="h-3.5 w-3.5" strokeWidth={2} />
                  Add
                </button>
              </div>

              <div className="flex flex-wrap items-center gap-2 border border-hairline bg-rail p-2.5">
                <input
                  type="text"
                  value={newActivityTypeName}
                  onChange={(e) => setNewActivityTypeName(e.target.value)}
                  placeholder="Or create custom (e.g. Homework)"
                  className="flex-1 min-w-36 border border-border-strong bg-surface px-3 py-1.5 text-xs text-ink placeholder:text-muted outline-none"
                />
                <label className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-ink cursor-pointer">
                  <input
                    type="checkbox"
                    checked={newActivityTypeInverse}
                    onChange={(e) => setNewActivityTypeInverse(e.target.checked)}
                  />
                  Inverse
                </label>
                <button
                  type="button"
                  onClick={handleCreateActivityType}
                  disabled={!newActivityTypeName.trim()}
                  className="inline-flex items-center gap-1 border border-border-strong bg-surface px-3 py-1.5 text-xs font-semibold text-ink hover:bg-subtle disabled:opacity-40"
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
                      className={`border px-2 py-1 text-[10px] font-bold font-mono ${
                        act.inverseScoring
                          ? "border-[var(--btn-primary-bg)] bg-[var(--btn-primary-bg)] text-[var(--btn-primary-ink)]"
                          : "border-border-strong bg-surface text-ink hover:bg-subtle"
                      }`}
                      title="Toggle Direct vs Inverse scoring"
                    >
                      {act.inverseScoring ? "− Inv" : "+ Dir"}
                    </button>

                    <div className="flex items-center gap-0.5 text-[11px] font-mono">
                      <span className="text-muted">/</span>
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
                        className="w-10 border border-border-strong bg-surface px-1 py-0.5 text-center font-bold text-ink outline-none"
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
                      className="border border-hairline p-1.5 text-muted hover:border-border-strong hover:text-ink"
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
                className="inline-flex items-center gap-2 border border-[var(--btn-primary-bg)] bg-[var(--btn-primary-bg)] px-6 py-2.5 text-xs font-semibold text-[var(--btn-primary-ink)] hover:bg-[var(--btn-primary-hover)] disabled:opacity-40"
              >
                <Save className="h-4 w-4" strokeWidth={1.7} />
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
            className="fixed inset-0 bg-black/50"
            onClick={() => setConflictModal(null)}
          />
          <div className="relative z-10 w-full max-w-md border border-border-strong bg-surface p-6 space-y-4">
            <div className="flex items-start gap-3">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center border border-border-strong bg-rail text-ink">
                <AlertTriangle className="h-5 w-5" strokeWidth={1.7} />
              </span>
              <div>
                <h3 className="font-headline text-base font-bold text-ink">
                  Grades Still Exist
                </h3>
                <p className="text-xs text-muted mt-1">
                  {conflictModal.message}
                </p>
              </div>
            </div>

            <p className="text-xs text-muted border border-hairline bg-rail p-3">
              To protect student records, deletion is blocked until those grades are removed. You can clear them and delete{" "}
              <strong className="text-ink">{conflictModal.label}</strong> now.
            </p>

            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setConflictModal(null)}
                className="border border-border-strong bg-surface px-4 py-2 text-xs font-semibold text-ink hover:bg-subtle"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={saving}
                onClick={handleClearAndRetryDelete}
                className="border border-[var(--btn-primary-bg)] bg-[var(--btn-primary-bg)] px-4 py-2 text-xs font-semibold text-[var(--btn-primary-ink)] hover:bg-[var(--btn-primary-hover)] disabled:opacity-40"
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
