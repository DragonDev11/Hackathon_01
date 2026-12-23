import { useEffect, useMemo, useState } from "react";
import {
  BrowserRouter,
  Link,
  Navigate,
  Route,
  Routes,
  useLocation,
  useNavigate,
  useParams,
} from "react-router-dom";
import {
  Activity,
  BarChart3,
  BookOpen,
  CalendarDays,
  Check,
  ChevronDown,
  CircleHelp,
  Download,
  FileSpreadsheet,
  GraduationCap,
  LayoutDashboard,
  LogOut,
  Menu,
  Plus,
  Search,
  Settings,
  Sparkles,
  Users,
  X,
  Pencil,
  Archive,
  Trash2,
  ChevronRight,
} from "lucide-react";
import "./style/index.css";
const API = import.meta.env.VITE_API_URL || "http://localhost:8000/api/v1";
async function request(
  path,
  {
    method = "GET",
    body,
    token = localStorage.getItem("sms_token"),
    headers = {},
  } = {},
) {
  const r = await fetch(API + path, {
    method,
    headers: {
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...headers,
    },
    ...(body instanceof FormData
      ? { body }
      : { ...(body ? { body: JSON.stringify(body) } : {}) }),
    ...(!(body instanceof FormData) && body
      ? {
          headers: {
            "Content-Type": "application/json",
            ...(token ? { Authorization: `Bearer ${token}` } : {}),
            ...headers,
          },
        }
      : {}),
  });
  if (!r.ok) {
    let d = {};
    try {
      d = await r.json();
    } catch {
      /* Response body is optional. */
    }
    const detail = d.detail;
    const message =
      typeof detail === "string"
        ? detail
        : detail?.message || `Request failed (${r.status})`;
    throw new Error(message);
  }
  return r.headers.get("content-type")?.includes("spreadsheet")
    ? r.blob()
    : r.json();
}
const nav = [
  ["Overview", [["Dashboard", "/dashboard", LayoutDashboard]]],
  [
    "Academic",
    [
      ["Classes", "/classes", BookOpen],
      ["Students", "/students", Users],
      ["Subjects", "/subjects", GraduationCap],
      ["Assessments", "/assessments", CalendarDays],
      ["Marks entry", "/marks", Pencil],
    ],
  ],
  [
    "Data & insights",
    [
      ["Excel import", "/import", FileSpreadsheet],
      ["Results & export", "/results", Download],
      ["Statistics", "/statistics", BarChart3],
      ["AI assistant", "/assistant", Sparkles],
    ],
  ],
  ["Workspace", [["Settings", "/settings", Settings]]],
];
const titles = {
  "/dashboard": "Dashboard",
  "/classes": "My classes",
  "/students": "Students",
  "/subjects": "Subjects",
  "/assessments": "Assessments",
  "/marks": "Marks entry",
  "/import": "Excel import",
  "/results": "Results & export",
  "/statistics": "Statistics",
  "/assistant": "AI performance assistant",
  "/settings": "Settings",
};
function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/login" element={<Auth />} />
        <Route path="/register" element={<Auth register />} />
        <Route
          path="*"
          element={
            <Guard>
              <Shell />
            </Guard>
          }
        />
      </Routes>
    </BrowserRouter>
  );
}
function Auth({ register = false }) {
  const [name, SN] = useState(""),
    [email, SE] = useState(""),
    [password, SP] = useState(""),
    [error, ER] = useState(""),
    [busy, B] = useState(false);
  const go = useNavigate();
  async function submit(e) {
    e.preventDefault();
    B(true);
    ER("");
    try {
      const d = await request(register ? "/auth/register" : "/auth/login", {
        method: "POST",
        token: null,
        body: register ? { name, email, password } : { email, password },
      });
      localStorage.setItem("sms_token", d.access_token);
      localStorage.setItem("sms_teacher", JSON.stringify(d.teacher));
      go("/dashboard");
    } catch (x) {
      ER(x.message);
    } finally {
      B(false);
    }
  }
  return (
    <main className="auth-page">
      <section className="auth-story">
        <div className="brand">
          <span className="brand-mark">
            <GraduationCap />
          </span>
          Massar<span className="brand-ai">AI</span>
        </div>
        <div className="story-copy">
          <div className="eyebrow">
            <span className="live-dot" /> TEACHER WORKSPACE
          </div>
          <h1>
            More time for
            <br />
            <em>teaching.</em>
          </h1>
          <p>
            One calm workspace for your classes, student records and results.
            Built around the way Moroccan teachers already work.
          </p>
          <div className="story-stats">
            <div>
              <b>01</b>
              <span>Import your class</span>
            </div>
            <div>
              <b>02</b>
              <span>Record assessments</span>
            </div>
            <div>
              <b>03</b>
              <span>Understand progress</span>
            </div>
          </div>
        </div>
        <div className="story-foot">
          PRIVATE BY DESIGN <span>·</span> YOUR LOCAL WORKSPACE
        </div>
        <div className="auth-orb orb-a" />
        <div className="auth-orb orb-b" />
      </section>
      <section className="auth-form-wrap">
        <div className="auth-form">
          <div className="mobile-brand">
            <span className="brand-mark">
              <GraduationCap />
            </span>
            Massar<span className="brand-ai">AI</span>
          </div>
          <div className="eyebrow">
            {register ? "GET STARTED" : "WELCOME BACK"}
          </div>
          <h2>
            {register ? "Set up your workspace" : "Sign in to your workspace"}
          </h2>
          <p className="muted">
            {register
              ? "Your classroom data stays in your local PostgreSQL workspace."
              : "Continue where you left off with your classes."}
          </p>
          <form onSubmit={submit}>
            {register && (
              <label>
                Your name
                <input
                  value={name}
                  onChange={(e) => SN(e.target.value)}
                  required
                  placeholder="e.g. Salma El Amrani"
                />
              </label>
            )}
            <label>
              Email address
              <input
                type="email"
                value={email}
                onChange={(e) => SE(e.target.value)}
                required
                placeholder="teacher@school.ma"
              />
            </label>
            <label>
              Password
              <input
                type="password"
                value={password}
                onChange={(e) => SP(e.target.value)}
                required
                minLength={8}
                placeholder="At least 8 characters"
              />
            </label>
            {register && (
              <small className="hint">
                Use uppercase, lowercase, a number and a special character.
              </small>
            )}
            {error && <div className="error-box">{error}</div>}
            <button className="btn btn-primary btn-wide" disabled={busy}>
              {busy
                ? "Please wait…"
                : register
                  ? "Create workspace"
                  : "Sign in"}
              <ChevronRight size={17} />
            </button>
          </form>
          <div className="auth-switch">
            {register ? "Already have a workspace?" : "New to MassarAI?"}{" "}
            <Link to={register ? "/login" : "/register"}>
              {register ? "Sign in" : "Create an account"}
            </Link>
          </div>
          <div className="auth-note">
            <span>⌂</span> Your data is stored on this installation. No student
            data is sent to external services.
          </div>
        </div>
      </section>
    </main>
  );
}
function Guard({ children }) {
  const [ok, O] = useState(() =>
    localStorage.getItem("sms_token") ? null : false,
  );
  useEffect(() => {
    if (!localStorage.getItem("sms_token")) return;
    request(
      "/auth/me?email=" +
        encodeURIComponent(
          JSON.parse(localStorage.getItem("sms_teacher") || "{}").email || "",
        ),
    )
      .then(() => O(true))
      .catch(() => {
        localStorage.removeItem("sms_token");
        O(false);
      });
  }, []);
  return ok === null ? (
    <div className="loading-screen">
      <span className="spinner" />
      Loading workspace
    </div>
  ) : ok ? (
    children
  ) : (
    <Navigate to="/login" replace />
  );
}
function Shell() {
  const loc = useLocation(),
    go = useNavigate(),
    [menu, M] = useState(false),
    [teacher] = useState(() => {
      try {
        return JSON.parse(localStorage.getItem("sms_teacher"));
      } catch {
        return { name: "Teacher" };
      }
    });
  let title = titles[loc.pathname] || "Class details";
  let active = loc.pathname.split("/")[1];
  function logout() {
    localStorage.removeItem("sms_token");
    localStorage.removeItem("sms_teacher");
    go("/login");
  }
  return (
    <div className="app-layout">
      <aside className={`sidebar ${menu ? "sidebar-open" : ""}`}>
        <div className="sidebar-brand">
          <span className="brand-mark">
            <GraduationCap />
          </span>
          <span>
            Massar<strong>AI</strong>
          </span>
          <button className="close-sidebar" onClick={() => M(false)}>
            <X size={18} />
          </button>
        </div>
        <div className="workspace-pill">
          <span className="workspace-avatar">{(teacher?.name || "T")[0]}</span>
          <span>
            <b>{teacher?.name || "Teacher"}</b>
            <small>Personal workspace</small>
          </span>
          <ChevronDown size={15} />
        </div>
        <nav>
          {nav.map(([group, items]) => (
            <div className="nav-group" key={group}>
              <div className="nav-label">{group}</div>
              {items.map(([label, path, Icon]) => (
                <Link
                  key={path}
                  onClick={() => M(false)}
                  className={`nav-link ${active === path.slice(1) ? "active" : ""}`}
                  to={path}
                >
                  <Icon size={18} />
                  <span>{label}</span>
                  {label === "AI assistant" && (
                    <span className="nav-new">NEW</span>
                  )}
                </Link>
              ))}
            </div>
          ))}
        </nav>
        <div className="sidebar-bottom">
          <div className="offline-card">
            <span className="offline-icon">
              <Activity size={17} />
            </span>
            <div>
              <b>Local workspace</b>
              <small>Core tools work offline</small>
            </div>
            <span className="live-dot" />
          </div>
          <button className="nav-link logout" onClick={logout}>
            <LogOut size={18} /> Sign out
          </button>
          <small className="version">MASSARAI · TEACHER EDITION</small>
        </div>
      </aside>
      <div className="main-column">
        <header className="topbar">
          <button className="mobile-menu" onClick={() => M(true)}>
            <Menu />
          </button>
          <div className="crumb">
            <span>Workspace</span>
            <ChevronRight size={14} />
            <b>{title}</b>
          </div>
          <div className="top-actions">
            <span className="year-chip">
              <CalendarDays size={15} /> 2026–2027
            </span>
            <button className="help-btn" title="Help">
              <CircleHelp size={18} />
            </button>
            <span className="top-avatar">{(teacher?.name || "T")[0]}</span>
          </div>
        </header>
        <main className="page">
          <Routes>
            <Route path="/dashboard" element={<Dashboard />} />
            <Route path="/classes" element={<Classes />} />
            <Route path="/classes/:id" element={<ClassDetail />} />
            <Route path="/students" element={<Students />} />
            <Route path="/students/:id" element={<StudentProfile />} />
            <Route path="/subjects" element={<Subjects />} />
            <Route path="/assessments" element={<Assessments />} />
            <Route path="/marks" element={<Marks />} />
            <Route path="/import" element={<ImportPage />} />
            <Route path="/results" element={<Results />} />
            <Route path="/statistics" element={<Statistics />} />
            <Route path="/assistant" element={<Assistant />} />
            <Route path="/settings" element={<SettingsPage />} />
            <Route path="*" element={<Navigate to="/dashboard" replace />} />
          </Routes>
        </main>
      </div>
      {menu && <div className="scrim" onClick={() => M(false)} />}
    </div>
  );
}
function useData(path, deps = []) {
  const dependencyKey = JSON.stringify(deps);
  const [data, D] = useState(null),
    [error, E] = useState(""),
    [reload, R] = useState(0);
  useEffect(() => {
    let alive = true;
    request(path)
      .then((x) => alive && D(x))
      .catch((e) => alive && E(e.message))
      .finally(() => {});
    return () => {
      alive = false;
    };
  }, [path, reload, dependencyKey]);
  return { data, error, refresh: () => R((x) => x + 1), setData: D };
}
function PageHead({ eyebrow, title, description, action }) {
  return (
    <div className="page-heading">
      <div>
        <div className="eyebrow">{eyebrow}</div>
        <h1>{title}</h1>
        {description && <p>{description}</p>}
      </div>
      {action}
    </div>
  );
}
function Button({ children, onClick, kind = "primary", ...props }) {
  return (
    <button className={`btn btn-${kind}`} onClick={onClick} {...props}>
      {children}
    </button>
  );
}
function StatCard({ label, value, detail, icon: Icon, tone = "green" }) {
  return (
    <div className="stat-card">
      <div className={`stat-icon ${tone}`}>
        <Icon size={19} />
      </div>
      <div className="stat-label">{label}</div>
      <div className="stat-value">{value ?? "—"}</div>
      <div className="stat-detail">{detail}</div>
    </div>
  );
}
function Dashboard() {
  const { data, error } = useData("/resources/overview");
  const c = useData("/resources/classes");
  return (
    <>
      <PageHead
        eyebrow="YOUR TEACHING AT A GLANCE"
        title="Good morning 👋"
        description="Here’s what’s happening across your workspace today."
        action={
          <Link className="btn btn-primary" to="/import">
            <Plus size={17} /> Import students
          </Link>
        }
      />
      {error && <ErrorBox>{error}</ErrorBox>}
      <div className="stats-grid">
        <StatCard
          label="CLASSES"
          value={data?.classes ?? "—"}
          detail="In your workspace"
          icon={BookOpen}
        />
        <StatCard
          label="ACTIVE STUDENTS"
          value={data?.students ?? "—"}
          detail="Across all classes"
          icon={Users}
          tone="blue"
        />
        <StatCard
          label="SUBJECTS"
          value={data?.subjects ?? "—"}
          detail="Set up for teaching"
          icon={GraduationCap}
          tone="amber"
        />
        <StatCard
          label="ASSESSMENTS"
          value={data?.assessments ?? "—"}
          detail="Across your semesters"
          icon={CalendarDays}
          tone="violet"
        />
      </div>
      <div className="dashboard-grid">
        <section className="panel class-panel">
          <div className="panel-heading">
            <div>
              <h2>Your classes</h2>
              <p>Choose a class to continue working.</p>
            </div>
            <Link className="text-link" to="/classes">
              View all <ChevronRight size={15} />
            </Link>
          </div>
          {c.data?.length ? (
            <div className="class-list">
              {c.data.slice(0, 4).map((x, i) => (
                <Link className="class-row" to={`/classes/${x.id}`} key={x.id}>
                  <span className={`class-avatar ca-${i % 4}`}>
                    {x.name.slice(0, 2)}
                  </span>
                  <span className="class-info">
                    <b>{x.name}</b>
                    <small>
                      {x.level || "Class"} · {x.academic_year}
                    </small>
                  </span>
                  <span className="class-students">
                    <b>{x.student_count}</b>
                    <small>students</small>
                  </span>
                  <ChevronRight className="row-arrow" size={17} />
                </Link>
              ))}
            </div>
          ) : (
            <Empty
              title="No classes yet"
              text="Create your first class to start managing students and marks."
              action={
                <Link to="/classes" className="btn btn-secondary">
                  Set up a class <ChevronRight size={15} />
                </Link>
              }
            />
          )}
        </section>
        <section className="panel quick-panel">
          <div className="panel-heading">
            <div>
              <h2>Quick actions</h2>
              <p>Jump back into your workflow.</p>
            </div>
          </div>
          <div className="quick-links">
            <Quick
              to="/students"
              icon={Users}
              title="Manage students"
              sub="Find, edit or archive records"
            />
            <Quick
              to="/marks"
              icon={Pencil}
              title="Enter marks"
              sub="Update assessment scores"
            />
            <Quick
              to="/results"
              icon={BarChart3}
              title="Review results"
              sub="See grades and class rankings"
            />
            <Quick
              to="/statistics"
              icon={Activity}
              title="View statistics"
              sub="Explore class performance"
            />
          </div>
        </section>
      </div>
      <div className="privacy-strip">
        <span className="privacy-symbol">⌂</span>
        <div>
          <b>Your data stays yours.</b>
          <span>
            Student records are stored in your local PostgreSQL database. AI
            features use aggregated class data only.
          </span>
        </div>
        <Link to="/settings">
          Workspace settings <ChevronRight size={15} />
        </Link>
      </div>
    </>
  );
}
function Quick({ to, icon: Icon, title, sub }) {
  return (
    <Link className="quick-link" to={to}>
      <span className="quick-icon">
        <Icon size={18} />
      </span>
      <span>
        <b>{title}</b>
        <small>{sub}</small>
      </span>
      <ChevronRight size={16} />
    </Link>
  );
}
function Empty({ title, text, action }) {
  return (
    <div className="empty-state">
      <span className="empty-icon">
        <FileSpreadsheet size={21} />
      </span>
      <b>{title}</b>
      <p>{text}</p>
      {action}
    </div>
  );
}
function ErrorBox({ children }) {
  return <div className="error-box">{children}</div>;
}
function Modal({ title, close, children }) {
  return (
    <div
      className="modal-backdrop"
      onMouseDown={(e) => e.target === e.currentTarget && close()}
    >
      <section className="modal">
        <header>
          <div>
            <div className="eyebrow">WORKSPACE</div>
            <h2>{title}</h2>
          </div>
          <button className="icon-button" onClick={close}>
            <X size={18} />
          </button>
        </header>
        {children}
      </section>
    </div>
  );
}
function Classes() {
  const { data, refresh, error } = useData("/resources/classes");
  const [open, O] = useState(false),
    [name, N] = useState(""),
    [level, L] = useState(""),
    [year, Y] = useState("2026–2027"),
    [msg, M] = useState("");
  async function save(e) {
    e.preventDefault();
    try {
      await request("/resources/classes", {
        method: "POST",
        body: { name, level, academic_year: year },
      });
      O(false);
      N("");
      refresh();
    } catch (x) {
      M(x.message);
    }
  }
  return (
    <>
      <PageHead
        eyebrow="ACADEMIC MANAGEMENT"
        title="My classes"
        description="Organize your teaching groups and keep each class’s work in one place."
        action={
          <Button onClick={() => O(true)}>
            <Plus size={17} /> New class
          </Button>
        }
      />
      {error && <ErrorBox>{error}</ErrorBox>}
      <div className="section-toolbar">
        <span>{data?.length ?? 0} classes</span>
        <span className="soft-chip">Academic year 2026–2027</span>
      </div>
      {data?.length ? (
        <div className="classes-grid">
          {data.map((c, i) => (
            <Link className="class-card" to={`/classes/${c.id}`} key={c.id}>
              <div className="class-card-top">
                <span className={`class-avatar ca-${i % 4}`}>
                  {c.name.slice(0, 2)}
                </span>
                <span className="class-arrow">
                  <ChevronRight size={18} />
                </span>
              </div>
              <h2>{c.name}</h2>
              <p>
                {c.level || "Class"} · {c.academic_year}
              </p>
              <div className="class-card-foot">
                <span>
                  <Users size={15} /> {c.student_count} students
                </span>
                <span>
                  Open class <ChevronRight size={14} />
                </span>
              </div>
            </Link>
          ))}
        </div>
      ) : (
        data && (
          <Empty
            title="Start with a class"
            text="Create a class to add students, set up assessments and record results."
            action={
              <Button onClick={() => O(true)}>
                <Plus size={16} /> Create class
              </Button>
            }
          />
        )
      )}
      {open && (
        <Modal title="Create a class" close={() => O(false)}>
          <form className="modal-form" onSubmit={save}>
            <label>
              Class name
              <input
                autoFocus
                required
                placeholder="e.g. 1AC-1"
                value={name}
                onChange={(e) => N(e.target.value)}
              />
            </label>
            <label>
              Level or group
              <input
                placeholder="e.g. 1ère année collège"
                value={level}
                onChange={(e) => L(e.target.value)}
              />
            </label>
            <label>
              Academic year
              <input value={year} onChange={(e) => Y(e.target.value)} />
            </label>
            {msg && <ErrorBox>{msg}</ErrorBox>}
            <div className="modal-actions">
              <Button kind="secondary" type="button" onClick={() => O(false)}>
                Cancel
              </Button>
              <Button type="submit">
                Create class <ChevronRight size={15} />
              </Button>
            </div>
          </form>
        </Modal>
      )}
    </>
  );
}
function ClassDetail() {
  const { id } = useParams();
  const { data: c } = useData("/resources/classes");
  const cls = c?.find((x) => x.id === Number(id));
  const s = useData(`/resources/students?class_id=${id}`);
  const sem = useData(`/resources/semesters?class_id=${id}`);
  const subjects = useData(`/resources/class-subjects?class_id=${id}`);
  const [name, N] = useState("");
  const [msg, M] = useState("");
  async function addSemester(e) {
    e.preventDefault();
    try {
      await request("/resources/semesters", {
        method: "POST",
        body: {
          class_id: Number(id),
          name,
          position: (sem.data?.length || 0) + 1,
        },
      });
      N("");
      sem.refresh();
    } catch (x) {
      M(x.message);
    }
  }
  return (
    <>
      <PageHead
        eyebrow="CLASS WORKSPACE"
        title={cls?.name || "Class overview"}
        description={`${cls?.level || "Class"} · ${cls?.academic_year || "Academic year"}`}
        action={
          <Link className="btn btn-secondary" to="/students">
            <Users size={16} /> Student list
          </Link>
        }
      />
      <div className="stats-grid compact">
        <StatCard
          label="ACTIVE STUDENTS"
          value={
            s.data?.filter((student) => student.status === "active").length ??
            "—"
          }
          detail="In this class"
          icon={Users}
        />
        <StatCard
          label="SEMESTERS"
          value={sem.data?.length ?? "—"}
          detail="Academic periods"
          icon={CalendarDays}
          tone="blue"
        />
        <StatCard
          label="SUBJECTS"
          value={subjects.data?.length ?? "—"}
          detail="Assigned to this class"
          icon={GraduationCap}
          tone="violet"
        />
      </div>
      <div className="dashboard-grid">
        <section className="panel">
          <div className="panel-heading">
            <div>
              <h2>Students</h2>
              <p>Recently added learners in this class.</p>
            </div>
            <Link className="text-link" to={`/students?class_id=${id}`}>
              Manage students <ChevronRight size={15} />
            </Link>
          </div>
          {s.data?.length ? (
            <div className="student-list">
              {s.data.slice(0, 6).map((st) => (
                <div className="mini-student" key={st.id}>
                  <span className="student-initial">
                    {st.first_name[0]}
                    {st.last_name[0]}
                  </span>
                  <span>
                    <b>{st.full_name}</b>
                    <small>{st.massar_code || "No Massar code"}</small>
                  </span>
                  <span className={`status ${st.status}`}>{st.status}</span>
                </div>
              ))}
            </div>
          ) : (
            <Empty
              title="No students yet"
              text="Import a Massar workbook or add a student manually."
              action={
                <Link className="btn btn-secondary" to="/import">
                  Import students
                </Link>
              }
            />
          )}
        </section>
        <section className="panel">
          <div className="panel-heading">
            <div>
              <h2>Academic periods</h2>
              <p>Manage semesters for this class.</p>
            </div>
          </div>
          <div className="period-list">
            {sem.data?.map((x) => (
              <div className="period-row" key={x.id}>
                <span className="period-icon">
                  <CalendarDays size={16} />
                </span>
                <span>
                  <b>{x.name}</b>
                  <small>Semester {x.position}</small>
                </span>
                <ChevronRight size={16} />
              </div>
            ))}
          </div>
          <form className="inline-form" onSubmit={addSemester}>
            <input
              placeholder="Add a semester"
              value={name}
              onChange={(e) => N(e.target.value)}
            />
            <Button kind="secondary" disabled={!name.trim()}>
              <Plus size={15} /> Add
            </Button>
          </form>
          {msg && <ErrorBox>{msg}</ErrorBox>}
        </section>
      </div>
    </>
  );
}
function useClasses() {
  return useData("/resources/classes");
}
function Students() {
  const params = new URLSearchParams(useLocation().search);
  const [classId, C] = useState(params.get("class_id") || "");
  const [q, Q] = useState("");
  const { data, error, refresh } = useData(
    `/resources/students${classId ? `?class_id=${classId}&q=${encodeURIComponent(q)}` : `?q=${encodeURIComponent(q)}`}`,
    [q],
  );
  const classes = useClasses();
  const [modal, M] = useState(false),
    [editingStudent, ES] = useState(null),
    [first, F] = useState(""),
    [last, L] = useState(""),
    [code, MC] = useState(""),
    [birthDate, BD] = useState(""),
    [birthPlace, BP] = useState(""),
    [gender, G] = useState(""),
    [message, MSG] = useState("");
  function addStudent() {
    ES(null);
    F("");
    L("");
    MC("");
    BD("");
    BP("");
    G("");
    MSG("");
    M(true);
  }
  function editStudent(student) {
    ES(student);
    F(student.first_name);
    L(student.last_name);
    MC(student.massar_code || "");
    BD(student.birth_date || "");
    BP(student.birth_place || "");
    G(student.gender || "");
    MSG("");
    M(true);
  }
  async function save(e) {
    e.preventDefault();
    try {
      const body = {
        first_name: first,
        last_name: last,
        massar_code: code || null,
        birth_date: birthDate || null,
        birth_place: birthPlace || null,
        gender,
      };
      if (editingStudent) {
        await request(`/resources/students/${editingStudent.id}`, {
          method: "PATCH",
          body,
        });
      } else {
        await request("/resources/students", {
          method: "POST",
          body: { class_id: Number(classId || classes.data?.[0]?.id), ...body },
        });
      }
      M(false);
      refresh();
    } catch (x) {
      MSG(x.message);
    }
  }
  async function archive(s) {
    if (!confirm(`Archive ${s.full_name}? Their history will remain stored.`))
      return;
    await request(`/resources/students/${s.id}`, {
      method: "PATCH",
      body: { status: s.status === "archived" ? "active" : "archived" },
    });
    refresh();
  }
  async function del(s) {
    if (!confirm(`Permanently delete ${s.full_name} and academic history?`))
      return;
    await request(`/resources/students/${s.id}`, { method: "DELETE" });
    refresh();
  }
  return (
    <>
      <PageHead
        eyebrow="ACADEMIC MANAGEMENT"
        title="Students"
        description="Search and manage student records across your classes."
        action={
          <Button onClick={addStudent} disabled={!classes.data?.length}>
            <Plus size={17} /> Add student
          </Button>
        }
      />
      <div className="table-tools">
        <label className="searchbox">
          <Search size={17} />
          <input
            placeholder="Search by name or Massar code…"
            value={q}
            onChange={(e) => Q(e.target.value)}
          />
        </label>
        <select value={classId} onChange={(e) => C(e.target.value)}>
          <option value="">All classes</option>
          {classes.data?.map((c) => (
            <option value={c.id} key={c.id}>
              {c.name}
            </option>
          ))}
        </select>
        <span className="table-count">{data?.length ?? 0} students</span>
      </div>
      {error && <ErrorBox>{error}</ErrorBox>}
      <div className="panel table-panel">
        {data?.length ? (
          <div className="table-scroll">
            <table>
              <thead>
                <tr>
                  <th>STUDENT</th>
                  <th>MASSAR CODE</th>
                  <th>CLASS</th>
                  <th>STATUS</th>
                  <th className="right">ACTIONS</th>
                </tr>
              </thead>
              <tbody>
                {data.map((s) => (
                  <tr key={s.id}>
                    <td>
                      <Link className="student-cell" to={`/students/${s.id}`}>
                        <span className="student-initial">
                          {s.first_name[0]}
                          {s.last_name[0]}
                        </span>
                        <b>{s.full_name}</b>
                      </Link>
                    </td>
                    <td className="mono">{s.massar_code || "—"}</td>
                    <td>
                      {classes.data?.find((x) => x.id === s.class_id)?.name ||
                        "—"}
                    </td>
                    <td>
                      <span className={`status ${s.status}`}>{s.status}</span>
                    </td>
                    <td className="right">
                      <button
                        className="icon-button"
                        title="Edit student"
                        onClick={() => editStudent(s)}
                      >
                        <Pencil size={16} />
                      </button>
                      <button
                        className="icon-button"
                        title={s.status === "active" ? "Archive" : "Restore"}
                        onClick={() => archive(s)}
                      >
                        {s.status === "active" ? (
                          <Archive size={16} />
                        ) : (
                          <Check size={16} />
                        )}
                      </button>
                      <button
                        className="icon-button danger-icon"
                        title="Delete"
                        onClick={() => del(s)}
                      >
                        <Trash2 size={16} />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          data && (
            <Empty
              title={q ? "No matching students" : "No students found"}
              text="Add a student manually or import the class roster from Excel."
              action={
                <Link to="/import" className="btn btn-secondary">
                  Import from Excel
                </Link>
              }
            />
          )
        )}
      </div>
      {modal && (
        <Modal
          title={editingStudent ? "Edit student" : "Add a student"}
          close={() => M(false)}
        >
          <form className="modal-form" onSubmit={save}>
            <label>
              Class
              <select
                disabled={Boolean(editingStudent)}
                value={
                  editingStudent?.class_id ||
                  classId ||
                  classes.data?.[0]?.id ||
                  ""
                }
                onChange={(e) => C(e.target.value)}
                required
              >
                {classes.data?.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </label>
            <div className="form-row">
              <label>
                First name
                <input
                  value={first}
                  onChange={(e) => F(e.target.value)}
                  required
                />
              </label>
              <label>
                Last name
                <input
                  value={last}
                  onChange={(e) => L(e.target.value)}
                  required
                />
              </label>
            </div>
            <label>
              Massar code
              <input
                value={code}
                onChange={(e) => MC(e.target.value)}
                placeholder="Optional"
              />
            </label>
            <label>
              Gender
              <select value={gender} onChange={(e) => G(e.target.value)}>
                <option value="">Not specified</option>
                <option value="Female">Female</option>
                <option value="Male">Male</option>
              </select>
            </label>
            <div className="form-row">
              <label>
                Birth date
                <input
                  type="date"
                  value={birthDate}
                  onChange={(e) => BD(e.target.value)}
                />
              </label>
              <label>
                Birth place
                <input
                  value={birthPlace}
                  onChange={(e) => BP(e.target.value)}
                  maxLength={120}
                  placeholder="Optional"
                />
              </label>
            </div>
            {message && <ErrorBox>{message}</ErrorBox>}
            <div className="modal-actions">
              <Button kind="secondary" type="button" onClick={() => M(false)}>
                Cancel
              </Button>
              <Button>{editingStudent ? "Save changes" : "Add student"}</Button>
            </div>
          </form>
        </Modal>
      )}
    </>
  );
}
function StudentProfile() {
  const { id } = useParams();
  const { data, error } = useData(`/resources/students/${id}`);
  const s = data?.student;
  return (
    <>
      <PageHead
        eyebrow="STUDENT PROFILE"
        title={s?.full_name || "Student profile"}
        description={`${data?.class_name || "Class"} · ${data?.academic_year || ""}`}
        action={
          <Link className="btn btn-secondary" to="/students">
            <Users size={16} /> All students
          </Link>
        }
      />
      {error && <ErrorBox>{error}</ErrorBox>}
      {s && (
        <>
          <div className="profile-banner">
            <span className="profile-avatar large">
              {s.first_name[0]}
              {s.last_name[0]}
            </span>
            <div>
              <h2>{s.full_name}</h2>
              <p>
                {s.massar_code || "No Massar code"} · {data.class_name}
                {s.gender ? ` · ${s.gender}` : ""}
                {s.birth_date ? ` · Born ${s.birth_date}` : ""}
                {s.birth_place ? ` · ${s.birth_place}` : ""}
              </p>
            </div>
            <span className={`status ${s.status}`}>{s.status}</span>
          </div>
          <div className="panel result-panel">
            <div className="panel-heading">
              <div>
                <h2>Academic history</h2>
                <p>Semester results and assessment totals for this student.</p>
              </div>
            </div>
            {data.results.length ? (
              data.results.map((r, i) => (
                <div className="profile-semester" key={i}>
                  <div className="profile-semester-head">
                    <b>
                      {r.semester}
                      {r.subject ? ` · ${r.subject}` : ""}
                    </b>
                    <span
                      className={r.gpa == null ? "pending-mark" : "gpa-pill"}
                    >
                      {r.gpa == null ? "Pending" : `${r.gpa.toFixed(2)} / 20`}
                    </span>
                  </div>
                  <div className="profile-marks">
                    {r.assessments.map((a) => (
                      <span key={a.assessment_id}>
                        <small>{a.name}</small>
                        <b>{a.exam_total ?? "Pending"}</b>
                      </span>
                    ))}
                    <span>
                      <small>Integrated Activities Total</small>
                      <b>{r.iat} / 20</b>
                    </span>
                  </div>
                </div>
              ))
            ) : (
              <Empty
                title="No academic periods yet"
                text="Semester history will appear after this class has been configured."
              />
            )}
          </div>
        </>
      )}
    </>
  );
}
function Subjects() {
  const { data, error, refresh } = useData("/resources/subjects");
  const classes = useClasses();
  const [open, O] = useState(false),
    [assignOpen, AO] = useState(false),
    [assignClass, AC] = useState(""),
    [assignSubject, AS] = useState(""),
    [name, N] = useState(""),
    [code, C] = useState(""),
    [msg, M] = useState("");
  async function save(e) {
    e.preventDefault();
    try {
      await request("/resources/subjects", {
        method: "POST",
        body: { name, code },
      });
      O(false);
      N("");
      C("");
      refresh();
    } catch (x) {
      M(x.message);
    }
  }
  async function assign(e) {
    e.preventDefault();
    try {
      await request("/resources/class-subjects", {
        method: "PUT",
        body: {
          class_id: Number(assignClass),
          subject_id: Number(assignSubject),
        },
      });
      AO(false);
      M("");
    } catch (x) {
      M(x.message);
    }
  }
  return (
    <>
      <PageHead
        eyebrow="ACADEMIC MANAGEMENT"
        title="Subjects"
        description="Set up the subjects you teach in this workspace."
        action={
          <div className="head-actions">
            <Button
              kind="secondary"
              onClick={() => AO(true)}
              disabled={!classes.data?.length || !data?.length}
            >
              <BookOpen size={16} /> Assign to class
            </Button>
            <Button onClick={() => O(true)}>
              <Plus size={17} /> Add subject
            </Button>
          </div>
        }
      />
      {error && <ErrorBox>{error}</ErrorBox>}
      {data?.length ? (
        <div className="classes-grid">
          {data.map((s, i) => (
            <div className="subject-card" key={s.id}>
              <span className={`subject-icon si-${i % 4}`}>
                <GraduationCap size={20} />
              </span>
              <div>
                <h2>{s.name}</h2>
                <p>{s.code || "No subject code"}</p>
              </div>
              <span className="status active">ACTIVE</span>
            </div>
          ))}
        </div>
      ) : (
        data && (
          <Empty
            title="No subjects configured"
            text="Add the subjects you teach. Results and assessments can then be grouped by subject."
            action={
              <Button onClick={() => O(true)}>
                <Plus size={15} /> Add subject
              </Button>
            }
          />
        )
      )}
      {assignOpen && (
        <Modal title="Assign a subject to a class" close={() => AO(false)}>
          <form className="modal-form" onSubmit={assign}>
            <label>
              Class
              <select
                required
                value={assignClass || classes.data?.[0]?.id || ""}
                onChange={(e) => AC(e.target.value)}
              >
                {classes.data?.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </label>
            <label>
              Subject
              <select
                required
                value={assignSubject || data?.[0]?.id || ""}
                onChange={(e) => AS(e.target.value)}
              >
                {data?.map((subject) => (
                  <option key={subject.id} value={subject.id}>
                    {subject.name}
                  </option>
                ))}
              </select>
            </label>
            {msg && <ErrorBox>{msg}</ErrorBox>}
            <div className="modal-actions">
              <Button kind="secondary" type="button" onClick={() => AO(false)}>
                Cancel
              </Button>
              <Button>Assign subject</Button>
            </div>
          </form>
        </Modal>
      )}
      {open && (
        <Modal title="Add a subject" close={() => O(false)}>
          <form className="modal-form" onSubmit={save}>
            <label>
              Subject name
              <input
                required
                autoFocus
                value={name}
                onChange={(e) => N(e.target.value)}
                placeholder="e.g. Mathematics"
              />
            </label>
            <label>
              Subject code
              <input
                value={code}
                onChange={(e) => C(e.target.value)}
                placeholder="Optional"
              />
            </label>
            {msg && <ErrorBox>{msg}</ErrorBox>}
            <div className="modal-actions">
              <Button kind="secondary" type="button" onClick={() => O(false)}>
                Cancel
              </Button>
              <Button>Add subject</Button>
            </div>
          </form>
        </Modal>
      )}
    </>
  );
}
function Assessments() {
  const ctx = AcademicContext();
  const semesters = { data: ctx.semesters };
  const sem = ctx.sem;
  const { data, refresh, error } = useData(
    `/resources/assessments?semester_id=${sem || 0}${ctx.subjectId ? `&subject_id=${ctx.subjectId}` : ""}`,
    [sem],
  );
  const [open, O] = useState(false),
    [name, N] = useState(""),
    [msg, M] = useState("");
  async function save(e) {
    e.preventDefault();
    try {
      await request("/resources/assessments", {
        method: "POST",
        body: {
          semester_id: Number(sem),
          subject_id: ctx.subjectId ? Number(ctx.subjectId) : null,
          name,
          kind: "exam",
        },
      });
      O(false);
      N("");
      refresh();
    } catch (x) {
      M(x.message);
    }
  }
  async function remove(a) {
    if (confirm(`Delete ${a.name} and its marks?`)) {
      try {
        await request(`/resources/assessments/${a.id}`, { method: "DELETE" });
        refresh();
      } catch (e) {
        M(e.message);
      }
    }
  }
  return (
    <>
      <PageHead
        eyebrow="ACADEMIC MANAGEMENT"
        title="Assessments"
        description="Create the exams used to calculate semester results."
        action={
          <Button onClick={() => O(true)} disabled={!sem}>
            <Plus size={17} /> New assessment
          </Button>
        }
      />
      <ContextPickers {...ctx} />
      {(error || msg) && <ErrorBox>{error || msg}</ErrorBox>}
      <div className="panel assessment-panel">
        <div className="panel-heading">
          <div>
            <h2>
              {semesters.data?.find((x) => String(x.id) === sem)?.name ||
                "Assessments"}
            </h2>
            <p>
              Official and integrated exam marks are each entered out of 20.
            </p>
          </div>
          <span className="soft-chip">{data?.length || 0} assessments</span>
        </div>
        {data?.length ? (
          <div className="assessment-list">
            {data.map((a, i) => (
              <div className="assessment-row" key={a.id}>
                <span className={`assessment-number an-${i % 4}`}>
                  {String(i + 1).padStart(2, "0")}
                </span>
                <span>
                  <b>{a.name}</b>
                  <small>Exam · marks out of 20</small>
                </span>
                <span className="assessment-tag">{a.kind}</span>
                <button
                  className="icon-button danger-icon"
                  onClick={() => remove(a)}
                  title="Delete assessment"
                >
                  <Trash2 size={16} />
                </button>
              </div>
            ))}
          </div>
        ) : (
          data && (
            <Empty
              title="No assessments yet"
              text="Add at least one exam before entering marks or calculating semester GPAs."
              action={
                <Button onClick={() => O(true)}>
                  <Plus size={15} /> Add first exam
                </Button>
              }
            />
          )
        )}
      </div>
      {open && (
        <Modal title="Create an assessment" close={() => O(false)}>
          <form className="modal-form" onSubmit={save}>
            <label>
              Semester
              <select
                value={sem}
                onChange={(e) => ctx.setSem(e.target.value)}
                required
              >
                {semesters.data?.map((x) => (
                  <option value={x.id} key={x.id}>
                    {x.name}
                  </option>
                ))}
              </select>
            </label>
            <label>
              Assessment name
              <input
                autoFocus
                required
                value={name}
                onChange={(e) => N(e.target.value)}
                placeholder="e.g. Exam 1"
              />
            </label>
            {msg && <ErrorBox>{msg}</ErrorBox>}
            <div className="modal-actions">
              <Button kind="secondary" type="button" onClick={() => O(false)}>
                Cancel
              </Button>
              <Button>Create assessment</Button>
            </div>
          </form>
        </Modal>
      )}
    </>
  );
}
function ContextPickers({
  classId,
  setClass,
  sem,
  setSem,
  classes,
  semesters,
  subjectId,
  setSubject,
  subjects,
}) {
  return (
    <div className="filter-row">
      <label>
        Class
        <select value={classId} onChange={(e) => setClass(e.target.value)}>
          {classes?.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </select>
      </label>
      <label>
        Semester
        <select value={sem} onChange={(e) => setSem(e.target.value)}>
          {semesters?.map((x) => (
            <option key={x.id} value={x.id}>
              {x.name}
            </option>
          ))}
        </select>
      </label>
      {subjects?.length > 0 && (
        <label>
          Subject
          <select
            value={subjectId}
            onChange={(e) => setSubject(e.target.value)}
          >
            {subjects.map((subject) => (
              <option key={subject.id} value={subject.id}>
                {subject.name}
              </option>
            ))}
          </select>
        </label>
      )}
    </div>
  );
}
function AcademicContext() {
  const classes = useClasses();
  const [classIdOverride, C] = useState("");
  const classId = classIdOverride || String(classes.data?.[0]?.id || "");
  const sems = useData(`/resources/semesters?class_id=${classId || 0}`, [
    classId,
  ]);
  const [semesterOverride, S] = useState("");
  const sem = sems.data?.some((item) => String(item.id) === semesterOverride)
    ? semesterOverride
    : String(sems.data?.[0]?.id || "");
  const assignedSubjects = useData(
    `/resources/class-subjects?class_id=${classId || 0}`,
    [classId],
  );
  const [subjectOverride, SS] = useState("");
  const subjectId = assignedSubjects.data?.some(
    (item) => String(item.id) === subjectOverride,
  )
    ? subjectOverride
    : String(assignedSubjects.data?.[0]?.id || "");
  return {
    classes: classes.data || [],
    classId,
    setClass: C,
    semesters: sems.data || [],
    sem,
    setSem: S,
    subjects: assignedSubjects.data || [],
    subjectId,
    setSubject: SS,
  };
}
function Marks() {
  const ctx = AcademicContext();
  const { data: students } = useData(
    `/resources/students?class_id=${ctx.classId || 0}`,
    [ctx.classId],
  );
  const { data: assessments } = useData(
    `/resources/assessments?semester_id=${ctx.sem || 0}${ctx.subjectId ? `&subject_id=${ctx.subjectId}` : ""}`,
    [ctx.sem],
  );
  const {
    data: marks,
    refresh,
    error,
  } = useData(
    `/resources/marks?semester_id=${ctx.sem || 0}${ctx.subjectId ? `&subject_id=${ctx.subjectId}` : ""}`,
    [ctx.sem, ctx.subjectId],
  );
  const activityData = useData(
    `/resources/activity-scores?semester_id=${ctx.sem || 0}`,
    [ctx.sem],
  );
  const [selectedAssessmentId, A] = useState("");
  const aid = assessments?.some(
    (item) => String(item.id) === selectedAssessmentId,
  )
    ? selectedAssessmentId
    : String(assessments?.[0]?.id || "");
  const existing = useMemo(
    () =>
      Object.fromEntries(
        (marks || [])
          .filter((m) => String(m.assessment_id) === aid)
          .map((m) => [m.student_id, m]),
      ),
    [marks, aid],
  );
  const activities = useMemo(
    () =>
      Object.fromEntries(
        (activityData.data || []).map((x) => [x.student_id, x]),
      ),
    [activityData.data],
  );
  const [edits, E] = useState({}),
    [activityEdits, AE] = useState({}),
    [saved, S] = useState(""),
    [busy, B] = useState(false);
  async function save() {
    B(true);
    try {
      for (const [sid, v] of Object.entries(edits)) {
        await request("/resources/marks", {
          method: "PUT",
          body: {
            student_id: Number(sid),
            assessment_id: Number(aid),
            official: v.official === "" ? null : Number(v.official),
            integrated: v.integrated === "" ? null : Number(v.integrated),
          },
        });
      }
      E({});
      S("marks");
      refresh();
      setTimeout(() => S(""), 2600);
    } catch (e) {
      alert(e.message);
    } finally {
      B(false);
    }
  }
  async function removeMark(studentId) {
    if (!existing[studentId]) return;
    if (!confirm("Delete this student's marks for the selected assessment?"))
      return;
    try {
      await request(`/resources/marks/${studentId}/${aid}`, {
        method: "DELETE",
      });
      E((current) => {
        const next = { ...current };
        delete next[studentId];
        return next;
      });
      refresh();
    } catch (e) {
      alert(e.message);
    }
  }
  function value(id, key) {
    return edits[id]?.[key] ?? existing[id]?.[key] ?? "";
  }
  function avalue(id, key) {
    return activityEdits[id]?.[key] ?? activities[id]?.[key] ?? "";
  }
  async function saveActivities() {
    if (
      Object.values(activityEdits).some((v) =>
        ["participation", "behavior", "absence", "notebook"].some(
          (k) => v[k] === "",
        ),
      )
    ) {
      alert(
        "Enter all four activity scores for each changed student. Use 0 when the recorded score is zero.",
      );
      return;
    }
    B(true);
    try {
      for (const [sid, v] of Object.entries(activityEdits)) {
        await request("/resources/activity-scores", {
          method: "PUT",
          body: {
            student_id: Number(sid),
            semester_id: Number(ctx.sem),
            participation: Number(v.participation),
            behavior: Number(v.behavior),
            absence: Number(v.absence),
            notebook: Number(v.notebook),
          },
        });
      }
      AE({});
      S("activity");
      activityData.refresh();
      setTimeout(() => S(""), 2600);
    } catch (e) {
      alert(e.message);
    } finally {
      B(false);
    }
  }
  return (
    <>
      <PageHead
        eyebrow="ACADEMIC MANAGEMENT"
        title="Marks entry"
        description="Enter exam and integrated activity scores for each student."
      />
      <ContextPickers {...ctx} />
      <div className="section-heading">
        <div>
          <h2>Exam marks</h2>
          <p>Each exam mark is entered on a 0–20 scale.</p>
        </div>
        <Button onClick={save} disabled={!Object.keys(edits).length || busy}>
          {saved === "marks" ? <Check size={16} /> : <Check size={16} />}{" "}
          {busy ? "Saving…" : saved === "marks" ? "Saved" : "Save exam marks"}
        </Button>
      </div>
      <div className="assessment-tabs">
        {assessments?.map((a) => (
          <button
            className={aid === String(a.id) ? "selected" : ""}
            key={a.id}
            onClick={() => A(String(a.id))}
          >
            {a.name}
          </button>
        ))}
      </div>
      {error && <ErrorBox>{error}</ErrorBox>}
      <div className="panel table-panel">
        <div className="table-scroll">
          <table className="marks-table">
            <thead>
              <tr>
                <th>STUDENT</th>
                <th>MASSAR CODE</th>
                <th>
                  OFFICIAL EXAM <small>/20</small>
                </th>
                <th>
                  INTEGRATED EXAM <small>/20</small>
                </th>
                <th>EXAM TOTAL</th>
                <th>ACTIONS</th>
              </tr>
            </thead>
            <tbody>
              {students?.map((s) => {
                const o = value(s.id, "official"),
                  i = value(s.id, "integrated");
                return (
                  <tr key={s.id}>
                    <td>
                      <span className="student-cell">
                        <span className="student-initial">
                          {s.first_name[0]}
                          {s.last_name[0]}
                        </span>
                        <b>{s.full_name}</b>
                      </span>
                    </td>
                    <td className="mono">{s.massar_code || "—"}</td>
                    {["official", "integrated"].map((k) => (
                      <td key={k}>
                        <input
                          className="mark-input"
                          type="number"
                          min="0"
                          max="20"
                          step="0.25"
                          value={value(s.id, k)}
                          onChange={(e) =>
                            E({
                              ...edits,
                              [s.id]: {
                                official: value(s.id, "official"),
                                integrated: value(s.id, "integrated"),
                                [k]: e.target.value,
                              },
                            })
                          }
                        />
                      </td>
                    ))}
                    <td className="total-cell">
                      {o !== "" && i !== "" ? (
                        ((Number(o) + Number(i)) / 2).toFixed(2)
                      ) : (
                        <span className="pending-mark">Pending</span>
                      )}
                    </td>
                    <td>
                      <button
                        className="icon-button danger-icon"
                        title="Delete marks"
                        disabled={!existing[s.id]}
                        onClick={() => removeMark(s.id)}
                      >
                        <Trash2 size={15} />
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          {!students?.length && students !== null && (
            <Empty
              title="No students in this class"
              text="Add students before entering marks."
            />
          )}
        </div>
      </div>
      <section className="panel activity-entry">
        <div className="panel-heading">
          <div>
            <h2>Integrated activity scores</h2>
            <p>
              Enter raw scores; class-normalized component scores recalculate
              automatically.
            </p>
          </div>
          <Button
            onClick={saveActivities}
            disabled={!Object.keys(activityEdits).length || busy}
          >
            {busy
              ? "Saving…"
              : saved === "activity"
                ? "Saved"
                : "Save activity scores"}
          </Button>
        </div>
        <div className="table-scroll">
          <table className="marks-table">
            <thead>
              <tr>
                <th>STUDENT</th>
                <th>PARTICIPATION</th>
                <th>BEHAVIOR</th>
                <th>ABSENCE</th>
                <th>NOTEBOOK</th>
              </tr>
            </thead>
            <tbody>
              {students?.map((st) => (
                <tr key={st.id}>
                  <td>
                    <b>{st.full_name}</b>
                  </td>
                  {["participation", "behavior", "absence", "notebook"].map(
                    (k) => (
                      <td key={k}>
                        <input
                          className="mark-input"
                          aria-label={`${st.full_name} ${k}`}
                          type="number"
                          min="0"
                          step="0.25"
                          value={avalue(st.id, k)}
                          onChange={(e) =>
                            AE({
                              ...activityEdits,
                              [st.id]: {
                                participation: avalue(st.id, "participation"),
                                behavior: avalue(st.id, "behavior"),
                                absence: avalue(st.id, "absence"),
                                notebook: avalue(st.id, "notebook"),
                                [k]: e.target.value,
                              },
                            })
                          }
                        />
                      </td>
                    ),
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
      <div className="formula-note">
        <span className="formula-icon">ƒ</span>
        <span>
          <b>Automatic calculation</b>Exam total = (Official exam + Integrated
          exam) ÷ 2. Semester GPA stays pending until every exam and activity
          score is entered.
        </span>
      </div>
    </>
  );
}
function ImportPage() {
  const ctx = AcademicContext();
  const [file, F] = useState(null),
    [preview, P] = useState(null),
    [busy, B] = useState(false),
    [err, E] = useState(""),
    [done, D] = useState(false);
  async function inspect() {
    if (!file) return;
    B(true);
    E("");
    P(null);
    try {
      const f = new FormData();
      f.append("file", file);
      P(
        await request(`/resources/imports/preview?class_id=${ctx.classId}`, {
          method: "POST",
          body: f,
        }),
      );
    } catch (e) {
      E(e.message);
    } finally {
      B(false);
    }
  }
  async function confirm() {
    B(true);
    try {
      const r = await request("/resources/imports/confirm", {
        method: "POST",
        body: {
          class_id: Number(ctx.classId),
          rows: preview.rows.filter((row) => row.status === "valid"),
        },
      });
      D(true);
      P({ ...preview, created: r.created });
    } catch (e) {
      E(e.message);
    } finally {
      B(false);
    }
  }
  return (
    <>
      <PageHead
        eyebrow="DATA WORKFLOW"
        title="Import students"
        description="Review a Massar workbook before any student records are saved."
      />
      <div className="import-steps">
        <div className="step active">
          <span>01</span>
          <b>Choose file</b>
        </div>
        <i />
        <div className={`step ${preview ? "active" : ""}`}>
          <span>02</span>
          <b>Review records</b>
        </div>
        <i />
        <div className={`step ${done ? "active" : ""}`}>
          <span>03</span>
          <b>Confirm import</b>
        </div>
      </div>
      <div className="import-layout">
        <section className="panel upload-panel">
          <div className="panel-heading">
            <div>
              <h2>Workbook</h2>
              <p>Upload an .xlsx file with a header row.</p>
            </div>
          </div>
          <label>
            Destination class
            <select
              value={ctx.classId}
              onChange={(e) => ctx.setClass(e.target.value)}
            >
              {ctx.classes.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </label>
          <label className="dropzone">
            <input
              type="file"
              accept=".xlsx,.xlsm"
              onChange={(e) => {
                F(e.target.files?.[0] || null);
                P(null);
                D(false);
              }}
            />
            <span className="upload-icon">
              <FileSpreadsheet size={24} />
            </span>
            <b>{file?.name || "Choose an Excel workbook"}</b>
            <small>
              {file
                ? `${(file.size / 1024).toFixed(0)} KB · Ready to validate`
                : "or drop your .xlsx file here"}
            </small>
            <span className="browse-btn">Browse files</span>
          </label>
          {err && <ErrorBox>{err}</ErrorBox>}
          <Button
            onClick={inspect}
            disabled={!file || busy}
            kind="primary"
            className="btn-wide"
          >
            {busy ? "Checking workbook…" : "Validate and preview"}{" "}
            <ChevronRight size={16} />
          </Button>
          <div className="import-tip">
            <b>Required fields</b>
            <span>
              Massar student code and first and last name. Column names can be
              French or English.
            </span>
          </div>
        </section>
        <section className="panel preview-panel">
          <div className="panel-heading">
            <div>
              <h2>Validation preview</h2>
              <p>Nothing is saved until you confirm.</p>
            </div>
            {preview && (
              <span className="soft-chip">{preview.rows.length} rows</span>
            )}
          </div>
          {preview ? (
            <>
              <div className="validation-counts">
                <span className="valid-count">
                  <Check size={15} />
                  {preview.valid} valid
                </span>
                <span className="invalid-count">
                  <X size={15} />
                  {preview.invalid} invalid
                </span>
                <span className="duplicate-count">
                  <Users size={15} />
                  {preview.duplicates} duplicates
                </span>
              </div>
              <div className="table-scroll preview-table">
                <table>
                  <thead>
                    <tr>
                      <th>ROW</th>
                      <th>STUDENT</th>
                      <th>MASSAR CODE</th>
                      <th>GENDER</th>
                      <th>BIRTH DATE</th>
                      <th>BIRTH PLACE</th>
                      <th>STATUS</th>
                    </tr>
                  </thead>
                  <tbody>
                    {preview.rows.slice(0, 12).map((r, i) => (
                      <tr key={i}>
                        <td className="mono">{r.row}</td>
                        <td>
                          {r.first_name} {r.last_name}
                        </td>
                        <td className="mono">{r.massar_code}</td>
                        <td>{r.gender || "—"}</td>
                        <td>{r.birth_date || "—"}</td>
                        <td>{r.birth_place || "—"}</td>
                        <td>
                          <span
                            title={r.message}
                            className={`status ${r.status}`}
                          >
                            {r.status}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              {preview.rows.length > 12 && (
                <div className="muted preview-more">
                  Showing first 12 of {preview.rows.length} rows.
                </div>
              )}
              {done ? (
                <div className="success-box">
                  <Check size={18} /> Import complete. {preview.created} student
                  records added.
                </div>
              ) : (
                <Button
                  onClick={confirm}
                  disabled={!preview.valid || busy}
                  className="btn-wide"
                >
                  Confirm import · {preview.valid} students{" "}
                  <ChevronRight size={16} />
                </Button>
              )}
            </>
          ) : (
            <div className="preview-empty">
              <span className="preview-graphic">
                <FileSpreadsheet size={27} />
              </span>
              <b>Your preview will appear here</b>
              <p>
                Choose a workbook and validate it to see errors, duplicates and
                ready-to-import students.
              </p>
            </div>
          )}
        </section>
      </div>
    </>
  );
}
function Results() {
  const ctx = AcademicContext();
  const { data, error } = useData(
    `/resources/results?class_id=${ctx.classId || 0}&semester_id=${ctx.sem || 0}${ctx.subjectId ? `&subject_id=${ctx.subjectId}` : ""}`,
    [ctx.classId, ctx.sem, ctx.subjectId],
  );
  async function download() {
    try {
      const blob = await request(
        `/resources/export?class_id=${ctx.classId}&semester_id=${ctx.sem}${ctx.subjectId ? `&subject_id=${ctx.subjectId}` : ""}`,
      );
      const url = URL.createObjectURL(blob),
        a = document.createElement("a");
      a.href = url;
      a.download = `${ctx.classes.find((x) => String(x.id) === ctx.classId)?.name || "class"}-results.xlsx`;
      a.click();
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch (e) {
      alert(e.message);
    }
  }
  return (
    <>
      <PageHead
        eyebrow="RESULTS & EXPORT"
        title="Results & export"
        description="Review calculated semester grades and export the class results."
        action={
          <Button onClick={download} disabled={!data?.students?.length}>
            <Download size={16} /> Download Excel
          </Button>
        }
      />
      <ContextPickers {...ctx} />
      {error && <ErrorBox>{error}</ErrorBox>}
      <div className="stats-grid compact">
        <StatCard
          label="CLASS AVERAGE"
          value={data?.average == null ? "—" : `${data.average} / 20`}
          detail="Complete semester GPAs"
          icon={BarChart3}
        />
        <StatCard
          label="ASSESSED STUDENTS"
          value={data?.students?.filter((x) => !x.pending).length ?? "—"}
          detail={`of ${data?.students?.length ?? "—"} active students`}
          icon={Users}
          tone="blue"
        />
        <StatCard
          label="PENDING"
          value={data?.students?.filter((x) => x.pending).length ?? "—"}
          detail="Missing assessment marks"
          icon={Activity}
          tone="amber"
        />
      </div>
      <div className="panel table-panel result-panel">
        <div className="panel-heading">
          <div>
            <h2>Semester results</h2>
            <p>
              Incomplete records remain pending and are excluded from the class
              average.
            </p>
          </div>
        </div>
        {data?.students?.length ? (
          <div className="table-scroll">
            <table>
              <thead>
                <tr>
                  <th>RANK</th>
                  <th>STUDENT</th>
                  {data.assessments.map((a) => (
                    <th key={a.id}>
                      {a.name.toUpperCase()} <small>ET /20</small>
                    </th>
                  ))}
                  <th>
                    IAT <small>/20</small>
                  </th>
                  <th>SEMESTER GPA</th>
                </tr>
              </thead>
              <tbody>
                {data.students.map((r) => (
                  <tr key={r.student.id}>
                    <td className="rank">{r.rank ? `#${r.rank}` : "—"}</td>
                    <td>
                      <span className="student-cell">
                        <span className="student-initial">
                          {r.student.first_name[0]}
                          {r.student.last_name[0]}
                        </span>
                        <b>{r.student.full_name}</b>
                      </span>
                    </td>
                    {r.assessments.map((a, i) => (
                      <td key={i}>
                        {a.exam_total ?? (
                          <span className="pending-mark">Pending</span>
                        )}
                      </td>
                    ))}
                    <td>{r.iat}</td>
                    <td>
                      <b className={r.gpa == null ? "pending-mark" : ""}>
                        {r.gpa == null ? "Pending" : r.gpa.toFixed(2)}
                      </b>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          data && (
            <Empty
              title="Results are not ready"
              text="Add an assessment and record marks to calculate semester results."
              action={
                <Link to="/marks" className="btn btn-secondary">
                  Go to marks entry
                </Link>
              }
            />
          )
        )}
      </div>
      <div className="formula-note">
        <span className="formula-icon">ƒ</span>
        <span>
          <b>How GPA is calculated</b>Semester GPA = (2 × IAT + sum of exam
          totals) ÷ (number of exams + 1). Only complete records are ranked.
        </span>
      </div>
    </>
  );
}
function Statistics() {
  const ctx = AcademicContext();
  const { data, error } = useData(
    `/resources/results?class_id=${ctx.classId || 0}&semester_id=${ctx.sem || 0}${ctx.subjectId ? `&subject_id=${ctx.subjectId}` : ""}`,
    [ctx.classId, ctx.sem, ctx.subjectId],
  );
  const rows = data?.students?.filter((x) => x.gpa != null) || [];
  const buckets = [
    ["Below 10", 0],
    ["10 – 12", 0],
    ["12 – 15", 0],
    ["15 – 20", 0],
  ];
  rows.forEach((x) => {
    const i = x.gpa < 10 ? 0 : x.gpa < 12 ? 1 : x.gpa < 15 ? 2 : 3;
    buckets[i][1]++;
  });
  return (
    <>
      <PageHead
        eyebrow="ANALYTICS"
        title="Class statistics"
        description="Explore performance based on completed, calculated results."
      />
      <ContextPickers {...ctx} />
      {error && <ErrorBox>{error}</ErrorBox>}
      <div className="stats-grid compact">
        <StatCard
          label="CLASS AVERAGE"
          value={data?.average == null ? "—" : `${data.average} / 20`}
          detail="Complete semester GPAs"
          icon={BarChart3}
        />
        <StatCard
          label="HIGHEST GPA"
          value={
            rows.length
              ? `${Math.max(...rows.map((x) => x.gpa)).toFixed(2)} / 20`
              : "—"
          }
          detail="Among complete results"
          icon={Activity}
          tone="blue"
        />
        <StatCard
          label="COMPLETE RECORDS"
          value={rows.length || 0}
          detail="Included in this analysis"
          icon={Users}
          tone="violet"
        />
      </div>
      <div className="dashboard-grid">
        <section className="panel chart-panel">
          <div className="panel-heading">
            <div>
              <h2>Grade distribution</h2>
              <p>Students by semester GPA band.</p>
            </div>
            <span className="soft-chip">{rows.length} students</span>
          </div>
          {rows.length ? (
            <div className="bar-chart">
              {buckets.map(([label, n], i) => (
                <div className="bar-column" key={label}>
                  <b>{n}</b>
                  <div className="bar-track">
                    <span
                      className={`bar-fill bf-${i}`}
                      style={{
                        height: `${Math.max(5, (n / rows.length) * 100)}%`,
                      }}
                    />
                  </div>
                  <small>{label}</small>
                </div>
              ))}
            </div>
          ) : (
            <Empty
              title="No complete grades yet"
              text="Complete student marks to see the class distribution."
            />
          )}
        </section>
        <section className="panel chart-panel">
          <div className="panel-heading">
            <div>
              <h2>Assessment averages</h2>
              <p>Exam totals calculated from complete mark pairs.</p>
            </div>
          </div>
          {data?.assessments?.length ? (
            <div className="assessment-bars">
              {data.assessments.map((a) => {
                const vals = rows
                  .map(
                    (s) =>
                      s.assessments.find((x) => x.assessment_id === a.id)
                        ?.exam_total,
                  )
                  .filter((x) => x != null);
                const avg = vals.length
                  ? vals.reduce((x, y) => x + y, 0) / vals.length
                  : 0;
                return (
                  <div className="assessment-bar-row" key={a.id}>
                    <span>{a.name}</span>
                    <div className="assessment-track">
                      <i style={{ width: `${(avg / 20) * 100}%` }} />
                    </div>
                    <b>{avg ? avg.toFixed(2) : "—"}</b>
                  </div>
                );
              })}
            </div>
          ) : (
            <Empty
              title="No assessments yet"
              text="Add assessments to compare results."
            />
          )}
        </section>
      </div>
      <div className="insight-note">
        <BarChart3 size={17} />
        <span>
          Statistics use complete active student records only. The grade
          distribution excludes pending results.
        </span>
      </div>
    </>
  );
}
function Assistant() {
  const ctx = AcademicContext();
  const { data } = useData(
    `/resources/results?class_id=${ctx.classId || 0}&semester_id=${ctx.sem || 0}${ctx.subjectId ? `&subject_id=${ctx.subjectId}` : ""}`,
    [ctx.classId, ctx.sem, ctx.subjectId],
  );
  const [question, Q] = useState("");
  const [answer, A] = useState("");
  const suggestions = [
    "What is the general performance of this class?",
    "Which assessment has the lowest average?",
    "How many students are still missing marks?",
  ];
  function ask(q) {
    Q(q);
    const rows = data?.students?.filter((x) => x.gpa != null) || [];
    const a = data?.assessments || [];
    if (!rows.length) {
      A(
        "I do not have enough complete assessment data to answer reliably yet. Enter and save marks for this semester, then try again.",
      );
      return;
    }
    const low = a
      .map((x) => ({
        name: x.name,
        avg: rows
          .map(
            (s) =>
              s.assessments.find((y) => y.assessment_id === x.id)?.exam_total,
          )
          .filter((v) => v != null),
      }))
      .map((x) => ({
        ...x,
        mean: x.avg.length
          ? x.avg.reduce((p, v) => p + v, 0) / x.avg.length
          : Infinity,
      }))
      .sort((x, y) => x.mean - y.mean)[0];
    A(
      q.toLowerCase().includes("lowest") && low && Number.isFinite(low.mean)
        ? `${low.name} has the lowest complete class exam average at ${low.mean.toFixed(2)}/20. The semester GPA average is ${data.average?.toFixed(2)}/20 across ${rows.length} students with complete marks.`
        : `The class average is ${data.average?.toFixed(2)}/20 across ${rows.length} students with complete marks. ${data.students.length - rows.length} students are pending because at least one assessment mark is missing. These are observations from the calculated class data.`,
    );
  }
  return (
    <>
      <PageHead
        eyebrow="ANALYTICS · OPTIONAL"
        title="AI performance assistant"
        description="Ask about class performance, based on calculated and aggregated results."
      />
      <ContextPickers {...ctx} />
      <div className="assistant-layout">
        <section className="panel assistant-card">
          <div className="assistant-top">
            <span className="assistant-mark">
              <Sparkles size={20} />
            </span>
            <span>
              <b>Class performance guide</b>
              <small>Grounded in calculated semester data</small>
            </span>
            <span className="local-tag">LOCAL ANALYSIS</span>
          </div>
          <div className="assistant-chat">
            {answer ? (
              <div className="assistant-answer">
                <span className="assistant-mark small">
                  <Sparkles size={15} />
                </span>
                <div>
                  <b>{question}</b>
                  <p>{answer}</p>
                  <small>
                    Generated from current class statistics · No personal
                    student identifiers used
                  </small>
                </div>
              </div>
            ) : (
              <div className="assistant-intro">
                <span className="assistant-mark">
                  <Sparkles size={20} />
                </span>
                <h2>What would you like to understand?</h2>
                <p>
                  Choose a prompt or ask a question about the selected class and
                  semester.
                </p>
              </div>
            )}
            <div className="suggestions">
              {suggestions.map((x) => (
                <button key={x} onClick={() => ask(x)}>
                  {x}
                  <ChevronRight size={15} />
                </button>
              ))}
            </div>
          </div>
          <form
            className="assistant-input"
            onSubmit={(e) => {
              e.preventDefault();
              if (question.trim()) ask(question);
            }}
          >
            <input
              value={question}
              onChange={(e) => Q(e.target.value)}
              placeholder="Ask a question about class performance…"
            />
            <Button>
              <Sparkles size={16} /> Ask
            </Button>
          </form>
        </section>
        <aside className="assistant-side">
          <div className="panel">
            <div className="panel-heading">
              <div>
                <h2>Data context</h2>
                <p>Included in this session.</p>
              </div>
            </div>
            <div className="context-line">
              <span>Class</span>
              <b>
                {ctx.classes.find((x) => String(x.id) === ctx.classId)?.name ||
                  "—"}
              </b>
            </div>
            <div className="context-line">
              <span>Semester</span>
              <b>
                {ctx.semesters.find((x) => String(x.id) === ctx.sem)?.name ||
                  "—"}
              </b>
            </div>
            <div className="context-line">
              <span>Complete records</span>
              <b>{data?.students?.filter((x) => x.gpa != null).length ?? 0}</b>
            </div>
          </div>
          <div className="privacy-card">
            <span className="privacy-symbol">⌂</span>
            <b>Privacy first</b>
            <p>
              Answers use aggregated grades and counts. No names, Massar codes
              or birth dates are shared with an external AI service.
            </p>
          </div>
        </aside>
      </div>
    </>
  );
}
function SettingsPage() {
  const t = JSON.parse(localStorage.getItem("sms_teacher") || "{}");
  return (
    <>
      <PageHead
        eyebrow="WORKSPACE"
        title="Settings"
        description="Account and application details for this local teacher workspace."
      />
      <div className="settings-grid">
        <section className="panel settings-card">
          <div className="panel-heading">
            <div>
              <h2>Teacher account</h2>
              <p>Workspace owner and sign-in identity.</p>
            </div>
            <span className="status active">LOCAL</span>
          </div>
          <div className="profile-line">
            <span className="profile-avatar">{(t.name || "T")[0]}</span>
            <span>
              <b>{t.name || "Teacher"}</b>
              <small>{t.email || "—"}</small>
            </span>
          </div>
          <div className="setting-row">
            <span>Authentication</span>
            <b>Protected teacher login</b>
          </div>
          <div className="setting-row">
            <span>Session storage</span>
            <b>Browser access token</b>
          </div>
        </section>
        <section className="panel settings-card">
          <div className="panel-heading">
            <div>
              <h2>Application</h2>
              <p>Core grading and storage configuration.</p>
            </div>
          </div>
          <div className="setting-row">
            <span>Database</span>
            <b>PostgreSQL</b>
          </div>
          <div className="setting-row">
            <span>Grade scale</span>
            <b>0–20</b>
          </div>
          <div className="setting-row">
            <span>Semester defaults</span>
            <b>Two semesters</b>
          </div>
          <div className="setting-row">
            <span>Incomplete marks</span>
            <b>Pending, excluded from average</b>
          </div>
        </section>
      </div>
      <div className="privacy-strip">
        <span className="privacy-symbol">ƒ</span>
        <div>
          <b>Official results are deterministic.</b>
          <span>
            Grade calculations run in FastAPI. The assistant cannot change
            scores or academic records.
          </span>
        </div>
      </div>
    </>
  );
}

export default App;
