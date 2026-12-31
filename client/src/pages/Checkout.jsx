import { useEffect, useRef, useState } from "react";
import { flushSync } from "react-dom";
import { Link, Navigate, useNavigate } from "react-router-dom";
import Field from "../components/Field.jsx";
import { SummaryRows } from "../components/CartLine.jsx";
import { Minis } from "../components/OrderBits.jsx";
import { CouponForm } from "./Cart.jsx";
import { useShop } from "../context/ShopContext.jsx";
import { useAuth } from "../context/AuthContext.jsx";
import { api } from "../api.js";
import { trackCheckout, trackPurchase } from "../lib/analytics.js";
import { useTitleReveal } from "../lib/motion.js";
import { CITIES, PHONE_RX, money, useSeo } from "../utils.js";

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

const WIDE = "(min-width: 961px)";
function useWide() {
  const [wide, setWide] = useState(() => window.matchMedia(WIDE).matches);
  useEffect(() => {
    const mq = window.matchMedia(WIDE);
    const on = () => setWide(mq.matches);
    mq.addEventListener("change", on);
    return () => mq.removeEventListener("change", on);
  }, []);
  return wide;
}

function Step({ title, children }) {
  const id = `co-${title.toLowerCase()}`;
  return (
    <section className="co-step" aria-labelledby={id}>
      <h2 className="co-step__title" id={id}>{title}</h2>
      <div>{children}</div>
    </section>
  );
}

const PAYMENTS = [
  ["cod", "Cash on delivery", "Pay when your order arrives."],
  ["bank", "Bank transfer, JazzCash or Easypaisa", "Details are shown right after you place the order."]
];

const focusInvalid = () => document.querySelector(".field.invalid :is(input, select, textarea)")?.focus();

export default function Checkout() {
  useSeo("Checkout", undefined, { noindex: true });
  const navigate = useNavigate();
  const { user } = useAuth();
  const { cart, quote, quoteReady, couponCode, clear, removeCoupon } = useShop();
  const [form, setForm] = useState(EMPTY);
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState("");
  const [busy, setBusy] = useState(false);
  const wide = useWide();
  const title = useRef(null);
  useTitleReveal(title);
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

  const counted = useRef(false);
  useEffect(() => {
    // right after "Buy it now" the prices are still those of the bag before it
    const upToDate = cart.length === quote.lines.length && cart.every((c) => quote.lines.some((l) => l.slug === c.slug && l.qty === c.qty));
    if (counted.current || !cart.length || !upToDate) return;
    counted.current = true;
    trackCheckout(quote);
  }, [cart, quote]);

  if (!cart.length && !placed.current) return <Navigate to="/cart" replace />;

  const set = (k) => (e) => { setForm((f) => ({ ...f, [k]: e.target.value })); setErrors((x) => ({ ...x, [k]: undefined })); };

  const submit = async (e) => {
    e.preventDefault();
    setFormError("");
    const found = validate(form);
    flushSync(() => setErrors(found)); // the marks must be on the page before we focus the first one
    if (Object.keys(found).length) return focusInvalid();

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
      trackPurchase(res.order);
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
      flushSync(() => setErrors(mapped));
      focusInvalid();
      setFormError(Object.keys(mapped).length ? "" : err.message);
    } finally { setBusy(false); }
  };

  const formEl = (
    <form key="form" className="co__form" id="checkoutForm" onSubmit={submit} noValidate>
      <Step title="Contact">
        <div className="fields">
          <Field label="First name" error={errors.firstName}><input value={form.firstName} onChange={set("firstName")} autoComplete="given-name" /></Field>
          <Field label="Last name" error={errors.lastName}><input value={form.lastName} onChange={set("lastName")} autoComplete="family-name" /></Field>
          <Field label="Phone" error={errors.phone}><input type="tel" value={form.phone} onChange={set("phone")} placeholder="03XX-XXXXXXX" autoComplete="tel" /></Field>
          <Field label="Email" optional error={errors.email}><input type="email" value={form.email} onChange={set("email")} autoComplete="email" /></Field>
        </div>
      </Step>

      <Step title="Delivery">
        <div className="fields">
          <Field label="Address" full error={errors.address}><input value={form.address} onChange={set("address")} placeholder="House, street, area" autoComplete="street-address" /></Field>
          <Field label="City" error={errors.city}>
            <select value={form.city} onChange={set("city")}><option value="">Select city</option>{CITIES.map((c) => <option key={c}>{c}</option>)}</select>
          </Field>
          <Field label="Postal code" optional error={errors.postal}><input value={form.postal} onChange={set("postal")} maxLength="12" inputMode="numeric" autoComplete="postal-code" /></Field>
          <Field label="Order notes" optional full error={errors.notes}><textarea rows="2" maxLength="300" value={form.notes} onChange={set("notes")} placeholder="Landmark, delivery time…" /></Field>
        </div>
      </Step>

      <Step title="Payment">
        <div className="pay" role="radiogroup" aria-labelledby="co-payment">
          {PAYMENTS.map(([value, name, hint]) => (
            <label className="pay__opt" key={value}>
              <input type="radio" name="payment" value={value} checked={form.payment === value} onChange={set("payment")} />
              <span className="pay__name">{name}</span>
              <span className="pay__hint">{hint}</span>
            </label>
          ))}
        </div>
        {form.payment === "bank" && <p className="co__note">Your order ships once payment is confirmed.</p>}

        {!wide && <p className="co__due"><span>Total</span><strong>{money(quote.total)}</strong></p>}
        {formError && <p className="form-error co__error" role="alert">{formError}</p>}
        <button className="btn btn--block co__submit" type="submit" disabled={busy || !quoteReady}>{busy ? "Placing order…" : "Place order"}</button>
        <div className="co__fine">
          <p>Cash on delivery or manual bank transfer. No card details are collected on this site.</p>
          <p>By placing your order you agree to our <Link to="/terms" className="link">terms</Link>, <Link to="/privacy" className="link">privacy policy</Link> and <Link to="/returns" className="link">returns and refunds policy</Link>.</p>
        </div>
      </Step>
    </form>
  );

  const summary = (
    <>
      <Minis lines={quote.lines.map((i) => ({ ...i, total: i.lineTotal }))} />
      <CouponForm />
      <SummaryRows quote={quote} />
    </>
  );
  const asideEl = (
    <aside key="summary" className="co__summary" aria-label="Order summary">
      {wide ? <><h2 className="h3">Order summary</h2>{summary}</> : (
        <details>
          <summary><span>Order summary</span><strong>{money(quote.total)}</strong></summary>
          <div className="co__fold">{summary}</div>
        </details>
      )}
    </aside>
  );

  return (
    <div className="co">
      <header className="masthead co__head">
        <h1 className="display" ref={title}>Checkout</h1>
        {!user && <p className="lead">Have an account? <Link to="/login" state={{ from: "/checkout" }} className="link">Log in</Link> to fill this in automatically and track your orders.</p>}
      </header>
      {/* phones read the summary first, wide screens the form; keys keep both mounted when that flips */}
      <div className="co__grid">{wide ? [formEl, asideEl] : [asideEl, formEl]}</div>
    </div>
  );
}
