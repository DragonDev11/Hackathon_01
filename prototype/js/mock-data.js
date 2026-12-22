/* ============================================================
   Student Management System — Mock Data (Prototype only)
   Realistic Moroccan-style sample data. NOT for production.
   ============================================================ */

window.SMS = window.SMS || {};

SMS.mock = {
  teacher: {
    id: "T-001",
    name: "Mme. Salma Bennani",
    email: "salma.bennani@example.ma",
    subjectSpecialty: "Mathématiques",
    academicYear: "2025-2026"
  },

  academicYear: "2025-2026",

  classes: [
    { id: "C-1AC-1", name: "1AC-1", level: "1ère Année Collège", year: "2025-2026", studentCount: 32, subjectCount: 7 },
    { id: "C-2BAC-SMA", name: "2BAC-SM-A", level: "2ème Bac Sciences Mathématiques A", year: "2025-2026", studentCount: 28, subjectCount: 8 },
    { id: "C-TC-SC", name: "TC-SC-2", level: "Tronc Commun Sciences", year: "2025-2026", studentCount: 35, subjectCount: 8 }
  ],

  subjects: [
    { id: "S-MATH", name: "Mathématiques", code: "MATH", coefficient: 4 },
    { id: "S-PC", name: "Physique-Chimie", code: "PC", coefficient: 3 },
    { id: "S-SVT", name: "Sciences de la Vie et de la Terre", code: "SVT", coefficient: 2 },
    { id: "S-FR", name: "Français", code: "FR", coefficient: 3 },
    { id: "S-AR", name: "Arabe", code: "AR", coefficient: 3 },
    { id: "S-EN", name: "Anglais", code: "EN", coefficient: 2 },
    { id: "S-HG", name: "Histoire-Géographie", code: "HG", coefficient: 2 },
    { id: "S-PHILO", name: "Philosophie", code: "PHILO", coefficient: 2 },
    { id: "S-EI", name: "Éducation Islamique", code: "EI", coefficient: 1 },
    { id: "S-EPS", name: "Éducation Physique et Sportive", code: "EPS", coefficient: 1 }
  ],

  // Students for class C-1AC-1 (mock subset; other classes can reuse pattern)
  students: [
    { id: "ST-001", massar: "G139045678", firstName: "Youssef", lastName: "El Amrani", fullName: "Youssef El Amrani", classId: "C-1AC-1", status: "active", gender: "M" },
    { id: "ST-002", massar: "G139045679", firstName: "Aya", lastName: "Benali", fullName: "Aya Benali", classId: "C-1AC-1", status: "active", gender: "F" },
    { id: "ST-003", massar: "G139045680", firstName: "Mohamed", lastName: "Tazi", fullName: "Mohamed Tazi", classId: "C-1AC-1", status: "active", gender: "M" },
    { id: "ST-004", massar: "G139045681", firstName: "Salma", lastName: "Idrissi", fullName: "Salma Idrissi", classId: "C-1AC-1", status: "active", gender: "F" },
    { id: "ST-005", massar: "G139045682", firstName: "Omar", lastName: "Alaoui", fullName: "Omar Alaoui", classId: "C-1AC-1", status: "active", gender: "M" },
    { id: "ST-006", massar: "G139045683", firstName: "Nour", lastName: "Chraibi", fullName: "Nour Chraibi", classId: "C-1AC-1", status: "active", gender: "F" },
    { id: "ST-007", massar: "G139045684", firstName: "Karim", lastName: "Berrada", fullName: "Karim Berrada", classId: "C-1AC-1", status: "active", gender: "M" },
    { id: "ST-008", massar: "G139045685", firstName: "Lina", lastName: "Fassi", fullName: "Lina Fassi", classId: "C-1AC-1", status: "active", gender: "F" },
    { id: "ST-009", massar: "G139045686", firstName: "Hamza", lastName: "Ouazzani", fullName: "Hamza Ouazzani", classId: "C-1AC-1", status: "active", gender: "M" },
    { id: "ST-010", massar: "G139045687", firstName: "Imane", lastName: "Sekkat", fullName: "Imane Sekkat", classId: "C-1AC-1", status: "active", gender: "F" },
    { id: "ST-011", massar: "G139045688", firstName: "Reda", lastName: "Mansouri", fullName: "Reda Mansouri", classId: "C-1AC-1", status: "active", gender: "M" },
    { id: "ST-012", massar: "G139045689", firstName: "Sara", lastName: "Lahlou", fullName: "Sara Lahlou", classId: "C-1AC-1", status: "active", gender: "F" },
    { id: "ST-013", massar: "G139045690", firstName: "Anas", lastName: "Kabbaj", fullName: "Anas Kabbaj", classId: "C-1AC-1", status: "active", gender: "M" },
    { id: "ST-014", massar: "G139045691", firstName: "Rim", lastName: "Zeroual", fullName: "Rim Zeroual", classId: "C-1AC-1", status: "active", gender: "F" },
    { id: "ST-015", massar: "G139045692", firstName: "Walid", lastName: "Bennis", fullName: "Walid Bennis", classId: "C-1AC-1", status: "archived", gender: "M" }
  ],

  // Semester + exams for class C-1AC-1, subject Mathématiques
  semesters: [
    { id: "SEM-1", name: "Semestre 1", order: 1 },
    { id: "SEM-2", name: "Semestre 2", order: 2 }
  ],

  exams: [
    { id: "EX-1", semesterId: "SEM-1", name: "Examen 1", order: 1 },
    { id: "EX-2", semesterId: "SEM-1", name: "Examen 2", order: 2 },
    { id: "EX-3", semesterId: "SEM-2", name: "Examen 1", order: 1 }
  ],

  // Marks: keyed by studentId → examId → { official, integrated }
  // Also IAT component raw scores per student (participation, behavior, absence, notebook)
  marks: {
    "ST-001": {
      exams: { "EX-1": { official: 14, integrated: 15 }, "EX-2": { official: 13, integrated: 14 } },
      iatRaw: { participation: 8, behavior: 9, absence: 2, notebook: 7 }
    },
    "ST-002": {
      exams: { "EX-1": { official: 16, integrated: 17 }, "EX-2": { official: 15, integrated: 16 } },
      iatRaw: { participation: 9, behavior: 8, absence: 1, notebook: 9 }
    },
    "ST-003": {
      exams: { "EX-1": { official: 11, integrated: 12 }, "EX-2": { official: 10, integrated: 11 } },
      iatRaw: { participation: 6, behavior: 7, absence: 4, notebook: 6 }
    },
    "ST-004": {
      exams: { "EX-1": { official: 17, integrated: 18 }, "EX-2": { official: 16, integrated: 17 } },
      iatRaw: { participation: 10, behavior: 9, absence: 0, notebook: 9 }
    },
    "ST-005": {
      exams: { "EX-1": { official: 9, integrated: 10 }, "EX-2": { official: 11, integrated: 12 } },
      iatRaw: { participation: 5, behavior: 6, absence: 5, notebook: 5 }
    },
    "ST-006": {
      exams: { "EX-1": { official: 13, integrated: 14 }, "EX-2": { official: 14, integrated: 15 } },
      iatRaw: { participation: 8, behavior: 8, absence: 2, notebook: 8 }
    },
    "ST-007": {
      exams: { "EX-1": { official: 12, integrated: 13 }, "EX-2": { official: 12, integrated: 13 } },
      iatRaw: { participation: 7, behavior: 8, absence: 3, notebook: 7 }
    },
    "ST-008": {
      exams: { "EX-1": { official: 15, integrated: 16 }, "EX-2": { official: 16, integrated: 17 } },
      iatRaw: { participation: 9, behavior: 9, absence: 1, notebook: 8 }
    },
    "ST-009": {
      exams: { "EX-1": { official: 10, integrated: 11 }, "EX-2": { official: 9, integrated: 10 } },
      iatRaw: { participation: 6, behavior: 6, absence: 4, notebook: 6 }
    },
    "ST-010": {
      exams: { "EX-1": { official: 18, integrated: 18 }, "EX-2": { official: 17, integrated: 18 } },
      iatRaw: { participation: 10, behavior: 10, absence: 0, notebook: 10 }
    },
    "ST-011": {
      exams: { "EX-1": { official: 8, integrated: 9 }, "EX-2": { official: 9, integrated: 10 } },
      iatRaw: { participation: 5, behavior: 5, absence: 6, notebook: 5 }
    },
    "ST-012": {
      exams: { "EX-1": { official: 14, integrated: 15 }, "EX-2": { official: 15, integrated: 15 } },
      iatRaw: { participation: 8, behavior: 8, absence: 2, notebook: 8 }
    },
    "ST-013": {
      exams: { "EX-1": { official: 13, integrated: 13 }, "EX-2": { official: 12, integrated: 12 } },
      iatRaw: { participation: 7, behavior: 7, absence: 3, notebook: 7 }
    },
    "ST-014": {
      exams: { "EX-1": { official: 16, integrated: 16 }, "EX-2": { official: 16, integrated: 17 } },
      iatRaw: { participation: 9, behavior: 9, absence: 1, notebook: 9 }
    }
  },

  // Demo import preview data (for import-validation page)
  importPreview: {
    importId: "IMP-2026-001",
    fileName: "massar_1AC-1_2025-2026.xlsx",
    totalRows: 18,
    valid: 14,
    invalid: 2,
    duplicates: 2,
    rows: [
      { row: 2, massar: "G139045678", fullName: "Youssef El Amrani", status: "valid", message: "" },
      { row: 3, massar: "G139045679", fullName: "Aya Benali", status: "valid", message: "" },
      { row: 4, massar: "G139045680", fullName: "Mohamed Tazi", status: "valid", message: "" },
      { row: 5, massar: "G139045681", fullName: "Salma Idrissi", status: "valid", message: "" },
      { row: 6, massar: "", fullName: "Sofia El Idrissi", status: "invalid", message: "Massar code is missing (required)" },
      { row: 7, massar: "G139045682", fullName: "Omar Alaoui", status: "duplicate", message: "Already exists in class C-1AC-1" },
      { row: 8, massar: "G139045683", fullName: "Nour Chraibi", status: "valid", message: "" },
      { row: 9, massar: "G139045999", fullName: "", status: "invalid", message: "Full name is missing (required)" },
      { row: 10, massar: "G139045684", fullName: "Karim Berrada", status: "valid", message: "" },
      { row: 11, massar: "G139045685", fullName: "Lina Fassi", status: "valid", message: "" },
      { row: 12, massar: "G139045679", fullName: "Aya Benali", status: "duplicate", message: "Duplicate row within the same file" },
      { row: 13, massar: "G139045686", fullName: "Hamza Ouazzani", status: "valid", message: "" },
      { row: 14, massar: "G139045687", fullName: "Imane Sekkat", status: "valid", message: "" },
      { row: 15, massar: "G139045688", fullName: "Reda Mansouri", status: "valid", message: "" },
      { row: 16, massar: "G139045689", fullName: "Sara Lahlou", status: "valid", message: "" },
      { row: 17, massar: "G139045690", fullName: "Anas Kabbaj", status: "valid", message: "" },
      { row: 18, massar: "G139045691", fullName: "Rim Zeroual", status: "valid", message: "" }
    ]
  },

  // Canned AI responses (clearly labeled demo)
  aiResponses: {
    "What is the general performance of this class?": {
      answer: "For class 1AC-1 in Mathématiques (Semestre 1, 14 active students with complete marks), the class average GPA is approximately 13.42/20. Scores range from 9.18 to 17.25. The distribution is fairly balanced, with 4 students above 15, 6 between 12 and 15, and 4 below 12. Note: this is based on the mock dataset for demonstration.",
      context: { class: "1AC-1", subject: "Mathématiques", semester: "Semestre 1", records: 14 }
    },
    "Which students have experienced a decline in their results?": {
      answer: "Comparing Examen 1 to Examen 2 (Mathématiques, 1AC-1, Semestre 1): 3 students show a decline — Mohamed Tazi (ET 11.5 → 10.5), Hamza Ouazzani (ET 10.5 → 9.5), and Anas Kabbaj (ET 13 → 12). These are observations from the data, not judgments about ability. Consider reviewing recent topics with them.",
      context: { class: "1AC-1", subject: "Mathématiques", semester: "Semestre 1", records: 14 }
    },
    "How has the class performance changed between assessments?": {
      answer: "Class average Exam Total (ET) moved from 13.75 (Examen 1) to 13.64 (Examen 2) — a slight decrease of about 0.11 points. The change is small and may not be significant. 5 students improved, 5 declined, and 4 stayed the same.",
      context: { class: "1AC-1", subject: "Mathématiques", semester: "Semestre 1", records: 14 }
    },
    "What are the main performance trends in this class?": {
      answer: "Three observable trends in 1AC-1 Mathématiques (Semestre 1): (1) Class average is stable around 13.4–13.7/20 across the two exams. (2) Top performers (Salma Idrissi, Imane Sekkat, Aya Benali) consistently score above 15. (3) A small group (Omar Alaoui, Reda Mansouri) scores below 10 on both exams and may benefit from targeted support. These are data observations; pedagogical decisions remain with the teacher.",
      context: { class: "1AC-1", subject: "Mathématiques", semester: "Semestre 1", records: 14 }
    }
  },

  suggestedQuestions: [
    "What is the general performance of this class?",
    "Which students have experienced a decline in their results?",
    "How has the class performance changed between assessments?",
    "What are the main performance trends in this class?"
  ]
};