import {
  createContext,
  useContext,
  useEffect,
  useState,
  useCallback,
} from "react";
import { loginRequest, verifySessionRequest } from "../api/auth";

const TOKEN_STORAGE_KEY = "massarai_session_token";
const ENABLE_DEMO_AUTH = true; // Set to false once FastAPI backend is running
const DEMO_TOKEN = "massarai_demo_token";
const DEMO_TEACHER = {
  id: "demo-1",
  username: "prof.hmichi",
  email: "hmichi@school.ma",
  full_name: "Prof. Nadia Hmichi",
  role: "teacher",
};

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [teacher, setTeacher] = useState(null);
  const [token, setToken] = useState(() =>
    sessionStorage.getItem(TOKEN_STORAGE_KEY),
  );
  const [isCheckingSession, setIsCheckingSession] = useState(Boolean(token));
  const [sessionExpired, setSessionExpired] = useState(false);

  const clearSession = useCallback((expired = false) => {
    sessionStorage.removeItem(TOKEN_STORAGE_KEY);
    setToken(null);
    setTeacher(null);
    setSessionExpired(expired);
    setIsCheckingSession(false);
  }, []);

  useEffect(() => {
    if (!token) return;

    // Keep demo session alive across page reloads without calling the backend
    if (ENABLE_DEMO_AUTH && token === DEMO_TOKEN) {
      setTeacher(DEMO_TEACHER);
      setSessionExpired(false);
      setIsCheckingSession(false);
      return;
    }

    let cancelled = false;
    verifySessionRequest(token)
      .then((data) => {
        if (!cancelled) {
          setTeacher(data.teacher);
          setSessionExpired(false);
        }
      })
      .catch((err) => {
        if (!cancelled) {
          clearSession(err.code === "SESSION_EXPIRED");
        }
      })
      .finally(() => {
        if (!cancelled) setIsCheckingSession(false);
      });

    return () => {
      cancelled = true;
    };
  }, [token, clearSession]);

  const login = useCallback(async ({ identifier, password }) => {
    if (ENABLE_DEMO_AUTH) {
      const id = identifier.trim().toLowerCase();
      const validDemo =
        (id === "prof.hmichi" || id === "hmichi@school.ma") &&
        password === "Massar@2026";

      if (validDemo) {
        sessionStorage.setItem(TOKEN_STORAGE_KEY, DEMO_TOKEN);
        setToken(DEMO_TOKEN);
        setTeacher(DEMO_TEACHER);
        setSessionExpired(false);
        setIsCheckingSession(false);
        return DEMO_TEACHER;
      }

      const err = new Error(
        "Invalid credentials. Use prof.hmichi / Massar@2026 for demo mode.",
      );
      err.code = "INVALID_CREDENTIALS";
      throw err;
    }

    const data = await loginRequest({ identifier, password });
    // Store only the signed session token—never store passwords
    sessionStorage.setItem(TOKEN_STORAGE_KEY, data.access_token);
    setToken(data.access_token);
    setTeacher(data.teacher);
    setSessionExpired(false);
    return data.teacher;
  }, []);

  const logout = useCallback(() => {
    clearSession(false);
  }, [clearSession]);

  return (
    <AuthContext.Provider
      value={{
        teacher,
        user: teacher, // alias so components reading user or teacher both work
        token,
        isAuthenticated: Boolean(token && teacher),
        isCheckingSession,
        sessionExpired,
        clearExpiredFlag: () => setSessionExpired(false),
        login,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

// eslint-disable-next-line react-refresh/only-export-components
export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside AuthProvider");
  return ctx;
}
