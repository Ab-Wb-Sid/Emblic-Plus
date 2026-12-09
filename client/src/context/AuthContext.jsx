import { createContext, useContext, useEffect, useState, useCallback } from "react";
import { api } from "../api.js";

const AuthContext = createContext(null);
export const useAuth = () => useContext(AuthContext);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    api.get("/auth/me").then((r) => setUser(r.user)).catch(() => setUser(null)).finally(() => setReady(true));
  }, []);

  const login = useCallback(async (email, password) => { const r = await api.post("/auth/login", { email, password }); setUser(r.user); return r.user; }, []);
  const register = useCallback(async (data) => { const r = await api.post("/auth/register", data); setUser(r.user); return r.user; }, []);
  const logout = useCallback(async () => { await api.post("/auth/logout"); setUser(null); }, []);

  return <AuthContext.Provider value={{ user, setUser, ready, login, register, logout }}>{children}</AuthContext.Provider>;
}
