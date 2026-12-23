import {
  createContext,
  useContext,
  useState,
  useEffect,
  useMemo,
  useCallback,
} from "react";

const STORAGE_KEY = "massarai_class_data_v1";
const ClassDataContext = createContext(null);

const INITIAL_CLASSES = {
  "2BAC PC1": {
    id: "2BAC PC1",
    semester: "Semester 1",
    shortSem: "S1",
    students: [
      {
        code: "M134092811",
        name: "Youssef El Amrani",
        oe: 16.5,
        ie: 16.5,
        pRaw: 10,
        bRaw: 0,
        aRaw: 0,
        nRaw: 0,
      },
      {
        code: "M134092814",
        name: "Hiba Chraibi",
        oe: 15.0,
        ie: 16.0,
        pRaw: 9,
        bRaw: 0,
        aRaw: 1,
        nRaw: 0,
      },
      {
        code: "M134092819",
        name: "Othmane Berrada",
        oe: 12.5,
        ie: 11.5,
        pRaw: 6,
        bRaw: 1,
        aRaw: 2,
        nRaw: 1,
      },
      {
        code: "M134092823",
        name: "Salma Benali",
        oe: 8.0,
        ie: 7.0,
        pRaw: 3,
        bRaw: 2,
        aRaw: 5,
        nRaw: 2,
      },
      {
        code: "M134092827",
        name: "Amine Tazi",
        oe: 9.0,
        ie: 8.0,
        pRaw: 4,
        bRaw: 1,
        aRaw: 4,
        nRaw: 2,
      },
      {
        code: "M134092831",
        name: "Nour El Houda",
        oe: 14.5,
        ie: 15.0,
        pRaw: 8,
        bRaw: 0,
        aRaw: 1,
        nRaw: 1,
      },
    ],
  },
  "1BAC SE2": {
    id: "1BAC SE2",
    semester: "Semester 1",
    shortSem: "S1",
    students: [
      {
        code: "M145102101",
        name: "Aya Mansouri",
        oe: 17.0,
        ie: 17.0,
        pRaw: 10,
        bRaw: 0,
        aRaw: 0,
        nRaw: 0,
      },
      {
        code: "M145102108",
        name: "Mehdi Fassi",
        oe: 13.5,
        ie: 12.5,
        pRaw: 7,
        bRaw: 1,
        aRaw: 1,
        nRaw: 1,
      },
      {
        code: "M145102115",
        name: "Kenza Idrissi",
        oe: 9.5,
        ie: 8.5,
        pRaw: 4,
        bRaw: 2,
        aRaw: 3,
        nRaw: 2,
      },
      {
        code: "M145102122",
        name: "Saad Lahlou",
        oe: 7.5,
        ie: 6.5,
        pRaw: 2,
        bRaw: 3,
        aRaw: 6,
        nRaw: 3,
      },
      {
        code: "M145102129",
        name: "Lina Bouzid",
        oe: 15.0,
        ie: 14.5,
        pRaw: 8,
        bRaw: 0,
        aRaw: 1,
        nRaw: 0,
      },
    ],
  },
  "TC S1": {
    id: "TC S1",
    semester: "Semester 1",
    shortSem: "S1",
    students: [
      {
        code: "M156204301",
        name: "Ines Bennani",
        oe: 16.5,
        ie: 16.5,
        pRaw: 9,
        bRaw: 0,
        aRaw: 0,
        nRaw: 0,
      },
      {
        code: "M156204309",
        name: "Adam Kettani",
        oe: 11.5,
        ie: 11.5,
        pRaw: 5,
        bRaw: 1,
        aRaw: 2,
        nRaw: 1,
      },
      {
        code: "M156204317",
        name: "Rania Alaoui",
        oe: 8.5,
        ie: 7.5,
        pRaw: 3,
        bRaw: 2,
        aRaw: 4,
        nRaw: 2,
      },
      {
        code: "M156204324",
        name: "Hamza Chafik",
        oe: 13.0,
        ie: 14.0,
        pRaw: 7,
        bRaw: 1,
        aRaw: 1,
        nRaw: 0,
      },
    ],
  },
};

const clamp = (val, min, max) => Math.max(min, Math.min(max, Number(val) || 0));
const round2 = (val) => Math.round(val * 100) / 100;

