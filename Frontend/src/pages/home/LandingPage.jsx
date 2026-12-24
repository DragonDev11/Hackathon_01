import { useState, useEffect, useRef } from "react";
import { Link } from "react-router-dom";
import {
  ArrowRight,
  ChevronDown,
  Copy,
  Check,
  Download,
  Menu,
  X,
  Table2,
  Layers,
  FileSpreadsheet,
  Sparkles,
  Sun,
  Moon,
  Upload,
  Calculator,
  ArrowUpRight,
} from "lucide-react";
import { useAuth } from "../../context/AuthContext";
import { useTheme } from "../../context/ThemeContext";
import {
  RELEASE_INFO,
  DOWNLOAD_TARGETS,
  detectOsId,
  getDownloadTargetById,
} from "../../config/downloads";
import "../../styles/ledger-motion.css";

function NoqtaEmblem({ size = 28 }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 32 32"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className="shrink-0"
      aria-hidden="true"
    >
      <rect
        x="3"
        y="3"
        width="26"
        height="26"
        stroke="currentColor"
        strokeWidth="1.5"
      />
      <line x1="3" y1="3" x2="29" y2="29" stroke="currentColor" strokeWidth="1" />
      <line x1="29" y1="3" x2="3" y2="29" stroke="currentColor" strokeWidth="1" />
      <rect
        x="10"
        y="10"
        width="12"
        height="12"
        fill="var(--bg-surface)"
        stroke="currentColor"
        strokeWidth="1.5"
      />
      <rect x="14" y="14" width="4" height="4" fill="currentColor" />
    </svg>
  );
}

const PREVIEW_ROWS = [
  {
    id: "M138492014",
    arName: "سلمى بنعلي",
    latinName: "Benali Salma",
    oe: "17.50",
    ie: "18.00",
    act: "18.50",
    et: "17.75",
    gpa: "18.13",
    remarkFr: "Excellent niveau, participation constante et rigueur exemplaire.",
    remarkAr: "مستوى ممتاز ومشاركة منتظمة، واصل على هذا النهج.",
    remarkDarija: "Moustawa mumtaz, mcharaka dyalha dima f l-qimma.",
  },
  {
    id: "R142058371",
    arName: "يوسف العمراني",
    latinName: "El Amrani Youssef",
    oe: "14.00",
    ie: "15.50",
    act: "15.00",
    et: "14.75",
    gpa: "14.88",
    remarkFr: "Travail sérieux. Peut encore progresser sur les exercices de synthèse.",
    remarkAr: "عمل جاد، يمكنه تطوير أدائه أكثر في تمارين التركيب.",
    remarkDarija: "Khdam mzian, ila zed chwiya f t-tamarin ghadi ywsel l 16+.",
  },
  {
    id: "G139774502",
    arName: "كنزة التازي",
    latinName: "Tazi Kenza",
    oe: "08.50",
    ie: "09.00",
    act: "12.00",
    et: "08.75",
    gpa: "10.38",
    remarkFr: "Baisse notable en écrit malgré des activités correctes. Suivi conseillé.",
    remarkAr: "تراجع في الفروض الكتابية رغم مجهود جيد في الأنشطة.",
    remarkDarija: "Traj3at f l-exam walakin l-activities mzianin, khassha da3m.",
  },
  {
    id: "J145120884",
    arName: "أمين الإدريسي",
    latinName: "Idrissi Amine",
    oe: "12.50",
    ie: "13.00",
    act: "14.00",
    et: "12.75",
    gpa: "13.38",
    remarkFr: "Résultats réguliers et comportement positif en classe.",
    remarkAr: "نتائج مستقرة وسلوك إيجابي داخل القسم.",
    remarkDarija: "Nata2ij mstabra w solouk zwin f l-qism.",
  },
  {
    id: "D140883219",
    arName: "هبة برادة",
    latinName: "Berrada Hiba",
    oe: "16.00",
    ie: "15.00",
    act: "17.00",
    et: "15.50",
    gpa: "16.25",
    remarkFr: "Très bonne maîtrise du programme, esprit d'analyse remarquable.",
    remarkAr: "تحكم جيد جداً في المقرر وقدرة متميزة على التحليل.",
    remarkDarija: "Fehma l-barnamaj mzian, 3ndha qodra zwinna f t-ta7lil.",
  },
];

const SPEC_STRIP = [
  { code: "01", value: "0ms Local Lag", detail: "Instant recalculation" },
  { code: "02", value: "Massar .xlsx Native", detail: "Import & NotesCC export" },
  { code: "03", value: "Multi-Year Isolation", detail: "Strict year scoping" },
  { code: "04", value: "RTL / LTR Ready", detail: "Arabic & Latin ledgers" },
];

