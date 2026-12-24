import { useState, useEffect, useMemo, useRef } from "react";
import { useOutletContext, useNavigate, Link } from "react-router-dom";
import {
  Users,
  TrendingUp,
  AlertTriangle,
  Award,
  Search,
  Sparkles,
  ArrowUpDown,
  Table2,
  SlidersHorizontal,
  ArrowLeftRight,
  X,
  ChevronRight,
  ExternalLink,
} from "lucide-react";
import { useClassData } from "../../context/ClassDataContext";

const TIERS = [
  {
    id: "eighteenPlus",
    label: "19 – 20 (Distinction)",
    color: "bg-ink",
    match: (gpa) => gpa >= 19,
  },
  {
    id: "fourteenTo18",
    label: "14 – 18.99 (Good)",
    color: "bg-muted",
    match: (gpa) => gpa >= 14 && gpa < 19,
  },
  {
    id: "tenTo14",
    label: "10 – 13.99 (Pass)",
    color: "bg-[var(--border-hairline)] border border-border-strong",
    match: (gpa) => gpa >= 10 && gpa < 14,
  },
  {
    id: "below10",
    label: "< 10 (At-Risk)",
    color: "bg-surface border border-border-strong",
    match: (gpa) => gpa < 10,
  },
];

function fmt(val) {
  const n = Number(val);
  return Number.isNaN(n) ? "0.00" : n.toFixed(2);
}

