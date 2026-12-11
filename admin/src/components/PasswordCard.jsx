import { useState } from "react";
import { api } from "../api.js";
import { Card } from "./ui.jsx";

export default function PasswordCard() {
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
    <form onSubmit={save} className="grid2" style={{ marginTop: 18 }}>
      <Card title="Change your password">
        {FIELDS.map(([k, label, auto]) => (
          <label key={k}>{label}<input type="password" autoComplete={auto} value={f[k]} onChange={set(k)} />
            {errors[k] && <small className="err">{errors[k]}</small>}</label>
        ))}
        <button className="btn">Update password</button>
        {msg.text && <span className={msg.ok ? "okmsg" : "err"}> {msg.text}</span>}
      </Card>
    </form>
  );
}
