import { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import { api, whenExpired } from "./api.js";

const Ctx = createContext(null);
export const useAuth = () => useContext(Ctx);

const MINUTE = 60 * 1000;
const WARN_IDLE = MINUTE;
const WARN_END = 5 * MINUTE;
const EXPIRED = "Your session has expired. Please log in again.";
const ACTIVITY = ["pointerdown", "pointermove", "keydown", "wheel", "touchstart", "scroll"];

/** When this admin last did something, shared by every open tab so one busy tab keeps the others logged in. */
const KEY = "ep-admin-active";
let memory = 0; // stands in when the browser blocks storage
const lastActive = {
  get: () => { try { return Number(localStorage.getItem(KEY)) || 0; } catch { return memory; } },
  set: () => { memory = Date.now(); try { localStorage.setItem(KEY, memory); } catch { /* memory is enough */ } },
  clear: () => { memory = 0; try { localStorage.removeItem(KEY); } catch { /* nothing stored */ } }
};

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [ready, setReady] = useState(false);
  const [notice, setNotice] = useState(""); // shown on the login page
  const [warning, setWarning] = useState(null); // { kind: "idle" | "end", seconds }
  const limits = useRef({ idle: 30 * MINUTE, endsAt: Infinity });

  const start = useCallback(({ user: u, session }) => {
    if (session) limits.current = { idle: session.idleMinutes * MINUTE, endsAt: Date.now() + session.endsIn };
    setUser(u);
  }, []);

  /** The login ended by itself. Says so only if someone was in fact logged in here. */
  const expire = useCallback(() => {
    if (lastActive.get()) setNotice(EXPIRED);
    lastActive.clear();
    setWarning(null);
    setUser(null);
  }, []);

  useEffect(() => {
    whenExpired(expire);
    api.get("/auth/me").then((r) => {
      const seen = lastActive.get();
      if (seen && Date.now() - seen > r.session.idleMinutes * MINUTE) {
        api.post("/auth/logout").catch(() => {});
        return expire();
      }
      lastActive.set();
      start(r);
    }).catch(() => setUser(null)).finally(() => setReady(true));
  }, [expire, start]);

  const loggedIn = Boolean(user);
  useEffect(() => {
    if (!loggedIn) return;
    let pinged = Date.now();
    let noted = 0;

    /** Ends the session if its time is up. Returns true if it did. */
    const check = () => {
      const now = Date.now();
      const { idle, endsAt } = limits.current;
      const idleLeft = (lastActive.get() || now) + idle - now;
      const endLeft = endsAt - now;
      if (idleLeft <= 0 || endLeft <= 0) {
        api.post("/auth/logout").catch(() => {}); // the server also ends it by itself
        expire();
        return true;
      }
      const next = idleLeft <= WARN_IDLE ? { kind: "idle", seconds: Math.ceil(idleLeft / 1000) } : endLeft <= WARN_END ? { kind: "end" } : null;
      setWarning((w) => (w?.kind === next?.kind && w?.seconds === next?.seconds ? w : next));
      return false;
    };

    const active = () => {
      const now = Date.now();
      if (now - noted < 1000) return;
      // first: after the computer wakes up, the first mouse move must not revive an old session
      if (check()) return;
      noted = now;
      lastActive.set();
      check();
      // typing in a long form sends no requests, so tell the server someone is here
      if (now - pinged > MINUTE) {
        pinged = now;
        api.get("/auth/me").then(({ session }) => { limits.current.endsAt = Date.now() + session.endsIn; }).catch(() => {});
      }
    };

    // logging out in one tab logs out the others
    const onStorage = (e) => { if (e.key === KEY && e.newValue === null) { setWarning(null); setUser(null); } };

    const timer = setInterval(check, 1000);
    ACTIVITY.forEach((n) => window.addEventListener(n, active, { passive: true, capture: true }));
    document.addEventListener("visibilitychange", check);
    window.addEventListener("focus", check);
    window.addEventListener("storage", onStorage);
    return () => {
      clearInterval(timer);
      ACTIVITY.forEach((n) => window.removeEventListener(n, active, { capture: true }));
      document.removeEventListener("visibilitychange", check);
      window.removeEventListener("focus", check);
      window.removeEventListener("storage", onStorage);
    };
  }, [loggedIn, expire]);

  const login = async (email, password) => {
    const r = await api.post("/auth/login", { email, password });
    lastActive.set();
    setNotice("");
    start(r);
  };
  const logout = async () => {
    await api.post("/auth/logout");
    lastActive.clear();
    setWarning(null);
    setUser(null);
  };
  return <Ctx.Provider value={{ user, ready, notice, warning, login, logout }}>{children}</Ctx.Provider>;
}
