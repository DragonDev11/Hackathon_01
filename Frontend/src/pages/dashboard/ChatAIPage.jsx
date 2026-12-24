import { useState, useEffect, useRef, useMemo, useCallback } from "react";
import { useOutletContext, useSearchParams } from "react-router-dom";
import {
  Sparkles,
  Send,
  Plus,
  Trash2,
  Copy,
  Check,
  RotateCcw,
  MessageSquare,
  Users,
  User,
  AlertTriangle,
  BookOpen,
  FileText,
  Languages,
  PanelRightOpen,
  PanelRightClose,
  X,
  Download,
  GraduationCap,
  Database,
  AlertCircle,
} from "lucide-react";
import { api } from "../../services/api";
import { useClassData } from "../../context/ClassDataContext";

const STORAGE_KEY = "massarai_gemini_sessions_v1";

const LANGUAGES = [
  { code: "FR", label: "Français", short: "FR", rtl: false },
  { code: "AR", label: "العربية", short: "AR", rtl: true },
  { code: "DARIJA", label: "Darija", short: "DAR", rtl: false },
  { code: "EN", label: "English", short: "EN", rtl: false },
];

const QUICK_PROMPTS = [
  {
    id: "remarks",
    title: "Massar Report Card Remarks",
    description:
      "Generate concise appreciation notes ready to paste into Massar.",
    icon: FileText,
    buildPrompt: (cls, student, lang) =>
      student
        ? `Draft a concise Massar report card remark in ${lang} for ${student.name} (${student.code}) in ${cls} based on their exact grades.`
        : `Generate concise Massar report card remarks in ${lang} for the top performers, average students, and at-risk students in ${cls}.`,
  },
  {
    id: "at-risk",
    title: "At-Risk Remediation Plan",
    description:
      "Flag students below the passing grade and suggest targeted support.",
    icon: AlertTriangle,
    buildPrompt: (cls, student, lang) =>
      student
        ? `Create a practical 2-week remediation plan in ${lang} for ${student.name} (${student.code}) in ${cls}, referencing their weak exams and activities.`
        : `List all at-risk students below the passing grade in ${cls} with their exact GPAs and propose a 2-week remediation plan in ${lang}.`,
  },
  {
    id: "parent-note",
    title: "Parent-Teacher Message",
    description:
      "Write a constructive note for parents on progress or attendance.",
    icon: Users,
    buildPrompt: (cls, student, lang) =>
      student
        ? `Write a polite, constructive message to ${student.name}'s parents in ${lang} summarizing their current performance in ${cls}.`
        : `Draft a brief semester progress update message in ${lang} for parents of ${cls} highlighting strengths and exam preparation tips.`,
  },
  {
    id: "lesson-focus",
    title: "Next Lesson Focus",
    description:
      "Identify class-wide gaps from Exam vs. Integrated Activities.",
    icon: BookOpen,
    buildPrompt: (cls, _student, lang) =>
      `Compare ${cls} exam totals vs. integrated activities and tell me what I should prioritize in my next revision session. Respond in ${lang}.`,
  },
];

function getInitialPrefs() {
  try {
    const saved = JSON.parse(
      localStorage.getItem("massarai_teacher_prefs") || "{}",
    );
    return {
      language: LANGUAGES.some((l) => l.code === saved.aiLanguage)
        ? saved.aiLanguage
        : "FR",
      tone: saved.aiTone || "Formal Massar",
    };
  } catch {
    return { language: "FR", tone: "Formal Massar" };
  }
}

function createEmptySession(className = "Workspace") {
  return {
    id: `chat-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    title: "New Gemini Chat",
    className,
    updatedAt: "Just now",
    messages: [],
  };
}

function loadStoredSessions() {
  try {
    const raw = JSON.parse(localStorage.getItem(STORAGE_KEY) || "null");
    if (Array.isArray(raw) && raw.length > 0) return raw;
  } catch {
    // ignore storage errors
  }
  return null;
}

function renderInlineMarkdown(text) {
  const tokens = text.split(/(\*\*.*?\*\*|`[^`]+`|\*[^*]+\*)/g);
  return tokens.map((part, idx) => {
    if (part.startsWith("**") && part.endsWith("**") && part.length > 4) {
      return (
        <strong key={idx} className="font-semibold text-ink">
          {part.slice(2, -2)}
        </strong>
      );
    }
    if (part.startsWith("`") && part.endsWith("`") && part.length > 2) {
      return (
        <code
          key={idx}
          className="border border-hairline bg-rail px-1.5 py-0.5 font-mono text-[12px] text-ink"
        >
          {part.slice(1, -1)}
        </code>
      );
    }
    if (part.startsWith("*") && part.endsWith("*") && part.length > 2) {
      return (
        <em key={idx} className="italic">
          {part.slice(1, -1)}
        </em>
      );
    }
    return <span key={idx}>{part}</span>;
  });
}

