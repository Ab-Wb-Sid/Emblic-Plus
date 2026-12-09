import { Link, useNavigate } from "react-router-dom";
import { useShop } from "../context/ShopContext.jsx";
import CartLine, { ShipBar } from "./CartLine.jsx";
import { money } from "../utils.js";

export default function CartDrawer() {
  const { drawerOpen, closeDrawer, quote, quoteReady, count } = useShop();
  const navigate = useNavigate();
  return (
    <>
      <div className={`overlay ${drawerOpen ? "show" : ""}`} onClick={closeDrawer} />
      <aside className={`drawer ${drawerOpen ? "open" : ""}`} aria-label="Shopping cart" aria-hidden={!drawerOpen}>
        <div className="drawer__head">
          <h3>Your Cart</h3>
          <button className="icon-btn" onClick={closeDrawer} aria-label="Close cart"><i className="fa-solid fa-xmark" /></button>
        </div>
        <div className="ship-bar"><ShipBar subtotal={quote.subtotal} /></div>
        <div className="drawer__items">
          {count === 0 ? (
            <div className="empty"><i className="fa-solid fa-bag-shopping" /><p>Your cart is empty.</p><Link to="/shop" className="btn btn-sm" onClick={closeDrawer}>Shop now</Link></div>
          ) : !quoteReady ? (
            <p className="muted small center">Updating your cart…</p>
          ) : quote.lines.map((l) => <CartLine key={l.slug} line={l} />)}
        </div>
        <div className="drawer__foot">
          <div className="row"><span>Subtotal</span><strong>{money(quote.subtotal)}</strong></div>
          <p className="muted small">Shipping &amp; discounts calculated at checkout.</p>
          <button className={`btn btn-block ${count === 0 ? "disabled" : ""}`} onClick={() => { closeDrawer(); navigate("/checkout"); }}>Checkout <i className="fa-solid fa-arrow-right" /></button>
          <Link to="/cart" className="link-center" onClick={closeDrawer}>View full cart</Link>
        </div>
      </aside>
    </>
  );
}
