import { createContext, useContext, useMemo, useState, useEffect } from "react";
import { getToken, setToken as persistToken } from "../api";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    try {
      const raw = localStorage.getItem("sarg_user");
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  });
  const [token, setTokenState] = useState(getToken);

  useEffect(() => {
    if (user) localStorage.setItem("sarg_user", JSON.stringify(user));
    else localStorage.removeItem("sarg_user");
  }, [user]);

  const loginSession = (payload) => {
    persistToken(payload.token);
    setTokenState(payload.token);
    setUser(payload.user);
  };

  const logout = () => {
    persistToken(null);
    setTokenState(null);
    setUser(null);
  };

  const value = useMemo(
    () => ({
      user,
      token,
      isAuthenticated: Boolean(token && user),
      loginSession,
      logout,
    }),
    [user, token]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
}
