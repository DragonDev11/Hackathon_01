import {
  createContext,
  useContext,
  useEffect,
  useState,
  useCallback,
} from "react";
import { loginRequest, verifySessionRequest } from "../api/auth";

const TOKEN_STORAGE_KEY = "massarai_session_token";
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
