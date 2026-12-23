import { useState, useMemo, useEffect, useRef, useCallback } from "react";
import { Link, useOutletContext, useSearchParams } from "react-router-dom";
import {
  Sparkles,
  X,
  Upload,
  Download,
  TrendingUp,
  CheckCircle2,
  Users,
  AlertTriangle,
  Search,
  ArrowRight,
  ArrowUpDown,
  Send,
  FileSpreadsheet,
} from "lucide-react";

const CLASSES_DATA = {
  "2BAC PC1": {
    name: "2BAC PC1",
    subject: "Mathematics",
    file: "2BAC_PC1_Massar.xlsx",
    delta: "+0.6 vs Exam 1",
    students: [
      {
        rank: 1,
        name: "Salma Benali",
        code: "M134820114",
        exam: 17.5,
        activities: 18.0,
        absences: 0,
        gpa: 17.75,
      },
      {
        rank: 2,
        name: "Youssef El Amrani",
        code: "M134820119",
        exam: 15.0,
        activities: 16.0,
        absences: 1,
        gpa: 15.5,
      },
      {
        rank: 3,
        name: "Hajar Mansouri",
        code: "M134820125",
        exam: 14.25,
        activities: 15.0,
        absences: 0,
        gpa: 14.63,
      },
      {
        rank: 4,
        name: "Mehdi Chraibi",
        code: "M134820128",
        exam: 13.5,
        activities: 14.0,
        absences: 1,
        gpa: 13.75,
      },
      {
        rank: 5,
        name: "Ines Alaoui",
        code: "M134820133",
        exam: 11.5,
        activities: 12.5,
        absences: 2,
        gpa: 12.0,
      },
      {
        rank: 6,
        name: "Omar Berrada",
        code: "M134820141",
        exam: 8.8,
        activities: 10.0,
        absences: 3,
        gpa: 9.4,
      },
      {
        rank: 7,
        name: "Kenza Tazi",
        code: "M134820144",
        exam: 8.5,
        activities: 10.8,
        absences: 4,
        gpa: 9.65,
      },
    ],
  },
  "1BAC SE2": {
    name: "1BAC SE2",
    subject: "Mathematics",
    file: "1BAC_SE2_Massar.xlsx",
    delta: "+1.1 vs Exam 1",
    students: [
      {
        rank: 1,
        name: "Aya Fassi",
        code: "M135910201",
        exam: 18.0,
        activities: 18.5,
        absences: 0,
        gpa: 18.25,
      },
      {
        rank: 2,
        name: "Adam Bennani",
        code: "M135910209",
        exam: 16.25,
        activities: 16.75,
        absences: 0,
        gpa: 16.5,
      },
      {
        rank: 3,
        name: "Nour El Idrissi",
        code: "M135910214",
        exam: 14.0,
        activities: 14.5,
        absences: 1,
        gpa: 14.25,
      },
      {
        rank: 4,
        name: "Tarik Lahlou",
        code: "M135910220",
        exam: 11.0,
        activities: 12.0,
        absences: 2,
        gpa: 11.5,
      },
      {
        rank: 5,
        name: "Rania Kettani",
        code: "M135910229",
        exam: 8.0,
        activities: 9.5,
        absences: 4,
        gpa: 8.75,
      },
    ],
  },
  "TC S1": {
    name: "TC S1",
    subject: "Mathematics",
    file: "TC_S1_Massar.xlsx",
    delta: "+0.3 vs Exam 1",
    students: [
      {
        rank: 1,
        name: "Zineb Ouali",
        code: "M136700304",
        exam: 16.5,
        activities: 17.5,
        absences: 0,
        gpa: 17.0,
      },
      {
        rank: 2,
        name: "Hamza Sabiri",
        code: "M136700311",
        exam: 13.0,
        activities: 14.0,
        absences: 1,
        gpa: 13.5,
      },
      {
        rank: 3,
        name: "Lina Bouzid",
        code: "M136700318",
        exam: 11.2,
        activities: 12.0,
        absences: 1,
        gpa: 11.6,
      },
      {
        rank: 4,
        name: "Saad Moussaoui",
        code: "M136700325",
        exam: 9.0,
        activities: 9.8,
        absences: 3,
        gpa: 9.4,
      },
    ],
  },
};

