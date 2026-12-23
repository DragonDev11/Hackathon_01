/* ============================================================
   Student Management System — Shared Runtime (Prototype)
   Handles: layout injection, RTL toggle, toasts, confirm dialog,
            grading formulas (SRS §3.5), auth stub.
   ============================================================ */

window.SMS = window.SMS || {};

/* ---------- Storage keys ---------- */
SMS.KEYS = {
  AUTH: "sms_demo_auth",
  RTL: "sms_demo_rtl"
};

/* ---------- Auth stub ---------- */
SMS.auth = {
  isLoggedIn() { return sessionStorage.getItem(SMS.KEYS.AUTH) === "1"; },
  login() { sessionStorage.setItem(SMS.KEYS.AUTH, "1"); },
  logout() { sessionStorage.removeItem(SMS.KEYS.AUTH); window.location.href = "login.html"; },
  require() {
    if (!this.isLoggedIn()) {
      window.location.href = "login.html";
      return false;
    }
    return true;
  }
};

/* ---------- RTL toggle ---------- */
SMS.rtl = {
  isOn() { return localStorage.getItem(SMS.KEYS.RTL) === "1"; },
  apply() {
    document.documentElement.setAttribute("dir", this.isOn() ? "rtl" : "ltr");
    document.documentElement.setAttribute("lang", this.isOn() ? "ar" : "en");
  },
  toggle() {
    const next = !this.isOn();
    localStorage.setItem(SMS.KEYS.RTL, next ? "1" : "0");
    this.apply();
    SMS.toast(next ? "RTL layout enabled" : "LTR layout enabled", "info");
    return next;
  }
};

/* ---------- Toasts ---------- */
SMS.toast = function (message, type = "info", duration = 3000) {
  let container = document.querySelector(".toast-container");
  if (!container) {
    container = document.createElement("div");
    container.className = "toast-container";
    document.body.appendChild(container);
  }
  const el = document.createElement("div");
  el.className = `toast ${type}`;
  el.textContent = message;
  container.appendChild(el);
  setTimeout(() => {
    el.style.opacity = "0";
    el.style.transition = "opacity 0.2s";
    setTimeout(() => el.remove(), 200);
  }, duration);
};

/* ---------- Confirm dialog ---------- */
SMS.confirm = function ({ title, message, confirmLabel = "Confirm", cancelLabel = "Cancel", danger = false }) {
  return new Promise((resolve) => {
    const overlay = document.createElement("div");
    overlay.className = "modal-overlay";
    overlay.innerHTML = `
      <div class="modal" role="dialog" aria-modal="true">
        <h3>${SMS.escape(title)}</h3>
        <p>${SMS.escape(message)}</p>
        <div class="modal-actions">
          <button class="btn btn-secondary" data-act="cancel">${SMS.escape(cancelLabel)}</button>
          <button class="btn ${danger ? "btn-danger" : "btn-primary"}" data-act="confirm">${SMS.escape(confirmLabel)}</button>
        </div>
      </div>`;
    document.body.appendChild(overlay);
    const close = (val) => { overlay.remove(); resolve(val); };
    overlay.querySelector('[data-act="cancel"]').onclick = () => close(false);
    overlay.querySelector('[data-act="confirm"]').onclick = () => close(true);
    overlay.addEventListener("click", (e) => { if (e.target === overlay) close(false); });
    document.addEventListener("keydown", function esc(e) {
      if (e.key === "Escape") { document.removeEventListener("keydown", esc); close(false); }
    });
  });
};

/* ---------- Escape helper ---------- */
SMS.escape = function (str) {
  if (str == null) return "";
  return String(str)
    .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;").replace(/'/g, "&#39;");
};

/* ---------- Grading formulas (SRS §3.5) ----------
   NOTE: This is the prototype's authoritative calculation mirror.
   In production this logic lives only in the FastAPI backend service. */

