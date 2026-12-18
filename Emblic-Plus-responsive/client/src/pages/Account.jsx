import { useEffect, useState } from "react";
import { Navigate, useNavigate } from "react-router-dom";
import Field from "../components/Field.jsx";
import PasswordForm from "../components/PasswordForm.jsx";
import { OrderCard } from "../components/OrderBits.jsx";
import { useAuth } from "../context/AuthContext.jsx";
import { api } from "../api.js";
import { CITIES, useSeo } from "../utils.js";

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
    } catch (err) { setErrors(err.errors || {}); setMsg({ ok: false, text: err.message }); }
  };

  return (
    <>
      <section className="page-hero page-hero--sm"><div className="container"><p className="eyebrow">My account</p><h1 className="section-title">Hello, {user.name.split(" ")[0]}</h1></div></section>
      <section className="cart-page"><div className="container">
        <div className="cart-grid account-grid">
          <div>
            <h2 className="section-title section-title--sm">Your orders</h2>
            {orders === null ? <p className="muted">Loading…</p> : orders.length === 0 ? <p className="muted">You haven't placed an order yet.</p> : orders.map((o) => <OrderCard key={o.id} order={o} />)}
          </div>
          <aside className="panel">
            <h3>Your details</h3>
            <form className="stack" onSubmit={save}>
              <Field label="Full name" error={errors.name}><input value={form.name} onChange={set("name")} /></Field>
              <Field label="Phone" error={errors.phone}><input value={form.phone} onChange={set("phone")} placeholder="03XX-XXXXXXX" /></Field>
              <Field label="Saved address"><input value={form.address} onChange={set("address")} placeholder="House, street, area" /></Field>
              <Field label="City"><select value={form.city} onChange={set("city")}><option value="">Select city</option>{CITIES.map((c) => <option key={c}>{c}</option>)}</select></Field>
              <Field label="Postal code" optional><input value={form.postal} onChange={set("postal")} /></Field>
              <button className="btn btn-sm">Save changes</button>
              {msg.text && <p className={msg.ok ? "form-ok" : "form-error"}>{msg.text}</p>}
            </form>
            <PasswordForm />
            <button className="btn btn-outline btn-block btn-sm" style={{ marginTop: 16 }} onClick={async () => { await logout(); navigate("/"); }}>Log out</button>
          </aside>
        </div>
      </div></section>
    </>
  );
}
