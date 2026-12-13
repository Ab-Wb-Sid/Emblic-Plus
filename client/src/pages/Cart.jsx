import { useState } from "react";
import { Link } from "react-router-dom";
import CartLine, { ShipBar, SummaryRows } from "../components/CartLine.jsx";
import { useShop } from "../context/ShopContext.jsx";
import { useSeo } from "../utils.js";
import { whatsappOrderUrl } from "../whatsapp.js";

export function CouponForm({ id }) {
  const { applyCoupon, couponCode } = useShop();
  const [code, setCode] = useState(couponCode || "");
  const [msg, setMsg] = useState({ ok: true, text: "" });
  const submit = async (e) => { e.preventDefault(); setMsg(await applyCoupon(code).then((r) => ({ ok: r.ok, text: r.message }))); };
  return (
    <form className="coupon" onSubmit={submit} id={id}>
      <input value={code} onChange={(e) => setCode(e.target.value)} placeholder="Discount code" />
      <button className="btn btn-sm btn-outline">Apply</button>
      <p className={`coupon__msg ${msg.text ? (msg.ok ? "ok" : "err") : ""}`}>{msg.text}</p>
    </form>
  );
}

export default function Cart() {
  useSeo("Cart", undefined, { noindex: true });
  const { quote, quoteReady, count, settings } = useShop();
  return (
    <>
      <section className="page-hero page-hero--sm"><div className="container"><p className="eyebrow">Your bag</p><h1 className="section-title">Shopping Cart</h1></div></section>
      <section className="cart-page">
        <div className="container">
          {count === 0 ? (
            <div className="empty empty--page"><i className="fa-solid fa-bag-shopping" /><h3>Your cart is empty</h3><p className="muted">Nature's goodness is one click away.</p><Link to="/shop" className="btn">Shop now <i className="fa-solid fa-arrow-right" /></Link></div>
          ) : !quoteReady ? <p className="muted center">Loading your cart…</p> : (
            <div className="cart-grid">
              <div className="panel">
                {quote.lines.map((l) => <CartLine key={l.slug} line={l} />)}
                <Link to="/shop" className="link-muted"><i className="fa-solid fa-arrow-left" /> Continue shopping</Link>
              </div>
              <aside className="panel summary">
                <h3>Order Summary</h3>
                <div className="ship-bar"><ShipBar subtotal={quote.subtotal} /></div>
                <CouponForm />
                <SummaryRows quote={quote} />
                <Link to="/checkout" className="btn btn-block">Proceed to Checkout <i className="fa-solid fa-arrow-right" /></Link>
                {settings.whatsapp && (
                  <a className="btn btn-block btn-wa" href={whatsappOrderUrl(settings.whatsapp, quote)} target="_blank" rel="noopener noreferrer">
                    <i className="fa-brands fa-whatsapp" /> Order on WhatsApp
                  </a>
                )}
                <p className="muted small center"><i className="fa-solid fa-lock" /> Secure checkout · Cash on delivery available</p>
              </aside>
            </div>
          )}
        </div>
      </section>
    </>
  );
}
