import { useState, useEffect, useCallback } from "react";
import { useParams, Link, useOutletContext, useNavigate } from "react-router-dom";
import {
  ArrowLeft,
  Archive,
  ArchiveRestore,
  Award,
  Calendar,
  MapPin,
  User,
  Sparkles,
  Table2,
  AlertTriangle,
  Loader2,
} from "lucide-react";
import { api } from "../../services/api";
import { useClassData } from "../../context/ClassDataContext";

function fmt(val) {
  if (val === null || val === undefined || val === "") return "—";
  const n = Number(val);
  return Number.isNaN(n) ? "—" : n.toFixed(2);
}

export default function StudentProfilePage() {
  const { id } = useParams();
  const outlet = useOutletContext() || {};
  const setHeaderActions = outlet.setHeaderActions;
  const navigate = useNavigate();

  const { selectedYearId, selectedSemesterId, archiveStudent } = useClassData();

  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [toggling, setToggling] = useState(false);

  const loadProfile = useCallback(async (signal) => {
    setLoading(true);
    setError(null);
    try {
      const data = await api.getStudentProfile(
        id,
        selectedSemesterId || undefined,
        selectedYearId || undefined,
        signal ? { signal } : undefined,
      );
      setProfile(data);
    } catch (err) {
      if (err?.name !== "AbortError") setError(err.message);
    } finally {
      if (!signal?.aborted) setLoading(false);
    }
  }, [id, selectedSemesterId, selectedYearId]);

  useEffect(() => {
    const controller = new AbortController();
    loadProfile(controller.signal);
    return () => controller.abort();
  }, [loadProfile]);

  const handleToggleArchive = useCallback(async () => {
    if (!profile?.student) return;
    setToggling(true);
    try {
      await archiveStudent(profile.student.id, !profile.student.archived);
      await loadProfile();
    } catch (err) {
      setError(err.message);
    } finally {
      setToggling(false);
    }
  }, [profile, archiveStudent, loadProfile]);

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
        {profile?.student && (
          <button
            type="button"
            disabled={toggling}
            onClick={handleToggleArchive}
            className="inline-flex items-center gap-1.5 border border-border-strong bg-surface px-3.5 py-2 text-xs font-semibold text-ink hover:bg-subtle disabled:opacity-40 transition-colors"
          >
            {profile.student.archived ? (
              <>
                <ArchiveRestore className="h-4 w-4 text-ink" strokeWidth={1.7} />
                Restore
              </>
            ) : (
              <>
                <Archive className="h-4 w-4 text-muted" strokeWidth={1.7} />
                Archive
              </>
            )}
          </button>
        )}
      </div>,
    );
    return () => setHeaderActions(null);
  }, [setHeaderActions, profile, toggling, handleToggleArchive]);

  if (loading) {
    return (
      <div className="min-h-[calc(100vh-4rem)] flex items-center justify-center bg-canvas text-sm text-muted gap-2">
        <Loader2 className="h-4 w-4 animate-spin text-ink" />
        Loading student profile...
      </div>
    );
  }

  if (error || !profile?.student) {
    return (
      <div className="min-h-[calc(100vh-4rem)] bg-canvas px-4 sm:px-6 lg:px-8 py-12">
        <div className="mx-auto max-w-lg border border-border-strong bg-surface p-6 text-center space-y-3">
          <AlertTriangle className="h-6 w-6 text-ink mx-auto" />
          <p className="text-xs font-semibold text-ink">
            {error || "Student not found."}
          </p>
          <button
            type="button"
            onClick={() => navigate(-1)}
            className="border border-border-strong bg-surface px-4 py-2 text-xs font-semibold text-ink hover:bg-subtle"
          >
            Go Back
          </button>
        </div>
      </div>
    );
  }

  const { student, semesters = [], yearlyGpa, yearlyPassed, currentSemester } = profile;
  const fullName = `${student.familyName} ${student.name}`;
  const initials = `${student.familyName?.[0] || ""}${student.name?.[0] || ""}`.toUpperCase() || "ST";

  return (
    <div className="min-h-[calc(100vh-4rem)] bg-canvas px-4 sm:px-6 lg:px-8 py-6">
      <div className="mx-auto max-w-5xl space-y-6">
        <Link
          to="/dashboard"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-muted hover:text-ink"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to Dashboard
        </Link>

        {/* Student Hero Card */}
        <section className="border border-border-strong bg-surface p-6 text-ink flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="flex items-center gap-4">
            <div className="flex h-16 w-16 shrink-0 items-center justify-center border border-border-strong bg-[var(--btn-primary-bg)] text-[var(--btn-primary-ink)] font-headline text-xl font-bold">
              {initials}
            </div>
            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="font-headline text-xl font-bold">{fullName}</h2>
                <span className="border border-border-strong bg-rail px-2.5 py-0.5 font-mono text-[11px] font-semibold text-ink">
                  {student.massarCode}
                </span>
                {student.archived && (
                  <span className="border border-border-strong bg-surface px-2.5 py-0.5 text-[11px] font-semibold text-ink">
                    Archived (excluded from rankings)
                  </span>
                )}
              </div>
              <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted">
                <span className="inline-flex items-center gap-1">
                  <User className="h-3.5 w-3.5" />
                  {student.className}
                  {student.schoolYearLabel ? ` (${student.schoolYearLabel})` : ""} • {student.gender || "—"}
                </span>
                {student.birthDate && (
                  <span className="inline-flex items-center gap-1 font-mono">
                    <Calendar className="h-3.5 w-3.5" />
                    {student.birthDate}
                  </span>
                )}
                {student.birthPlace && (
                  <span className="inline-flex items-center gap-1">
                    <MapPin className="h-3.5 w-3.5" />
                    {student.birthPlace}
                  </span>
                )}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            {currentSemester?.result && (
              <div className="border border-border-strong bg-rail px-4 py-3 text-center">
                <div className="text-[10px] uppercase tracking-wider text-muted">
                  S{currentSemester.semesterNumber} GPA
                </div>
                <div className="font-mono tabular-nums text-xl font-bold text-ink mt-0.5">
                  {fmt(currentSemester.result.gpa)}
                </div>
                <div className="text-[10px] font-mono text-muted">
                  {currentSemester.result.rank ? `Rank #${currentSemester.result.rank}` : "Archived"}
                </div>
              </div>
            )}

            <div className="border border-[var(--btn-primary-bg)] bg-[var(--btn-primary-bg)] text-[var(--btn-primary-ink)] px-5 py-3 text-center">
              <div className="text-[10px] uppercase tracking-wider font-semibold opacity-80">
                Yearly GPA
              </div>
              <div className="font-mono tabular-nums text-2xl font-bold mt-0.5">
                {fmt(yearlyGpa)}
                <span className="text-xs font-normal opacity-80">/20</span>
              </div>
              <div className="text-[10px] opacity-80">
                {yearlyPassed ? "Passing" : "Needs Support"}
              </div>
            </div>
          </div>
        </section>

        {/* Actions */}
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => navigate(`/chatai?student=${student.massarCode}`)}
            className="inline-flex items-center gap-1.5 border border-[var(--btn-primary-bg)] bg-[var(--btn-primary-bg)] px-4 py-2 text-xs font-semibold text-[var(--btn-primary-ink)] hover:bg-[var(--btn-primary-hover)] transition-colors"
          >
            <Sparkles className="h-4 w-4" strokeWidth={1.7} />
            Draft AI Remark for {student.name}
          </button>
        </div>

        {/* Per-Semester Breakdowns */}
        <div className="space-y-4">
          {semesters.map((semPerf) => {
            const res = semPerf.result;
            return (
              <section
                key={semPerf.semesterId}
                className="border border-border-strong bg-surface p-5 space-y-4"
              >
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-hairline pb-3">
                  <div>
                    <h3 className="font-headline text-base font-bold text-ink">
                      Semester {semPerf.semesterNumber}
                      <span className="ml-2 font-mono text-xs font-normal text-muted">
                        Weight: {Number(semPerf.semesterWeight ?? 0).toFixed(0)}%
                      </span>
                    </h3>
                    <p className="text-xs text-muted font-mono">
                      Class Avg: {fmt(semPerf.classAverage)}/20
                      {res?.rank ? ` • Rank #${res.rank}` : ""}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="inline-flex items-center gap-1.5 border border-hairline bg-rail px-3 py-1.5 font-mono text-xs font-semibold text-ink">
                      <Award className="h-3.5 w-3.5 text-ink" strokeWidth={1.7} />
                      Exams: {fmt(res?.examsAggregate)} • IA: {fmt(res?.integratedActivitiesTotal)}
                    </span>
                    <span
                      className={`border px-3 py-1.5 font-mono tabular-nums text-sm font-bold ${
                        res?.passed
                          ? "border-[var(--btn-primary-bg)] bg-[var(--btn-primary-bg)] text-[var(--btn-primary-ink)]"
                          : "border-border-strong bg-surface text-ink"
                      }`}
                    >
                      {fmt(res?.gpa)} / 20
                    </span>
                  </div>
                </div>

                {/* Exams Grid */}
                {res?.examBreakdowns?.length > 0 && (
                  <div className="space-y-2">
                    <h4 className="text-[11px] font-semibold uppercase tracking-wider text-muted">
                      Exams Breakdown
                    </h4>
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2.5">
                      {res.examBreakdowns.map((ex) => (
                        <div
                          key={ex.examId}
                          className="border border-hairline bg-rail p-3 flex items-center justify-between"
                        >
                          <div>
                            <div className="text-xs font-bold text-ink">
                              {ex.title}
                            </div>
                            <div className="font-mono text-[10px] text-muted">
                              Weight: {ex.weight}%
                            </div>
                          </div>
                          <div className="font-mono tabular-nums text-base font-bold text-ink">
                            {fmt(ex.examTotal)}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Activities Grid */}
                {res?.activityBreakdowns?.length > 0 && (
                  <div className="space-y-2">
                    <h4 className="text-[11px] font-semibold uppercase tracking-wider text-muted">
                      Integrated Activities Breakdown
                    </h4>
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-2.5">
                      {res.activityBreakdowns.map((act) => (
                        <div
                          key={act.activityId}
                          className="border border-hairline bg-rail p-3 space-y-1"
                        >
                          <div className="flex items-center justify-between">
                            <span className="text-xs font-bold text-ink">
                              {act.name}
                            </span>
                            <span className="text-[10px] font-mono font-bold text-ink">
                              {act.inverseScoring ? "−" : "+"}
                            </span>
                          </div>
                          <div className="font-mono tabular-nums text-sm font-bold text-ink">
                            {fmt(act.normalizedScore)}/{Number(act.maxScore).toFixed(0)}
                          </div>
                          <div className="font-mono text-[10px] text-muted">
                            Raw: {act.hasScore ? fmt(act.rawScore) : "—"} • W: {act.weight}%
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </section>
            );
          })}
        </div>
      </div>
    </div>
  );
}
