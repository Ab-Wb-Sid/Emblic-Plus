import { useEffect, useId, useState } from "react";
import { api } from "../api.js";
import { useShop } from "../context/ShopContext.jsx";
import { shrinkImage } from "../lib/shrinkImage.js";
import { money } from "../utils.js";

const TYPES = ["image/jpeg", "image/png", "image/webp"];

export const needsProof = (o) => Boolean(o.proof) && o.paymentMethod === "bank" && o.paymentStatus !== "paid" && ["pending", "confirmed", "shipped"].includes(o.status);

/** The customer sends a screenshot of their transfer. Staff check it before the order counts as paid. */
export default function PaymentProof({ order, onSent }) {
  const { settings } = useShop();
  const [file, setFile] = useState(null);
  const [preview, setPreview] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const id = useId();
  const { status, reason, left } = order.proof;

  useEffect(() => {
    if (!file) return setPreview("");
    const url = URL.createObjectURL(file);
    setPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);

  const pick = (e) => {
    const f = e.target.files[0];
    e.target.value = "";
    if (!f) return;
    if (!TYPES.includes(f.type)) return setError("Choose a JPG, PNG or WebP image.");
    setError("");
    setFile(f);
  };

  const send = async () => {
    setBusy(true); setError("");
    try {
      const res = await api.sendProof(order, await shrinkImage(file));
      setFile(null);
      onSent(res.order);
    } catch (e) { setError(e.message); } finally { setBusy(false); }
  };

  const text = `Hi Emblic Plus! I have paid ${money(order.total)} for order ${order.orderNumber}. Here is my payment screenshot:`;
  const whatsapp = settings.whatsapp && <a className="link" href={`https://wa.me/${settings.whatsapp}?text=${encodeURIComponent(text)}`} target="_blank" rel="noreferrer">{left ? "Or send it on WhatsApp" : "Send it on WhatsApp"}</a>;

  return (
    <section className="proof" aria-label="Payment screenshot">
      <div role="status">
        {status === "review" && <><h4>Screenshot received</h4><p>We're checking your payment. Your order updates here once it's approved.</p></>}
        {status === "rejected" && <><h4>We couldn't approve your screenshot</h4><p>{reason}</p></>}
        {status === "none" && <><h4>Paid already?</h4><p>Upload a screenshot of your payment so we can check it.</p></>}
      </div>
      {file ? (
        <div className="proof__pick">
          <img src={preview} alt="The screenshot you chose" />
          <div>
            <button type="button" className="btn btn--sm" onClick={send} disabled={busy}>{busy ? "Sending…" : "Send screenshot"}</button>
            <button type="button" className="btn btn--sm btn--line" onClick={() => setFile(null)} disabled={busy}>Choose another</button>
          </div>
        </div>
      ) : (
        <div className="proof__row">
          {left > 0 && (
            <>
              <input className="sr" type="file" id={id} accept={TYPES.join(",")} onChange={pick} />
              <label htmlFor={id} className={status === "review" ? "link" : "btn btn--sm"}>{status === "review" ? "Send a different screenshot" : status === "rejected" ? "Upload a new screenshot" : "Upload payment screenshot"}</label>
            </>
          )}
          {status !== "review" && whatsapp}
        </div>
      )}
      {error && <p className="form-error" role="alert">{error}</p>}
    </section>
  );
}
