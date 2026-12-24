import { Fragment, useState, useEffect, useMemo, useCallback } from "react";
import { useOutletContext, Link } from "react-router-dom";
import {
  Plus,
  Download,
  Search,
  Info,
  Trash2,
  Pencil,
  X,
  ChevronDown,
  ChevronUp,
  CheckCircle2,
  Save,
  RotateCcw,
  Settings,
  Archive,
  ArchiveRestore,
  ExternalLink,
  AlertTriangle,
} from "lucide-react";
import { api } from "../../services/api";
import { useClassData } from "../../context/ClassDataContext";

const EMPTY_STUDENT_FORM = {
  massarCode: "",
  familyName: "",
  name: "",
  gender: "MALE",
  birthDate: "",
  birthPlace: "",
  archived: false,
};

function fmtNum(val) {
  if (val === null || val === undefined || val === "") return "—";
  const n = Number(val);
  return Number.isNaN(n) ? "—" : n.toFixed(2);
}

export default function GradebookPage() {
  const outlet = useOutletContext() || {};
  const setHeaderActions = outlet.setHeaderActions;

  const {
    selectedYearId,
    selectedYearLabel,
    selectedClassId,
    selectedClass,
    selectedSemesterId,
    selectedSemester,
    students,
    grades,
    statistics,
    detailsLoading,
    addStudent,
    updateStudent,
    archiveStudent,
    deleteStudent,
    saveGradesBulk,
  } = useClassData();

  const [search, setSearch] = useState("");
  const [filterMode, setFilterMode] = useState("all");
  const [includeArchived, setIncludeArchived] = useState(false);
  const [formulaOpen, setFormulaOpen] = useState(false);

  // Scoped draft map: key = `${yearId}:${classId}:${semesterId}` -> { [`${studentId}:${assessmentId}`]: { value, absent, maxScore } }
  const scopeKey = `${selectedYearId || "none"}:${selectedClassId || "none"}:${selectedSemesterId || "none"}`;
  const [allDrafts, setAllDrafts] = useState({});
  const drafts = useMemo(() => allDrafts[scopeKey] || {}, [allDrafts, scopeKey]);
  const [saving, setSaving] = useState(false);
  const [exporting, setExporting] = useState(false);

  // Student add/edit modal
  const [modalOpen, setModalOpen] = useState(false);
  const [editingStudent, setEditingStudent] = useState(null);
  const [form, setForm] = useState(EMPTY_STUDENT_FORM);
  const [formError, setFormError] = useState(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState(null);
  const [toast, setToast] = useState(null);
  const [errorBanner, setErrorBanner] = useState(null);

  const notify = useCallback((msg, tone = "success") => {
    setToast({ msg, tone });
    setTimeout(() => setToast(null), 2600);
  }, []);

  const exams = useMemo(() => selectedSemester?.exams || [], [selectedSemester]);
  const activities = useMemo(
    () => selectedSemester?.activities || [],
    [selectedSemester],
  );

  // Index existing grades from DB by `${studentId}:${assessmentId}`
  const gradeMap = useMemo(() => {
    const map = {};
    for (const g of grades) {
      map[`${g.studentId}:${g.assessmentId}`] = g;
    }
    return map;
  }, [grades]);

  // Index backend-computed student results by studentId
  const resultMap = useMemo(() => {
    const map = {};
    for (const r of statistics?.rankings || []) {
      map[r.studentId] = r;
    }
    return map;
  }, [statistics]);

  const dirtyEntries = useMemo(() => Object.entries(drafts), [drafts]);
  const dirtyCount = dirtyEntries.length;

  const openAddModal = useCallback(() => {
    setEditingStudent(null);
    setForm(EMPTY_STUDENT_FORM);
    setFormError(null);
    setModalOpen(true);
  }, []);

  const openEditModal = (student) => {
    setEditingStudent(student);
    setForm({
      massarCode: student.massarCode || "",
      familyName: student.familyName || "",
      name: student.name || "",
      gender: student.gender || "MALE",
      birthDate: student.birthDate || "",
      birthPlace: student.birthPlace || "",
      archived: Boolean(student.archived),
    });
    setFormError(null);
    setModalOpen(true);
  };

  const handleExportXlsx = useCallback(async () => {
    if (!selectedClassId || !selectedSemesterId) return;
    setExporting(true);
    setErrorBanner(null);
    try {
      const filename = await api.downloadExportExcel(
        selectedClassId,
        selectedSemesterId,
        selectedYearId,
      );
      notify(`Exported Massar workbook: ${filename}`);
    } catch (err) {
      setErrorBanner(err.message);
    } finally {
      setExporting(false);
    }
  }, [selectedClassId, selectedSemesterId, selectedYearId, notify]);

  const handleSaveGrades = useCallback(async () => {
    if (dirtyCount === 0) return;
    setErrorBanner(null);
    const payload = [];

    for (const [key, draft] of dirtyEntries) {
      const [studentIdStr, assessmentIdStr] = key.split(":");
      const studentId = Number(studentIdStr);
      const assessmentId = Number(assessmentIdStr);
      const maxAllowed = Math.min(Number(draft.maxScore) || 20, 20);

      if (draft.absent) {
        payload.push({
          studentId,
          assessmentId,
          value: 0,
          absent: true,
          clear: false,
        });
      } else if (
        draft.value === "" ||
        draft.value === null ||
        draft.value === undefined
      ) {
        payload.push({ studentId, assessmentId, clear: true });
      } else {
        const num = Number(draft.value);
        if (Number.isNaN(num) || num < 0 || num > maxAllowed) {
          setErrorBanner(
            `Invalid score "${draft.value}": must be between 0 and ${maxAllowed}.`,
          );
          return;
        }
        payload.push({
          studentId,
          assessmentId,
          value: num,
          absent: false,
          clear: false,
        });
      }
    }

    setSaving(true);
    try {
      await saveGradesBulk(payload);
      setAllDrafts((prev) => {
        const next = { ...prev };
        delete next[scopeKey];
        return next;
      });
      notify(`Saved ${payload.length} grade change(s). Results recalculated.`);
    } catch (err) {
      setErrorBanner(err.message);
    } finally {
      setSaving(false);
    }
  }, [dirtyCount, dirtyEntries, saveGradesBulk, scopeKey, notify]);

  const handleDiscardDrafts = useCallback(() => {
    setAllDrafts((prev) => {
      const next = { ...prev };
      delete next[scopeKey];
      return next;
    });
    setErrorBanner(null);
    notify("Discarded unsaved edits.");
  }, [scopeKey, notify]);

  // Inject sharp top-bar action buttons matching image_light.jpg
  useEffect(() => {
    if (!setHeaderActions) return;
    setHeaderActions(
      <div className="flex items-center gap-2">
        {/* <Link
          to="/semesters"
          className="hidden md:inline-flex items-center gap-1.5 border border-border-strong bg-surface px-3.5 py-2 text-[12px] font-semibold text-ink hover:bg-subtle transition-colors"
        >
          <Settings className="h-3.5 w-3.5" strokeWidth={1.7} />
          Semesters
        </Link>*/}
        <button
          type="button"
          onClick={handleExportXlsx}
          disabled={exporting || !selectedClassId || !selectedSemesterId}
          className="hidden sm:inline-flex items-center gap-1.5 border border-border-strong bg-surface px-3.5 py-2 text-[12px] font-semibold text-ink hover:bg-subtle transition-colors disabled:opacity-40"
        >
          <Download className="h-3.5 w-3.5" strokeWidth={1.7} />
          {exporting ? "Exporting..." : "Export .xlsx"}
        </button>
        <button
          type="button"
          onClick={openAddModal}
          disabled={!selectedClassId}
          className="inline-flex items-center gap-1.5 border border-[var(--btn-primary-bg)] bg-[var(--btn-primary-bg)] px-4 py-2 text-[12px] font-semibold text-[var(--btn-primary-ink)] hover:bg-[var(--btn-primary-hover)] transition-colors disabled:opacity-40"
        >
          <Plus className="h-3.5 w-3.5" strokeWidth={2} />
          Add Student
        </button>
      </div>,
    );
    return () => setHeaderActions(null);
  }, [
    setHeaderActions,
    handleExportXlsx,
    exporting,
    selectedClassId,
    selectedSemesterId,
    openAddModal,
  ]);

  const getCellValue = (studentId, assessmentId) => {
    const key = `${studentId}:${assessmentId}`;
    if (drafts[key] !== undefined) return drafts[key].value;
    const existing = gradeMap[key];
    if (!existing || existing.absent) return "";
    return existing.value ?? "";
  };

  const getCellAbsent = (studentId, assessmentId) => {
    const key = `${studentId}:${assessmentId}`;
    if (drafts[key] !== undefined) return Boolean(drafts[key].absent);
    return Boolean(gradeMap[key]?.absent);
  };

  const isCellDirty = (studentId, assessmentId) =>
    Boolean(drafts[`${studentId}:${assessmentId}`]);

  const updateCell = (
    studentId,
    assessmentId,
    value,
    maxScore,
    absent = false,
  ) => {
    const key = `${studentId}:${assessmentId}`;
    setAllDrafts((prev) => ({
      ...prev,
      [scopeKey]: {
        ...(prev[scopeKey] || {}),
        [key]: { value, absent, maxScore },
      },
    }));
  };

  const toggleCellAbsent = (studentId, assessmentId, maxScore) => {
    const currentlyAbsent = getCellAbsent(studentId, assessmentId);
    const currentVal = getCellValue(studentId, assessmentId);
    updateCell(
      studentId,
      assessmentId,
      currentlyAbsent ? currentVal : "0",
      maxScore,
      !currentlyAbsent,
    );
  };

  const handleModalSubmit = async (e) => {
    e.preventDefault();
    setFormError(null);
    if (!selectedClassId) return;
    try {
      const payload = {
        massarCode: form.massarCode.trim().toUpperCase(),
        familyName: form.familyName.trim(),
        name: form.name.trim(),
        gender: form.gender || null,
        birthDate: form.birthDate || null,
        birthPlace: form.birthPlace.trim() || null,
        archived: editingStudent ? Boolean(editingStudent.archived) : false,
        classId: selectedClassId,
        schoolYearId: selectedYearId,
      };
      if (editingStudent) {
        await updateStudent(editingStudent.id, payload);
        notify(`Updated ${payload.familyName} ${payload.name}.`);
      } else {
        await addStudent(payload);
        notify(`Added ${payload.familyName} ${payload.name}.`);
      }
      setModalOpen(false);
    } catch (err) {
      setFormError(err.message);
    }
  };

  const handleDeleteClick = async (studentId) => {
    if (confirmDeleteId === studentId) {
      try {
        await deleteStudent(studentId);
        setConfirmDeleteId(null);
        notify("Student deleted.");
      } catch (err) {
        setErrorBanner(err.message);
      }
    } else {
      setConfirmDeleteId(studentId);
      setTimeout(
        () => setConfirmDeleteId((prev) => (prev === studentId ? null : prev)),
        3000,
      );
    }
  };

  const handleArchiveToggle = async (student) => {
    try {
      await archiveStudent(student.id, !student.archived);
      notify(
        student.archived
          ? `Restored ${student.familyName} ${student.name}.`
          : `Archived ${student.familyName} ${student.name}.`,
      );
    } catch (err) {
      setErrorBanner(err.message);
    }
  };

  const filteredStudents = useMemo(() => {
    const q = search.trim().toLowerCase();
    return students.filter((s) => {
      if (!includeArchived && s.archived) return false;
      const res = resultMap[s.id];
      if (filterMode === "at-risk" && (!res || res.passed)) return false;
      if (filterMode === "honor" && (!res || Number(res.gpa) < 19)) return false;
      if (!q) return true;
      const full = `${s.familyName} ${s.name}`.toLowerCase();
      return (
        full.includes(q) || (s.massarCode || "").toLowerCase().includes(q)
      );
    });
  }, [students, includeArchived, filterMode, search, resultMap]);

  if (!selectedClass) {
    return (
      <div className="min-h-[calc(100vh-84px)] bg-canvas px-4 sm:px-7 py-12">
        <div className="mx-auto max-w-lg border border-border-strong bg-surface p-8 text-center space-y-4">
          <h2 className="font-headline text-lg font-bold text-ink">
            No Class Selected
          </h2>
          <p className="text-xs text-muted">
            {selectedYearLabel
              ? `No classes found for school year ${selectedYearLabel}. Import a Massar `
              : "Import a Massar "}
            <span className="font-mono">ListEleve*.xlsx</span> workbook or create a class in Profile settings to start entering grades.
          </p>
          <div className="flex justify-center gap-2">
            <Link
              to="/import-export"
              className="border border-[var(--btn-primary-bg)] bg-[var(--btn-primary-bg)] px-5 py-2 text-xs font-semibold text-[var(--btn-primary-ink)]"
            >
              Import Massar Excel
            </Link>
            <Link
              to="/profile"
              className="border border-border-strong bg-surface px-4 py-2 text-xs font-semibold text-ink hover:bg-subtle"
            >
              Create Class
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const activeTotalCount = students.filter(
    (s) => includeArchived || !s.archived,
  ).length;
  const honorCount = (statistics?.rankings || []).filter(
    (r) => Number(r.gpa) >= 19,
  ).length;
  const totalExamColumns = exams.reduce(
    (acc, ex) => acc + Math.max(ex.subExams?.length || 1, 1) + 1,
    0,
  );
  const totalColSpan = 1 + totalExamColumns + activities.length + 1;

  const renderScoreCell = (studentId, assessmentId, maxScore) => {
    const abs = getCellAbsent(studentId, assessmentId);
    const dirty = isCellDirty(studentId, assessmentId);
    const val = getCellValue(studentId, assessmentId);

    return (
      <td
        key={`c-${studentId}-${assessmentId}`}
        className={`group/cell relative border border-hairline px-1 py-1 text-center align-middle ${
          dirty ? "bg-subtle" : "bg-surface"
        }`}
      >
        {abs ? (
          <button
            type="button"
            onClick={() => toggleCellAbsent(studentId, assessmentId, maxScore)}
            className="w-full py-1.5 font-mono text-[11px] font-medium text-ink hover:underline transition-colors"
            title="Click to clear ABS"
          >
            ABS
          </button>
        ) : (
          <div className="relative flex items-center justify-center">
            <input
              type="number"
              step="0.25"
              min="0"
              max={maxScore}
              value={val}
              placeholder="—"
              onChange={(e) =>
                updateCell(studentId, assessmentId, e.target.value, maxScore, false)
              }
              className={`ledger-number-input w-14 py-1 text-center text-[12px] font-mono tabular-nums ${
                dirty ? "font-bold text-ink underline" : "text-ink"
              }`}
            />
            <button
              type="button"
              onClick={() => toggleCellAbsent(studentId, assessmentId, maxScore)}
              className="opacity-0 group-hover/cell:opacity-100 focus:opacity-100 absolute -top-0.5 right-0 px-0.5 font-mono text-[8px] uppercase text-muted hover:text-ink transition-opacity"
              title="Mark absent"
              tabIndex={-1}
            >
              ABS
            </button>
          </div>
        )}
      </td>
    );
  };

  return (
    <div className="min-h-[calc(100vh-84px)] bg-canvas px-4 sm:px-7 py-5">
      <div className="mx-auto max-w-full space-y-4">
        {toast && (
          <div className="fixed bottom-5 right-5 z-50 flex items-center gap-2 border border-border-strong bg-surface px-4 py-2.5 text-xs font-semibold text-ink">
            <CheckCircle2 className="h-3.5 w-3.5 text-ink" />
            {toast.msg}
          </div>
        )}

        {errorBanner && (
          <div className="border border-border-strong bg-surface px-4 py-2.5 text-xs font-semibold text-ink flex items-center justify-between gap-3">
            <span className="inline-flex items-center gap-2">
              <AlertTriangle className="h-4 w-4 shrink-0" />
              {errorBanner}
            </span>
            <button type="button" onClick={() => setErrorBanner(null)}>
              <X className="h-4 w-4" />
            </button>
          </div>
        )}

        {/* Inline Telemetry Strip (matching image_light.jpg) */}
        <section
          aria-label="Class telemetry summary"
          className="border border-border-strong bg-surface px-4 py-2.5 flex flex-wrap items-center justify-between gap-y-2 text-[12px] text-muted"
        >
          <div className="flex flex-wrap items-center divide-x divide-hairline">
            <div className="pr-4">
              Class Avg:{" "}
              <strong className="font-mono tabular-nums text-ink">
                {fmtNum(statistics?.classAverage)} / 20
              </strong>
            </div>
            <div className="px-4">
              Pass Rate:{" "}
              <strong className="font-mono tabular-nums text-ink">
                {fmtNum(statistics?.passRate)}%
              </strong>
            </div>
            <div className="px-4">
              <strong className="font-mono tabular-nums text-ink">
                {statistics?.totalActiveStudents ?? 0}
              </strong>{" "}
              Active Students
            </div>
            <div className="px-4">
              Exams:{" "}
              <strong className="font-mono tabular-nums text-ink">
                {exams.length} ({Number(selectedSemester?.examsWeight ?? 50).toFixed(0)}%)
              </strong>
            </div>
            <div className="px-4">
              Activities:{" "}
              <strong className="font-mono tabular-nums text-ink">
                {activities.length} ({Number(selectedSemester?.activitiesWeight ?? 50).toFixed(0)}%)
              </strong>
            </div>
            <div className="pl-4">
              At-Risk:{" "}
              <strong className="font-mono tabular-nums text-ink">
                {statistics?.failedCount ?? 0}
              </strong>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setFormulaOpen((v) => !v)}
            className="inline-flex items-center gap-1 text-[11px] font-mono uppercase tracking-wider text-muted hover:text-ink"
          >
            <Info className="h-3 w-3" />
            Formula
            {formulaOpen ? (
              <ChevronUp className="h-3 w-3" />
            ) : (
              <ChevronDown className="h-3 w-3" />
            )}
          </button>
        </section>

        {/* Collapsible Formula Drawer */}
        {formulaOpen && (
          <div className="border border-hairline bg-rail px-4 py-3 font-mono text-[11px] text-muted space-y-1">
            <div>
              ET_i = clamp(Σ (subScore / maxScore × 20 × subWeight%), 0, 20)
            </div>
            <div>
              ExamsAgg = Σ (ET_i × examWeight%) →{" "}
              {exams
                .map((e) => `${e.title || `E${e.number}`}: ${e.weight}%`)
                .join(" · ")}
            </div>
            <div>
              IAT = Σ (normalized / max × 20 × actWeight%) →{" "}
              {activities
                .map((a) => `${a.activityTypeName}: ${a.weight}%`)
                .join(" · ")}
            </div>
            <div className="font-semibold text-ink underline underline-offset-2">
              TOTAL = clamp(ExamsAgg × {selectedSemester?.examsWeight ?? 50}% +
              IAT × {selectedSemester?.activitiesWeight ?? 50}%, 0, 20)
            </div>
          </div>
        )}

        {/* Unsaved Draft Action Bar */}
        {dirtyCount > 0 && (
          <div className="sticky top-[84px] z-20 border border-border-strong border-l-[3px] border-l-ink bg-surface px-4 py-2.5 flex flex-wrap items-center justify-between gap-3">
            <span className="text-xs font-semibold text-ink">
              <span className="font-mono tabular-nums font-bold text-ink underline">{dirtyCount}</span>{" "}
              unsaved cell edit{dirtyCount !== 1 ? "s" : ""} — save to persist &amp; recalculate totals.
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleDiscardDrafts}
                className="inline-flex items-center gap-1 border border-border-strong bg-surface px-3 py-1.5 text-xs font-semibold text-ink hover:bg-subtle"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Discard
              </button>
              <button
                type="button"
                onClick={handleSaveGrades}
                disabled={saving}
                className="inline-flex items-center gap-1.5 border border-[var(--btn-primary-bg)] bg-[var(--btn-primary-bg)] px-4 py-1.5 text-xs font-semibold text-[var(--btn-primary-ink)] hover:bg-[var(--btn-primary-hover)] disabled:opacity-50"
              >
                <Save className="h-3.5 w-3.5" />
                {saving ? "Saving..." : `Save Grades (${dirtyCount})`}
              </button>
            </div>
          </div>
        )}

        {/* Filter & Search Row (matching image_light.jpg) */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-4">
            <div className="relative w-full sm:w-64">
              <Search className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search student or Massar ID..."
                className="w-full border border-border-strong bg-surface pl-8 pr-3 py-1.5 text-[12px] text-ink placeholder:text-muted focus:outline-none focus:border-ink"
              />
            </div>
            <label className="inline-flex items-center gap-2 text-[12px] font-medium text-ink cursor-pointer select-none">
              <input
                type="checkbox"
                checked={includeArchived}
                onChange={(e) => setIncludeArchived(e.target.checked)}
              />
              Show archived
            </label>
          </div>

          <div className="flex items-center gap-1.5">
            {[
              { id: "all", label: `ALL (${activeTotalCount})` },
              { id: "at-risk", label: `AT-RISK (${statistics?.failedCount ?? 0})` },
              { id: "honor", label: `≥ 19 (${honorCount})` },
            ].map((btn) => (
              <button
                key={btn.id}
                type="button"
                onClick={() => setFilterMode(btn.id)}
                className={`border px-3 py-1.5 font-mono text-[11px] font-semibold tracking-wide transition-colors ${
                  filterMode === btn.id
                    ? "border-[var(--btn-primary-bg)] bg-[var(--btn-primary-bg)] text-[var(--btn-primary-ink)]"
                    : "border-border-strong bg-surface text-ink hover:bg-subtle"
                }`}
              >
                {btn.label}
              </button>
            ))}
          </div>
        </div>

        {/* Crisp Spreadsheet Ledger Table */}
        <section className="border border-border-strong bg-surface overflow-x-auto">
          <table className="w-full border-collapse text-[12px]">
            <thead className="bg-rail text-ink">
              {/* Group Header Row */}
              <tr>
                <th
                  rowSpan={2}
                  className="sticky left-0 z-10 bg-rail border border-hairline border-b-border-strong px-3.5 py-2.5 text-left text-[11px] font-bold uppercase tracking-wider min-w-[210px]"
                >
                  Student
                </th>

                {exams.map((exam) => {
                  const colSpan = Math.max(exam.subExams?.length || 1, 1) + 1;
                  return (
                    <th
                      key={`grp-ex-${exam.id}`}
                      colSpan={colSpan}
                      className="border border-hairline border-b-[2px] border-b-ink px-2 py-2 text-center text-[11px] font-bold uppercase tracking-wide whitespace-nowrap"
                    >
                      {exam.title || `Exam ${exam.number}`} ({Number(exam.weight).toFixed(0)}%)
                    </th>
                  );
                })}

                {activities.length > 0 && (
                  <th
                    colSpan={activities.length}
                    className="border border-hairline border-b-[2px] border-b-ink px-2 py-2 text-center text-[11px] font-bold uppercase tracking-wide whitespace-nowrap"
                  >
                    Integrated Activities ({Number(selectedSemester?.activitiesWeight ?? 50).toFixed(0)}%)
                  </th>
                )}

                <th
                  rowSpan={2}
                  className="border border-hairline border-b-border-strong px-3 py-2 text-center text-[11px] font-bold uppercase tracking-wide whitespace-nowrap"
                >
                  <div>Total</div>
                  <div className="font-mono text-[10px] font-normal text-muted">
                    /20
                  </div>
                </th>
              </tr>

              {/* Sub-Column Header Row */}
              <tr>
                {exams.map((exam) => (
                  <Fragment key={`subhdr-${exam.id}`}>
                    {exam.subExams && exam.subExams.length > 0 ? (
                      exam.subExams.map((sub) => (
                        <th
                          key={`sh-${sub.id}`}
                          className="border border-hairline border-b-border-strong px-2 py-2 text-center font-medium leading-tight whitespace-nowrap"
                        >
                          <div className="text-[11px] font-semibold text-ink">
                            {sub.title}
                          </div>
                          <div className="font-mono text-[10px] text-muted">
                            /{Number(sub.maxScore).toFixed(0)}
                          </div>
                        </th>
                      ))
                    ) : (
                      <th className="border border-hairline border-b-border-strong px-2 py-2 text-center font-medium leading-tight">
                        <div className="text-[11px] font-semibold">Score</div>
                        <div className="font-mono text-[10px] text-muted">/20</div>
                      </th>
                    )}
                    <th className="border border-hairline border-b-border-strong bg-surface px-2.5 py-2 text-center text-[11px] font-bold text-ink">
                      ET
                    </th>
                  </Fragment>
                ))}

                {activities.map((act) => (
                  <th
                    key={`ah-${act.id}`}
                    className="border border-hairline border-b-border-strong px-2 py-2 text-center font-medium leading-tight whitespace-nowrap"
                  >
                    <div className="text-[11px] font-semibold text-ink">
                      {act.activityTypeName}
                    </div>
                    <div className="font-mono text-[10px] text-muted">
                      /{Number(act.maxScore).toFixed(0)}
                    </div>
                  </th>
                ))}
              </tr>
            </thead>

            <tbody>
              {detailsLoading && students.length === 0 ? (
                <tr>
                  <td
                    colSpan={totalColSpan}
                    className="border border-hairline px-4 py-12 text-center text-xs text-muted"
                  >
                    Loading gradebook...
                  </td>
                </tr>
              ) : filteredStudents.length === 0 ? (
                <tr>
                  <td
                    colSpan={totalColSpan}
                    className="border border-hairline px-4 py-12 text-center text-xs text-muted"
                  >
                    No students match the current filter.
                  </td>
                </tr>
              ) : (
                filteredStudents.map((s, rowIdx) => {
                  const res = resultMap[s.id];
                  const gpaNum = res ? Number(res.gpa) : 0;
                  const showAccentTotal = Boolean(res && gpaNum > 0);
                  const displayRank = res?.rank ? `#${res.rank}` : `#${rowIdx + 1}`;

                  return (
                    <tr
                      key={s.id}
                      className={`group/row hover:bg-rail/70 transition-colors ${
                        s.archived ? "opacity-60" : ""
                      }`}
                    >
                      {/* Sticky Student Column (RTL name + LTR Massar ID · #rank + hover actions) */}
                      <td className="sticky left-0 z-10 bg-surface group-hover/row:bg-rail border border-hairline px-3.5 py-2.5 align-middle">
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0 flex-1">
                            <Link
                              to={`/students/${s.id}`}
                              dir="auto"
                              className="block truncate text-[13px] font-semibold text-ink hover:underline transition-colors leading-snug"
                            >
                              {s.familyName} {s.name}
                            </Link>
                            <div
                              dir="ltr"
                              className="font-mono tabular-nums text-[10.5px] text-muted mt-0.5 flex items-center gap-1.5"
                            >
                              <span>
                                {s.massarCode} · {displayRank}
                              </span>
                              {s.archived && (
                                <span className="border border-hairline px-1 text-[9px] uppercase">
                                  Archived
                                </span>
                              )}
                            </div>
                          </div>

                          {/* Subtle hover actions keeping ledger pristine at rest */}
                          <div className="opacity-0 group-hover/row:opacity-100 focus-within:opacity-100 flex items-center gap-0.5 shrink-0 transition-opacity pt-0.5">
                            <Link
                              to={`/students/${s.id}`}
                              className="p-1 text-muted hover:text-ink"
                              title="View profile"
                            >
                              <ExternalLink className="h-3 w-3" />
                            </Link>
                            <button
                              type="button"
                              onClick={() => openEditModal(s)}
                              className="p-1 text-muted hover:text-ink"
                              title="Edit student"
                            >
                              <Pencil className="h-3 w-3" />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleArchiveToggle(s)}
                              className="p-1 text-muted hover:text-ink"
                              title={s.archived ? "Restore student" : "Archive student"}
                            >
                              {s.archived ? (
                                <ArchiveRestore className="h-3 w-3" />
                              ) : (
                                <Archive className="h-3 w-3" />
                              )}
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDeleteClick(s.id)}
                              className={`p-1 font-mono text-[9px] font-bold ${
                                confirmDeleteId === s.id
                                  ? "border border-border-strong bg-[var(--btn-primary-bg)] text-[var(--btn-primary-ink)] px-1"
                                  : "text-muted hover:text-ink"
                              }`}
                              title="Delete student"
                            >
                              {confirmDeleteId === s.id ? (
                                "YES?"
                              ) : (
                                <Trash2 className="h-3 w-3" />
                              )}
                            </button>
                          </div>
                        </div>
                      </td>

                      {/* Dynamic Exam & Sub-Exam Cells */}
                      {exams.map((exam) => {
                        const exBreakdown = res?.examBreakdowns?.find(
                          (b) => b.examId === exam.id,
                        );
                        const subList = exam.subExams || [];
                        return (
                          <Fragment key={`row-${s.id}-ex-${exam.id}`}>
                            {subList.length > 0
                              ? subList.map((sub) =>
                                  renderScoreCell(s.id, sub.id, sub.maxScore),
                                )
                              : renderScoreCell(s.id, exam.id, 20)}
                            <td className="border border-hairline bg-surface px-2.5 py-2 text-center font-mono tabular-nums text-[12px] font-bold text-ink">
                              {fmtNum(exBreakdown?.examTotal)}
                            </td>
                          </Fragment>
                        );
                      })}

                      {/* Dynamic Integrated Activity Cells */}
                      {activities.map((act) =>
                        renderScoreCell(s.id, act.id, act.maxScore),
                      )}

                      {/* Computed Semester Total /20 (bold monochrome ink, no pill fill) */}
                      <td
                        className={`border border-hairline px-3 py-2 text-center font-mono tabular-nums text-[12.5px] font-bold ${
                          showAccentTotal ? "text-ink" : "text-muted"
                        }`}
                      >
                        {fmtNum(res?.gpa)}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </section>
      </div>

      {/* Sharp Add / Edit Student Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="fixed inset-0 bg-black/50"
            onClick={() => setModalOpen(false)}
          />
          <form
            onSubmit={handleModalSubmit}
            className="relative z-10 w-full max-w-lg border border-border-strong bg-surface p-6 space-y-4"
          >
            <div className="flex items-center justify-between border-b border-hairline pb-3">
              <h3 className="font-headline text-base font-bold text-ink">
                {editingStudent
                  ? "Edit Student"
                  : `Add Student — ${selectedClass.name}`}
              </h3>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="border border-hairline p-1 text-muted hover:text-ink hover:border-border-strong"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {formError && (
              <div className="border border-border-strong border-l-[3px] border-l-ink bg-rail px-3 py-2 text-xs font-semibold text-ink">
                {formError}
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1">
                <label className="text-[11px] font-semibold uppercase tracking-wider text-muted">
                  Massar Code *
                </label>
                <input
                  type="text"
                  required
                  value={form.massarCode}
                  onChange={(e) =>
                    setForm({ ...form, massarCode: e.target.value.toUpperCase() })
                  }
                  placeholder="M134092811"
                  className="w-full border border-border-strong bg-surface px-3 py-2 font-mono text-xs text-ink outline-none focus:border-ink"
                />
              </div>
              <div className="space-y-1">
                <label className="text-[11px] font-semibold uppercase tracking-wider text-muted">
                  Gender
                </label>
                <select
                  value={form.gender}
                  onChange={(e) => setForm({ ...form, gender: e.target.value })}
                  className="w-full border border-border-strong bg-surface px-3 py-2 text-xs text-ink outline-none focus:border-ink"
                >
                  <option value="MALE">Male</option>
                  <option value="FEMALE">Female</option>
                </select>
              </div>
              <div className="space-y-1">
                <label className="text-[11px] font-semibold uppercase tracking-wider text-muted">
                  Family Name *
                </label>
                <input
                  type="text"
                  required
                  value={form.familyName}
                  onChange={(e) =>
                    setForm({ ...form, familyName: e.target.value })
                  }
                  placeholder="El Amrani"
                  className="w-full border border-border-strong bg-surface px-3 py-2 text-xs text-ink outline-none focus:border-ink"
                />
              </div>
              <div className="space-y-1">
                <label className="text-[11px] font-semibold uppercase tracking-wider text-muted">
                  First Name *
                </label>
                <input
                  type="text"
                  required
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  placeholder="Youssef"
                  className="w-full border border-border-strong bg-surface px-3 py-2 text-xs text-ink outline-none focus:border-ink"
                />
              </div>
              <div className="space-y-1">
                <label className="text-[11px] font-semibold uppercase tracking-wider text-muted">
                  Birth Date
                </label>
                <input
                  type="date"
                  value={form.birthDate}
                  onChange={(e) =>
                    setForm({ ...form, birthDate: e.target.value })
                  }
                  className="w-full border border-border-strong bg-surface px-3 py-2 text-xs text-ink outline-none focus:border-ink"
                />
              </div>
              <div className="space-y-1">
                <label className="text-[11px] font-semibold uppercase tracking-wider text-muted">
                  Birth Place
                </label>
                <input
                  type="text"
                  value={form.birthPlace}
                  onChange={(e) =>
                    setForm({ ...form, birthPlace: e.target.value })
                  }
                  placeholder="Casablanca"
                  className="w-full border border-border-strong bg-surface px-3 py-2 text-xs text-ink outline-none focus:border-ink"
                />
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2 border-t border-hairline">
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="border border-border-strong bg-surface px-4 py-2 text-xs font-semibold text-ink hover:bg-subtle"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="border border-[var(--btn-primary-bg)] bg-[var(--btn-primary-bg)] px-5 py-2 text-xs font-semibold text-[var(--btn-primary-ink)] hover:bg-[var(--btn-primary-hover)]"
              >
                {editingStudent ? "Save Changes" : "Add Student"}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
