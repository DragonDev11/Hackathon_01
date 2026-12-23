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
} from "lucide-react";

const ENABLE_LIVE_AI = false;
const API_BASE_URL = import.meta.env.VITE_API_URL || "http://localhost:8000";

const LANGUAGES = [
  { code: "FR", label: "Français", short: "FR", rtl: false },
  { code: "AR", label: "العربية", short: "AR", rtl: true },
  { code: "DARIJA", label: "Darija", short: "DAR", rtl: false },
  { code: "EN", label: "English", short: "EN", rtl: false },
];

const CLASS_CONTEXT_DATA = {
  "2BAC PC1": {
    semester: "Semester 1",
    avgGpa: 13.84,
    passRate: 84,
    students: [
      {
        code: "M134092811",
        name: "Youssef El Amrani",
        gpa: 16.4,
        exam: 16.5,
        ia: 16.3,
        absences: 0,
      },
      {
        code: "M134092814",
        name: "Hiba Chraibi",
        gpa: 15.75,
        exam: 15.5,
        ia: 16.0,
        absences: 1,
      },
      {
        code: "M134092819",
        name: "Othmane Berrada",
        gpa: 12.6,
        exam: 12.0,
        ia: 13.2,
        absences: 2,
      },
      {
        code: "M134092823",
        name: "Salma Benali",
        gpa: 8.25,
        exam: 7.5,
        ia: 9.0,
        absences: 5,
      },
      {
        code: "M134092827",
        name: "Amine Tazi",
        gpa: 9.1,
        exam: 8.5,
        ia: 9.7,
        absences: 4,
      },
    ],
  },
  "1BAC SE2": {
    semester: "Semester 1",
    avgGpa: 12.92,
    passRate: 79,
    students: [
      {
        code: "M145102101",
        name: "Aya Mansouri",
        gpa: 17.1,
        exam: 17.0,
        ia: 17.2,
        absences: 0,
      },
      {
        code: "M145102108",
        name: "Mehdi Fassi",
        gpa: 13.4,
        exam: 13.0,
        ia: 13.8,
        absences: 1,
      },
      {
        code: "M145102115",
        name: "Kenza Idrissi",
        gpa: 9.45,
        exam: 9.0,
        ia: 9.9,
        absences: 3,
      },
      {
        code: "M145102122",
        name: "Saad Lahlou",
        gpa: 7.8,
        exam: 7.0,
        ia: 8.6,
        absences: 6,
      },
    ],
  },
  "TC S1": {
    semester: "Semester 1",
    avgGpa: 13.15,
    passRate: 83,
    students: [
      {
        code: "M156204301",
        name: "Ines Bennani",
        gpa: 16.85,
        exam: 16.5,
        ia: 17.2,
        absences: 0,
      },
      {
        code: "M156204309",
        name: "Adam Kettani",
        gpa: 11.9,
        exam: 11.5,
        ia: 12.3,
        absences: 2,
      },
      {
        code: "M156204317",
        name: "Rania Alaoui",
        gpa: 8.9,
        exam: 8.0,
        ia: 9.8,
        absences: 4,
      },
    ],
  },
};

const QUICK_PROMPTS = [
  {
    id: "remarks",
    title: "Massar Report Card Remarks",
    description:
      "Generate concise appreciation notes ready to paste into Massar.",
    icon: FileText,
    buildPrompt: (cls, student, lang) =>
      student
        ? `Draft a concise Massar report card remark in ${lang} for ${student.name} (${student.code}) in ${cls} with a ${student.gpa.toFixed(2)}/20 GPA.`
        : `Generate concise Massar report card remarks in ${lang} for top performers, average students, and at-risk students in ${cls}.`,
  },
  {
    id: "at-risk",
    title: "At-Risk Remediation Plan",
    description:
      "Flag students below 10/20 and suggest targeted support steps.",
    icon: AlertTriangle,
    buildPrompt: (cls, student, lang) =>
      student
        ? `Create a 2-week remediation plan in ${lang} for ${student.name} (${student.gpa.toFixed(2)}/20, ${student.absences} absences) in ${cls}.`
        : `Analyze all at-risk students (< 10/20) in ${cls} and propose a practical 2-week remediation plan in ${lang}.`,
  },
  {
    id: "parent-note",
    title: "Parent-Teacher Message",
    description:
      "Write a constructive note for parents on progress or attendance.",
    icon: Users,
    buildPrompt: (cls, student, lang) =>
      student
        ? `Write a polite, constructive message to ${student.name}'s parents in ${lang} about their current ${student.gpa.toFixed(2)}/20 average and ${student.absences} absences.`
        : `Draft a brief semester progress update message in ${lang} for parents of ${cls} highlighting strengths and exam preparation tips.`,
  },
  {
    id: "lesson-focus",
    title: "Next Lesson Focus",
    description:
      "Identify class-wide gaps from Exam vs. Integrated Activities.",
    icon: BookOpen,
    buildPrompt: (cls, _student, lang) =>
      `Based on ${cls} exam scores vs. integrated activities, what should I prioritize in my next revision session? Respond in ${lang}.`,
  },
];

