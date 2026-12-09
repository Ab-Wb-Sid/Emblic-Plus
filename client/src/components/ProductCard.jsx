import { Link } from "react-router-dom";
import Stars from "./Stars.jsx";
import { useShop } from "../context/ShopContext.jsx";
import { money, imgSrc } from "../utils.js";

export default function ProductCard({ p }) {
  const { add } = useShop();
  const soldOut = p.stock < 1;
  return (
    <article className="card">
      <Link to={`/product/${p.slug}`} className="card__img">
        <img src={imgSrc(p.image)} alt={`${p.name} ${p.size}`} loading="lazy" />
        {soldOut ? <span className="tag tag--out">Sold out</span> : p.tag && <span className="tag">{p.tag}</span>}
      </Link>
      <div className="card__body">
        <Stars rating={p.rating}><span>({p.reviews})</span></Stars>
        <h3><Link to={`/product/${p.slug}`}>{p.name}</Link></h3>
        <p className="muted small">{p.size}</p>
        <div className="card__foot">
          <div className="price">{money(p.price)} {p.oldPrice ? <s>{money(p.oldPrice)}</s> : null}</div>
          <button className="btn btn-sm" disabled={soldOut} onClick={() => add(p.slug, 1, p.name)} aria-label={`Add ${p.name} to cart`}>
            <i className="fa-solid fa-plus" /> {soldOut ? "Out" : "Add"}
          </button>
        </div>
      </div>
    </article>
  );
}

export function ProductSkeletons({ n = 4 }) {
  return Array.from({ length: n }, (_, i) => (
    <div className="card skeleton-card" key={i}><div className="skeleton skeleton--img" /><div className="card__body"><div className="skeleton skeleton--line" /><div className="skeleton skeleton--line short" /></div></div>
  ));
}
