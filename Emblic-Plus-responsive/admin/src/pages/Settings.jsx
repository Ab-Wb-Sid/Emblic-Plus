import { useEffect, useState } from "react";
import { api, API_BASE } from "../api.js";
import { Card, Err, PageHead } from "../components/ui.jsx";
import PasswordCard from "../components/PasswordCard.jsx";

export default function Settings() {
  const [s, setS] = useState(null);
  const [msg, setMsg] = useState({ ok: true, text: "" });
  useEffect(() => { api.get("/settings").then((r) => setS(r.settings)).catch((e) => setMsg({ ok: false, text: e.message })); }, []);
  if (!s) return msg.text ? <Err>{msg.text}</Err> : <p className="muted">Loading…</p>;

  const set = (k) => (e) => setS((x) => ({ ...x, [k]: e.target.value }));
  const bank = (k) => (e) => setS((x) => ({ ...x, bank: { ...x.bank, [k]: e.target.value } }));
  const save = async (e) => {
    e.preventDefault();
    try { const r = await api.put("/settings", s); setS(r.settings); setMsg({ ok: true, text: "Saved." }); } catch (err) { setMsg({ ok: false, text: err.message }); }
  };

  return (
    <>
      <PageHead title="Settings" />
      <form onSubmit={save} className="grid2">
        <Card title="Shipping & stock">
          <div className="two"><label>Shipping fee (PKR)<input type="number" min="0" value={s.shippingFee} onChange={set("shippingFee")} /></label>
            <label>Free shipping from (PKR)<input type="number" min="0" value={s.freeShippingAt} onChange={set("freeShippingAt")} /></label></div>
          <label>Low-stock alert at or below<input type="number" min="0" value={s.lowStockThreshold} onChange={set("lowStockThreshold")} /></label>
          <label>WhatsApp number <small className="muted">(international, e.g. 923001234567 — shows a chat button in the shop)</small><input value={s.whatsapp} onChange={set("whatsapp")} /></label>
          <label>Contact email<input type="email" value={s.contactEmail} onChange={set("contactEmail")} /></label>
        </Card>
        <Card title="Bank / wallet details (shown after a transfer order)">
          {[["bankName", "Bank name"], ["accountTitle", "Account title"], ["accountNumber", "Account number"], ["iban", "IBAN"], ["jazzcash", "JazzCash number"], ["easypaisa", "Easypaisa number"]].map(([k, label]) => (
            <label key={k}>{label}<input value={s.bank[k]} onChange={bank(k)} /></label>
          ))}
        </Card>
        <div>
          <button className="btn">Save settings</button>
          {msg.text && <span className={msg.ok ? "okmsg" : "err"}> {msg.text}</span>}
          <p style={{ marginTop: 18 }}><a className="btn btn--ghost" href={`${API_BASE}/api/admin/subscribers/export`}><i className="fa-solid fa-download" /> Download newsletter subscribers (CSV)</a></p>
        </div>
      </form>
      <PasswordCard />
    </>
  );
}
