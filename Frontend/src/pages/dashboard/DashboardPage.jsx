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
    id: "fourteenPlus",
    label: "14 – 20 (Distinction)",
    color: "bg-light-primary",
    match: (gpa) => gpa >= 14,
  },
  {
    id: "twelveTo14",
    label: "12 – 13.99 (Good)",
    color: "bg-light-secondary",
    match: (gpa) => gpa >= 12 && gpa < 14,
  },
  {
    id: "tenTo12",
    label: "10 – 11.99 (Pass)",
    color: "bg-ink",
    match: (gpa) => gpa >= 10 && gpa < 12,
  },
  {
    id: "below10",
    label: "< 10 (At-Risk)",
    color: "bg-light-error",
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
    selectedClass,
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

  const rankings = useMemo(() => statistics?.rankings || [], [statistics]);
  const topStudents = useMemo(() => statistics?.topStudents || [], [statistics]);
  const strugglingStudents = useMemo(
    () => statistics?.strugglingStudents || [],
    [statistics],
  );
  const passingGrade = Number(gradingConfig?.passingGrade ?? 10);

  const distribution = useMemo(() => {
    const d = { below10: 0, tenTo12: 0, twelveTo14: 0, fourteenPlus: 0 };
    for (const r of rankings) {
      const gpa = Number(r.gpa ?? 0);
      if (gpa >= 14) d.fourteenPlus++;
      else if (gpa >= 12) d.twelveTo14++;
      else if (gpa >= 10) d.tenTo12++;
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
          className="hidden sm:inline-flex items-center gap-1.5 rounded-2xl border border-light-outline-variant bg-light-surface px-3.5 py-2 text-xs font-semibold text-light-on-surface hover:bg-light-surface-container-low transition-colors"
        >
          <Table2 className="h-4 w-4 text-light-primary" />
          Gradebook
        </Link>
        <Link
          to="/chatai"
          className="inline-flex items-center gap-1.5 rounded-2xl bg-light-primary px-3.5 py-2 text-xs font-semibold text-light-on-primary hover:bg-light-primary-container transition-colors shadow-sm"
        >
          <Sparkles className="h-4 w-4" />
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
      <div className="min-h-[calc(100vh-4rem)] bg-light-background px-4 sm:px-6 lg:px-8 py-12">
        <div className="mx-auto max-w-lg rounded-2xl border border-light-outline-variant bg-light-surface p-8 text-center space-y-4 shadow-xs">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-light-secondary-container text-light-primary">
            <Users className="h-6 w-6" />
          </div>
          <h2 className="font-headline text-lg font-bold text-light-on-surface">
            Welcome to Your Noqta Workspace
          </h2>
          <p className="text-xs text-light-on-surface-variant">
            No classes are in PostgreSQL yet. Import a Massar{" "}
            <span className="font-mono">ListEleve*.xlsx</span> workbook or create a class manually to see live statistics and rankings.
          </p>
          <div className="flex flex-wrap justify-center gap-2 pt-2">
            <Link
              to="/import-export"
              className="rounded-2xl bg-light-primary px-5 py-2.5 text-xs font-semibold text-light-on-primary shadow-sm"
            >
              Import Massar Excel
            </Link>
            <Link
              to="/semesters"
              className="rounded-2xl border border-light-outline-variant px-4 py-2.5 text-xs font-semibold text-light-on-surface"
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
    <div className="min-h-[calc(100vh-4rem)] bg-light-background px-4 sm:px-6 lg:px-8 py-6">
      <div className="mx-auto max-w-7xl space-y-6">
        {/* Top KPI Cards */}
        <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="rounded-2xl border border-light-outline-variant/80 bg-light-surface p-5 shadow-xs">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold uppercase tracking-wider text-light-on-surface-variant">
                Class Average
              </span>
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-light-secondary-container text-light-primary">
                <TrendingUp className="h-4 w-4" />
              </span>
            </div>
            <div className="mt-3 font-mono tabular-nums text-2xl font-bold text-light-on-surface">
              {fmt(statistics?.classAverage)}
              <span className="text-sm font-normal text-light-on-surface-variant">
                /20
              </span>
            </div>
            <p className="mt-1 text-xs text-light-on-surface-variant">
              {selectedClass.name} • Semester {selectedSemester?.number ?? 1}
            </p>
          </div>

          <div className="rounded-2xl border border-light-outline-variant/80 bg-light-surface p-5 shadow-xs">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold uppercase tracking-wider text-light-on-surface-variant">
                Pass Rate
              </span>
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-light-surface-container-low text-light-primary">
                <Users className="h-4 w-4" />
              </span>
            </div>
            <div className="mt-3 font-mono tabular-nums text-2xl font-bold text-light-on-surface">
              {fmt(statistics?.passRate)}%
            </div>
            <p className="mt-1 text-xs text-light-on-surface-variant font-mono tabular-nums">
              {statistics?.passedCount ?? 0} / {totalCount} &ge; {passingGrade.toFixed(1)}/20
            </p>
          </div>

          <button
            type="button"
            onClick={() =>
              setTierFilter((prev) => (prev === "below10" ? "all" : "below10"))
            }
            className={`text-left rounded-2xl border p-5 shadow-xs transition-all ${
              tierFilter === "below10"
                ? "border-light-error bg-light-error-container/30"
                : "border-light-outline-variant/80 bg-light-surface hover:border-light-error/50"
            }`}
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold uppercase tracking-wider text-light-on-surface-variant">
                At-Risk (&lt; {passingGrade.toFixed(0)}/20)
              </span>
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-light-error-container text-light-on-error-container">
                <AlertTriangle className="h-4 w-4" />
              </span>
            </div>
            <div className="mt-3 font-mono tabular-nums text-2xl font-bold text-light-error">
              {statistics?.failedCount ?? 0}
            </div>
            <p className="mt-1 text-xs text-light-on-surface-variant">
              Click to filter at-risk students
            </p>
          </button>

          <div className="rounded-2xl bg-dark-surface-container-lowest border border-dark-outline-variant/60 p-5 text-dark-on-surface shadow-xs">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold uppercase tracking-wider text-dark-primary">
                Top Performer
              </span>
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-dark-secondary-container text-dark-primary">
                <Award className="h-4 w-4" />
              </span>
            </div>
            <div className="mt-3 font-headline text-base font-bold truncate">
              {topStudent?.fullName || "—"}
            </div>
            <p className="mt-1 font-mono tabular-nums text-xs text-dark-primary">
              {topStudent
                ? `${fmt(topStudent.gpa)}/20 • ${topStudent.massarCode}`
                : "No active students yet"}
            </p>
          </div>
        </section>

        {/* Top 3 & Most Struggling 3 Mini Profiles */}
        {rankings.length > 0 && (
          <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="rounded-2xl border border-light-outline-variant/80 bg-light-surface p-5 space-y-3 shadow-xs">
              <div className="flex items-center justify-between">
                <h2 className="font-headline text-sm font-bold text-light-on-surface">
                  Top 3 Students
                </h2>
                <Award className="h-4 w-4 text-light-primary" />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                {topStudents.slice(0, 3).map((s) => (
                  <Link
                    key={s.studentId}
                    to={`/students/${s.studentId}`}
                    className="rounded-2xl border border-light-primary/20 bg-light-secondary-container/35 p-3 hover:border-light-primary transition-colors"
                  >
                    <div className="font-mono text-[10px] text-light-primary font-bold">
                      #{s.rank} • {s.massarCode}
                    </div>
                    <div className="text-xs font-bold text-light-on-surface truncate mt-0.5">
                      {s.fullName}
                    </div>
                    <div className="font-mono tabular-nums text-base font-bold text-light-primary mt-1">
                      {fmt(s.gpa)}/20
                    </div>
                  </Link>
                ))}
              </div>
            </div>

            <div className="rounded-2xl border border-light-outline-variant/80 bg-light-surface p-5 space-y-3 shadow-xs">
              <div className="flex items-center justify-between">
                <h2 className="font-headline text-sm font-bold text-light-on-surface">
                  Needs Most Support (Bottom 3)
                </h2>
                <AlertTriangle className="h-4 w-4 text-light-error" />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                {strugglingStudents.slice(0, 3).map((s) => (
                  <Link
                    key={s.studentId}
                    to={`/students/${s.studentId}`}
                    className="rounded-2xl border border-light-error/20 bg-light-error-container/30 p-3 hover:border-light-error transition-colors"
                  >
                    <div className="font-mono text-[10px] text-light-error font-bold">
                      #{s.rank} • {s.massarCode}
                    </div>
                    <div className="text-xs font-bold text-light-on-surface truncate mt-0.5">
                      {s.fullName}
                    </div>
                    <div className="font-mono tabular-nums text-base font-bold text-light-error mt-1">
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
          <div className="lg:col-span-2 rounded-2xl border border-light-outline-variant/80 bg-light-surface p-5 space-y-4 shadow-xs">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="font-headline text-base font-bold text-light-on-surface">
                  Grade Distribution
                </h2>
                <p className="text-xs text-light-on-surface-variant">
                  Click any bar to filter the roster below.
                </p>
              </div>
              {tierFilter !== "all" && (
                <button
                  type="button"
                  onClick={() => setTierFilter("all")}
                  className="text-xs font-semibold text-light-primary hover:underline"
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
                    className={`w-full text-left rounded-2xl p-2.5 transition-all ${
                      active
                        ? "bg-light-secondary-container/40 ring-1 ring-light-primary"
                        : "hover:bg-light-surface-container-low"
                    }`}
                  >
                    <div className="flex items-center justify-between text-xs mb-1.5">
                      <span className="font-semibold text-light-on-surface">
                        {tier.label}
                      </span>
                      <span className="font-mono tabular-nums text-light-on-surface-variant">
                        {count} ({pct}%)
                      </span>
                    </div>
                    <div className="h-2.5 w-full rounded-full bg-light-surface-container-low overflow-hidden">
                      <div
                        className={`h-full rounded-full transition-all duration-300 ${tier.color}`}
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="rounded-2xl border border-light-outline-variant/80 bg-light-surface p-5 flex flex-col gap-3 shadow-xs">
            <h2 className="font-headline text-base font-bold text-light-on-surface">
              Quick Workflows
            </h2>

            <Link
              to="/gradebook"
              className="flex items-center justify-between rounded-2xl border border-light-outline-variant/70 bg-light-surface-container-low p-3 hover:border-light-primary transition-colors"
            >
              <div className="flex items-center gap-3">
                <Table2 className="h-4 w-4 text-light-primary" />
                <div>
                  <div className="text-xs font-bold text-light-on-surface">
                    Edit Marks &amp; IA Grid
                  </div>
                  <div className="text-[11px] text-light-on-surface-variant">
                    Dynamic weighted columns
                  </div>
                </div>
              </div>
              <ChevronRight className="h-4 w-4 text-light-on-surface-variant" />
            </Link>

            <Link
              to="/semesters"
              className="flex items-center justify-between rounded-2xl border border-light-outline-variant/70 bg-light-surface-container-low p-3 hover:border-light-primary transition-colors"
            >
              <div className="flex items-center gap-3">
                <SlidersHorizontal className="h-4 w-4 text-light-primary" />
                <div>
                  <div className="text-xs font-bold text-light-on-surface">
                    Semesters &amp; Weights
                  </div>
                  <div className="text-[11px] text-light-on-surface-variant">
                    Exams, sub-exams &amp; sliders
                  </div>
                </div>
              </div>
              <ChevronRight className="h-4 w-4 text-light-on-surface-variant" />
            </Link>

            <Link
              to="/import-export"
              className="flex items-center justify-between rounded-2xl border border-light-outline-variant/70 bg-light-surface-container-low p-3 hover:border-light-primary transition-colors"
            >
              <div className="flex items-center gap-3">
                <ArrowLeftRight className="h-4 w-4 text-light-primary" />
                <div>
                  <div className="text-xs font-bold text-light-on-surface">
                    Import / Export Massar
                  </div>
                  <div className="text-[11px] text-light-on-surface-variant">
                    ListEleve &amp; NotesCC .xlsx
                  </div>
                </div>
              </div>
              <ChevronRight className="h-4 w-4 text-light-on-surface-variant" />
            </Link>

            <Link
              to="/chatai"
              className="flex items-center justify-between rounded-2xl bg-dark-surface-container-lowest p-3 text-dark-on-surface hover:bg-dark-surface-container transition-colors"
            >
              <div className="flex items-center gap-3">
                <Sparkles className="h-4 w-4 text-dark-primary" />
                <div>
                  <div className="text-xs font-bold">Open Noqta Chat</div>
                  <div className="text-[11px] text-dark-on-surface-variant">
                    Remarks in FR / AR / Darija
                  </div>
                </div>
              </div>
              <ChevronRight className="h-4 w-4 text-dark-primary" />
            </Link>
          </div>
        </section>

        {/* Live Student Roster Table */}
        <section className="rounded-2xl border border-light-outline-variant/80 bg-light-surface shadow-xs overflow-hidden">
          <div className="p-4 sm:p-5 border-b border-light-outline-variant/70 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2 className="font-headline text-base font-bold text-light-on-surface">
                Active Student Roster ({filteredStudents.length})
              </h2>
              <p className="text-xs text-light-on-surface-variant">
                Click any row to inspect breakdown or open full profile.
              </p>
            </div>

            <div className="relative w-full sm:w-72">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-light-on-surface-variant" />
              <input
                ref={searchInputRef}
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search name or Massar ID (Ctrl+K)"
                className="w-full rounded-2xl border border-light-outline-variant bg-light-surface-container-low pl-10 pr-4 py-2 text-xs text-light-on-surface focus:border-light-primary focus:ring-2 focus:ring-light-primary/20 outline-none"
              />
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-light-surface-container-low text-light-on-surface-variant uppercase tracking-wider text-[11px]">
                <tr>
                  <th className="px-4 py-3">
                    <button
                      type="button"
                      onClick={() => toggleSort("rank")}
                      className="inline-flex items-center gap-1 font-semibold hover:text-light-on-surface"
                    >
                      Rank <ArrowUpDown className="h-3 w-3" />
                    </button>
                  </th>
                  <th className="px-4 py-3 font-semibold">Massar Code</th>
                  <th className="px-4 py-3">
                    <button
                      type="button"
                      onClick={() => toggleSort("name")}
                      className="inline-flex items-center gap-1 font-semibold hover:text-light-on-surface"
                    >
                      Student <ArrowUpDown className="h-3 w-3" />
                    </button>
                  </th>
                  <th className="px-4 py-3 text-right">
                    <button
                      type="button"
                      onClick={() => toggleSort("examTotal")}
                      className="inline-flex items-center gap-1 font-semibold hover:text-light-on-surface"
                    >
                      Exams /20 <ArrowUpDown className="h-3 w-3" />
                    </button>
                  </th>
                  <th className="px-4 py-3 text-right">
                    <button
                      type="button"
                      onClick={() => toggleSort("iaTotal")}
                      className="inline-flex items-center gap-1 font-semibold hover:text-light-on-surface"
                    >
                      IA /20 <ArrowUpDown className="h-3 w-3" />
                    </button>
                  </th>
                  <th className="px-4 py-3 text-right">
                    <button
                      type="button"
                      onClick={() => toggleSort("gpa")}
                      className="inline-flex items-center gap-1 font-semibold hover:text-light-on-surface"
                    >
                      GPA /20 <ArrowUpDown className="h-3 w-3" />
                    </button>
                  </th>
                  <th className="px-4 py-3 text-right font-semibold">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-light-outline-variant/60">
                {detailsLoading && rankings.length === 0 ? (
                  <tr>
                    <td
                      colSpan={7}
                      className="px-4 py-10 text-center text-xs text-light-on-surface-variant"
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
                        className="hover:bg-light-surface-container-low/70 cursor-pointer transition-colors"
                      >
                        <td className="px-4 py-3 font-mono tabular-nums font-bold text-light-on-surface-variant">
                          #{s.rank}
                        </td>
                        <td className="px-4 py-3 font-mono text-light-on-surface-variant">
                          {s.massarCode}
                        </td>
                        <td className="px-4 py-3 font-semibold text-light-on-surface">
                          {s.fullName}
                        </td>
                        <td className="px-4 py-3 text-right font-mono tabular-nums">
                          {fmt(s.examsAggregate)}
                        </td>
                        <td className="px-4 py-3 text-right font-mono tabular-nums">
                          {fmt(s.integratedActivitiesTotal)}
                        </td>
                        <td className="px-4 py-3 text-right font-mono tabular-nums font-bold text-light-on-surface">
                          {fmt(gpa)}
                        </td>
                        <td className="px-4 py-3 text-right">
                          <span
                            className={`inline-block rounded-xl px-2.5 py-0.5 text-[11px] font-semibold ${
                              gpa >= 14
                                ? "bg-light-secondary-container text-light-on-secondary-container"
                                : s.passed
                                  ? "bg-light-surface-container-low text-light-on-surface"
                                  : "bg-light-error-container text-light-on-error-container"
                            }`}
                          >
                            {gpa >= 14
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
                      className="px-4 py-10 text-center text-sm text-light-on-surface-variant"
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
            className="fixed inset-0 bg-black/45 backdrop-blur-xs"
            onClick={() => setActiveStudentId(null)}
          />
          <div className="relative z-10 w-full max-w-md rounded-2xl border border-light-outline-variant bg-light-surface p-6 shadow-2xl space-y-5">
            <div className="flex items-start justify-between gap-3">
              <div>
                <span className="font-mono text-xs text-light-on-surface-variant">
                  {activeStudent.massarCode} • Rank #{activeStudent.rank}
                </span>
                <h3 className="font-headline text-lg font-bold text-light-on-surface">
                  {activeStudent.fullName}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setActiveStudentId(null)}
                className="rounded-xl p-1.5 text-light-on-surface-variant hover:bg-light-surface-container-low"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="grid grid-cols-3 gap-2.5 text-center">
              <div className="rounded-2xl bg-light-surface-container-low p-3">
                <div className="font-mono tabular-nums text-base font-bold text-light-on-surface">
                  {fmt(activeStudent.examsAggregate)}
                </div>
                <div className="text-[11px] text-light-on-surface-variant">
                  Exams /20
                </div>
              </div>
              <div className="rounded-2xl bg-light-surface-container-low p-3">
                <div className="font-mono tabular-nums text-base font-bold text-light-on-surface">
                  {fmt(activeStudent.integratedActivitiesTotal)}
                </div>
                <div className="text-[11px] text-light-on-surface-variant">
                  IA /20
                </div>
              </div>
              <div className="rounded-2xl bg-dark-surface-container-lowest p-3 text-dark-on-surface">
                <div className="font-mono tabular-nums text-base font-bold text-dark-primary">
                  {fmt(activeStudent.gpa)}
                </div>
                <div className="text-[11px] text-dark-on-surface-variant">
                  Sem GPA
                </div>
              </div>
            </div>

            {activeStudent.activityBreakdowns?.length > 0 && (
              <div className="rounded-2xl border border-light-outline-variant/70 bg-light-surface-container-low p-3.5 text-xs grid grid-cols-2 gap-2 font-mono tabular-nums">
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
                className="flex-1 inline-flex items-center justify-center gap-2 rounded-2xl bg-light-primary px-4 py-2.5 text-xs font-semibold text-light-on-primary hover:bg-light-primary-container transition-colors shadow-sm"
              >
                <ExternalLink className="h-4 w-4" />
                Full Profile
              </Link>
              <button
                type="button"
                onClick={() =>
                  navigate(`/chatai?student=${activeStudent.massarCode}`)
                }
                className="inline-flex items-center gap-1.5 rounded-2xl border border-light-outline-variant px-4 py-2.5 text-xs font-semibold text-light-on-surface hover:bg-light-surface-container-low"
              >
                <Sparkles className="h-4 w-4 text-light-primary" />
                AI Remark
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
