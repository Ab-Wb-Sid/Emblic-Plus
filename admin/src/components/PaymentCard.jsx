import { useEffect, useState } from "react";
import { api, fmt, money } from "../api.js";
import { shrinkImage } from "../shrinkImage.js";
import { Card, Err, useLoad } from "./ui.jsx";

const TYPES = ["image/jpeg", "image/png", "image/webp"];

function Shot({ shot, onRemoved }) {
  const [url, setUrl] = useState("");
  const [error, setError] = useState("");
  useEffect(() => {
    let live = true;
    let made = "";
    api.screenshot(shot.id).then((blob) => { if (live) setUrl(made = URL.createObjectURL(blob)); }).catch((e) => live && setError(e.message));
    return () => { live = false; if (made) URL.revokeObjectURL(made); };
  }, [shot.id]);

  const remove = async () => {
    if (!window.confirm("Remove this screenshot? The payment status stays as it is.")) return;
    try { await api.del(`/screenshots/${shot.id}`); onRemoved(); } catch (e) { setError(e.message); }
  };

  return (
    <li>
      {url ? <a href={url} target="_blank" rel="noreferrer" aria-label={`Open payment screenshot from ${fmt(shot.createdAt)}`}><img src={url} alt="" /></a> : <span className="shots__wait">{error ? "" : "Loading…"}</span>}
      <div><small className="muted">Added {fmt(shot.createdAt)}</small><button className="textbtn" onClick={remove}>Remove</button><Err>{error}</Err></div>
    </li>
  );
}

/** Payment state of one order, with the screenshots that prove it. */
export default function PaymentCard({ order: o, onChange }) {
  const { data, error, reload } = useLoad(() => api.get(`/orders/${o.id}/screenshots`), [o.id]);
  const [file, setFile] = useState(null);
  const [preview, setPreview] = useState("");
  const [confirm, setConfirm] = useState(true);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");
  const paid = o.paymentStatus === "paid";
  const cancelled = o.status === "cancelled";

  const pick = (f) => {
    if (!f) return;
    if (!TYPES.includes(f.type)) return setMsg("Choose a JPG, PNG or WebP image.");
    setMsg("");
    setFile(f);
  };

  useEffect(() => {
    if (!file) return setPreview("");
    const url = URL.createObjectURL(file);
    setPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);

  // Ctrl+V straight from WhatsApp Web
  useEffect(() => {
    if (cancelled) return;
    const onPaste = (e) => { const f = [...(e.clipboardData?.files || [])].find((x) => TYPES.includes(x.type)); if (f) { e.preventDefault(); pick(f); } };
    window.addEventListener("paste", onPaste);
    return () => window.removeEventListener("paste", onPaste);
  }, [cancelled]);

  const save = async () => {
    setBusy(true); setMsg("");
    try { await api.addScreenshot(o.id, await shrinkImage(file), confirm); setFile(null); reload(); onChange(); }
    catch (e) { setMsg(e.message); } finally { setBusy(false); }
  };

  const setPaid = async (paymentStatus) => {
    setMsg("");
    try { await api.patch(`/orders/${o.id}`, { paymentStatus }); onChange(); } catch (e) { setMsg(e.message); }
  };

  return (
    <Card title="Payment">
      <p className="now"><span className={`status status--text status--${paid ? "delivered" : "pending"}`}><i aria-hidden="true" />{paid ? "Paid" : "Not paid"}</span>
        <span className="muted">{money(o.total)}, {o.paymentMethod === "cod" ? "cash on delivery" : "bank or wallet transfer"}</span></p>

      {data?.screenshots.length > 0 && <ul className="shots">{data.screenshots.map((s) => <Shot key={s.id} shot={s} onRemoved={reload} />)}</ul>}
      <Err>{error}</Err>

      {!cancelled && (file ? (
        <div className="newshot">
          <img src={preview} alt="Screenshot to attach" />
          <div>
            {o.status === "pending" && <label className="check"><input type="checkbox" checked={confirm} onChange={(e) => setConfirm(e.target.checked)} />Confirm the order too</label>}
            <button className="btn" onClick={save} disabled={busy}>{busy ? "Saving…" : paid ? "Save screenshot" : o.status === "pending" && confirm ? "Mark paid and confirm" : "Save and mark paid"}</button>
            <button className="btn btn--ghost" onClick={() => setFile(null)} disabled={busy}>Choose another</button>
          </div>
        </div>
      ) : (
        <label className="drop" onDragOver={(e) => e.preventDefault()} onDrop={(e) => { e.preventDefault(); pick(e.dataTransfer.files[0]); }}>
          <input type="file" accept={TYPES.join(",")} onChange={(e) => { pick(e.target.files[0]); e.target.value = ""; }} />
          <strong>{data?.screenshots.length ? "Attach another screenshot" : "Attach payment screenshot"}</strong>
          <span className="muted">Choose, drop or paste an image. Only admins can see it.</span>
        </label>
      ))}

      {!cancelled && (
        <p className="after">{paid
          ? <button className="textbtn" onClick={() => setPaid("pending")}>Mark as not paid</button>
          : <button className="textbtn" onClick={() => setPaid("paid")}>Mark paid without a screenshot</button>}</p>
      )}
      <Err>{msg}</Err>
    </Card>
  );
}