function renderMarkdown(content) {
  const lines = (content || "").split("\n");
  const blocks = [];
  let i = 0;

  while (i < lines.length) {
    const line = lines[i];
    const trimmed = line.trim();

    if (!trimmed) {
      blocks.push(<div key={`sp-${i}`} className="h-1.5" />);
      i++;
      continue;
    }

    // Markdown table block
    if (
      trimmed.startsWith("|") &&
      i + 1 < lines.length &&
      /^\s*\|[\s\-:|]+\|\s*$/.test(lines[i + 1])
    ) {
      const parseRow = (rowStr) =>
        rowStr
          .trim()
          .replace(/^\|/, "")
          .replace(/\|$/, "")
          .split("|")
          .map((c) => c.trim());
      const headers = parseRow(line);
      i += 2;
      const bodyRows = [];
      while (i < lines.length && lines[i].trim().startsWith("|")) {
        bodyRows.push(parseRow(lines[i]));
        i++;
      }
      blocks.push(
        <div
          key={`tbl-${i}`}
          className="my-2 overflow-x-auto border border-border-strong"
        >
          <table className="w-full text-left text-xs border-collapse">
            <thead className="bg-rail text-muted">
              <tr>
                {headers.map((h, hi) => (
                  <th
                    key={hi}
                    className="px-2.5 py-2 font-semibold border-b border-border-strong whitespace-nowrap"
                  >
                    {renderInlineMarkdown(h)}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-hairline">
              {bodyRows.map((row, ri) => (
                <tr key={ri}>
                  {row.map((cell, ci) => (
                    <td key={ci} className="px-2.5 py-1.5 align-top">
                      {renderInlineMarkdown(cell)}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>,
      );
      continue;
    }

    // Headings
    const headingMatch = trimmed.match(/^(#{1,4})\s+(.*)$/);
    if (headingMatch) {
      const level = headingMatch[1].length;
      blocks.push(
        <div
          key={`hd-${i}`}
          className={`font-headline font-bold text-ink pt-1 ${
            level <= 2 ? "text-sm sm:text-base" : "text-xs sm:text-sm"
          }`}
        >
          {renderInlineMarkdown(headingMatch[2])}
        </div>,
      );
      i++;
      continue;
    }

    // Bullet item
    const bulletMatch = trimmed.match(/^([•\-*])\s+(.*)$/);
    if (bulletMatch) {
      blocks.push(
        <div key={`ul-${i}`} className="flex gap-2 pl-1">
          <span className="text-ink font-bold">•</span>
          <span className="flex-1 leading-relaxed">
            {renderInlineMarkdown(bulletMatch[2])}
          </span>
        </div>,
      );
      i++;
      continue;
    }

    // Numbered list item
    const numMatch = trimmed.match(/^(\d+\.)\s+(.*)$/);
    if (numMatch) {
      blocks.push(
        <div key={`ol-${i}`} className="flex gap-2 pl-1">
          <span className="font-mono text-xs font-bold text-ink pt-0.5 shrink-0">
            {numMatch[1]}
          </span>
          <span className="flex-1 leading-relaxed">
            {renderInlineMarkdown(numMatch[2])}
          </span>
        </div>,
      );
      i++;
      continue;
    }

    blocks.push(
      <p key={`p-${i}`} className="leading-relaxed">
        {renderInlineMarkdown(line)}
      </p>,
    );
    i++;
  }

  return blocks;
}

export default function ChatAIPage() {
  const outlet = useOutletContext() || {};
  const setHeaderActions = outlet.setHeaderActions;

  const {
    selectedYearId,
    selectedYearLabel,
    classes,
    semesters,
    selectedClassId,
    setSelectedClassId,
    selectedClass: activeClassObj,
    selectedSemesterId,
    setSelectedSemesterId,
    selectedSemester,
    statistics,
  } = useClassData();

  const selectedClassName = activeClassObj?.name || "All Classes";
  const initialPrefs = useMemo(() => getInitialPrefs(), []);

  const classData = useMemo(() => {
    const rankings = statistics?.rankings || [];
    const students = rankings.map((r) => {
      const absAct = (r.activityBreakdowns || []).find((a) =>
        (a.name || "").toLowerCase().includes("abs"),
      );
      return {
        id: r.studentId,
        code: r.massarCode,
        name: r.fullName,
        examTotal: Number(r.examsAggregate ?? 0),
        iaTotal: Number(r.integratedActivitiesTotal ?? 0),
        gpa: Number(r.gpa ?? 0),
        absences: absAct?.rawScore != null ? Number(absAct.rawScore) : 0,
        rank: r.rank ?? 0,
      };
    });
    return {
      semester: selectedSemester
        ? `Semester ${selectedSemester.number}`
        : "Semester",
      students,
      stats: {
        count: statistics?.totalActiveStudents ?? students.length,
        avgGpa: Number(statistics?.classAverage ?? 0),
        passRate: Math.round(Number(statistics?.passRate ?? 0)),
        atRiskCount: statistics?.failedCount ?? 0,
      },
    };
  }, [statistics, selectedSemester]);

  const [searchParams, setSearchParams] = useSearchParams();
  const initialStudentCode = searchParams.get("student") || "";

  const [aiStatus, setAiStatus] = useState(null);
  const [statusError, setStatusError] = useState(null);

  const [language, setLanguage] = useState(initialPrefs.language);
  const [focusedStudentCode, setFocusedStudentCode] =
    useState(initialStudentCode);
  const [contextPanelOpen, setContextPanelOpen] = useState(false);

  const [sessions, setSessions] = useState(
    () => loadStoredSessions() || [createEmptySession(selectedClassName)],
  );
  const [activeSessionId, setActiveSessionId] = useState(() => {
    const stored = loadStoredSessions();
    return stored?.[0]?.id || sessions[0]?.id;
  });
  const [input, setInput] = useState("");
  const [isGenerating, setIsGenerating] = useState(false);
  const [copiedId, setCopiedId] = useState(null);

  const messagesEndRef = useRef(null);
  const textareaRef = useRef(null);

  // Load live Gemini configuration + year-scoped DB row counts
  useEffect(() => {
    const controller = new AbortController();
    api
      .getAiStatus(selectedYearId, { signal: controller.signal })
      .then((data) => {
        setAiStatus(data);
        setStatusError(null);
      })
      .catch((err) => {
        if (err?.name !== "AbortError") setStatusError(err.message);
      });
    return () => {
      controller.abort();
    };
  }, [selectedYearId, classes.length, statistics?.totalActiveStudents]);

  // Persist sessions in localStorage
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(sessions.slice(0, 20)));
    } catch {
      // ignore storage quota errors
    }
  }, [sessions]);

  const focusedStudent = useMemo(
    () =>
      classData.students.find((s) => s.code === focusedStudentCode) || null,
    [classData.students, focusedStudentCode],
  );

  const activeSession =
    sessions.find((s) => s.id === activeSessionId) || sessions[0];
  const currentLangObj =
    LANGUAGES.find((l) => l.code === language) || LANGUAGES[0];

  useEffect(() => {
    setFocusedStudentCode("");
  }, [selectedYearId]);

  useEffect(() => {
    if (
      focusedStudentCode &&
      classData.students.length > 0 &&
      !classData.students.some((s) => s.code === focusedStudentCode)
    ) {
      setFocusedStudentCode("");
    }
  }, [selectedClassId, classData.students, focusedStudentCode]);

  useEffect(() => {
    if (searchParams.get("student")) {
      setSearchParams({}, { replace: true });
    }
  }, [searchParams, setSearchParams]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [activeSession?.messages?.length, isGenerating]);

  const handleNewChat = useCallback(() => {
    const fresh = createEmptySession(selectedClassName);
    setSessions((prev) => [fresh, ...prev]);
    setActiveSessionId(fresh.id);
    setInput("");
    setTimeout(() => textareaRef.current?.focus(), 50);
  }, [selectedClassName]);

  useEffect(() => {
    if (!setHeaderActions) return;
    setHeaderActions(
      <div className="flex items-center gap-2">
        <div
          className="hidden sm:flex items-center border border-border-strong bg-surface p-0.5"
          role="group"
          aria-label="AI Response Language"
        >
          {LANGUAGES.map((lang) => (
            <button
              key={lang.code}
              type="button"
              onClick={() => setLanguage(lang.code)}
              className={`px-2.5 py-1 text-xs font-semibold transition-colors ${
                language === lang.code
                  ? "bg-[var(--btn-primary-bg)] text-[var(--btn-primary-ink)]"
                  : "text-muted hover:text-ink"
              }`}
            >
              {lang.short}
            </button>
          ))}
        </div>

        <button
          type="button"
          onClick={handleNewChat}
          className="inline-flex items-center gap-1.5 border border-[var(--btn-primary-bg)] bg-[var(--btn-primary-bg)] px-3.5 py-2 text-xs font-semibold text-[var(--btn-primary-ink)] hover:bg-[var(--btn-primary-hover)] transition-colors"
        >
          <Plus className="h-4 w-4" strokeWidth={1.7} />
          <span className="hidden sm:inline">New Chat</span>
        </button>

        <button
          type="button"
          onClick={() => setContextPanelOpen((v) => !v)}
          className="xl:hidden inline-flex items-center justify-center border border-border-strong bg-surface p-2 text-muted hover:text-ink"
          aria-label="Toggle class context panel"
        >
          {contextPanelOpen ? (
            <PanelRightClose className="h-4 w-4" />
          ) : (
            <PanelRightOpen className="h-4 w-4" />
          )}
        </button>
      </div>,
    );
    return () => setHeaderActions(null);
  }, [setHeaderActions, language, handleNewChat, contextPanelOpen]);

  const sendMessage = async (overrideText) => {
    const text = (overrideText ?? input).trim();
    if (!text || isGenerating || !activeSession) return;

    const nowTime = new Date().toLocaleTimeString([], {
      hour: "2-digit",
      minute: "2-digit",
    });

    const contextLabel = focusedStudent
      ? `${selectedClassName} • ${focusedStudent.name}`
      : `${selectedClassName} • Entire Class`;

    const userMsg = {
      id: `u-${Date.now()}`,
      role: "user",
      language,
      timestamp: nowTime,
      contextLabel,
      content: text,
    };

    const priorHistory = (activeSession.messages || [])
      .filter((m) => !m.isError && m.content)
      .slice(-16)
      .map((m) => ({
        role: m.role === "assistant" ? "model" : "user",
        content: m.content,
      }));

    const targetSessionId = activeSession.id;
    const nextTitle =
      activeSession.messages.length === 0
        ? text.length > 36
          ? `${text.slice(0, 36)}…`
          : text
        : activeSession.title;

    setSessions((prev) =>
      prev.map((s) =>
        s.id === targetSessionId
          ? {
              ...s,
              title: nextTitle,
              className: selectedClassName,
              updatedAt: "Just now",
              messages: [...s.messages, userMsg],
            }
          : s,
      ),
    );
    setInput("");
    setIsGenerating(true);

    try {
      const response = await api.sendAiChat({
        schoolYearId: selectedYearId || null,
        classId: selectedClassId || null,
        semesterId: selectedSemesterId || null,
        studentId: focusedStudent?.id || null,
        language,
        tone: initialPrefs.tone,
        message: text,
        history: priorHistory,
      });

      const summary = response.contextSummary;
      const metaParts = [
        response.model || "Gemini",
        response.schoolYearLabel || selectedYearLabel || null,
        summary
          ? `${summary.totalClasses} classes • ${summary.totalStudents} students • ${summary.totalGrades} grades`
          : null,
        summary?.promptTokens ? `${summary.promptTokens} tokens in` : null,
      ].filter(Boolean);

      const aiMsg = {
        id: `a-${Date.now()}`,
        role: "assistant",
        language,
        timestamp: new Date().toLocaleTimeString([], {
          hour: "2-digit",
          minute: "2-digit",
        }),
        contextLabel: focusedStudent
          ? `${selectedClassName} • ${focusedStudent.name}`
          : `${selectedClassName} • Full DB`,
        metaLabel: metaParts.join(" · "),
        content: response.reply,
      };

      setSessions((prev) =>
        prev.map((s) =>
          s.id === targetSessionId
            ? { ...s, messages: [...s.messages, aiMsg] }
            : s,
        ),
      );
    } catch (err) {
      const errMsg = {
        id: `e-${Date.now()}`,
        role: "assistant",
        isError: true,
        retryText: text,
        language,
        timestamp: new Date().toLocaleTimeString([], {
          hour: "2-digit",
          minute: "2-digit",
        }),
        contextLabel: "Gemini API Error",
        content: err.message || "Failed to get a response from Gemini.",
      };
      setSessions((prev) =>
        prev.map((s) =>
          s.id === targetSessionId
            ? { ...s, messages: [...s.messages, errMsg] }
            : s,
        ),
      );
    } finally {
      setIsGenerating(false);
    }
  };

  const handleCopy = (id, text) => {
    navigator.clipboard?.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 1800);
  };

  const handleRegenerate = (msgIndex) => {
    const priorUser = [...activeSession.messages]
      .slice(0, msgIndex)
      .reverse()
      .find((m) => m.role === "user");
    if (priorUser) sendMessage(priorUser.content);
  };

  const handleExportChat = () => {
    if (!activeSession?.messages.length) return;
    const lines = activeSession.messages.map(
      (m) =>
        `[${m.timestamp}] ${m.role === "user" ? "Teacher" : "Noqta"} (${m.contextLabel}):\n${m.content}\n`,
    );
    const blob = new Blob([lines.join("\n---\n\n")], {
      type: "text/plain;charset=utf-8",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `noqta-gemini-${selectedClassName.replace(/\s+/g, "_")}.txt`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleDeleteSession = (id) => {
    setSessions((prev) => {
      const remaining = prev.filter((s) => s.id !== id);
      if (remaining.length === 0) {
        const fresh = createEmptySession(selectedClassName);
        setActiveSessionId(fresh.id);
        return [fresh];
      }
      if (activeSessionId === id) {
        setActiveSessionId(remaining[0].id);
      }
      return remaining;
    });
  };

  const handleKeyDown = (e) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      sendMessage();
    }
  };

  const contextPanelContent = (
    <div className="flex h-full flex-col gap-4 p-4 overflow-y-auto">
      {/* Live Gemini & Full-DB Status Card */}
      <div className="border border-border-strong bg-[var(--btn-primary-bg)] p-4 text-[var(--btn-primary-ink)] space-y-3">
        <div className="flex items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider opacity-85">
            <Database className="h-3.5 w-3.5" strokeWidth={1.7} />
            Live Gemini Context
          </span>
          <span className="inline-flex items-center gap-1 border border-current px-2 py-0.5 font-mono text-[10px] font-semibold">
            {aiStatus?.configured ? "Connected" : "Offline"}
          </span>
        </div>

        <div>
          <h3 className="font-headline text-sm font-bold">
            {aiStatus?.model || "gemini-3.5-flash-lite"}
          </h3>
          <p className="text-[11px] opacity-75 mt-0.5">
            {aiStatus?.schoolYearLabel || selectedYearLabel
              ? `Scoped strictly to ${aiStatus?.schoolYearLabel || selectedYearLabel}`
              : "Scoped strictly to the active school year"}
          </p>
        </div>

        <div className="grid grid-cols-3 gap-2 text-center">
          <div className="border border-current/30 p-2">
            <div className="font-mono tabular-nums text-sm font-bold">
              {aiStatus?.totalClasses ?? classes.length}
            </div>
            <div className="text-[10px] opacity-75">Classes</div>
          </div>
          <div className="border border-current/30 p-2">
            <div className="font-mono tabular-nums text-sm font-bold">
              {aiStatus?.totalStudents ?? classData.stats.count}
            </div>
            <div className="text-[10px] opacity-75">Students</div>
          </div>
          <div className="border border-current/30 p-2">
            <div className="font-mono tabular-nums text-sm font-bold">
              {aiStatus?.totalGrades ?? 0}
            </div>
            <div className="text-[10px] opacity-75">Grades</div>
          </div>
        </div>
      </div>

      {/* Class, Semester & Optional Student Selectors */}
      <div className="border border-border-strong bg-surface p-4 space-y-3">
        <div className="space-y-1.5">
          <label
            htmlFor="ai-class-select"
            className="text-[11px] font-semibold uppercase tracking-wider text-muted"
          >
            Select Class
          </label>
          <select
            id="ai-class-select"
            value={selectedClassId || ""}
            onChange={(e) => {
              setSelectedClassId(e.target.value ? Number(e.target.value) : null);
              setFocusedStudentCode("");
            }}
            className="w-full border border-border-strong bg-surface px-3 py-2 text-xs font-medium text-ink focus:border-ink outline-none"
          >
            {classes.length === 0 && (
              <option value="">
                {selectedYearLabel
                  ? `No classes in ${selectedYearLabel}`
                  : "No classes imported yet"}
              </option>
            )}
            {classes.map((cls) => (
              <option key={cls.id} value={cls.id}>
                {cls.name} ({cls.studentCount ?? 0} active)
              </option>
            ))}
          </select>
        </div>

        {semesters.length > 0 && (
          <div className="space-y-1.5">
            <label
              htmlFor="ai-semester-select"
              className="text-[11px] font-semibold uppercase tracking-wider text-muted"
            >
              Active Semester
            </label>
            <select
              id="ai-semester-select"
              value={selectedSemesterId || ""}
              onChange={(e) =>
                setSelectedSemesterId(
                  e.target.value ? Number(e.target.value) : null,
                )
              }
              className="w-full border border-border-strong bg-surface px-3 py-2 text-xs font-medium text-ink focus:border-ink outline-none"
            >
              {semesters.map((sem) => (
                <option key={sem.id} value={sem.id}>
                  Semester {sem.number} ({Number(sem.weight ?? 0).toFixed(0)}%)
                </option>
              ))}
            </select>
          </div>
        )}

        <div className="space-y-1.5">
          <div className="flex items-center justify-between">
            <label
              htmlFor="focus-student-select"
              className="text-[11px] font-semibold uppercase tracking-wider text-muted"
            >
              Focus Student (Optional)
            </label>
            {focusedStudent && (
              <button
                type="button"
                onClick={() => setFocusedStudentCode("")}
                className="text-[11px] font-medium text-ink underline hover:opacity-70"
              >
                Clear
              </button>
            )}
          </div>
          <select
            id="focus-student-select"
            value={focusedStudentCode}
            onChange={(e) => setFocusedStudentCode(e.target.value)}
            className="w-full border border-border-strong bg-surface px-3 py-2 text-xs font-medium text-ink focus:border-ink outline-none"
          >
            <option value="">Entire Class ({selectedClassName})</option>
            {classData.students.map((s) => (
              <option key={s.code} value={s.code}>
                {s.name} ({s.code}) — {s.gpa.toFixed(2)}/20
              </option>
            ))}
          </select>
        </div>

        {/* Active Class Snapshot */}
        {activeClassObj && (
          <div className="grid grid-cols-3 gap-1.5 text-center pt-1">
            <div className="border border-hairline bg-rail p-2">
              <div className="font-mono tabular-nums text-xs font-bold text-ink">
                {classData.stats.avgGpa.toFixed(2)}
              </div>
              <div className="text-[10px] text-muted">Avg/20</div>
            </div>
            <div className="border border-hairline bg-rail p-2">
              <div className="font-mono tabular-nums text-xs font-bold text-ink">
                {classData.stats.passRate}%
              </div>
              <div className="text-[10px] text-muted">Pass</div>
            </div>
            <div className="border border-hairline bg-rail p-2">
              <div className="font-mono tabular-nums text-xs font-bold text-ink">
                {classData.stats.atRiskCount}
              </div>
              <div className="text-[10px] text-muted">At-Risk</div>
            </div>
          </div>
        )}

        {focusedStudent && (
          <div className="border border-border-strong bg-rail p-3 text-xs space-y-1.5">
            <div className="flex items-center justify-between">
              <span className="font-mono text-[11px] font-semibold text-ink">
                {focusedStudent.code}
              </span>
              <span
                className={`font-mono tabular-nums font-bold px-2 py-0.5 border ${
                  focusedStudent.gpa < 10
                    ? "border-border-strong bg-surface text-ink"
                    : "border-[var(--btn-primary-bg)] bg-[var(--btn-primary-bg)] text-[var(--btn-primary-ink)]"
                }`}
              >
                {focusedStudent.gpa.toFixed(2)}/20
              </span>
            </div>
            <div className="flex justify-between text-muted font-mono tabular-nums text-[11px]">
              <span>Exams: {focusedStudent.examTotal.toFixed(2)}</span>
              <span>IA: {focusedStudent.iaTotal.toFixed(2)}</span>
              <span>Abs: {focusedStudent.absences}</span>
            </div>
          </div>
        )}
      </div>

      {/* Mobile Language Switcher */}
      <div className="sm:hidden border border-border-strong bg-surface p-3.5">
        <div className="flex items-center gap-1.5 text-xs font-semibold text-muted mb-2">
          <Languages className="h-3.5 w-3.5" />
          Response Language
        </div>
        <div className="grid grid-cols-4 gap-1.5">
          {LANGUAGES.map((lang) => (
            <button
              key={lang.code}
              type="button"
              onClick={() => setLanguage(lang.code)}
              className={`py-1.5 text-xs font-semibold border transition-colors ${
                language === lang.code
                  ? "border-[var(--btn-primary-bg)] bg-[var(--btn-primary-bg)] text-[var(--btn-primary-ink)]"
                  : "border-hairline bg-rail text-muted"
              }`}
            >
              {lang.short}
            </button>
          ))}
        </div>
      </div>

      {/* Recent Chats */}
      <div className="flex-1 min-h-0 flex flex-col">
        <div className="flex items-center justify-between mb-2 px-1">
          <span className="text-xs font-semibold uppercase tracking-wider text-muted">
            Saved Chats
          </span>
          <button
            type="button"
            onClick={handleExportChat}
            disabled={!activeSession?.messages.length}
            className="inline-flex items-center gap-1 text-xs font-medium text-ink underline hover:opacity-70 disabled:opacity-40 disabled:no-underline"
          >
            <Download className="h-3.5 w-3.5" />
            Export
          </button>
        </div>

        <div className="space-y-1.5 overflow-y-auto pr-1">
          {sessions.map((session) => {
            const isActive = session.id === activeSession?.id;
            return (
              <div
                key={session.id}
                className={`group flex items-center gap-2 border px-3 py-2.5 text-xs transition-colors cursor-pointer ${
                  isActive
                    ? "border-border-strong border-l-[3px] border-l-ink bg-rail text-ink font-semibold"
                    : "border-transparent text-muted hover:bg-rail hover:text-ink"
                }`}
                onClick={() => {
                  setActiveSessionId(session.id);
                  setContextPanelOpen(false);
                }}
              >
                <MessageSquare className="h-3.5 w-3.5 shrink-0" />
                <div className="min-w-0 flex-1">
                  <p className="truncate">{session.title}</p>
                  <p className="text-[10px] opacity-75 font-mono">
                    {session.className || "Workspace"} • {session.updatedAt}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    handleDeleteSession(session.id);
                  }}
                  className="opacity-0 group-hover:opacity-100 p-1 hover:bg-subtle hover:text-ink transition-opacity"
                  aria-label="Delete conversation"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );

  return (
    <div className="relative flex h-[calc(100vh-4rem)] overflow-hidden bg-canvas">
      <div className="flex flex-1 flex-col min-w-0">
        {/* Warning banner when Gemini API key is missing or unreachable */}
        {(statusError || (aiStatus && !aiStatus.configured)) && (
          <div className="shrink-0 border-b border-border-strong bg-surface px-4 sm:px-6 py-2.5 text-xs font-medium text-ink flex items-center gap-2">
            <AlertTriangle className="h-4 w-4 text-muted shrink-0" />
            <span>
              {statusError
                ? `Could not check Gemini status: ${statusError}`
                : "GEMINI_API_KEY is not configured on the backend. Add it to Backend/.env and restart Spring Boot."}
            </span>
          </div>
        )}

        <div className="flex-1 overflow-y-auto px-4 sm:px-6 lg:px-8 py-6">
          <div className="mx-auto max-w-3xl space-y-5">
            {activeSession.messages.length === 0 ? (
              <div className="py-8 sm:py-12 space-y-8">
                <div className="text-center space-y-3">
                  <div className="mx-auto inline-flex h-12 w-12 items-center justify-center border border-border-strong bg-rail text-ink">
                    <Sparkles className="h-6 w-6" strokeWidth={1.6} />
                  </div>
                  <h2 className="font-headline text-2xl sm:text-3xl font-bold text-ink">
                    Noqta — Powered by Gemini
                  </h2>
                  <p className="mx-auto max-w-lg text-sm text-muted">
                    Connected directly to your entire PostgreSQL database (
                    <span className="font-mono font-semibold text-ink">
                      {aiStatus?.totalClasses ?? classes.length} classes,{" "}
                      {aiStatus?.totalStudents ?? classData.stats.count} students,{" "}
                      {aiStatus?.totalGrades ?? 0} grades
                    </span>
                    ). Select a class and optionally a student on the right, then ask anything in Français, العربية, Darija, or English.
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {QUICK_PROMPTS.map((item) => {
                    const Icon = item.icon;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() =>
                          sendMessage(
                            item.buildPrompt(
                              selectedClassName,
                              focusedStudent,
                              currentLangObj.label,
                            ),
                          )
                        }
                        className="group text-left border border-border-strong bg-surface p-4 hover:bg-rail transition-colors"
                      >
                        <div className="flex items-center gap-2.5 mb-1.5">
                          <span className="inline-flex h-8 w-8 items-center justify-center border border-hairline bg-rail text-ink group-hover:bg-[var(--btn-primary-bg)] group-hover:text-[var(--btn-primary-ink)] group-hover:border-[var(--btn-primary-bg)] transition-colors">
                            <Icon className="h-4 w-4" strokeWidth={1.7} />
                          </span>
                          <span className="font-headline text-sm font-semibold text-ink">
                            {item.title}
                          </span>
                        </div>
                        <p className="text-xs text-muted leading-relaxed">
                          {item.description}
                        </p>
                      </button>
                    );
                  })}
                </div>
              </div>
            ) : (
              activeSession.messages.map((msg, idx) => {
                const isUser = msg.role === "user";
                const isRtl = msg.language === "AR" || msg.language === "DARIJA";
                return (
                  <div
                    key={msg.id}
                    className={`flex gap-3 ${isUser ? "justify-end" : "justify-start"}`}
                  >
                    {!isUser && (
                      <div
                        className={`mt-1 flex h-8 w-8 shrink-0 items-center justify-center border ${
                          msg.isError
                            ? "border-border-strong bg-surface text-ink"
                            : "border-[var(--btn-primary-bg)] bg-[var(--btn-primary-bg)] text-[var(--btn-primary-ink)]"
                        }`}
                      >
                        {msg.isError ? (
                          <AlertCircle className="h-4 w-4" />
                        ) : (
                          <Sparkles className="h-4 w-4" />
                        )}
                      </div>
                    )}

                    <div
                      className={`max-w-[88%] sm:max-w-[82%] space-y-1.5 ${
                        isUser ? "items-end" : "items-start"
                      }`}
                    >
                      <div
                        className={`flex flex-wrap items-center gap-2 text-[11px] text-muted ${
                          isUser ? "justify-end" : "justify-start"
                        }`}
                      >
                        <span className="font-mono">{msg.contextLabel}</span>
                        <span>•</span>
                        <span className="font-mono tabular-nums">
                          {msg.timestamp}
                        </span>
                      </div>

                      <div
                        dir={isRtl && !msg.isError ? "rtl" : "ltr"}
                        className={`border px-4 py-3 text-sm space-y-1.5 ${
                          isUser
                            ? "border-[var(--btn-primary-bg)] bg-[var(--btn-primary-bg)] text-[var(--btn-primary-ink)]"
                            : msg.isError
                              ? "border-border-strong border-l-[3px] border-l-ink bg-surface text-ink"
                              : "border-border-strong bg-surface text-ink"
                        }`}
                      >
                        {isUser ? (
                          <p className="whitespace-pre-wrap leading-relaxed">
                            {msg.content}
                          </p>
                        ) : msg.isError ? (
                          <p className="whitespace-pre-wrap text-xs font-medium">
                            {msg.content}
                          </p>
                        ) : (
                          renderMarkdown(msg.content)
                        )}
                      </div>

                      {!isUser && (
                        <div className="flex flex-wrap items-center gap-2 pt-0.5">
                          {!msg.isError && (
                            <button
                              type="button"
                              onClick={() => handleCopy(msg.id, msg.content)}
                              className="inline-flex items-center gap-1 px-2 py-1 text-[11px] font-medium text-muted hover:bg-subtle hover:text-ink transition-colors"
                            >
                              {copiedId === msg.id ? (
                                <>
                                  <Check className="h-3.5 w-3.5 text-ink" />
                                  Copied
                                </>
                              ) : (
                                <>
                                  <Copy className="h-3.5 w-3.5" />
                                  Copy
                                </>
                              )}
                            </button>
                          )}
                          {(idx > 0 || msg.isError) && (
                            <button
                              type="button"
                              onClick={() =>
                                msg.isError && msg.retryText
                                  ? sendMessage(msg.retryText)
                                  : handleRegenerate(idx)
                              }
                              disabled={isGenerating}
                              className="inline-flex items-center gap-1 px-2 py-1 text-[11px] font-medium text-muted hover:bg-subtle hover:text-ink transition-colors disabled:opacity-40"
                            >
                              <RotateCcw className="h-3.5 w-3.5" />
                              {msg.isError ? "Retry" : "Regenerate"}
                            </button>
                          )}
                          {msg.metaLabel && (
                            <span className="ml-auto font-mono text-[10px] text-muted">
                              {msg.metaLabel}
                            </span>
                          )}
                        </div>
                      )}
                    </div>
                  </div>
                );
              })
            )}

            {isGenerating && (
              <div className="flex gap-3 justify-start">
                <div className="mt-1 flex h-8 w-8 shrink-0 items-center justify-center border border-[var(--btn-primary-bg)] bg-[var(--btn-primary-bg)] text-[var(--btn-primary-ink)]">
                  <Sparkles className="h-4 w-4 animate-pulse" />
                </div>
                <div className="border border-border-strong bg-surface px-4 py-3 text-sm text-muted flex items-center gap-2">
                  <span className="h-1.5 w-1.5 bg-ink animate-bounce" />
                  <span className="h-1.5 w-1.5 bg-ink animate-bounce [animation-delay:150ms]" />
                  <span className="h-1.5 w-1.5 bg-ink animate-bounce [animation-delay:300ms]" />
                  <span className="ml-1 text-xs">
                    Sending live database context to Gemini…
                  </span>
                </div>
              </div>
            )}

            <div ref={messagesEndRef} />
          </div>
        </div>

        {/* Input Composer */}
        <div className="shrink-0 border-t border-border-strong bg-surface px-4 sm:px-6 lg:px-8 py-3.5">
          <div className="mx-auto max-w-3xl space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 border border-hairline bg-rail px-2.5 py-1 text-[11px] font-medium text-muted">
                <GraduationCap className="h-3.5 w-3.5 text-ink" strokeWidth={1.7} />
                {selectedClassName}
              </span>
              {selectedSemester && (
                <span className="inline-flex items-center border border-hairline bg-rail px-2.5 py-1 font-mono text-[11px] text-muted">
                  S{selectedSemester.number}
                </span>
              )}
              {focusedStudent && (
                <span className="inline-flex items-center gap-1.5 border border-[var(--btn-primary-bg)] bg-[var(--btn-primary-bg)] px-2.5 py-1 text-[11px] font-semibold text-[var(--btn-primary-ink)]">
                  <User className="h-3.5 w-3.5" />
                  {focusedStudent.name} ({focusedStudent.gpa.toFixed(2)}/20)
                  <button
                    type="button"
                    onClick={() => setFocusedStudentCode("")}
                    className="ml-0.5 hover:opacity-70"
                    aria-label="Clear focused student"
                  >
                    <X className="h-3 w-3" />
                  </button>
                </span>
              )}
              <span className="ml-auto hidden sm:inline font-mono text-[11px] text-muted">
                {aiStatus?.model || "gemini-3.5-flash-lite"} · {currentLangObj.label}
              </span>
            </div>

            <div className="flex items-end gap-2 border border-border-strong bg-surface p-2">
              <textarea
                ref={textareaRef}
                rows={1}
                value={input}
                dir={currentLangObj.rtl ? "rtl" : "ltr"}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={handleKeyDown}
                placeholder={
                  currentLangObj.rtl
                    ? `اطرح سؤالك حول قسم ${selectedClassName}...`
                    : `Ask Gemini about ${focusedStudent ? focusedStudent.name : selectedClassName} or any class in your database...`
                }
                className="max-h-36 flex-1 resize-none border-0 bg-transparent px-2.5 py-2 text-sm text-ink placeholder:text-muted focus:ring-0 outline-none"
              />
              <button
                type="button"
                onClick={() => sendMessage()}
                disabled={!input.trim() || isGenerating}
                className="inline-flex h-10 w-10 shrink-0 items-center justify-center border border-[var(--btn-primary-bg)] bg-[var(--btn-primary-bg)] text-[var(--btn-primary-ink)] hover:bg-[var(--btn-primary-hover)] disabled:opacity-40 transition-colors"
                aria-label="Send message"
              >
                <Send className="h-4 w-4" strokeWidth={1.7} />
              </button>
            </div>
          </div>
        </div>
      </div>

      <aside className="hidden xl:flex w-80 shrink-0 flex-col border-l border-border-strong bg-surface">
        {contextPanelContent}
      </aside>

      {contextPanelOpen && (
        <div className="xl:hidden fixed inset-0 z-40 flex justify-end">
          <div
            className="fixed inset-0 bg-black/50"
            onClick={() => setContextPanelOpen(false)}
          />
          <div className="relative z-10 flex w-80 max-w-[85vw] flex-col border-l border-border-strong bg-surface">
            <div className="flex items-center justify-between border-b border-hairline px-4 py-3">
              <span className="font-headline text-sm font-bold text-ink">
                Class Context &amp; Chats
              </span>
              <button
                type="button"
                onClick={() => setContextPanelOpen(false)}
                className="border border-hairline p-1.5 text-muted hover:text-ink hover:border-border-strong"
                aria-label="Close context panel"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            {contextPanelContent}
          </div>
        </div>
      )}
    </div>
  );
}
