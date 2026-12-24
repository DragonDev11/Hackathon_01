import {
  createContext,
  useContext,
  useEffect,
  useState,
  useCallback,
  useMemo,
} from "react";
import { api } from "../services/api";

const SESSION_KEY = "studapp_professor_session";
const AuthContext = createContext(null);

function normalizeProfessor(prof) {
  if (!prof) return null;
  const fullName = [prof.name, prof.familyName].filter(Boolean).join(" ").trim() || prof.username;
  return {
    ...prof,
    fullName,
    full_name: fullName,
    email: prof.email || `${prof.username}@studapp.local`,
    role: "teacher",
  };
}

function readStoredSession() {
  try {
    const raw = sessionStorage.getItem(SESSION_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function AuthProvider({ children }) {
  const [teacher, setTeacher] = useState(() => readStoredSession());
  const [professorProfile, setProfessorProfile] = useState(null);
  const [isInitialized, setIsInitialized] = useState(null);
  const [isCheckingSession, setIsCheckingSession] = useState(true);
  const [sessionExpired, setSessionExpired] = useState(false);

  const persistTeacher = useCallback((prof) => {
    const normalized = normalizeProfessor(prof);
    setTeacher(normalized);
    try {
      if (normalized) {
        sessionStorage.setItem(SESSION_KEY, JSON.stringify(normalized));
      } else {
        sessionStorage.removeItem(SESSION_KEY);
      }
    } catch {
      // ignore storage errors
    }
    return normalized;
  }, []);

  const refreshProfile = useCallback(
    async (profId, schoolYearId) => {
      const targetId = profId ?? teacher?.id;
      const profile = await api.getProfile(targetId, schoolYearId);
      setProfessorProfile(profile);
      if (profile?.professor) {
        persistTeacher(profile.professor);
      }
      return profile;
    },
    [teacher?.id, persistTeacher],
  );

  useEffect(() => {
    let cancelled = false;

    async function bootstrap() {
      try {
        const status = await api.authStatus();
        if (cancelled) return;
        setIsInitialized(Boolean(status?.initialized));

        const stored = readStoredSession();
        if (stored?.id && status?.initialized) {
          try {
            const profile = await api.getProfile(stored.id);
            if (!cancelled) {
              setProfessorProfile(profile);
              persistTeacher(profile.professor);
              setSessionExpired(false);
            }
          } catch (err) {
            if (!cancelled && err.status === 404) {
              persistTeacher(null);
              setProfessorProfile(null);
              setSessionExpired(true);
            }
          }
        } else if (!status?.initialized && stored) {
          persistTeacher(null);
          setProfessorProfile(null);
        }
      } catch {
        // Backend may not be reachable yet; keep UI usable and let login show error
      } finally {
        if (!cancelled) setIsCheckingSession(false);
      }
    }

    bootstrap();
    return () => {
      cancelled = true;
    };
  }, [persistTeacher]);

  const login = useCallback(
    async ({ identifier, password }) => {
      const username = (identifier || "").trim();
      const data = await api.login({ username, password });
      if (!data?.authenticated || !data?.professor) {
        const err = new Error(data?.message || "Invalid username or password.");
        err.code = "INVALID_CREDENTIALS";
        throw err;
      }
      const normalized = persistTeacher(data.professor);
      setIsInitialized(true);
      setSessionExpired(false);
      try {
        const profile = await api.getProfile(data.professor.id);
        setProfessorProfile(profile);
      } catch {
        // non-blocking
      }
      return normalized;
    },
    [persistTeacher],
  );

  const register = useCallback(
    async ({ name, familyName, full_name, username, email, password, subjectName, gender }) => {
      let resolvedFirst = (name || "").trim();
      let resolvedFamily = (familyName || "").trim();
      if ((!resolvedFirst || !resolvedFamily) && full_name) {
        const parts = full_name.trim().split(/\s+/);
        resolvedFirst = resolvedFirst || parts[0] || "Teacher";
        resolvedFamily = resolvedFamily || parts.slice(1).join(" ") || resolvedFirst;
      }
      const resolvedUsername = (username || email || "").trim();
      const data = await api.register({
        name: resolvedFirst,
        familyName: resolvedFamily,
        username: resolvedUsername,
        password,
        subjectName: subjectName || undefined,
        gender: gender || undefined,
      });
      const normalized = persistTeacher(data.professor);
      setIsInitialized(true);
      setSessionExpired(false);
      try {
        const profile = await api.getProfile(data.professor.id);
        setProfessorProfile(profile);
      } catch {
        // non-blocking
      }
      return normalized;
    },
    [persistTeacher],
  );

  const completeOnboarding = useCallback(
    async (payload) => {
      const data = await api.completeOnboarding(payload);
      const normalized = persistTeacher(data.professor);
      setIsInitialized(true);
      setSessionExpired(false);
      try {
        const profile = await api.getProfile(data.professor.id);
        setProfessorProfile(profile);
      } catch {
        // non-blocking
      }
      return normalized;
    },
    [persistTeacher],
  );

  const logout = useCallback(() => {
    persistTeacher(null);
    setProfessorProfile(null);
    setSessionExpired(false);
  }, [persistTeacher]);

  const value = useMemo(
    () => ({
      teacher,
      user: teacher,
      professorProfile,
      isInitialized,
      isAuthenticated: Boolean(teacher?.id),
      isCheckingSession,
      sessionExpired,
      clearExpiredFlag: () => setSessionExpired(false),
      login,
      register,
      completeOnboarding,
      refreshProfile,
      logout,
    }),
    [
      teacher,
      professorProfile,
      isInitialized,
      isCheckingSession,
      sessionExpired,
      login,
      register,
      completeOnboarding,
      refreshProfile,
      logout,
    ],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

// eslint-disable-next-line react-refresh/only-export-components
export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside AuthProvider");
  return ctx;
}
