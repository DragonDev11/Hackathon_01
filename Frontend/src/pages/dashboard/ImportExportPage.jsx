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
} from "lucide-react";
import { useClassData } from "../../context/ClassDataContext";

const SAMPLE_IMPORT_ROWS = [
  {
    id: 1,
    code: "M134092845",
    name: "Zineb El Fassi",
    oe: 15.5,
    ie: 14.5,
    pRaw: 8,
    bRaw: 0,
    aRaw: 1,
    nRaw: 0,
  },
  {
    id: 2,
    code: "M134092848",
    name: "Walid Benjelloun",
    oe: 11.0,
    ie: 10.5,
    pRaw: 5,
    bRaw: 1,
    aRaw: 2,
    nRaw: 1,
  },
  {
    id: 3,
    code: "M134092811",
    name: "Youssef El Amrani",
    oe: 17.0,
    ie: 16.5,
    pRaw: 10,
    bRaw: 0,
    aRaw: 0,
    nRaw: 0,
  },
  {
    id: 4,
    code: "BAD-CODE",
    name: "Sara Ouali",
    oe: 23.0,
    ie: 12.0,
    pRaw: 4,
    bRaw: 0,
    aRaw: 1,
    nRaw: 0,
  },
];

function validateRow(row, existingCodes) {
  const errors = [];
  const code = (row.code || "").trim().toUpperCase();
  if (!/^[A-Z]\d{9}$/.test(code))
    errors.push("Invalid Massar ID (e.g. M134092811)");
  if (!row.name || !row.name.trim()) errors.push("Missing student name");
  if (Number(row.oe) < 0 || Number(row.oe) > 20 || Number.isNaN(Number(row.oe)))
    errors.push("OE must be 0–20");
  if (Number(row.ie) < 0 || Number(row.ie) > 20 || Number.isNaN(Number(row.ie)))
    errors.push("IE must be 0–20");

  if (errors.length > 0) return { status: "error", errors };
  if (existingCodes.has(code))
    return { status: "duplicate", errors: ["Already in class"] };
  return { status: "valid", errors: [] };
}

