import { useState, useEffect } from "react";
import {
  Link,
  NavLink,
  Outlet,
  useLocation,
  useNavigate,
} from "react-router-dom";
import {
  LayoutGrid,
  Table2,
  Settings,
  ArrowUpDown,
  MessageSquare,
  LogOut,
  Menu,
  X,
  ChevronDown,
  Sun,
  Moon,
  SlidersHorizontal,
} from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { useClassData } from "../context/ClassDataContext";
import { useTheme } from "../context/ThemeContext";

const ROUTE_TITLES = {
  "/dashboard": "Class Dashboard",
  "/gradebook": "Interactive Gradebook",
  "/semesters": "Semesters Settings",
  "/import-export": "Import / Export",
  "/import": "Import / Export",
  "/chatai": "AI Pedagogical Assistant",
  "/profile": "Teacher Profile & Settings",
};

const NAV_ITEMS = [
  { to: "/dashboard", label: "Dashboard", Icon: LayoutGrid },
  { to: "/gradebook", label: "Gradebook", Icon: Table2 },
  { to: "/semesters", label: "Semesters Settings", Icon: Settings },
  { to: "/import-export", label: "Import / Export", Icon: ArrowUpDown },
  { to: "/chatai", label: "AI Chat", Icon: MessageSquare },
];

function NoqtaEmblem() {
  return (
    <svg
      width="32"
      height="32"
      viewBox="0 0 32 32"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className="shrink-0"
      aria-hidden="true"
    >
      <rect x="4" y="4" width="24" height="24" stroke="currentColor" strokeWidth="1.25" />
      <line x1="4" y1="4" x2="28" y2="28" stroke="currentColor" strokeWidth="1" />
      <line x1="28" y1="4" x2="4" y2="28" stroke="currentColor" strokeWidth="1" />
      <rect x="10" y="10" width="12" height="12" fill="var(--bg-rail)" stroke="currentColor" strokeWidth="1.25" />
      <rect x="14" y="14" width="4" height="4" fill="currentColor" />
    </svg>
  );
}