export function computeClassGrades(rawStudents = []) {
  const maxP = Math.max(...rawStudents.map((s) => Number(s.pRaw) || 0), 0);
  const maxB = Math.max(...rawStudents.map((s) => Number(s.bRaw) || 0), 0);
  const maxA = Math.max(...rawStudents.map((s) => Number(s.aRaw) || 0), 0);
  const maxN = Math.max(...rawStudents.map((s) => Number(s.nRaw) || 0), 0);

  const calculated = rawStudents.map((s) => {
    const oe = clamp(s.oe, 0, 20);
    const ie = clamp(s.ie, 0, 20);
    const pRaw = Math.max(0, Number(s.pRaw) || 0);
    const bRaw = Math.max(0, Number(s.bRaw) || 0);
    const aRaw = Math.max(0, Number(s.aRaw) || 0);
    const nRaw = Math.max(0, Number(s.nRaw) || 0);

    const examTotal = round2(clamp((oe + ie) / 2, 0, 20));
    const P = round2(maxP > 0 ? clamp((5 * pRaw) / maxP, 0, 5) : 0);
    const B = round2(maxB > 0 ? clamp(5 - (5 * bRaw) / maxB, 0, 5) : 5);
    const A = round2(maxA > 0 ? clamp(5 - (5 * aRaw) / maxA, 0, 5) : 5);
    const N = round2(maxN > 0 ? clamp(5 - (5 * nRaw) / maxN, 0, 5) : 5);
    const iaTotal = round2(clamp(P + B + A + N, 0, 20));
    const gpa = round2(clamp((iaTotal + examTotal) / 2, 0, 20));

    return {
      ...s,
      oe,
      ie,
      pRaw,
      bRaw,
      aRaw,
      nRaw,
      examTotal,
      P,
      B,
      A,
      N,
      iaTotal,
      gpa,
      absences: aRaw,
    };
  });

  // Assign dense ranks by GPA descending without reordering original list
  const sortedGpas = [...calculated].map((s) => s.gpa).sort((a, b) => b - a);

  const ranked = calculated.map((s) => ({
    ...s,
    rank: sortedGpas.indexOf(s.gpa) + 1,
  }));

  return {
    students: ranked,
    maxima: { maxP, maxB, maxA, maxN },
  };
}

export function computeClassStats(students = []) {
  const count = students.length;
  if (count === 0) {
    return {
      count: 0,
      avgGpa: 0,
      passCount: 0,
      passRate: 0,
      atRiskCount: 0,
      honorCount: 0,
      topStudent: null,
      distribution: { below10: 0, tenTo12: 0, twelveTo14: 0, fourteenPlus: 0 },
    };
  }

  const totalGpa = students.reduce((sum, s) => sum + s.gpa, 0);
  const avgGpa = round2(totalGpa / count);
  const passCount = students.filter((s) => s.gpa >= 10).length;
  const atRiskCount = students.filter((s) => s.gpa < 10).length;
  const honorCount = students.filter((s) => s.gpa >= 14).length;
  const topStudent = [...students].sort((a, b) => b.gpa - a.gpa)[0];

  const distribution = {
    below10: atRiskCount,
    tenTo12: students.filter((s) => s.gpa >= 10 && s.gpa < 12).length,
    twelveTo14: students.filter((s) => s.gpa >= 12 && s.gpa < 14).length,
    fourteenPlus: honorCount,
  };

  return {
    count,
    avgGpa,
    passCount,
    passRate: Math.round((passCount / count) * 100),
    atRiskCount,
    honorCount,
    topStudent,
    distribution,
  };
}

