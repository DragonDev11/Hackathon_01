import { useState, useMemo, useRef, useEffect, useCallback } from "react";
import { Link, useOutletContext } from "react-router-dom";
import {
  X,
  Download,
  Upload,
  FolderOpen,
  FileSpreadsheet,
  ListChecks,
  CheckCircle2,
  Copy,
  AlertCircle,
  Search,
  Pencil,
  Check,
  RotateCcw,
  ArrowRight,
  RefreshCw,
} from "lucide-react";

const CLASSES_DATA = {
  "2BAC PC1": {
    semester: "Semester 1",
    shortSem: "S1",
    verifiedCount: 32,
    avg: 14.62,
    existingCodes: ["K130441029", "K130992410"],
  },
  "1BAC SE2": {
    semester: "Semester 1",
    shortSem: "S1",
    verifiedCount: 29,
    avg: 13.85,
    existingCodes: ["K130518392"],
  },
  "TC S1": {
    semester: "Semester 1",
    shortSem: "S1",
    verifiedCount: 35,
    avg: 12.94,
    existingCodes: ["K130774501"],
  },
};

const INITIAL_SAMPLE_ROWS = [
  {
    id: "r-2",
    rowNumber: 2,
    massarCode: "K130492811",
    name: "Youssef Benali",
    officialExam: 16.5,
    integratedExam: 17.0,
  },
  {
    id: "r-3",
    rowNumber: 3,
    massarCode: "K130518392",
    name: "Salma El Idrissi",
    officialExam: 18.25,
    integratedExam: 17.5,
  },
  {
    id: "r-4",
    rowNumber: 4,
    massarCode: "K130441029",
    name: "Amine Tazi",
    officialExam: 14.0,
    integratedExam: 13.5,
  },
  {
    id: "r-5",
    rowNumber: 5,
    massarCode: "K130602114",
    name: "Kenza Berrada",
    officialExam: 23.5,
    integratedExam: 15.0,
  },
  {
    id: "r-6",
    rowNumber: 6,
    massarCode: "",
    name: "Omar Chraibi",
    officialExam: 12.75,
    integratedExam: 13.0,
  },
  {
    id: "r-7",
    rowNumber: 7,
    massarCode: "K130774501",
    name: "Hiba Mansouri",
    officialExam: 15.5,
    integratedExam: 16.25,
  },
  {
    id: "r-8",
    rowNumber: 8,
    massarCode: "K130992410",
    name: "Mehdi Alaoui",
    officialExam: 11.5,
    integratedExam: 12.25,
  },
  {
    id: "r-9",
    rowNumber: 9,
    massarCode: "K130835190",
    name: "Ines Fassi Fihri",
    officialExam: 17.75,
    integratedExam: 18.0,
  },
];

function validateRow(row, existingCodes, className) {
  const code = (row.massarCode || "").trim().toUpperCase();
  const oe = Number(row.officialExam);
  const ie = Number(row.integratedExam);

  if (!code)
    return {
      status: "invalid",
      errorField: "massarCode",
      note: "Missing Massar code",
    };
  if (!/^[A-Z]\d{6,12}$/i.test(code))
    return {
      status: "invalid",
      errorField: "massarCode",
      note: "Invalid Massar format (e.g. K130492811)",
    };
  if (Number.isNaN(oe) || oe < 0 || oe > 20)
    return {
      status: "invalid",
      errorField: "officialExam",
      note:
        oe > 20 ? "Score exceeds /20 maximum" : "Official exam must be 0–20",
    };
  if (Number.isNaN(ie) || ie < 0 || ie > 20)
    return {
      status: "invalid",
      errorField: "integratedExam",
      note:
        ie > 20 ? "Score exceeds /20 maximum" : "Integrated exam must be 0–20",
    };
  if (existingCodes.includes(code))
    return {
      status: "duplicate",
      errorField: null,
      note: `Already in ${className} (will update)`,
    };
  return { status: "valid", errorField: null, note: "Ready to import" };
}

function parseCsvText(text) {
  const lines = text
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);
  if (lines.length < 2) return [];
  return lines.slice(1).map((line, idx) => {
    const cols = line.split(/[,;]/).map((c) => c.trim().replace(/^"|"$/g, ""));
    return {
      id: `csv-${idx + 2}`,
      rowNumber: idx + 2,
      massarCode: cols[0] || "",
      name: cols[1] || `Student ${idx + 1}`,
      officialExam:
        cols[2] !== undefined && cols[2] !== "" ? Number(cols[2]) : NaN,
      integratedExam:
        cols[3] !== undefined && cols[3] !== "" ? Number(cols[3]) : NaN,
    };
  });
}