const CORE_FEATURES = [
  {
    index: "01",
    title: "Interactive Gradebook",
    tag: "EXAMS + ACTIVITIES",
    Icon: Table2,
    description:
      "Inline numeric cells for weighted exams, sub-exams, and normalized integrated activities. Direct and inverse scoring clamp strictly to the /20 scale.",
    meta: "TABULAR /20 ENGINE",
  },
  {
    index: "02",
    title: "Multi-Year & Semester Scoping",
    tag: "ZERO CROSS-LEAKAGE",
    Icon: Layers,
    description:
      "Classes, students, assessments, and statistics remain strictly isolated per school year. Switch from 2025/2026 to 2026/2027 without risking overwrites.",
    meta: "PER-YEAR PARTITION",
  },
  {
    index: "03",
    title: "Massar Import / Export",
    tag: ".XLSX NATIVE",
    Icon: FileSpreadsheet,
    description:
      "Parse official Massar rosters with duplicate detection and range checks before saving. Export clean, upload-ready export_notesCC_*.xlsx sheets in one click.",
    meta: "VALIDATED PARSER",
  },
  {
    index: "04",
    title: "Scoped AI Remarks",
    tag: "FR / AR / DARIJA",
    Icon: Sparkles,
    description:
      "Draft concise pedagogical comments and spot at-risk students using read-only context strictly bounded to the active class, semester, and school year.",
    meta: "READ-ONLY SNAPSHOT",
  },
];

const WORKFLOW_STEPS = [
  {
    step: "01",
    label: "IMPORT",
    Icon: Upload,
    title: "Load Massar roster",
    description:
      "Drop your ListEleve*.xlsx file. Preview parsed classes, Massar codes, and duplicate flags before committing.",
  },
  {
    step: "02",
    label: "GRADE",
    Icon: Calculator,
    title: "Record & normalize marks",
    description:
      "Configure semester, exam, and activity weights once. Edit scores in the dense grid with instant /20 totals.",
  },
  {
    step: "03",
    label: "EXPORT",
    Icon: ArrowUpRight,
    title: "Generate NotesCC sheet",
    description:
      "Export a validated Massar-compatible .xlsx workbook and draft report-card remarks in French, Arabic, or Darija.",
  },
];

function useScrollReveal() {
  useEffect(() => {
    const nodes = Array.from(
      document.querySelectorAll(".ledger-scroll, .ledger-scroll-line"),
    );
    if (!nodes.length) return undefined;

    const prefersReduced =
      typeof window !== "undefined" &&
      window.matchMedia &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    if (prefersReduced || typeof IntersectionObserver === "undefined") {
      nodes.forEach((n) => n.setAttribute("data-visible", "true"));
      return undefined;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.setAttribute("data-visible", "true");
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.12, rootMargin: "0px 0px -32px 0px" },
    );

    nodes.forEach((n) => observer.observe(n));
    return () => observer.disconnect();
  }, []);
}

