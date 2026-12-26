import { useRef, useState } from "react";
import { Link } from "react-router-dom";
import CartLine, { ShipBar, SummaryRows } from "../components/CartLine.jsx";
import { useShop } from "../context/ShopContext.jsx";
import { useSeo } from "../utils.js";
import { useTitleReveal } from "../lib/motion.js";
import { whatsappOrderUrl } from "../whatsapp.js";

export function CouponForm({ id }) {
  const { applyCoupon, couponCode } = useShop();
  const [code, setCode] = useState(couponCode || "");
  const [msg, setMsg] = useState({ ok: true, text: "" });
  const submit = async (e) => { e.preventDefault(); setMsg(await applyCoupon(code).then((r) => ({ ok: r.ok, text: r.message }))); };
  return (
    <form className="coupon" onSubmit={submit} id={id}>
      <input className="input" value={code} onChange={(e) => setCode(e.target.value)} placeholder="Discount code" aria-label="Discount code" autoComplete="off" />
      <button className="btn btn--line">Apply</button>
      <p className={msg.ok ? "form-ok" : "form-error"} role="status">{msg.text}</p>
    </form>
  );
}

export default function Cart() {
  useSeo("Bag", undefined, { noindex: true });
  const { quote, quoteReady, count, settings } = useShop();
  const title = useRef(null);
  useTitleReveal(title);
  return (
    <>
      <section className="masthead bag__head">
        <h1 ref={title} className="display">Your bag</h1>
        {count === 0 && <p className="lead">Nothing in here yet.</p>}
      </section>
      {count === 0 ? (
        <section className="bag__empty"><Link to="/shop" className="btn">Go to the shop</Link></section>
      ) : !quoteReady ? <p className="bag__empty soft">Loading your bag…</p> : (
        <section className="bag">
          <div className="bag__lines">
            <ul>{quote.lines.map((l) => <CartLine key={l.slug} line={l} />)}</ul>
            <Link to="/shop" className="link">Continue shopping</Link>
          </div>
          <aside className="bag__summary" aria-label="Order summary">
            <h2 className="h2">Order summary</h2>
            <ShipBar subtotal={quote.subtotal} />
            <CouponForm />
            <SummaryRows quote={quote} />
            <div className="bag__acts">
              <Link to="/checkout" className="btn btn--block">Checkout</Link>
              {settings.whatsapp && <a className="btn btn--line btn--block" href={whatsappOrderUrl(settings.whatsapp, quote)} target="_blank" rel="noopener noreferrer">Order on WhatsApp</a>}
            </div>
            <p className="small soft">You can pay cash on delivery.</p>
          </aside>
        </section>
      )}
    </>
  );
}
