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
    selectedYearId,
    selectedYearLabel,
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
    setParsedPayload(null);
    setEditingIdx(null);
    setEditDraft(null);
    setBanner(null);
    setExportStats(null);
  }, [selectedYearId]);

  useEffect(() => {
    if (classes.length === 0) {
      setExportClassId("");
      return;
    }
    if (
      !exportClassId ||
      !classes.some((c) => Number(c.id) === Number(exportClassId))
    ) {
      setExportClassId(selectedClassId || classes[0].id);
    }
  }, [classes, selectedClassId, exportClassId]);

  useEffect(() => {
    if (semesters.length === 0) {
      setExportSemId("");
      return;
    }
    if (
      !exportSemId ||
      !semesters.some((s) => Number(s.id) === Number(exportSemId))
    ) {
      setExportSemId(selectedSemesterId || semesters[0].id);
    }
  }, [semesters, selectedSemesterId, exportSemId]);

  useEffect(() => {
    if (mode !== "export" || !exportClassId || !exportSemId || !selectedYearId) {
      setExportStats(null);
      return;
    }
    const controller = new AbortController();
    api
      .getClassStatistics(exportClassId, exportSemId, selectedYearId, {
        signal: controller.signal,
      })
      .then((data) => {
        setExportStats(data);
      })
      .catch((err) => {
        if (err?.name !== "AbortError") setExportStats(null);
      });
    return () => {
      controller.abort();
    };
  }, [mode, exportClassId, exportSemId, selectedYearId]);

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
      const filename = await api.downloadExportExcel(
        clsId,
        semId,
        selectedYearId,
      );
      setBanner({
        type: "success",
        text: `Exported Massar-compatible workbook "${filename}" (NotesCC RTL + hidden Data sheet).`,
      });
    } catch (err) {
      setBanner({ type: "error", text: err.message });
    } finally {
      setExporting(false);
    }
  }, [exportClassId, exportSemId, selectedClassId, selectedSemesterId, selectedYearId]);

  useEffect(() => {
    if (!setHeaderActions) return;
    setHeaderActions(
      <button
        type="button"
        onClick={handleExportMassar}
        disabled={exporting || !classes.length || !semesters.length}
        className="inline-flex items-center gap-1.5 border border-[var(--btn-primary-bg)] bg-[var(--btn-primary-bg)] px-3.5 py-2 text-xs font-semibold text-[var(--btn-primary-ink)] hover:bg-[var(--btn-primary-hover)] transition-colors disabled:opacity-40"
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
      const result = await api.previewExcelImport(file, selectedYearId);
      setParsedPayload(result);
      setActiveSheetIdx(0);
      setStatusFilter("all");
      setMode("import");
      setBanner({
        type: "info",
        text: `Parsed "${result.sourceFile || file.name}"${result.schoolYearLabel || selectedYearLabel ? ` for ${result.schoolYearLabel || selectedYearLabel}` : ""} using Python ExcelSystem: ${result.classes?.length || 0} class(es), ${result.totalStudents || 0} student(s), ${result.totalIssues || 0} issue(s). Review below and confirm to save to PostgreSQL.`,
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
      const targetYearId = selectedYearId ?? parsedPayload.schoolYearId ?? null;
      const summary = await api.confirmExcelImport(
        {
          ...parsedPayload,
          skipDuplicates,
        },
        targetYearId,
      );
      await refreshAll();
      setParsedPayload(null);
      setBanner({
        type: "success",
        text: `Imported into ${summary.schoolYearLabel || selectedYearLabel || "PostgreSQL"}: ${summary.createdClasses ?? 0} new class(es), ${summary.importedStudents ?? 0} added, ${summary.updatedStudents ?? 0} updated, ${summary.skippedDuplicates ?? 0} duplicate(s) skipped.`,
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
    <div className="min-h-[calc(100vh-4rem)] bg-canvas px-4 sm:px-6 lg:px-8 py-6">
      <div className="mx-auto max-w-7xl space-y-6">
        {/* Mode Switcher Tabs */}
        <div className="flex flex-wrap items-center gap-2 border-b border-hairline pb-3">
          <button
            type="button"
            onClick={() => setMode("import")}
            className={`inline-flex items-center gap-2 border px-4 py-2 text-xs sm:text-sm font-semibold transition-colors ${
              mode === "import"
                ? "border-[var(--btn-primary-bg)] bg-[var(--btn-primary-bg)] text-[var(--btn-primary-ink)]"
                : "border-border-strong bg-surface text-ink hover:bg-subtle"
            }`}
          >
            <UploadCloud className="h-4 w-4" strokeWidth={1.7} />
            Import ListEleve (.xlsx)
          </button>
          <button
            type="button"
            onClick={() => setMode("export")}
            className={`inline-flex items-center gap-2 border px-4 py-2 text-xs sm:text-sm font-semibold transition-colors ${
              mode === "export"
                ? "border-[var(--btn-primary-bg)] bg-[var(--btn-primary-bg)] text-[var(--btn-primary-ink)]"
                : "border-border-strong bg-surface text-ink hover:bg-subtle"
            }`}
          >
            <Download className="h-4 w-4" strokeWidth={1.7} />
            Export NotesCC (.xlsx)
          </button>
        </div>

        {banner && (
          <div
            className={`px-4 py-3 text-xs font-semibold flex flex-wrap items-center justify-between gap-3 border border-border-strong bg-surface text-ink ${
              banner.type === "error" ? "border-l-[3px] border-l-ink" : ""
            }`}
          >
            <span>{banner.text}</span>
            {banner.imported && (
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => navigate("/dashboard")}
                  className="inline-flex items-center gap-1 border border-border-strong bg-surface px-3 py-1.5 text-ink hover:bg-subtle"
                >
                  Dashboard
                </button>
                <button
                  type="button"
                  onClick={() => navigate("/gradebook")}
                  className="inline-flex items-center gap-1 border border-[var(--btn-primary-bg)] bg-[var(--btn-primary-bg)] px-3 py-1.5 text-[var(--btn-primary-ink)] hover:bg-[var(--btn-primary-hover)]"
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
              className={`border-2 border-dashed p-6 sm:p-8 text-center space-y-4 transition-colors ${
                dragging
                  ? "border-ink bg-subtle"
                  : "border-border-strong bg-surface hover:bg-rail"
              }`}
            >
              <div className="mx-auto flex h-12 w-12 items-center justify-center border border-border-strong bg-rail text-ink">
                {parsing ? (
                  <Loader2 className="h-6 w-6 animate-spin" />
                ) : (
                  <UploadCloud className="h-6 w-6" strokeWidth={1.6} />
                )}
              </div>
              <div>
                <h2 className="font-headline text-base sm:text-lg font-bold text-ink">
                  {parsing
                    ? "Parsing with Python ExcelSystem..."
                    : `Upload Massar Student List${selectedYearLabel ? ` (${selectedYearLabel})` : ""} (ListEleve*.xlsx)`}
                </h2>
                <p className="text-xs text-muted mt-1">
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
                  className="inline-flex items-center gap-2 border border-[var(--btn-primary-bg)] bg-[var(--btn-primary-bg)] px-5 py-2.5 text-xs font-semibold text-[var(--btn-primary-ink)] hover:bg-[var(--btn-primary-hover)] disabled:opacity-40"
                >
                  <FileSpreadsheet className="h-4 w-4" strokeWidth={1.7} />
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
                    },
                    {
                      id: "valid",
                      label: "Ready to Insert",
                      val: totalCounts.valid,
                      sub: "New Massar IDs",
                      Icon: CheckCircle2,
                    },
                    {
                      id: "duplicate",
                      label: "Already in DB",
                      val: totalCounts.duplicates,
                      sub: skipDuplicates ? "Will skip" : "Will update",
                      Icon: AlertTriangle,
                    },
                    {
                      id: "error",
                      label: "Parser Issues",
                      val: totalCounts.issues,
                      sub: "Check below",
                      Icon: XCircle,
                    },
                  ].map(({ id, label, val, sub, Icon }) => {
                    const active = statusFilter === id;
                    return (
                      <button
                        key={id}
                        type="button"
                        onClick={() => setStatusFilter(id)}
                        className={`text-left border p-4 transition-colors ${
                          active
                            ? "border-[var(--btn-primary-bg)] bg-[var(--btn-primary-bg)] text-[var(--btn-primary-ink)]"
                            : "border-border-strong bg-surface text-ink hover:bg-rail"
                        }`}
                      >
                        <div
                          className={`flex items-center justify-between text-xs ${
                            active ? "opacity-80" : "text-muted"
                          }`}
                        >
                          <span>{label}</span>
                          <Icon className="h-4 w-4" strokeWidth={1.7} />
                        </div>
                        <div className="mt-1.5 font-mono tabular-nums text-2xl font-bold">
                          {val}
                        </div>
                        <div
                          className={`text-[11px] ${
                            active ? "opacity-80" : "text-muted"
                          }`}
                        >
                          {sub}
                        </div>
                      </button>
                    );
                  })}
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
                <section className="border border-border-strong bg-surface overflow-hidden">
                  <div className="p-4 border-b border-hairline space-y-3">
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
                            className={`border px-3 py-1.5 font-mono text-xs font-semibold transition-colors ${
                              idx === activeSheetIdx
                                ? "border-[var(--btn-primary-bg)] bg-[var(--btn-primary-bg)] text-[var(--btn-primary-ink)]"
                                : "border-border-strong bg-surface text-ink hover:bg-subtle"
                            }`}
                          >
                            {cls.sheetName} ({cls.students?.length || 0})
                          </button>
                        ))}
                      </div>

                      <div className="flex flex-wrap items-center gap-3">
                        <label className="inline-flex items-center gap-2 text-xs font-semibold text-ink cursor-pointer">
                          <input
                            type="checkbox"
                            checked={skipDuplicates}
                            onChange={(e) => setSkipDuplicates(e.target.checked)}
                          />
                          Skip duplicates
                        </label>
                        <button
                          type="button"
                          onClick={handleConfirmImport}
                          disabled={confirming}
                          className="inline-flex items-center gap-2 border border-[var(--btn-primary-bg)] bg-[var(--btn-primary-bg)] px-5 py-2.5 text-xs font-semibold text-[var(--btn-primary-ink)] hover:bg-[var(--btn-primary-hover)] disabled:opacity-40"
                        >
                          {confirming ? (
                            <Loader2 className="h-4 w-4 animate-spin" />
                          ) : (
                            <Database className="h-4 w-4" strokeWidth={1.7} />
                          )}
                          {confirming
                            ? "Importing..."
                            : `Confirm Import (${totalCounts.students} Students)`}
                        </button>
                      </div>
                    </div>

                    {meta.school && (
                      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-muted border border-hairline bg-rail px-3 py-2">
                        <span className="inline-flex items-center gap-1 font-semibold text-ink">
                          <Building2 className="h-3.5 w-3.5 text-ink" strokeWidth={1.7} />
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
                      <thead className="sticky top-0 bg-rail text-muted uppercase tracking-wider text-[10px] border-b border-border-strong">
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
                      <tbody className="divide-y divide-hairline">
                        {visibleRows.map((row) => {
                          const isEditing = editingIdx === row._idx;
                          return (
                            <tr
                              key={`${row.massarCode}-${row._idx}`}
                              className="hover:bg-rail"
                            >
                              <td className="px-4 py-2.5">
                                <span
                                  className={`inline-block border px-2 py-0.5 text-[10px] font-semibold ${
                                    row.status === "valid"
                                      ? "border-[var(--btn-primary-bg)] bg-[var(--btn-primary-bg)] text-[var(--btn-primary-ink)]"
                                      : row.status === "duplicate"
                                        ? "border-border-strong bg-rail text-ink"
                                        : "border-border-strong bg-surface text-ink"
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
                                    className="w-28 border border-border-strong bg-surface px-2 py-1 font-mono text-xs text-ink outline-none focus:border-ink"
                                  />
                                ) : (
                                  row.massarCode
                                )}
                              </td>
                              <td className="px-4 py-2.5 font-semibold text-ink">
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
                                    className="w-32 border border-border-strong bg-surface px-2 py-1 text-xs text-ink outline-none focus:border-ink"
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
                                    className="w-32 border border-border-strong bg-surface px-2 py-1 text-xs text-ink outline-none focus:border-ink"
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
                              <td className="px-3 py-2.5 text-muted">
                                {row.birthPlace || "—"}
                              </td>
                              <td className="px-4 py-2.5 text-right">
                                {isEditing ? (
                                  <div className="inline-flex items-center gap-1">
                                    <button
                                      type="button"
                                      onClick={saveEdit}
                                      className="border border-[var(--btn-primary-bg)] bg-[var(--btn-primary-bg)] p-1 text-[var(--btn-primary-ink)]"
                                    >
                                      <Check className="h-3.5 w-3.5" />
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => setEditingIdx(null)}
                                      className="border border-border-strong bg-surface p-1 text-ink hover:bg-subtle"
                                    >
                                      <X className="h-3.5 w-3.5" />
                                    </button>
                                  </div>
                                ) : (
                                  <button
                                    type="button"
                                    onClick={() => startEdit(row)}
                                    className="inline-flex items-center gap-1 border border-border-strong bg-surface px-2 py-1 text-[10px] font-semibold text-ink hover:bg-subtle"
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
                              className="px-4 py-10 text-center text-xs text-muted"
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
            <section className="lg:col-span-2 border border-border-strong bg-surface p-6 space-y-5">
              <div>
                <h2 className="font-headline text-base font-bold text-ink">
                  Export Class Grades to Massar Format{selectedYearLabel ? ` (${selectedYearLabel})` : ""}
                </h2>
                <p className="text-xs text-muted mt-0.5">
                  Generates an official Massar-compatible <span className="font-mono">export_notesCC_*.xlsx</span> workbook using{" "}
                  <span className="font-mono">Systems/ExcelSystem/Exporter/exporter.py</span>.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-muted">
                    Target Class
                  </label>
                  <select
                    value={exportClassId}
                    onChange={(e) => setExportClassId(Number(e.target.value))}
                    className="w-full border border-border-strong bg-surface px-3.5 py-2.5 text-sm text-ink outline-none focus:border-ink"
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
                  <label className="text-xs font-semibold text-muted">
                    Target Semester
                  </label>
                  <select
                    value={exportSemId}
                    onChange={(e) => setExportSemId(Number(e.target.value))}
                    className="w-full border border-border-strong bg-surface px-3.5 py-2.5 text-sm text-ink outline-none focus:border-ink"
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
                <div className="grid grid-cols-3 gap-3 border border-hairline bg-rail p-4 text-center font-mono">
                  <div>
                    <div className="text-lg font-bold text-ink">
                      {exportStats.totalActiveStudents}
                    </div>
                    <div className="text-[10px] text-muted">Active Students</div>
                  </div>
                  <div>
                    <div className="text-lg font-bold text-ink">
                      {Number(exportStats.classAverage ?? 0).toFixed(2)}
                    </div>
                    <div className="text-[10px] text-muted">Class Avg /20</div>
                  </div>
                  <div>
                    <div className="text-lg font-bold text-ink">
                      {Number(exportStats.passRate ?? 0).toFixed(0)}%
                    </div>
                    <div className="text-[10px] text-muted">Pass Rate</div>
                  </div>
                </div>
              )}

              <button
                type="button"
                onClick={handleExportMassar}
                disabled={exporting || !exportClassId || !exportSemId}
                className="inline-flex items-center gap-2 border border-[var(--btn-primary-bg)] bg-[var(--btn-primary-bg)] px-6 py-3 text-xs font-semibold text-[var(--btn-primary-ink)] hover:bg-[var(--btn-primary-hover)] disabled:opacity-40"
              >
                {exporting ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Download className="h-4 w-4" strokeWidth={1.7} />
                )}
                {exporting ? "Generating Workbook..." : "Download export_notesCC.xlsx"}
              </button>
            </section>

            <section className="border border-[var(--btn-primary-bg)] bg-[var(--btn-primary-bg)] p-6 text-[var(--btn-primary-ink)] space-y-4">
              <span className="text-[11px] font-semibold uppercase tracking-wider opacity-80">
                Massar Template Spec
              </span>
              <h3 className="font-headline text-base font-bold">
                Matches export_notesCC_*.xlsx
              </h3>
              <ul className="space-y-2 text-xs opacity-85 font-mono">
                <li>• Sheet 1: <span className="font-semibold">NotesCC</span> (RTL layout)</li>
                <li>• Sheet 2: <span className="font-semibold">Data</span> (hidden, مبرر)</li>
                <li>• Markers: <span className="font-semibold">#1# #2# #4# #100#</span></li>
                <li>• Columns G/I/K: Exam 1, Exam 2, IA</li>
                <li>• Column M: Teacher Remarks</li>
                <li>• Format: <span className="font-semibold">0.00</span> + validation [0..20]</li>
                <li>• Ungraded cells remain blank</li>
              </ul>
            </section>
          </div>
        )}
      </div>
    </div>
  );
}
