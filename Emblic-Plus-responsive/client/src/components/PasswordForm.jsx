import { useState } from "react";
import Field from "./Field.jsx";
import { api } from "../api.js";

export default function PasswordForm() {
  const empty = { currentPassword: "", newPassword: "", confirm: "" };
  const [f, setF] = useState(empty);
  const [errors, setErrors] = useState({});
  const [msg, setMsg] = useState({ ok: true, text: "" });
  const set = (k) => (e) => setF((x) => ({ ...x, [k]: e.target.value }));
  const save = async (e) => {
    e.preventDefault(); setErrors({}); setMsg({ ok: true, text: "" });
    if (f.newPassword !== f.confirm) return setErrors({ confirm: "Passwords don't match" });
    try {
      await api.post("/auth/password", { currentPassword: f.currentPassword, newPassword: f.newPassword });
      setF(empty); setMsg({ ok: true, text: "Password changed. Other devices have been signed out." });
    } catch (err) { setErrors(err.errors || {}); setMsg({ ok: false, text: err.message }); }
  };
  const FIELDS = [["currentPassword", "Current password", "current-password"], ["newPassword", "New password", "new-password"], ["confirm", "Confirm new password", "new-password"]];

  return (
    <form className="stack" onSubmit={save} style={{ marginTop: 24 }}>
      <h3>Change password</h3>
      {FIELDS.map(([k, label, auto]) => (
        <Field key={k} label={label} error={errors[k]}><input type="password" autoComplete={auto} value={f[k]} onChange={set(k)} /></Field>
      ))}
      <button className="btn btn-sm">Update password</button>
      {msg.text && <p className={msg.ok ? "form-ok" : "form-error"}>{msg.text}</p>}
    </form>
  );
}