export function ClassDataProvider({ children }) {
  const [classes, setClasses] = useState(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (
          parsed &&
          typeof parsed === "object" &&
          Object.keys(parsed).length > 0
        ) {
          return parsed;
        }
      }
    } catch {
      // fallback to initial demo data
    }
    return INITIAL_CLASSES;
  });

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(classes));
    } catch {
      // ignore storage quota errors
    }
  }, [classes]);

  const classList = useMemo(
    () =>
      Object.values(classes).map((c) => ({
        id: c.id,
        semester: c.semester,
        shortSem: c.shortSem,
        count: c.students.length,
      })),
    [classes],
  );

  const getClassData = useCallback(
    (classId) => {
      const cls = classes[classId] || Object.values(classes)[0];
      const { students, maxima } = computeClassGrades(cls.students);
      const stats = computeClassStats(students);
      return {
        id: cls.id,
        semester: cls.semester,
        shortSem: cls.shortSem,
        students,
        maxima,
        stats,
      };
    },
    [classes],
  );

  const updateStudent = useCallback((classId, code, patch) => {
    setClasses((prev) => {
      const cls = prev[classId];
      if (!cls) return prev;
      return {
        ...prev,
        [classId]: {
          ...cls,
          students: cls.students.map((s) =>
            s.code === code ? { ...s, ...patch } : s,
          ),
        },
      };
    });
  }, []);

  const addStudent = useCallback((classId, newStudent) => {
    setClasses((prev) => {
      const cls = prev[classId];
      if (!cls) return prev;
      const code = (newStudent.code || "").trim().toUpperCase();
      if (!code || cls.students.some((s) => s.code === code)) return prev;
      return {
        ...prev,
        [classId]: {
          ...cls,
          students: [
            ...cls.students,
            {
              code,
              name: newStudent.name?.trim() || "Unnamed Student",
              oe: clamp(newStudent.oe, 0, 20),
              ie: clamp(newStudent.ie, 0, 20),
              pRaw: Math.max(0, Number(newStudent.pRaw) || 0),
              bRaw: Math.max(0, Number(newStudent.bRaw) || 0),
              aRaw: Math.max(0, Number(newStudent.aRaw) || 0),
              nRaw: Math.max(0, Number(newStudent.nRaw) || 0),
            },
          ],
        },
      };
    });
  }, []);

  const deleteStudent = useCallback((classId, code) => {
    setClasses((prev) => {
      const cls = prev[classId];
      if (!cls) return prev;
      return {
        ...prev,
        [classId]: {
          ...cls,
          students: cls.students.filter((s) => s.code !== code),
        },
      };
    });
  }, []);

  const importStudents = useCallback(
    (classId, rows = [], { skipDuplicates = true } = {}) => {
      setClasses((prev) => {
        const cls = prev[classId];
        if (!cls) return prev;

        const existingMap = new Map(cls.students.map((s) => [s.code, s]));

        rows.forEach((row) => {
          const code = (row.code || row.massarCode || "").trim().toUpperCase();
          if (!code) return;
          const normalized = {
            code,
            name: (row.name || row.fullName || "Imported Student").trim(),
            oe: clamp(row.oe ?? row.oralExam ?? 0, 0, 20),
            ie: clamp(row.ie ?? row.inClassExam ?? 0, 0, 20),
            pRaw: Math.max(0, Number(row.pRaw ?? row.participation ?? 0) || 0),
            bRaw: Math.max(0, Number(row.bRaw ?? row.behavior ?? 0) || 0),
            aRaw: Math.max(0, Number(row.aRaw ?? row.absences ?? 0) || 0),
            nRaw: Math.max(0, Number(row.nRaw ?? row.notebook ?? 0) || 0),
          };

          if (existingMap.has(code)) {
            if (!skipDuplicates) existingMap.set(code, normalized);
          } else {
            existingMap.set(code, normalized);
          }
        });

        return {
          ...prev,
          [classId]: {
            ...cls,
            students: Array.from(existingMap.values()),
          },
        };
      });
    },
    [],
  );

  const resetDemoData = useCallback(() => {
    localStorage.removeItem(STORAGE_KEY);
    setClasses(INITIAL_CLASSES);
  }, []);

  const value = useMemo(
    () => ({
      classes,
      classList,
      getClassData,
      updateStudent,
      addStudent,
      deleteStudent,
      importStudents,
      resetDemoData,
    }),
    [
      classes,
      classList,
      getClassData,
      updateStudent,
      addStudent,
      deleteStudent,
      importStudents,
      resetDemoData,
    ],
  );

  return (
    <ClassDataContext.Provider value={value}>
      {children}
    </ClassDataContext.Provider>
  );
}

export function useClassData() {
  const ctx = useContext(ClassDataContext);
  if (!ctx) {
    throw new Error("useClassData must be used inside <ClassDataProvider>");
  }
  return ctx;
}