export default function AppLayout({
  children,
  title,
  headerActions: propActions,
}) {
  const { user, logout } = useAuth() || {};
  const {
    years,
    selectedYearId,
    setSelectedYearId,
    selectedYear,
    classList,
    selectedClassId,
    setSelectedClassId,
    selectedClass,
    semesters,
    selectedSemesterId,
    setSelectedSemesterId,
    selectedSemester,
  } = useClassData();
  const { isDark, toggleTheme } = useTheme();

  const location = useLocation();
  const navigate = useNavigate();

  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [yearMenuOpen, setYearMenuOpen] = useState(false);
  const [classMenuOpen, setClassMenuOpen] = useState(false);
  const [semMenuOpen, setSemMenuOpen] = useState(false);
  const [slotActions, setSlotActions] = useState(null);

  const pageTitle =
    title ||
    (location.pathname.startsWith("/students/")
      ? "Student Profile"
      : ROUTE_TITLES[location.pathname]) ||
    "Noqta";
  const resolvedActions = propActions ?? slotActions;

  const teacherName = user?.fullName || user?.name || user?.username || "Teacher";
  const teacherSubtitle = user?.subjectName || user?.username || "Educator";
  const initials =
    teacherName
      .replace(/^Prof\.?\s*/i, "")
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((p) => p[0])
      .join("")
      .toUpperCase() || "TR";

  useEffect(() => {
    setSidebarOpen(false);
    setYearMenuOpen(false);
    setClassMenuOpen(false);
    setSemMenuOpen(false);
  }, [location.pathname]);

  const handleLogout = () => {
    logout?.();
    navigate("/login", { replace: true });
  };

  const isProfileActive = location.pathname === "/profile";

  return (
    <div className="min-h-screen flex bg-canvas text-ink font-body">
      {/* Mobile Sidebar Backdrop (flat opaque overlay, no blur) */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/45 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Fixed Sharp Left Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-50 w-[228px] shrink-0 flex flex-col bg-rail text-ink border-r border-border-strong transition-transform duration-150 lg:sticky lg:top-0 lg:h-screen lg:translate-x-0 ${
          sidebarOpen ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        {/* Brand Header */}
        <div className="shrink-0 h-[84px] px-4 flex items-center justify-between border-b border-hairline">
          <Link to="/dashboard" className="flex items-center gap-2.5 min-w-0">
            <NoqtaEmblem />
            <div className="min-w-0">
              <div className="font-headline text-[19px] font-bold leading-none tracking-tight text-ink">
                Noqta
              </div>
              <div className="text-[9.5px] font-mono uppercase tracking-[0.06em] text-muted mt-1 truncate">
                {selectedYear
                  ? `${selectedYear.startYear}/${selectedYear.endYear} ACADEMIC YEAR`
                  : "ACADEMIC WORKSPACE"}
              </div>
            </div>
          </Link>

          <button
            type="button"
            onClick={() => setSidebarOpen(false)}
            className="lg:hidden border border-hairline p-1 text-muted hover:text-ink hover:border-border-strong"
            aria-label="Close navigation menu"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Navigation Links */}
        <nav className="flex-1 overflow-y-auto py-4">
          <div className="px-4 pb-2 text-[10px] font-semibold uppercase tracking-[0.12em] text-muted">
            Workspace
          </div>

          <div className="flex flex-col">
            {NAV_ITEMS.map(({ to, label, Icon }) => (
              <NavLink
                key={to}
                to={to}
                className={({ isActive }) =>
                  `flex items-center gap-2.5 px-4 py-2.5 text-[13px] transition-colors ${
                    isActive
                      ? "relative z-10 -mr-px bg-surface text-ink font-semibold border-y border-r border-border-strong border-l-[3px] border-l-ink pl-[13px]"
                      : "text-muted hover:text-ink hover:bg-subtle border-y border-transparent border-l-[3px] border-l-transparent pl-[13px]"
                  }`
                }
              >
                <Icon className="h-4 w-4 shrink-0" strokeWidth={1.6} />
                <span className="truncate">{label}</span>
              </NavLink>
            ))}
          </div>
        </nav>

        {/* Pinned Bottom Theme Toggle & Account Box */}
        <div className="shrink-0 p-3 space-y-2 border-t border-hairline">
          <button
            type="button"
            onClick={toggleTheme}
            className="w-full flex items-center justify-between border border-hairline bg-surface px-3 py-1.5 text-[11px] font-mono font-semibold uppercase tracking-wider text-ink hover:border-border-strong transition-colors"
            aria-label={isDark ? "Switch to light mode" : "Switch to dark mode"}
          >
            <span className="inline-flex items-center gap-2">
              {isDark ? (
                <Sun className="h-3.5 w-3.5 text-ink" />
              ) : (
                <Moon className="h-3.5 w-3.5 text-ink" />
              )}
              {isDark ? "Light Mode" : "Dark Mode"}
            </span>
            <span className="text-[10px] text-muted">
              {isDark ? "DARK" : "LIGHT"}
            </span>
          </button>

          <div
            className={`flex items-center justify-between gap-2 border border-border-strong p-2.5 bg-surface ${
              isProfileActive ? "border-l-[3px] border-l-ink pl-[7px]" : ""
            }`}
          >
            <Link to="/profile" className="min-w-0 flex-1 group">
              <div className="flex items-center gap-1.5 text-[12px] font-semibold text-ink truncate group-hover:underline transition-colors">
                <span className="font-mono text-[10px] font-bold px-1 border border-border-strong bg-rail text-ink shrink-0">
                  {initials}
                </span>
                <span className="truncate">{teacherName}</span>
              </div>
              <div className="text-[11px] text-muted truncate mt-0.5">
                {teacherSubtitle}
              </div>
            </Link>

            <button
              type="button"
              onClick={handleLogout}
              className="shrink-0 flex h-8 w-8 items-center justify-center border border-border-strong bg-surface text-ink hover:bg-[var(--btn-primary-bg)] hover:text-[var(--btn-primary-ink)] hover:border-[var(--btn-primary-bg)] transition-colors"
              title="Sign Out"
              aria-label="Sign Out"
            >
              <LogOut className="h-3.5 w-3.5" strokeWidth={1.75} />
            </button>
          </div>
        </div>
      </aside>

      {/* Main Column */}
      <div className="flex flex-1 flex-col min-w-0">
        {/* Crisp Top Header Bar matching image_light.jpg */}
        <header className="sticky top-0 z-30 shrink-0 min-h-[84px] border-b border-border-strong bg-surface px-4 sm:px-7 py-3 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-start gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="lg:hidden mt-0.5 border border-border-strong p-2 text-ink hover:bg-subtle"
              aria-label="Open navigation menu"
            >
              <Menu className="h-4 w-4" />
            </button>

            <div className="min-w-0 space-y-1.5">
              <h1 className="truncate font-headline text-[19px] sm:text-[21px] font-bold leading-tight tracking-tight text-ink">
                {pageTitle}
              </h1>

              {/* School Year, Class & Semester Switchers */}
              <div className="flex flex-wrap items-center gap-2">
                {years.length > 0 && (
                  <div className="relative">
                    <button
                      type="button"
                      onClick={() => {
                        setYearMenuOpen((v) => !v);
                        setClassMenuOpen(false);
                        setSemMenuOpen(false);
                      }}
                      aria-label="Select school year"
                      className="inline-flex items-center gap-2 border border-border-strong bg-surface px-2.5 py-1 text-[12px] font-semibold text-ink hover:bg-subtle transition-colors"
                    >
                      <span className="font-mono tabular-nums">
                        {selectedYear
                          ? `${selectedYear.startYear}/${selectedYear.endYear}`
                          : "Year"}
                      </span>
                      <ChevronDown className="h-3.5 w-3.5 text-muted" />
                    </button>

                    {yearMenuOpen && (
                      <>
                        <div
                          className="fixed inset-0 z-10"
                          onClick={() => setYearMenuOpen(false)}
                        />
                        <div className="absolute left-0 mt-1 z-20 w-44 max-h-72 overflow-y-auto border border-border-strong bg-surface">
                          {years.map((yr) => (
                            <button
                              key={yr.id}
                              type="button"
                              onClick={() => {
                                setSelectedYearId(yr.id);
                                setYearMenuOpen(false);
                              }}
                              className={`w-full flex items-center justify-between px-3 py-2 text-xs border-b border-hairline transition-colors ${
                                yr.id === selectedYearId
                                  ? "bg-[var(--btn-primary-bg)] text-[var(--btn-primary-ink)] font-semibold"
                                  : "text-ink hover:bg-subtle"
                              }`}
                            >
                              <span className="font-mono tabular-nums">
                                {yr.startYear}/{yr.endYear}
                              </span>
                              <span className="font-mono text-[10px] opacity-80">
                                {(yr.semesters || []).length}S
                              </span>
                            </button>
                          ))}
                          <Link
                            to="/semesters"
                            onClick={() => setYearMenuOpen(false)}
                            className="flex items-center gap-1.5 px-3 py-2 text-[11px] font-semibold text-ink hover:bg-subtle"
                          >
                            <SlidersHorizontal className="h-3 w-3" />
                            Manage Years
                          </Link>
                        </div>
                      </>
                    )}
                  </div>
                )}

                {classList.length > 0 ? (
                  <div className="relative">
                    <button
                      type="button"
                      onClick={() => {
                        setClassMenuOpen((v) => !v);
                        setYearMenuOpen(false);
                        setSemMenuOpen(false);
                      }}
                      className="inline-flex items-center gap-2 border border-border-strong bg-surface px-2.5 py-1 text-[12px] font-semibold text-ink hover:bg-subtle transition-colors"
                    >
                      <span className="font-mono">{selectedClass?.name}</span>
                      <span className="font-mono tabular-nums text-muted font-normal">
                        ({selectedClass?.studentCount ?? 0})
                      </span>
                      <ChevronDown className="h-3.5 w-3.5 text-muted" />
                    </button>

                    {classMenuOpen && (
                      <>
                        <div
                          className="fixed inset-0 z-10"
                          onClick={() => setClassMenuOpen(false)}
                        />
                        <div className="absolute left-0 mt-1 z-20 w-56 max-h-72 overflow-y-auto border border-border-strong bg-surface">
                          {classList.map((cls) => (
                            <button
                              key={cls.id}
                              type="button"
                              onClick={() => {
                                setSelectedClassId(cls.id);
                                setClassMenuOpen(false);
                              }}
                              className={`w-full flex items-center justify-between px-3 py-2 text-xs border-b border-hairline last:border-b-0 transition-colors ${
                                cls.id === selectedClassId
                                  ? "bg-[var(--btn-primary-bg)] text-[var(--btn-primary-ink)] font-semibold"
                                  : "text-ink hover:bg-subtle"
                              }`}
                            >
                              <span className="font-mono truncate">{cls.name}</span>
                              <span className="font-mono tabular-nums text-[11px] opacity-80 shrink-0 ml-2">
                                {cls.count}
                              </span>
                            </button>
                          ))}
                        </div>
                      </>
                    )}
                  </div>
                ) : (
                  <Link
                    to="/import-export"
                    className="inline-flex items-center gap-1.5 border border-border-strong bg-surface px-2.5 py-1 text-[11px] font-semibold text-ink hover:bg-subtle"
                  >
                    + Import Classes
                  </Link>
                )}

                {semesters.length > 0 && (
                  <div className="relative">
                    <button
                      type="button"
                      onClick={() => {
                        setSemMenuOpen((v) => !v);
                        setYearMenuOpen(false);
                        setClassMenuOpen(false);
                      }}
                      className="inline-flex items-center gap-1.5 border border-border-strong bg-surface px-2.5 py-1 text-[12px] font-semibold text-ink hover:bg-subtle transition-colors"
                    >
                      <span className="font-mono">
                        S{selectedSemester?.number ?? 1}
                      </span>
                      <span className="font-mono tabular-nums text-muted font-normal">
                        ({Number(selectedSemester?.weight ?? 0).toFixed(0)}%)
                      </span>
                      <ChevronDown className="h-3.5 w-3.5 text-muted" />
                    </button>

                    {semMenuOpen && (
                      <>
                        <div
                          className="fixed inset-0 z-10"
                          onClick={() => setSemMenuOpen(false)}
                        />
                        <div className="absolute left-0 mt-1 z-20 w-52 border border-border-strong bg-surface">
                          {semesters.map((sem) => (
                            <button
                              key={sem.id}
                              type="button"
                              onClick={() => {
                                setSelectedSemesterId(sem.id);
                                setSemMenuOpen(false);
                              }}
                              className={`w-full flex items-center justify-between px-3 py-2 text-xs border-b border-hairline transition-colors ${
                                sem.id === selectedSemesterId
                                  ? "bg-[var(--btn-primary-bg)] text-[var(--btn-primary-ink)] font-semibold"
                                  : "text-ink hover:bg-subtle"
                              }`}
                            >
                              <span>Semester {sem.number}</span>
                              <span className="font-mono tabular-nums text-[11px] opacity-80">
                                {Number(sem.weight ?? 0).toFixed(0)}%
                              </span>
                            </button>
                          ))}
                          <Link
                            to="/semesters"
                            onClick={() => setSemMenuOpen(false)}
                            className="flex items-center gap-1.5 px-3 py-2 text-[11px] font-semibold text-ink hover:bg-subtle"
                          >
                            <SlidersHorizontal className="h-3 w-3" />
                            Configure Semesters
                          </Link>
                        </div>
                      </>
                    )}
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Per-Page Header Action Slot */}
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            {resolvedActions}
          </div>
        </header>

        {/* Active Page Content */}
        <main className="flex-1 min-w-0">
          {children || (
            <Outlet
              context={{
                selectedYearId,
                selectedYear,
                selectedClassId,
                selectedClass,
                selectedSemesterId,
                selectedSemester,
                setHeaderActions: setSlotActions,
              }}
            />
          )}
        </main>
      </div>
    </div>
  );
}
