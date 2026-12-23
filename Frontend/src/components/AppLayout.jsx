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
  Users,
} from "lucide-react";
import { useAuth } from "../context/AuthContext";

const DEFAULT_CLASSES = [
  { id: "2BAC PC1", semester: "Semester 1", shortSem: "S1", count: 32 },
  { id: "1BAC SE2", semester: "Semester 1", shortSem: "S1", count: 29 },
  { id: "TC S1", semester: "Semester 1", shortSem: "S1", count: 35 },
];

const ROUTE_TITLES = {
  "/dashboard": "Class Dashboard",
  "/gradebook": "Interactive Gradebook",
  "/import-export": "Massar Excel Import & Export",
  "/import": "Massar Excel Import & Export",
  "/ai": "AI Assistant",
};

const NAV_ITEMS = [
  { to: "/dashboard", label: "Dashboard", Icon: LayoutDashboard },
  { to: "/gradebook", label: "Gradebook", Icon: Table2 },
  { to: "/import-export", label: "Import / Export", Icon: ArrowLeftRight },
];

export default function AppLayout({
  children,
  title,
  headerActions: propActions,
}) {
  const { user, logout } = useAuth() || {};
  const location = useLocation();
  const navigate = useNavigate();

  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [selectedClass, setSelectedClass] = useState(DEFAULT_CLASSES[0].id);
  const [classMenuOpen, setClassMenuOpen] = useState(false);
  const [slotActions, setSlotActions] = useState(null);

  const activeClassObj =
    DEFAULT_CLASSES.find((c) => c.id === selectedClass) || DEFAULT_CLASSES[0];
  const pageTitle =
    title || ROUTE_TITLES[location.pathname] || "Teacher Workspace";

  useEffect(() => {
    setSidebarOpen(false);
    setClassMenuOpen(false);
    setSlotActions(null);
  }, [location.pathname]);

  const handleLogout = async () => {
    if (typeof logout === "function") {
      await logout();
    }
    navigate("/login", { replace: true });
  };

  const teacherName = user?.full_name || user?.name || "Prof. Nadia Hmichi";
  const teacherInitials = teacherName
    .replace(/^Prof\.\s*/i, "")
    .split(" ")
    .map((p) => p[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  return (
    <div className="min-h-screen bg-light-background text-light-on-surface antialiased font-body">
      {/* Mobile Sidebar Backdrop */}
      {sidebarOpen && (
        <div
          onClick={() => setSidebarOpen(false)}
          className="fixed inset-0 z-40 bg-dark-surface-container-lowest/60 backdrop-blur-sm lg:hidden"
          aria-hidden="true"
        />
      )}

      <div className="min-h-screen grid grid-cols-1 lg:grid-cols-[260px_1fr]">
        {/* FIXED / PINNED DARK SIDEBAR */}
        <aside
          aria-label="Workspace Navigation"
          className={`fixed inset-y-0 left-0 z-50 w-64 h-screen lg:w-auto lg:sticky lg:top-0 lg:z-auto transition-transform duration-surface-enter ease-surface-enter bg-dark-surface-container-lowest text-dark-on-surface border-r border-dark-outline-variant flex flex-col justify-between overflow-hidden ${
            sidebarOpen ? "translate-x-0" : "-translate-x-full lg:translate-x-0"
          }`}
        >
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-geometric-grid pointer-events-none"
          />
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-emerald-ambient pointer-events-none"
          />

          <div className="relative z-10 flex-1 overflow-y-auto flex flex-col gap-gutter-lg p-gutter-lg">
            {/* Brand Header */}
            <div className="flex items-start justify-between gap-gutter-sm">
              <Link to="/" className="flex flex-col gap-gutter-xs">
                <div className="flex items-center gap-gutter-sm">
                  <div className="w-9 h-9 rounded-xl bg-light-primary text-light-on-primary flex items-center justify-center shrink-0">
                    <GraduationCap className="w-5 h-5" aria-hidden="true" />
                  </div>
                  <span className="font-headline text-title-lg font-bold text-dark-on-surface tracking-tight">
                    MassarAI
                  </span>
                </div>
                <span className="self-start px-2.5 py-0.5 rounded-full bg-dark-secondary-container border border-dark-outline-variant text-dark-on-secondary-container font-label text-label-sm">
                  Teacher Workspace
                </span>
              </Link>

              <button
                type="button"
                onClick={() => setSidebarOpen(false)}
                aria-label="Close navigation"
                className="lg:hidden p-1.5 rounded-xl text-dark-on-surface-variant hover:text-dark-on-surface hover:bg-dark-surface-container"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Primary Navigation */}
            <nav
              aria-label="Workspace sections"
              className="flex flex-col gap-gutter-xs pt-gutter-sm"
            >
              {NAV_ITEMS.map(({ to, label, Icon }) => (
                <NavLink
                  key={to}
                  to={to}
                  className={({ isActive }) =>
                    `flex items-center gap-gutter-md px-gutter-md py-2.5 rounded-2xl font-label text-label-lg transition-colors duration-state-change ${
                      isActive
                        ? "bg-dark-secondary-container text-dark-primary border border-dark-primary/30"
                        : "text-dark-on-surface-variant hover:text-dark-on-surface hover:bg-dark-surface-container"
                    }`
                  }
                >
                  <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>{label}</span>
                </NavLink>
              ))}

              <Link
                to="/ai"
                className="flex items-center gap-gutter-md px-gutter-md py-2.5 rounded-2xl text-dark-on-surface-variant hover:text-dark-on-surface hover:bg-dark-surface-container font-label text-label-lg transition-colors duration-state-change"
              >
                <Sparkles
                  className="w-4 h-4 text-dark-primary shrink-0"
                  aria-hidden="true"
                />
                <span>AI Assistant</span>
              </Link>
              <Link
                to="/student-management"
                className="flex items-center gap-gutter-md px-gutter-md py-2.5 rounded-2xl text-dark-on-surface-variant hover:text-dark-on-surface hover:bg-dark-surface-container font-label text-label-lg transition-colors duration-state-change"
              >
                <Users className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>Student Management</span>
              </Link>
            </nav>
          </div>

          {/* Bottom Teacher Profile (always pinned at bottom of viewport) */}
          <footer className="relative z-10 shrink-0 p-gutter-lg border-t border-dark-outline-variant flex items-center justify-between gap-gutter-sm">
            <div className="flex items-center gap-gutter-sm min-w-0">
              <div className="w-9 h-9 rounded-full bg-dark-secondary-container border border-dark-outline-variant text-dark-primary flex items-center justify-center font-label text-label-md shrink-0">
                {teacherInitials}
              </div>
              <div className="flex flex-col min-w-0">
                <span className="font-label text-label-lg text-dark-on-surface truncate">
                  {teacherName}
                </span>
                <span className="font-label text-label-sm text-dark-on-surface-variant truncate">
                  Physics &amp; Chemistry · Lycée Ibn Sina
                </span>
              </div>
            </div>

            <button
              type="button"
              onClick={handleLogout}
              aria-label="Log out"
              title="Log out"
              className="p-2 rounded-xl text-dark-on-surface-variant hover:text-dark-on-surface hover:bg-dark-surface-container transition-colors duration-state-change shrink-0"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </footer>
        </aside>

        {/* MAIN CONTENT SHELL */}
        <div className="flex flex-col min-w-0">
          {/* SHARED STICKY TOP HEADER */}
          <header className="sticky top-0 z-30 bg-light-surface border-b border-light-outline-variant px-page-margin sm:px-gutter-xl min-h-16 py-gutter-sm flex flex-col sm:flex-row sm:items-center sm:justify-between gap-gutter-sm">
            <div className="flex items-center gap-gutter-md">
              <button
                type="button"
                onClick={() => setSidebarOpen(true)}
                aria-label="Open navigation"
                className="lg:hidden p-2 rounded-2xl border border-light-outline-variant text-light-on-surface hover:bg-light-surface-container-low shrink-0"
              >
                <Menu className="w-5 h-5" />
              </button>
              <div className="flex flex-col">
                <span className="font-label text-label-sm text-light-on-surface-variant">
                  Workspace / {selectedClass}
                </span>
                <h1 className="font-headline text-title-lg font-bold text-light-on-surface">
                  {pageTitle}
                </h1>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-gutter-sm">
              {/* Shared Class & Semester Switcher */}
              <div className="relative">
                <button
                  type="button"
                  onClick={() => setClassMenuOpen((v) => !v)}
                  className="inline-flex items-center gap-gutter-xs px-gutter-md py-2 rounded-full bg-light-surface-container-low border border-light-outline-variant text-light-on-surface font-label text-label-md hover:bg-light-surface-container transition-colors duration-state-change"
                >
                  <span>
                    {activeClassObj.id} · {activeClassObj.semester}
                  </span>
                  <ChevronDown className="w-4 h-4 text-light-on-surface-variant" />
                </button>

                {classMenuOpen && (
                  <div className="absolute right-0 mt-2 w-56 rounded-2xl bg-light-surface border border-light-outline-variant shadow-lg p-1.5 z-40">
                    {DEFAULT_CLASSES.map((cls) => (
                      <button
                        key={cls.id}
                        type="button"
                        onClick={() => {
                          setSelectedClass(cls.id);
                          setClassMenuOpen(false);
                        }}
                        className={`w-full flex items-center justify-between px-3 py-2 rounded-xl text-left font-label text-label-md transition-colors ${
                          cls.id === selectedClass
                            ? "bg-light-secondary-container text-light-on-secondary-container"
                            : "text-light-on-surface hover:bg-light-surface-container-low"
                        }`}
                      >
                        <span>
                          {cls.id} · {cls.shortSem}
                        </span>
                        <span className="font-mono text-mono-sm tabular-nums opacity-80">
                          {cls.count}
                        </span>
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {propActions || slotActions}
            </div>
          </header>

          {/* ACTIVE PAGE CONTENT */}
          <main className="flex-1 p-page-margin sm:p-gutter-xl flex flex-col gap-gutter-lg max-w-7xl w-full mx-auto">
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
    </div>
  );
}
