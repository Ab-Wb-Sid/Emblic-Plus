import { useEffect, useRef, useState } from "react";
import { useSearchParams } from "react-router-dom";
import Field from "../components/Field.jsx";
import { OrderCard } from "../components/OrderBits.jsx";
import { api } from "../api.js";
import { scrollTo, useTitleReveal } from "../lib/motion.js";
import { useSeo } from "../utils.js";

export default function Track() {
  useSeo("Track your order", undefined, { noindex: true });
  const [params] = useSearchParams();
  // emailed links carry the order number only; the customer still types their phone to prove it's theirs
  const [form, setForm] = useState({ orderNumber: (params.get("orderNumber") || "").slice(0, 20), phone: "" });
  const [order, setOrder] = useState(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const title = useRef(null);
  const result = useRef(null);
  useTitleReveal(title);

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true); setError(""); setOrder(null);
    try {
      const q = new URLSearchParams({ orderNumber: form.orderNumber.trim(), phone: form.phone.trim() });
      setOrder((await api.get(`/orders/track?${q}`)).order);
    } catch (err) { setError(err.message); } finally { setBusy(false); }
  };

  useEffect(() => {
    if (!order) return;
    result.current.focus({ preventScroll: true });
    scrollTo(result.current, { offset: -20 });
  }, [order]);

  return (
    <div className="track">
      <header className="track__top">
        <h1 className="display" ref={title}>Track your order</h1>
        <form className="stack" onSubmit={submit}>
          <Field label="Order number"><input value={form.orderNumber} onChange={(e) => setForm({ ...form, orderNumber: e.target.value })} placeholder="EP-000123" autoCapitalize="characters" required /></Field>
          <Field label="Phone number used at checkout"><input type="tel" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} placeholder="03XX-XXXXXXX" autoComplete="tel" required /></Field>
          {error && <p className="form-error" role="alert">{error}</p>}
          <button className="btn btn--block" disabled={busy}>{busy ? "Looking…" : "Track order"}</button>
        </form>
      </header>
      {order && <div className="track__result" ref={result} tabIndex={-1}><OrderCard order={order} /></div>}
    </div>
  );
}