function createEmptySession(classId) {
  return {
    id: `chat-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    title: "New Pedagogical Chat",
    classId,
    updatedAt: "Just now",
    messages: [],
  };
}

function buildDemoReply({ prompt, classId, classInfo, student, language }) {
  const atRisk = classInfo.students.filter((s) => s.gpa < 10);
  const top = [...classInfo.students].sort((a, b) => b.gpa - a.gpa)[0];
  const lower = prompt.toLowerCase();

  if (language === "AR") {
    if (student) {
      const status =
        student.gpa >= 14
          ? "نتائج متميزة ومجهود منتظم طيلة الدورة."
          : student.gpa >= 10
            ? "مستوى مستقر وقابل للتحسن مع مزيد من التركيز في الفروض الكتابية."
            : "يحتاج إلى مواكبة فردية ودعم مركز لتجاوز التعثرات قبل نهاية الدورة.";
      return `بناءً على معطيات قسم **${classId}** للتلميذ(ة) **${student.name}** (${student.code}):\n\n• **المعدل العام:** ${student.gpa.toFixed(2)}/20 (الفروض: ${student.exam.toFixed(2)}/20 | الأنشطة المندمجة: ${student.ia.toFixed(2)}/20)\n• **الغيابات المسجلة:** ${student.absences} حصص\n\n**ملاحظة مقترحة لمنظومة مسار:**\n«${status}»\n\n**خطوات عملية للأسبوعين القادمين:**\n• تخصيص سلسلة تمارين تطبيقية مركزة حول محاور الفرض الأخير.\n• تتبع إنجاز دفتر الدروس والمشاركة الصفية لرفع نقطة الأنشطة المندمجة.\n• التواصل مع ولي الأمر في حال استمرار الغياب.`;
    }
    return `تحليل سريع لقسم **${classId}** (المعدل العام: ${classInfo.avgGpa.toFixed(2)}/20 | نسبة النجاح: ${classInfo.passRate}%):\n\n• **التلاميذ المتفوقون:** يتصدر القسم **${top.name}** بمعدل ${top.gpa.toFixed(2)}/20.\n• **التلاميذ في وضعية تعثر (< 10/20):** ${atRisk.length} تلاميذ (${atRisk.map((s) => `${s.name} ${s.gpa.toFixed(2)}/20`).join("، ")}).\n\n**توصيات بيداغوجية:**\n• برمجة حصة دعم جماعي لتمارين الفروض الكتابية قبل التصحيح النهائي.\n• إشراك التلاميذ المتعثرين في أنشطة صفية موجهة لرفع نقطة المشاركة.\n• إرسال إشعارات تربوية لأولياء الأمور لتقليص الغيابات.`;
  }

  if (language === "DARIJA") {
    if (student) {
      return `ها التحليل ديال **${student.name}** (${student.code}) فـ **${classId}**:\n\n• **المعدل الحالي:** ${student.gpa.toFixed(2)}/20 (الفروض: ${student.exam.toFixed(2)}/20 | الأنشطة: ${student.ia.toFixed(2)}/20)\n• **الغيابات:** ${student.absences}\n\n**ملاحظة واجدة لمسار / أولياء الأمور:**\n${
        student.gpa < 10
          ? `التلميذ(ة) عندو إمكانيات مزيانة ولكن خاصو متابعة قريبة فـ التمارين و ينقص من الغياب باش يطلع فوق 10/20 قبل آخر الدورة.`
          : `مستوى مزيان ومجهود واضح فـ القسم، خاص غير الاستمرارية فـ المراجعة باش يحافظ على هاد الوتيرة.`
      }\n\n**شنو تقدر دير هاد السيمانة:**\n• عطيه 2 تمارين قصار فـ بداية الحصة باش يرجع الثقة.\n• راقب الدفتر والمشاركة باش يستافد من نقطة الأنشطة المندمجة.`;
    }
    return `ملخص سريع لقسم **${classId}** (المعدل: ${classInfo.avgGpa.toFixed(2)}/20 | النجاح: ${classInfo.passRate}%):\n\n• **أحسن نقطة:** ${top.name} (${top.gpa.toFixed(2)}/20)\n• **اللي خاصهم دعم (< 10/20):** ${atRisk.map((s) => `${s.name} (${s.gpa.toFixed(2)}/20)`).join("، ")}\n\n**خطة عملية:**\n• خصص 20 دقيقة فـ الحصة الجاية لتصحيح الأخطاء اللي تكررات فـ الفرض الكتابي.\n• دير مجموعات ثنائية (تلميذ متفوق مع تلميذ متعثر) فـ التمارين التطبيقية.\n• تواصل مع والدي التلاميذ اللي عندهم كثر من 3 غيابات.`;
  }

  if (language === "FR") {
    if (student) {
      const remark =
        student.gpa >= 14
          ? "Très bon travail. Élève sérieux(se), régulier(ère) et impliqué(e) en classe. Continuez ainsi."
          : student.gpa >= 10
            ? "Résultats satisfaisants dans l'ensemble. Un effort supplémentaire sur les devoirs écrits permettra de progresser davantage."
            : "Résultats insuffisants ce semestre. Une reprise méthodique des notions de base et une assiduité régulière sont indispensables.";
      return `Synthèse pour **${student.name}** (${student.code}) — **${classId}** :\n\n• **Moyenne actuelle :** ${student.gpa.toFixed(2)}/20 (Examens : ${student.exam.toFixed(2)}/20 | Activités intégrées : ${student.ia.toFixed(2)}/20)\n• **Absences :** ${student.absences}\n\n**Appréciation Massar prête à copier :**\n« ${remark} »\n\n**Actions recommandées (2 semaines) :**\n• Donner une fiche de révision ciblée sur les erreurs récurrentes du dernier contrôle.\n• Valoriser la participation orale et la tenue du cahier pour sécuriser la note d'IA.\n• Planifier un bref échange avec les parents si les absences persistent.`;
    }
    return `Analyse pédagogique de **${classId}** (Moyenne : ${classInfo.avgGpa.toFixed(2)}/20 | Réussite : ${classInfo.passRate}%) :\n\n• **Tête de classe :** ${top.name} (${top.gpa.toFixed(2)}/20).\n• **Élèves en difficulté (< 10/20) :** ${atRisk.length} élèves — ${atRisk.map((s) => `${s.name} (${s.gpa.toFixed(2)}/20)`).join(", ")}.\n\n**Recommandations immédiates :**\n• Consacrer la prochaine séance à une remédiation ciblée sur les exercices écrits où l'écart Examens / Activités intégrées est le plus marqué.\n• Former des binômes de tutorat entre élèves > 15/20 et élèves < 10/20.\n• Envoyer un rappel bienveillant aux familles des élèves cumulant 4+ absences.`;
  }

  // English default
  if (student) {
    const tone =
      student.gpa >= 14
        ? "Strong, consistent performance across both written exams and classroom activities."
        : student.gpa >= 10
          ? "Solid baseline with clear room to push into the 14+/20 tier through structured exam practice."
          : "Currently below the 10/20 passing threshold and needs targeted 2-week remediation.";
    return `Context summary for **${student.name}** (${student.code}) in **${classId}**:\n\n• **Normalized GPA:** ${student.gpa.toFixed(2)}/20 (Exams: ${student.exam.toFixed(2)}/20 | Integrated Activities: ${student.ia.toFixed(2)}/20)\n• **Absences:** ${student.absences}\n\n**Suggested Massar Remark:**\n"${tone}"\n\n**Recommended Next Steps:**\n• Assign a focused 15-minute review sheet covering the lowest-scoring exam questions.\n• Track notebook completion and in-class participation to boost the /20 Integrated Activities score.\n• Share a constructive progress update with parents regarding attendance (${student.absences} recorded absences).`;
  }

  if (lower.includes("parent")) {
    return `Draft Parent Update for **${classId}** (${classInfo.semester}):\n\nDear Parents,\n\nWe are mid-way through ${classInfo.semester} in ${classId}, with a class average of ${classInfo.avgGpa.toFixed(2)}/20 and a ${classInfo.passRate}% passing rate. Students are showing strong engagement in Integrated Activities; our focus for the next two weeks is strengthening written exam methodology and maintaining consistent attendance.\n\nThank you for your continued support.`;
  }

  return `Pedagogical overview for **${classId}** (Class Avg: ${classInfo.avgGpa.toFixed(2)}/20 | Pass Rate: ${classInfo.passRate}%):\n\n• **Top Performer:** ${top.name} at ${top.gpa.toFixed(2)}/20.\n• **At-Risk Group (< 10/20):** ${atRisk.length} students — ${atRisk.map((s) => `${s.name} (${s.gpa.toFixed(2)}/20)`).join(", ")}.\n\n**Action Plan:**\n• Run a 25-minute guided correction of the last written exam focusing on methodology.\n• Pair at-risk students with peer mentors during in-class exercises to lift both exam readiness and participation scores.\n• Follow up early with parents of students who have 4+ absences before final Massar export.`;
}