export default function DashboardPage() {
  const outlet = useOutletContext() || {};
  const setHeaderActions = outlet.setHeaderActions;

  const {
    selectedYearId,
    selectedYearLabel,
    selectedClassId,
    selectedClass,
    selectedSemesterId,
    selectedSemester,
    statistics,
    detailsLoading,
    gradingConfig,
  } = useClassData();

  const navigate = useNavigate();
  const searchInputRef = useRef(null);

  const [search, setSearch] = useState("");
  const [tierFilter, setTierFilter] = useState("all");
  const [sortBy, setSortBy] = useState("rank");
  const [sortDir, setSortDir] = useState("asc");
  const [activeStudentId, setActiveStudentId] = useState(null);

  useEffect(() => {
    setTierFilter("all");
    setActiveStudentId(null);
  }, [selectedYearId, selectedClassId, selectedSemesterId]);

  const rankings = useMemo(() => statistics?.rankings || [], [statistics]);
  const topStudents = useMemo(() => statistics?.topStudents || [], [statistics]);
  const strugglingStudents = useMemo(
    () => statistics?.strugglingStudents || [],
    [statistics],
  );
  const passingGrade = Number(gradingConfig?.passingGrade ?? 10);

  const distribution = useMemo(() => {
    const d = { below10: 0, tenTo14: 0, fourteenTo18: 0, eighteenPlus: 0 };
    for (const r of rankings) {
      const gpa = Number(r.gpa ?? 0);
      if (gpa >= 18) d.eighteenPlus++;
      else if (gpa >= 14) d.fourteenTo18++;
      else if (gpa >= 10) d.tenTo14++;
      else d.below10++;
    }
    return d;
  }, [rankings]);

  const activeStudent = useMemo(
    () => rankings.find((s) => s.studentId === activeStudentId) || null,
    [rankings, activeStudentId],
  );

  // Ctrl+K / Cmd+K quick search focus
  useEffect(() => {
    const onKeyDown = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        searchInputRef.current?.focus();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  // Inject header actions into AppLayout
  useEffect(() => {
    if (!setHeaderActions) return;
    setHeaderActions(
      <div className="flex items-center gap-2">
        <Link
          to="/gradebook"
          className="hidden sm:inline-flex items-center gap-1.5 border border-border-strong bg-surface px-3.5 py-2 text-xs font-semibold text-ink hover:bg-subtle transition-colors"
        >
          <Table2 className="h-4 w-4 text-ink" strokeWidth={1.7} />
          Gradebook
        </Link>
        <Link
          to="/chatai"
          className="inline-flex items-center gap-1.5 border border-[var(--btn-primary-bg)] bg-[var(--btn-primary-bg)] px-3.5 py-2 text-xs font-semibold text-[var(--btn-primary-ink)] hover:bg-[var(--btn-primary-hover)] transition-colors"
        >
          <Sparkles className="h-4 w-4" strokeWidth={1.7} />
          <span>Ask Noqta</span>
        </Link>
      </div>,
    );
    return () => setHeaderActions(null);
  }, [setHeaderActions]);

  const toggleSort = (field) => {
    if (sortBy === field) {
      setSortDir((d) => (d === "asc" ? "desc" : "asc"));
    } else {
      setSortBy(field);
      setSortDir(field === "gpa" ? "desc" : "asc");
    }
  };

  const filteredStudents = useMemo(() => {
    const q = search.trim().toLowerCase();
    const tierObj = TIERS.find((t) => t.id === tierFilter);

    return [...rankings]
      .filter((s) => {
        if (tierObj && !tierObj.match(Number(s.gpa ?? 0))) return false;
        if (!q) return true;
        return (
          (s.fullName || "").toLowerCase().includes(q) ||
          (s.massarCode || "").toLowerCase().includes(q)
        );
      })
      .sort((a, b) => {
        let diff = 0;
        if (sortBy === "name") diff = (a.fullName || "").localeCompare(b.fullName || "");
        else if (sortBy === "gpa") diff = Number(a.gpa ?? 0) - Number(b.gpa ?? 0);
        else if (sortBy === "examTotal")
          diff = Number(a.examsAggregate ?? 0) - Number(b.examsAggregate ?? 0);
        else if (sortBy === "iaTotal")
          diff =
            Number(a.integratedActivitiesTotal ?? 0) -
            Number(b.integratedActivitiesTotal ?? 0);
        else diff = (a.rank ?? 9999) - (b.rank ?? 9999);
        return sortDir === "asc" ? diff : -diff;
      });
  }, [rankings, search, tierFilter, sortBy, sortDir]);

  if (!selectedClass) {
    return (
      <div className="min-h-[calc(100vh-4rem)] bg-canvas px-4 sm:px-6 lg:px-8 py-12">
        <div className="mx-auto max-w-lg border border-border-strong bg-surface p-8 text-center space-y-4">
          <div className="mx-auto flex h-12 w-12 items-center justify-center border border-border-strong bg-rail text-ink">
            <Users className="h-6 w-6" strokeWidth={1.6} />
          </div>
          <h2 className="font-headline text-lg font-bold text-ink">
            Welcome to Your Noqta Workspace
          </h2>
          <p className="text-xs text-muted">
            {selectedYearLabel
              ? `No classes exist for school year ${selectedYearLabel} yet. Import a Massar `
              : "No classes are in PostgreSQL yet. Import a Massar "}
            <span className="font-mono">ListEleve*.xlsx</span> workbook or create a class manually to see live statistics and rankings.
          </p>
          <div className="flex flex-wrap justify-center gap-2 pt-2">
            <Link
              to="/import-export"
              className="border border-[var(--btn-primary-bg)] bg-[var(--btn-primary-bg)] px-5 py-2.5 text-xs font-semibold text-[var(--btn-primary-ink)] hover:bg-[var(--btn-primary-hover)] transition-colors"
            >
              Import Massar Excel
            </Link>
            <Link
              to="/semesters"
              className="border border-border-strong bg-surface px-4 py-2.5 text-xs font-semibold text-ink hover:bg-subtle transition-colors"
            >
              Configure Semesters
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const totalCount = statistics?.totalActiveStudents ?? rankings.length;
  const topStudent = topStudents[0] || null;

  return (
    <div className="min-h-[calc(100vh-4rem)] bg-canvas px-4 sm:px-6 lg:px-8 py-6">
      <div className="mx-auto max-w-7xl space-y-6">
        {/* Top KPI Cards */}
        <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="border border-border-strong bg-surface p-5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold uppercase tracking-wider text-muted">
                Class Average
              </span>
              <span className="flex h-9 w-9 items-center justify-center border border-hairline bg-rail text-ink">
                <TrendingUp className="h-4 w-4" strokeWidth={1.7} />
              </span>
            </div>
            <div className="mt-3 font-mono tabular-nums text-2xl font-bold text-ink">
              {fmt(statistics?.classAverage)}
              <span className="text-sm font-normal text-muted">/20</span>
            </div>
            <p className="mt-1 text-xs text-muted">
              {selectedClass.name} • S{selectedSemester?.number ?? 1}
              {selectedYearLabel ? ` • ${selectedYearLabel}` : ""}
            </p>
          </div>

          <div className="border border-border-strong bg-surface p-5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold uppercase tracking-wider text-muted">
                Pass Rate
              </span>
              <span className="flex h-9 w-9 items-center justify-center border border-hairline bg-rail text-ink">
                <Users className="h-4 w-4" strokeWidth={1.7} />
              </span>
            </div>
            <div className="mt-3 font-mono tabular-nums text-2xl font-bold text-ink">
              {fmt(statistics?.passRate)}%
            </div>
            <p className="mt-1 text-xs text-muted font-mono tabular-nums">
              {statistics?.passedCount ?? 0} / {totalCount} &ge; {passingGrade.toFixed(1)}/20
            </p>
          </div>

          <button
            type="button"
            onClick={() =>
              setTierFilter((prev) => (prev === "below10" ? "all" : "below10"))
            }
            className={`text-left border p-5 transition-colors ${
              tierFilter === "below10"
                ? "border-[var(--btn-primary-bg)] bg-[var(--btn-primary-bg)] text-[var(--btn-primary-ink)]"
                : "border-border-strong bg-surface text-ink hover:bg-rail"
            }`}
          >
            <div className="flex items-center justify-between">
              <span
                className={`text-xs font-semibold uppercase tracking-wider ${
                  tierFilter === "below10" ? "opacity-80" : "text-muted"
                }`}
              >
                At-Risk (&lt; {passingGrade.toFixed(0)}/20)
              </span>
              <span
                className={`flex h-9 w-9 items-center justify-center border ${
                  tierFilter === "below10"
                    ? "border-current"
                    : "border-hairline bg-rail text-ink"
                }`}
              >
                <AlertTriangle className="h-4 w-4" strokeWidth={1.7} />
              </span>
            </div>
            <div className="mt-3 font-mono tabular-nums text-2xl font-bold">
              {statistics?.failedCount ?? 0}
            </div>
            <p
              className={`mt-1 text-xs ${
                tierFilter === "below10" ? "opacity-80" : "text-muted"
              }`}
            >
              Click to filter at-risk students
            </p>
          </button>

          <div className="border border-[var(--btn-primary-bg)] bg-[var(--btn-primary-bg)] p-5 text-[var(--btn-primary-ink)]">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold uppercase tracking-wider opacity-80">
                Top Performer
              </span>
              <span className="flex h-9 w-9 items-center justify-center border border-current">
                <Award className="h-4 w-4" strokeWidth={1.7} />
              </span>
            </div>
            <div className="mt-3 font-headline text-base font-bold truncate">
              {topStudent?.fullName || "—"}
            </div>
            <p className="mt-1 font-mono tabular-nums text-xs opacity-80">
              {topStudent
                ? `${fmt(topStudent.gpa)}/20 • ${topStudent.massarCode}`
                : "No active students yet"}
            </p>
          </div>
        </section>

        {/* Top 3 & Most Struggling 3 Mini Profiles */}
        {rankings.length > 0 && (
          <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="border border-border-strong bg-surface p-5 space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="font-headline text-sm font-bold text-ink">
                  Top 3 Students
                </h2>
                <Award className="h-4 w-4 text-ink" strokeWidth={1.7} />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                {topStudents.slice(0, 3).map((s) => (
                  <Link
                    key={s.studentId}
                    to={`/students/${s.studentId}`}
                    className="border border-border-strong bg-rail p-3 hover:bg-subtle transition-colors"
                  >
                    <div className="font-mono text-[10px] text-ink font-bold">
                      #{s.rank} • {s.massarCode}
                    </div>
                    <div className="text-xs font-bold text-ink truncate mt-0.5">
                      {s.fullName}
                    </div>
                    <div className="font-mono tabular-nums text-base font-bold text-ink mt-1">
                      {fmt(s.gpa)}/20
                    </div>
                  </Link>
                ))}
              </div>
            </div>

            <div className="border border-border-strong bg-surface p-5 space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="font-headline text-sm font-bold text-ink">
                  Needs Most Support (Bottom 3)
                </h2>
                <AlertTriangle className="h-4 w-4 text-ink" strokeWidth={1.7} />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                {strugglingStudents.slice(0, 3).map((s) => (
                  <Link
                    key={s.studentId}
                    to={`/students/${s.studentId}`}
                    className="border border-hairline border-l-[3px] border-l-ink bg-surface p-3 hover:border-border-strong hover:bg-rail transition-colors"
                  >
                    <div className="font-mono text-[10px] text-muted font-bold">
                      #{s.rank} • {s.massarCode}
                    </div>
                    <div className="text-xs font-bold text-ink truncate mt-0.5">
                      {s.fullName}
                    </div>
                    <div className="font-mono tabular-nums text-base font-bold text-ink mt-1">
                      {fmt(s.gpa)}/20
                    </div>
                  </Link>
                ))}
              </div>
            </div>
          </section>
        )}

        {/* Distribution & Quick Actions Row */}
        <section className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 border border-border-strong bg-surface p-5 space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="font-headline text-base font-bold text-ink">
                  Grade Distribution
                </h2>
                <p className="text-xs text-muted">
                  Click any bar to filter the roster below.
                </p>
              </div>
              {tierFilter !== "all" && (
                <button
                  type="button"
                  onClick={() => setTierFilter("all")}
                  className="text-xs font-semibold text-ink underline hover:opacity-70"
                >
                  Clear filter
                </button>
              )}
            </div>

            <div className="space-y-3">
              {TIERS.map((tier) => {
                const count = distribution[tier.id] || 0;
                const pct =
                  totalCount > 0 ? Math.round((count / totalCount) * 100) : 0;
                const active = tierFilter === tier.id;
                return (
                  <button
                    key={tier.id}
                    type="button"
                    onClick={() =>
                      setTierFilter((prev) =>
                        prev === tier.id ? "all" : tier.id,
                      )
                    }
                    className={`w-full text-left border p-2.5 transition-colors ${
                      active
                        ? "border-border-strong border-l-[3px] border-l-ink bg-rail"
                        : "border-transparent hover:bg-rail"
                    }`}
                  >
                    <div className="flex items-center justify-between text-xs mb-1.5">
                      <span className="font-semibold text-ink">
                        {tier.label}
                      </span>
                      <span className="font-mono tabular-nums text-muted">
                        {count} ({pct}%)
                      </span>
                    </div>
                    <div className="h-2.5 w-full border border-hairline bg-rail overflow-hidden">
                      <div
                        className={`h-full transition-all duration-300 ${tier.color}`}
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="border border-border-strong bg-surface p-5 flex flex-col gap-3">
            <h2 className="font-headline text-base font-bold text-ink">
              Quick Workflows
            </h2>

            <Link
              to="/gradebook"
              className="flex items-center justify-between border border-hairline bg-rail p-3 hover:border-border-strong transition-colors"
            >
              <div className="flex items-center gap-3">
                <Table2 className="h-4 w-4 text-ink" strokeWidth={1.7} />
                <div>
                  <div className="text-xs font-bold text-ink">
                    Edit Marks
                  </div>
                  <div className="text-[11px] text-muted">
                    Dynamic weighted columns
                  </div>
                </div>
              </div>
              <ChevronRight className="h-4 w-4 text-muted" />
            </Link>

            <Link
              to="/semesters"
              className="flex items-center justify-between border border-hairline bg-rail p-3 hover:border-border-strong transition-colors"
            >
              <div className="flex items-center gap-3">
                <SlidersHorizontal className="h-4 w-4 text-ink" strokeWidth={1.7} />
                <div>
                  <div className="text-xs font-bold text-ink">
                    Semesters &amp; Weights
                  </div>
                  <div className="text-[11px] text-muted">
                    Exams, sub-exams &amp; sliders
                  </div>
                </div>
              </div>
              <ChevronRight className="h-4 w-4 text-muted" />
            </Link>

            <Link
              to="/import-export"
              className="flex items-center justify-between border border-hairline bg-rail p-3 hover:border-border-strong transition-colors"
            >
              <div className="flex items-center gap-3">
                <ArrowLeftRight className="h-4 w-4 text-ink" strokeWidth={1.7} />
                <div>
                  <div className="text-xs font-bold text-ink">
                    Import / Export Massar
                  </div>
                  <div className="text-[11px] text-muted">
                    ListEleve &amp; NotesCC .xlsx
                  </div>
                </div>
              </div>
              <ChevronRight className="h-4 w-4 text-muted" />
            </Link>

            <Link
              to="/chatai"
              className="flex items-center justify-between border border-[var(--btn-primary-bg)] bg-[var(--btn-primary-bg)] p-3 text-[var(--btn-primary-ink)] hover:bg-[var(--btn-primary-hover)] transition-colors"
            >
              <div className="flex items-center gap-3">
                <Sparkles className="h-4 w-4" strokeWidth={1.7} />
                <div>
                  <div className="text-xs font-bold">Open Noqta Chat</div>
                  <div className="text-[11px] opacity-80">
                    Remarks in FR / AR / Darija
                  </div>
                </div>
              </div>
              <ChevronRight className="h-4 w-4" />
            </Link>
          </div>
        </section>

        {/* Live Student Roster Table */}
        <section className="border border-border-strong bg-surface overflow-hidden">
          <div className="p-4 sm:p-5 border-b border-hairline flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2 className="font-headline text-base font-bold text-ink">
                Active Student Roster ({filteredStudents.length})
              </h2>
              <p className="text-xs text-muted">
                Click any row to inspect breakdown or open full profile.
              </p>
            </div>

            <div className="relative w-full sm:w-72">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-muted" />
              <input
                ref={searchInputRef}
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search name or Massar ID (Ctrl+K)"
                className="w-full border border-border-strong bg-surface pl-10 pr-4 py-2 text-xs text-ink outline-none focus:border-ink"
              />
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-rail text-muted uppercase tracking-wider text-[11px] border-b border-border-strong">
                <tr>
                  <th className="px-4 py-3">
                    <button
                      type="button"
                      onClick={() => toggleSort("rank")}
                      className="inline-flex items-center gap-1 font-semibold hover:text-ink"
                    >
                      Rank <ArrowUpDown className="h-3 w-3" />
                    </button>
                  </th>
                  <th className="px-4 py-3 font-semibold">Massar Code</th>
                  <th className="px-4 py-3">
                    <button
                      type="button"
                      onClick={() => toggleSort("name")}
                      className="inline-flex items-center gap-1 font-semibold hover:text-ink"
                    >
                      Student <ArrowUpDown className="h-3 w-3" />
                    </button>
                  </th>
                  <th className="px-4 py-3 text-right">
                    <button
                      type="button"
                      onClick={() => toggleSort("examTotal")}
                      className="inline-flex items-center gap-1 font-semibold hover:text-ink"
                    >
                      Exams /20 <ArrowUpDown className="h-3 w-3" />
                    </button>
                  </th>
                  <th className="px-4 py-3 text-right">
                    <button
                      type="button"
                      onClick={() => toggleSort("iaTotal")}
                      className="inline-flex items-center gap-1 font-semibold hover:text-ink"
                    >
                      IA /20 <ArrowUpDown className="h-3 w-3" />
                    </button>
                  </th>
                  <th className="px-4 py-3 text-right">
                    <button
                      type="button"
                      onClick={() => toggleSort("gpa")}
                      className="inline-flex items-center gap-1 font-semibold hover:text-ink"
                    >
                      GPA /20 <ArrowUpDown className="h-3 w-3" />
                    </button>
                  </th>
                  <th className="px-4 py-3 text-right font-semibold">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-hairline">
                {detailsLoading && rankings.length === 0 ? (
                  <tr>
                    <td
                      colSpan={7}
                      className="px-4 py-10 text-center text-xs text-muted"
                    >
                      Loading class statistics...
                    </td>
                  </tr>
                ) : (
                  filteredStudents.map((s) => {
                    const gpa = Number(s.gpa ?? 0);
                    return (
                      <tr
                        key={s.studentId}
                        onClick={() => setActiveStudentId(s.studentId)}
                        className="hover:bg-rail cursor-pointer transition-colors"
                      >
                        <td className="px-4 py-3 font-mono tabular-nums font-bold text-muted">
                          #{s.rank}
                        </td>
                        <td className="px-4 py-3 font-mono text-muted">
                          {s.massarCode}
                        </td>
                        <td className="px-4 py-3 font-semibold text-ink">
                          {s.fullName}
                        </td>
                        <td className="px-4 py-3 text-right font-mono tabular-nums">
                          {fmt(s.examsAggregate)}
                        </td>
                        <td className="px-4 py-3 text-right font-mono tabular-nums">
                          {fmt(s.integratedActivitiesTotal)}
                        </td>
                        <td className="px-4 py-3 text-right font-mono tabular-nums font-bold text-ink">
                          {fmt(gpa)}
                        </td>
                        <td className="px-4 py-3 text-right">
                          <span
                            className={`inline-block border px-2.5 py-0.5 text-[11px] font-semibold ${
                              gpa >= 19
                                ? "border-[var(--btn-primary-bg)] bg-[var(--btn-primary-bg)] text-[var(--btn-primary-ink)]"
                                : s.passed
                                  ? "border-border-strong bg-rail text-ink"
                                  : "border-border-strong bg-surface text-ink"
                            }`}
                          >
                            {gpa >= 19
                              ? "Distinction"
                              : s.passed
                                ? "Passing"
                                : "At-Risk"}
                          </span>
                        </td>
                      </tr>
                    );
                  })
                )}

                {!detailsLoading && filteredStudents.length === 0 && (
                  <tr>
                    <td
                      colSpan={7}
                      className="px-4 py-10 text-center text-sm text-muted"
                    >
                      No students match the current filter.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </section>
      </div>

      {/* Quick Student Detail Modal */}
      {activeStudent && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="fixed inset-0 bg-black/50"
            onClick={() => setActiveStudentId(null)}
          />
          <div className="relative z-10 w-full max-w-md border border-border-strong bg-surface p-6 space-y-5">
            <div className="flex items-start justify-between gap-3">
              <div>
                <span className="font-mono text-xs text-muted">
                  {activeStudent.massarCode} • Rank #{activeStudent.rank}
                </span>
                <h3 className="font-headline text-lg font-bold text-ink">
                  {activeStudent.fullName}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setActiveStudentId(null)}
                className="border border-hairline p-1.5 text-muted hover:text-ink hover:border-border-strong"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="grid grid-cols-3 gap-2.5 text-center">
              <div className="border border-hairline bg-rail p-3">
                <div className="font-mono tabular-nums text-base font-bold text-ink">
                  {fmt(activeStudent.examsAggregate)}
                </div>
                <div className="text-[11px] text-muted">Exams /20</div>
              </div>
              <div className="border border-hairline bg-rail p-3">
                <div className="font-mono tabular-nums text-base font-bold text-ink">
                  {fmt(activeStudent.integratedActivitiesTotal)}
                </div>
                <div className="text-[11px] text-muted">IA /20</div>
              </div>
              <div className="border border-[var(--btn-primary-bg)] bg-[var(--btn-primary-bg)] p-3 text-[var(--btn-primary-ink)]">
                <div className="font-mono tabular-nums text-base font-bold">
                  {fmt(activeStudent.gpa)}
                </div>
                <div className="text-[11px] opacity-80">Sem GPA</div>
              </div>
            </div>

            {activeStudent.activityBreakdowns?.length > 0 && (
              <div className="border border-hairline bg-rail p-3.5 text-xs grid grid-cols-2 gap-2 font-mono tabular-nums">
                {activeStudent.activityBreakdowns.map((a) => (
                  <span key={a.activityId}>
                    {a.name}: {fmt(a.normalizedScore)}/{Number(a.maxScore).toFixed(0)}
                  </span>
                ))}
              </div>
            )}

            <div className="flex items-center gap-2 pt-1">
              <Link
                to={`/students/${activeStudent.studentId}`}
                className="flex-1 inline-flex items-center justify-center gap-2 border border-[var(--btn-primary-bg)] bg-[var(--btn-primary-bg)] px-4 py-2.5 text-xs font-semibold text-[var(--btn-primary-ink)] hover:bg-[var(--btn-primary-hover)] transition-colors"
              >
                <ExternalLink className="h-4 w-4" strokeWidth={1.7} />
                Full Profile
              </Link>
              <button
                type="button"
                onClick={() =>
                  navigate(`/chatai?student=${activeStudent.massarCode}`)
                }
                className="inline-flex items-center gap-1.5 border border-border-strong bg-surface px-4 py-2.5 text-xs font-semibold text-ink hover:bg-subtle transition-colors"
              >
                <Sparkles className="h-4 w-4 text-ink" strokeWidth={1.7} />
                AI Remark
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
