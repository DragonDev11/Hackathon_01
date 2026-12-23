import {
  createContext,
  useContext,
  useState,
  useEffect,
  useMemo,
  useCallback,
} from "react";
import { api } from "../services/api";
import { useAuth } from "./AuthContext";

const ClassDataContext = createContext(null);

const SELECTION_KEY = "studapp_active_selection_v1";

function readSelection() {
  try {
    return JSON.parse(localStorage.getItem(SELECTION_KEY) || "{}");
  } catch {
    return {};
  }
}

export function ClassDataProvider({ children }) {
  const { isAuthenticated } = useAuth();

  const [classes, setClasses] = useState([]);
  const [years, setYears] = useState([]);
  const [activityTypes, setActivityTypes] = useState([]);
  const [gradingConfig, setGradingConfig] = useState(null);

  const [selectedClassId, setSelectedClassIdState] = useState(() => readSelection().classId || null);
  const [selectedYearId, setSelectedYearIdState] = useState(() => readSelection().yearId || null);
  const [selectedSemesterId, setSelectedSemesterIdState] = useState(() => readSelection().semesterId || null);

  const [students, setStudents] = useState([]);
  const [grades, setGrades] = useState([]);
  const [statistics, setStatistics] = useState(null);

  const [loading, setLoading] = useState(false);
  const [detailsLoading, setDetailsLoading] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    try {
      localStorage.setItem(
        SELECTION_KEY,
        JSON.stringify({
          classId: selectedClassId,
          yearId: selectedYearId,
          semesterId: selectedSemesterId,
        }),
      );
    } catch {
      // ignore storage errors
    }
  }, [selectedClassId, selectedYearId, selectedSemesterId]);

  const setSelectedClassId = useCallback((id) => {
    setSelectedClassIdState(id ? Number(id) : null);
  }, []);

  const setSelectedYearId = useCallback((id) => {
    setSelectedYearIdState(id ? Number(id) : null);
  }, []);

  const setSelectedSemesterId = useCallback((id) => {
    setSelectedSemesterIdState(id ? Number(id) : null);
  }, []);

  const refreshAcademic = useCallback(async () => {
    const [yearsData, typesData, configData] = await Promise.all([
      api.listYears(),
      api.listActivityTypes(),
      api.getGradingConfig(),
    ]);
    setYears(yearsData || []);
    setActivityTypes(typesData || []);
    setGradingConfig(configData || null);

    // Ensure selectedYearId & selectedSemesterId remain valid
    const resolvedYear =
      (yearsData || []).find((y) => y.id === selectedYearId) ||
      (yearsData || [])[0] ||
      null;
    if (resolvedYear && resolvedYear.id !== selectedYearId) {
      setSelectedYearIdState(resolvedYear.id);
    }
    const allSemesters = resolvedYear?.semesters || [];
    const resolvedSem =
      allSemesters.find((s) => s.id === selectedSemesterId) ||
      allSemesters[0] ||
      null;
    if (resolvedSem && resolvedSem.id !== selectedSemesterId) {
      setSelectedSemesterIdState(resolvedSem.id);
    }
    return { yearsData, typesData, configData };
  }, [selectedYearId, selectedSemesterId]);

  const refreshClasses = useCallback(async () => {
    const list = await api.listClasses();
    setClasses(list || []);
    setSelectedClassIdState((prev) => {
      if (prev && (list || []).some((c) => c.id === prev)) return prev;
      return list?.[0]?.id ?? null;
    });
    return list || [];
  }, []);

  const refreshClassDetails = useCallback(
    async (clsId = selectedClassId, semId = selectedSemesterId) => {
      if (!clsId) {
        setStudents([]);
        setGrades([]);
        setStatistics(null);
        return;
      }
      setDetailsLoading(true);
      try {
        const [studentList, gradeList, statsObj] = await Promise.all([
          api.listStudents({ classId: clsId, includeArchived: true }),
          api.listGradesForClass(clsId),
          semId ? api.getClassStatistics(clsId, semId) : Promise.resolve(null),
        ]);
        setStudents(studentList || []);
        setGrades(gradeList || []);
        setStatistics(statsObj || null);
      } catch (err) {
        setError(err.message);
      } finally {
        setDetailsLoading(false);
      }
    },
    [selectedClassId, selectedSemesterId],
  );

  const refreshAll = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [clsList, acad] = await Promise.all([
        api.listClasses(),
        Promise.all([api.listYears(), api.listActivityTypes(), api.getGradingConfig()]),
      ]);
      const [yearsData, typesData, configData] = acad;
      setClasses(clsList || []);
      setYears(yearsData || []);
      setActivityTypes(typesData || []);
      setGradingConfig(configData || null);

      const resolvedClsId =
        clsList?.some((c) => c.id === selectedClassId)
          ? selectedClassId
          : clsList?.[0]?.id ?? null;
      const resolvedYear =
        yearsData?.find((y) => y.id === selectedYearId) ||
        yearsData?.[0] ||
        null;
      const resolvedSem =
        resolvedYear?.semesters?.find((s) => s.id === selectedSemesterId) ||
        resolvedYear?.semesters?.[0] ||
        null;

      setSelectedClassIdState(resolvedClsId);
      setSelectedYearIdState(resolvedYear?.id ?? null);
      setSelectedSemesterIdState(resolvedSem?.id ?? null);

      if (resolvedClsId) {
        const [studentList, gradeList, statsObj] = await Promise.all([
          api.listStudents({ classId: resolvedClsId, includeArchived: true }),
          api.listGradesForClass(resolvedClsId),
          resolvedSem?.id
            ? api.getClassStatistics(resolvedClsId, resolvedSem.id)
            : Promise.resolve(null),
        ]);
        setStudents(studentList || []);
        setGrades(gradeList || []);
        setStatistics(statsObj || null);
      } else {
        setStudents([]);
        setGrades([]);
        setStatistics(null);
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [selectedClassId, selectedYearId, selectedSemesterId]);

  useEffect(() => {
    if (!isAuthenticated) {
      setClasses([]);
      setStudents([]);
      setGrades([]);
      setStatistics(null);
      return;
    }
    refreshAll();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isAuthenticated]);

  useEffect(() => {
    if (!isAuthenticated || !selectedClassId) return;
    refreshClassDetails(selectedClassId, selectedSemesterId);
  }, [isAuthenticated, selectedClassId, selectedSemesterId, refreshClassDetails]);

  const selectedClass = useMemo(
    () => classes.find((c) => c.id === selectedClassId) || classes[0] || null,
    [classes, selectedClassId],
  );

  const selectedYear = useMemo(
    () => years.find((y) => y.id === selectedYearId) || years[0] || null,
    [years, selectedYearId],
  );

  const selectedSemester = useMemo(() => {
    const sems = selectedYear?.semesters || [];
    return sems.find((s) => s.id === selectedSemesterId) || sems[0] || null;
  }, [selectedYear, selectedSemesterId]);

  // All semesters flattened across the active year for quick switching
  const semesters = useMemo(() => selectedYear?.semesters || [], [selectedYear]);

  // Convenient classList shape for AppLayout switcher
  const classList = useMemo(
    () =>
      classes.map((c) => ({
        id: c.id,
        name: c.name,
        level: c.level,
        schoolName: c.schoolName,
        shortSem: selectedSemester ? `S${selectedSemester.number}` : "S1",
        count: c.studentCount ?? 0,
      })),
    [classes, selectedSemester],
  );

  // Student mutations
  const addStudent = useCallback(
    async (payload) => {
      const created = await api.createStudent({
        ...payload,
        classId: payload.classId ?? selectedClassId,
      });
      await Promise.all([
        refreshClasses(),
        refreshClassDetails(selectedClassId, selectedSemesterId),
      ]);
      return created;
    },
    [selectedClassId, selectedSemesterId, refreshClasses, refreshClassDetails],
  );

  const updateStudent = useCallback(
    async (id, payload) => {
      const updated = await api.updateStudent(id, payload);
      await Promise.all([
        refreshClasses(),
        refreshClassDetails(selectedClassId, selectedSemesterId),
      ]);
      return updated;
    },
    [selectedClassId, selectedSemesterId, refreshClasses, refreshClassDetails],
  );

  const archiveStudent = useCallback(
    async (id, archived = true) => {
      const updated = await api.archiveStudent(id, archived);
      await Promise.all([
        refreshClasses(),
        refreshClassDetails(selectedClassId, selectedSemesterId),
      ]);
      return updated;
    },
    [selectedClassId, selectedSemesterId, refreshClasses, refreshClassDetails],
  );

  const deleteStudent = useCallback(
    async (id) => {
      await api.deleteStudent(id);
      await Promise.all([
        refreshClasses(),
        refreshClassDetails(selectedClassId, selectedSemesterId),
      ]);
    },
    [selectedClassId, selectedSemesterId, refreshClasses, refreshClassDetails],
  );

  // Bulk grade save
  const saveGradesBulk = useCallback(
    async (gradeRequests) => {
      const saved = await api.saveGradesBulk(gradeRequests);
      await refreshClassDetails(selectedClassId, selectedSemesterId);
      return saved;
    },
    [selectedClassId, selectedSemesterId, refreshClassDetails],
  );

  const value = useMemo(
    () => ({
      classes,
      classList,
      years,
      semesters,
      activityTypes,
      gradingConfig,
      selectedClassId,
      setSelectedClassId,
      selectedClass,
      selectedYearId,
      setSelectedYearId,
      selectedYear,
      selectedSemesterId,
      setSelectedSemesterId,
      selectedSemester,
      students,
      grades,
      statistics,
      loading,
      detailsLoading,
      error,
      setError,
      refreshAll,
      refreshClasses,
      refreshAcademic,
      refreshClassDetails,
      addStudent,
      updateStudent,
      archiveStudent,
      deleteStudent,
      saveGradesBulk,
    }),
    [
      classes,
      classList,
      years,
      semesters,
      activityTypes,
      gradingConfig,
      selectedClassId,
      setSelectedClassId,
      selectedClass,
      selectedYearId,
      setSelectedYearId,
      selectedYear,
      selectedSemesterId,
      setSelectedSemesterId,
      selectedSemester,
      students,
      grades,
      statistics,
      loading,
      detailsLoading,
      error,
      refreshAll,
      refreshClasses,
      refreshAcademic,
      refreshClassDetails,
      addStudent,
      updateStudent,
      archiveStudent,
      deleteStudent,
      saveGradesBulk,
    ],
  );

  return (
    <ClassDataContext.Provider value={value}>
      {children}
    </ClassDataContext.Provider>
  );
}

// eslint-disable-next-line react-refresh/only-export-components
export function useClassData() {
  const ctx = useContext(ClassDataContext);
  if (!ctx) {
    throw new Error("useClassData must be used inside <ClassDataProvider>");
  }
  return ctx;
}