function renderFormattedText(content) {
  return content.split("\n").map((line, idx) => {
    if (!line.trim()) return <div key={idx} className="h-2" />;
    const parts = line.split(/(\*\*.*?\*\*)/g);
    const rendered = parts.map((part, pIdx) =>
      part.startsWith("**") && part.endsWith("**") ? (
        <strong key={pIdx} className="font-semibold text-light-on-surface">
          {part.slice(2, -2)}
        </strong>
      ) : (
        <span key={pIdx}>{part}</span>
      ),
    );

    if (line.trim().startsWith("•")) {
      return (
        <div key={idx} className="flex gap-2 pl-1">
          <span className="text-light-primary font-bold">•</span>
          <span className="flex-1">
            {rendered
              .slice(0)
              .map((node, nIdx) =>
                nIdx === 0 && typeof node.props?.children === "string"
                  ? node.props.children.replace(/^•\s*/, "")
                  : node,
              )}
          </span>
        </div>
      );
    }

    return (
      <p key={idx} className="leading-relaxed">
        {rendered}
      </p>
    );
  });
}

export default function ChatAIPage() {
  const outlet = useOutletContext() || {};
  const selectedClass = outlet.selectedClass || "2BAC PC1";
  const setHeaderActions = outlet.setHeaderActions;

  const [searchParams, setSearchParams] = useSearchParams();
  const initialStudentCode = searchParams.get("student") || "";

  const [language, setLanguage] = useState("FR");
  const [focusedStudentCode, setFocusedStudentCode] =
    useState(initialStudentCode);
  const [contextPanelOpen, setContextPanelOpen] = useState(false);

  const [sessions, setSessions] = useState(() => [
    {
      id: "chat-welcome",
      title: "Semester 1 At-Risk Review",
      classId: selectedClass,
      updatedAt: "Today",
      messages: [
        {
          id: "m-1",
          role: "assistant",
          language: "FR",
          timestamp: "09:15",
          contextLabel: `${selectedClass} • Entire Class`,
          content:
            "Bonjour Professeur ! Je suis votre assistant pédagogique **MassarAI**, connecté aux notes de **" +
            selectedClass +
            "**.\n\nJe peux rédiger vos appréciations Massar, repérer les élèves en difficulté (< 10/20), ou préparer un plan de remédiation en **Français, العربية, Darija ou English**.",
        },
      ],
    },
  ]);
  const [activeSessionId, setActiveSessionId] = useState("chat-welcome");
  const [input, setInput] = useState("");
  const [isGenerating, setIsGenerating] = useState(false);
  const [copiedId, setCopiedId] = useState(null);

  const messagesEndRef = useRef(null);
  const textareaRef = useRef(null);

  const classInfo =
    CLASS_CONTEXT_DATA[selectedClass] || CLASS_CONTEXT_DATA["2BAC PC1"];
  const atRiskStudents = useMemo(
    () => classInfo.students.filter((s) => s.gpa < 10),
    [classInfo],
  );
  const focusedStudent = useMemo(
    () => classInfo.students.find((s) => s.code === focusedStudentCode) || null,
    [classInfo, focusedStudentCode],
  );

  const activeSession =
    sessions.find((s) => s.id === activeSessionId) || sessions[0];
  const currentLangObj =
    LANGUAGES.find((l) => l.code === language) || LANGUAGES[0];

  // Reset focused student if switching classes and student isn't in new class
  useEffect(() => {
    if (
      focusedStudentCode &&
      !classInfo.students.some((s) => s.code === focusedStudentCode)
    ) {
      setFocusedStudentCode("");
    }
  }, [selectedClass, classInfo, focusedStudentCode]);

  // Clear student query param after reading once
  useEffect(() => {
    if (searchParams.get("student")) {
      setSearchParams({}, { replace: true });
    }
  }, [searchParams, setSearchParams]);

  // Auto-scroll to newest message
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [activeSession?.messages?.length, isGenerating]);

  const handleNewChat = useCallback(() => {
    const fresh = createEmptySession(selectedClass);
    setSessions((prev) => [fresh, ...prev]);
    setActiveSessionId(fresh.id);
    setInput("");
    setTimeout(() => textareaRef.current?.focus(), 50);
  }, [selectedClass]);

  // Wire top-bar actions into AppLayout
  useEffect(() => {
    if (!setHeaderActions) return;
    setHeaderActions(
      <div className="flex items-center gap-2">
        <div
          className="hidden sm:flex items-center rounded-2xl border border-light-outline-variant bg-light-surface-container-low p-0.5"
          role="group"
          aria-label="AI Response Language"
        >
          {LANGUAGES.map((lang) => (
            <button
              key={lang.code}
              type="button"
              onClick={() => setLanguage(lang.code)}
              className={`px-2.5 py-1 text-xs font-semibold rounded-xl transition-colors ${
                language === lang.code
                  ? "bg-light-primary text-light-on-primary shadow-sm"
                  : "text-light-on-surface-variant hover:text-light-on-surface"
              }`}
            >
              {lang.short}
            </button>
          ))}
        </div>

        <button
          type="button"
          onClick={handleNewChat}
          className="inline-flex items-center gap-1.5 rounded-2xl bg-light-primary px-3.5 py-2 text-xs font-semibold text-light-on-primary hover:bg-light-primary-container transition-colors shadow-sm"
        >
          <Plus className="h-4 w-4" />
          <span className="hidden sm:inline">New Chat</span>
        </button>

        <button
          type="button"
          onClick={() => setContextPanelOpen((v) => !v)}
          className="xl:hidden inline-flex items-center justify-center rounded-2xl border border-light-outline-variant bg-light-surface p-2 text-light-on-surface-variant hover:text-light-on-surface"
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

    const userMsg = {
      id: `u-${Date.now()}`,
      role: "user",
      language,
      timestamp: nowTime,
      contextLabel: focusedStudent
        ? `${selectedClass} • ${focusedStudent.name}`
        : `${selectedClass} • Entire Class`,
      content: text,
    };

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
              classId: selectedClass,
              updatedAt: "Just now",
              messages: [...s.messages, userMsg],
            }
          : s,
      ),
    );
    setInput("");
    setIsGenerating(true);

    try {
      let replyText = "";
      if (ENABLE_LIVE_AI) {
        const token = sessionStorage.getItem("massarai_session_token");
        const res = await fetch(`${API_BASE_URL}/ai/chat`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            ...(token ? { Authorization: `Bearer ${token}` } : {}),
          },
          body: JSON.stringify({
            message: text,
            class_id: selectedClass,
            student_code: focusedStudent?.code || null,
            language,
          }),
        });
        if (!res.ok) throw new Error("AI service unavailable");
        const data = await res.json();
        replyText = data.reply || data.response || "No response received.";
      } else {
        await new Promise((r) => setTimeout(r, 650));
        replyText = buildDemoReply({
          prompt: text,
          classId: selectedClass,
          classInfo,
          student: focusedStudent,
          language,
        });
      }

      const aiMsg = {
        id: `a-${Date.now()}`,
        role: "assistant",
        language,
        timestamp: new Date().toLocaleTimeString([], {
          hour: "2-digit",
          minute: "2-digit",
        }),
        contextLabel: focusedStudent
          ? `${selectedClass} • ${focusedStudent.name} (${focusedStudent.gpa.toFixed(2)}/20)`
          : `${selectedClass} • Avg ${classInfo.avgGpa.toFixed(2)}/20`,
        content: replyText,
      };

      setSessions((prev) =>
        prev.map((s) =>
          s.id === targetSessionId
            ? { ...s, messages: [...s.messages, aiMsg] }
            : s,
        ),
      );
    } catch {
      const errMsg = {
        id: `e-${Date.now()}`,
        role: "assistant",
        language: "EN",
        timestamp: nowTime,
        contextLabel: "Connection Notice",
        content:
          "Could not reach the MassarAI backend. Check that your FastAPI server is running or keep demo mode active.",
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
    navigator.clipboard?.writeText(text.replace(/\*\*/g, ""));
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
        `[${m.timestamp}] ${m.role === "user" ? "Teacher" : "MassarAI"} (${m.contextLabel}):\n${m.content.replace(/\*\*/g, "")}\n`,
    );
    const blob = new Blob([lines.join("\n---\n\n")], {
      type: "text/plain;charset=utf-8",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `massarai-chat-${selectedClass.replace(/\s+/g, "_")}.txt`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleDeleteSession = (id) => {
    setSessions((prev) => {
      const remaining = prev.filter((s) => s.id !== id);
      if (remaining.length === 0) {
        const fresh = createEmptySession(selectedClass);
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
    <div className="flex h-full flex-col gap-5 p-4 overflow-y-auto">
      {/* Grounded Class Card */}
      <div className="rounded-2xl bg-dark-surface-container-lowest p-4 text-dark-on-surface border border-dark-outline-variant/60">
        <div className="flex items-center justify-between gap-2 mb-3">
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-dark-primary">
            <GraduationCap className="h-3.5 w-3.5" />
            Grounded Context
          </span>
          <span className="font-mono text-[11px] rounded-lg bg-dark-surface-container px-2 py-0.5 text-dark-on-surface-variant">
            {classInfo.semester}
          </span>
        </div>
        <h3 className="font-headline text-base font-bold text-dark-on-surface">
          {selectedClass}
        </h3>
        <div className="mt-3 grid grid-cols-3 gap-2 text-center">
          <div className="rounded-xl bg-dark-surface-container-low p-2">
            <div className="font-mono tabular-nums text-sm font-bold text-dark-primary">
              {classInfo.avgGpa.toFixed(2)}
            </div>
            <div className="text-[10px] text-dark-on-surface-variant">
              Avg /20
            </div>
          </div>
          <div className="rounded-xl bg-dark-surface-container-low p-2">
            <div className="font-mono tabular-nums text-sm font-bold text-dark-on-surface">
              {classInfo.passRate}%
            </div>
            <div className="text-[10px] text-dark-on-surface-variant">
              Pass Rate
            </div>
          </div>
          <div className="rounded-xl bg-dark-surface-container-low p-2">
            <div className="font-mono tabular-nums text-sm font-bold text-dark-tertiary">
              {atRiskStudents.length}
            </div>
            <div className="text-[10px] text-dark-on-surface-variant">
              &lt; 10/20
            </div>
          </div>
        </div>
      </div>

      {/* Focus Student Selector */}
      <div className="rounded-2xl border border-light-outline-variant/70 bg-light-surface p-4">
        <div className="flex items-center justify-between mb-2.5">
          <label
            htmlFor="focus-student-select"
            className="text-xs font-semibold uppercase tracking-wider text-light-on-surface-variant"
          >
            Focus Student
          </label>
          {focusedStudent && (
            <button
              type="button"
              onClick={() => setFocusedStudentCode("")}
              className="text-xs font-medium text-light-primary hover:underline"
            >
              Reset
            </button>
          )}
        </div>
        <select
          id="focus-student-select"
          value={focusedStudentCode}
          onChange={(e) => setFocusedStudentCode(e.target.value)}
          className="w-full rounded-2xl border border-light-outline-variant bg-light-surface-container-low px-3 py-2 text-xs font-medium text-light-on-surface focus:border-light-primary focus:ring-2 focus:ring-light-primary/20 outline-none"
        >
          <option value="">Entire Class ({selectedClass})</option>
          {classInfo.students.map((s) => (
            <option key={s.code} value={s.code}>
              {s.name} — {s.gpa.toFixed(2)}/20
            </option>
          ))}
        </select>

        {focusedStudent && (
          <div className="mt-3 rounded-xl bg-light-surface-container-low p-3 text-xs space-y-1.5">
            <div className="flex items-center justify-between">
              <span className="font-mono text-[11px] text-light-on-surface-variant">
                {focusedStudent.code}
              </span>
              <span
                className={`font-mono tabular-nums font-bold px-2 py-0.5 rounded-lg ${
                  focusedStudent.gpa < 10
                    ? "bg-light-error-container text-light-on-error-container"
                    : "bg-light-secondary-container text-light-on-secondary-container"
                }`}
              >
                {focusedStudent.gpa.toFixed(2)}/20
              </span>
            </div>
            <div className="flex justify-between text-light-on-surface-variant">
              <span>Exams: {focusedStudent.exam.toFixed(2)}</span>
              <span>IA: {focusedStudent.ia.toFixed(2)}</span>
              <span>Abs: {focusedStudent.absences}</span>
            </div>
          </div>
        )}
      </div>

      {/* Mobile Language Switcher */}
      <div className="sm:hidden rounded-2xl border border-light-outline-variant/70 bg-light-surface p-3.5">
        <div className="flex items-center gap-1.5 text-xs font-semibold text-light-on-surface-variant mb-2">
          <Languages className="h-3.5 w-3.5" />
          Response Language
        </div>
        <div className="grid grid-cols-4 gap-1.5">
          {LANGUAGES.map((lang) => (
            <button
              key={lang.code}
              type="button"
              onClick={() => setLanguage(lang.code)}
              className={`py-1.5 text-xs font-semibold rounded-xl transition-colors ${
                language === lang.code
                  ? "bg-light-primary text-light-on-primary"
                  : "bg-light-surface-container-low text-light-on-surface-variant"
              }`}
            >
              {lang.short}
            </button>
          ))}
        </div>
      </div>

      {/* Recent Conversations */}
      <div className="flex-1 min-h-0 flex flex-col">
        <div className="flex items-center justify-between mb-2 px-1">
          <span className="text-xs font-semibold uppercase tracking-wider text-light-on-surface-variant">
            Recent Chats
          </span>
          <button
            type="button"
            onClick={handleExportChat}
            disabled={!activeSession?.messages.length}
            className="inline-flex items-center gap-1 text-xs font-medium text-light-primary hover:underline disabled:opacity-40 disabled:no-underline"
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
                className={`group flex items-center gap-2 rounded-2xl px-3 py-2.5 text-xs transition-colors cursor-pointer ${
                  isActive
                    ? "bg-light-secondary-container/70 text-light-on-secondary-container font-semibold"
                    : "text-light-on-surface-variant hover:bg-light-surface-container-low"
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
                    {session.classId} • {session.updatedAt}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    handleDeleteSession(session.id);
                  }}
                  className="opacity-0 group-hover:opacity-100 p-1 rounded-lg hover:bg-light-error-container hover:text-light-on-error-container transition-opacity"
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
    <div className="relative flex h-[calc(100vh-4rem)] overflow-hidden bg-light-background">
      {/* Main Chat Column */}
      <div className="flex flex-1 flex-col min-w-0">
        {/* Scrollable Message Feed */}
        <div className="flex-1 overflow-y-auto px-4 sm:px-6 lg:px-8 py-6">
          <div className="mx-auto max-w-3xl space-y-5">
            {activeSession.messages.length === 0 ? (
              <div className="py-8 sm:py-12 space-y-8">
                <div className="text-center space-y-3">
                  <div className="mx-auto inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-light-secondary-container text-light-primary shadow-sm">
                    <Sparkles className="h-6 w-6" />
                  </div>
                  <h2 className="font-headline text-2xl sm:text-3xl font-bold text-light-on-surface">
                    MassarAI Pedagogical Assistant
                  </h2>
                  <p className="mx-auto max-w-lg text-sm text-light-on-surface-variant">
                    Ask anything about{" "}
                    <span className="font-semibold text-light-on-surface">
                      {selectedClass}
                    </span>
                    {focusedStudent ? (
                      <>
                        {" "}
                        or{" "}
                        <span className="font-semibold text-light-primary">
                          {focusedStudent.name}
                        </span>
                      </>
                    ) : null}{" "}
                    in Français, العربية, Darija, or English.
                  </p>
                </div>

                {/* Quick Starter Cards */}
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
                              selectedClass,
                              focusedStudent,
                              currentLangObj.label,
                            ),
                          )
                        }
                        className="group text-left rounded-2xl border border-light-outline-variant/80 bg-light-surface p-4 hover:border-light-primary hover:shadow-sm transition-all"
                      >
                        <div className="flex items-center gap-2.5 mb-1.5">
                          <span className="inline-flex h-8 w-8 items-center justify-center rounded-xl bg-light-surface-container-low text-light-primary group-hover:bg-light-primary group-hover:text-light-on-primary transition-colors">
                            <Icon className="h-4 w-4" />
                          </span>
                          <span className="font-headline text-sm font-semibold text-light-on-surface">
                            {item.title}
                          </span>
                        </div>
                        <p className="text-xs text-light-on-surface-variant leading-relaxed">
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
                const isRtl = msg.language === "AR";
                return (
                  <div
                    key={msg.id}
                    className={`flex gap-3 ${isUser ? "justify-end" : "justify-start"}`}
                  >
                    {!isUser && (
                      <div className="mt-1 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-light-primary text-light-on-primary shadow-sm">
                        <Sparkles className="h-4 w-4" />
                      </div>
                    )}

                    <div
                      className={`max-w-[85%] sm:max-w-[80%] space-y-1.5 ${
                        isUser ? "items-end" : "items-start"
                      }`}
                    >
                      <div
                        className={`flex items-center gap-2 text-[11px] text-light-on-surface-variant ${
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
                        dir={isRtl ? "rtl" : "ltr"}
                        className={`rounded-2xl px-4 py-3 text-sm space-y-1.5 ${
                          isUser
                            ? "bg-light-primary text-light-on-primary rounded-br-md shadow-sm"
                            : "bg-light-surface border border-light-outline-variant/80 text-light-on-surface rounded-bl-md shadow-sm"
                        }`}
                      >
                        {isUser ? (
                          <p className="whitespace-pre-wrap leading-relaxed">
                            {msg.content}
                          </p>
                        ) : (
                          renderFormattedText(msg.content)
                        )}
                      </div>

                      {!isUser && (
                        <div className="flex items-center gap-1 pt-0.5">
                          <button
                            type="button"
                            onClick={() => handleCopy(msg.id, msg.content)}
                            className="inline-flex items-center gap-1 rounded-xl px-2 py-1 text-[11px] font-medium text-light-on-surface-variant hover:bg-light-surface-container-low hover:text-light-on-surface transition-colors"
                          >
                            {copiedId === msg.id ? (
                              <>
                                <Check className="h-3.5 w-3.5 text-light-primary" />
                                Copied
                              </>
                            ) : (
                              <>
                                <Copy className="h-3.5 w-3.5" />
                                Copy
                              </>
                            )}
                          </button>
                          {idx > 0 && (
                            <button
                              type="button"
                              onClick={() => handleRegenerate(idx)}
                              disabled={isGenerating}
                              className="inline-flex items-center gap-1 rounded-xl px-2 py-1 text-[11px] font-medium text-light-on-surface-variant hover:bg-light-surface-container-low hover:text-light-on-surface transition-colors disabled:opacity-40"
                            >
                              <RotateCcw className="h-3.5 w-3.5" />
                              Regenerate
                            </button>
                          )}
                        </div>
                      )}
                    </div>
                  </div>
                );
              })
            )}

            {/* Typing Indicator */}
            {isGenerating && (
              <div className="flex gap-3 justify-start">
                <div className="mt-1 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-light-primary text-light-on-primary">
                  <Sparkles className="h-4 w-4 animate-pulse" />
                </div>
                <div className="rounded-2xl rounded-bl-md border border-light-outline-variant/80 bg-light-surface px-4 py-3 text-sm text-light-on-surface-variant flex items-center gap-2">
                  <span className="h-2 w-2 rounded-full bg-light-primary animate-bounce" />
                  <span className="h-2 w-2 rounded-full bg-light-primary animate-bounce [animation-delay:150ms]" />
                  <span className="h-2 w-2 rounded-full bg-light-primary animate-bounce [animation-delay:300ms]" />
                  <span className="ml-1 text-xs">
                    Analyzing {selectedClass} gradebook…
                  </span>
                </div>
              </div>
            )}

            <div ref={messagesEndRef} />
          </div>
        </div>

        {/* Pinned Composer */}
        <div className="shrink-0 border-t border-light-outline-variant/70 bg-light-surface/95 backdrop-blur px-4 sm:px-6 lg:px-8 py-3.5">
          <div className="mx-auto max-w-3xl space-y-2">
            {/* Active Context Pills */}
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-xl bg-light-surface-container-low px-2.5 py-1 text-[11px] font-medium text-light-on-surface-variant">
                <GraduationCap className="h-3.5 w-3.5 text-light-primary" />
                {selectedClass}
              </span>
              {focusedStudent && (
                <span className="inline-flex items-center gap-1.5 rounded-xl bg-light-secondary-container px-2.5 py-1 text-[11px] font-semibold text-light-on-secondary-container">
                  <User className="h-3.5 w-3.5" />
                  {focusedStudent.name} ({focusedStudent.gpa.toFixed(2)}/20)
                  <button
                    type="button"
                    onClick={() => setFocusedStudentCode("")}
                    className="ml-0.5 hover:text-light-error"
                    aria-label="Clear focused student"
                  >
                    <X className="h-3 w-3" />
                  </button>
                </span>
              )}
              <span className="ml-auto hidden sm:inline font-mono text-[11px] text-light-on-surface-variant">
                Language: {currentLangObj.label}
              </span>
            </div>

            {/* Input Box */}
            <div className="flex items-end gap-2 rounded-2xl border border-light-outline-variant bg-light-surface-container-low p-2 focus-within:border-light-primary focus-within:ring-2 focus-within:ring-light-primary/20 transition-all">
              <textarea
                ref={textareaRef}
                rows={1}
                value={input}
                dir={currentLangObj.rtl ? "rtl" : "ltr"}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={handleKeyDown}
                placeholder={
                  currentLangObj.rtl
                    ? `اطرح سؤالك حول قسم ${selectedClass}...`
                    : `Ask MassarAI about ${focusedStudent ? focusedStudent.name : selectedClass}...`
                }
                className="max-h-36 flex-1 resize-none border-0 bg-transparent px-2.5 py-2 text-sm text-light-on-surface placeholder:text-light-on-surface-variant/70 focus:ring-0 outline-none"
              />
              <button
                type="button"
                onClick={() => sendMessage()}
                disabled={!input.trim() || isGenerating}
                className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-light-primary text-light-on-primary hover:bg-light-primary-container disabled:opacity-40 transition-colors shadow-sm"
                aria-label="Send message"
              >
                <Send className="h-4 w-4" />
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Desktop Right Context Rail */}
      <aside className="hidden xl:flex w-80 shrink-0 flex-col border-l border-light-outline-variant/70 bg-light-surface">
        {contextPanelContent}
      </aside>

      {/* Mobile/Tablet Context Drawer */}
      {contextPanelOpen && (
        <div className="xl:hidden fixed inset-0 z-40 flex justify-end">
          <div
            className="fixed inset-0 bg-black/40 backdrop-blur-xs"
            onClick={() => setContextPanelOpen(false)}
          />
          <div className="relative z-10 flex w-80 max-w-[85vw] flex-col bg-light-surface shadow-2xl">
            <div className="flex items-center justify-between border-b border-light-outline-variant/70 px-4 py-3">
              <span className="font-headline text-sm font-bold text-light-on-surface">
                Class Context &amp; Chats
              </span>
              <button
                type="button"
                onClick={() => setContextPanelOpen(false)}
                className="rounded-xl p-1.5 text-light-on-surface-variant hover:bg-light-surface-container-low"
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