function triggerCsvDownload(filename, headers, rows) {
  const csvContent = [
    headers.join(","),
    ...rows.map((r) =>
      r.map((cell) => `"${String(cell ?? "").replace(/"/g, '""')}"`).join(","),
    ),
  ].join("\n");
  const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export default function ImportExportPage() {
  const { selectedClass = "2BAC PC1", setHeaderActions } =
    useOutletContext() || {};
  const fileInputRef = useRef(null);
  const searchInputRef = useRef(null);

  const [classMetaMap, setClassMetaMap] = useState(CLASSES_DATA);
  const [isDragging, setIsDragging] = useState(false);
  const [uploadedFile, setUploadedFile] = useState({
    name: "2BAC_PC1_Massar_S1.xlsx",
    sizeKb: 42,
    uploadedAt: "Just now",
  });
  const [rawRows, setRawRows] = useState(INITIAL_SAMPLE_ROWS);

  const [statusFilter, setStatusFilter] = useState("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [skipDuplicates, setSkipDuplicates] = useState(false);

  const [editingRowId, setEditingRowId] = useState(null);
  const [editDraft, setEditDraft] = useState({
    massarCode: "",
    officialExam: "",
    integratedExam: "",
  });

  const [isSaving, setIsSaving] = useState(false);
  const [savedBanner, setSavedBanner] = useState(null);
  const [toast, setToast] = useState(null);

  const activeClassMeta =
    classMetaMap[selectedClass] || classMetaMap["2BAC PC1"];

  const showToast = useCallback((message, tone = "success") => {
    setToast({ message, tone });
    setTimeout(
      () => setToast((prev) => (prev?.message === message ? null : prev)),
      3600,
    );
  }, []);

  const handleDownloadSample = useCallback(() => {
    triggerCsvDownload(
      `MassarAI_Template_${selectedClass.replace(/\s+/g, "_")}.csv`,
      [
        "Massar Code",
        "Student Name",
        "Official Exam (/20)",
        "Integrated Exam (/20)",
      ],
      [
        ["K130492811", "Youssef Benali", "16.50", "17.00"],
        ["K130518392", "Salma El Idrissi", "18.25", "17.50"],
        ["K130774501", "Hiba Mansouri", "15.50", "16.25"],
      ],
    );
    showToast("Sample Massar template downloaded.");
  }, [selectedClass, showToast]);

  // Reset saved banner on class change
  useEffect(() => {
    setSavedBanner(null);
  }, [selectedClass]);

  // Inject "Download Sample .xlsx" button into AppLayout's header
  useEffect(() => {
    if (!setHeaderActions) return;
    setHeaderActions(
      <button
        type="button"
        onClick={handleDownloadSample}
        className="inline-flex items-center gap-gutter-xs px-gutter-md py-2 rounded-2xl bg-light-surface border border-light-outline-variant text-light-on-surface font-label text-label-lg hover:bg-light-surface-container-low transition-colors duration-state-change"
      >
        <Download className="w-4 h-4 text-light-primary" />
        <span>Download Sample .xlsx</span>
      </button>,
    );
    return () => setHeaderActions(null);
  }, [setHeaderActions, handleDownloadSample]);

  useEffect(() => {
    const onKeyDown = (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        searchInputRef.current?.focus();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  const validatedRows = useMemo(
    () =>
      rawRows.map((row) => ({
        ...row,
        validation: validateRow(
          row,
          activeClassMeta.existingCodes,
          selectedClass,
        ),
      })),
    [rawRows, activeClassMeta.existingCodes, selectedClass],
  );

  const counts = useMemo(() => {
    const valid = validatedRows.filter(
      (r) => r.validation.status === "valid",
    ).length;
    const duplicate = validatedRows.filter(
      (r) => r.validation.status === "duplicate",
    ).length;
    const invalid = validatedRows.filter(
      (r) => r.validation.status === "invalid",
    ).length;
    return {
      total: validatedRows.length,
      valid,
      duplicate,
      invalid,
      readyToSave: skipDuplicates ? valid : valid + duplicate,
    };
  }, [validatedRows, skipDuplicates]);

  const filteredRows = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return validatedRows.filter((row) => {
      const matchesStatus =
        statusFilter === "all" || row.validation.status === statusFilter;
      const matchesQuery =
        !q ||
        row.name.toLowerCase().includes(q) ||
        row.massarCode.toLowerCase().includes(q);
      return matchesStatus && matchesQuery;
    });
  }, [validatedRows, statusFilter, searchQuery]);

  const handleFileAccepted = (file) => {
    if (!file) return;
    const ext = file.name.split(".").pop()?.toLowerCase();
    if (!["xlsx", "xls", "csv"].includes(ext)) {
      showToast(
        "Please upload a valid .xlsx, .xls, or .csv Massar sheet.",
        "error",
      );
      return;
    }

    setUploadedFile({
      name: file.name,
      sizeKb: Math.max(1, Math.round(file.size / 1024)),
      uploadedAt: "Just now",
    });
    setSavedBanner(null);
    setEditingRowId(null);

    if (ext === "csv") {
      const reader = new FileReader();
      reader.onload = (ev) => {
        const parsed = parseCsvText(String(ev.target?.result || ""));
        if (parsed.length > 0) {
          setRawRows(parsed);
          showToast(`Parsed ${parsed.length} rows from ${file.name}`);
        } else {
          showToast(
            "CSV had no data rows — loaded sample preview instead.",
            "error",
          );
        }
      };
      reader.readAsText(file);
    } else {
      setRawRows(INITIAL_SAMPLE_ROWS);
      showToast(
        `Loaded ${file.name} (${INITIAL_SAMPLE_ROWS.length} rows detected)`,
      );
    }
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setIsDragging(false);
    handleFileAccepted(e.dataTransfer.files?.[0]);
  };

  const startInlineEdit = (row) => {
    setEditingRowId(row.id);
    setEditDraft({
      massarCode: row.massarCode,
      officialExam: Number.isNaN(row.officialExam)
        ? ""
        : String(row.officialExam),
      integratedExam: Number.isNaN(row.integratedExam)
        ? ""
        : String(row.integratedExam),
    });
  };

  const saveInlineEdit = (rowId) => {
    setRawRows((prev) =>
      prev.map((row) =>
        row.id === rowId
          ? {
              ...row,
              massarCode: editDraft.massarCode.trim().toUpperCase(),
              officialExam:
                editDraft.officialExam === ""
                  ? NaN
                  : Number(editDraft.officialExam),
              integratedExam:
                editDraft.integratedExam === ""
                  ? NaN
                  : Number(editDraft.integratedExam),
            }
          : row,
      ),
    );
    setEditingRowId(null);
    showToast("Row updated and re-validated.");
  };

  const handleConfirmImport = () => {
    if (counts.readyToSave === 0 || isSaving) return;
    setIsSaving(true);
    setTimeout(() => {
      const importedRows = validatedRows.filter(
        (r) =>
          r.validation.status === "valid" ||
          (!skipDuplicates && r.validation.status === "duplicate"),
      );
      const newCodes = importedRows
        .filter((r) => r.validation.status === "valid")
        .map((r) => r.massarCode.toUpperCase());

      setClassMetaMap((prev) => {
        const current = prev[selectedClass] || prev["2BAC PC1"];
        return {
          ...prev,
          [selectedClass]: {
            ...current,
            verifiedCount: current.verifiedCount + newCodes.length,
            existingCodes: Array.from(
              new Set([...current.existingCodes, ...newCodes]),
            ),
          },
        };
      });

      setIsSaving(false);
      setSavedBanner({
        count: importedRows.length,
        className: selectedClass,
        semester: activeClassMeta.shortSem,
      });
      showToast(
        `Saved ${importedRows.length} students into ${selectedClass} · ${activeClassMeta.shortSem}`,
      );
    }, 550);
  };

  const handleResetPreview = () => {
    setRawRows([]);
    setUploadedFile(null);
    setSavedBanner(null);
    setEditingRowId(null);
    showToast("Import queue cleared.");
  };

  const handleReloadDemo = () => {
    setRawRows(INITIAL_SAMPLE_ROWS);
    setUploadedFile({
      name: `${selectedClass.replace(/\s+/g, "_")}_Massar_${activeClassMeta.shortSem}.xlsx`,
      sizeKb: 42,
      uploadedAt: "Just now",
    });
    setSavedBanner(null);
    showToast("Demo Massar sheet loaded.");
  };

  const handleExportMassar = (format) => {
    const cleanClass = selectedClass.replace(/\s+/g, "_");
    const exportRows = validatedRows
      .filter((r) => r.validation.status !== "invalid")
      .map((r) => [
        r.massarCode,
        r.name,
        r.officialExam.toFixed(2),
        r.integratedExam.toFixed(2),
        ((r.officialExam + r.integratedExam) / 2).toFixed(2),
      ]);

    if (format === "csv") {
      triggerCsvDownload(
        `${cleanClass}_${activeClassMeta.shortSem}_Gradebook.csv`,
        [
          "Massar Code",
          "Student Name",
          "Official Exam",
          "Integrated Exam",
          "Exam Avg (/20)",
        ],
        exportRows,
      );
      showToast(`Exported ${cleanClass} Gradebook CSV.`);
    } else {
      triggerCsvDownload(
        `${cleanClass}_${activeClassMeta.shortSem}_Massar_Export.csv`,
        ["Code Massar", "Nom Complet", "Note CC1", "Note CC2", "Moyenne /20"],
        exportRows,
      );
      showToast(`Massar-compatible sheet exported for ${selectedClass}.`);
    }
  };

  return (
    <>
      {/* Post-Save Confirmation Banner */}
      {savedBanner && (
        <div className="rounded-2xl bg-light-secondary-container/70 border border-light-primary/30 p-gutter-md flex flex-col sm:flex-row sm:items-center sm:justify-between gap-gutter-sm">
          <div className="flex items-center gap-gutter-sm text-light-on-secondary-container">
            <CheckCircle2 className="w-5 h-5 text-light-primary shrink-0" />
            <span className="font-label text-label-lg">
              Imported {savedBanner.count} students into {savedBanner.className}{" "}
              · {savedBanner.semester}. Normalized /20 averages are ready.
            </span>
          </div>
          <Link
            to="/gradebook"
            className="inline-flex items-center gap-gutter-xs px-gutter-md py-1.5 rounded-2xl bg-light-primary text-light-on-primary font-label text-label-md hover:bg-light-primary-container transition-colors self-start sm:self-auto"
          >
            <span>Open Gradebook</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      )}

      {/* 1. TOP ACTION GRID (65% Import / 35% Export) */}
      <section
        aria-label="Import and Export Actions"
        className="grid grid-cols-1 xl:grid-cols-[65%_1fr] gap-gutter-lg items-stretch"
      >
        <article className="h-full rounded-2xl bg-light-surface border border-light-outline-variant p-gutter-lg flex flex-col justify-between gap-gutter-md">
          <header className="flex items-center justify-between gap-gutter-sm">
            <h2 className="font-headline text-title-lg font-semibold text-light-on-surface">
              Import Official Massar Sheet
            </h2>
            <span className="font-mono text-mono-sm text-light-on-surface-variant">
              .xlsx / .xls / .csv
            </span>
          </header>

          <input
            ref={fileInputRef}
            type="file"
            accept=".xlsx,.xls,.csv"
            className="hidden"
            onChange={(e) => {
              handleFileAccepted(e.target.files?.[0]);
              e.target.value = "";
            }}
          />

          <div
            onDragOver={(e) => {
              e.preventDefault();
              setIsDragging(true);
            }}
            onDragLeave={() => setIsDragging(false)}
            onDrop={handleDrop}
            className={`rounded-2xl border-2 border-dashed p-gutter-xl flex flex-col items-center justify-center text-center gap-gutter-md transition-colors duration-state-change ${
              isDragging
                ? "border-light-primary bg-light-secondary-container/40"
                : "border-light-primary/40 bg-light-surface-container-low"
            }`}
          >
            <div className="w-12 h-12 rounded-full bg-light-secondary-container text-light-primary flex items-center justify-center">
              <Upload className="w-6 h-6" aria-hidden="true" />
            </div>
            <div className="flex flex-col gap-gutter-xs max-w-md">
              <h3 className="font-headline text-title-md font-semibold text-light-on-surface">
                {isDragging
                  ? "Release to parse Massar sheet"
                  : "Drop your official Massar .xlsx file here"}
              </h3>
              <p className="font-body text-body-sm text-light-on-surface-variant">
                Supports Massar S1/S2 templates (.xlsx, .xls, .csv) up to 10 MB
                · Auto-maps Massar Code, Student Name, and Grades
              </p>
            </div>
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex items-center justify-center gap-gutter-xs px-gutter-lg py-2.5 rounded-2xl bg-light-primary text-light-on-primary font-label text-label-lg hover:bg-light-primary-container focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary transition-colors duration-state-change"
            >
              <FolderOpen className="w-4 h-4" aria-hidden="true" />
              <span>Browse Excel File</span>
            </button>
          </div>

          {uploadedFile ? (
            <div className="rounded-2xl bg-light-surface-container-low border border-light-outline-variant p-gutter-md flex flex-wrap items-center justify-between gap-gutter-sm">
              <div className="flex items-center gap-gutter-md min-w-0">
                <div className="w-9 h-9 rounded-xl bg-light-secondary-container text-light-primary flex items-center justify-center shrink-0">
                  <FileSpreadsheet className="w-5 h-5" aria-hidden="true" />
                </div>
                <div className="flex flex-col min-w-0">
                  <span className="font-mono text-mono-sm text-light-on-surface truncate">
                    {uploadedFile.name}
                  </span>
                  <span className="font-body text-body-sm text-light-on-surface-variant tabular-nums">
                    {counts.total} rows parsed · {uploadedFile.sizeKb} KB ·{" "}
                    {uploadedFile.uploadedAt}
                  </span>
                </div>
              </div>
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="px-gutter-md py-1.5 rounded-2xl font-label text-label-md text-light-primary hover:bg-light-secondary-container transition-colors duration-state-change"
              >
                Replace
              </button>
            </div>
          ) : (
            <div className="rounded-2xl bg-light-surface-container-low border border-light-outline-variant p-gutter-md flex items-center justify-between gap-gutter-sm">
              <span className="font-body text-body-sm text-light-on-surface-variant">
                No file queued yet.
              </span>
              <button
                type="button"
                onClick={handleReloadDemo}
                className="inline-flex items-center gap-1.5 px-gutter-md py-1.5 rounded-2xl font-label text-label-md text-light-primary hover:bg-light-secondary-container transition-colors"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Load Demo Sheet</span>
              </button>
            </div>
          )}
        </article>

        <article className="h-full relative overflow-hidden rounded-2xl bg-dark-surface text-dark-on-surface border border-dark-outline-variant p-gutter-lg flex flex-col justify-between gap-gutter-md">
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-emerald-ambient pointer-events-none"
          />
          <div className="relative z-10 flex flex-col gap-gutter-md">
            <span className="self-start inline-flex items-center px-gutter-sm py-1 rounded-full bg-dark-secondary-container border border-dark-outline-variant text-dark-on-secondary-container font-label text-label-sm">
              Massar-Compatible .xlsx
            </span>
            <div className="flex flex-col gap-gutter-xs">
              <h2 className="font-headline text-headline-md font-semibold text-dark-on-surface">
                Export Final Class Grades
              </h2>
              <p className="font-body text-body-sm text-dark-on-surface-variant">
                Exports normalized /20 averages and preserves official Massar
                column headers for direct portal upload.
              </p>
            </div>
            <div className="rounded-2xl bg-dark-surface-container border border-dark-outline-variant p-gutter-md">
              <p className="font-mono text-mono-sm text-dark-on-surface tabular-nums">
                {selectedClass} · {activeClassMeta.verifiedCount} verified
                students · Avg {activeClassMeta.avg.toFixed(2)} / 20
              </p>
            </div>
          </div>

          <div className="relative z-10 flex flex-col gap-gutter-sm">
            <button
              type="button"
              onClick={() => handleExportMassar("xlsx")}
              className="w-full inline-flex items-center justify-center gap-gutter-xs px-gutter-lg py-3 rounded-2xl bg-dark-primary text-dark-on-primary font-label text-label-lg hover:bg-dark-primary-container hover:text-dark-on-primary-container transition-colors duration-state-change"
            >
              <Download className="w-4 h-4" aria-hidden="true" />
              <span>Export Massar .xlsx</span>
            </button>
            <button
              type="button"
              onClick={() => handleExportMassar("csv")}
              className="w-full inline-flex items-center justify-center px-gutter-lg py-2.5 rounded-2xl border border-dark-outline-variant text-dark-on-surface font-label text-label-lg hover:bg-dark-surface-container transition-colors duration-state-change"
            >
              <span>Export Gradebook CSV</span>
            </button>
          </div>
        </article>
      </section>

      {/* 2. VALIDATION SUMMARY STRIP */}
      <section
        aria-label="Validation Summary"
        className="grid grid-cols-2 lg:grid-cols-4 gap-gutter-md items-stretch"
      >
        {[
          {
            key: "all",
            label: "Rows Parsed",
            value: counts.total,
            numClass: "text-light-on-surface",
            iconBg:
              "bg-light-surface-container-low border border-light-outline-variant text-light-on-surface-variant",
            Icon: ListChecks,
          },
          {
            key: "valid",
            label: "Valid & Ready",
            value: counts.valid,
            numClass: "text-light-primary",
            iconBg: "bg-light-secondary-container text-light-primary",
            Icon: CheckCircle2,
          },
          {
            key: "duplicate",
            label: "Duplicates",
            value: counts.duplicate,
            numClass: "text-light-tertiary",
            iconBg: "bg-light-error-container/60 text-light-tertiary",
            Icon: Copy,
          },
          {
            key: "invalid",
            label: "Errors to Fix",
            value: counts.invalid,
            numClass: "text-light-error",
            iconBg: "bg-light-error-container text-light-error",
            Icon: AlertCircle,
          },
        ].map(({ key, label, value, numClass, iconBg, Icon }) => {
          const isActive = statusFilter === key;
          return (
            <button
              key={key}
              type="button"
              onClick={() => setStatusFilter(key)}
              className={`text-left rounded-2xl bg-light-surface border p-gutter-md flex items-center justify-between gap-gutter-sm transition-all duration-state-change ${
                isActive
                  ? "border-light-primary ring-1 ring-light-primary/30"
                  : "border-light-outline-variant hover:border-light-primary/40"
              }`}
            >
              <div className="flex flex-col gap-0.5">
                <span className="font-label text-label-md text-light-on-surface-variant">
                  {label}
                </span>
                <span
                  className={`font-headline text-headline-md font-semibold tabular-nums ${numClass}`}
                >
                  {value}
                </span>
              </div>
              <span
                className={`w-9 h-9 rounded-full flex items-center justify-center shrink-0 ${iconBg}`}
              >
                <Icon className="w-4 h-4" aria-hidden="true" />
              </span>
            </button>
          );
        })}
      </section>

      {/* 3. ROW VALIDATION PREVIEW TABLE */}
      <section
        aria-label="Import Preview and Validation"
        className="rounded-2xl bg-light-surface border border-light-outline-variant overflow-hidden flex flex-col"
      >
        <header className="p-gutter-lg border-b border-light-outline-variant flex flex-col xl:flex-row xl:items-center xl:justify-between gap-gutter-md">
          <div className="flex flex-wrap items-center gap-gutter-md">
            <h2 className="font-headline text-title-lg font-semibold text-light-on-surface">
              Import Preview &amp; Validation
            </h2>
            <div
              className="flex flex-wrap items-center gap-gutter-xs"
              role="group"
              aria-label="Filter validation rows"
            >
              {[
                { id: "all", label: `All (${counts.total})` },
                { id: "valid", label: `Valid (${counts.valid})` },
                { id: "duplicate", label: `Duplicates (${counts.duplicate})` },
                { id: "invalid", label: `Errors (${counts.invalid})` },
              ].map((pill) => {
                const active = statusFilter === pill.id;
                return (
                  <button
                    key={pill.id}
                    type="button"
                    onClick={() => setStatusFilter(pill.id)}
                    className={`px-gutter-md py-1.5 rounded-full font-label text-label-md transition-colors duration-state-change ${
                      active
                        ? "bg-light-primary text-light-on-primary"
                        : "bg-light-surface-container-low border border-light-outline-variant text-light-on-surface-variant hover:text-light-on-surface"
                    }`}
                  >
                    {pill.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center gap-gutter-md">
            <label className="relative flex items-center w-full sm:w-64">
              <span className="sr-only">Search name or Massar code</span>
              <Search
                className="w-4 h-4 absolute left-3.5 text-light-on-surface-variant pointer-events-none"
                aria-hidden="true"
              />
              <input
                ref={searchInputRef}
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search name or code (⌘K)..."
                className="w-full pl-9 pr-gutter-md py-2 rounded-2xl border border-light-outline-variant bg-light-surface text-light-on-surface font-body text-body-sm placeholder:text-light-on-surface-variant focus:border-light-primary focus:ring-1 focus:ring-light-primary transition-colors duration-state-change"
              />
            </label>

            <label className="inline-flex items-center gap-gutter-sm cursor-pointer select-none">
              <input
                type="checkbox"
                checked={skipDuplicates}
                onChange={(e) => setSkipDuplicates(e.target.checked)}
                className="sr-only peer"
              />
              <span className="relative w-10 h-5 rounded-full bg-light-outline-variant peer-checked:bg-light-primary transition-colors duration-state-change after:content-[''] after:absolute after:top-0.5 after:left-0.5 after:w-4 after:h-4 after:rounded-full after:bg-light-surface after:transition-transform peer-checked:after:translate-x-5" />
              <span className="font-label text-label-md text-light-on-surface">
                Skip duplicate rows
              </span>
            </label>
          </div>
        </header>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-light-outline-variant bg-light-surface-container-low text-light-on-surface-variant font-label text-label-sm">
                <th className="py-3 px-gutter-md text-right">Row #</th>
                <th className="py-3 px-gutter-md">Status</th>
                <th className="py-3 px-gutter-md">Massar Code</th>
                <th className="py-3 px-gutter-md">Student Name</th>
                <th className="py-3 px-gutter-md text-right">
                  Official Exam (/20)
                </th>
                <th className="py-3 px-gutter-md text-right">
                  Integrated Exam (/20)
                </th>
                <th className="py-3 px-gutter-md">Validation Note</th>
                <th className="py-3 px-gutter-md text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-light-outline-variant font-body text-body-md">
              {filteredRows.length === 0 ? (
                <tr>
                  <td
                    colSpan={8}
                    className="py-12 px-gutter-lg text-center text-light-on-surface-variant"
                  >
                    {rawRows.length === 0
                      ? "Upload a Massar .xlsx or .csv file above to preview and validate student rows."
                      : "No rows match your current filter or search."}
                  </td>
                </tr>
              ) : (
                filteredRows.map((row) => {
                  const { status, errorField, note } = row.validation;
                  const isEditing = editingRowId === row.id;
                  const isSkippedDup = skipDuplicates && status === "duplicate";
                  const rowBg =
                    status === "invalid"
                      ? "bg-light-error-container/30 hover:bg-light-error-container/40"
                      : status === "duplicate"
                        ? isSkippedDup
                          ? "bg-light-surface-container-low/60 opacity-60"
                          : "bg-light-error-container/15 hover:bg-light-error-container/25"
                        : "hover:bg-light-surface-container-low";

                  return (
                    <tr
                      key={row.id}
                      className={`transition-colors duration-state-change ${rowBg}`}
                    >
                      <td className="py-3.5 px-gutter-md text-right font-mono text-mono-sm text-light-on-surface-variant tabular-nums">
                        {row.rowNumber}
                      </td>
                      <td className="py-3.5 px-gutter-md">
                        {status === "valid" && (
                          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full bg-light-secondary-container text-light-on-secondary-container font-label text-label-sm">
                            Valid
                          </span>
                        )}
                        {status === "duplicate" && (
                          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full bg-light-error-container/70 text-light-tertiary font-label text-label-sm">
                            {isSkippedDup ? "Skipped" : "Duplicate"}
                          </span>
                        )}
                        {status === "invalid" && (
                          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full bg-light-error-container text-light-on-error-container font-label text-label-sm">
                            Invalid
                          </span>
                        )}
                      </td>
                      <td className="py-3.5 px-gutter-md font-mono text-mono-sm tabular-nums">
                        {isEditing ? (
                          <input
                            type="text"
                            value={editDraft.massarCode}
                            onChange={(e) =>
                              setEditDraft((d) => ({
                                ...d,
                                massarCode: e.target.value,
                              }))
                            }
                            placeholder="K130492811"
                            className="w-32 px-2.5 py-1 rounded-xl border border-light-primary bg-light-surface font-mono text-mono-sm text-light-on-surface"
                          />
                        ) : row.massarCode ? (
                          <span
                            className={
                              errorField === "massarCode"
                                ? "text-light-error font-semibold"
                                : "text-light-on-surface"
                            }
                          >
                            {row.massarCode}
                          </span>
                        ) : (
                          <span className="text-light-error italic">
                            — (missing)
                          </span>
                        )}
                      </td>
                      <td className="py-3.5 px-gutter-md font-label text-label-lg text-light-on-surface">
                        {row.name}
                      </td>
                      <td className="py-3.5 px-gutter-md text-right font-mono text-mono-sm tabular-nums">
                        {isEditing ? (
                          <input
                            type="number"
                            step="0.25"
                            min="0"
                            max="20"
                            value={editDraft.officialExam}
                            onChange={(e) =>
                              setEditDraft((d) => ({
                                ...d,
                                officialExam: e.target.value,
                              }))
                            }
                            className="w-20 px-2 py-1 text-right rounded-xl border border-light-primary bg-light-surface font-mono text-mono-sm text-light-on-surface"
                          />
                        ) : (
                          <span
                            className={
                              errorField === "officialExam"
                                ? "text-light-error font-semibold"
                                : "text-light-on-surface"
                            }
                          >
                            {Number.isNaN(row.officialExam)
                              ? "—"
                              : row.officialExam.toFixed(2)}
                          </span>
                        )}
                      </td>
                      <td className="py-3.5 px-gutter-md text-right font-mono text-mono-sm tabular-nums">
                        {isEditing ? (
                          <input
                            type="number"
                            step="0.25"
                            min="0"
                            max="20"
                            value={editDraft.integratedExam}
                            onChange={(e) =>
                              setEditDraft((d) => ({
                                ...d,
                                integratedExam: e.target.value,
                              }))
                            }
                            className="w-20 px-2 py-1 text-right rounded-xl border border-light-primary bg-light-surface font-mono text-mono-sm text-light-on-surface"
                          />
                        ) : (
                          <span
                            className={
                              errorField === "integratedExam"
                                ? "text-light-error font-semibold"
                                : "text-light-on-surface"
                            }
                          >
                            {Number.isNaN(row.integratedExam)
                              ? "—"
                              : row.integratedExam.toFixed(2)}
                          </span>
                        )}
                      </td>
                      <td
                        className={`py-3.5 px-gutter-md font-body text-body-sm ${status === "invalid" ? "text-light-on-error-container" : status === "duplicate" ? "text-light-tertiary" : "text-light-on-surface-variant"}`}
                      >
                        {isSkippedDup ? "Duplicate skipped by toggle" : note}
                      </td>
                      <td className="py-3.5 px-gutter-md text-right">
                        {isEditing ? (
                          <div className="inline-flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => saveInlineEdit(row.id)}
                              aria-label="Save row fix"
                              className="p-1.5 rounded-xl bg-light-primary text-light-on-primary hover:bg-light-primary-container transition-colors"
                            >
                              <Check className="w-4 h-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() => setEditingRowId(null)}
                              aria-label="Cancel row edit"
                              className="p-1.5 rounded-xl bg-light-surface-container text-light-on-surface-variant hover:text-light-on-surface transition-colors"
                            >
                              <X className="w-4 h-4" />
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() => startInlineEdit(row)}
                            className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-xl font-label text-label-sm transition-colors ${
                              status === "invalid"
                                ? "bg-light-error text-light-on-error hover:opacity-90"
                                : "text-light-on-surface-variant hover:text-light-primary hover:bg-light-secondary-container/50"
                            }`}
                          >
                            <Pencil className="w-3.5 h-3.5" />
                            <span>{status === "invalid" ? "Fix" : "Edit"}</span>
                          </button>
                        )}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        <footer className="bg-light-background border-t border-light-outline-variant p-gutter-md sm:px-gutter-lg flex flex-col sm:flex-row sm:items-center sm:justify-between gap-gutter-md">
          <p className="font-body text-body-sm text-light-on-surface-variant tabular-nums">
            <strong className="text-light-on-surface font-semibold">
              {counts.readyToSave} rows
            </strong>{" "}
            ready to save into {selectedClass} · {activeClassMeta.shortSem}
            {counts.invalid > 0 &&
              ` (${counts.invalid} invalid rows will be skipped)`}
          </p>
          <div className="flex flex-wrap items-center gap-gutter-sm shrink-0">
            <button
              type="button"
              onClick={handleResetPreview}
              disabled={rawRows.length === 0}
              className="px-gutter-md py-2.5 rounded-2xl text-light-on-surface-variant hover:text-light-on-surface hover:bg-light-surface-container-low disabled:opacity-40 font-label text-label-lg transition-colors"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleConfirmImport}
              disabled={counts.readyToSave === 0 || isSaving}
              className="inline-flex items-center justify-center gap-gutter-xs px-gutter-lg py-2.5 rounded-2xl bg-light-primary text-light-on-primary font-label text-label-lg hover:bg-light-primary-container disabled:opacity-50 transition-colors"
            >
              {isSaving ? (
                <RefreshCw
                  className="w-4 h-4 animate-spin"
                  aria-hidden="true"
                />
              ) : (
                <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
              )}
              <span>
                {isSaving
                  ? "Saving..."
                  : `Confirm & Save (${counts.readyToSave} Students)`}
              </span>
            </button>
          </div>
        </footer>
      </section>

      {/* TOAST */}
      {toast && (
        <div
          role="status"
          className={`fixed bottom-6 right-6 z-50 flex items-center gap-gutter-sm px-gutter-md py-3 rounded-2xl border shadow-lg text-label-md font-label ${
            toast.tone === "error"
              ? "bg-light-error-container border-light-error/30 text-light-on-error-container"
              : "bg-dark-surface-container-lowest border-dark-outline-variant text-dark-on-surface"
          }`}
        >
          {toast.tone === "error" ? (
            <AlertCircle className="w-4 h-4 text-light-error shrink-0" />
          ) : (
            <CheckCircle2 className="w-4 h-4 text-dark-primary shrink-0" />
          )}
          <span>{toast.message}</span>
        </div>
      )}
    </>
  );
}
