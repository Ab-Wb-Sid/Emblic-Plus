import { useState } from "react";
import { Link, useLocation } from "react-router-dom";
import Field from "../components/Field.jsx";
import { api } from "../api.js";
import { useSeo } from "../utils.js";

export function ForgotPassword() {
  useSeo("Forgot password", undefined, { noindex: true });
  const [email, setEmail] = useState("");
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState("");
  const [error, setError] = useState("");

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true); setError("");
    try { setDone((await api.post("/auth/forgot-password", { email })).message); }
    catch (err) { setError(err.errors?.email || err.message); }
    finally { setBusy(false); }
  };

  return (
    <section className="cart-page"><div className="container narrow">
      <form className="panel stack" onSubmit={submit} noValidate>
        <h1 className="section-title">Forgot your password?</h1>
        {done ? <p className="form-ok">{done} Check your spam folder too.</p> : (
          <>
            <Field label="Email"><input type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" required /></Field>
            {error && <p className="form-error">{error}</p>}
            <button className="btn" disabled={busy}>{busy ? "Sending…" : "Send reset link"}</button>
          </>
        )}
        <p className="muted small center"><Link to="/login" className="link-arrow">Back to log in</Link></p>
      </form>
    </div></section>
  );
}

export function ResetPassword() {
  useSeo("Choose a new password", undefined, { noindex: true });
  const { hash } = useLocation();
  const token = new URLSearchParams(hash.slice(1)).get("token") || "";
  const [form, setForm] = useState({ password: "", confirm: "" });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));

  const submit = async (e) => {
    e.preventDefault();
    setError("");
    if (form.password !== form.confirm) return setError("Passwords don't match.");
    setBusy(true);
    try {
      await api.post("/auth/reset-password", { token, password: form.password });
      window.location.replace("/account"); // full load, so the new session is picked up
    } catch (err) {
      setError(err.errors?.password || err.errors?.token || err.message);
      setBusy(false);
    }
  };

  return (
    <section className="cart-page"><div className="container narrow">
      <form className="panel stack" onSubmit={submit} noValidate>
        <h1 className="section-title">Choose a new password</h1>
        <Field label="New password (8+ characters)"><input type="password" value={form.password} onChange={set("password")} autoComplete="new-password" required /></Field>
        <Field label="Confirm new password"><input type="password" value={form.confirm} onChange={set("confirm")} autoComplete="new-password" required /></Field>
        {error && <p className="form-error">{error}</p>}
        <button className="btn" disabled={busy || !token}>{busy ? "Saving…" : "Save password"}</button>
        {!token && <p className="form-error">This link is incomplete.</p>}
        <p className="muted small center"><Link to="/forgot-password" className="link-arrow">Send me a new link</Link></p>
      </form>
    </div></section>
  );
}
