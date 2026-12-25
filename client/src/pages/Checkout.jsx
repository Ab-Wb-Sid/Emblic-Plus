import { useEffect, useRef, useState } from "react";
import { Link, Navigate, useNavigate } from "react-router-dom";
import Field from "../components/Field.jsx";
import { SummaryRows } from "../components/CartLine.jsx";
import { CouponForm } from "./Cart.jsx";
import { useShop } from "../context/ShopContext.jsx";
import { useAuth } from "../context/AuthContext.jsx";
import { api } from "../api.js";
import { CITIES, PHONE_RX, money, imgSrc, useSeo } from "../utils.js";

const EMPTY = { firstName: "", lastName: "", phone: "", email: "", address: "", city: "", postal: "", notes: "", payment: "cod" };
const MSG = {
  firstName: "Please enter your first name", lastName: "Please enter your last name",
  phone: "Enter a valid mobile number, e.g. 0300-1234567", email: "Enter a valid email",
  address: "Please enter your address", city: "Please choose your city"
};

function validate(f) {
  const e = {};
  if (!f.firstName.trim()) e.firstName = MSG.firstName;
  if (!f.lastName.trim()) e.lastName = MSG.lastName;
  if (!PHONE_RX.test(f.phone.trim())) e.phone = MSG.phone;
  if (f.email.trim() && !/^\S+@\S+\.\S+$/.test(f.email.trim())) e.email = MSG.email;
  if (f.address.trim().length < 5) e.address = MSG.address;
  if (!f.city) e.city = MSG.city;
  return e;
}

export default function Checkout() {
  useSeo("Checkout", undefined, { noindex: true });
  const navigate = useNavigate();
  const { user } = useAuth();
  const { cart, quote, quoteReady, couponCode, clear, removeCoupon } = useShop();
  const [form, setForm] = useState(EMPTY);
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState("");
  const [busy, setBusy] = useState(false);
  const placed = useRef(false);
  const prefilled = useRef(false);

  // logged-in customers: pre-fill once from their profile
  useEffect(() => {
    if (!user || prefilled.current) return;
    prefilled.current = true;
    const [firstName = "", ...rest] = (user.name || "").split(" ");
    const a = user.addresses?.[0] || {};
    setForm((f) => ({ ...f, firstName, lastName: rest.join(" "), phone: user.phone || "", email: user.email || "", address: a.address || "", city: a.city || "", postal: a.postal || "" }));
  }, [user]);

  if (!cart.length && !placed.current) return <Navigate to="/cart" replace />;

  const set = (k) => (e) => { setForm((f) => ({ ...f, [k]: e.target.value })); setErrors((x) => ({ ...x, [k]: undefined })); };

  const submit = async (e) => {
    e.preventDefault();
    setFormError("");
    const found = validate(form);
    setErrors(found);
    if (Object.keys(found).length) { document.querySelector(".field.invalid input, .field.invalid select")?.focus(); return; }

    setBusy(true);
    try {
      const res = await api.post("/orders", {
        items: cart,
        couponCode,
        customer: { firstName: form.firstName, lastName: form.lastName, phone: form.phone, email: form.email },
        shipping: { address: form.address, city: form.city, postal: form.postal, notes: form.notes },
        paymentMethod: form.payment
      });
      placed.current = true;
      clear();
      navigate("/order-confirmed", { replace: true, state: res });
    } catch (err) {
      if (err.errors?.couponCode) {
        removeCoupon();
        setFormError(`${err.message} We removed the code, so check your total and place the order again.`);
        return;
      }
      // map server field errors ("customer.phone", "shipping.city" …) back onto the form
      const mapped = {};
      Object.entries(err.errors || {}).forEach(([k, v]) => { mapped[k === "paymentMethod" ? "payment" : k.split(".").pop()] = v; });
      setErrors(mapped);
      setFormError(Object.keys(mapped).length ? "" : err.message);
    } finally { setBusy(false); }
  };

  return (
    <section className="checkout">
      <div className="container">
        <nav className="crumbs"><Link to="/cart">Cart</Link> / <span>Checkout</span></nav>
        <h1 className="section-title">Checkout</h1>
        {!user && <p className="note login-hint">Have an account? <Link to="/login" state={{ from: "/checkout" }} className="link-arrow">Log in</Link> to fill this in automatically and track your orders.</p>}

        <div className="cart-grid">
          <form className="panel" id="checkoutForm" onSubmit={submit} noValidate>
            <h3>Contact</h3>
            <div className="fields">
              <Field label="First name" error={errors.firstName}><input value={form.firstName} onChange={set("firstName")} autoComplete="given-name" /></Field>
              <Field label="Last name" error={errors.lastName}><input value={form.lastName} onChange={set("lastName")} autoComplete="family-name" /></Field>
              <Field label="Phone" error={errors.phone}><input type="tel" value={form.phone} onChange={set("phone")} placeholder="03XX-XXXXXXX" autoComplete="tel" /></Field>
              <Field label="Email" optional error={errors.email}><input type="email" value={form.email} onChange={set("email")} autoComplete="email" /></Field>
            </div>

            <h3>Delivery address</h3>
            <div className="fields">
              <Field label="Address" full error={errors.address}><input value={form.address} onChange={set("address")} placeholder="House, street, area" autoComplete="street-address" /></Field>
              <Field label="City" error={errors.city}>
                <select value={form.city} onChange={set("city")}><option value="">Select city</option>{CITIES.map((c) => <option key={c}>{c}</option>)}</select>
              </Field>
              <Field label="Postal code" optional><input value={form.postal} onChange={set("postal")} inputMode="numeric" autoComplete="postal-code" /></Field>
              <Field label="Order notes" optional full><textarea rows="2" value={form.notes} onChange={set("notes")} placeholder="Landmark, delivery time…" /></Field>
            </div>

            <h3>Payment</h3>
            <div className="pay">
              <label className="pay__opt"><input type="radio" name="payment" value="cod" checked={form.payment === "cod"} onChange={set("payment")} /><span><i className="fa-solid fa-money-bill-wave" /> Cash on Delivery<small>Pay when your order arrives</small></span></label>
              <label className="pay__opt"><input type="radio" name="payment" value="bank" checked={form.payment === "bank"} onChange={set("payment")} /><span><i className="fa-solid fa-building-columns" /> Bank Transfer / JazzCash / Easypaisa<small>Details shown right after you place the order</small></span></label>
            </div>
            {form.payment === "bank" && <p className="note"><i className="fa-solid fa-circle-info" /> Your order ships once payment is confirmed.</p>}

            {formError && <p className="form-error">{formError}</p>}
            <button className="btn btn-block" type="submit" disabled={busy || !quoteReady}>{busy ? "Placing order…" : "Place Order"} <i className="fa-solid fa-lock" /></button>
            <p className="muted small center">Cash on delivery or manual bank transfer — no card details are collected on this site.</p>
            <p className="muted small center">By placing your order you agree to our <Link to="/terms">Terms</Link>, <Link to="/privacy">Privacy Policy</Link> and <Link to="/returns">Returns &amp; Refunds Policy</Link>.</p>
          </form>

          <aside className="panel summary">
            <h3>Order Summary</h3>
            {quote.lines.map((i) => (
              <div className="mini" key={i.slug}>
                <span className="mini__img"><img src={imgSrc(i.image)} alt="" /><b>{i.qty}</b></span>
                <span className="mini__name">{i.name}<small>{i.size}</small></span>
                <span>{money(i.lineTotal)}</span>
              </div>
            ))}
            <CouponForm />
            <SummaryRows quote={quote} />
          </aside>
        </div>
      </div>
    </section>
  );
}
