import { useRef, useState } from "react";
import { Link, Navigate, useLocation, useNavigate } from "react-router-dom";
import Bottles from "../components/Bottles.jsx";
import Field from "../components/Field.jsx";
import { useAuth } from "../context/AuthContext.jsx";
import { useTitleReveal } from "../lib/motion.js";
import { useSeo } from "../utils.js";

/** Heading and bottle on sage, form on white. Shared by log in, register and the password pages. */
export function AuthSplit({ title, children }) {
  const ref = useRef(null);
  useTitleReveal(ref);
  return (
    <div className="auth">
      <div className="auth__side">
        <h1 className="display auth__title" ref={ref}>{title}</h1>
        <div className="auth__bottle"><Bottles image="/images/p-single.jpg" eager /></div>
      </div>
      <div className="auth__main">{children}</div>
    </div>
  );
}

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
    <AuthSplit title="Welcome back">
      <form className="stack" onSubmit={f.submit} noValidate>
        <Field label="Email" error={f.errors.email}><input type="email" value={f.form.email} onChange={f.set("email")} autoComplete="email" required /></Field>
        <Field label="Password" error={f.errors.password}><input type="password" value={f.form.password} onChange={f.set("password")} autoComplete="current-password" required /></Field>
        {f.error && <p className="form-error" role="alert">{f.error}</p>}
        <button className="btn btn--block" disabled={f.busy}>{f.busy ? "Logging in…" : "Log in"}</button>
        <p className="auth__links"><Link to="/forgot-password" className="link">Forgot your password?</Link><span>New here? <Link to="/register" className="link">Create an account</Link></span></p>
      </form>
    </AuthSplit>
  );
}

export function Register() {
  useSeo("Create account", undefined, { noindex: true });
  const { user, register } = useAuth();
  const f = useAuthForm(register, { name: "", email: "", password: "", phone: "" });
  if (user) return <Navigate to="/account" replace />;
  return (
    <AuthSplit title="Create your account">
      <form className="stack" onSubmit={f.submit} noValidate>
        <Field label="Full name" error={f.errors.name}><input value={f.form.name} onChange={f.set("name")} autoComplete="name" required /></Field>
        <Field label="Email" error={f.errors.email}><input type="email" value={f.form.email} onChange={f.set("email")} autoComplete="email" required /></Field>
        <Field label="Phone" optional error={f.errors.phone}><input type="tel" value={f.form.phone} onChange={f.set("phone")} placeholder="03XX-XXXXXXX" autoComplete="tel" /></Field>
        <Field label="Password (8+ characters)" error={f.errors.password}><input type="password" value={f.form.password} onChange={f.set("password")} autoComplete="new-password" required /></Field>
        {f.error && <p className="form-error" role="alert">{f.error}</p>}
        <button className="btn btn--block" disabled={f.busy}>{f.busy ? "Creating…" : "Create account"}</button>
        <p className="small soft">By creating an account you agree to our <Link to="/terms" className="link">terms</Link> and <Link to="/privacy" className="link">privacy policy</Link>.</p>
        <p className="auth__links"><span>Already registered? <Link to="/login" className="link">Log in</Link></span></p>
      </form>
    </AuthSplit>
  );
}