SMS.grading = {
  round2(n) { return Math.round((n + Number.EPSILON) * 100) / 100; },

  // ET = (OE + IE) / 2  → 0..20
  examTotal(official, integrated) {
    return this.round2((official + integrated) / 2);
  },

  // Normalized positive score: P = clamp(5 * score / max, 0, 5)
  normalizedPositive(score, max) {
    if (max <= 0) return 0; // edge-case rule (pending stakeholder confirmation)
    return this.round2(Math.max(0, Math.min(5, 5 * score / max)));
  },

  // Normalized inverted score: B/A/N = max(5 - 5*score/max, 0)
  normalizedInverted(score, max) {
    if (max <= 0) return 0; // edge-case rule (pending stakeholder confirmation)
    return this.round2(Math.max(0, 5 - 5 * score / max));
  },

  // IAT = P + B + A + N  → 0..20
  iat(studentIatRaw, classMax) {
    const P = this.normalizedPositive(studentIatRaw.participation, classMax.participation);
    const B = this.normalizedInverted(studentIatRaw.behavior, classMax.behavior);
    const A = this.normalizedInverted(studentIatRaw.absence, classMax.absence);
    const N = this.normalizedInverted(studentIatRaw.notebook, classMax.notebook);
    return { P, B, A, N, total: this.round2(P + B + A + N) };
  },

  // GPA = (2*IAT + ΣET) / (n + 1)
  gpa(iatTotal, examTotals) {
    const n = examTotals.length;
    const sumET = examTotals.reduce((a, b) => a + b, 0);
    return this.round2((2 * iatTotal + sumET) / (n + 1));
  },

  // Compute full result for one student given raw data + class maxima
  computeStudentResult(studentId, examIds, classMax) {
    const m = SMS.mock.marks[studentId];
    if (!m) return null;
    const examTotals = [];
    const examBreakdown = {};
    examIds.forEach((exId) => {
      const mk = m.exams[exId];
      if (mk) {
        const et = this.examTotal(mk.official, mk.integrated);
        examTotals.push(et);
        examBreakdown[exId] = { ...mk, et };
      }
    });
    const iat = this.iat(m.iatRaw, classMax);
    const gpa = examTotals.length ? this.gpa(iat.total, examTotals) : null;
    return { studentId, iat, examBreakdown, examTotals, gpa };
  },

  // Compute class maxima for IAT categories from all active students
  computeClassMax(classId) {
    const active = SMS.mock.students.filter(s => s.classId === classId && s.status === "active");
    const max = { participation: 0, behavior: 0, absence: 0, notebook: 0 };
    active.forEach((s) => {
      const m = SMS.mock.marks[s.id];
      if (!m || !m.iatRaw) return;
      max.participation = Math.max(max.participation, m.iatRaw.participation);
      max.behavior = Math.max(max.behavior, m.iatRaw.behavior);
      max.absence = Math.max(max.absence, m.iatRaw.absence);
      max.notebook = Math.max(max.notebook, m.iatRaw.notebook);
    });
    return max;
  }
};

/* ---------- Sidebar definition ---------- */
SMS.sidebar = [
  { group: "General", items: [
    { href: "dashboard.html", label: "Dashboard", icon: "▦" }
  ]},
  { group: "Academic Management", items: [
    { href: "classes.html", label: "My Classes", icon: "▤" },
    { href: "students.html", label: "Students", icon: "◉" },
    { href: "assessments.html", label: "Assessments", icon: "◈" },
    { href: "marks-entry.html", label: "Marks Entry", icon: "✎" }
  ]},
  { group: "Data", items: [
    { href: "import.html", label: "Excel Import", icon: "⬆" },
    { href: "results-export.html", label: "Results & Export", icon: "⬇" }
  ]},
  { group: "Analytics", items: [
    { href: "ai-assistant.html", label: "AI Assistant", icon: "✦" }
  ]},
  { group: "Account", items: [
    { href: "settings.html", label: "Settings", icon: "⚙" }
  ]}
];

/* ---------- Layout builder ---------- */
SMS.renderShell = function ({ activeHref, title, subtitle, breadcrumbs = [], contextHtml = "" }) {
  const sidebarHtml = SMS.sidebar.map((g) => `
    <div class="sidebar-group">
      <div class="sidebar-group-title">${SMS.escape(g.group)}</div>
      ${g.items.map((it) => `
        <a class="sidebar-link ${it.href === activeHref ? "active" : ""}" href="${it.href}">
          <span class="icon">${it.icon}</span>
          <span>${SMS.escape(it.label)}</span>
        </a>`).join("")}
    </div>`).join("");

  const crumbHtml = breadcrumbs.length ? `
    <div class="breadcrumbs">
      ${breadcrumbs.map((b, i) => {
        const sep = i < breadcrumbs.length - 1 ? " / " : "";
        return b.href
          ? `<a href="${b.href}">${SMS.escape(b.label)}</a>${sep}`
          : `<span>${SMS.escape(b.label)}</span>${sep}`;
      }).join("")}
    </div>` : "";

  const shell = `
    <div class="app-shell">
      <aside class="sidebar" id="sidebar">${sidebarHtml}</aside>
      <div class="main-area">
        <header class="topbar">
          <button class="btn-icon" id="mobile-menu-btn" style="display:none" aria-label="Menu">☰</button>
          <div class="topbar-context">
            ${contextHtml || `<span>Academic year <strong>${SMS.escape(SMS.mock.academicYear)}</strong></span>`}
          </div>
          <div class="topbar-spacer"></div>
          <button class="topbar-btn" id="rtl-toggle" title="Toggle RTL layout">⇄ RTL</button>
          <button class="topbar-btn" id="logout-btn" title="Logout">⏻ Logout</button>
        </header>
        <main class="page-content">
          ${crumbHtml}
          <div class="page-header">
            <h1>${SMS.escape(title)}</h1>
            ${subtitle ? `<p>${SMS.escape(subtitle)}</p>` : ""}
          </div>
          <div id="page-root"></div>
        </main>
      </div>
    </div>`;

  document.body.innerHTML = shell;

  // Wire interactions
  document.getElementById("rtl-toggle").onclick = () => SMS.rtl.toggle();
  document.getElementById("logout-btn").onclick = async () => {
    const ok = await SMS.confirm({
      title: "Log out?",
      message: "You will be returned to the login screen.",
      confirmLabel: "Log out"
    });
    if (ok) SMS.auth.logout();
  };
  const mm = document.getElementById("mobile-menu-btn");
  if (mm) mm.onclick = () => document.getElementById("sidebar").classList.toggle("open");

  SMS.rtl.apply();
};

/* ---------- Init on DOM ready ---------- */
document.addEventListener("DOMContentLoaded", () => {
  SMS.rtl.apply();
});