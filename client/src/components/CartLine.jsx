import { useRef } from "react";
import { Link } from "react-router-dom";
import Bottles from "./Bottles.jsx";
import { Qty, plainName } from "./ProductCard.jsx";
import { useShop } from "../context/ShopContext.jsx";
import { money } from "../utils.js";

export default function CartLine({ line }) {
  const { setQty, remove } = useShop();
  const row = useRef(null);
  // the focused button disappears with its row, so hand focus to the bag it was in
  const drop = () => {
    (row.current.closest("[role=dialog]")?.querySelector(".panel-close") || document.getElementById("page"))?.focus({ preventScroll: true });
    remove(line.slug);
  };
  return (
    <li className="line" ref={row}>
      <span className="line__img"><Bottles image={line.image} alt={line.name} eager /></span>
      <div className="line__info">
        <Link to={`/product/${line.slug}`} className="line__name">{plainName(line.name)}</Link>
        <span className="small soft">{line.size}</span>
        {!line.inStock && <span className="form-error">{line.stock > 0 ? `Only ${line.stock} left. Please reduce the quantity.` : "Sold out. Please remove it to check out."}</span>}
      </div>
      <strong className="line__total">{money(line.lineTotal)}</strong>
      <div className="line__acts">
        <Qty value={line.qty} min={0} max={20} onChange={(q) => (q < 1 ? drop() : setQty(line.slug, q))} label={line.name} />
        <button onClick={drop} className="line__remove" aria-label={`Remove ${line.name}`}>Remove</button>
      </div>
    </li>
  );
}

export function ShipBar({ subtotal }) {
  const { settings } = useShop();
  if (!subtotal) return null;
  const left = settings.freeShippingAt - subtotal;
  const pct = settings.freeShippingAt > 0 ? Math.min(100, (subtotal / settings.freeShippingAt) * 100) : 100;
  return (
    <div className="shipbar">
      <p>{left > 0 ? <>Add <strong>{money(left)}</strong> more for free shipping</> : <>Your order ships <strong>free</strong></>}</p>
      <div className="shipbar__track"><span style={{ transform: `scaleX(${pct / 100})` }} /></div>
    </div>
  );
}

export function SummaryRows({ quote }) {
  return (
    <div className="sumrows">
      <div className="sumrow"><span>Subtotal</span><span>{money(quote.subtotal)}</span></div>
      {quote.discount > 0 && <div className="sumrow"><span>Discount ({quote.couponCode})</span><span>− {money(quote.discount)}</span></div>}
      <div className="sumrow"><span>Shipping</span><span>{quote.shipping ? money(quote.shipping) : "Free"}</span></div>
      <div className="sumrow sumrow--total"><span>Total</span><strong>{money(quote.total)}</strong></div>
    </div>
  );
}
