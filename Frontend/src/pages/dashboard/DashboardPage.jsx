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
  ArrowLeftRight,
  X,
  ChevronRight,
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
    color: "bg-amber-500",
    match: (gpa) => gpa >= 10 && gpa < 12,
  },
  {
    id: "below10",
    label: "< 10 (At-Risk)",
    color: "bg-light-error",
    match: (gpa) => gpa < 10,
  },
];

export default function DashboardPage() {
  const outlet = useOutletContext() || {};
  const selectedClass = outlet.selectedClass || "2BAC PC1";
  const setHeaderActions = outlet.setHeaderActions;

  const { getClassData } = useClassData();
  const navigate = useNavigate();
  const searchInputRef = useRef(null);

  const classData = useMemo(
    () => getClassData(selectedClass),
    [getClassData, selectedClass],
  );

  const [search, setSearch] = useState("");
  const [tierFilter, setTierFilter] = useState("all");
  const [sortBy, setSortBy] = useState("rank");
  const [sortDir, setSortDir] = useState("asc");
  const [activeStudentCode, setActiveStudentCode] = useState(null);

  const activeStudent = useMemo(
    () => classData.students.find((s) => s.code === activeStudentCode) || null,
    [classData.students, activeStudentCode],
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
          <span>Ask MassarAI</span>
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

    return [...classData.students]
      .filter((s) => {
        if (tierObj && !tierObj.match(s.gpa)) return false;
        if (!q) return true;
        return (
          s.name.toLowerCase().includes(q) || s.code.toLowerCase().includes(q)
        );
      })
      .sort((a, b) => {
        let diff = 0;
        if (sortBy === "name") diff = a.name.localeCompare(b.name);
        else if (sortBy === "gpa") diff = a.gpa - b.gpa;
        else if (sortBy === "examTotal") diff = a.examTotal - b.examTotal;
        else if (sortBy === "iaTotal") diff = a.iaTotal - b.iaTotal;
        else diff = a.rank - b.rank;
        return sortDir === "asc" ? diff : -diff;
      });
  }, [classData.students, search, tierFilter, sortBy, sortDir]);

  const { stats } = classData;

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
              {stats.avgGpa.toFixed(2)}
              <span className="text-sm font-normal text-light-on-surface-variant">
                /20
              </span>
            </div>
            <p className="mt-1 text-xs text-light-on-surface-variant">
              {selectedClass} • {classData.semester}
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
              {stats.passRate}%
            </div>
            <p className="mt-1 text-xs text-light-on-surface-variant font-mono tabular-nums">
              {stats.passCount} / {stats.count} students &ge; 10/20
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
                At-Risk (&lt; 10/20)
              </span>
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-light-error-container text-light-on-error-container">
                <AlertTriangle className="h-4 w-4" />
              </span>
            </div>
            <div className="mt-3 font-mono tabular-nums text-2xl font-bold text-light-error">
              {stats.atRiskCount}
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
              {stats.topStudent?.name || "—"}
            </div>
            <p className="mt-1 font-mono tabular-nums text-xs text-dark-primary">
              {stats.topStudent
                ? `${stats.topStudent.gpa.toFixed(2)}/20 • ${stats.topStudent.code}`
                : "No students yet"}
            </p>
          </div>
        </section>

        {/* Distribution & Quick Actions Row */}
        <section className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Interactive Click-to-Filter Grade Distribution */}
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
                const count = stats.distribution[tier.id] || 0;
                const pct =
                  stats.count > 0 ? Math.round((count / stats.count) * 100) : 0;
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

          {/* Quick Workflows Card */}
          <div className="rounded-2xl border border-light-outline-variant/80 bg-light-surface p-5 flex flex-col justify-between gap-4 shadow-xs">
            <div className="space-y-3">
              <h2 className="font-headline text-base font-bold text-light-on-surface">
                Quick Workflows
              </h2>
              <Link
                to="/gradebook"
                className="flex items-center justify-between rounded-2xl border border-light-outline-variant/70 bg-light-surface-container-low p-3.5 hover:border-light-primary transition-colors"
              >
                <div className="flex items-center gap-3">
                  <Table2 className="h-4 w-4 text-light-primary" />
                  <div>
                    <div className="text-xs font-bold text-light-on-surface">
                      Edit Marks &amp; IA Grid
                    </div>
                    <div className="text-[11px] text-light-on-surface-variant">
                      Live /20 normalization
                    </div>
                  </div>
                </div>
                <ChevronRight className="h-4 w-4 text-light-on-surface-variant" />
              </Link>

              <Link
                to="/import-export"
                className="flex items-center justify-between rounded-2xl border border-light-outline-variant/70 bg-light-surface-container-low p-3.5 hover:border-light-primary transition-colors"
              >
                <div className="flex items-center gap-3">
                  <ArrowLeftRight className="h-4 w-4 text-light-primary" />
                  <div>
                    <div className="text-xs font-bold text-light-on-surface">
                      Import / Export Massar Sheet
                    </div>
                    <div className="text-[11px] text-light-on-surface-variant">
                      CSV &amp; Excel validation
                    </div>
                  </div>
                </div>
                <ChevronRight className="h-4 w-4 text-light-on-surface-variant" />
              </Link>

              <Link
                to="/chatai"
                className="flex items-center justify-between rounded-2xl bg-dark-surface-container-lowest p-3.5 text-dark-on-surface hover:bg-dark-surface-container transition-colors"
              >
                <div className="flex items-center gap-3">
                  <Sparkles className="h-4 w-4 text-dark-primary" />
                  <div>
                    <div className="text-xs font-bold">Open MassarAI Chat</div>
                    <div className="text-[11px] text-dark-on-surface-variant">
                      Remarks in FR / AR / Darija
                    </div>
                  </div>
                </div>
                <ChevronRight className="h-4 w-4 text-dark-primary" />
              </Link>
            </div>
          </div>
        </section>

        {/* Live Student Roster Table */}
        <section className="rounded-2xl border border-light-outline-variant/80 bg-light-surface shadow-xs overflow-hidden">
          <div className="p-4 sm:p-5 border-b border-light-outline-variant/70 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2 className="font-headline text-base font-bold text-light-on-surface">
                Student Roster ({filteredStudents.length})
              </h2>
              <p className="text-xs text-light-on-surface-variant">
                Click any student row to inspect breakdown or draft an AI
                remark.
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
                {filteredStudents.map((s) => (
                  <tr
                    key={s.code}
                    onClick={() => setActiveStudentCode(s.code)}
                    className="hover:bg-light-surface-container-low/70 cursor-pointer transition-colors"
                  >
                    <td className="px-4 py-3 font-mono tabular-nums font-bold text-light-on-surface-variant">
                      #{s.rank}
                    </td>
                    <td className="px-4 py-3 font-mono text-light-on-surface-variant">
                      {s.code}
                    </td>
                    <td className="px-4 py-3 font-semibold text-light-on-surface">
                      {s.name}
                    </td>
                    <td className="px-4 py-3 text-right font-mono tabular-nums">
                      {s.examTotal.toFixed(2)}
                    </td>
                    <td className="px-4 py-3 text-right font-mono tabular-nums">
                      {s.iaTotal.toFixed(2)}
                    </td>
                    <td className="px-4 py-3 text-right font-mono tabular-nums font-bold text-light-on-surface">
                      {s.gpa.toFixed(2)}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <span
                        className={`inline-block rounded-xl px-2.5 py-0.5 text-[11px] font-semibold ${
                          s.gpa >= 14
                            ? "bg-light-secondary-container text-light-on-secondary-container"
                            : s.gpa >= 10
                              ? "bg-light-surface-container-low text-light-on-surface"
                              : "bg-light-error-container text-light-on-error-container"
                        }`}
                      >
                        {s.gpa >= 14
                          ? "Distinction"
                          : s.gpa >= 10
                            ? "Passing"
                            : "At-Risk"}
                      </span>
                    </td>
                  </tr>
                ))}

                {filteredStudents.length === 0 && (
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
            onClick={() => setActiveStudentCode(null)}
          />
          <div className="relative z-10 w-full max-w-md rounded-2xl border border-light-outline-variant bg-light-surface p-6 shadow-2xl space-y-5">
            <div className="flex items-start justify-between gap-3">
              <div>
                <span className="font-mono text-xs text-light-on-surface-variant">
                  {activeStudent.code} • Rank #{activeStudent.rank}
                </span>
                <h3 className="font-headline text-lg font-bold text-light-on-surface">
                  {activeStudent.name}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setActiveStudentCode(null)}
                className="rounded-xl p-1.5 text-light-on-surface-variant hover:bg-light-surface-container-low"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="grid grid-cols-3 gap-2.5 text-center">
              <div className="rounded-2xl bg-light-surface-container-low p-3">
                <div className="font-mono tabular-nums text-base font-bold text-light-on-surface">
                  {activeStudent.examTotal.toFixed(2)}
                </div>
                <div className="text-[11px] text-light-on-surface-variant">
                  Exams /20
                </div>
              </div>
              <div className="rounded-2xl bg-light-surface-container-low p-3">
                <div className="font-mono tabular-nums text-base font-bold text-light-on-surface">
                  {activeStudent.iaTotal.toFixed(2)}
                </div>
                <div className="text-[11px] text-light-on-surface-variant">
                  IA /20
                </div>
              </div>
              <div className="rounded-2xl bg-dark-surface-container-lowest p-3 text-dark-on-surface">
                <div className="font-mono tabular-nums text-base font-bold text-dark-primary">
                  {activeStudent.gpa.toFixed(2)}
                </div>
                <div className="text-[11px] text-dark-on-surface-variant">
                  Final GPA
                </div>
              </div>
            </div>

            <div className="rounded-2xl border border-light-outline-variant/70 bg-light-surface-container-low p-3.5 text-xs grid grid-cols-2 gap-2 font-mono tabular-nums">
              <span>Participation: {activeStudent.P.toFixed(2)}/5</span>
              <span>Behavior: {activeStudent.B.toFixed(2)}/5</span>
              <span>Absence: {activeStudent.A.toFixed(2)}/5</span>
              <span>Notebook: {activeStudent.N.toFixed(2)}/5</span>
            </div>

            <div className="flex items-center gap-2.5 pt-1">
              <button
                type="button"
                onClick={() =>
                  navigate(`/chatai?student=${activeStudent.code}`)
                }
                className="flex-1 inline-flex items-center justify-center gap-2 rounded-2xl bg-light-primary px-4 py-2.5 text-xs font-semibold text-light-on-primary hover:bg-light-primary-container transition-colors shadow-sm"
              >
                <Sparkles className="h-4 w-4" />
                Draft AI Remark
              </button>
              <button
                type="button"
                onClick={() => navigate("/gradebook")}
                className="rounded-2xl border border-light-outline-variant px-4 py-2.5 text-xs font-semibold text-light-on-surface hover:bg-light-surface-container-low"
              >
                Edit Marks
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
