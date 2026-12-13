import { useState } from "react";
import { useSearchParams } from "react-router-dom";
import Field from "../components/Field.jsx";
import { OrderCard } from "../components/OrderBits.jsx";
import { api } from "../api.js";
import { useSeo } from "../utils.js";

export default function Track() {
  useSeo("Track your order", undefined, { noindex: true });
  const [params] = useSearchParams();
  // emailed links carry the order number only; the customer still types their phone to prove it's theirs
  const [form, setForm] = useState({ orderNumber: (params.get("orderNumber") || "").slice(0, 20), phone: "" });
  const [order, setOrder] = useState(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true); setError(""); setOrder(null);
    try {
      const q = new URLSearchParams({ orderNumber: form.orderNumber.trim(), phone: form.phone.trim() });
      setOrder((await api.get(`/orders/track?${q}`)).order);
    } catch (err) { setError(err.message); } finally { setBusy(false); }
  };

  return (
    <>
      <section className="page-hero page-hero--sm"><div className="container"><p className="eyebrow">Delivery</p><h1 className="section-title">Track your order</h1></div></section>
      <section className="cart-page"><div className="container narrow">
        <form className="panel stack" onSubmit={submit}>
          <Field label="Order number"><input value={form.orderNumber} onChange={(e) => setForm({ ...form, orderNumber: e.target.value })} placeholder="EP-000123" required /></Field>
          <Field label="Phone number used at checkout"><input type="tel" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} placeholder="03XX-XXXXXXX" required /></Field>
          {error && <p className="form-error">{error}</p>}
          <button className="btn" disabled={busy}>{busy ? "Looking…" : "Track order"}</button>
        </form>
        {order && <div className="track-result"><OrderCard order={order} /></div>}
      </div></section>
    </>
  );
}
