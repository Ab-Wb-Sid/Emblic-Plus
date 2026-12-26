import { useState } from "react";
import { Link } from "react-router-dom";
import Bottles, { bottleCount } from "./Bottles.jsx";
import Icon from "./Icon.jsx";
import { useShop } from "../context/ShopContext.jsx";
import { money } from "../utils.js";

const TONES = ["white", "sage", "lime"];

/** "Twin Pack" is written "Twin pack" across the shop; brand names keep their capitals. */
export const plainName = (name) => name.replace(/ (Pack|Set|Gift|Box|Kit|Bundle|Bottles?)\b/g, (w) => w.toLowerCase());
/** On cards the single bottle is just that. */
export const packName = (p) => (p.slug === "hair-oil-200" ? "One bottle" : plainName(p.name));

/** Bottles in a pack: "2 × 200ml" says it outright, otherwise go by the picture. 0 = unknown. */
export const packCount = (p) => Number(/^(\d+)\s*[×x]/i.exec(p.size)?.[1]) || bottleCount(p.image) || (/^\d+\s*ml$/i.test(p.size) ? 1 : 0);

export const saving = (p) => (p.oldPrice > p.price ? p.oldPrice - p.price : 0);

function packFacts(p, qty, freeShippingAt) {
  const n = packCount(p);
  const lasts = p.details?.find((d) => /^lasts/i.test(d));
  return [
    n === 1 ? `One ${p.size} bottle` : n > 1 ? `About ${money(p.price / n)} a bottle` : p.details?.find((d) => d !== lasts),
    lasts ? lasts.replace(/\s*[–-]\s*/, " to ") : n > 0 && `Lasts ${n * 6} to ${n * 8} weeks`,
    p.price * qty >= freeShippingAt ? "Free shipping" : "Shipping added at checkout"
  ].filter(Boolean);
}

/** Stepper shared by cards, product page and bag lines. */
export function Qty({ value, min = 1, max, onChange, label, disabled }) {
  return (
    <div className="qty" role="group" aria-label={label ? `Quantity, ${label}` : "Quantity"}>
      <button type="button" onClick={() => onChange(value - 1)} disabled={disabled || value <= min} aria-label="Decrease"><Icon name="minus" size={14} /></button>
      <span aria-live="polite">{value}</span>
      <button type="button" onClick={() => onChange(value + 1)} disabled={disabled || value >= max} aria-label="Increase"><Icon name="plus" size={14} /></button>
    </div>
  );
}

export function StockNote({ stock }) {
  if (stock > 5) return null;
  return <p className="stocknote">{stock < 1 ? "Sold out. Check back soon." : `Only ${stock} left in stock`}</p>;
}

export default function ProductCard({ p, index = 0, eager = false, as: Heading = "h2" }) {
  const { add, settings } = useShop();
  const [qty, setQty] = useState(1);
  const soldOut = p.stock < 1;
  const name = packName(p);
  const to = `/product/${p.slug}`;
  return (
    <article className={`pcard pcard--${TONES[index % 3]}`}>
      <div className="pcard__head">
        <Heading className="pcard__name"><Link to={to}>{name}</Link></Heading>
        <p>{p.size}</p>
      </div>
      <Link to={to} className={`pcard__media ${bottleCount(p.image) ? "" : "pcard__media--photo"}`} tabIndex={-1} aria-hidden="true">
        <span className="pcard__lift"><Bottles image={p.image} eager={eager} /></span>
      </Link>
      <div className="pcard__body">
        <div className="pcard__prices">
          <p className="pcard__price">{money(p.price)}</p>
          {saving(p) > 0 && <p><s>{money(p.oldPrice)}</s>, save {saving(p).toLocaleString("en-PK")}</p>}
        </div>
        <ul className="pcard__facts">{packFacts(p, qty, settings.freeShippingAt).map((f) => <li key={f}>{f}</li>)}</ul>
        {!soldOut && <StockNote stock={p.stock} />}
        <div className="pcard__buy">
          <Qty value={qty} max={Math.min(20, p.stock)} onChange={setQty} label={name} disabled={soldOut} />
          <button className="btn" disabled={soldOut} onClick={() => add(p.slug, qty, p.name)} aria-label={soldOut ? `${name}, sold out` : `Add to bag, ${name}`}>{soldOut ? "Sold out" : "Add to bag"}</button>
        </div>
      </div>
    </article>
  );
}

export function ProductSkeletons({ n = 3 }) {
  return Array.from({ length: n }, (_, i) => <div className="pcard pcard--loading skeleton" key={i} aria-hidden="true" />);
}
