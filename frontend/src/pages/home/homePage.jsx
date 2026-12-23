import { useState } from "react";
import { Link } from "react-router-dom";
import {
  GraduationCap,
  ArrowRight,
  FileSpreadsheet,
  CheckCircle2,
  Sparkles,
  Upload,
  Calculator,
  ArrowLeftRight,
  Table2,
  BarChart3,
  MessageSquareText,
  Menu,
  X,
  Clock,
  ShieldCheck,
  AlertTriangle,
  ChevronDown,
  SlidersHorizontal,
} from "lucide-react";
import { useAuth } from "../../context/AuthContext";

const AI_DEMOS = {
  fr: {
    label: "Français",
    dir: "ltr",
    prompt: "Quels élèves sont à risque en 2BAC PC1 après l'Examen 2 ?",
    reply:
      "3 élèves sont passés sous 10/20 : Kenza Tazi (9.65/20, 4 absences), Amine Idrissi (8.90/20, baisse de -2.5 pts en Examen) et Omar Berrada (9.40/20). Je peux générer 3 remarques personnalisées pour leurs bulletins.",
  },
  ar: {
    label: "العربية",
    dir: "rtl",
    prompt: "اقترح ملاحظة تربوية للتلميذة كنزة التازي (9.65/20)",
    reply:
      "مجهود مقبول في الأنشطة المندمجة (12/20)، لكن تراجع ملحوظ في الفرض الكتابي (8.5/20) مع 4 غيابات. يُنصح بالانتظام في الحضور ومراجعة تمارين التطبيق.",
  },
  darija: {
    label: "Darija",
    dir: "ltr",
    prompt: "Chkon li khasshom da3m f 2BAC PC1 had s-semestre?",
    reply:
      "Kaynin 3 tlamd ta7o t7t 10/20: Kenza Tazi (9.65), Omar Berrada (9.40), w Amine Idrissi (8.90). Kenza 3ndha 4 absences — ila ttab3at l-7odor w rj3at l-exam, tqdr ttle3 l-mo3adal b sohola.",
  },
  en: {
    label: "English",
    dir: "ltr",
    prompt: "Summarize 2BAC PC1 performance for Semester 1.",
    reply:
      "Class average is 14.80/20 with an 88.2% pass rate (30/34 students). Top performer is Salma Benali (17.75/20). Activity scores are strong across the class, while 3 students need targeted exam prep.",
  },
};

const FAQS = [
  {
    q: "Does MassarAI work directly with official Massar Excel files?",
    a: "Yes. Upload your standard Massar .xlsx export, preview parsed rows with automatic duplicate and range checks, edit marks in the grid, and export back to a Massar-ready .xlsx sheet.",
  },
  {
    q: "How are normalized integrated activities and GPAs calculated?",
    a: "Participation scales positively against the class maximum, while Behavior, Absence, and Notebook penalties scale inversely out of 5. The final GPA combines exams and integrated activities strictly on a /20 scale.",
  },
  {
    q: "Is my class data kept private?",
    a: "Every teacher workspace is protected behind hashed credentials and expiring session tokens. No public student accounts or third-party data sharing.",
  },
];

