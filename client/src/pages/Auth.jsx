import { useState } from "react";
import { Link, Navigate, useLocation, useNavigate } from "react-router-dom";
import Field from "../components/Field.jsx";
import { useAuth } from "../context/AuthContext.jsx";
import { useSeo } from "../utils.js";

function useAuthForm(action, initial) {
  const navigate = useNavigate();
  const { state } = useLocation();
  const [form, setForm] = useState(initial);
  const [errors, setErrors] = useState({});
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => { setForm((f) => ({ ...f, [k]: e.target.value })); setErrors((x) => ({ ...x, [k]: undefined })); };

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true); setError(""); setErrors({});
    try { await action(form); navigate(state?.from || "/account", { replace: true }); }
    catch (err) { setErrors(err.errors || {}); setError(Object.keys(err.errors || {}).length ? "" : err.message); }
    finally { setBusy(false); }
  };
  return { form, set, errors, error, busy, submit };
}

export function Login() {
  useSeo("Log in", undefined, { noindex: true });
  const { user, login } = useAuth();
  const f = useAuthForm((v) => login(v.email, v.password), { email: "", password: "" });
  if (user) return <Navigate to="/account" replace />;
  return (
    <section className="cart-page"><div className="container narrow">
      <form className="panel stack" onSubmit={f.submit} noValidate>
        <h1 className="section-title">Welcome back</h1>
        <Field label="Email" error={f.errors.email}><input type="email" value={f.form.email} onChange={f.set("email")} autoComplete="email" required /></Field>
        <Field label="Password" error={f.errors.password}><input type="password" value={f.form.password} onChange={f.set("password")} autoComplete="current-password" required /></Field>
        <p className="small"><Link to="/forgot-password" className="link-arrow">Forgot your password?</Link></p>
        {f.error && <p className="form-error">{f.error}</p>}
        <button className="btn" disabled={f.busy}>{f.busy ? "Logging in…" : "Log in"}</button>
        <p className="muted small center">New here? <Link to="/register" className="link-arrow">Create an account</Link></p>
      </form>
    </div></section>
  );
}

export function Register() {
  useSeo("Create account", undefined, { noindex: true });
  const { user, register } = useAuth();
  const f = useAuthForm(register, { name: "", email: "", password: "", phone: "" });
  if (user) return <Navigate to="/account" replace />;
  return (
    <section className="cart-page"><div className="container narrow">
      <form className="panel stack" onSubmit={f.submit} noValidate>
        <h1 className="section-title">Create your account</h1>
        <Field label="Full name" error={f.errors.name}><input value={f.form.name} onChange={f.set("name")} autoComplete="name" required /></Field>
        <Field label="Email" error={f.errors.email}><input type="email" value={f.form.email} onChange={f.set("email")} autoComplete="email" required /></Field>
        <Field label="Phone" optional error={f.errors.phone}><input type="tel" value={f.form.phone} onChange={f.set("phone")} placeholder="03XX-XXXXXXX" autoComplete="tel" /></Field>
        <Field label="Password (8+ characters)" error={f.errors.password}><input type="password" value={f.form.password} onChange={f.set("password")} autoComplete="new-password" required /></Field>
        {f.error && <p className="form-error">{f.error}</p>}
        <button className="btn" disabled={f.busy}>{f.busy ? "Creating…" : "Create account"}</button>
        <p className="muted small center">By creating an account you agree to our <Link to="/terms" className="link-arrow">Terms</Link> and <Link to="/privacy" className="link-arrow">Privacy Policy</Link>.</p>
        <p className="muted small center">Already registered? <Link to="/login" className="link-arrow">Log in</Link></p>
      </form>
    </div></section>
  );
}
