import { useState, useMemo, useRef, useEffect, useCallback } from "react";
import { useOutletContext } from "react-router-dom";
import {
  X,
  ChevronDown,
  Download,
  Plus,
  BarChart3,
  AlertTriangle,
  Search,
  Info,
  Pencil,
  Trash2,
  CheckCircle2,
  AlertCircle,
  ArrowUpDown,
  Calculator,
} from "lucide-react";

const INITIAL_CLASSES = {
  "2BAC PC1": {
    semester: "Semester 1",
    shortSem: "S1",
    students: [
      {
        id: "s-1",
        massarCode: "K130518392",
        name: "Salma El Idrissi",
        oe: 18.25,
        ie: 17.5,
        p: 18,
        b: 0,
        a: 0,
        n: 0,
      },
      {
        id: "s-2",
        massarCode: "K130492811",
        name: "Youssef Benali",
        oe: 16.5,
        ie: 17.0,
        p: 15,
        b: 1,
        a: 0,
        n: 0,
      },
      {
        id: "s-3",
        massarCode: "K130774501",
        name: "Hiba Mansouri",
        oe: 15.5,
        ie: 16.25,
        p: 14,
        b: 0,
        a: 1,
        n: 1,
      },
      {
        id: "s-4",
        massarCode: "K130441029",
        name: "Amine Tazi",
        oe: 13.0,
        ie: 12.5,
        p: 10,
        b: 1,
        a: 2,
        n: 1,
      },
      {
        id: "s-5",
        massarCode: "K130992410",
        name: "Mehdi Alaoui",
        oe: 10.5,
        ie: 11.0,
        p: 8,
        b: 2,
        a: 2,
        n: 2,
      },
      {
        id: "s-6",
        massarCode: "K130602114",
        name: "Kenza Berrada",
        oe: 8.5,
        ie: 9.0,
        p: 5,
        b: 3,
        a: 5,
        n: 3,
      },
    ],
  },
  "1BAC SE2": {
    semester: "Semester 1",
    shortSem: "S1",
    students: [
      {
        id: "s-11",
        massarCode: "K140210884",
        name: "Ines Fassi Fihri",
        oe: 17.5,
        ie: 18.0,
        p: 16,
        b: 0,
        a: 0,
        n: 0,
      },
      {
        id: "s-12",
        massarCode: "K140331920",
        name: "Omar Chraibi",
        oe: 13.5,
        ie: 14.0,
        p: 11,
        b: 1,
        a: 1,
        n: 1,
      },
      {
        id: "s-13",
        massarCode: "K140419055",
        name: "Zineb Bennani",
        oe: 9.0,
        ie: 8.5,
        p: 4,
        b: 2,
        a: 4,
        n: 2,
      },
    ],
  },
  "TC S1": {
    semester: "Semester 1",
    shortSem: "S1",
    students: [
      {
        id: "s-21",
        massarCode: "K150112340",
        name: "Adam El Fassi",
        oe: 15.0,
        ie: 14.5,
        p: 12,
        b: 0,
        a: 1,
        n: 0,
      },
      {
        id: "s-22",
        massarCode: "K150298761",
        name: "Lina Kettani",
        oe: 16.25,
        ie: 15.75,
        p: 14,
        b: 0,
        a: 0,
        n: 0,
      },
    ],
  },
};

const clamp = (val, min, max) => Math.min(Math.max(val, min), max);

function computeMaxima(students) {
  return students.reduce(
    (acc, s) => ({
      maxP: Math.max(acc.maxP, Number(s.p) || 0),
      maxB: Math.max(acc.maxB, Number(s.b) || 0),
      maxA: Math.max(acc.maxA, Number(s.a) || 0),
      maxN: Math.max(acc.maxN, Number(s.n) || 0),
    }),
    { maxP: 0, maxB: 0, maxA: 0, maxN: 0 },
  );
}

function computeStudentMetrics(student, maxima) {
  const oe = clamp(Number(student.oe) || 0, 0, 20);
  const ie = clamp(Number(student.ie) || 0, 0, 20);
  const p = Math.max(Number(student.p) || 0, 0);
  const b = Math.max(Number(student.b) || 0, 0);
  const a = Math.max(Number(student.a) || 0, 0);
  const n = Math.max(Number(student.n) || 0, 0);

  const et = clamp((oe + ie) / 2, 0, 20);
  const pNorm = maxima.maxP > 0 ? clamp((5 * p) / maxima.maxP, 0, 5) : 0;
  const bNorm = maxima.maxB > 0 ? clamp(5 - (5 * b) / maxima.maxB, 0, 5) : 5;
  const aNorm = maxima.maxA > 0 ? clamp(5 - (5 * a) / maxima.maxA, 0, 5) : 5;
  const nNorm = maxima.maxN > 0 ? clamp(5 - (5 * n) / maxima.maxN, 0, 5) : 5;

  const ia = clamp(pNorm + bNorm + aNorm + nNorm, 0, 20);
  const gpa = clamp((ia + et) / 2, 0, 20);
  return { et, ia, gpa };
}

