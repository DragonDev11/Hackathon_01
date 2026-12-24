import {
  createContext,
  useContext,
  useState,
  useEffect,
  useMemo,
  useCallback,
  useRef,
} from "react";
import { api } from "../services/api";
import { useAuth } from "./AuthContext";

const ClassDataContext = createContext(null);

const SELECTION_KEY = "studapp_active_selection_v1";

function readInitialSelection() {
  let stored = {};
  try {
    stored = JSON.parse(localStorage.getItem(SELECTION_KEY) || "{}");
  } catch {
    stored = {};
  }
  let urlYearId = null;
  let urlClassId = null;
  let urlSemId = null;
  try {
    const sp = new URLSearchParams(window.location.search);
    const yrParam = sp.get("schoolYearId") || sp.get("yearId");
    if (yrParam) urlYearId = Number(yrParam) || null;
    if (sp.get("classId")) urlClassId = Number(sp.get("classId")) || null;
    if (sp.get("semesterId")) urlSemId = Number(sp.get("semesterId")) || null;
  } catch {
    // ignore SSR/missing window
  }
  return {
    yearId: urlYearId || (stored.yearId ? Number(stored.yearId) : null),
    classId: urlClassId || (stored.classId ? Number(stored.classId) : null),
    semesterId: urlSemId || (stored.semesterId ? Number(stored.semesterId) : null),
  };
}

function syncYearParamInUrl(yearId) {
  try {
    const url = new URL(window.location.href);
    url.searchParams.delete("yearId");
    if (yearId) {
      url.searchParams.set("schoolYearId", String(yearId));
    } else {
      url.searchParams.delete("schoolYearId");
    }
    const next = `${url.pathname}${url.search}${url.hash}`;
    const current = `${window.location.pathname}${window.location.search}${window.location.hash}`;
    if (next !== current) {
      window.history.replaceState(null, "", next);
    }
  } catch {
    // ignore history errors
  }
}

