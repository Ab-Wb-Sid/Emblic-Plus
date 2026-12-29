import { useEffect, useState } from "react";
import { api, fmt, money } from "../api.js";
import { shrinkImage } from "../shrinkImage.js";
import { Card, Err, useLoad } from "./ui.jsx";

const TYPES = ["image/jpeg", "image/png", "image/webp"];

function Shot({ shot, onRemoved }) {
  const [broken, setBroken] = useState(false);
  const [error, setError] = useState("");
  const url = api.screenshotUrl(shot.id);

  const remove = async () => {
    if (!window.confirm("Remove this screenshot? The payment status stays as it is.")) return;
    try { await api.del(`/screenshots/${shot.id}`); onRemoved(); } catch (e) { setError(e.message); }
  };

  return (
    <li>
      <a href={url} target="_blank" rel="noreferrer" tabIndex="-1" aria-hidden="true">{broken ? <span className="shots__none">No preview</span> : <img src={url} alt="" onError={() => setBroken(true)} />}</a>
      <div><small className="muted">{shot.from === "customer" ? "Customer sent this" : "Added by staff"}, {fmt(shot.createdAt)}</small>{shot.usedOn && <small className="reused">Same image as order {shot.usedOn}</small>}<a className="textbtn" href={url} target="_blank" rel="noreferrer">Open screenshot</a><button className="textbtn" onClick={remove}>Remove</button><Err>{error}</Err></div>
    </li>
  );
}

/** The customer sent a screenshot: staff check their own bank or wallet, then answer. */
function Review({ order: o, onChange }) {
  const [rejecting, setRejecting] = useState(false);
  const [reason, setReason] = useState("");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");
  const answer = async (body) => {
    setBusy(true); setMsg("");
    try { await api.post(`/orders/${o.id}/payment-review`, body); onChange(); } catch (e) { setMsg(e.message); setBusy(false); }
  };
  return (
    <div className="review">
      <p>Check that <strong>{money(o.total)}</strong> has reached your account before you approve. A screenshot can be edited or used twice.</p>
      {rejecting ? (
        <form onSubmit={(e) => { e.preventDefault(); answer({ approve: false, reason }); }}>
          <textarea rows="3" aria-label="Reason the customer will see" placeholder="Reason the customer will see, e.g. This payment hasn't reached our account" maxLength="300" value={reason} onChange={(e) => setReason(e.target.value)} required autoFocus />
          <p className="muted">{o.customer.email ? `The customer gets this by email (${o.customer.email}) and sees it on Track order.` : "This order has no email address. The customer sees this on Track order, and you can send it on WhatsApp next."}</p>
          <div className="btnrow"><button className="btn btn--danger" disabled={busy}>{busy ? "Rejecting…" : "Reject payment"}</button><button type="button" className="btn btn--ghost" onClick={() => setRejecting(false)} disabled={busy}>Back</button></div>
        </form>
      ) : (
        <div className="btnrow"><button className="btn" onClick={() => answer({ approve: true })} disabled={busy}>{o.status === "pending" ? "Approve and confirm order" : "Approve payment"}</button><button className="btn btn--danger" onClick={() => setRejecting(true)} disabled={busy}>Reject</button></div>
      )}
      <Err>{msg}</Err>
    </div>
  );
}

/** Says whether the email went out, and opens a ready WhatsApp message for when it didn't. */
function Rejected({ order: o }) {
  const phone = `92${o.customer.phone.replace(/\D/g, "").slice(-10)}`;
  const text = `Hi ${o.customer.firstName}, we couldn't approve the payment screenshot for your Emblic Plus order ${o.orderNumber}: ${o.proof.reason}. Please open Track order on our website and upload a new one.`;
  return <p className="review">You rejected the last screenshot: {o.proof.reason.replace(/[.\s]+$/, "")}. {o.proof.emailed ? `Emailed to ${o.customer.email}.` : <strong>{o.customer.email ? "The email could not be sent." : "No email address on this order."}</strong>} <a className="textbtn" href={`https://wa.me/${phone}?text=${encodeURIComponent(text)}`} target="_blank" rel="noreferrer">Tell the customer on WhatsApp</a></p>;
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
      <p className="now"><span className={`status status--text status--${paid ? "delivered" : "pending"}`}><i aria-hidden="true" />{paid ? "Paid" : o.proof?.status === "review" ? "To check" : "Not paid"}</span>
        <span className="muted">{money(o.total)}, {o.paymentMethod === "cod" ? "cash on delivery" : "bank or wallet transfer"}</span></p>

      {data?.screenshots.length > 0 && <ul className="shots">{data.screenshots.map((s) => <Shot key={s.id} shot={s} onRemoved={() => { reload(); onChange(); }} />)}</ul>}
      <Err>{error}</Err>
      {o.proof?.status === "review" && <Review order={o} onChange={onChange} />}
      {o.proof?.status === "rejected" && <Rejected order={o} />}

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
