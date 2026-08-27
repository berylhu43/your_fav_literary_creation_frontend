import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { api, configureApi } from "@/lib/api";

const TOKEN_KEY = "ledger.token";
const USERNAME_KEY = "ledger.username";

interface AuthState {
  token: string | null;
  username: string | null;
  isAuthenticated: boolean;
  login: (username: string, password: string) => Promise<void>;
  register: (username: string, password: string, email: string) => Promise<void>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthState | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [token, setToken] = useState<string | null>(() =>
    localStorage.getItem(TOKEN_KEY),
  );
  const [username, setUsername] = useState<string | null>(() =>
    localStorage.getItem(USERNAME_KEY),
  );

  // A ref so the api client always reads the latest token without being
  // re-configured on every render.
  const tokenRef = useRef(token);
  tokenRef.current = token;

  const clearSession = useCallback(() => {
    setToken(null);
    setUsername(null);
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(USERNAME_KEY);
  }, []);

  // Keep a ref to the latest clearSession so the once-registered handler
  // always calls the current version.
  const clearSessionRef = useRef(clearSession);
  clearSessionRef.current = clearSession;

  // Wire the api client synchronously (not in an effect): a query on a
  // protected route can fire before parent effects run, and we must never
  // send an authed request without the token getter in place. Guarded so it
  // only registers once; the closures read live refs, so they never go stale.
  const configuredRef = useRef(false);
  if (!configuredRef.current) {
    configureApi({
      getToken: () => tokenRef.current,
      onUnauthorized: () => clearSessionRef.current(),
    });
    configuredRef.current = true;
  }

  const persistSession = useCallback((nextToken: string, nextUsername: string) => {
    setToken(nextToken);
    setUsername(nextUsername);
    localStorage.setItem(TOKEN_KEY, nextToken);
    localStorage.setItem(USERNAME_KEY, nextUsername);
  }, []);

  const login = useCallback(
    async (user: string, password: string) => {
      const { token: nextToken } = await api.login(user, password);
      persistSession(nextToken, user);
    },
    [persistSession],
  );

  const register = useCallback(
    async (user: string, password: string, email: string) => {
      const res = await api.register(user, password, email);
      persistSession(res.token, res.username);
    },
    [persistSession],
  );

  const logout = useCallback(async () => {
    // Best-effort server-side token deletion; drop local state regardless.
    try {
      await api.logout();
    } catch {
      // Token may already be invalid — clearing locally is what matters.
    }
    clearSession();
  }, [clearSession]);

  const value = useMemo<AuthState>(
    () => ({
      token,
      username,
      isAuthenticated: Boolean(token),
      login,
      register,
      logout,
    }),
    [token, username, login, register, logout],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

// eslint-disable-next-line react-refresh/only-export-components
export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within an AuthProvider");
  return ctx;
}