export function ClassDataProvider({ children }) {
  const { isAuthenticated } = useAuth();

  const initial = useMemo(() => readInitialSelection(), []);

  const [classes, setClasses] = useState([]);
  const [years, setYears] = useState([]);
  const [activityTypes, setActivityTypes] = useState([]);
  const [gradingConfig, setGradingConfig] = useState(null);

  const [selectedYearId, setSelectedYearIdState] = useState(initial.yearId);
  const [selectedClassId, setSelectedClassIdState] = useState(initial.classId);
  const [selectedSemesterId, setSelectedSemesterIdState] = useState(initial.semesterId);

  const [students, setStudents] = useState([]);
  const [grades, setGrades] = useState([]);
  const [statistics, setStatistics] = useState(null);

  const [loading, setLoading] = useState(false);
  const [detailsLoading, setDetailsLoading] = useState(false);
  const [error, setError] = useState(null);

  const yearSwitchSeqRef = useRef(0);
  const detailsSeqRef = useRef(0);
  const detailsAbortRef = useRef(null);
  const yearAbortRef = useRef(null);
  const initializedRef = useRef(false);

  // Persist active selection to localStorage and URL ?schoolYearId=
  useEffect(() => {
    try {
      localStorage.setItem(
        SELECTION_KEY,
        JSON.stringify({
          yearId: selectedYearId,
          classId: selectedClassId,
          semesterId: selectedSemesterId,
        }),
      );
    } catch {
      // ignore storage errors
    }
    syncYearParamInUrl(selectedYearId);
  }, [selectedYearId, selectedClassId, selectedSemesterId]);

  const setSelectedClassId = useCallback((id) => {
    setSelectedClassIdState(id ? Number(id) : null);
  }, []);

  const setSelectedSemesterId = useCallback((id) => {
    setSelectedSemesterIdState(id ? Number(id) : null);
  }, []);

  const setSelectedYearId = useCallback(
    (id) => {
      const nextYearId = id ? Number(id) : null;
      if (nextYearId === selectedYearId) return;
      // Abort any in-flight fetches from the previous year immediately
      if (yearAbortRef.current) yearAbortRef.current.abort();
      if (detailsAbortRef.current) detailsAbortRef.current.abort();
      yearSwitchSeqRef.current++;
      detailsSeqRef.current++;
      // Clear stale scoped data immediately while cascading fetch runs
      setStudents([]);
      setGrades([]);
      setStatistics(null);
      setClasses([]);
      setDetailsLoading(false);
      setSelectedClassIdState(null);
      setSelectedSemesterIdState(null);
      setSelectedYearIdState(nextYearId);
    },
    [selectedYearId],
  );

  const refreshClassDetails = useCallback(
    async (
      clsId = selectedClassId,
      semId = selectedSemesterId,
      yrId = selectedYearId,
    ) => {
      if (detailsAbortRef.current) {
        detailsAbortRef.current.abort();
      }
      if (!clsId || !yrId) {
        setStudents([]);
        setGrades([]);
        setStatistics(null);
        setDetailsLoading(false);
        return;
      }

      const controller = new AbortController();
      detailsAbortRef.current = controller;
      const reqId = ++detailsSeqRef.current;

      setDetailsLoading(true);
      try {
        const [studentList, gradeList, statsObj] = await Promise.all([
          api.listStudents(
            { schoolYearId: yrId, classId: clsId, includeArchived: true },
            { signal: controller.signal },
          ),
          api.listGradesForClass(clsId, yrId, semId, { signal: controller.signal }),
          semId
            ? api.getClassStatistics(clsId, semId, yrId, { signal: controller.signal })
            : Promise.resolve(null),
        ]);
        if (reqId !== detailsSeqRef.current) return;
        setStudents(studentList || []);
        setGrades(gradeList || []);
        setStatistics(statsObj || null);
      } catch (err) {
        if (err?.name === "AbortError" || reqId !== detailsSeqRef.current) return;
        setError(err.message);
      } finally {
        if (reqId === detailsSeqRef.current) {
          setDetailsLoading(false);
        }
      }
    },
    [selectedClassId, selectedSemesterId, selectedYearId],
  );

  const refreshAcademic = useCallback(async () => {
    const [yearsData, typesData, configData] = await Promise.all([
      api.listYears(),
      api.listActivityTypes(),
      api.getGradingConfig(),
    ]);
    const list = yearsData || [];
    setYears(list);
    setActivityTypes(typesData || []);
    setGradingConfig(configData || null);

    // Ensure selectedYearId & selectedSemesterId remain valid
    const resolvedYear =
      list.find((y) => y.id === selectedYearId) || list[0] || null;
    if (resolvedYear && resolvedYear.id !== selectedYearId) {
      setSelectedYearIdState(resolvedYear.id);
    } else if (!resolvedYear && selectedYearId !== null) {
      setSelectedYearIdState(null);
    }
    const allSemesters = resolvedYear?.semesters || [];
    const resolvedSem =
      allSemesters.find((s) => s.id === selectedSemesterId) ||
      allSemesters[0] ||
      null;
    if (resolvedSem?.id !== selectedSemesterId) {
      setSelectedSemesterIdState(resolvedSem?.id ?? null);
    }
    return { yearsData: list, typesData, configData };
  }, [selectedYearId, selectedSemesterId]);

  const refreshClasses = useCallback(
    async (yrId = selectedYearId) => {
      if (!yrId) {
        setClasses([]);
        setSelectedClassIdState(null);
        return [];
      }
      const list = (await api.listClasses(yrId)) || [];
      setClasses(list);
      setSelectedClassIdState((prev) => {
        if (prev && list.some((c) => c.id === prev)) return prev;
        return list[0]?.id ?? null;
      });
      return list;
    },
    [selectedYearId],
  );

  const refreshAll = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [yearsData, typesData, configData] = await Promise.all([
        api.listYears(),
        api.listActivityTypes(),
        api.getGradingConfig(),
      ]);
      const yearList = yearsData || [];
      setYears(yearList);
      setActivityTypes(typesData || []);
      setGradingConfig(configData || null);

      const resolvedYear =
        yearList.find((y) => y.id === selectedYearId) || yearList[0] || null;
      const resolvedYearId = resolvedYear?.id ?? null;
      setSelectedYearIdState(resolvedYearId);

      const resolvedSem =
        resolvedYear?.semesters?.find((s) => s.id === selectedSemesterId) ||
        resolvedYear?.semesters?.[0] ||
        null;
      const resolvedSemId = resolvedSem?.id ?? null;
      setSelectedSemesterIdState(resolvedSemId);

      if (resolvedYearId) {
        const clsList = (await api.listClasses(resolvedYearId)) || [];
        setClasses(clsList);
        const resolvedClsId = clsList.some((c) => c.id === selectedClassId)
          ? selectedClassId
          : clsList[0]?.id ?? null;
        setSelectedClassIdState(resolvedClsId);

        if (resolvedClsId) {
          await refreshClassDetails(resolvedClsId, resolvedSemId, resolvedYearId);
        } else {
          setStudents([]);
          setGrades([]);
          setStatistics(null);
        }
      } else {
        setClasses([]);
        setSelectedClassIdState(null);
        setStudents([]);
        setGrades([]);
        setStatistics(null);
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [selectedYearId, selectedClassId, selectedSemesterId, refreshClassDetails]);

  // Initial load on auth
  useEffect(() => {
    if (!isAuthenticated) {
      initializedRef.current = false;
      if (yearAbortRef.current) yearAbortRef.current.abort();
      if (detailsAbortRef.current) detailsAbortRef.current.abort();
      yearSwitchSeqRef.current++;
      detailsSeqRef.current++;
      setClasses([]);
      setYears([]);
      setStudents([]);
      setGrades([]);
      setStatistics(null);
      setDetailsLoading(false);
      return;
    }
    initializedRef.current = true;
    refreshAll();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isAuthenticated]);

  // Cascade fetch classes & semester when selectedYearId changes
  useEffect(() => {
    if (!isAuthenticated || !initializedRef.current || !selectedYearId) return;
    const yrObj = years.find((y) => y.id === selectedYearId);
    if (!yrObj) return;

    if (yearAbortRef.current) {
      yearAbortRef.current.abort();
    }
    const controller = new AbortController();
    yearAbortRef.current = controller;
    const seq = ++yearSwitchSeqRef.current;

    // Ensure active semester belongs to selectedYearId
    const yearSemesters = yrObj.semesters || [];
    const nextSemId = yearSemesters.some((s) => s.id === selectedSemesterId)
      ? selectedSemesterId
      : yearSemesters[0]?.id ?? null;
    if (nextSemId !== selectedSemesterId) {
      setSelectedSemesterIdState(nextSemId);
    }

    (async () => {
      try {
        const clsList = (await api.listClasses(selectedYearId, { signal: controller.signal })) || [];
        if (seq !== yearSwitchSeqRef.current) return;
        setClasses(clsList);
        const nextClsId = clsList.some((c) => c.id === selectedClassId)
          ? selectedClassId
          : clsList[0]?.id ?? null;
        if (nextClsId !== selectedClassId) {
          setSelectedClassIdState(nextClsId);
        }
        if (!nextClsId) {
          setStudents([]);
          setGrades([]);
          setStatistics(null);
        }
      } catch (err) {
        if (err?.name === "AbortError" || seq !== yearSwitchSeqRef.current) return;
        setError(err.message);
      }
    })();

    return () => controller.abort();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isAuthenticated, selectedYearId, years]);

  // Fetch class details whenever (selectedYearId, selectedClassId, selectedSemesterId) changes
  useEffect(() => {
    if (!isAuthenticated || !selectedYearId || !selectedClassId) {
      if (!selectedClassId) {
        if (detailsAbortRef.current) detailsAbortRef.current.abort();
        detailsSeqRef.current++;
        setStudents([]);
        setGrades([]);
        setStatistics(null);
        setDetailsLoading(false);
      }
      return;
    }
    const clsMatchesYear = classes.some(
      (c) => c.id === selectedClassId && (!c.schoolYearId || c.schoolYearId === selectedYearId),
    );
    const yrObj = years.find((y) => y.id === selectedYearId);
    const semMatchesYear =
      !selectedSemesterId ||
      (yrObj?.semesters || []).some((s) => s.id === selectedSemesterId);
    if (!clsMatchesYear || !semMatchesYear) return;

    refreshClassDetails(selectedClassId, selectedSemesterId, selectedYearId);
  }, [
    isAuthenticated,
    selectedYearId,
    selectedClassId,
    selectedSemesterId,
    classes,
    years,
    refreshClassDetails,
  ]);

  const selectedYear = useMemo(
    () => years.find((y) => y.id === selectedYearId) || years[0] || null,
    [years, selectedYearId],
  );

  const selectedClass = useMemo(
    () => classes.find((c) => c.id === selectedClassId) || classes[0] || null,
    [classes, selectedClassId],
  );

  const semesters = useMemo(() => selectedYear?.semesters || [], [selectedYear]);

  const selectedSemester = useMemo(
    () => semesters.find((s) => s.id === selectedSemesterId) || semesters[0] || null,
    [semesters, selectedSemesterId],
  );

  const selectedYearLabel = selectedYear
    ? `${selectedYear.startYear}/${selectedYear.endYear}`
    : null;

  // Convenient classList shape for AppLayout switcher
  const classList = useMemo(
    () =>
      classes.map((c) => ({
        id: c.id,
        name: c.name,
        level: c.level,
        schoolName: c.schoolName,
        schoolYearId: c.schoolYearId,
        shortSem: selectedSemester ? `S${selectedSemester.number}` : "S1",
        count: c.studentCount ?? 0,
      })),
    [classes, selectedSemester],
  );

  // Student mutations (always scoped to active year)
  const addStudent = useCallback(
    async (payload) => {
      const created = await api.createStudent({
        ...payload,
        classId: payload.classId ?? selectedClassId,
        schoolYearId: payload.schoolYearId ?? selectedYearId,
      });
      await Promise.all([
        refreshClasses(selectedYearId),
        refreshClassDetails(selectedClassId, selectedSemesterId, selectedYearId),
      ]);
      return created;
    },
    [selectedClassId, selectedSemesterId, selectedYearId, refreshClasses, refreshClassDetails],
  );

  const updateStudent = useCallback(
    async (id, payload) => {
      const updated = await api.updateStudent(id, {
        ...payload,
        schoolYearId: payload.schoolYearId ?? selectedYearId,
      });
      await Promise.all([
        refreshClasses(selectedYearId),
        refreshClassDetails(selectedClassId, selectedSemesterId, selectedYearId),
      ]);
      return updated;
    },
    [selectedClassId, selectedSemesterId, selectedYearId, refreshClasses, refreshClassDetails],
  );

  const archiveStudent = useCallback(
    async (id, archived = true) => {
      const updated = await api.archiveStudent(id, archived);
      await Promise.all([
        refreshClasses(selectedYearId),
        refreshClassDetails(selectedClassId, selectedSemesterId, selectedYearId),
      ]);
      return updated;
    },
    [selectedClassId, selectedSemesterId, selectedYearId, refreshClasses, refreshClassDetails],
  );

  const deleteStudent = useCallback(
    async (id) => {
      await api.deleteStudent(id);
      await Promise.all([
        refreshClasses(selectedYearId),
        refreshClassDetails(selectedClassId, selectedSemesterId, selectedYearId),
      ]);
    },
    [selectedClassId, selectedSemesterId, selectedYearId, refreshClasses, refreshClassDetails],
  );

  // Bulk grade save (strictly scoped to active year)
  const saveGradesBulk = useCallback(
    async (gradeRequests) => {
      const saved = await api.saveGradesBulk(gradeRequests, selectedYearId);
      await refreshClassDetails(selectedClassId, selectedSemesterId, selectedYearId);
      return saved;
    },
    [selectedClassId, selectedSemesterId, selectedYearId, refreshClassDetails],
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
      selectedYearLabel,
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
      selectedYearLabel,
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
