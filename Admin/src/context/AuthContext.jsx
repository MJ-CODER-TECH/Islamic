import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import authService from "../services/authService";
import { onUnauthorized } from "../services/api";
import { tokenStorage, userStorage } from "../utils/storage";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => userStorage.get());
  const [initializing, setInitializing] = useState(true);

  const logout = useCallback(async () => {
    try {
      await authService.logout();
    } finally {
      tokenStorage.clear();
      userStorage.clear();
      setUser(null);
    }
  }, []);

  useEffect(() => onUnauthorized(() => logout()), [logout]);

  useEffect(() => {
    let active = true;

    const bootstrap = async () => {
      const token = tokenStorage.get();

      if (!token) {
        if (active) setInitializing(false);
        return;
      }

      try {
        const res = await authService.me();

        const admin = res?.data;

        if (active && admin) {
          setUser(admin);
          userStorage.set(admin, true);
        }
      } catch {
        tokenStorage.clear();
        userStorage.clear();

        if (active) {
          setUser(null);
        }
      } finally {
        if (active) {
          setInitializing(false);
        }
      }
    };

    bootstrap();

    return () => {
      active = false;
    };
  }, []);

  const login = useCallback(async ({ email, password, remember }) => {
    const res = await authService.login({ email, password });

  const accessToken = res?.data?.accessToken;

  const refreshToken = res?.data?.refreshToken;

  const admin = res?.data?.admin;

  if (!accessToken || !refreshToken || !admin) {
    throw new Error("Invalid login response from server");
  }

  tokenStorage.set(accessToken, remember, refreshToken);

  userStorage.set(admin, remember);

  setUser(admin);

  return admin;
  }, []);

  const hasPermission = useCallback(
    (module, action = "view") => {
      if (!user) return false;

      if (user.permissions?.includes("*")) {
        return true;
      }

      return Boolean(user.permissions?.includes(`${module}:${action}`));
    },
    [user],
  );

  const value = useMemo(
    () => ({
      user,
      isAuthenticated: Boolean(user),
      initializing,
      login,
      logout,
      hasPermission,
    }),
    [user, initializing, login, logout, hasPermission],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);

  if (!ctx) {
    throw new Error("useAuth must be used inside <AuthProvider>");
  }

  return ctx;
}

export default AuthContext;
