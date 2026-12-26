import { useEffect, useRef } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useShop } from "../context/ShopContext.jsx";
import CartLine, { ShipBar } from "./CartLine.jsx";
import Icon from "./Icon.jsx";
import { money } from "../utils.js";
import { useScrollLock } from "../lib/motion.js";

const FOCUSABLE = "a[href], button:not(:disabled), input";

/** Moves focus into an open panel, keeps Tab inside it, and gives focus back on close. Escape is handled in Layout. */
export function usePanelFocus(open, panel, first) {
  useEffect(() => {
    if (!open) return;
    const opener = document.activeElement;
    first.current?.focus({ preventScroll: true });
    const onKey = (e) => {
      if (e.key !== "Tab") return;
      const els = [...panel.current.querySelectorAll(FOCUSABLE)].filter((el) => el.offsetParent);
      const at = els.indexOf(document.activeElement);
      const next = e.shiftKey ? (at <= 0 ? els.length - 1 : null) : at === -1 || at === els.length - 1 ? 0 : null;
      if (next !== null) { e.preventDefault(); els[next]?.focus(); }
    };
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("keydown", onKey);
      opener?.focus?.({ preventScroll: true });
      if (document.activeElement !== opener) document.getElementById("page")?.focus({ preventScroll: true }); // opener is gone
    };
  }, [open, panel, first]);
}

export default function CartDrawer() {
  const { drawerOpen, closeDrawer, quote, quoteReady, count } = useShop();
  const navigate = useNavigate();
  const panel = useRef(null);
  const close = useRef(null);
  useScrollLock(drawerOpen);
  usePanelFocus(drawerOpen, panel, close);

  return (
    <>
      <div className={`scrim ${drawerOpen ? "is-open" : ""}`} onClick={closeDrawer} />
      <aside ref={panel} className={`drawer ${drawerOpen ? "is-open" : ""}`} role="dialog" aria-modal="true" aria-label="Your bag" inert={drawerOpen ? undefined : ""}>
        <div className="drawer__head">
          <h2 className="h2">Your bag{count > 0 && ` (${count})`}</h2>
          <button ref={close} className="panel-close" onClick={closeDrawer} aria-label="Close bag"><Icon name="close" size={22} /></button>
        </div>
        {count === 0 ? (
          <div className="drawer__empty">
            <p className="lead">Nothing in here yet.</p>
            <Link to="/shop" className="btn" onClick={closeDrawer}>Go to the shop</Link>
          </div>
        ) : (
          <>
            <div className="drawer__items" data-lenis-prevent>
              <ShipBar subtotal={quote.subtotal} />
              {quoteReady ? <ul>{quote.lines.map((l) => <CartLine key={l.slug} line={l} />)}</ul> : <p className="soft">Updating your bag…</p>}
            </div>
            <div className="drawer__foot">
              <div className="sumrow sumrow--total"><span>Subtotal</span><strong>{money(quote.subtotal)}</strong></div>
              <p className="small soft">Shipping and discounts are worked out at checkout.</p>
              <button className="btn btn--block" onClick={() => { closeDrawer(); navigate("/checkout"); }}>Checkout</button>
              <Link to="/cart" className="link drawer__full" onClick={closeDrawer}>View full bag</Link>
            </div>
          </>
        )}
      </aside>
    </>
  );
}
