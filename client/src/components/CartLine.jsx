import { Link } from "react-router-dom";
import { useShop } from "../context/ShopContext.jsx";
import { money, imgSrc } from "../utils.js";

export default function CartLine({ line }) {
  const { setQty, remove } = useShop();
  return (
    <div className="line">
      <img src={imgSrc(line.image)} alt={line.name} />
      <div className="line__info">
        <Link to={`/product/${line.slug}`} className="line__name">{line.name}</Link>
        <span className="muted small">{line.size}</span>
        {!line.inStock && <span className="small stock-warn">Only {line.stock} left — please reduce the quantity</span>}
        <div className="qty qty--sm">
          <button onClick={() => setQty(line.slug, line.qty - 1)} aria-label="Decrease">−</button>
          <span>{line.qty}</span>
          <button onClick={() => setQty(line.slug, line.qty + 1)} aria-label="Increase">+</button>
        </div>
      </div>
      <div className="line__end">
        <strong>{money(line.lineTotal)}</strong>
        <button onClick={() => remove(line.slug)} className="link-muted">Remove</button>
      </div>
    </div>
  );
}

export function ShipBar({ subtotal }) {
  const { settings } = useShop();
  if (!subtotal) return null;
  const left = settings.freeShippingAt - subtotal;
  const pct = Math.min(100, (subtotal / settings.freeShippingAt) * 100);
  return (
    <>
      <p>{left > 0 ? <>Add <strong>{money(left)}</strong> more for free shipping</> : <><i className="fa-solid fa-truck-fast" /> You've unlocked <strong>free shipping</strong></>}</p>
      <div className="ship-bar__track"><span style={{ width: `${pct}%` }} /></div>
    </>
  );
}

export function SummaryRows({ quote }) {
  return (
    <>
      <div className="row"><span>Subtotal</span><span>{money(quote.subtotal)}</span></div>
      {quote.discount > 0 && <div className="row discount"><span>Discount ({quote.couponCode})</span><span>− {money(quote.discount)}</span></div>}
      <div className="row"><span>Shipping</span><span>{quote.shipping ? money(quote.shipping) : "Free"}</span></div>
      <div className="row total"><span>Total</span><strong>{money(quote.total)}</strong></div>
    </>
  );
}
