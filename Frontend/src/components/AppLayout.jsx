import { useState, useEffect } from "react";
import {
  Link,
  NavLink,
  Outlet,
  useLocation,
  useNavigate,
} from "react-router-dom";
import {
  GraduationCap,
  LayoutDashboard,
  Table2,
  ArrowLeftRight,
  Sparkles,
  LogOut,
  Menu,
  X,
  ChevronDown,
  ChevronRight,
} from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { useClassData } from "../context/ClassDataContext";

const ROUTE_TITLES = {
  "/dashboard": "Class Dashboard",
  "/gradebook": "Interactive Gradebook",
  "/import-export": "Massar Excel Import & Export",
  "/import": "Massar Excel Import & Export",
  "/chatai": "AI Pedagogical Assistant",
  "/profile": "Teacher Profile & Settings",
};

const NAV_ITEMS = [
  { to: "/dashboard", label: "Dashboard", Icon: LayoutDashboard },
  { to: "/gradebook", label: "Gradebook", Icon: Table2 },
  { to: "/import-export", label: "Import / Export", Icon: ArrowLeftRight },
  { to: "/chatai", label: "AI Chat", Icon: Sparkles },
];

export default function AppLayout({
  children,
  title,
  headerActions: propActions,
}) {
  const { user, logout } = useAuth() || {};
  const { classList } = useClassData();
  const location = useLocation();
  const navigate = useNavigate();

  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [selectedClass, setSelectedClass] = useState(
    () => classList[0]?.id || "2BAC PC1",
  );
  const [classMenuOpen, setClassMenuOpen] = useState(false);
  const [slotActions, setSlotActions] = useState(null);

  const activeClassObj = classList.find((c) => c.id === selectedClass) ||
    classList[0] || { id: "2BAC PC1", shortSem: "S1", count: 0 };

  const pageTitle = title || ROUTE_TITLES[location.pathname] || "MassarAI";
  const resolvedActions = propActions ?? slotActions;

  const teacherName = user?.name || user?.fullName || "Prof. Nadia Hmichi";
  const teacherEmail = user?.email || "hmichi@school.ma";
  const initials =
    teacherName
      .replace(/^Prof\.?\s*/i, "")
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((p) => p[0])
      .join("")
      .toUpperCase() || "NH";

  useEffect(() => {
    setSidebarOpen(false);
    setClassMenuOpen(false);
  }, [location.pathname]);

  const handleLogout = () => {
    logout?.();
    navigate("/login", { replace: true });
  };

  const isProfileActive = location.pathname === "/profile";

  return (
    <div className="min-h-screen flex bg-light-background text-light-on-surface font-body">
      {/* Mobile Sidebar Backdrop */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/50 backdrop-blur-xs lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Viewport-Pinned Dark Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-50 w-64 shrink-0 flex flex-col bg-dark-surface-container-lowest text-dark-on-surface border-r border-dark-outline-variant/60 transition-transform duration-200 lg:sticky lg:top-0 lg:h-screen lg:translate-x-0 ${
          sidebarOpen ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        {/* Brand Header */}
        <div className="shrink-0 h-16 px-5 flex items-center justify-between border-b border-dark-outline-variant/50">
          <Link to="/dashboard" className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-2xl bg-dark-primary-container text-light-on-primary-container shadow-sm">
              <GraduationCap className="h-5 w-5" />
            </span>
            <div>
              <div className="font-headline text-base font-bold leading-none tracking-tight text-dark-on-surface">
                Massar<span className="text-dark-primary">AI</span>
              </div>
              <div className="text-[10px] font-mono text-dark-on-surface-variant mt-0.5">
                Teacher Workspace
              </div>
            </div>
          </Link>

          <button
            type="button"
            onClick={() => setSidebarOpen(false)}
            className="lg:hidden rounded-xl p-1.5 text-dark-on-surface-variant hover:bg-dark-surface-container hover:text-dark-on-surface"
            aria-label="Close navigation menu"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Scrollable Navigation Links */}
        <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1.5">
          <div className="px-3 pb-1 text-[10px] font-semibold uppercase tracking-wider text-dark-on-surface-variant/80">
            Workspace
          </div>

          {NAV_ITEMS.map(({ to, label, Icon }) => (
            <NavLink
              key={to}
              to={to}
              className={({ isActive }) =>
                `flex items-center gap-3 rounded-2xl px-3.5 py-2.5 text-sm font-medium transition-all ${
                  isActive
                    ? "bg-dark-secondary-container text-dark-primary font-semibold shadow-xs"
                    : "text-dark-on-surface-variant hover:bg-dark-surface-container hover:text-dark-on-surface"
                }`
              }
            >
              <Icon className="h-4 w-4 shrink-0" />
              <span>{label}</span>
            </NavLink>
          ))}
        </nav>

        {/* Pinned Bottom Teacher Profile Card */}
        <div className="shrink-0 border-t border-dark-outline-variant/50 p-3 space-y-2">
          <Link
            to="/profile"
            className={`group flex items-center gap-3 rounded-2xl p-2.5 transition-all ${
              isProfileActive
                ? "bg-dark-secondary-container ring-1 ring-dark-primary/40"
                : "bg-dark-surface-container-low hover:bg-dark-surface-container"
            }`}
          >
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-dark-primary-container text-xs font-headline font-bold text-light-on-primary-container">
              {initials}
            </div>
            <div className="min-w-0 flex-1">
              <p className="truncate text-xs font-semibold text-dark-on-surface">
                {teacherName}
              </p>
              <p className="truncate text-[11px] text-dark-on-surface-variant">
                {teacherEmail}
              </p>
            </div>
            <ChevronRight
              className={`h-4 w-4 shrink-0 transition-transform ${
                isProfileActive
                  ? "text-dark-primary"
                  : "text-dark-on-surface-variant group-hover:translate-x-0.5 group-hover:text-dark-on-surface"
              }`}
            />
          </Link>

          <button
            type="button"
            onClick={handleLogout}
            className="w-full flex items-center justify-center gap-2 rounded-2xl border border-dark-outline-variant/70 px-3 py-2 text-xs font-semibold text-dark-on-surface-variant hover:border-dark-tertiary/60 hover:text-dark-tertiary hover:bg-dark-surface-container transition-colors"
          >
            <LogOut className="h-3.5 w-3.5" />
            Sign Out
          </button>
        </div>
      </aside>

      {/* Main Column */}
      <div className="flex flex-1 flex-col min-w-0">
        {/* Sticky Light Top Bar */}
        <header className="sticky top-0 z-30 h-16 shrink-0 border-b border-light-outline-variant/70 bg-light-surface/95 backdrop-blur px-4 sm:px-6 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="lg:hidden rounded-2xl border border-light-outline-variant p-2 text-light-on-surface-variant hover:text-light-on-surface"
              aria-label="Open navigation menu"
            >
              <Menu className="h-5 w-5" />
            </button>

            <h1 className="truncate font-headline text-base sm:text-lg font-bold text-light-on-surface">
              {pageTitle}
            </h1>

            {/* Live Class Switcher */}
            <div className="relative hidden md:block">
              <button
                type="button"
                onClick={() => setClassMenuOpen((v) => !v)}
                className="inline-flex items-center gap-2 rounded-2xl border border-light-outline-variant bg-light-surface-container-low px-3 py-1.5 text-xs font-semibold text-light-on-surface hover:border-light-primary/60 transition-colors"
              >
                <span className="h-2 w-2 rounded-full bg-light-primary" />
                <span className="font-mono">{activeClassObj.id}</span>
                <span className="text-light-on-surface-variant font-normal">
                  ({activeClassObj.shortSem})
                </span>
                <ChevronDown className="h-3.5 w-3.5 text-light-on-surface-variant" />
              </button>

              {classMenuOpen && (
                <>
                  <div
                    className="fixed inset-0 z-10"
                    onClick={() => setClassMenuOpen(false)}
                  />
                  <div className="absolute left-0 mt-2 z-20 w-56 rounded-2xl border border-light-outline-variant bg-light-surface p-1.5 shadow-lg">
                    {classList.map((cls) => (
                      <button
                        key={cls.id}
                        type="button"
                        onClick={() => {
                          setSelectedClass(cls.id);
                          setClassMenuOpen(false);
                        }}
                        className={`w-full flex items-center justify-between rounded-xl px-3 py-2 text-xs transition-colors ${
                          cls.id === selectedClass
                            ? "bg-light-secondary-container text-light-on-secondary-container font-semibold"
                            : "text-light-on-surface hover:bg-light-surface-container-low"
                        }`}
                      >
                        <span className="font-mono">{cls.id}</span>
                        <span className="font-mono tabular-nums text-[11px] opacity-75">
                          {cls.count} students
                        </span>
                      </button>
                    ))}
                  </div>
                </>
              )}
            </div>
          </div>

          {/* Per-Page Header Action Slot */}
          <div className="flex items-center gap-2 shrink-0">
            {resolvedActions}
          </div>
        </header>

        {/* Active Page Content */}
        <main className="flex-1 min-w-0">
          {children || (
            <Outlet
              context={{
                selectedClass,
                setSelectedClass,
                setHeaderActions: setSlotActions,
              }}
            />
          )}
        </main>
      </div>
    </div>
  );
}
