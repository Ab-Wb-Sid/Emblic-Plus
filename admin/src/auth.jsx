import { createContext, useContext, useEffect, useState } from "react";
import { api } from "./api.js";

const Ctx = createContext(null);
export const useAuth = () => useContext(Ctx);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [ready, setReady] = useState(false);
  useEffect(() => { api.get("/auth/me").then((r) => setUser(r.user)).catch(() => setUser(null)).finally(() => setReady(true)); }, []);
  const login = async (email, password) => { const r = await api.post("/auth/login", { email, password }); setUser(r.user); };
  const logout = async () => { await api.post("/auth/logout"); setUser(null); };
  return <Ctx.Provider value={{ user, ready, login, logout }}>{children}</Ctx.Provider>;
}
