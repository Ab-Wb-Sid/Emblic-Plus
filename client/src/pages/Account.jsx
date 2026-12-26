import { useEffect, useRef, useState } from "react";
import { Link, Navigate, useNavigate } from "react-router-dom";
import Field from "../components/Field.jsx";
import PasswordForm from "../components/PasswordForm.jsx";
import { longestWord, OrderCard } from "../components/OrderBits.jsx";
import { useAuth } from "../context/AuthContext.jsx";
import { api } from "../api.js";
import { useTitleReveal } from "../lib/motion.js";
import { CITIES, useSeo } from "../utils.js";

/** Keyed by name: the title reveal swaps the text nodes, so a new name needs a new heading. */
function Hello({ name }) {
  const title = useRef(null);
  useTitleReveal(title);
  return <h1 className="display" ref={title} style={{ "--len": longestWord(name) }}>Hello, {name}</h1>;
}

export default function Account() {
  useSeo("My account", undefined, { noindex: true });
  const { user, setUser, ready, logout } = useAuth();
  const navigate = useNavigate();
  const [orders, setOrders] = useState(null);
  const [form, setForm] = useState(null);
  const [msg, setMsg] = useState({ ok: true, text: "" });
  const [errors, setErrors] = useState({});

  useEffect(() => {
    if (!user) return;
    const a = user.addresses?.[0] || {};
    setForm({ name: user.name, phone: user.phone || "", address: a.address || "", city: a.city || "", postal: a.postal || "" });
    api.get("/orders/mine").then((r) => setOrders(r.orders)).catch(() => setOrders([]));
  }, [user?.id]); // eslint-disable-line

  if (!ready) return null;
  if (!user) return <Navigate to="/login" state={{ from: "/account" }} replace />;
  if (!form) return null;

  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));
  const save = async (e) => {
    e.preventDefault(); setErrors({}); setMsg({ ok: true, text: "" });
    try {
      const r = await api.patch("/auth/profile", { name: form.name, phone: form.phone, address: { address: form.address, city: form.city, postal: form.postal } });
      setUser(r.user); setMsg({ ok: true, text: "Saved." });
    } catch (err) { setErrors(err.errors || {}); setMsg({ ok: false, text: err.errors?.name || err.errors?.phone ? "" : err.message }); }
  };

  return (
    <div className="acct">
      <header className="masthead acct__head">
        <Hello key={user.name} name={user.name.split(" ")[0]} />
        <div className="acct__who">
          <p>{user.email}</p>
          <button className="btn btn--line btn--sm" onClick={async () => { await logout(); navigate("/"); }}>Log out</button>
        </div>
      </header>
      <div className="acct__grid">
        <section aria-labelledby="acct-orders">
          <h2 className="acct__title" id="acct-orders">Your orders</h2>
          {orders === null ? <p>Loading…</p> : orders.length === 0 ? (
            <div className="acct__empty">
              <p className="lead">You haven't placed an order yet.</p>
              <Link to="/shop" className="btn">Shop the oil</Link>
            </div>
          ) : <div className="acct__orders">{orders.map((o) => <OrderCard key={o.id} order={o} as="h3" />)}</div>}
        </section>
        <aside className="acct__aside" aria-label="Your details and password">
          <form className="acct__block stack" onSubmit={save}>
            <h2 className="acct__title">Your details</h2>
            <Field label="Full name" error={errors.name}><input value={form.name} onChange={set("name")} autoComplete="name" /></Field>
            <Field label="Phone" error={errors.phone}><input type="tel" value={form.phone} onChange={set("phone")} placeholder="03XX-XXXXXXX" autoComplete="tel" /></Field>
            <Field label="Saved address"><input value={form.address} onChange={set("address")} placeholder="House, street, area" autoComplete="street-address" /></Field>
            <Field label="City"><select value={form.city} onChange={set("city")}><option value="">Select city</option>{CITIES.map((c) => <option key={c}>{c}</option>)}</select></Field>
            <Field label="Postal code" optional><input value={form.postal} onChange={set("postal")} maxLength="12" inputMode="numeric" autoComplete="postal-code" /></Field>
            <button className="btn btn--sm acct__save">Save changes</button>
            {msg.text && <p role="status" className={msg.ok ? "form-ok" : "form-error"}>{msg.text}</p>}
          </form>
          <PasswordForm />
        </aside>
      </div>
    </div>
  );
}