const BUCKETS = [
  {
    id: "0-9.9",
    label: "0–9.9",
    min: 0,
    max: 9.99,
    color: "bg-light-tertiary-container",
    textColor: "text-light-tertiary",
  },
  {
    id: "10-11.9",
    label: "10–11.9",
    min: 10,
    max: 11.99,
    color: "bg-light-secondary",
    textColor: "text-light-on-surface",
  },
  {
    id: "12-13.9",
    label: "12–13.9",
    min: 12,
    max: 13.99,
    color: "bg-light-primary-container",
    textColor: "text-light-on-surface",
  },
  {
    id: "14-15.9",
    label: "14–15.9",
    min: 14,
    max: 15.99,
    color: "bg-light-primary-container",
    textColor: "text-light-on-surface",
  },
  {
    id: "16-20",
    label: "16–20",
    min: 16,
    max: 20,
    color: "bg-light-primary",
    textColor: "text-light-primary",
  },
];

export default function DashboardPage() {
  const { selectedClass = "2BAC PC1", setHeaderActions } =
    useOutletContext() || {};
  const [searchParams, setSearchParams] = useSearchParams();
  const searchInputRef = useRef(null);

  const [searchQuery, setSearchQuery] = useState("");
  const [activeFilter, setActiveFilter] = useState("all");
  const [sortConfig, setSortConfig] = useState({ key: "gpa", dir: "desc" });

  const [aiDrawerOpen, setAiDrawerOpen] = useState(false);
  const [aiInput, setAiInput] = useState("");
  const [aiMessages, setAiMessages] = useState([]);
  const [selectedStudent, setSelectedStudent] = useState(null);
  const [toast, setToast] = useState(null);

  const activeClass = CLASSES_DATA[selectedClass] || CLASSES_DATA["2BAC PC1"];
  const students = activeClass.students;

  const showToast = useCallback((msg) => {
    setToast(msg);
    setTimeout(() => setToast(null), 3000);
  }, []);

  // Reset filter when switching class in AppLayout
  useEffect(() => {
    setActiveFilter("all");
  }, [selectedClass]);

  // Open AI drawer when navigated via /dashboard?ai=open
  useEffect(() => {
    if (searchParams.get("ai") === "open") {
      setAiDrawerOpen(true);
      setSearchParams({}, { replace: true });
    }
  }, [searchParams, setSearchParams]);

  // Inject page-specific buttons into AppLayout's top header
  useEffect(() => {
    if (!setHeaderActions) return;
    setHeaderActions(
      <>
        <Link
          to="/import-export"
          className="inline-flex items-center justify-center gap-gutter-xs px-gutter-md py-2 rounded-2xl bg-light-surface border border-light-outline-variant text-light-on-surface text-label-lg font-semibold hover:bg-light-surface-container-low transition-colors"
        >
          <Upload className="w-4 h-4" aria-hidden="true" />
          <span>Import .xlsx</span>
        </Link>

        <button
          type="button"
          onClick={() => showToast(`${activeClass.file} exported for Massar.`)}
          className="inline-flex items-center justify-center gap-gutter-xs px-gutter-md py-2 rounded-2xl bg-light-surface border border-light-outline-variant text-light-on-surface text-label-lg font-semibold hover:bg-light-surface-container-low transition-colors"
        >
          <Download className="w-4 h-4" aria-hidden="true" />
          <span>Export Massar</span>
        </button>

        <button
          type="button"
          onClick={() => setAiDrawerOpen(true)}
          className="inline-flex items-center justify-center gap-gutter-xs px-gutter-md py-2 rounded-2xl bg-light-primary text-light-on-primary text-label-lg font-semibold hover:bg-light-primary-container focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary transition-colors"
        >
          <Sparkles className="w-4 h-4" aria-hidden="true" />
          <span>Ask AI Assistant</span>
        </button>
      </>,
    );
    return () => setHeaderActions(null);
  }, [setHeaderActions, activeClass.file, showToast]);

  // Cmd/Ctrl + K shortcut to focus search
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

  const metrics = useMemo(() => {
    const total = students.length;
    const avg = total ? students.reduce((sum, s) => sum + s.gpa, 0) / total : 0;
    const passing = students.filter((s) => s.gpa >= 10).length;
    const atRisk = students.filter((s) => s.gpa < 10);
    const top = students.filter((s) => s.gpa >= 16);
    return {
      total,
      avg: avg.toFixed(2),
      passing,
      passRate: total ? ((passing / total) * 100).toFixed(1) : "0.0",
      atRiskCount: atRisk.length,
      atRiskNames: atRisk.map((s) => s.name).join(", ") || "None",
      topCount: top.length,
    };
  }, [students]);

  const bucketData = useMemo(() => {
    const counts = BUCKETS.map((b) => ({
      ...b,
      count: students.filter((s) => s.gpa >= b.min && s.gpa <= b.max).length,
    }));
    const maxCount = Math.max(1, ...counts.map((c) => c.count));
    return { counts, maxCount };
  }, [students]);

  const visibleStudents = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const filtered = students.filter((s) => {
      const matchesSearch =
        !q ||
        s.name.toLowerCase().includes(q) ||
        s.code.toLowerCase().includes(q);
      if (!matchesSearch) return false;
      if (activeFilter === "all") return true;
      if (activeFilter === "top") return s.gpa >= 16;
      if (activeFilter === "risk") return s.gpa < 10;
      const bucket = BUCKETS.find((b) => b.id === activeFilter);
      return bucket ? s.gpa >= bucket.min && s.gpa <= bucket.max : true;
    });

    return [...filtered].sort((a, b) => {
      const mul = sortConfig.dir === "asc" ? 1 : -1;
      return (a[sortConfig.key] - b[sortConfig.key]) * mul;
    });
  }, [students, searchQuery, activeFilter, sortConfig]);

  const toggleSort = (key) => {
    setSortConfig((prev) =>
      prev.key === key
        ? { key, dir: prev.dir === "desc" ? "asc" : "desc" }
        : { key, dir: "desc" },
    );
  };

  const handleAskAI = (promptText) => {
    const text = (promptText ?? aiInput).trim();
    if (!text) return;
    setAiInput("");

    const lower = text.toLowerCase();
    let reply = `Class ${activeClass.name} averages ${metrics.avg}/20 with a ${metrics.passRate}% pass rate across ${metrics.total} students.`;
    if (
      lower.includes("risk") ||
      lower.includes("risque") ||
      lower.includes("fail")
    ) {
      reply =
        metrics.atRiskCount > 0
          ? `${metrics.atRiskCount} student(s) are below 10/20 in ${activeClass.name}: ${metrics.atRiskNames}. Focus remediation on Official Exam preparation and attendance follow-up.`
          : `Great news—no students are currently below 10/20 in ${activeClass.name}.`;
    } else if (
      lower.includes("remark") ||
      lower.includes("comment") ||
      lower.includes("bulletin")
    ) {
      reply = `Suggested French remark for at-risk students in ${activeClass.name}: "Résultats insuffisants aux devoirs surveillés malgré une participation correcte. Un travail plus régulier et une meilleure assiduité sont nécessaires."`;
    }

    setAiMessages((prev) => [
      ...prev,
      { role: "user", text },
      { role: "ai", text: reply },
    ]);
  };

  return (
    <>
      {/* 1. KPI METRICS ROW */}
      <section
        aria-label="Class Key Metrics"
        className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-gutter-md items-stretch"
      >
        <article className="h-full rounded-2xl bg-light-surface border border-light-outline-variant p-gutter-lg flex flex-col justify-between gap-gutter-md">
          <div className="flex items-center justify-between gap-gutter-xs">
            <span className="text-label-md font-medium text-light-on-surface-variant">
              Class Average
            </span>
            <TrendingUp
              className="w-4 h-4 text-light-primary"
              aria-hidden="true"
            />
          </div>
          <div className="flex flex-col items-start gap-gutter-sm">
            <span className="font-headline text-headline-lg font-bold text-light-on-surface tabular-nums">
              {metrics.avg} / 20
            </span>
            <span className="inline-flex items-center px-gutter-sm py-0.5 rounded-full bg-light-secondary-container text-light-on-secondary-container text-label-sm font-medium tabular-nums">
              {activeClass.delta}
            </span>
          </div>
        </article>

        <article className="h-full rounded-2xl bg-light-surface border border-light-outline-variant p-gutter-lg flex flex-col justify-between gap-gutter-md">
          <div className="flex items-center justify-between gap-gutter-xs">
            <span className="text-label-md font-medium text-light-on-surface-variant">
              Pass Rate (≥ 10)
            </span>
            <CheckCircle2
              className="w-4 h-4 text-light-primary"
              aria-hidden="true"
            />
          </div>
          <div className="flex flex-col items-start gap-gutter-sm">
            <span className="font-headline text-headline-lg font-bold text-light-primary tabular-nums">
              {metrics.passRate}%
            </span>
            <span className="text-body-sm text-light-on-surface-variant tabular-nums">
              {metrics.passing} of {metrics.total} students passing
            </span>
          </div>
        </article>

        <article className="h-full rounded-2xl bg-light-surface border border-light-outline-variant p-gutter-lg flex flex-col justify-between gap-gutter-md">
          <div className="flex items-center justify-between gap-gutter-xs">
            <span className="text-label-md font-medium text-light-on-surface-variant">
              Total Students
            </span>
            <Users
              className="w-4 h-4 text-light-on-surface-variant"
              aria-hidden="true"
            />
          </div>
          <div className="flex flex-col items-start gap-gutter-sm">
            <span className="font-headline text-headline-lg font-bold text-light-on-surface tabular-nums">
              {metrics.total}
            </span>
            <span className="inline-flex items-center px-gutter-sm py-0.5 rounded-full bg-light-surface-container-low border border-light-outline-variant font-mono text-mono-sm text-light-on-surface-variant tabular-nums">
              0 duplicates · Massar synced
            </span>
          </div>
        </article>

        <article className="h-full rounded-2xl bg-light-surface border border-light-outline-variant p-gutter-lg flex flex-col justify-between gap-gutter-md">
          <div className="flex items-center justify-between gap-gutter-xs">
            <span className="text-label-md font-medium text-light-on-surface-variant">
              At-Risk (&lt; 10)
            </span>
            <AlertTriangle
              className="w-4 h-4 text-light-tertiary"
              aria-hidden="true"
            />
          </div>
          <div className="flex flex-col items-start gap-gutter-sm">
            <span className="font-headline text-headline-lg font-bold text-light-tertiary tabular-nums">
              {metrics.atRiskCount}
            </span>
            <span className="inline-flex items-center px-gutter-sm py-0.5 rounded-full bg-light-error-container text-light-on-error-container text-label-sm font-medium">
              Needs early support
            </span>
          </div>
        </article>
      </section>

      {/* 2. ANALYTICS & AI INSIGHTS ROW */}
      <section
        aria-label="Grade Distribution and AI Insights"
        className="grid grid-cols-1 xl:grid-cols-[65%_1fr] gap-gutter-lg items-stretch"
      >
        <article className="h-full rounded-2xl bg-light-surface border border-light-outline-variant p-gutter-lg flex flex-col justify-between gap-gutter-lg">
          <header className="flex flex-wrap items-center justify-between gap-gutter-sm">
            <div>
              <h2 className="font-headline text-title-lg font-semibold text-light-on-surface">
                Grade Distribution (/20)
              </h2>
              <p className="text-body-sm text-light-on-surface-variant">
                Click any bar to filter the student table below
              </p>
            </div>
            {activeFilter !== "all" &&
              BUCKETS.some((b) => b.id === activeFilter) && (
                <button
                  type="button"
                  onClick={() => setActiveFilter("all")}
                  className="px-gutter-sm py-1 rounded-full bg-light-secondary-container text-light-on-secondary-container text-label-sm font-medium"
                >
                  Clear bar filter ×
                </button>
              )}
          </header>

          <div className="pt-gutter-md">
            <div className="grid grid-cols-5 gap-gutter-sm sm:gap-gutter-md items-end h-48 border-b border-light-outline-variant pb-gutter-sm">
              {bucketData.counts.map((b) => {
                const heightPct = Math.max(
                  12,
                  Math.round((b.count / bucketData.maxCount) * 100),
                );
                const isSelected = activeFilter === b.id;
                return (
                  <button
                    key={b.id}
                    type="button"
                    onClick={() => setActiveFilter(isSelected ? "all" : b.id)}
                    title={`Filter ${b.label}: ${b.count} students`}
                    className="group flex flex-col items-center justify-end h-full gap-gutter-xs focus:outline-none"
                  >
                    <span
                      className={`text-label-md font-semibold tabular-nums ${b.textColor}`}
                    >
                      {b.count}
                    </span>
                    <div
                      style={{ height: `${heightPct}%` }}
                      className={`w-full max-w-14 rounded-t-md transition-all duration-150 ${b.color} ${
                        isSelected
                          ? "ring-2 ring-offset-2 ring-light-primary"
                          : "opacity-90 group-hover:opacity-100"
                      }`}
                    />
                  </button>
                );
              })}
            </div>
            <div className="grid grid-cols-5 gap-gutter-sm sm:gap-gutter-md pt-gutter-sm text-center">
              {BUCKETS.map((b) => (
                <span
                  key={b.id}
                  className={`font-mono text-mono-sm tabular-nums ${
                    activeFilter === b.id
                      ? "text-light-primary font-semibold"
                      : "text-light-on-surface-variant"
                  }`}
                >
                  {b.label}
                </span>
              ))}
            </div>
          </div>
        </article>

        <article className="h-full relative overflow-hidden rounded-2xl bg-dark-surface-container-lowest text-dark-on-surface border border-dark-outline-variant p-gutter-lg flex flex-col justify-between gap-gutter-md">
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-emerald-ambient pointer-events-none"
          />

          <div className="relative z-10 flex flex-col gap-gutter-md">
            <header className="flex items-center justify-between gap-gutter-sm">
              <div className="flex items-center gap-gutter-xs">
                <Sparkles
                  className="w-4 h-4 text-dark-primary"
                  aria-hidden="true"
                />
                <h2 className="font-headline text-title-md font-semibold text-dark-on-surface">
                  AI Pedagogical Insights
                </h2>
              </div>
              <span className="shrink-0 whitespace-nowrap px-gutter-sm py-0.5 rounded-full bg-dark-secondary-container border border-dark-outline-variant font-mono text-mono-sm text-dark-on-secondary-container">
                {activeClass.name}
              </span>
            </header>

            <div className="flex flex-col gap-gutter-sm">
              <div className="rounded-xl bg-dark-surface-container/85 backdrop-blur-md border border-dark-outline-variant p-gutter-md">
                <p className="text-body-sm text-dark-on-surface">
                  {metrics.atRiskCount} student(s) currently below 10/20 (
                  {metrics.atRiskNames}).
                </p>
              </div>
              <div className="rounded-xl bg-dark-surface-container/85 backdrop-blur-md border border-dark-outline-variant p-gutter-md">
                <p className="text-body-sm text-dark-on-surface">
                  {metrics.topCount} top performer(s) scored ≥ 16/20 with
                  minimal absences.
                </p>
              </div>
              <div className="rounded-xl bg-dark-surface-container/85 backdrop-blur-md border border-dark-outline-variant p-gutter-md">
                <p className="text-body-sm text-dark-on-surface">
                  Ready to draft French, Arabic, or Darija report-card remarks
                  in one click.
                </p>
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setAiDrawerOpen(true)}
            className="relative z-10 w-full inline-flex items-center justify-center gap-gutter-xs px-gutter-md py-2.5 rounded-2xl bg-dark-primary text-dark-on-primary text-label-lg font-semibold hover:bg-dark-primary-container hover:text-dark-on-primary-container transition-colors"
          >
            <span>Open AI Assistant</span>
            <ArrowRight className="w-4 h-4" aria-hidden="true" />
          </button>
        </article>
      </section>

      {/* 3. STUDENT RANKING TABLE */}
      <section
        aria-label="Student Rankings"
        className="rounded-2xl bg-light-surface border border-light-outline-variant overflow-hidden flex flex-col"
      >
        <header className="p-gutter-lg border-b border-light-outline-variant flex flex-col lg:flex-row lg:items-center lg:justify-between gap-gutter-md">
          <div>
            <h2 className="font-headline text-title-lg font-semibold text-light-on-surface">
              Student Rankings
            </h2>
            <p className="text-body-sm text-light-on-surface-variant">
              Click a column to sort or click any student row for quick details
            </p>
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center gap-gutter-sm">
            <label className="relative flex items-center w-full sm:w-72">
              <span className="sr-only">Search student or Massar code</span>
              <span className="absolute left-3 text-light-on-surface-variant pointer-events-none">
                <Search className="w-4 h-4" aria-hidden="true" />
              </span>
              <input
                ref={searchInputRef}
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search student or Massar code..."
                className="w-full pl-9 pr-14 py-2 rounded-2xl border border-light-outline-variant bg-light-surface text-light-on-surface text-body-sm placeholder:text-light-on-surface-variant focus:outline-none focus:border-light-primary focus:ring-1 focus:ring-light-primary transition-colors"
              />
              <kbd className="hidden sm:inline-flex absolute right-3 px-1.5 py-0.5 rounded border border-light-outline-variant bg-light-surface-container-low font-mono text-[10px] text-light-on-surface-variant">
                Ctrl K
              </kbd>
            </label>

            <div
              className="flex flex-wrap items-center gap-gutter-xs"
              role="group"
              aria-label="Filter students"
            >
              {[
                { id: "all", label: `All (${metrics.total})` },
                { id: "top", label: `Top ≥ 16 (${metrics.topCount})` },
                { id: "risk", label: `At Risk < 10 (${metrics.atRiskCount})` },
              ].map((pill) => {
                const active = activeFilter === pill.id;
                return (
                  <button
                    key={pill.id}
                    type="button"
                    onClick={() => setActiveFilter(pill.id)}
                    className={`px-gutter-md py-1.5 rounded-full text-label-md font-medium transition-colors ${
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
        </header>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-light-outline-variant bg-light-surface-container-low text-light-on-surface-variant text-label-sm font-medium">
                <th className="py-3 px-gutter-md text-right">
                  <button
                    type="button"
                    onClick={() => toggleSort("rank")}
                    className="inline-flex items-center gap-1 hover:text-light-primary"
                  >
                    Rank <ArrowUpDown className="w-3 h-3" />
                  </button>
                </th>
                <th className="py-3 px-gutter-md">Student</th>
                <th className="py-3 px-gutter-md">Massar Code</th>
                <th className="py-3 px-gutter-md text-right">
                  <button
                    type="button"
                    onClick={() => toggleSort("exam")}
                    className="inline-flex items-center gap-1 hover:text-light-primary"
                  >
                    Exam Avg (/20) <ArrowUpDown className="w-3 h-3" />
                  </button>
                </th>
                <th className="py-3 px-gutter-md text-right">
                  <button
                    type="button"
                    onClick={() => toggleSort("activities")}
                    className="inline-flex items-center gap-1 hover:text-light-primary"
                  >
                    Activities (/20) <ArrowUpDown className="w-3 h-3" />
                  </button>
                </th>
                <th className="py-3 px-gutter-md text-right">
                  <button
                    type="button"
                    onClick={() => toggleSort("absences")}
                    className="inline-flex items-center gap-1 hover:text-light-primary"
                  >
                    Absences <ArrowUpDown className="w-3 h-3" />
                  </button>
                </th>
                <th className="py-3 px-gutter-md text-right">
                  <button
                    type="button"
                    onClick={() => toggleSort("gpa")}
                    className="inline-flex items-center gap-1 hover:text-light-primary"
                  >
                    Final GPA (/20) <ArrowUpDown className="w-3 h-3" />
                  </button>
                </th>
                <th className="py-3 px-gutter-md">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-light-outline-variant text-body-md">
              {visibleStudents.length === 0 ? (
                <tr>
                  <td
                    colSpan={8}
                    className="py-10 text-center text-body-sm text-light-on-surface-variant"
                  >
                    No students match your current search or filter.
                  </td>
                </tr>
              ) : (
                visibleStudents.map((s) => {
                  const isRisk = s.gpa < 10;
                  const isTop = s.gpa >= 16;
                  return (
                    <tr
                      key={s.code}
                      onClick={() => setSelectedStudent(s)}
                      className="cursor-pointer hover:bg-light-surface-container-low transition-colors"
                    >
                      <td className="py-3.5 px-gutter-md text-right text-label-md text-light-on-surface-variant tabular-nums">
                        #{s.rank}
                      </td>
                      <td className="py-3.5 px-gutter-md text-label-lg font-semibold text-light-on-surface">
                        {s.name}
                      </td>
                      <td className="py-3.5 px-gutter-md font-mono text-mono-sm text-light-on-surface-variant">
                        {s.code}
                      </td>
                      <td className="py-3.5 px-gutter-md text-right tabular-nums text-light-on-surface-variant">
                        {s.exam.toFixed(2)}
                      </td>
                      <td className="py-3.5 px-gutter-md text-right tabular-nums text-light-on-surface-variant">
                        {s.activities.toFixed(2)}
                      </td>
                      <td className="py-3.5 px-gutter-md text-right tabular-nums text-light-on-surface-variant">
                        {s.absences}
                      </td>
                      <td
                        className={`py-3.5 px-gutter-md text-right text-label-lg font-semibold tabular-nums ${isRisk ? "text-light-tertiary" : isTop ? "text-light-primary" : "text-light-on-surface"}`}
                      >
                        {s.gpa.toFixed(2)}
                      </td>
                      <td className="py-3.5 px-gutter-md">
                        <span
                          className={`inline-flex items-center px-gutter-sm py-0.5 rounded-full text-label-sm font-medium ${isRisk ? "bg-light-error-container text-light-on-error-container" : "bg-light-secondary-container text-light-on-secondary-container"}`}
                        >
                          {isRisk ? "At Risk" : isTop ? "Excellent" : "Good"}
                        </span>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </section>

      {/* RIGHT-SIDE AI ASSISTANT SLIDE-OVER DRAWER */}
      {aiDrawerOpen && (
        <div className="fixed inset-0 z-50 flex justify-end">
          <div
            onClick={() => setAiDrawerOpen(false)}
            className="absolute inset-0 bg-black/50 backdrop-blur-sm"
          />
          <aside
            role="dialog"
            aria-modal="true"
            aria-label="AI Pedagogical Assistant"
            className="relative z-10 w-full max-w-md h-full bg-dark-surface-container-lowest text-dark-on-surface border-l border-dark-outline-variant flex flex-col justify-between shadow-2xl"
          >
            <header className="p-gutter-lg border-b border-dark-outline-variant flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Sparkles className="w-5 h-5 text-dark-primary" />
                <div>
                  <h2 className="font-headline text-title-md font-semibold">
                    AI Pedagogical Assistant
                  </h2>
                  <p className="text-label-sm text-dark-on-surface-variant">
                    Context: {activeClass.name}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setAiDrawerOpen(false)}
                aria-label="Close AI Assistant"
                className="p-1.5 rounded-xl text-dark-on-surface-variant hover:text-dark-on-surface hover:bg-dark-surface-container"
              >
                <X className="w-5 h-5" />
              </button>
            </header>

            <div className="flex-1 overflow-y-auto p-gutter-lg flex flex-col gap-gutter-md">
              {aiMessages.length === 0 && (
                <div className="flex flex-col gap-gutter-sm">
                  <p className="text-body-sm text-dark-on-surface-variant">
                    Ask in French, Arabic, Darija, or English—or pick a quick
                    prompt:
                  </p>
                  {[
                    "Which students are at risk?",
                    "Draft French report remarks for struggling students",
                    "Summarize class performance",
                  ].map((chip) => (
                    <button
                      key={chip}
                      type="button"
                      onClick={() => handleAskAI(chip)}
                      className="text-left px-gutter-md py-2.5 rounded-2xl bg-dark-surface-container border border-dark-outline-variant text-body-sm text-dark-on-surface hover:border-dark-primary transition-colors"
                    >
                      {chip}
                    </button>
                  ))}
                </div>
              )}

              {aiMessages.map((m, idx) => (
                <div
                  key={idx}
                  className={`max-w-[85%] rounded-2xl px-gutter-md py-3 text-body-sm ${
                    m.role === "user"
                      ? "self-end bg-dark-surface-container-high text-dark-on-surface"
                      : "self-start bg-dark-secondary-container/80 border border-dark-outline-variant text-dark-on-secondary-container"
                  }`}
                >
                  {m.text}
                </div>
              ))}
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                handleAskAI();
              }}
              className="p-gutter-md border-t border-dark-outline-variant flex items-center gap-2"
            >
              <input
                type="text"
                value={aiInput}
                onChange={(e) => setAiInput(e.target.value)}
                placeholder="Ask about this class..."
                className="flex-1 px-gutter-md py-2.5 rounded-2xl bg-dark-surface-container border border-dark-outline-variant text-body-sm text-dark-on-surface placeholder:text-dark-on-surface-variant focus:outline-none focus:border-dark-primary"
              />
              <button
                type="submit"
                aria-label="Send message"
                className="p-2.5 rounded-2xl bg-dark-primary text-dark-on-primary hover:bg-dark-primary-container hover:text-dark-on-primary-container transition-colors"
              >
                <Send className="w-4 h-4" />
              </button>
            </form>
          </aside>
        </div>
      )}

      {/* QUICK STUDENT DETAIL MODAL */}
      {selectedStudent && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            onClick={() => setSelectedStudent(null)}
            className="absolute inset-0 bg-black/50 backdrop-blur-sm"
          />
          <div
            role="dialog"
            aria-modal="true"
            className="relative z-10 w-full max-w-md rounded-2xl bg-light-surface border border-light-outline-variant p-gutter-xl shadow-2xl flex flex-col gap-gutter-md"
          >
            <div className="flex items-start justify-between">
              <div>
                <h3 className="font-headline text-title-lg font-bold text-light-on-surface">
                  {selectedStudent.name}
                </h3>
                <p className="font-mono text-mono-sm text-light-on-surface-variant">
                  {selectedStudent.code} · Rank #{selectedStudent.rank}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedStudent(null)}
                aria-label="Close modal"
                className="p-1.5 rounded-xl text-light-on-surface-variant hover:bg-light-surface-container-low"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-3 gap-gutter-sm rounded-2xl bg-light-surface-container-low border border-light-outline-variant p-gutter-md text-center">
              <div>
                <span className="block text-label-sm text-light-on-surface-variant">
                  Exam
                </span>
                <span className="font-bold text-title-md tabular-nums">
                  {selectedStudent.exam.toFixed(2)}
                </span>
              </div>
              <div>
                <span className="block text-label-sm text-light-on-surface-variant">
                  Activities
                </span>
                <span className="font-bold text-title-md tabular-nums">
                  {selectedStudent.activities.toFixed(2)}
                </span>
              </div>
              <div>
                <span className="block text-label-sm text-light-on-surface-variant">
                  GPA
                </span>
                <span
                  className={`font-bold text-title-md tabular-nums ${selectedStudent.gpa < 10 ? "text-light-tertiary" : "text-light-primary"}`}
                >
                  {selectedStudent.gpa.toFixed(2)}
                </span>
              </div>
            </div>

            <button
              type="button"
              onClick={() => {
                const name = selectedStudent.name;
                setSelectedStudent(null);
                setAiDrawerOpen(true);
                handleAskAI(
                  `Draft a short French report-card remark for ${name}`,
                );
              }}
              className="w-full inline-flex items-center justify-center gap-2 py-2.5 rounded-2xl bg-light-primary text-light-on-primary text-label-lg font-semibold hover:bg-light-primary-container transition-colors"
            >
              <Sparkles className="w-4 h-4" />
              <span>Generate AI Remark</span>
            </button>
          </div>
        </div>
      )}

      {/* TOAST */}
      {toast && (
        <div
          role="status"
          className="fixed bottom-5 right-5 z-50 inline-flex items-center gap-2 px-gutter-md py-3 rounded-2xl bg-dark-surface-container-lowest text-dark-on-surface border border-dark-outline-variant shadow-xl text-body-sm"
        >
          <FileSpreadsheet className="w-4 h-4 text-dark-primary" />
          <span>{toast}</span>
        </div>
      )}
    </>
  );
}
