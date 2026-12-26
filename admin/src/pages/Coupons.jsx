import { useState } from "react";
import { api, fmtDay, money } from "../api.js";
import { Card, Err, PageHead, useLoad } from "../components/ui.jsx";

const BLANK = { code: "", type: "percent", value: 10, minSubtotal: 0, expiresAt: "", usageLimit: 0, isActive: true };

export default function Coupons() {
  const { data, error, reload } = useLoad(() => api.get("/coupons"));
  const [f, setF] = useState(BLANK);
  const [msg, setMsg] = useState("");
  const set = (k) => (e) => setF((x) => ({ ...x, [k]: e.target.type === "checkbox" ? e.target.checked : e.target.value }));

  const add = async (e) => {
    e.preventDefault(); setMsg("");
    try { await api.post("/coupons", f); setF(BLANK); reload(); } catch (err) { setMsg(err.message); }
  };
  const patch = async (c, change) => {
    const body = { code: c.code, type: c.type, value: c.value, minSubtotal: c.minSubtotal, expiresAt: c.expiresAt || "", usageLimit: c.usageLimit, isActive: c.isActive, ...change };
    try { await api.put(`/coupons/${c._id}`, body); reload(); } catch (err) { setMsg(err.message); }
  };
  const del = async (c) => { if (window.confirm(`Delete ${c.code}?`)) { await api.del(`/coupons/${c._id}`); reload(); } };

  return (
    <>
      <PageHead title="Coupons" />
      <div className="grid2">
        <Card title="Existing codes">
          <Err>{error}</Err>
          <div className="tablewrap"><table className="rows">
            <thead><tr><th>Code</th><th>Discount</th><th>Used</th><th>Expires</th><th>Active</th><th></th></tr></thead>
            <tbody>{data?.coupons.map((c) => (
              <tr key={c._id}>
                <td><strong>{c.code}</strong>{c.minSubtotal > 0 && <><br /><small className="muted">Minimum {money(c.minSubtotal)}</small></>}</td>
                <td data-l="Discount">{c.type === "percent" ? `${c.value}%` : money(c.value)}</td>
                <td data-l="Used">{c.usedCount}{c.usageLimit > 0 ? ` / ${c.usageLimit}` : ""}</td>
                <td data-l="Expires">{c.expiresAt ? fmtDay(c.expiresAt) : "Never"}</td>
                <td data-l="Active"><label className="switch"><input type="checkbox" aria-label={`${c.code} active`} checked={c.isActive} onChange={() => patch(c, { isActive: !c.isActive })} /><span /></label></td>
                <td className="acts"><button className="btn btn--danger btn--sm" onClick={() => del(c)}>Delete</button></td>
              </tr>
            ))}</tbody>
          </table></div>
        </Card>
        <Card title="New coupon">
          <form onSubmit={add} className="formstack">
            <label>Code<input value={f.code} onChange={set("code")} placeholder="SUMMER15" required /></label>
            <div className="two"><label>Type<select value={f.type} onChange={set("type")}><option value="percent">Percent off</option><option value="fixed">Fixed PKR off</option></select></label>
              <label>Value<input type="number" min="0" value={f.value} onChange={set("value")} required /></label></div>
            <div className="two"><label>Minimum spend<input type="number" min="0" value={f.minSubtotal} onChange={set("minSubtotal")} /></label>
              <label>Usage limit <small className="muted">(0 = unlimited)</small><input type="number" min="0" value={f.usageLimit} onChange={set("usageLimit")} /></label></div>
            <label>Expires on <small className="muted">(optional)</small><input type="date" value={f.expiresAt} onChange={set("expiresAt")} /></label>
            <Err>{msg}</Err>
            <button className="btn">Create coupon</button>
          </form>
        </Card>
      </div>
    </>
  );
}
