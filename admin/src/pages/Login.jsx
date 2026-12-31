import { useState } from "react";
import { Navigate, useLocation } from "react-router-dom";
import { useAuth } from "../auth.jsx";
import { Err } from "../components/ui.jsx";

export default function Login() {
  const { user, notice, login } = useAuth();
  const { state } = useLocation();
  const [f, setF] = useState({ email: "", password: "" });
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  if (user) return <Navigate to={state?.from || "/"} replace />; // back to the page the session ended on

  const submit = async (e) => {
    e.preventDefault(); setBusy(true); setError("");
    try { await login(f.email, f.password); }
    catch (err) { setError(err.message); setBusy(false); }
  };
  return (
    <div className="login">
      <div className="login__side">
        <h1>Emblic Plus admin</h1>
        <img src="/images/bottle.webp?v=2" width="142" height="600" alt="" />
      </div>
      <form className="login__box" onSubmit={submit}>
        {notice && <p className="login__notice" role="status">{notice}</p>}
        <label>Email<input type="email" autoComplete="username" value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} required autoFocus /></label>
        <label>Password<input type="password" autoComplete="current-password" value={f.password} onChange={(e) => setF({ ...f, password: e.target.value })} required /></label>
        <Err>{error}</Err>
        <button className="btn" disabled={busy}>{busy ? "Signing in…" : "Sign in"}</button>
      </form>
    </div>
  );
}