export default function HomePage() {
  const { isAuthenticated } = useAuth();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [activeLang, setActiveLang] = useState("fr");
  const [openFaq, setOpenFaq] = useState(0);

  // Interactive Live GPA Calculator state
  const [officialExam, setOfficialExam] = useState(15);
  const [integratedExam, setIntegratedExam] = useState(14);
  const [participation, setParticipation] = useState(4);
  const [absence, setAbsence] = useState(1);

  const examTotal = ((officialExam + integratedExam) / 2).toFixed(2);
  const pScore = Math.min(5, (5 * participation) / 5);
  const aScore = Math.max(0, 5 - (5 * absence) / 5);
  const iaTotal = (pScore + 5 + aScore + 5).toFixed(2);
  const liveGpa = ((Number(iaTotal) + Number(examTotal)) / 2).toFixed(2);

  const activeAi = AI_DEMOS[activeLang];

  return (
    <div className="min-h-screen bg-light-background text-light-on-surface font-['Instrument_Sans',system-ui,sans-serif] antialiased flex flex-col">
      {/* 1. STICKY TOP NAVBAR */}
      <header className="sticky top-0 z-40 bg-light-surface/95 backdrop-blur-md border-b border-light-outline-variant">
        <div className="max-w-7xl mx-auto px-page-margin sm:px-gutter-xl h-16 flex items-center justify-between gap-gutter-md">
          <Link to="/" className="flex items-center gap-gutter-sm shrink-0">
            <div className="w-9 h-9 rounded-md bg-light-primary text-light-on-primary flex items-center justify-center">
              <GraduationCap className="w-5 h-5" aria-hidden="true" />
            </div>
            <span className="font-['Plus_Jakarta_Sans',system-ui,sans-serif] text-title-lg font-bold text-light-on-surface tracking-tight">
              MassarAI
            </span>
          </Link>

          <nav
            aria-label="Primary navigation"
            className="hidden md:flex items-center gap-gutter-xl"
          >
            <a
              href="#how-it-works"
              className="text-label-lg font-medium text-light-on-surface-variant hover:text-light-primary transition-colors duration-state-change"
            >
              How It Works
            </a>
            <a
              href="#try-grading"
              className="text-label-lg font-medium text-light-on-surface-variant hover:text-light-primary transition-colors duration-state-change"
            >
              Live Calculator
            </a>
            <a
              href="#features"
              className="text-label-lg font-medium text-light-on-surface-variant hover:text-light-primary transition-colors duration-state-change"
            >
              Features
            </a>
            <a
              href="#ai-assistant"
              className="text-label-lg font-medium text-light-on-surface-variant hover:text-light-primary transition-colors duration-state-change"
            >
              AI Assistant
            </a>
          </nav>

          <div className="hidden sm:flex items-center gap-gutter-sm shrink-0">
            {isAuthenticated ? (
              <Link
                to="/dashboard"
                className="inline-flex items-center justify-center gap-gutter-sm px-gutter-md py-2.5 rounded-2xl bg-light-primary text-light-on-primary text-label-lg font-semibold hover:bg-light-primary-container transition-colors duration-state-change"
              >
                <span>Go to Dashboard</span>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </Link>
            ) : (
              <>
                <Link
                  to="/login"
                  className="inline-flex items-center px-gutter-md py-2 rounded-2xl text-label-lg font-semibold text-light-on-surface hover:bg-light-surface-container-low transition-colors duration-state-change"
                >
                  Sign in
                </Link>
                <Link
                  to="/register"
                  className="inline-flex items-center justify-center gap-gutter-sm px-gutter-md py-2.5 rounded-2xl bg-light-primary text-light-on-primary text-label-lg font-semibold hover:bg-light-primary-container focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary focus-visible:ring-offset-2 transition-colors duration-state-change"
                >
                  <span>Open Workspace</span>
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </Link>
              </>
            )}
          </div>

          {/* Mobile Menu Toggle */}
          <button
            type="button"
            onClick={() => setMobileMenuOpen(true)}
            aria-label="Open menu"
            aria-expanded={mobileMenuOpen}
            className="md:hidden p-2 rounded-md text-light-on-surface hover:bg-light-surface-container-low"
          >
            <Menu className="w-5 h-5" />
          </button>
        </div>
      </header>

      {/* RIGHT-SIDE SLIDE-OVER MOBILE DRAWER */}
      <div
        className={`fixed inset-0 z-50 md:hidden transition-opacity duration-200 ${
          mobileMenuOpen
            ? "opacity-100 pointer-events-auto"
            : "opacity-0 pointer-events-none"
        }`}
        aria-hidden={!mobileMenuOpen}
      >
        {/* Backdrop */}
        <div
          onClick={() => setMobileMenuOpen(false)}
          className="absolute inset-0 bg-black/50 backdrop-blur-sm"
        />

        {/* Right Drawer Panel */}
        <aside
          role="dialog"
          aria-modal="true"
          aria-label="Mobile navigation"
          className={`fixed top-0 right-0 h-full w-72 max-w-[85vw] bg-light-surface border-l border-light-outline-variant shadow-2xl flex flex-col justify-between p-gutter-lg transition-transform duration-200 ease-out ${
            mobileMenuOpen ? "translate-x-0" : "translate-x-full"
          }`}
        >
          <div className="flex flex-col gap-gutter-lg">
            <div className="flex items-center justify-between pb-gutter-md border-b border-light-outline-variant">
              <div className="flex items-center gap-gutter-sm">
                <div className="w-8 h-8 rounded-md bg-light-primary text-light-on-primary flex items-center justify-center">
                  <GraduationCap className="w-4 h-4" aria-hidden="true" />
                </div>
                <span className="font-['Plus_Jakarta_Sans',system-ui,sans-serif] text-title-md font-bold text-light-on-surface">
                  MassarAI
                </span>
              </div>
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                aria-label="Close menu"
                className="p-2 rounded-md text-light-on-surface-variant hover:text-light-on-surface hover:bg-light-surface-container-low"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <nav className="flex flex-col gap-1">
              <a
                href="#how-it-works"
                onClick={() => setMobileMenuOpen(false)}
                className="px-3 py-2.5 rounded-xl text-body-md font-medium text-light-on-surface hover:bg-light-surface-container-low hover:text-light-primary transition-colors"
              >
                How It Works
              </a>
              <a
                href="#try-grading"
                onClick={() => setMobileMenuOpen(false)}
                className="px-3 py-2.5 rounded-xl text-body-md font-medium text-light-on-surface hover:bg-light-surface-container-low hover:text-light-primary transition-colors"
              >
                Live Calculator
              </a>
              <a
                href="#features"
                onClick={() => setMobileMenuOpen(false)}
                className="px-3 py-2.5 rounded-xl text-body-md font-medium text-light-on-surface hover:bg-light-surface-container-low hover:text-light-primary transition-colors"
              >
                Features
              </a>
              <a
                href="#ai-assistant"
                onClick={() => setMobileMenuOpen(false)}
                className="px-3 py-2.5 rounded-xl text-body-md font-medium text-light-on-surface hover:bg-light-surface-container-low hover:text-light-primary transition-colors"
              >
                AI Assistant
              </a>
            </nav>
          </div>

          <div className="pt-gutter-md border-t border-light-outline-variant flex flex-col gap-gutter-sm">
            {isAuthenticated ? (
              <Link
                to="/dashboard"
                onClick={() => setMobileMenuOpen(false)}
                className="w-full inline-flex items-center justify-center gap-2 py-2.5 rounded-2xl bg-light-primary text-light-on-primary text-label-lg font-semibold"
              >
                <span>Go to Dashboard</span>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </Link>
            ) : (
              <>
                <Link
                  to="/login"
                  onClick={() => setMobileMenuOpen(false)}
                  className="w-full text-center py-2.5 rounded-2xl border border-light-outline-variant text-label-lg font-semibold text-light-on-surface hover:bg-light-surface-container-low"
                >
                  Sign in
                </Link>
                <Link
                  to="/register"
                  onClick={() => setMobileMenuOpen(false)}
                  className="w-full inline-flex items-center justify-center gap-2 py-2.5 rounded-2xl bg-light-primary text-light-on-primary text-label-lg font-semibold hover:bg-light-primary-container"
                >
                  <span>Create Teacher Account</span>
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </Link>
              </>
            )}
          </div>
        </aside>
      </div>

      <main className="flex-1 flex flex-col">
        {/* 2. FULL-HEIGHT DESKTOP HERO SECTION */}
        <section
          aria-label="MassarAI Hero"
          className="relative overflow-hidden bg-dark-surface-container-lowest text-dark-on-surface py-section lg:py-12 lg:min-h-[calc(100vh-4rem)] flex items-center"
        >
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-geometric-grid pointer-events-none"
          />
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-emerald-ambient pointer-events-none"
          />

          <div className="relative z-10 w-full max-w-7xl mx-auto px-page-margin sm:px-gutter-xl grid grid-cols-1 lg:grid-cols-[54%_46%] gap-gutter-xl lg:gap-section items-center">
            {/* Left Column */}
            <div className="flex flex-col items-start gap-gutter-lg">
              <span
                role="status"
                className="inline-flex items-center gap-2 px-gutter-md py-1.5 rounded-full bg-dark-secondary-container border border-dark-outline-variant text-dark-on-secondary-container text-label-md font-medium"
              >
                <span
                  className="w-2 h-2 rounded-full bg-dark-primary"
                  aria-hidden="true"
                />
                Moroccan Teacher Workspace · Massar Compatible
              </span>

              <h1 className="font-['Plus_Jakarta_Sans',system-ui,sans-serif] text-display-lg-mobile lg:text-display-lg font-bold text-dark-on-surface text-balance">
                Less Excel. More Teaching.
              </h1>

              <p className="text-body-lg text-dark-on-surface-variant text-pretty max-w-prose">
                Import official Massar spreadsheets in seconds, automate
                normalized grading, and spot struggling students early with your
                AI pedagogical assistant.
              </p>

              <div className="flex flex-wrap items-center gap-gutter-md pt-gutter-xs">
                <Link
                  to={isAuthenticated ? "/dashboard" : "/register"}
                  className="inline-flex items-center justify-center gap-gutter-sm px-gutter-lg py-3 rounded-2xl bg-light-primary text-light-on-primary text-label-lg font-semibold hover:bg-light-primary-container focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-dark-primary transition-colors duration-state-change"
                >
                  <span>
                    {isAuthenticated
                      ? "Open My Dashboard"
                      : "Create Teacher Account"}
                  </span>
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </Link>

                {!isAuthenticated && (
                  <Link
                    to="/login"
                    className="inline-flex items-center justify-center px-gutter-lg py-3 rounded-2xl bg-dark-surface-container/70 border border-dark-outline-variant text-dark-on-surface text-label-lg font-semibold hover:bg-dark-surface-container-high focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-dark-primary transition-colors duration-state-change"
                  >
                    Sign in to Workspace
                  </Link>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-x-gutter-lg gap-y-2 pt-gutter-sm text-label-md text-dark-on-surface-variant">
                <span className="inline-flex items-center gap-1.5">
                  <CheckCircle2
                    className="w-4 h-4 text-dark-primary"
                    aria-hidden="true"
                  />
                  Massar .xlsx Import &amp; Export
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <CheckCircle2
                    className="w-4 h-4 text-dark-primary"
                    aria-hidden="true"
                  />
                  Auto /20 Normalized GPA
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <CheckCircle2
                    className="w-4 h-4 text-dark-primary"
                    aria-hidden="true"
                  />
                  FR / AR / Darija AI
                </span>
              </div>
            </div>

            {/* Right Column: Floating Dark Glassmorphism Product Preview */}
            <article className="w-full rounded-lg bg-dark-surface-container/85 backdrop-blur-md border border-dark-outline-variant p-gutter-lg flex flex-col gap-gutter-md shadow-2xl">
              <header className="flex flex-wrap items-center justify-between gap-gutter-sm pb-gutter-md border-b border-dark-outline-variant">
                <div className="inline-flex items-center gap-gutter-sm px-gutter-sm py-1 rounded-md bg-dark-surface-container-low border border-dark-outline-variant">
                  <FileSpreadsheet
                    className="w-4 h-4 text-dark-primary shrink-0"
                    aria-hidden="true"
                  />
                  <span className="font-['Source_Code_Pro',ui-monospace,monospace] text-mono-sm text-dark-on-surface">
                    2BAC_PC1_Massar.xlsx · Validated
                  </span>
                </div>
                <span className="inline-flex items-center gap-1.5 text-dark-primary text-label-sm font-medium">
                  <CheckCircle2
                    className="w-4 h-4 shrink-0"
                    aria-hidden="true"
                  />
                  <span>Synced</span>
                </span>
              </header>

              <div className="grid grid-cols-3 gap-gutter-sm py-gutter-xs">
                <div className="flex flex-col gap-gutter-xs">
                  <span className="text-label-sm text-dark-on-surface-variant">
                    Class Average
                  </span>
                  <span className="font-['Plus_Jakarta_Sans',system-ui,sans-serif] text-title-lg font-bold text-dark-on-surface tabular-nums">
                    14.8 / 20
                  </span>
                </div>
                <div className="flex flex-col gap-gutter-xs">
                  <span className="text-label-sm text-dark-on-surface-variant">
                    Pass Rate
                  </span>
                  <span className="font-['Plus_Jakarta_Sans',system-ui,sans-serif] text-title-lg font-bold text-dark-primary tabular-nums">
                    88.2%
                  </span>
                </div>
                <div className="flex flex-col gap-gutter-xs">
                  <span className="text-label-sm text-dark-on-surface-variant">
                    Students
                  </span>
                  <span className="font-['Plus_Jakarta_Sans',system-ui,sans-serif] text-title-lg font-bold text-dark-on-surface tabular-nums">
                    34
                  </span>
                </div>
              </div>

              <div className="rounded-md bg-dark-surface-container-low border border-dark-outline-variant overflow-hidden">
                <div className="grid grid-cols-[1.6fr_0.8fr_0.8fr_0.8fr] gap-gutter-xs px-gutter-md py-gutter-sm border-b border-dark-outline-variant text-dark-on-surface-variant text-label-sm font-medium">
                  <span>Student</span>
                  <span className="text-right">Exam</span>
                  <span className="text-right">Activ.</span>
                  <span className="text-right">GPA</span>
                </div>
                <div className="divide-y divide-dark-outline-variant text-body-sm">
                  <div className="grid grid-cols-[1.6fr_0.8fr_0.8fr_0.8fr] gap-gutter-xs px-gutter-md py-gutter-sm items-center">
                    <span className="text-dark-on-surface">Salma Benali</span>
                    <span className="text-right text-dark-on-surface-variant tabular-nums">
                      17.5
                    </span>
                    <span className="text-right text-dark-on-surface-variant tabular-nums">
                      18.0
                    </span>
                    <span className="text-right font-semibold text-dark-primary tabular-nums">
                      17.75
                    </span>
                  </div>
                  <div className="grid grid-cols-[1.6fr_0.8fr_0.8fr_0.8fr] gap-gutter-xs px-gutter-md py-gutter-sm items-center">
                    <span className="text-dark-on-surface">
                      Youssef El Amrani
                    </span>
                    <span className="text-right text-dark-on-surface-variant tabular-nums">
                      14.0
                    </span>
                    <span className="text-right text-dark-on-surface-variant tabular-nums">
                      15.5
                    </span>
                    <span className="text-right font-semibold text-dark-on-surface tabular-nums">
                      14.50
                    </span>
                  </div>
                  <div className="grid grid-cols-[1.6fr_0.8fr_0.8fr_0.8fr] gap-gutter-xs px-gutter-md py-gutter-sm items-center">
                    <span className="text-dark-on-surface">Kenza Tazi</span>
                    <span className="text-right text-dark-on-surface-variant tabular-nums">
                      08.5
                    </span>
                    <span className="text-right text-dark-on-surface-variant tabular-nums">
                      12.0
                    </span>
                    <span className="text-right font-semibold text-dark-tertiary tabular-nums">
                      09.65
                    </span>
                  </div>
                </div>
              </div>

              <div className="flex items-start gap-gutter-sm px-gutter-md py-gutter-sm rounded-md bg-dark-secondary-container/75 border border-dark-outline-variant">
                <Sparkles
                  className="w-4 h-4 text-dark-primary shrink-0 mt-0.5"
                  aria-hidden="true"
                />
                <p className="text-body-sm text-dark-on-secondary-container text-pretty">
                  AI Insight: 3 students dropped in Exam 2 — draft parent
                  remarks in French or Arabic?
                </p>
              </div>
            </article>
          </div>
        </section>

        {/* 3. HOW IT WORKS */}
        <section
          id="how-it-works"
          className="bg-light-surface py-section lg:py-20 border-b border-light-outline-variant"
        >
          <div className="max-w-7xl mx-auto px-page-margin sm:px-gutter-xl flex flex-col gap-gutter-xl">
            <header className="flex flex-col items-start gap-gutter-sm max-w-2xl">
              <span className="inline-flex items-center px-gutter-sm py-1 rounded-full bg-light-secondary-container text-light-on-secondary-container text-label-md font-medium">
                Workflow
              </span>
              <h2 className="font-['Plus_Jakarta_Sans',system-ui,sans-serif] text-headline-lg font-bold text-light-on-surface text-balance">
                From Massar Excel to class insights in three steps
              </h2>
            </header>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-gutter-lg items-stretch">
              <article className="h-full rounded-lg bg-light-surface-container-low border border-light-outline-variant p-gutter-lg flex flex-col gap-gutter-md">
                <div className="flex items-center justify-between">
                  <span className="inline-flex items-center px-gutter-sm py-1 rounded-sm bg-light-secondary-container text-light-primary font-['Source_Code_Pro',ui-monospace,monospace] text-mono-sm tabular-nums">
                    01
                  </span>
                  <Upload
                    className="w-5 h-5 text-light-primary"
                    aria-hidden="true"
                  />
                </div>
                <h3 className="font-['Plus_Jakarta_Sans',system-ui,sans-serif] text-title-lg font-semibold text-light-on-surface">
                  Import Massar sheets
                </h3>
                <p className="text-body-md text-light-on-surface-variant text-pretty">
                  Upload official .xlsx rosters with automatic column validation
                  and duplicate detection before saving.
                </p>
              </article>

              <article className="h-full rounded-lg bg-light-surface-container-low border border-light-outline-variant p-gutter-lg flex flex-col gap-gutter-md">
                <div className="flex items-center justify-between">
                  <span className="inline-flex items-center px-gutter-sm py-1 rounded-sm bg-light-secondary-container text-light-primary font-['Source_Code_Pro',ui-monospace,monospace] text-mono-sm tabular-nums">
                    02
                  </span>
                  <Calculator
                    className="w-5 h-5 text-light-primary"
                    aria-hidden="true"
                  />
                </div>
                <h3 className="font-['Plus_Jakarta_Sans',system-ui,sans-serif] text-title-lg font-semibold text-light-on-surface">
                  Automate normalized grading
                </h3>
                <p className="text-body-md text-light-on-surface-variant text-pretty">
                  Enter exam and activity marks once; normalized participation,
                  behavior, absence, notebook, and /20 GPAs recalculate
                  instantly.
                </p>
              </article>

              <article className="h-full rounded-lg bg-light-surface-container-low border border-light-outline-variant p-gutter-lg flex flex-col gap-gutter-md">
                <div className="flex items-center justify-between">
                  <span className="inline-flex items-center px-gutter-sm py-1 rounded-sm bg-light-secondary-container text-light-primary font-['Source_Code_Pro',ui-monospace,monospace] text-mono-sm tabular-nums">
                    03
                  </span>
                  <Sparkles
                    className="w-5 h-5 text-light-primary"
                    aria-hidden="true"
                  />
                </div>
                <h3 className="font-['Plus_Jakarta_Sans',system-ui,sans-serif] text-title-lg font-semibold text-light-on-surface">
                  Export &amp; ask AI
                </h3>
                <p className="text-body-md text-light-on-surface-variant text-pretty">
                  Download Massar-ready .xlsx files and ask your AI assistant
                  for at-risk alerts or report-card remarks.
                </p>
              </article>
            </div>
          </div>
        </section>

        {/* 4. INTERACTIVE LIVE GPA SANDBOX */}
        <section
          id="try-grading"
          className="bg-light-background py-section lg:py-20 border-b border-light-outline-variant"
        >
          <div className="max-w-7xl mx-auto px-page-margin sm:px-gutter-xl grid grid-cols-1 lg:grid-cols-2 gap-gutter-xl items-center">
            <div className="flex flex-col gap-gutter-md">
              <span className="inline-flex items-center gap-1.5 w-fit px-gutter-sm py-1 rounded-full bg-light-secondary-container text-light-on-secondary-container text-label-md font-medium">
                <SlidersHorizontal className="w-3.5 h-3.5" aria-hidden="true" />
                Try the Engine Live
              </span>
              <h2 className="font-['Plus_Jakarta_Sans',system-ui,sans-serif] text-headline-lg font-bold text-light-on-surface text-balance">
                See how normalized /20 grading works in real time
              </h2>
              <p className="text-body-md text-light-on-surface-variant text-pretty">
                Move any slider below to test MassarAI&apos;s automatic exam
                average, normalized activity total, and semester GPA—no Excel
                formulas to debug.
              </p>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-md pt-gutter-xs">
                <div className="rounded-lg border border-light-outline-variant bg-light-surface p-gutter-md flex flex-col gap-1.5">
                  <span className="inline-flex items-center gap-1.5 text-label-md font-semibold text-light-tertiary">
                    <AlertTriangle className="w-4 h-4" aria-hidden="true" />
                    Manual Massar Excel
                  </span>
                  <p className="text-body-sm text-light-on-surface-variant">
                    Broken formulas, duplicate student rows, and hours of manual
                    entry per class.
                  </p>
                </div>
                <div className="rounded-lg border border-light-primary/30 bg-light-secondary-container/40 p-gutter-md flex flex-col gap-1.5">
                  <span className="inline-flex items-center gap-1.5 text-label-md font-semibold text-light-primary">
                    <Clock className="w-4 h-4" aria-hidden="true" />
                    With MassarAI
                  </span>
                  <p className="text-body-sm text-light-on-surface-variant">
                    15-second import, instant class recalculation, and validated
                    .xlsx export.
                  </p>
                </div>
              </div>
            </div>

            <div className="rounded-lg bg-light-surface border border-light-outline-variant p-gutter-xl flex flex-col gap-gutter-lg">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-md">
                <label className="flex flex-col gap-2">
                  <div className="flex justify-between text-label-md font-medium text-light-on-surface">
                    <span>Official Exam</span>
                    <span className="font-['Source_Code_Pro',ui-monospace,monospace] text-light-primary tabular-nums">
                      {officialExam} / 20
                    </span>
                  </div>
                  <input
                    type="range"
                    min="0"
                    max="20"
                    step="0.5"
                    value={officialExam}
                    onChange={(e) => setOfficialExam(Number(e.target.value))}
                    className="accent-light-primary cursor-pointer"
                  />
                </label>

                <label className="flex flex-col gap-2">
                  <div className="flex justify-between text-label-md font-medium text-light-on-surface">
                    <span>Integrated Exam</span>
                    <span className="font-['Source_Code_Pro',ui-monospace,monospace] text-light-primary tabular-nums">
                      {integratedExam} / 20
                    </span>
                  </div>
                  <input
                    type="range"
                    min="0"
                    max="20"
                    step="0.5"
                    value={integratedExam}
                    onChange={(e) => setIntegratedExam(Number(e.target.value))}
                    className="accent-light-primary cursor-pointer"
                  />
                </label>

                <label className="flex flex-col gap-2">
                  <div className="flex justify-between text-label-md font-medium text-light-on-surface">
                    <span>Participation</span>
                    <span className="font-['Source_Code_Pro',ui-monospace,monospace] text-light-primary tabular-nums">
                      {participation} / 5
                    </span>
                  </div>
                  <input
                    type="range"
                    min="0"
                    max="5"
                    step="1"
                    value={participation}
                    onChange={(e) => setParticipation(Number(e.target.value))}
                    className="accent-light-primary cursor-pointer"
                  />
                </label>

                <label className="flex flex-col gap-2">
                  <div className="flex justify-between text-label-md font-medium text-light-on-surface">
                    <span>Absences (Penalty)</span>
                    <span className="font-['Source_Code_Pro',ui-monospace,monospace] text-light-tertiary tabular-nums">
                      {absence} / 5
                    </span>
                  </div>
                  <input
                    type="range"
                    min="0"
                    max="5"
                    step="1"
                    value={absence}
                    onChange={(e) => setAbsence(Number(e.target.value))}
                    className="accent-light-primary cursor-pointer"
                  />
                </label>
              </div>

              <div className="rounded-lg bg-dark-surface-container-lowest text-dark-on-surface p-gutter-md grid grid-cols-3 gap-gutter-sm border border-dark-outline-variant">
                <div className="flex flex-col gap-1">
                  <span className="text-label-sm text-dark-on-surface-variant">
                    Exam Total
                  </span>
                  <span className="font-['Plus_Jakarta_Sans',system-ui,sans-serif] text-title-lg font-bold tabular-nums">
                    {examTotal}
                  </span>
                </div>
                <div className="flex flex-col gap-1">
                  <span className="text-label-sm text-dark-on-surface-variant">
                    Activities
                  </span>
                  <span className="font-['Plus_Jakarta_Sans',system-ui,sans-serif] text-title-lg font-bold tabular-nums">
                    {iaTotal}
                  </span>
                </div>
                <div className="flex flex-col gap-1">
                  <span className="text-label-sm text-dark-on-surface-variant">
                    Final GPA
                  </span>
                  <span
                    className={`font-['Plus_Jakarta_Sans',system-ui,sans-serif] text-title-lg font-bold tabular-nums ${
                      Number(liveGpa) >= 10
                        ? "text-dark-primary"
                        : "text-dark-tertiary"
                    }`}
                  >
                    {liveGpa} / 20
                  </span>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* 5. CORE FEATURES BENTO GRID */}
        <section
          id="features"
          className="bg-light-surface py-section lg:py-20 border-b border-light-outline-variant"
        >
          <div className="max-w-7xl mx-auto px-page-margin sm:px-gutter-xl flex flex-col gap-gutter-xl">
            <header className="flex flex-col items-start gap-gutter-sm max-w-2xl">
              <span className="inline-flex items-center px-gutter-sm py-1 rounded-full bg-light-secondary-container text-light-on-secondary-container text-label-md font-medium">
                Core Capabilities
              </span>
              <h2 className="font-['Plus_Jakarta_Sans',system-ui,sans-serif] text-headline-lg font-bold text-light-on-surface text-balance">
                Built for real Moroccan classrooms
              </h2>
            </header>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-gutter-lg items-stretch">
              <article className="h-full rounded-lg bg-light-surface-container-low border border-light-outline-variant p-gutter-xl flex flex-col gap-gutter-md">
                <div className="w-10 h-10 rounded-md bg-light-secondary-container text-light-primary flex items-center justify-center">
                  <ArrowLeftRight className="w-5 h-5" aria-hidden="true" />
                </div>
                <h3 className="font-['Plus_Jakarta_Sans',system-ui,sans-serif] text-headline-md font-semibold text-light-on-surface">
                  Massar Import &amp; Export Engine
                </h3>
                <p className="text-body-md text-light-on-surface-variant text-pretty">
                  Zero manual copy-paste, automatic duplicate guard, and
                  pre-export column checks tailored for Massar spreadsheets.
                </p>
              </article>

              <article className="h-full rounded-lg bg-light-surface-container-low border border-light-outline-variant p-gutter-xl flex flex-col gap-gutter-md">
                <div className="w-10 h-10 rounded-md bg-light-secondary-container text-light-primary flex items-center justify-center">
                  <Table2 className="w-5 h-5" aria-hidden="true" />
                </div>
                <h3 className="font-['Plus_Jakarta_Sans',system-ui,sans-serif] text-headline-md font-semibold text-light-on-surface">
                  Real-Time Gradebook &amp; Formulas
                </h3>
                <p className="text-body-md text-light-on-surface-variant text-pretty">
                  Class-wide normalized recalculation on every edited mark with
                  full /20 precision across exams and integrated activities.
                </p>
              </article>

              <article className="h-full rounded-lg bg-light-surface-container-low border border-light-outline-variant p-gutter-xl flex flex-col gap-gutter-md">
                <div className="w-10 h-10 rounded-md bg-light-secondary-container text-light-primary flex items-center justify-center">
                  <BarChart3 className="w-5 h-5" aria-hidden="true" />
                </div>
                <h3 className="font-['Plus_Jakarta_Sans',system-ui,sans-serif] text-headline-md font-semibold text-light-on-surface">
                  Class Statistics Dashboard
                </h3>
                <p className="text-body-md text-light-on-surface-variant text-pretty">
                  Instant class averages, pass/fail ratios, student rankings,
                  and early-warning flags for at-risk students.
                </p>
              </article>

              <article className="h-full rounded-lg bg-light-surface-container-low border border-light-outline-variant p-gutter-xl flex flex-col gap-gutter-md">
                <div className="w-10 h-10 rounded-md bg-light-secondary-container text-light-primary flex items-center justify-center">
                  <ShieldCheck className="w-5 h-5" aria-hidden="true" />
                </div>
                <h3 className="font-['Plus_Jakarta_Sans',system-ui,sans-serif] text-headline-md font-semibold text-light-on-surface">
                  Protected Teacher Workspace
                </h3>
                <p className="text-body-md text-light-on-surface-variant text-pretty">
                  Hashed credentials, expiring session protection, and clean
                  audit validation so academic records stay accurate.
                </p>
              </article>
            </div>
          </div>
        </section>

        {/* 6. INTERACTIVE MULTILINGUAL AI ASSISTANT PREVIEW */}
        <section
          id="ai-assistant"
          className="bg-light-background py-section lg:py-20 border-b border-light-outline-variant"
        >
          <div className="max-w-7xl mx-auto px-page-margin sm:px-gutter-xl flex flex-col gap-gutter-xl">
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-gutter-md">
              <div className="flex flex-col gap-gutter-sm max-w-2xl">
                <span className="inline-flex items-center gap-1.5 w-fit px-gutter-sm py-1 rounded-full bg-light-secondary-container text-light-on-secondary-container text-label-md font-medium">
                  <MessageSquareText
                    className="w-3.5 h-3.5"
                    aria-hidden="true"
                  />
                  Multilingual AI Assistant
                </span>
                <h2 className="font-['Plus_Jakarta_Sans',system-ui,sans-serif] text-headline-lg font-bold text-light-on-surface text-balance">
                  Ask about your class in French, Arabic, Darija, or English
                </h2>
              </div>

              <div
                className="flex flex-wrap gap-2"
                role="tablist"
                aria-label="AI demo language"
              >
                {Object.entries(AI_DEMOS).map(([key, item]) => (
                  <button
                    key={key}
                    type="button"
                    role="tab"
                    aria-selected={activeLang === key}
                    onClick={() => setActiveLang(key)}
                    className={`px-gutter-md py-2 rounded-2xl text-label-md font-semibold border transition-colors duration-state-change ${
                      activeLang === key
                        ? "bg-light-primary text-light-on-primary border-light-primary"
                        : "bg-light-surface text-light-on-surface-variant border-light-outline-variant hover:border-light-primary"
                    }`}
                  >
                    {item.label}
                  </button>
                ))}
              </div>
            </div>

            <div
              dir={activeAi.dir}
              className="rounded-lg bg-dark-surface-container-lowest text-dark-on-surface border border-dark-outline-variant p-gutter-xl flex flex-col gap-gutter-md"
            >
              <div className="flex items-center justify-between border-b border-dark-outline-variant pb-gutter-md">
                <span className="inline-flex items-center gap-2 text-label-md font-medium text-dark-primary">
                  <Sparkles className="w-4 h-4" aria-hidden="true" />
                  MassarAI Pedagogical Assistant · Context: 2BAC PC1
                </span>
                <span className="font-['Source_Code_Pro',ui-monospace,monospace] text-mono-sm text-dark-on-surface-variant">
                  gemini-2.5-flash
                </span>
              </div>

              <div className="flex flex-col gap-gutter-md">
                <div className="self-end max-w-xl rounded-2xl bg-dark-surface-container-high border border-dark-outline-variant px-gutter-md py-3 text-body-md text-dark-on-surface">
                  {activeAi.prompt}
                </div>

                <div className="self-start max-w-2xl rounded-2xl bg-dark-secondary-container/80 border border-dark-outline-variant px-gutter-md py-3.5 text-body-md text-dark-on-secondary-container">
                  {activeAi.reply}
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* 7. QUICK FAQ ACCORDION */}
        <section className="bg-light-surface py-section lg:py-20">
          <div className="max-w-3xl mx-auto px-page-margin sm:px-gutter-xl flex flex-col gap-gutter-lg">
            <h2 className="font-['Plus_Jakarta_Sans',system-ui,sans-serif] text-headline-lg font-bold text-light-on-surface text-center">
              Frequently asked questions
            </h2>

            <div className="flex flex-col gap-gutter-sm">
              {FAQS.map((item, idx) => {
                const isOpen = openFaq === idx;
                return (
                  <div
                    key={item.q}
                    className="rounded-lg border border-light-outline-variant bg-light-surface-container-low overflow-hidden"
                  >
                    <button
                      type="button"
                      onClick={() => setOpenFaq(isOpen ? -1 : idx)}
                      aria-expanded={isOpen}
                      className="w-full px-gutter-lg py-gutter-md flex items-center justify-between gap-gutter-md text-left font-['Plus_Jakarta_Sans',system-ui,sans-serif] text-title-md font-semibold text-light-on-surface hover:text-light-primary transition-colors"
                    >
                      <span>{item.q}</span>
                      <ChevronDown
                        className={`w-4 h-4 shrink-0 transition-transform duration-state-change ${
                          isOpen
                            ? "rotate-180 text-light-primary"
                            : "text-light-on-surface-variant"
                        }`}
                        aria-hidden="true"
                      />
                    </button>
                    {isOpen && (
                      <div className="px-gutter-lg pb-gutter-md text-body-md text-light-on-surface-variant">
                        {item.a}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* 8. FINAL CTA BANNER */}
        <section
          aria-label="Get Started"
          className="bg-light-background py-section lg:py-20"
        >
          <div className="max-w-7xl mx-auto px-page-margin sm:px-gutter-xl">
            <div className="relative overflow-hidden rounded-xl bg-dark-surface-container-lowest text-dark-on-surface p-gutter-xl lg:p-section border border-dark-outline-variant">
              <div
                aria-hidden="true"
                className="absolute inset-0 bg-geometric-grid pointer-events-none"
              />
              <div
                aria-hidden="true"
                className="absolute inset-0 bg-emerald-ambient pointer-events-none"
              />

              <div className="relative z-10 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-gutter-xl">
                <div className="flex flex-col gap-gutter-sm max-w-xl">
                  <h2 className="font-['Plus_Jakarta_Sans',system-ui,sans-serif] text-headline-lg font-bold text-dark-on-surface text-balance">
                    Ready for a calmer semester?
                  </h2>
                  <p className="text-body-md text-dark-on-surface-variant text-pretty">
                    Set up your classes and import your first Massar sheet in
                    under two minutes.
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-gutter-md shrink-0">
                  <Link
                    to={isAuthenticated ? "/dashboard" : "/register"}
                    className="inline-flex items-center justify-center gap-gutter-sm px-gutter-lg py-3 rounded-2xl bg-dark-primary text-dark-on-primary text-label-lg font-semibold hover:bg-dark-primary-container hover:text-dark-on-primary-container focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-dark-primary transition-colors duration-state-change"
                  >
                    <span>
                      {isAuthenticated
                        ? "Open Dashboard"
                        : "Create Teacher Account"}
                    </span>
                    <ArrowRight className="w-4 h-4" aria-hidden="true" />
                  </Link>
                  {!isAuthenticated && (
                    <Link
                      to="/login"
                      className="inline-flex items-center justify-center px-gutter-lg py-3 rounded-2xl bg-dark-surface-container/70 border border-dark-outline-variant text-dark-on-surface text-label-lg font-semibold hover:bg-dark-surface-container-high focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-dark-primary transition-colors duration-state-change"
                    >
                      Sign in
                    </Link>
                  )}
                </div>
              </div>
            </div>
          </div>
        </section>
      </main>

      {/* MINIMAL FOOTER */}
      <footer className="bg-light-surface border-t border-light-outline-variant">
        <div className="max-w-7xl mx-auto px-page-margin sm:px-gutter-xl py-gutter-lg flex flex-col sm:flex-row items-center justify-between gap-gutter-md">
          <div className="flex items-center gap-gutter-sm">
            <div className="w-7 h-7 rounded-sm bg-light-primary text-light-on-primary flex items-center justify-center">
              <GraduationCap className="w-4 h-4" aria-hidden="true" />
            </div>
            <span className="font-['Plus_Jakarta_Sans',system-ui,sans-serif] text-title-md font-bold text-light-on-surface">
              MassarAI
            </span>
          </div>

          <p className="text-body-sm text-light-on-surface-variant text-center">
            Authorized teacher workspace · Massar Compatible
          </p>

          <p className="text-label-md text-light-on-surface-variant text-center sm:text-right">
            weBuild Hackathon Edition 01 — 1337 Khouribga
          </p>
        </div>
      </footer>
    </div>
  );
}