export default function ImportExportPage() {
  const outlet = useOutletContext() || {};
  const selectedClass = outlet.selectedClass || "2BAC PC1";
  const setHeaderActions = outlet.setHeaderActions;

  const { getClassData, importStudents } = useClassData();
  const navigate = useNavigate();
  const fileInputRef = useRef(null);

  const classData = useMemo(
    () => getClassData(selectedClass),
    [getClassData, selectedClass],
  );

  const existingCodes = useMemo(
    () => new Set(classData.students.map((s) => s.code.toUpperCase())),
    [classData.students],
  );

  const [stagedRows, setStagedRows] = useState(SAMPLE_IMPORT_ROWS);
  const [fileName, setFileName] = useState("massar_s1_preview.csv");
  const [statusFilter, setStatusFilter] = useState("all");
  const [skipDuplicates, setSkipDuplicates] = useState(true);
  const [editingRowId, setEditingRowId] = useState(null);
  const [editDraft, setEditDraft] = useState(null);
  const [banner, setBanner] = useState(null);

  const evaluatedRows = useMemo(
    () =>
      stagedRows.map((row) => ({
        ...row,
        ...validateRow(row, existingCodes),
      })),
    [stagedRows, existingCodes],
  );

  const counts = useMemo(
    () => ({
      all: evaluatedRows.length,
      valid: evaluatedRows.filter((r) => r.status === "valid").length,
      duplicate: evaluatedRows.filter((r) => r.status === "duplicate").length,
      error: evaluatedRows.filter((r) => r.status === "error").length,
    }),
    [evaluatedRows],
  );

  const visibleRows = useMemo(
    () =>
      statusFilter === "all"
        ? evaluatedRows
        : evaluatedRows.filter((r) => r.status === statusFilter),
    [evaluatedRows, statusFilter],
  );

  const handleExportCurrentClass = useCallback(() => {
    const header = [
      "Massar_Code",
      "Full_Name",
      "Oral_Exam",
      "InClass_Exam",
      "Participation",
      "Behavior",
      "Absences",
      "Notebook",
      "Final_GPA",
    ];
    const lines = classData.students.map((s) =>
      [
        s.code,
        `"${s.name}"`,
        s.oe,
        s.ie,
        s.pRaw,
        s.bRaw,
        s.aRaw,
        s.nRaw,
        s.gpa.toFixed(2),
      ].join(","),
    );
    const blob = new Blob([[header.join(","), ...lines].join("\n")], {
      type: "text/csv;charset=utf-8",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `Massar_${selectedClass.replace(/\s+/g, "_")}_Export.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }, [classData.students, selectedClass]);

  const handleDownloadTemplate = () => {
    const sample = [
      "Massar_Code,Full_Name,Oral_Exam,InClass_Exam,Participation,Behavior,Absences,Notebook",
      "M134099001,Imane El Idrissi,16,15.5,9,0,0,0",
      "M134099002,Tarik Benali,11.5,12,6,1,2,1",
    ].join("\n");
    const blob = new Blob([sample], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "massar_import_template.csv";
    a.click();
    URL.revokeObjectURL(url);
  };

  useEffect(() => {
    if (!setHeaderActions) return;
    setHeaderActions(
      <button
        type="button"
        onClick={handleExportCurrentClass}
        className="inline-flex items-center gap-1.5 rounded-2xl bg-light-primary px-3.5 py-2 text-xs font-semibold text-light-on-primary hover:bg-light-primary-container transition-colors shadow-sm"
      >
        <Download className="h-4 w-4" />
        Export {selectedClass} CSV
      </button>,
    );
    return () => setHeaderActions(null);
  }, [setHeaderActions, handleExportCurrentClass, selectedClass]);

  const parseCsvText = (text, uploadedName) => {
    const lines = text
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter(Boolean);
    if (lines.length < 2) return;
    const parsed = lines.slice(1).map((line, i) => {
      const cols = line.split(",").map((c) => c.replace(/^"|"$/g, "").trim());
      return {
        id: Date.now() + i,
        code: cols[0] || "",
        name: cols[1] || "",
        oe: Number(cols[2] ?? 0),
        ie: Number(cols[3] ?? 0),
        pRaw: Number(cols[4] ?? 0),
        bRaw: Number(cols[5] ?? 0),
        aRaw: Number(cols[6] ?? 0),
        nRaw: Number(cols[7] ?? 0),
      };
    });
    setStagedRows(parsed);
    setFileName(uploadedName);
    setBanner({
      type: "info",
      text: `Loaded ${parsed.length} rows from ${uploadedName}. Review and fix any flagged rows before importing.`,
    });
  };

  const handleFileChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.name.toLowerCase().endsWith(".csv")) {
      const reader = new FileReader();
      reader.onload = () =>
        parseCsvText(String(reader.result || ""), file.name);
      reader.readAsText(file);
    } else {
      setFileName(file.name);
      setStagedRows(SAMPLE_IMPORT_ROWS);
      setBanner({
        type: "info",
        text: `Previewing sample Massar rows for ${file.name} (frontend demo mode parses .csv directly).`,
      });
    }
  };

  const startEdit = (row) => {
    setEditingRowId(row.id);
    setEditDraft({ ...row });
  };

  const saveEdit = () => {
    setStagedRows((prev) =>
      prev.map((r) => (r.id === editingRowId ? { ...editDraft } : r)),
    );
    setEditingRowId(null);
    setEditDraft(null);
  };

  const handleConfirmImport = () => {
    const importable = evaluatedRows.filter(
      (r) =>
        r.status === "valid" || (!skipDuplicates && r.status === "duplicate"),
    );
    if (importable.length === 0) {
      setBanner({
        type: "error",
        text: "No valid rows ready to import. Fix highlighted errors first.",
      });
      return;
    }
    importStudents(selectedClass, importable, { skipDuplicates });
    setBanner({
      type: "success",
      text: `Imported ${importable.length} student(s) into ${selectedClass}! Dashboard, Gradebook, and AI Chat are updated live.`,
    });
  };

  return (
    <div className="min-h-[calc(100vh-4rem)] bg-light-background px-4 sm:px-6 lg:px-8 py-6">
      <div className="mx-auto max-w-7xl space-y-6">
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
            {banner.type === "success" && (
              <button
                type="button"
                onClick={() => navigate("/gradebook")}
                className="inline-flex items-center gap-1 rounded-xl bg-light-primary px-3 py-1.5 text-light-on-primary hover:bg-light-primary-container"
              >
                Open Gradebook <ArrowRight className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
        )}

        {/* Upload Dropzone + Template */}
        <section className="rounded-2xl border-2 border-dashed border-light-outline-variant bg-light-surface p-6 sm:p-8 text-center space-y-4 hover:border-light-primary/60 transition-colors">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-light-secondary-container text-light-primary">
            <UploadCloud className="h-6 w-6" />
          </div>
          <div>
            <h2 className="font-headline text-base sm:text-lg font-bold text-light-on-surface">
              Upload Massar Sheet into {selectedClass}
            </h2>
            <p className="text-xs text-light-on-surface-variant mt-1">
              Drop a <span className="font-mono">.csv</span>,{" "}
              <span className="font-mono">.xlsx</span>, or{" "}
              <span className="font-mono">.xls</span> file. Active preview:{" "}
              <span className="font-mono font-semibold text-light-on-surface">
                {fileName}
              </span>
            </p>
          </div>

          <input
            ref={fileInputRef}
            type="file"
            accept=".csv,.xlsx,.xls"
            onChange={handleFileChange}
            className="hidden"
          />

          <div className="flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex items-center gap-2 rounded-2xl bg-light-primary px-5 py-2.5 text-xs font-semibold text-light-on-primary hover:bg-light-primary-container shadow-sm"
            >
              <FileSpreadsheet className="h-4 w-4" />
              Choose File
            </button>
            <button
              type="button"
              onClick={handleDownloadTemplate}
              className="inline-flex items-center gap-2 rounded-2xl border border-light-outline-variant bg-light-surface-container-low px-4 py-2.5 text-xs font-semibold text-light-on-surface hover:bg-light-surface"
            >
              <Download className="h-4 w-4 text-light-primary" />
              Download CSV Template
            </button>
          </div>
        </section>

        {/* Clickable 4-Card Validation KPI Strip */}
        <section className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          {[
            {
              id: "all",
              label: "Total Staged",
              val: counts.all,
              Icon: FileSpreadsheet,
              tone: "text-light-on-surface",
            },
            {
              id: "valid",
              label: "Valid Rows",
              val: counts.valid,
              Icon: CheckCircle2,
              tone: "text-light-primary",
            },
            {
              id: "duplicate",
              label: "Duplicates",
              val: counts.duplicate,
              Icon: AlertTriangle,
              tone: "text-amber-600",
            },
            {
              id: "error",
              label: "Needs Fix",
              val: counts.error,
              Icon: XCircle,
              tone: "text-light-error",
            },
          ].map(({ id, label, val, Icon, tone }) => (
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
              <div
                className={`mt-2 font-mono tabular-nums text-2xl font-bold ${tone}`}
              >
                {val}
              </div>
            </button>
          ))}
        </section>

        {/* Validation Preview Table */}
        <section className="rounded-2xl border border-light-outline-variant/80 bg-light-surface shadow-xs overflow-hidden">
          <div className="p-4 border-b border-light-outline-variant/70 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <label className="inline-flex items-center gap-2 text-xs font-semibold text-light-on-surface cursor-pointer">
              <input
                type="checkbox"
                checked={skipDuplicates}
                onChange={(e) => setSkipDuplicates(e.target.checked)}
                className="h-4 w-4 rounded border-light-outline-variant text-light-primary focus:ring-light-primary"
              />
              Skip existing Massar IDs (unchecked = overwrite)
            </label>

            <button
              type="button"
              onClick={handleConfirmImport}
              className="inline-flex items-center justify-center gap-2 rounded-2xl bg-light-primary px-5 py-2.5 text-xs font-semibold text-light-on-primary hover:bg-light-primary-container shadow-sm"
            >
              <CheckCircle2 className="h-4 w-4" />
              Confirm &amp; Import to {selectedClass}
            </button>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-light-surface-container-low text-light-on-surface-variant uppercase tracking-wider text-[11px]">
                <tr>
                  <th className="px-4 py-3 font-semibold">Status</th>
                  <th className="px-4 py-3 font-semibold">Massar Code</th>
                  <th className="px-4 py-3 font-semibold">Full Name</th>
                  <th className="px-3 py-3 text-center font-semibold">
                    OE /20
                  </th>
                  <th className="px-3 py-3 text-center font-semibold">
                    IE /20
                  </th>
                  <th className="px-4 py-3 text-right font-semibold">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-light-outline-variant/60">
                {visibleRows.map((row) => {
                  const isEditing = editingRowId === row.id;
                  return (
                    <tr
                      key={row.id}
                      className="hover:bg-light-surface-container-low/40"
                    >
                      <td className="px-4 py-3">
                        <span
                          className={`inline-block rounded-xl px-2.5 py-0.5 text-[11px] font-semibold ${
                            row.status === "valid"
                              ? "bg-light-secondary-container text-light-on-secondary-container"
                              : row.status === "duplicate"
                                ? "bg-amber-100 text-amber-800"
                                : "bg-light-error-container text-light-on-error-container"
                          }`}
                        >
                          {row.status === "valid"
                            ? "Valid"
                            : row.status === "duplicate"
                              ? "Duplicate"
                              : row.errors[0]}
                        </span>
                      </td>

                      <td className="px-4 py-3 font-mono">
                        {isEditing ? (
                          <input
                            type="text"
                            value={editDraft.code}
                            onChange={(e) =>
                              setEditDraft({
                                ...editDraft,
                                code: e.target.value,
                              })
                            }
                            className="w-32 rounded-xl border border-light-primary bg-light-surface px-2 py-1 font-mono text-xs outline-none"
                          />
                        ) : (
                          row.code
                        )}
                      </td>

                      <td className="px-4 py-3 font-semibold text-light-on-surface">
                        {isEditing ? (
                          <input
                            type="text"
                            value={editDraft.name}
                            onChange={(e) =>
                              setEditDraft({
                                ...editDraft,
                                name: e.target.value,
                              })
                            }
                            className="w-40 rounded-xl border border-light-primary bg-light-surface px-2 py-1 text-xs outline-none"
                          />
                        ) : (
                          row.name
                        )}
                      </td>

                      <td className="px-3 py-3 text-center font-mono tabular-nums">
                        {isEditing ? (
                          <input
                            type="number"
                            value={editDraft.oe}
                            onChange={(e) =>
                              setEditDraft({
                                ...editDraft,
                                oe: Number(e.target.value),
                              })
                            }
                            className="w-16 rounded-xl border border-light-primary bg-light-surface px-2 py-1 text-center font-mono text-xs outline-none"
                          />
                        ) : (
                          row.oe
                        )}
                      </td>

                      <td className="px-3 py-3 text-center font-mono tabular-nums">
                        {isEditing ? (
                          <input
                            type="number"
                            value={editDraft.ie}
                            onChange={(e) =>
                              setEditDraft({
                                ...editDraft,
                                ie: Number(e.target.value),
                              })
                            }
                            className="w-16 rounded-xl border border-light-primary bg-light-surface px-2 py-1 text-center font-mono text-xs outline-none"
                          />
                        ) : (
                          row.ie
                        )}
                      </td>

                      <td className="px-4 py-3 text-right">
                        {isEditing ? (
                          <div className="inline-flex items-center gap-1">
                            <button
                              type="button"
                              onClick={saveEdit}
                              className="rounded-xl bg-light-primary p-1.5 text-light-on-primary"
                              aria-label="Save row fix"
                            >
                              <Check className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => setEditingRowId(null)}
                              className="rounded-xl border border-light-outline-variant p-1.5 text-light-on-surface-variant"
                              aria-label="Cancel row edit"
                            >
                              <X className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() => startEdit(row)}
                            className="inline-flex items-center gap-1 rounded-xl border border-light-outline-variant px-2.5 py-1 text-[11px] font-semibold text-light-on-surface hover:border-light-primary hover:text-light-primary"
                          >
                            <Pencil className="h-3 w-3" />
                            Fix
                          </button>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>
      </div>
    </div>
  );
}
