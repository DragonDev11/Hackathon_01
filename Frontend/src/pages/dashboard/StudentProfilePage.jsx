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

  const { selectedSemesterId, archiveStudent } = useClassData();

  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [toggling, setToggling] = useState(false);

  const loadProfile = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await api.getStudentProfile(id, selectedSemesterId || undefined);
      setProfile(data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [id, selectedSemesterId]);

  useEffect(() => {
    loadProfile();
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
          className="hidden sm:inline-flex items-center gap-1.5 rounded-2xl border border-light-outline-variant bg-light-surface px-3.5 py-2 text-xs font-semibold text-light-on-surface"
        >
          <Table2 className="h-4 w-4 text-light-primary" />
          Gradebook
        </Link>
        {profile?.student && (
          <button
            type="button"
            disabled={toggling}
            onClick={handleToggleArchive}
            className="inline-flex items-center gap-1.5 rounded-2xl border border-light-outline-variant bg-light-surface px-3.5 py-2 text-xs font-semibold text-light-on-surface hover:bg-light-surface-container-low disabled:opacity-50"
          >
            {profile.student.archived ? (
              <>
                <ArchiveRestore className="h-4 w-4 text-light-primary" />
                Restore
              </>
            ) : (
              <>
                <Archive className="h-4 w-4 text-muted" />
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
      <div className="min-h-[calc(100vh-4rem)] flex items-center justify-center bg-light-background text-sm text-light-on-surface-variant gap-2">
        <Loader2 className="h-4 w-4 animate-spin text-light-primary" />
        Loading student profile...
      </div>
    );
  }

  if (error || !profile?.student) {
    return (
      <div className="min-h-[calc(100vh-4rem)] bg-light-background px-4 sm:px-6 lg:px-8 py-12">
        <div className="mx-auto max-w-lg rounded-2xl border border-light-error/30 bg-light-error-container p-6 text-center space-y-3">
          <AlertTriangle className="h-6 w-6 text-light-error mx-auto" />
          <p className="text-xs font-semibold text-light-on-error-container">
            {error || "Student not found."}
          </p>
          <button
            type="button"
            onClick={() => navigate(-1)}
            className="rounded-xl bg-light-surface px-4 py-2 text-xs font-semibold text-light-on-surface"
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
    <div className="min-h-[calc(100vh-4rem)] bg-light-background px-4 sm:px-6 lg:px-8 py-6">
      <div className="mx-auto max-w-5xl space-y-6">
        <Link
          to="/dashboard"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-light-on-surface-variant hover:text-light-primary"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to Dashboard
        </Link>

        {/* Student Hero Card */}
        <section className="rounded-2xl bg-dark-surface-container-lowest border border-dark-outline-variant/60 p-6 text-dark-on-surface flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="flex items-center gap-4">
            <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl bg-dark-primary-container text-light-on-primary-container font-headline text-xl font-bold">
              {initials}
            </div>
            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="font-headline text-xl font-bold">{fullName}</h2>
                <span className="rounded-xl bg-dark-secondary-container px-2.5 py-0.5 font-mono text-[11px] font-semibold text-dark-primary">
                  {student.massarCode}
                </span>
                {student.archived && (
                  <span className="border border-border-strong bg-surface px-2.5 py-0.5 text-[11px] font-semibold text-ink">
                    Archived (excluded from rankings)
                  </span>
                )}
              </div>
              <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-dark-on-surface-variant">
                <span className="inline-flex items-center gap-1">
                  <User className="h-3.5 w-3.5" />
                  {student.className} • {student.gender || "—"}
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
              <div className="rounded-2xl bg-dark-surface-container-low px-4 py-3 text-center">
                <div className="text-[10px] uppercase tracking-wider text-dark-on-surface-variant">
                  S{currentSemester.semesterNumber} GPA
                </div>
                <div className="font-mono tabular-nums text-xl font-bold text-dark-on-surface mt-0.5">
                  {fmt(currentSemester.result.gpa)}
                </div>
                <div className="text-[10px] font-mono text-dark-on-surface-variant">
                  {currentSemester.result.rank ? `Rank #${currentSemester.result.rank}` : "Archived"}
                </div>
              </div>
            )}

            <div className="rounded-2xl bg-dark-secondary-container border border-dark-primary/30 px-5 py-3 text-center">
              <div className="text-[10px] uppercase tracking-wider text-dark-primary font-semibold">
                Yearly GPA
              </div>
              <div className="font-mono tabular-nums text-2xl font-bold text-dark-primary mt-0.5">
                {fmt(yearlyGpa)}
                <span className="text-xs font-normal opacity-80">/20</span>
              </div>
              <div className="text-[10px] text-dark-on-secondary-container">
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
            className="inline-flex items-center gap-1.5 rounded-2xl bg-light-primary px-4 py-2 text-xs font-semibold text-light-on-primary shadow-sm"
          >
            <Sparkles className="h-4 w-4" />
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
                className="rounded-2xl border border-light-outline-variant/80 bg-light-surface p-5 space-y-4 shadow-xs"
              >
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-light-outline-variant/60 pb-3">
                  <div>
                    <h3 className="font-headline text-base font-bold text-light-on-surface">
                      Semester {semPerf.semesterNumber}
                      <span className="ml-2 font-mono text-xs font-normal text-light-on-surface-variant">
                        Weight: {Number(semPerf.semesterWeight ?? 0).toFixed(0)}%
                      </span>
                    </h3>
                    <p className="text-xs text-light-on-surface-variant font-mono">
                      Class Avg: {fmt(semPerf.classAverage)}/20
                      {res?.rank ? ` • Rank #${res.rank}` : ""}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="inline-flex items-center gap-1.5 rounded-xl bg-light-surface-container-low px-3 py-1.5 font-mono text-xs font-semibold text-light-on-surface">
                      <Award className="h-3.5 w-3.5 text-light-primary" />
                      Exams: {fmt(res?.examsAggregate)} • IA: {fmt(res?.integratedActivitiesTotal)}
                    </span>
                    <span
                      className={`rounded-xl px-3 py-1.5 font-mono tabular-nums text-sm font-bold ${
                        res?.passed
                          ? "bg-light-secondary-container text-light-on-secondary-container"
                          : "bg-light-error-container text-light-on-error-container"
                      }`}
                    >
                      {fmt(res?.gpa)} / 20
                    </span>
                  </div>
                </div>

                {/* Exams Grid */}
                {res?.examBreakdowns?.length > 0 && (
                  <div className="space-y-2">
                    <h4 className="text-[11px] font-semibold uppercase tracking-wider text-light-on-surface-variant">
                      Exams Breakdown
                    </h4>
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2.5">
                      {res.examBreakdowns.map((ex) => (
                        <div
                          key={ex.examId}
                          className="rounded-xl border border-light-outline-variant/70 bg-light-surface-container-low p-3 flex items-center justify-between"
                        >
                          <div>
                            <div className="text-xs font-bold text-light-on-surface">
                              {ex.title}
                            </div>
                            <div className="font-mono text-[10px] text-light-on-surface-variant">
                              Weight: {ex.weight}%
                            </div>
                          </div>
                          <div className="font-mono tabular-nums text-base font-bold text-light-primary">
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
                    <h4 className="text-[11px] font-semibold uppercase tracking-wider text-light-on-surface-variant">
                      Integrated Activities Breakdown
                    </h4>
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-2.5">
                      {res.activityBreakdowns.map((act) => (
                        <div
                          key={act.activityId}
                          className="rounded-xl border border-light-outline-variant/70 bg-light-surface-container-low p-3 space-y-1"
                        >
                          <div className="flex items-center justify-between">
                            <span className="text-xs font-bold text-light-on-surface">
                              {act.name}
                            </span>
                            <span
                              className={`text-[10px] font-mono font-bold ${
                                act.inverseScoring ? "text-muted" : "text-accent"
                              }`}
                            >
                              {act.inverseScoring ? "−" : "+"}
                            </span>
                          </div>
                          <div className="font-mono tabular-nums text-sm font-bold text-light-on-surface">
                            {fmt(act.normalizedScore)}/{Number(act.maxScore).toFixed(0)}
                          </div>
                          <div className="font-mono text-[10px] text-light-on-surface-variant">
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
