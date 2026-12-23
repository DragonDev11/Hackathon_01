import { useState, useEffect, useMemo, useRef, useCallback } from "react";
import { useOutletContext, useNavigate } from "react-router-dom";
import {
  UploadCloud,
  Download,
  FileSpreadsheet,
  CheckCircle2,
  AlertTriangle,
  XCircle,
  Pencil,
  Check,
  X,
  ArrowRight,
  Database,
  Loader2,
  Building2,
} from "lucide-react";
import { api } from "../../services/api";
import { useClassData } from "../../context/ClassDataContext";

const MASSAR_REGEX = /^[A-Z]\d{9}$/;

export default function ImportExportPage() {
  const outlet = useOutletContext() || {};
  const setHeaderActions = outlet.setHeaderActions;

  const {
    classes,
    semesters,
    selectedClassId,
    selectedSemesterId,
    refreshAll,
  } = useClassData();

  const navigate = useNavigate();
  const fileInputRef = useRef(null);

  const [mode, setMode] = useState("import"); // "import" | "export"
  const [dragging, setDragging] = useState(false);

  // Import state (parsed payload from Python ExcelSystem parser via Spring Boot)
  const [parsing, setParsing] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [parsedPayload, setParsedPayload] = useState(null);
  const [activeSheetIdx, setActiveSheetIdx] = useState(0);
  const [statusFilter, setStatusFilter] = useState("all");
  const [skipDuplicates, setSkipDuplicates] = useState(true);
  const [editingIdx, setEditingIdx] = useState(null);
  const [editDraft, setEditDraft] = useState(null);
  const [banner, setBanner] = useState(null);

  // Export state
  const [exportClassId, setExportClassId] = useState(selectedClassId || "");
  const [exportSemId, setExportSemId] = useState(selectedSemesterId || "");
  const [exporting, setExporting] = useState(false);
  const [exportStats, setExportStats] = useState(null);

  const exportSemesterObj = useMemo(
    () => semesters.find((s) => Number(s.id) === Number(exportSemId)) || null,
    [semesters, exportSemId],
  );

  useEffect(() => {
    if (
      classes.length > 0 &&
      (!exportClassId || !classes.some((c) => Number(c.id) === Number(exportClassId)))
    ) {
      setExportClassId(selectedClassId || classes[0].id);
    }
  }, [classes, selectedClassId, exportClassId]);

  useEffect(() => {
    if (
      semesters.length > 0 &&
      (!exportSemId || !semesters.some((s) => Number(s.id) === Number(exportSemId)))
    ) {
      setExportSemId(selectedSemesterId || semesters[0].id);
    }
  }, [semesters, selectedSemesterId, exportSemId]);

  useEffect(() => {
    if (mode !== "export" || !exportClassId || !exportSemId) {
      setExportStats(null);
      return;
    }
    let cancelled = false;
    api
      .getClassStatistics(exportClassId, exportSemId)
      .then((data) => {
        if (!cancelled) setExportStats(data);
      })
      .catch(() => {
        if (!cancelled) setExportStats(null);
      });
    return () => {
      cancelled = true;
    };
  }, [mode, exportClassId, exportSemId]);

  const handleExportMassar = useCallback(async () => {
    const clsId = exportClassId || selectedClassId;
    const semId = exportSemId || selectedSemesterId;
    if (!clsId || !semId) {
      setBanner({
        type: "error",
        text: "Select a class and semester before exporting.",
      });
      return;
    }
    setExporting(true);
    setBanner(null);
    try {
      const filename = await api.downloadExportExcel(clsId, semId);
      setBanner({
        type: "success",
        text: `Exported Massar-compatible workbook "${filename}" (NotesCC RTL + hidden Data sheet).`,
      });
    } catch (err) {
      setBanner({ type: "error", text: err.message });
    } finally {
      setExporting(false);
    }
  }, [exportClassId, exportSemId, selectedClassId, selectedSemesterId]);

  useEffect(() => {
    if (!setHeaderActions) return;
    setHeaderActions(
      <button
        type="button"
        onClick={handleExportMassar}
        disabled={exporting || !classes.length || !semesters.length}
        className="inline-flex items-center gap-1.5 rounded-2xl bg-light-primary px-3.5 py-2 text-xs font-semibold text-light-on-primary hover:bg-light-primary-container transition-colors shadow-sm disabled:opacity-40"
      >
        <Download className="h-4 w-4" />
        {exporting ? "Exporting..." : "Export Massar .xlsx"}
      </button>,
    );
    return () => setHeaderActions(null);
  }, [setHeaderActions, handleExportMassar, exporting, classes.length, semesters.length]);

  const handleUploadFile = async (file) => {
    if (!file) return;
    setParsing(true);
    setBanner(null);
    setEditingIdx(null);
    setEditDraft(null);
    try {
      const result = await api.previewExcelImport(file);
      setParsedPayload(result);
      setActiveSheetIdx(0);
      setStatusFilter("all");
      setMode("import");
      setBanner({
        type: "info",
        text: `Parsed "${result.sourceFile || file.name}" using Python ExcelSystem: ${result.classes?.length || 0} class(es), ${result.totalStudents || 0} student(s), ${result.totalIssues || 0} issue(s). Review below and confirm to save to PostgreSQL.`,
      });
    } catch (err) {
      setBanner({ type: "error", text: err.message });
    } finally {
      setParsing(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  };

  const activeClassObj = parsedPayload?.classes?.[activeSheetIdx] || null;

  const evaluatedRows = useMemo(() => {
    const rows = activeClassObj?.students || [];
    return rows.map((s, idx) => {
      const code = (s.massarCode || "").trim().toUpperCase();
      const errors = [];
      if (!MASSAR_REGEX.test(code)) errors.push("Invalid Massar code");
      if (!s.familyName?.trim()) errors.push("Missing family name");
      if (!s.firstName?.trim()) errors.push("Missing first name");
      let status = "valid";
      if (errors.length > 0) status = "error";
      else if (s.alreadyExists) status = "duplicate";
      return { ...s, _idx: idx, status, errors };
    });
  }, [activeClassObj]);

  const totalCounts = useMemo(() => {
    if (!parsedPayload?.classes) {
      return { classes: 0, students: 0, valid: 0, duplicates: 0, issues: 0 };
    }
    let valid = 0;
    let duplicates = 0;
    for (const c of parsedPayload.classes) {
      for (const s of c.students || []) {
        if (s.alreadyExists) duplicates++;
        else valid++;
      }
    }
    return {
      classes: parsedPayload.classes.length,
      students: parsedPayload.totalStudents ?? valid + duplicates,
      valid,
      duplicates,
      issues: parsedPayload.totalIssues ?? parsedPayload.issues?.length ?? 0,
    };
  }, [parsedPayload]);

  const visibleRows = useMemo(() => {
    if (statusFilter === "all") return evaluatedRows;
    return evaluatedRows.filter((r) => r.status === statusFilter);
  }, [evaluatedRows, statusFilter]);

  const startEdit = (row) => {
    setEditingIdx(row._idx);
    setEditDraft({
      massarCode: row.massarCode || "",
      familyName: row.familyName || "",
      firstName: row.firstName || "",
      gender: row.gender || "",
      birthDate: row.birthDate || "",
      birthPlace: row.birthPlace || "",
    });
  };

  const saveEdit = () => {
    if (!parsedPayload || editingIdx === null) return;
    setParsedPayload((prev) => {
      const classesCopy = prev.classes.map((c, cIdx) => {
        if (cIdx !== activeSheetIdx) return c;
        const studentsCopy = c.students.map((s, sIdx) =>
          sIdx === editingIdx
            ? {
                ...s,
                ...editDraft,
                massarCode: editDraft.massarCode.trim().toUpperCase(),
              }
            : s,
        );
        return { ...c, students: studentsCopy };
      });
      return { ...prev, classes: classesCopy };
    });
    setEditingIdx(null);
    setEditDraft(null);
  };

  const handleConfirmImport = async () => {
    if (!parsedPayload) return;
    setConfirming(true);
    setBanner(null);
    try {
      const summary = await api.confirmExcelImport({
        ...parsedPayload,
        skipDuplicates,
      });
      await refreshAll();
      setParsedPayload(null);
      setBanner({
        type: "success",
        text: `Imported into PostgreSQL: ${summary.createdClasses ?? 0} new class(es), ${summary.importedStudents ?? 0} added, ${summary.updatedStudents ?? 0} updated, ${summary.skippedDuplicates ?? 0} duplicate(s) skipped.`,
        imported: true,
      });
    } catch (err) {
      setBanner({ type: "error", text: err.message });
    } finally {
      setConfirming(false);
    }
  };

  const meta = activeClassObj?.metadata || {};

  return (
    <div className="min-h-[calc(100vh-4rem)] bg-light-background px-4 sm:px-6 lg:px-8 py-6">
      <div className="mx-auto max-w-7xl space-y-6">
        {/* Mode Switcher Tabs */}
        <div className="flex flex-wrap items-center gap-2 border-b border-light-outline-variant/70 pb-3">
          <button
            type="button"
            onClick={() => setMode("import")}
            className={`inline-flex items-center gap-2 rounded-2xl px-4 py-2 text-xs sm:text-sm font-semibold transition-all ${
              mode === "import"
                ? "bg-light-primary text-light-on-primary shadow-sm"
                : "border border-light-outline-variant bg-light-surface text-light-on-surface-variant hover:text-light-on-surface"
            }`}
          >
            <UploadCloud className="h-4 w-4" />
            Import ListEleve (.xlsx)
          </button>
          <button
            type="button"
            onClick={() => setMode("export")}
            className={`inline-flex items-center gap-2 rounded-2xl px-4 py-2 text-xs sm:text-sm font-semibold transition-all ${
              mode === "export"
                ? "bg-light-primary text-light-on-primary shadow-sm"
                : "border border-light-outline-variant bg-light-surface text-light-on-surface-variant hover:text-light-on-surface"
            }`}
          >
            <Download className="h-4 w-4" />
            Export NotesCC (.xlsx)
          </button>
        </div>

        {banner && (
          <div
            className={`rounded-2xl px-4 py-3 text-xs font-semibold flex flex-wrap items-center justify-between gap-3 border ${
              banner.type === "success"
                ? "bg-light-secondary-container/70 text-light-on-secondary-container border-light-primary/30"
                : banner.type === "error"
                  ? "bg-light-error-container text-light-on-error-container border-light-error/30"
                  : "bg-light-surface text-light-on-surface border-light-outline-variant"
            }`}
          >
            <span>{banner.text}</span>
            {banner.imported && (
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => navigate("/dashboard")}
                  className="inline-flex items-center gap-1 rounded-xl border border-light-primary/40 bg-light-surface px-3 py-1.5 text-light-primary"
                >
                  Dashboard
                </button>
                <button
                  type="button"
                  onClick={() => navigate("/gradebook")}
                  className="inline-flex items-center gap-1 rounded-xl bg-light-primary px-3 py-1.5 text-light-on-primary"
                >
                  Gradebook <ArrowRight className="h-3.5 w-3.5" />
                </button>
              </div>
            )}
          </div>
        )}

        {/* IMPORT MODE */}
        {mode === "import" && (
          <div className="space-y-6">
            {/* Drag & Drop Upload Zone */}
            <section
              onDragOver={(e) => {
                e.preventDefault();
                setDragging(true);
              }}
              onDragLeave={() => setDragging(false)}
              onDrop={(e) => {
                e.preventDefault();
                setDragging(false);
                const file = e.dataTransfer.files?.[0];
                handleUploadFile(file);
              }}
              className={`rounded-2xl border-2 border-dashed p-6 sm:p-8 text-center space-y-4 transition-colors ${
                dragging
                  ? "border-light-primary bg-light-secondary-container/30"
                  : "border-light-outline-variant bg-light-surface hover:border-light-primary/60"
              }`}
            >
              <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-light-secondary-container text-light-primary">
                {parsing ? (
                  <Loader2 className="h-6 w-6 animate-spin" />
                ) : (
                  <UploadCloud className="h-6 w-6" />
                )}
              </div>
              <div>
                <h2 className="font-headline text-base sm:text-lg font-bold text-light-on-surface">
                  {parsing
                    ? "Parsing with Python ExcelSystem..."
                    : "Upload Massar Student List (ListEleve*.xlsx)"}
                </h2>
                <p className="text-xs text-light-on-surface-variant mt-1">
                  Automatically extracts all classes, school metadata, Arabic names, birth dates &amp; validates Massar IDs via{" "}
                  <span className="font-mono">Systems/ExcelSystem/Parser/parser.py</span>.
                </p>
              </div>

              <input
                ref={fileInputRef}
                type="file"
                accept=".xlsx,.xls,.xlsm"
                onChange={(e) => handleUploadFile(e.target.files?.[0])}
                className="hidden"
              />

              <div className="flex flex-wrap items-center justify-center gap-3">
                <button
                  type="button"
                  disabled={parsing}
                  onClick={() => fileInputRef.current?.click()}
                  className="inline-flex items-center gap-2 rounded-2xl bg-light-primary px-5 py-2.5 text-xs font-semibold text-light-on-primary hover:bg-light-primary-container shadow-sm disabled:opacity-50"
                >
                  <FileSpreadsheet className="h-4 w-4" />
                  {parsing ? "Parsing Workbook..." : "Choose Massar Excel File"}
                </button>
              </div>
            </section>

            {/* Preview & Confirmation */}
            {parsedPayload && (
              <>
                {/* 4-Card KPI Strip */}
                <section className="grid grid-cols-2 lg:grid-cols-4 gap-3">
                  {[
                    {
                      id: "all",
                      label: "Total Parsed",
                      val: totalCounts.students,
                      sub: `${totalCounts.classes} class sheet(s)`,
                      Icon: FileSpreadsheet,
                      tone: "text-light-on-surface",
                    },
                    {
                      id: "valid",
                      label: "Ready to Insert",
                      val: totalCounts.valid,
                      sub: "New Massar IDs",
                      Icon: CheckCircle2,
                      tone: "text-light-primary",
                    },
                    {
                      id: "duplicate",
                      label: "Already in DB",
                      val: totalCounts.duplicates,
                      sub: skipDuplicates ? "Will skip" : "Will update",
                      Icon: AlertTriangle,
                      tone: "text-muted",
                    },
                    {
                      id: "error",
                      label: "Parser Issues",
                      val: totalCounts.issues,
                      sub: "Check below",
                      Icon: XCircle,
                      tone: "text-light-error",
                    },
                  ].map(({ id, label, val, sub, Icon, tone }) => (
                    <button
                      key={id}
                      type="button"
                      onClick={() => setStatusFilter(id)}
                      className={`text-left rounded-2xl border p-4 transition-all ${
                        statusFilter === id
                          ? "border-light-primary bg-light-secondary-container/30 shadow-xs"
                          : "border-light-outline-variant/80 bg-light-surface hover:bg-light-surface-container-low"
                      }`}
                    >
                      <div className="flex items-center justify-between text-xs text-light-on-surface-variant">
                        <span>{label}</span>
                        <Icon className={`h-4 w-4 ${tone}`} />
                      </div>
                      <div className={`mt-1.5 font-mono tabular-nums text-2xl font-bold ${tone}`}>
                        {val}
                      </div>
                      <div className="text-[11px] text-light-on-surface-variant">{sub}</div>
                    </button>
                  ))}
                </section>

                {/* Parser Issues Banner */}
                {parsedPayload.issues?.length > 0 && (
                  <div className="border border-border-strong bg-surface p-4 space-y-2">
                    <div className="text-xs font-bold text-ink">
                      {parsedPayload.issues.length} Validation Issue(s) Detected by Parser
                    </div>
                    <ul className="max-h-32 overflow-y-auto text-[11px] text-muted space-y-1 font-mono">
                      {parsedPayload.issues.slice(0, 20).map((issue, i) => (
                        <li key={i}>
                          [{issue.sheet} R{issue.row_number}] {issue.code}: {issue.message}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                {/* Sheet Tabs + Metadata */}
                <section className="rounded-2xl border border-light-outline-variant/80 bg-light-surface shadow-xs overflow-hidden">
                  <div className="p-4 border-b border-light-outline-variant/70 space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div className="flex flex-wrap gap-1.5">
                        {parsedPayload.classes.map((cls, idx) => (
                          <button
                            key={cls.sheetName}
                            type="button"
                            onClick={() => {
                              setActiveSheetIdx(idx);
                              setEditingIdx(null);
                            }}
                            className={`rounded-xl px-3 py-1.5 font-mono text-xs font-semibold transition-colors ${
                              idx === activeSheetIdx
                                ? "bg-light-primary text-light-on-primary"
                                : "border border-light-outline-variant bg-light-surface-container-low text-light-on-surface"
                            }`}
                          >
                            {cls.sheetName} ({cls.students?.length || 0})
                          </button>
                        ))}
                      </div>

                      <div className="flex flex-wrap items-center gap-3">
                        <label className="inline-flex items-center gap-2 text-xs font-semibold text-light-on-surface cursor-pointer">
                          <input
                            type="checkbox"
                            checked={skipDuplicates}
                            onChange={(e) => setSkipDuplicates(e.target.checked)}
                            className="h-4 w-4 rounded accent-light-primary"
                          />
                          Skip duplicates
                        </label>
                        <button
                          type="button"
                          onClick={handleConfirmImport}
                          disabled={confirming}
                          className="inline-flex items-center gap-2 rounded-2xl bg-light-primary px-5 py-2.5 text-xs font-semibold text-light-on-primary hover:bg-light-primary-container shadow-sm disabled:opacity-50"
                        >
                          {confirming ? (
                            <Loader2 className="h-4 w-4 animate-spin" />
                          ) : (
                            <Database className="h-4 w-4" />
                          )}
                          {confirming
                            ? "Importing..."
                            : `Confirm Import (${totalCounts.students} Students)`}
                        </button>
                      </div>
                    </div>

                    {meta.school && (
                      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-light-on-surface-variant rounded-xl bg-light-surface-container-low px-3 py-2">
                        <span className="inline-flex items-center gap-1 font-semibold text-light-on-surface">
                          <Building2 className="h-3.5 w-3.5 text-light-primary" />
                          {meta.school}
                        </span>
                        {meta.academy && <span>Academy: {meta.academy}</span>}
                        {meta.province && <span>Province: {meta.province}</span>}
                        {meta.level && <span>Level: {meta.level}</span>}
                        {meta.schoolYear && <span className="font-mono">{meta.schoolYear}</span>}
                      </div>
                    )}
                  </div>

                  {/* Preview Table */}
                  <div className="overflow-x-auto max-h-[520px] overflow-y-auto">
                    <table className="w-full text-left text-xs">
                      <thead className="sticky top-0 bg-light-surface-container-low text-light-on-surface-variant uppercase tracking-wider text-[10px]">
                        <tr>
                          <th className="px-4 py-3 font-semibold">Status</th>
                          <th className="px-4 py-3 font-semibold">Massar Code</th>
                          <th className="px-4 py-3 font-semibold">Family Name</th>
                          <th className="px-4 py-3 font-semibold">First Name</th>
                          <th className="px-3 py-3 font-semibold">Gender</th>
                          <th className="px-3 py-3 font-semibold">Birth Date</th>
                          <th className="px-3 py-3 font-semibold">Birth Place</th>
                          <th className="px-4 py-3 text-right font-semibold">Edit</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-light-outline-variant/60">
                        {visibleRows.map((row) => {
                          const isEditing = editingIdx === row._idx;
                          return (
                            <tr
                              key={`${row.massarCode}-${row._idx}`}
                              className="hover:bg-light-surface-container-low/40"
                            >
                              <td className="px-4 py-2.5">
                                <span
                                  className={`inline-block rounded-xl px-2 py-0.5 text-[10px] font-semibold ${
                                    row.status === "valid"
                                      ? "bg-light-secondary-container text-light-on-secondary-container"
                                      : row.status === "duplicate"
                                        ? "border border-border-strong bg-rail text-ink"
                                        : "bg-light-error-container text-light-on-error-container"
                                  }`}
                                >
                                  {row.status === "valid"
                                    ? "New"
                                    : row.status === "duplicate"
                                      ? "In DB"
                                      : row.errors[0]}
                                </span>
                              </td>
                              <td className="px-4 py-2.5 font-mono">
                                {isEditing ? (
                                  <input
                                    type="text"
                                    value={editDraft.massarCode}
                                    onChange={(e) =>
                                      setEditDraft({
                                        ...editDraft,
                                        massarCode: e.target.value,
                                      })
                                    }
                                    className="w-28 rounded-lg border border-light-primary px-2 py-1 font-mono text-xs outline-none"
                                  />
                                ) : (
                                  row.massarCode
                                )}
                              </td>
                              <td className="px-4 py-2.5 font-semibold text-light-on-surface">
                                {isEditing ? (
                                  <input
                                    type="text"
                                    value={editDraft.familyName}
                                    onChange={(e) =>
                                      setEditDraft({
                                        ...editDraft,
                                        familyName: e.target.value,
                                      })
                                    }
                                    className="w-32 rounded-lg border border-light-primary px-2 py-1 text-xs outline-none"
                                  />
                                ) : (
                                  row.familyName
                                )}
                              </td>
                              <td className="px-4 py-2.5">
                                {isEditing ? (
                                  <input
                                    type="text"
                                    value={editDraft.firstName}
                                    onChange={(e) =>
                                      setEditDraft({
                                        ...editDraft,
                                        firstName: e.target.value,
                                      })
                                    }
                                    className="w-32 rounded-lg border border-light-primary px-2 py-1 text-xs outline-none"
                                  />
                                ) : (
                                  row.firstName
                                )}
                              </td>
                              <td className="px-3 py-2.5 font-mono text-[11px]">
                                {row.gender || "—"}
                              </td>
                              <td className="px-3 py-2.5 font-mono text-[11px]">
                                {row.birthDate || "—"}
                              </td>
                              <td className="px-3 py-2.5 text-light-on-surface-variant">
                                {row.birthPlace || "—"}
                              </td>
                              <td className="px-4 py-2.5 text-right">
                                {isEditing ? (
                                  <div className="inline-flex items-center gap-1">
                                    <button
                                      type="button"
                                      onClick={saveEdit}
                                      className="rounded-lg bg-light-primary p-1 text-light-on-primary"
                                    >
                                      <Check className="h-3.5 w-3.5" />
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => setEditingIdx(null)}
                                      className="rounded-lg border border-light-outline-variant p-1"
                                    >
                                      <X className="h-3.5 w-3.5" />
                                    </button>
                                  </div>
                                ) : (
                                  <button
                                    type="button"
                                    onClick={() => startEdit(row)}
                                    className="inline-flex items-center gap-1 rounded-lg border border-light-outline-variant px-2 py-1 text-[10px] font-semibold hover:border-light-primary hover:text-light-primary"
                                  >
                                    <Pencil className="h-3 w-3" />
                                    Edit
                                  </button>
                                )}
                              </td>
                            </tr>
                          );
                        })}
                        {visibleRows.length === 0 && (
                          <tr>
                            <td
                              colSpan={8}
                              className="px-4 py-10 text-center text-xs text-light-on-surface-variant"
                            >
                              No rows match this status filter.
                            </td>
                          </tr>
                        )}
                      </tbody>
                    </table>
                  </div>
                </section>
              </>
            )}
          </div>
        )}

        {/* EXPORT MODE */}
        {mode === "export" && (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <section className="lg:col-span-2 rounded-2xl border border-light-outline-variant/80 bg-light-surface p-6 space-y-5 shadow-xs">
              <div>
                <h2 className="font-headline text-base font-bold text-light-on-surface">
                  Export Class Grades to Massar Format
                </h2>
                <p className="text-xs text-light-on-surface-variant mt-0.5">
                  Generates an official Massar-compatible <span className="font-mono">export_notesCC_*.xlsx</span> workbook using{" "}
                  <span className="font-mono">Systems/ExcelSystem/Exporter/exporter.py</span>.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-light-on-surface-variant">
                    Target Class
                  </label>
                  <select
                    value={exportClassId}
                    onChange={(e) => setExportClassId(Number(e.target.value))}
                    className="w-full rounded-2xl border border-light-outline-variant bg-light-surface-container-low px-3.5 py-2.5 text-sm outline-none focus:border-light-primary"
                  >
                    {classes.length === 0 && <option value="">No classes available</option>}
                    {classes.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name} ({c.studentCount} active)
                      </option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-light-on-surface-variant">
                    Target Semester
                  </label>
                  <select
                    value={exportSemId}
                    onChange={(e) => setExportSemId(Number(e.target.value))}
                    className="w-full rounded-2xl border border-light-outline-variant bg-light-surface-container-low px-3.5 py-2.5 text-sm outline-none focus:border-light-primary"
                  >
                    {semesters.length === 0 && <option value="">No semesters</option>}
                    {semesters.map((s) => (
                      <option key={s.id} value={s.id}>
                        Semester {s.number} ({s.weight}%)
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {exportSemesterObj?.exams?.length > 2 && (
                <div className="border border-border-strong bg-surface px-4 py-3 text-xs text-ink flex items-start gap-2">
                  <AlertTriangle className="h-4 w-4 text-muted shrink-0 mt-0.5" />
                  <span>
                    Semester {exportSemesterObj.number} has{" "}
                    <strong>{exportSemesterObj.exams.length} exams</strong>. Massar&apos;s
                    official <span className="font-mono">NotesCC</span> layout supports 2
                    exam columns (<span className="font-mono">#1#</span> and{" "}
                    <span className="font-mono">#2#</span>) plus the Integrated Activities
                    total (<span className="font-mono">#4#</span>). Exam 1, Exam 2, and the
                    weighted IA total will be exported.
                  </span>
                </div>
              )}

              {exportStats && (
                <div className="grid grid-cols-3 gap-3 rounded-2xl bg-light-surface-container-low p-4 text-center font-mono">
                  <div>
                    <div className="text-lg font-bold text-light-on-surface">
                      {exportStats.totalActiveStudents}
                    </div>
                    <div className="text-[10px] text-light-on-surface-variant">Active Students</div>
                  </div>
                  <div>
                    <div className="text-lg font-bold text-light-primary">
                      {Number(exportStats.classAverage ?? 0).toFixed(2)}
                    </div>
                    <div className="text-[10px] text-light-on-surface-variant">Class Avg /20</div>
                  </div>
                  <div>
                    <div className="text-lg font-bold text-light-on-surface">
                      {Number(exportStats.passRate ?? 0).toFixed(0)}%
                    </div>
                    <div className="text-[10px] text-light-on-surface-variant">Pass Rate</div>
                  </div>
                </div>
              )}

              <button
                type="button"
                onClick={handleExportMassar}
                disabled={exporting || !exportClassId || !exportSemId}
                className="inline-flex items-center gap-2 rounded-2xl bg-light-primary px-6 py-3 text-xs font-semibold text-light-on-primary hover:bg-light-primary-container shadow-sm disabled:opacity-40"
              >
                {exporting ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Download className="h-4 w-4" />
                )}
                {exporting ? "Generating Workbook..." : "Download export_notesCC.xlsx"}
              </button>
            </section>

            <section className="rounded-2xl bg-dark-surface-container-lowest border border-dark-outline-variant/60 p-6 text-dark-on-surface space-y-4">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-dark-primary">
                Massar Template Spec
              </span>
              <h3 className="font-headline text-base font-bold">
                Matches export_notesCC_*.xlsx
              </h3>
              <ul className="space-y-2 text-xs text-dark-on-surface-variant font-mono">
                <li>• Sheet 1: <span className="text-dark-on-surface">NotesCC</span> (RTL layout)</li>
                <li>• Sheet 2: <span className="text-dark-on-surface">Data</span> (hidden, مبرر)</li>
                <li>• Markers: <span className="text-dark-primary">#1# #2# #4# #100#</span></li>
                <li>• Columns G/I/K: Exam 1, Exam 2, IA</li>
                <li>• Column M: Teacher Remarks</li>
                <li>• Format: <span className="text-dark-on-surface">0.00</span> + validation [0..20]</li>
                <li>• Ungraded cells remain blank</li>
              </ul>
            </section>
          </div>
        )}
      </div>
    </div>
  );
}