function triggerCsvExport(filename, rows) {
  const headers = [
    "Rank",
    "Massar Code",
    "Student Name",
    "Official Exam (/20)",
    "Integrated Exam (/20)",
    "Exam Avg (ET)",
    "Participation (P)",
    "Behavior (B)",
    "Absence (A)",
    "Notebook (N)",
    "IA Total (/20)",
    "Final GPA (/20)",
  ];
  const csv = [
    headers.join(","),
    ...rows.map((r) =>
      [
        r.rank,
        r.massarCode,
        r.name,
        Number(r.oe).toFixed(2),
        Number(r.ie).toFixed(2),
        r.et.toFixed(2),
        r.p,
        r.b,
        r.a,
        r.n,
        r.ia.toFixed(2),
        r.gpa.toFixed(2),
      ]
        .map((cell) => `"${String(cell).replace(/"/g, '""')}"`)
        .join(","),
    ),
  ].join("\n");
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

const EMPTY_FORM = {
  id: null,
  massarCode: "",
  name: "",
  oe: "14.00",
  ie: "14.00",
  p: "10",
  b: "0",
  a: "0",
  n: "0",
};
const SORT_LABELS = {
  "gpa-desc": "GPA High → Low",
  "gpa-asc": "GPA Low → High",
  "name-asc": "Name A → Z",
};

export default function GradebookPage() {
  const { selectedClass = "2BAC PC1", setHeaderActions } =
    useOutletContext() || {};
  const searchInputRef = useRef(null);

  const [classesMap, setClassesMap] = useState(INITIAL_CLASSES);
  const [searchQuery, setSearchQuery] = useState("");
  const [gpaFilter, setGpaFilter] = useState("all");
  const [sortBy, setSortBy] = useState("gpa-desc");
  const [sortMenuOpen, setSortMenuOpen] = useState(false);
  const [showFormulaInfo, setShowFormulaInfo] = useState(false);

  const [modalMode, setModalMode] = useState(null);
  const [formState, setFormState] = useState(EMPTY_FORM);
  const [formError, setFormError] = useState(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState(null);
  const [toast, setToast] = useState(null);

  const activeClass = classesMap[selectedClass] || classesMap["2BAC PC1"];
  const students = activeClass.students;

  const showToast = useCallback((message, tone = "success") => {
    setToast({ message, tone });
    setTimeout(
      () => setToast((prev) => (prev?.message === message ? null : prev)),
      3200,
    );
  }, []);

  const { maxima, enrichedStudents, stats } = useMemo(() => {
    const maxVals = computeMaxima(students);
    const withMetrics = students.map((s) => ({
      ...s,
      ...computeStudentMetrics(s, maxVals),
    }));
    const rankedIds = [...withMetrics]
      .sort((a, b) => b.gpa - a.gpa)
      .map((s) => s.id);
    const ranked = withMetrics.map((s) => ({
      ...s,
      rank: rankedIds.indexOf(s.id) + 1,
    }));

    const count = ranked.length;
    const avgGpa = count
      ? ranked.reduce((sum, s) => sum + s.gpa, 0) / count
      : 0;
    const avgOe = count
      ? ranked.reduce((sum, s) => sum + (Number(s.oe) || 0), 0) / count
      : 0;
    const avgIe = count
      ? ranked.reduce((sum, s) => sum + (Number(s.ie) || 0), 0) / count
      : 0;
    const avgIa = count ? ranked.reduce((sum, s) => sum + s.ia, 0) / count : 0;
    const topCount = ranked.filter((s) => s.gpa >= 16).length;
    const passingCount = ranked.filter((s) => s.gpa >= 10 && s.gpa < 16).length;
    const riskCount = ranked.filter((s) => s.gpa < 10).length;
    const passRate = count ? ((count - riskCount) / count) * 100 : 0;

    return {
      maxima: maxVals,
      enrichedStudents: ranked,
      stats: {
        count,
        avgGpa,
        avgOe,
        avgIe,
        avgIa,
        topCount,
        passingCount,
        riskCount,
        passRate,
      },
    };
  }, [students]);

  const openAddModal = useCallback(() => {
    setFormState(EMPTY_FORM);
    setFormError(null);
    setConfirmDeleteId(null);
    setModalMode("add");
  }, []);

  const handleExport = useCallback(() => {
    const cleanClass = selectedClass.replace(/\s+/g, "_");
    triggerCsvExport(
      `${cleanClass}_${activeClass.shortSem}_Gradebook.csv`,
      enrichedStudents,
    );
    showToast(
      `Exported ${selectedClass} gradebook (${enrichedStudents.length} students).`,
    );
  }, [selectedClass, activeClass.shortSem, enrichedStudents, showToast]);

  // Inject "Export .xlsx" and "+ Add Student" into AppLayout's top header
  useEffect(() => {
    if (!setHeaderActions) return;
    setHeaderActions(
      <>
        <button
          type="button"
          onClick={handleExport}
          className="inline-flex items-center gap-gutter-xs px-gutter-md py-2 rounded-2xl bg-light-surface border border-light-outline-variant text-light-on-surface font-label text-label-lg hover:bg-light-surface-container-low transition-colors duration-state-change"
        >
          <Download className="w-4 h-4 text-light-primary" />
          <span>Export .xlsx</span>
        </button>

        <button
          type="button"
          onClick={openAddModal}
          className="inline-flex items-center justify-center gap-gutter-xs px-gutter-md py-2 rounded-2xl bg-light-primary text-light-on-primary font-label text-label-lg hover:bg-light-primary-container focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary transition-colors duration-state-change"
        >
          <Plus className="w-4 h-4" />
          <span>Add Student</span>
        </button>
      </>,
    );
    return () => setHeaderActions(null);
  }, [setHeaderActions, handleExport, openAddModal]);

  useEffect(() => {
    const onKeyDown = (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        searchInputRef.current?.focus();
      }
      if (e.key === "Escape") {
        setModalMode(null);
        setSortMenuOpen(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  const visibleStudents = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const filtered = enrichedStudents.filter((s) => {
      const matchesSearch =
        !q ||
        s.name.toLowerCase().includes(q) ||
        s.massarCode.toLowerCase().includes(q);
      const matchesFilter =
        gpaFilter === "all" ||
        (gpaFilter === "top" && s.gpa >= 16) ||
        (gpaFilter === "passing" && s.gpa >= 10 && s.gpa < 16) ||
        (gpaFilter === "risk" && s.gpa < 10);
      return matchesSearch && matchesFilter;
    });

    return [...filtered].sort((a, b) => {
      if (sortBy === "gpa-desc") return b.gpa - a.gpa;
      if (sortBy === "gpa-asc") return a.gpa - b.gpa;
      if (sortBy === "name-asc") return a.name.localeCompare(b.name);
      return a.rank - b.rank;
    });
  }, [enrichedStudents, searchQuery, gpaFilter, sortBy]);

  const modalPreview = useMemo(() => {
    if (!modalMode) return null;
    const draftStudent = {
      oe: Number(formState.oe) || 0,
      ie: Number(formState.ie) || 0,
      p: Number(formState.p) || 0,
      b: Number(formState.b) || 0,
      a: Number(formState.a) || 0,
      n: Number(formState.n) || 0,
    };
    const simulatedRoster =
      modalMode === "edit"
        ? students.map((s) =>
            s.id === formState.id ? { ...s, ...draftStudent } : s,
          )
        : [...students, draftStudent];
    return computeStudentMetrics(draftStudent, computeMaxima(simulatedRoster));
  }, [modalMode, formState, students]);

  const updateCell = (studentId, field, rawValue) => {
    const num = rawValue === "" ? "" : Number(rawValue);
    setClassesMap((prev) => ({
      ...prev,
      [selectedClass]: {
        ...prev[selectedClass],
        students: prev[selectedClass].students.map((s) =>
          s.id === studentId
            ? {
                ...s,
                [field]:
                  rawValue === "" ? 0 : Number.isNaN(num) ? s[field] : num,
              }
            : s,
        ),
      },
    }));
  };

  const clampCellOnBlur = (studentId, field) => {
    const isExam = field === "oe" || field === "ie";
    setClassesMap((prev) => ({
      ...prev,
      [selectedClass]: {
        ...prev[selectedClass],
        students: prev[selectedClass].students.map((s) => {
          if (s.id !== studentId) return s;
          const val = Number(s[field]) || 0;
          return {
            ...s,
            [field]: isExam ? clamp(val, 0, 20) : Math.max(0, Math.round(val)),
          };
        }),
      },
    }));
  };

  const openEditModal = (student) => {
    setFormState({
      id: student.id,
      massarCode: student.massarCode,
      name: student.name,
      oe: String(student.oe),
      ie: String(student.ie),
      p: String(student.p),
      b: String(student.b),
      a: String(student.a),
      n: String(student.n),
    });
    setFormError(null);
    setConfirmDeleteId(null);
    setModalMode("edit");
  };

  const handleSaveModal = (e) => {
    e.preventDefault();
    const cleanCode = formState.massarCode.trim().toUpperCase();
    const cleanName = formState.name.trim();
    if (!cleanCode)
      return setFormError("Massar code is required (e.g. K130492811).");
    if (!cleanName) return setFormError("Student full name is required.");
    if (
      students.some(
        (s) =>
          s.massarCode.toUpperCase() === cleanCode && s.id !== formState.id,
      )
    ) {
      return setFormError(
        `Massar code ${cleanCode} already exists in ${selectedClass}.`,
      );
    }

    const payload = {
      id: modalMode === "edit" ? formState.id : `s-${Date.now()}`,
      massarCode: cleanCode,
      name: cleanName,
      oe: clamp(Number(formState.oe) || 0, 0, 20),
      ie: clamp(Number(formState.ie) || 0, 0, 20),
      p: Math.max(0, Math.round(Number(formState.p) || 0)),
      b: Math.max(0, Math.round(Number(formState.b) || 0)),
      a: Math.max(0, Math.round(Number(formState.a) || 0)),
      n: Math.max(0, Math.round(Number(formState.n) || 0)),
    };

    setClassesMap((prev) => {
      const list = prev[selectedClass].students;
      const nextList =
        modalMode === "edit"
          ? list.map((s) => (s.id === payload.id ? payload : s))
          : [...list, payload];
      return {
        ...prev,
        [selectedClass]: { ...prev[selectedClass], students: nextList },
      };
    });

    setModalMode(null);
    showToast(
      modalMode === "edit"
        ? `Updated ${payload.name} and recalculated class ranks.`
        : `Added ${payload.name} to ${selectedClass}.`,
    );
  };

  const handleDeleteStudent = (studentId, studentName) => {
    setClassesMap((prev) => ({
      ...prev,
      [selectedClass]: {
        ...prev[selectedClass],
        students: prev[selectedClass].students.filter(
          (s) => s.id !== studentId,
        ),
      },
    }));
    setModalMode(null);
    setConfirmDeleteId(null);
    showToast(`Removed ${studentName} from ${selectedClass}.`);
  };

  return (
    <>
      {/* 1. LIVE CLASS KPI & NORMALIZATION STRIP */}
      <section
        aria-label="Gradebook Metrics"
        className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-gutter-md items-stretch"
      >
        <article className="h-full rounded-2xl bg-light-surface border border-light-outline-variant p-gutter-md flex flex-col justify-between gap-gutter-sm">
          <span className="font-label text-label-md text-light-on-surface-variant">
            Class Average
          </span>
          <div className="flex items-baseline justify-between gap-gutter-sm">
            <span className="font-headline text-headline-md font-semibold text-light-primary tabular-nums">
              {stats.avgGpa.toFixed(2)} / 20
            </span>
            <BarChart3
              className="w-5 h-5 text-light-primary shrink-0"
              aria-hidden="true"
            />
          </div>
        </article>

        <article className="h-full rounded-2xl bg-light-surface border border-light-outline-variant p-gutter-md flex flex-col justify-between gap-gutter-sm">
          <span className="font-label text-label-md text-light-on-surface-variant">
            Pass Rate (≥ 10)
          </span>
          <div className="flex items-center justify-between gap-gutter-sm">
            <span className="font-headline text-headline-md font-semibold text-light-on-surface tabular-nums">
              {stats.passRate.toFixed(1)}%
            </span>
            <span className="px-2.5 py-0.5 rounded-full bg-light-secondary-container text-light-on-secondary-container font-label text-label-sm tabular-nums">
              {stats.count - stats.riskCount}/{stats.count}
            </span>
          </div>
        </article>

        <article className="h-full rounded-2xl bg-light-surface border border-light-outline-variant p-gutter-md flex flex-col justify-between gap-gutter-sm">
          <span className="font-label text-label-md text-light-on-surface-variant">
            At-Risk (&lt; 10)
          </span>
          <div className="flex items-center justify-between gap-gutter-sm">
            <span className="font-headline text-headline-md font-semibold text-light-tertiary tabular-nums">
              {stats.riskCount} {stats.riskCount === 1 ? "Student" : "Students"}
            </span>
            <AlertTriangle
              className="w-5 h-5 text-light-tertiary shrink-0"
              aria-hidden="true"
            />
          </div>
        </article>

        <article className="h-full relative overflow-hidden rounded-2xl bg-dark-surface text-dark-on-surface border border-dark-outline-variant p-gutter-md flex flex-col justify-between gap-gutter-sm">
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-emerald-ambient pointer-events-none"
          />
          <div className="relative z-10 flex items-center justify-between gap-gutter-xs">
            <span className="font-label text-label-sm text-dark-on-surface-variant">
              Live Class Maxima
            </span>
            <span className="font-label text-label-sm text-dark-primary">
              Auto-normalized /20
            </span>
          </div>
          <p className="relative z-10 font-mono text-mono-sm text-dark-primary tabular-nums">
            Max P: {maxima.maxP} · B: {maxima.maxB} · A: {maxima.maxA} · N:{" "}
            {maxima.maxN}
          </p>
        </article>
      </section>

      {/* Collapsible Formula Info Drawer */}
      {showFormulaInfo && (
        <section className="rounded-2xl bg-light-surface-container-low border border-light-outline-variant p-gutter-md flex flex-col sm:flex-row sm:items-center sm:justify-between gap-gutter-md">
          <div className="flex items-start gap-gutter-sm">
            <Calculator className="w-5 h-5 text-light-primary shrink-0 mt-0.5" />
            <div className="flex flex-col gap-1">
              <h2 className="font-headline text-title-md font-semibold text-light-on-surface">
                MassarAI Normalized /20 Formula
              </h2>
              <p className="font-mono text-mono-sm text-light-on-surface-variant">
                ET = (OE + IE) / 2 · P_norm = 5 × (P / MaxP) · B,A,N_norm = 5 −
                5 × (score / Max) · IA = P + B + A + N · GPA = (IA + ET) / 2
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setShowFormulaInfo(false)}
            className="self-start sm:self-center p-1.5 rounded-xl text-light-on-surface-variant hover:text-light-on-surface hover:bg-light-surface-container"
            aria-label="Close formula info"
          >
            <X className="w-4 h-4" />
          </button>
        </section>
      )}

      {/* 2. INTERACTIVE SPREADSHEET GRADEBOOK CARD */}
      <section
        aria-label="Interactive Gradebook Table"
        className="rounded-2xl bg-light-surface border border-light-outline-variant overflow-hidden flex flex-col"
      >
        <header className="p-gutter-lg border-b border-light-outline-variant flex flex-col xl:flex-row xl:items-center xl:justify-between gap-gutter-md">
          <div className="flex flex-col sm:flex-row sm:items-center gap-gutter-md">
            <label className="relative flex items-center w-full sm:w-64">
              <span className="sr-only">Search student or Massar code</span>
              <Search
                className="w-4 h-4 absolute left-3.5 text-light-on-surface-variant pointer-events-none"
                aria-hidden="true"
              />
              <input
                ref={searchInputRef}
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search student or code (⌘K)..."
                className="w-full pl-9 pr-gutter-md py-2 rounded-2xl border border-light-outline-variant bg-light-surface text-light-on-surface font-body text-body-sm placeholder:text-light-on-surface-variant focus:border-light-primary focus:ring-1 focus:ring-light-primary transition-colors"
              />
            </label>

            <div
              className="flex flex-wrap items-center gap-gutter-xs"
              role="group"
              aria-label="Filter students by GPA"
            >
              {[
                { id: "all", label: `All (${stats.count})` },
                { id: "top", label: `Top ≥ 16 (${stats.topCount})` },
                { id: "passing", label: `Passing (${stats.passingCount})` },
                { id: "risk", label: `At-Risk < 10 (${stats.riskCount})` },
              ].map((pill) => {
                const active = gpaFilter === pill.id;
                return (
                  <button
                    key={pill.id}
                    type="button"
                    onClick={() => setGpaFilter(pill.id)}
                    className={`px-gutter-md py-1.5 rounded-full font-label text-label-md transition-colors ${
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

          <div className="flex flex-wrap items-center gap-gutter-sm">
            <div className="relative">
              <button
                type="button"
                onClick={() => setSortMenuOpen((v) => !v)}
                className="inline-flex items-center gap-gutter-xs px-gutter-md py-2 rounded-2xl bg-light-surface border border-light-outline-variant text-light-on-surface font-label text-label-md hover:bg-light-surface-container-low transition-colors"
              >
                <ArrowUpDown className="w-3.5 h-3.5 text-light-on-surface-variant" />
                <span>Sort: {SORT_LABELS[sortBy]}</span>
                <ChevronDown className="w-4 h-4 text-light-on-surface-variant" />
              </button>

              {sortMenuOpen && (
                <div className="absolute right-0 mt-2 w-48 rounded-2xl bg-light-surface border border-light-outline-variant shadow-lg p-1.5 z-40">
                  {Object.entries(SORT_LABELS).map(([key, label]) => (
                    <button
                      key={key}
                      type="button"
                      onClick={() => {
                        setSortBy(key);
                        setSortMenuOpen(false);
                      }}
                      className={`w-full px-3 py-2 rounded-xl text-left font-label text-label-md transition-colors ${
                        sortBy === key
                          ? "bg-light-secondary-container text-light-on-secondary-container"
                          : "text-light-on-surface hover:bg-light-surface-container-low"
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={() => setShowFormulaInfo((v) => !v)}
              className={`inline-flex items-center gap-gutter-xs px-gutter-md py-2 rounded-2xl font-label text-label-md transition-colors ${
                showFormulaInfo
                  ? "bg-light-secondary-container text-light-on-secondary-container"
                  : "text-light-on-surface-variant hover:text-light-on-surface hover:bg-light-surface-container-low"
              }`}
            >
              <Info className="w-4 h-4" />
              <span>Formula Info</span>
            </button>
          </div>
        </header>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-light-surface-container-low border-b border-light-outline-variant text-light-on-surface-variant font-label text-label-sm">
                <th
                  colSpan={3}
                  className="py-2 px-gutter-sm border-r border-light-outline-variant"
                >
                  Identity
                </th>
                <th
                  colSpan={3}
                  className="py-2 px-gutter-sm border-r border-light-outline-variant text-center"
                >
                  Exams (/20)
                </th>
                <th
                  colSpan={5}
                  className="py-2 px-gutter-sm border-r border-light-outline-variant text-center"
                >
                  Integrated Activities (Raw Counts → Normalized /20)
                </th>
                <th colSpan={2} className="py-2 px-gutter-sm text-center">
                  Result
                </th>
              </tr>
              <tr className="bg-light-surface-container-low/60 border-b border-light-outline-variant text-light-on-surface-variant font-label text-label-sm">
                <th className="py-2.5 px-gutter-sm text-right">Rank</th>
                <th className="py-2.5 px-gutter-sm">Massar Code</th>
                <th className="py-2.5 px-gutter-sm border-r border-light-outline-variant">
                  Student Name
                </th>
                <th className="py-2.5 px-gutter-xs text-right">OE</th>
                <th className="py-2.5 px-gutter-xs text-right">IE</th>
                <th className="py-2.5 px-gutter-sm text-right border-r border-light-outline-variant">
                  ET
                </th>
                <th
                  className="py-2.5 px-gutter-xs text-right"
                  title="Participation (+)"
                >
                  P
                </th>
                <th
                  className="py-2.5 px-gutter-xs text-right"
                  title="Behavior penalties (-)"
                >
                  B
                </th>
                <th
                  className="py-2.5 px-gutter-xs text-right"
                  title="Absences (-)"
                >
                  A
                </th>
                <th
                  className="py-2.5 px-gutter-xs text-right"
                  title="Notebook penalties (-)"
                >
                  N
                </th>
                <th className="py-2.5 px-gutter-sm text-right border-r border-light-outline-variant">
                  IA (/20)
                </th>
                <th className="py-2.5 px-gutter-sm text-right">GPA (/20)</th>
                <th className="py-2.5 px-gutter-sm text-center">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-light-outline-variant font-body text-body-sm">
              {visibleStudents.length === 0 ? (
                <tr>
                  <td
                    colSpan={13}
                    className="py-12 px-gutter-lg text-center text-light-on-surface-variant"
                  >
                    No students match your current filter. Click{" "}
                    <button
                      type="button"
                      onClick={openAddModal}
                      className="text-light-primary font-label font-semibold hover:underline"
                    >
                      + Add Student
                    </button>{" "}
                    to create one.
                  </td>
                </tr>
              ) : (
                visibleStudents.map((s) => {
                  const isRisk = s.gpa < 10;
                  const isTop = s.gpa >= 16;
                  return (
                    <tr
                      key={s.id}
                      className={`transition-colors ${isRisk ? "bg-light-error-container/20 hover:bg-light-error-container/30" : "hover:bg-light-surface-container-low"}`}
                    >
                      <td className="py-2.5 px-gutter-sm text-right font-mono text-mono-sm text-light-on-surface-variant tabular-nums">
                        #{s.rank}
                      </td>
                      <td className="py-2.5 px-gutter-sm font-mono text-mono-sm text-light-on-surface-variant tabular-nums">
                        {s.massarCode}
                      </td>
                      <td className="py-2.5 px-gutter-sm border-r border-light-outline-variant font-label text-label-md text-light-on-surface whitespace-nowrap">
                        {s.name}
                      </td>

                      {["oe", "ie"].map((field) => (
                        <td
                          key={field}
                          className="py-2 px-gutter-xs text-right"
                        >
                          <input
                            type="number"
                            step="0.25"
                            min="0"
                            max="20"
                            aria-label={`${s.name} ${field.toUpperCase()}`}
                            value={s[field]}
                            onChange={(e) =>
                              updateCell(s.id, field, e.target.value)
                            }
                            onBlur={() => clampCellOnBlur(s.id, field)}
                            className="w-16 px-2 py-1 rounded-xl border border-light-outline-variant bg-light-surface text-right font-mono text-mono-sm tabular-nums focus:border-light-primary focus:ring-2 focus:ring-light-primary/30"
                          />
                        </td>
                      ))}

                      <td className="py-2.5 px-gutter-sm text-right border-r border-light-outline-variant font-mono text-mono-sm text-light-on-surface tabular-nums">
                        {s.et.toFixed(2)}
                      </td>

                      {["p", "b", "a", "n"].map((field) => (
                        <td
                          key={field}
                          className="py-2 px-gutter-xs text-right"
                        >
                          <input
                            type="number"
                            step="1"
                            min="0"
                            aria-label={`${s.name} ${field.toUpperCase()}`}
                            value={s[field]}
                            onChange={(e) =>
                              updateCell(s.id, field, e.target.value)
                            }
                            onBlur={() => clampCellOnBlur(s.id, field)}
                            className="w-12 px-2 py-1 rounded-xl border border-light-outline-variant bg-light-surface text-right font-mono text-mono-sm tabular-nums focus:border-light-primary focus:ring-2 focus:ring-light-primary/30"
                          />
                        </td>
                      ))}

                      <td className="py-2.5 px-gutter-sm text-right border-r border-light-outline-variant font-mono text-mono-sm text-light-on-surface tabular-nums">
                        {s.ia.toFixed(2)}
                      </td>
                      <td className="py-2.5 px-gutter-sm text-right">
                        <span
                          className={`inline-flex items-center px-2.5 py-0.5 rounded-full font-mono text-mono-sm font-semibold tabular-nums ${isTop ? "bg-light-secondary-container text-light-on-secondary-container" : isRisk ? "bg-light-error-container text-light-on-error-container" : "bg-light-surface-container-low border border-light-outline-variant text-light-on-surface"}`}
                        >
                          {s.gpa.toFixed(2)}
                        </span>
                      </td>
                      <td className="py-2.5 px-gutter-sm text-center">
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => openEditModal(s)}
                            aria-label={`Edit ${s.name}`}
                            className="p-1.5 rounded-xl text-light-on-surface-variant hover:text-light-primary hover:bg-light-secondary-container transition-colors"
                          >
                            <Pencil className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              if (confirmDeleteId === s.id) {
                                handleDeleteStudent(s.id, s.name);
                              } else {
                                setConfirmDeleteId(s.id);
                                setTimeout(
                                  () =>
                                    setConfirmDeleteId((cur) =>
                                      cur === s.id ? null : cur,
                                    ),
                                  3000,
                                );
                              }
                            }}
                            aria-label={`Delete ${s.name}`}
                            title={
                              confirmDeleteId === s.id
                                ? "Click again to confirm delete"
                                : `Delete ${s.name}`
                            }
                            className={`p-1.5 rounded-xl transition-colors ${confirmDeleteId === s.id ? "bg-light-error text-light-on-error" : "text-light-on-surface-variant hover:text-light-error hover:bg-light-error-container"}`}
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        <footer className="bg-light-background border-t border-light-outline-variant p-gutter-md sm:px-gutter-lg flex flex-col sm:flex-row sm:items-center sm:justify-between gap-gutter-sm">
          <p className="font-mono text-mono-sm text-light-on-surface tabular-nums">
            Class Averages · OE {stats.avgOe.toFixed(2)} · IE{" "}
            {stats.avgIe.toFixed(2)} · IA {stats.avgIa.toFixed(2)} · Final GPA{" "}
            {stats.avgGpa.toFixed(2)} / 20
          </p>
          <div className="inline-flex items-center gap-gutter-xs text-light-on-surface-variant">
            <span
              className="w-2 h-2 rounded-full bg-light-primary animate-pulse"
              aria-hidden="true"
            />
            <span className="font-label text-label-md">
              Live normalized /20 recalculation active
            </span>
          </div>
        </footer>
      </section>

      {/* ADD / EDIT STUDENT MODAL */}
      {modalMode && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="student-modal-title"
          className="fixed inset-0 z-50 flex items-center justify-center p-gutter-md bg-dark-surface-container-lowest/60 backdrop-blur-sm"
          onClick={(e) => {
            if (e.target === e.currentTarget) setModalMode(null);
          }}
        >
          <article className="w-full max-w-lg rounded-2xl bg-light-surface border border-light-outline-variant shadow-2xl overflow-hidden flex flex-col">
            <header className="px-gutter-lg py-gutter-md border-b border-light-outline-variant flex items-center justify-between gap-gutter-sm">
              <h2
                id="student-modal-title"
                className="font-headline text-title-lg font-semibold text-light-on-surface"
              >
                {modalMode === "edit"
                  ? `Edit Student — ${formState.name || "Student"}`
                  : `Add Student to ${selectedClass}`}
              </h2>
              <button
                type="button"
                onClick={() => setModalMode(null)}
                aria-label="Close modal"
                className="p-1.5 rounded-xl text-light-on-surface-variant hover:text-light-on-surface hover:bg-light-surface-container-low"
              >
                <X className="w-5 h-5" />
              </button>
            </header>

            <form
              className="p-gutter-lg flex flex-col gap-gutter-md"
              onSubmit={handleSaveModal}
            >
              {formError && (
                <div className="rounded-2xl bg-light-error-container text-light-on-error-container px-gutter-md py-2.5 text-body-sm font-label flex items-center gap-gutter-xs">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{formError}</span>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-md">
                <label className="flex flex-col gap-gutter-xs">
                  <span className="font-label text-label-md text-light-on-surface">
                    Massar Code
                  </span>
                  <input
                    type="text"
                    value={formState.massarCode}
                    onChange={(e) =>
                      setFormState((f) => ({
                        ...f,
                        massarCode: e.target.value,
                      }))
                    }
                    placeholder="K130492811"
                    className="w-full px-gutter-md py-2.5 rounded-2xl border border-light-outline-variant bg-light-surface font-mono text-mono-sm text-light-on-surface tabular-nums focus:border-light-primary focus:ring-1 focus:ring-light-primary"
                  />
                </label>
                <label className="flex flex-col gap-gutter-xs">
                  <span className="font-label text-label-md text-light-on-surface">
                    Full Name
                  </span>
                  <input
                    type="text"
                    value={formState.name}
                    onChange={(e) =>
                      setFormState((f) => ({ ...f, name: e.target.value }))
                    }
                    placeholder="Youssef Benali"
                    className="w-full px-gutter-md py-2.5 rounded-2xl border border-light-outline-variant bg-light-surface font-body text-body-md text-light-on-surface focus:border-light-primary focus:ring-1 focus:ring-light-primary"
                  />
                </label>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-md">
                <label className="flex flex-col gap-gutter-xs">
                  <span className="font-label text-label-md text-light-on-surface">
                    Official Exam (/20)
                  </span>
                  <input
                    type="number"
                    step="0.25"
                    min="0"
                    max="20"
                    value={formState.oe}
                    onChange={(e) =>
                      setFormState((f) => ({ ...f, oe: e.target.value }))
                    }
                    className="w-full px-gutter-md py-2.5 rounded-2xl border border-light-outline-variant bg-light-surface font-mono text-mono-sm text-light-on-surface text-right tabular-nums focus:border-light-primary focus:ring-1 focus:ring-light-primary"
                  />
                </label>
                <label className="flex flex-col gap-gutter-xs">
                  <span className="font-label text-label-md text-light-on-surface">
                    Integrated Exam (/20)
                  </span>
                  <input
                    type="number"
                    step="0.25"
                    min="0"
                    max="20"
                    value={formState.ie}
                    onChange={(e) =>
                      setFormState((f) => ({ ...f, ie: e.target.value }))
                    }
                    className="w-full px-gutter-md py-2.5 rounded-2xl border border-light-outline-variant bg-light-surface font-mono text-mono-sm text-light-on-surface text-right tabular-nums focus:border-light-primary focus:ring-1 focus:ring-light-primary"
                  />
                </label>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-gutter-sm">
                {[
                  { key: "p", label: "Participation (+)" },
                  { key: "b", label: "Behavior (-)" },
                  { key: "a", label: "Absences (-)" },
                  { key: "n", label: "Notebook (-)" },
                ].map(({ key, label }) => (
                  <label key={key} className="flex flex-col gap-gutter-xs">
                    <span className="font-label text-label-sm text-light-on-surface-variant">
                      {label}
                    </span>
                    <input
                      type="number"
                      step="1"
                      min="0"
                      value={formState[key]}
                      onChange={(e) =>
                        setFormState((f) => ({ ...f, [key]: e.target.value }))
                      }
                      className="w-full px-gutter-sm py-2 rounded-2xl border border-light-outline-variant bg-light-surface font-mono text-mono-sm text-light-on-surface text-right tabular-nums focus:border-light-primary focus:ring-1 focus:ring-light-primary"
                    />
                  </label>
                ))}
              </div>

              {modalPreview && (
                <div className="rounded-2xl bg-light-surface-container-low border border-light-outline-variant px-gutter-md py-gutter-sm">
                  <p className="font-mono text-mono-sm text-light-on-surface tabular-nums">
                    Normalized Exam Avg: {modalPreview.et.toFixed(2)} · IA
                    Total: {modalPreview.ia.toFixed(2)} · Projected GPA:{" "}
                    <strong className="text-light-primary">
                      {modalPreview.gpa.toFixed(2)} / 20
                    </strong>
                  </p>
                </div>
              )}

              <footer className="pt-gutter-xs flex flex-wrap items-center justify-between gap-gutter-sm">
                {modalMode === "edit" ? (
                  <button
                    type="button"
                    onClick={() =>
                      handleDeleteStudent(formState.id, formState.name)
                    }
                    className="px-gutter-md py-2 rounded-2xl text-light-error hover:bg-light-error-container font-label text-label-md transition-colors"
                  >
                    Delete Student
                  </button>
                ) : (
                  <span />
                )}
                <div className="flex items-center gap-gutter-sm">
                  <button
                    type="button"
                    onClick={() => setModalMode(null)}
                    className="px-gutter-md py-2.5 rounded-2xl text-light-on-surface-variant hover:text-light-on-surface hover:bg-light-surface-container-low font-label text-label-lg transition-colors"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-gutter-lg py-2.5 rounded-2xl bg-light-primary text-light-on-primary hover:bg-light-primary-container font-label text-label-lg transition-colors"
                  >
                    {modalMode === "edit" ? "Save Changes" : "Add Student"}
                  </button>
                </div>
              </footer>
            </form>
          </article>
        </div>
      )}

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