export default function LandingPage() {
  const { isAuthenticated } = useAuth() || {};
  const { isDark, toggleTheme } = useTheme();

  const [detectedOs] = useState(() => detectOsId());
  const [selectedOs, setSelectedOs] = useState(() => detectOsId());
  const [osMenuOpen, setOsMenuOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [activeRowId, setActiveRowId] = useState(PREVIEW_ROWS[0].id);
  const [remarkLang, setRemarkLang] = useState("fr");
  const [copiedId, setCopiedId] = useState(null);

  const osDropdownRef = useRef(null);

  useScrollReveal();

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (
        osDropdownRef.current &&
        !osDropdownRef.current.contains(event.target)
      ) {
        setOsMenuOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const primaryTarget = getDownloadTargetById(selectedOs);
  const activeRow =
    PREVIEW_ROWS.find((r) => r.id === activeRowId) || PREVIEW_ROWS[0];
  const webAppPath = isAuthenticated ? "/dashboard" : "/login";

  const handleCopyChecksum = async (target) => {
    try {
      await navigator.clipboard.writeText(target.sha256);
    } catch {
      const textarea = document.createElement("textarea");
      textarea.value = target.sha256;
      textarea.style.position = "fixed";
      textarea.style.opacity = "0";
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand("copy");
      textarea.remove();
    }
    setCopiedId(target.id);
    window.setTimeout(() => {
      setCopiedId((prev) => (prev === target.id ? null : prev));
    }, 1800);
  };

  const activeRemark =
    remarkLang === "ar"
      ? activeRow.remarkAr
      : remarkLang === "darija"
        ? activeRow.remarkDarija
        : activeRow.remarkFr;

  return (
    <div className="min-h-screen bg-canvas text-ink font-body antialiased flex flex-col">
      {/* 1. STICKY TOP NAVIGATION BAR */}
      <header className="sticky top-0 z-40 bg-surface border-b border-border-strong">
        <div className="max-w-7xl mx-auto px-5 sm:px-8 h-16 flex items-center justify-between gap-4">
          <Link
            to="/"
            className="inline-flex items-center gap-2.5 shrink-0 text-ink focus-visible:outline-1 focus-visible:outline-border-strong"
          >
            <NoqtaEmblem size={28} />
            <span className="font-headline text-lg font-bold tracking-tight">
              Noqta
            </span>
            <span className="font-mono text-[11px] font-medium tabular-nums border border-hairline bg-rail px-1.5 py-0.5 text-muted">
              {RELEASE_INFO.shortVersion}
            </span>
          </Link>

          <nav
            aria-label="Primary"
            className="hidden md:flex items-center gap-7"
          >
            <a
              href="#features"
              className="text-xs font-semibold uppercase tracking-[0.08em] text-muted hover:text-ink transition-colors"
            >
              Features
            </a>
            <a
              href="#workflow"
              className="text-xs font-semibold uppercase tracking-[0.08em] text-muted hover:text-ink transition-colors"
            >
              Workflow
            </a>
            <a
              href="#download"
              className="text-xs font-semibold uppercase tracking-[0.08em] text-muted hover:text-ink transition-colors"
            >
              Download
            </a>
          </nav>

          <div className="hidden md:flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={toggleTheme}
              aria-label={isDark ? "Switch to light mode" : "Switch to dark mode"}
              className="inline-flex items-center gap-1.5 h-9 px-3 border border-hairline bg-surface text-ink text-[11px] font-mono font-semibold uppercase tracking-[0.06em] hover:border-border-strong transition-colors cursor-pointer"
            >
              {isDark ? (
                <Sun className="w-3.5 h-3.5" strokeWidth={1.75} aria-hidden="true" />
              ) : (
                <Moon className="w-3.5 h-3.5" strokeWidth={1.75} aria-hidden="true" />
              )}
              <span>{isDark ? "LIGHT" : "DARK"}</span>
            </button>

            <Link
              to={webAppPath}
              className="inline-flex items-center justify-center h-9 px-3.5 border border-border-strong bg-surface text-ink text-xs font-semibold hover:bg-subtle transition-colors"
            >
              {isAuthenticated ? "Dashboard" : "Open Web App"}
            </Link>

            <a
              href="#download"
              className="ledger-btn inline-flex items-center justify-center gap-1.5 h-9 px-4 border border-[var(--btn-primary-bg)] bg-[var(--btn-primary-bg)] text-[var(--btn-primary-ink)] text-xs font-semibold hover:bg-surface hover:text-ink hover:border-border-strong transition-colors"
            >
              <Download className="w-3.5 h-3.5" strokeWidth={1.75} aria-hidden="true" />
              <span>Download</span>
            </a>
          </div>

          <div className="flex md:hidden items-center gap-2">
            <button
              type="button"
              onClick={toggleTheme}
              aria-label={isDark ? "Switch to light mode" : "Switch to dark mode"}
              className="inline-flex items-center justify-center w-9 h-9 border border-hairline bg-surface text-ink hover:border-border-strong transition-colors"
            >
              {isDark ? (
                <Sun className="w-4 h-4" strokeWidth={1.75} aria-hidden="true" />
              ) : (
                <Moon className="w-4 h-4" strokeWidth={1.75} aria-hidden="true" />
              )}
            </button>
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open navigation menu"
              aria-expanded={mobileMenuOpen}
              className="inline-flex items-center justify-center w-9 h-9 border border-border-strong bg-surface text-ink"
            >
              <Menu className="w-4 h-4" strokeWidth={1.75} aria-hidden="true" />
            </button>
          </div>
        </div>
      </header>

      {/* MOBILE DRAWER */}
      {mobileMenuOpen && (
        <div
          className="fixed inset-0 z-50 md:hidden flex justify-end"
          role="dialog"
          aria-modal="true"
          aria-label="Mobile navigation"
        >
          <button
            type="button"
            aria-label="Close navigation menu"
            onClick={() => setMobileMenuOpen(false)}
            className="flex-1 bg-[var(--ink-primary)]/40 cursor-pointer"
          />
          <aside className="w-72 max-w-[85vw] h-full bg-surface border-l border-border-strong flex flex-col justify-between p-5">
            <div className="flex flex-col gap-6">
              <div className="flex items-center justify-between pb-4 border-b border-hairline">
                <div className="inline-flex items-center gap-2">
                  <NoqtaEmblem size={24} />
                  <span className="font-headline font-bold text-base">Noqta</span>
                  <span className="font-mono text-[10px] border border-hairline px-1.5 py-0.5 text-muted">
                    {RELEASE_INFO.shortVersion}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setMobileMenuOpen(false)}
                  aria-label="Close menu"
                  className="w-8 h-8 inline-flex items-center justify-center border border-hairline text-ink hover:border-border-strong"
                >
                  <X className="w-4 h-4" strokeWidth={1.75} />
                </button>
              </div>
              <nav className="flex flex-col border-t border-hairline">
                {[
                  { label: "Features", href: "#features" },
                  { label: "Workflow", href: "#workflow" },
                  { label: "Download", href: "#download" },
                ].map((item) => (
                  <a
                    key={item.href}
                    href={item.href}
                    onClick={() => setMobileMenuOpen(false)}
                    className="py-3 border-b border-hairline text-xs font-semibold uppercase tracking-[0.08em] text-ink hover:bg-rail px-2 transition-colors"
                  >
                    {item.label}
                  </a>
                ))}
              </nav>
            </div>
            <div className="flex flex-col gap-2 pt-4 border-t border-hairline">
              <Link
                to={webAppPath}
                onClick={() => setMobileMenuOpen(false)}
                className="w-full h-10 inline-flex items-center justify-center border border-border-strong bg-surface text-ink text-xs font-semibold hover:bg-subtle transition-colors"
              >
                {isAuthenticated ? "Dashboard" : "Open Web App"}
              </Link>
              <a
                href="#download"
                onClick={() => setMobileMenuOpen(false)}
                className="w-full h-10 inline-flex items-center justify-center gap-2 border border-[var(--btn-primary-bg)] bg-[var(--btn-primary-bg)] text-[var(--btn-primary-ink)] text-xs font-semibold"
              >
                <Download className="w-3.5 h-3.5" strokeWidth={1.75} />
                <span>Download Desktop</span>
              </a>
            </div>
          </aside>
        </div>
      )}

      <main className="flex-1 flex flex-col">
        {/* 2. HERO SECTION */}
        <section
          aria-label="Noqta introduction"
          className="relative bg-surface overflow-x-clip"
        >
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-geometric-grid pointer-events-none"
          />

          <div className="relative z-10 max-w-7xl mx-auto px-5 sm:px-8 py-14 lg:py-20 grid grid-cols-1 lg:grid-cols-[48%_52%] gap-10 lg:gap-12 items-start">
            {/* Left Copy & CTA */}
            <div className="flex flex-col items-start gap-6">
              <div
                className="ledger-enter inline-flex items-center gap-2 border border-border-strong bg-surface px-3 py-1.5"
                style={{ "--delay": "20ms" }}
              >
                <span className="inline-block w-1.5 h-1.5 bg-ink" aria-hidden="true" />
                <span className="font-mono text-[10px] sm:text-[11px] font-semibold uppercase tracking-[0.1em] text-ink">
                  Moroccan Teacher Grading Ledger · Massar-Compatible
                </span>
              </div>

              <h1 className="font-headline text-4xl sm:text-5xl xl:text-[56px] font-bold tracking-[-0.03em] leading-[1.04] text-ink">
                <span
                  className="ledger-enter block"
                  style={{ "--delay": "80ms" }}
                >
                  Precision grading.
                </span>
                <span
                  className="ledger-enter block text-muted"
                  style={{ "--delay": "150ms" }}
                >
                  Zero visual noise.
                </span>
              </h1>

              <p
                className="ledger-enter text-base text-muted leading-relaxed max-w-xl"
                style={{ "--delay": "220ms" }}
              >
                Strict multi-year isolation, weighted semesters, native Massar{" "}
                <span className="font-mono text-sm text-ink">.xlsx</span>{" "}
                import/export, and scoped AI remarks—built inside a fast,
                high-contrast ledger.
              </p>

              {/* CTA Cluster */}
              <div
                className="ledger-enter flex flex-wrap items-center gap-3 pt-1 w-full sm:w-auto"
                style={{ "--delay": "290ms" }}
              >
                <div
                  className="relative inline-flex w-full sm:w-auto"
                  ref={osDropdownRef}
                >
                  <a
                    href={primaryTarget.url}
                    download={primaryTarget.filename}
                    className="ledger-btn flex-1 sm:flex-initial inline-flex items-center justify-center gap-2 h-11 px-5 border border-[var(--btn-primary-bg)] bg-[var(--btn-primary-bg)] text-[var(--btn-primary-ink)] text-xs font-semibold uppercase tracking-[0.06em] hover:bg-surface hover:text-ink hover:border-border-strong transition-colors"
                  >
                    <Download
                      className="w-4 h-4 shrink-0"
                      strokeWidth={1.75}
                      aria-hidden="true"
                    />
                    <span>Download for {primaryTarget.os}</span>
                    <span className="font-mono text-[11px] opacity-80">
                      {primaryTarget.shortExt}
                    </span>
                  </a>
                  <button
                    type="button"
                    onClick={() => setOsMenuOpen((prev) => !prev)}
                    aria-label="Choose desktop operating system"
                    aria-expanded={osMenuOpen}
                    className="inline-flex items-center justify-center w-11 h-11 border-y border-r border-[var(--btn-primary-bg)] bg-[var(--btn-primary-bg)] text-[var(--btn-primary-ink)] hover:bg-surface hover:text-ink hover:border-border-strong transition-colors cursor-pointer"
                  >
                    <ChevronDown
                      className={`w-4 h-4 transition-transform ${
                        osMenuOpen ? "rotate-180" : ""
                      }`}
                      strokeWidth={1.75}
                      aria-hidden="true"
                    />
                  </button>

                  {osMenuOpen && (
                    <div
                      role="menu"
                      aria-label="Select platform"
                      className="absolute left-0 top-full mt-1 w-full min-w-[260px] bg-surface border border-border-strong z-30"
                    >
                      {DOWNLOAD_TARGETS.map((target) => {
                        const isSelected = target.id === selectedOs;
                        const isDetected = target.id === detectedOs;
                        return (
                          <button
                            key={target.id}
                            type="button"
                            role="menuitem"
                            onClick={() => {
                              setSelectedOs(target.id);
                              setOsMenuOpen(false);
                            }}
                            className={`w-full px-3.5 py-2.5 flex items-center justify-between gap-3 text-left border-b last:border-b-0 border-hairline text-xs transition-colors cursor-pointer ${
                              isSelected
                                ? "bg-[var(--btn-primary-bg)] text-[var(--btn-primary-ink)]"
                                : "bg-surface text-ink hover:bg-rail"
                            }`}
                          >
                            <span className="flex flex-col">
                              <span className="font-semibold">
                                {target.label}
                              </span>
                              <span
                                className={`font-mono text-[10px] ${
                                  isSelected ? "opacity-80" : "text-muted"
                                }`}
                              >
                                {target.arch}
                              </span>
                            </span>
                            <span className="font-mono text-[10px] tabular-nums shrink-0">
                              {isDetected ? "DETECTED" : target.size}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>

                <Link
                  to={webAppPath}
                  className="ledger-btn w-full sm:w-auto inline-flex items-center justify-center gap-2 h-11 px-5 border border-border-strong bg-surface text-ink text-xs font-semibold uppercase tracking-[0.06em] hover:bg-[var(--btn-primary-bg)] hover:text-[var(--btn-primary-ink)] transition-colors"
                >
                  <span>{isAuthenticated ? "Open Dashboard" : "Launch Web App"}</span>
                  <ArrowRight
                    className="ledger-arrow w-4 h-4"
                    strokeWidth={1.75}
                    aria-hidden="true"
                  />
                </Link>
              </div>

              {/* Meta line */}
              <div
                className="ledger-enter flex flex-wrap items-center gap-x-4 gap-y-1 font-mono text-[11px] tabular-nums text-muted pt-1"
                style={{ "--delay": "340ms" }}
              >
                <span>RELEASE {RELEASE_INFO.version}</span>
                <span aria-hidden="true">/</span>
                <span>BUILD {RELEASE_INFO.buildDate}</span>
                <span aria-hidden="true">/</span>
                <span>{RELEASE_INFO.schoolYear}</span>
              </div>
            </div>

            {/* Right Column: Interactive Sharp-Bordered Gradebook Ledger Preview */}
            <div className="relative bg-surface border border-border-strong">
              {/* Animated top accent rule */}
              <div
                aria-hidden="true"
                className="ledger-draw-x h-[2px] w-full bg-ink"
                style={{ "--delay": "120ms" }}
              />

              {/* Preview Window Bar */}
              <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5 border-b border-border-strong bg-rail">
                <div className="inline-flex items-center gap-2 font-mono text-[11px] text-ink tabular-nums">
                  <Table2 className="w-3.5 h-3.5" strokeWidth={1.75} aria-hidden="true" />
                  <span className="font-semibold">LEDGER / 3APIC-1</span>
                  <span className="text-muted">·</span>
                  <span className="text-muted">{RELEASE_INFO.schoolYear} · S1</span>
                </div>
                <div className="inline-flex items-center gap-2 font-mono text-[10px] uppercase tracking-[0.08em] text-muted">
                  <span className="border border-hairline bg-surface px-1.5 py-0.5 text-ink">
                    WEIGHTS 50/50
                  </span>
                  <span>HOVER ROW</span>
                </div>
              </div>

              {/* Preview Table */}
              <div className="overflow-x-auto">
                <table className="w-full border-collapse text-left">
                  <thead>
                    <tr className="border-b border-hairline bg-surface font-mono text-[10px] uppercase tracking-[0.08em] text-muted">
                      <th className="py-2 pl-4 pr-2 font-semibold border-r border-hairline">
                        Massar ID
                      </th>
                      <th className="py-2 px-3 font-semibold border-r border-hairline text-right" dir="rtl">
                        التلميذ
                      </th>
                      <th className="py-2 px-2.5 font-semibold border-r border-hairline text-right">
                        OE
                      </th>
                      <th className="py-2 px-2.5 font-semibold border-r border-hairline text-right">
                        IE
                      </th>
                      <th className="py-2 px-2.5 font-semibold border-r border-hairline text-right">
                        ACT
                      </th>
                      <th className="py-2 pl-2.5 pr-4 font-semibold text-right text-ink">
                        ET
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {PREVIEW_ROWS.map((row, idx) => {
                      const isActive = row.id === activeRowId;
                      return (
                        <tr
                          key={row.id}
                          tabIndex={0}
                          data-active={isActive ? "true" : "false"}
                          onMouseEnter={() => setActiveRowId(row.id)}
                          onFocus={() => setActiveRowId(row.id)}
                          onClick={() => setActiveRowId(row.id)}
                          className="ledger-enter ledger-row border-b border-hairline cursor-pointer focus:outline-none"
                          style={{ "--delay": `${180 + idx * 55}ms` }}
                        >
                          <td
                            dir="ltr"
                            className="py-2.5 pl-4 pr-2 font-mono text-[11px] tabular-nums text-muted border-r border-hairline whitespace-nowrap"
                          >
                            {row.id}
                          </td>
                          <td
                            dir="rtl"
                            className="py-2.5 px-3 text-sm font-medium text-ink border-r border-hairline text-right whitespace-nowrap"
                          >
                            {row.arName}
                          </td>
                          <td className="py-2.5 px-2.5 font-mono text-xs tabular-nums text-muted border-r border-hairline text-right">
                            {row.oe}
                          </td>
                          <td className="py-2.5 px-2.5 font-mono text-xs tabular-nums text-muted border-r border-hairline text-right">
                            {row.ie}
                          </td>
                          <td className="py-2.5 px-2.5 font-mono text-xs tabular-nums text-muted border-r border-hairline text-right">
                            {row.act}
                          </td>
                          <td className="ledger-et-cell py-2.5 pl-2.5 pr-4 font-mono text-xs font-bold tabular-nums text-ink text-right whitespace-nowrap">
                            {row.et}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              {/* Interactive Inspector Footer */}
              <div className="bg-rail p-4 flex flex-col gap-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="inline-flex items-center gap-2 font-mono text-[11px] tabular-nums">
                    <span className="font-semibold text-ink">
                      {activeRow.latinName}
                    </span>
                    <span className="text-muted">·</span>
                    <span className="text-muted">GPA {activeRow.gpa}/20</span>
                  </div>
                  <div
                    className="inline-flex border border-border-strong bg-surface"
                    role="group"
                    aria-label="Remark language"
                  >
                    {[
                      { id: "fr", label: "FR" },
                      { id: "ar", label: "AR" },
                      { id: "darija", label: "DARIJA" },
                    ].map((lang) => (
                      <button
                        key={lang.id}
                        type="button"
                        onClick={() => setRemarkLang(lang.id)}
                        className={`px-2 py-0.5 font-mono text-[10px] font-semibold border-r last:border-r-0 border-border-strong transition-colors cursor-pointer ${
                          remarkLang === lang.id
                            ? "bg-[var(--btn-primary-bg)] text-[var(--btn-primary-ink)]"
                            : "bg-surface text-muted hover:text-ink"
                        }`}
                      >
                        {lang.label}
                      </button>
                    ))}
                  </div>
                </div>
                <p
                  dir={remarkLang === "ar" ? "rtl" : "ltr"}
                  className={`text-xs text-ink leading-relaxed border-l-2 border-border-strong pl-3 ${
                    remarkLang === "ar" ? "border-l-0 border-r-2 pr-3 pl-0 text-right" : ""
                  }`}
                >
                  {activeRemark}
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* 3. INLINE TELEMETRY / SPEC STRIP */}
        <section
          aria-label="System specifications"
          className="bg-surface border-t border-b border-border-strong"
        >
          <div className="max-w-7xl mx-auto grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4">
            {SPEC_STRIP.map((item, idx) => (
              <div
                key={item.code}
                className="ledger-scroll px-5 sm:px-6 py-4 flex items-center justify-between gap-3 border-b sm:border-b-0 lg:border-b-0 border-hairline sm:odd:border-r lg:border-r lg:last:border-r-0"
                style={{ "--delay": `${idx * 50}ms` }}
              >
                <div className="flex flex-col gap-0.5">
                  <span className="font-headline text-sm font-bold text-ink tracking-tight tabular-nums">
                    {item.value}
                  </span>
                  <span className="text-[11px] text-muted">{item.detail}</span>
                </div>
                <span className="font-mono text-[10px] text-muted tabular-nums">
                  [{item.code}]
                </span>
              </div>
            ))}
          </div>
        </section>

        {/* 4. CORE FEATURES — COLLAPSED 1px BORDER GRID */}
        <section id="features" className="bg-canvas py-16 lg:py-20">
          <div className="max-w-7xl mx-auto px-5 sm:px-8 flex flex-col gap-8">
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
              <div className="flex flex-col gap-2">
                <span className="font-mono text-[11px] font-semibold uppercase tracking-[0.1em] text-muted">
                  Core Architecture / 04 Modules
                </span>
                <h2 className="font-headline text-3xl sm:text-4xl font-bold tracking-[-0.025em] text-ink">
                  Built like a precision ledger.
                </h2>
              </div>
              <p className="text-sm text-muted max-w-md">
                Every workflow removes spreadsheet friction without adding
                visual clutter or hidden state.
              </p>
            </div>

            <div
              aria-hidden="true"
              className="ledger-scroll-line h-[1px] w-full bg-border-strong"
            />

            {/* Collapsed 2x2 border grid (shared 1px hairlines, zero gaps) */}
            <div className="grid grid-cols-1 md:grid-cols-2 border-t border-l border-border-strong bg-surface">
              {CORE_FEATURES.map((feature, idx) => {
                const FeatureIcon = feature.Icon;
                return (
                  <article
                    key={feature.index}
                    className="ledger-scroll border-r border-b border-border-strong p-6 sm:p-8 flex flex-col justify-between gap-6 hover:bg-rail transition-colors"
                    style={{ "--delay": `${idx * 60}ms` }}
                  >
                    <div className="flex flex-col gap-4">
                      <div className="flex items-center justify-between gap-3">
                        <span className="inline-flex items-center gap-2 font-mono text-[11px] font-semibold tabular-nums text-ink">
                          <span className="border border-border-strong px-1.5 py-0.5 bg-surface">
                            {feature.index}
                          </span>
                          <span className="text-muted">{feature.tag}</span>
                        </span>
                        <span className="w-9 h-9 border border-border-strong bg-surface inline-flex items-center justify-center text-ink">
                          <FeatureIcon className="w-4 h-4" strokeWidth={1.75} aria-hidden="true" />
                        </span>
                      </div>

                      <h3 className="font-headline text-xl font-bold tracking-tight text-ink">
                        {feature.title}
                      </h3>

                      <p className="text-sm text-muted leading-relaxed">
                        {feature.description}
                      </p>
                    </div>

                    <div className="pt-4 border-t border-hairline flex items-center justify-between font-mono text-[10px] uppercase tracking-[0.08em] text-muted">
                      <span>{feature.meta}</span>
                      <span className="text-ink">ACTIVE</span>
                    </div>
                  </article>
                );
              })}
            </div>
          </div>
        </section>

        {/* 5. WORKFLOW STRIP */}
        <section
          id="workflow"
          className="bg-surface border-t border-border-strong py-16 lg:py-20"
        >
          <div className="max-w-7xl mx-auto px-5 sm:px-8 flex flex-col gap-8">
            <div className="flex flex-col gap-2">
              <span className="font-mono text-[11px] font-semibold uppercase tracking-[0.1em] text-muted">
                Workflow / 03 Steps
              </span>
              <h2 className="font-headline text-3xl sm:text-4xl font-bold tracking-[-0.025em] text-ink">
                From Massar file to final marks.
              </h2>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 border-t border-l border-border-strong bg-surface">
              {WORKFLOW_STEPS.map((item, idx) => {
                const StepIcon = item.Icon;
                return (
                  <div
                    key={item.step}
                    className="ledger-scroll border-r border-b border-border-strong p-6 flex flex-col gap-4"
                    style={{ "--delay": `${idx * 70}ms` }}
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-mono text-xs font-bold tabular-nums text-ink">
                        {item.step} / {item.label}
                      </span>
                      <StepIcon className="w-4 h-4 text-ink" strokeWidth={1.75} aria-hidden="true" />
                    </div>
                    <h3 className="font-headline text-lg font-bold text-ink">
                      {item.title}
                    </h3>
                    <p className="text-sm text-muted leading-relaxed">
                      {item.description}
                    </p>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* 6. INVERTED HIGH-CONTRAST DOWNLOAD SECTION */}
        <section
          id="download"
          aria-label="Download Noqta Desktop"
          style={{
            backgroundColor: "var(--inv-bg)",
            color: "var(--inv-ink)",
            borderColor: "var(--inv-strong)",
          }}
          className="border-t py-16 lg:py-24"
        >
          <div className="max-w-7xl mx-auto px-5 sm:px-8 flex flex-col gap-10">
            <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
              <div className="flex flex-col gap-3 max-w-2xl">
                <span
                  style={{ color: "var(--inv-muted)" }}
                  className="font-mono text-[11px] font-semibold uppercase tracking-[0.12em] tabular-nums"
                >
                  Desktop Release · {RELEASE_INFO.version} · {RELEASE_INFO.channel}
                </span>
                <h2 className="font-headline text-3xl sm:text-5xl font-bold tracking-[-0.03em] leading-[1.06]">
                  Download Noqta for Desktop.
                </h2>
                <p
                  style={{ color: "var(--inv-muted)" }}
                  className="text-sm sm:text-base leading-relaxed"
                >
                  Run your grading ledger locally with zero latency, full
                  Massar <span className="font-mono">.xlsx</span> integration,
                  and direct SHA-256 verification.
                </p>
              </div>

              <div
                style={{
                  borderColor: "var(--inv-hairline)",
                  backgroundColor: "var(--inv-surface)",
                }}
                className="border px-4 py-3 flex flex-wrap items-center gap-x-5 gap-y-2 font-mono text-[11px] tabular-nums shrink-0"
              >
                <div className="flex flex-col">
                  <span style={{ color: "var(--inv-muted)" }} className="text-[10px]">
                    VERSION
                  </span>
                  <span className="font-bold">{RELEASE_INFO.version}</span>
                </div>
                <span style={{ color: "var(--inv-hairline)" }} aria-hidden="true">
                  |
                </span>
                <div className="flex flex-col">
                  <span style={{ color: "var(--inv-muted)" }} className="text-[10px]">
                    BUILD DATE
                  </span>
                  <span className="font-bold">{RELEASE_INFO.buildDate}</span>
                </div>
                <span style={{ color: "var(--inv-hairline)" }} aria-hidden="true">
                  |
                </span>
                <div className="flex flex-col">
                  <span style={{ color: "var(--inv-muted)" }} className="text-[10px]">
                    DETECTED OS
                  </span>
                  <span className="font-bold uppercase">{detectedOs}</span>
                </div>
              </div>
            </div>

            {/* Release Table */}
            <div
              style={{ borderColor: "var(--inv-strong)" }}
              className="border overflow-x-auto"
            >
              <table className="w-full border-collapse text-left min-w-[720px]">
                <thead>
                  <tr
                    style={{
                      borderColor: "var(--inv-hairline)",
                      color: "var(--inv-muted)",
                      backgroundColor: "var(--inv-surface)",
                    }}
                    className="border-b font-mono text-[10px] uppercase tracking-[0.08em]"
                  >
                    <th className="py-3 px-4 font-semibold">Platform</th>
                    <th className="py-3 px-4 font-semibold">Architecture</th>
                    <th className="py-3 px-4 font-semibold">Size</th>
                    <th className="py-3 px-4 font-semibold">SHA-256 Checksum</th>
                    <th className="py-3 px-4 font-semibold text-right">Action</th>
                  </tr>
                </thead>
                <tbody>
                  {DOWNLOAD_TARGETS.map((target) => {
                    const isDetected = target.id === detectedOs;
                    const isCopied = copiedId === target.id;
                    const shortHash = `${target.sha256.slice(0, 12)}…${target.sha256.slice(-8)}`;
                    return (
                      <tr
                        key={target.id}
                        style={{ borderColor: "var(--inv-hairline)" }}
                        className="border-b last:border-b-0"
                      >
                        <td className="py-4 px-4">
                          <div className="flex items-center gap-2.5">
                            <span className="font-headline font-bold text-sm">
                              {target.label}
                            </span>
                            {isDetected && (
                              <span
                                style={{
                                  borderColor: "var(--inv-strong)",
                                  color: "var(--inv-ink)",
                                }}
                                className="border px-1.5 py-0.5 font-mono text-[9px] uppercase tracking-[0.08em]"
                              >
                                Recommended
                              </span>
                            )}
                          </div>
                        </td>
                        <td
                          style={{ color: "var(--inv-muted)" }}
                          className="py-4 px-4 font-mono text-xs"
                        >
                          {target.arch}
                        </td>
                        <td className="py-4 px-4 font-mono text-xs tabular-nums">
                          {target.size}
                        </td>
                        <td className="py-4 px-4">
                          <div className="inline-flex items-center gap-2">
                            <code
                              style={{
                                borderColor: "var(--inv-hairline)",
                                backgroundColor: "var(--inv-surface)",
                              }}
                              className="border px-2 py-1 font-mono text-[11px] tabular-nums"
                              title={target.sha256}
                            >
                              {shortHash}
                            </code>
                            <button
                              type="button"
                              onClick={() => handleCopyChecksum(target)}
                              style={{
                                borderColor: "var(--inv-hairline)",
                                color: "var(--inv-ink)",
                              }}
                              className="inline-flex items-center gap-1 border px-2 py-1 font-mono text-[10px] uppercase tracking-[0.06em] hover:opacity-80 transition-opacity cursor-pointer"
                            >
                              {isCopied ? (
                                <>
                                  <Check className="w-3 h-3" strokeWidth={2} aria-hidden="true" />
                                  <span>Copied</span>
                                </>
                              ) : (
                                <>
                                  <Copy className="w-3 h-3" strokeWidth={1.75} aria-hidden="true" />
                                  <span>Copy</span>
                                </>
                              )}
                            </button>
                          </div>
                        </td>
                        <td className="py-4 px-4 text-right">
                          <a
                            href={target.url}
                            download={target.filename}
                            className={`ledger-btn ${
                              isDetected ? "inv-btn-primary" : "inv-btn-outline"
                            } inline-flex items-center justify-center gap-1.5 h-9 px-4 border text-xs font-semibold uppercase tracking-[0.06em] whitespace-nowrap`}
                          >
                            <Download className="w-3.5 h-3.5" strokeWidth={1.75} aria-hidden="true" />
                            <span>Download</span>
                          </a>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-4 font-mono text-[11px]">
              <span style={{ color: "var(--inv-muted)" }}>
                Verify installer integrity against the SHA-256 checksum before launching.
              </span>
              <Link
                to={webAppPath}
                style={{ borderColor: "var(--inv-strong)", color: "var(--inv-ink)" }}
                className="ledger-btn inline-flex items-center gap-1.5 border-b pb-0.5 font-semibold"
              >
                <span>Or open the web app directly</span>
                <ArrowRight className="ledger-arrow w-3.5 h-3.5" strokeWidth={1.75} aria-hidden="true" />
              </Link>
            </div>
          </div>
        </section>
      </main>

      {/* 7. MINIMAL FOOTER */}
      <footer className="bg-surface border-t border-border-strong">
        <div className="max-w-7xl mx-auto px-5 sm:px-8 py-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div className="inline-flex items-center gap-2.5">
            <NoqtaEmblem size={22} />
            <span className="font-headline font-bold text-sm text-ink">
              Noqta
            </span>
            <span className="font-mono text-[11px] text-muted tabular-nums border-l border-hairline pl-2.5">
              {RELEASE_INFO.schoolYear}
            </span>
          </div>

          <nav
            aria-label="Footer navigation"
            className="flex flex-wrap items-center gap-x-5 gap-y-2 font-mono text-[11px] uppercase tracking-[0.06em] text-muted"
          >
            <a href="#features" className="hover:text-ink transition-colors">
              Features
            </a>
            <a href="#workflow" className="hover:text-ink transition-colors">
              Workflow
            </a>
            <a href="#download" className="hover:text-ink transition-colors">
              Download
            </a>
            <Link to={webAppPath} className="hover:text-ink transition-colors">
              Web App
            </Link>
          </nav>

          <p className="font-mono text-[11px] text-muted tabular-nums">
            © 2026 Noqta
          </p>
        </div>
      </footer>
    </div>
  );
}
