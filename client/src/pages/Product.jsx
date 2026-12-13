import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import Stars from "../components/Stars.jsx";
import ProductCard from "../components/ProductCard.jsx";
import { useShop } from "../context/ShopContext.jsx";
import { useAuth } from "../context/AuthContext.jsx";
import { api } from "../api.js";
import { money, imgSrc, fmtDate, useSeo, useJsonLd } from "../utils.js";
import NotFound from "./NotFound.jsx";

function Reviews({ slug, onChanged }) {
  const { user } = useAuth();
  const [reviews, setReviews] = useState([]);
  const [form, setForm] = useState({ rating: 5, comment: "" });
  const [msg, setMsg] = useState({ ok: false, text: "" });

  useEffect(() => { api.get(`/products/${slug}/reviews`).then((r) => setReviews(r.reviews)).catch(() => {}); }, [slug]);

  const submit = async (e) => {
    e.preventDefault();
    try {
      const r = await api.post(`/products/${slug}/reviews`, form);
      setMsg({ ok: true, text: r.message });
      setForm({ rating: 5, comment: "" });
      onChanged?.();
    } catch (err) { setMsg({ ok: false, text: err.message }); }
  };

  return (
    <section className="pd-reviews">
      <div className="container">
        <h2 className="section-title">Customer reviews</h2>
        <div className="pd-reviews__grid">
          <div>
            {reviews.length === 0 && <p className="muted">No reviews yet. Be the first after your order arrives.</p>}
            {reviews.map((r) => (
              <article className="pd-review" key={r.id}>
                <Stars rating={r.rating} />
                <p>{r.comment || "—"}</p>
                <span className="muted small">{r.name} · {fmtDate(r.createdAt)}</span>
              </article>
            ))}
          </div>
          <div className="panel">
            <h3>Write a review</h3>
            {user ? (
              <form onSubmit={submit} className="stack">
                <label className="field"><span>Rating</span>
                  <select value={form.rating} onChange={(e) => setForm({ ...form, rating: Number(e.target.value) })}>
                    {[5, 4, 3, 2, 1].map((n) => <option key={n} value={n}>{"★".repeat(n)} ({n})</option>)}
                  </select>
                </label>
                <label className="field"><span>Your review</span>
                  <textarea rows="3" maxLength="600" value={form.comment} onChange={(e) => setForm({ ...form, comment: e.target.value })} placeholder="How did it work for you?" />
                </label>
                <button className="btn btn-sm">Submit review</button>
                {msg.text && <p className={msg.ok ? "form-ok" : "form-error"}>{msg.text}</p>}
              </form>
            ) : (
              <p className="muted small">Please <Link to="/login" state={{ from: `/product/${slug}` }} className="link-arrow">log in</Link> to review a product you've received.</p>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}

export default function Product() {
  const { slug } = useParams();
  const navigate = useNavigate();
  const { add, settings } = useShop();
  const [data, setData] = useState(null);
  const [error, setError] = useState(null);
  const [qty, setQty] = useState(1);
  const [img, setImg] = useState(0);

  const load = () => api.get(`/products/${slug}`).then(setData).catch((e) => setError(e));
  useEffect(() => { setData(null); setError(null); setQty(1); setImg(0); load(); }, [slug]); // eslint-disable-line

  const p = data?.product;
  useSeo(p ? `${p.name} ${p.size}` : "Product", p?.short);
  const abs = (src) => { const u = imgSrc(src); return u?.startsWith("/") ? window.location.origin + u : u; };
  useJsonLd(p && {
    "@context": "https://schema.org",
    "@type": "Product",
    name: `${p.name} ${p.size}`.trim(),
    description: p.short,
    image: (p.images?.length ? p.images : [p.image]).filter(Boolean).map(abs),
    sku: p.slug,
    brand: { "@type": "Brand", name: "Emblic Plus" },
    offers: {
      "@type": "Offer",
      url: window.location.origin + window.location.pathname,
      priceCurrency: "PKR",
      price: p.price,
      availability: p.stock > 0 ? "https://schema.org/InStock" : "https://schema.org/OutOfStock"
    },
    ...(p.ratingCount > 0 && { aggregateRating: { "@type": "AggregateRating", ratingValue: p.ratingAvg, reviewCount: p.ratingCount } })
  });

  if (error?.status === 404) return <NotFound />;
  if (error) return <div className="container"><p className="form-error">{error.message}</p></div>;
  if (!p) return <section className="product-page"><div className="container"><div className="pd"><div className="skeleton skeleton--hero" /><div><div className="skeleton skeleton--line" /><div className="skeleton skeleton--line short" /></div></div></div></section>;

  const soldOut = p.stock < 1;
  const maxQty = Math.min(20, p.stock);
  const images = p.images?.length ? p.images : [p.image];

  return (
    <>
      <section className="product-page">
        <div className="container">
          <nav className="crumbs"><Link to="/">Home</Link> / <Link to="/shop">Shop</Link> / <span>{p.name}</span></nav>
          <div className="pd">
            <div>
              <div className="pd__media">
                <img src={imgSrc(images[img])} alt={`${p.name} ${p.size}`} />
                {p.tag && <span className="tag">{p.tag}</span>}
              </div>
              {images.length > 1 && (
                <div className="thumbs">
                  {images.map((src, i) => <button key={src} className={i === img ? "active" : ""} onClick={() => setImg(i)}><img src={imgSrc(src)} alt="" /></button>)}
                </div>
              )}
            </div>
            <div className="pd__info">
              <p className="eyebrow">Emblic Plus</p>
              <h1 className="section-title">{p.name}</h1>
              <p className="pd__size">{p.size}</p>
              <Stars rating={p.rating}><span>{p.rating} · {p.reviews} reviews</span></Stars>
              <div className="price price--lg">{money(p.price)} {p.oldPrice ? <><s>{money(p.oldPrice)}</s><em>Save {money(p.oldPrice - p.price)}</em></> : null}</div>
              <p className="pd__desc">{p.description}</p>
              <ul className="pd__details">{p.details.map((d) => <li key={d}><i className="fa-solid fa-circle-check" />{d}</li>)}</ul>
              {soldOut ? <p className="stock-note stock-note--out">Sold out — check back soon.</p>
                : p.stock <= 5 && <p className="stock-note">Only {p.stock} left in stock</p>}
              <div className="pd__buy">
                <div className="qty">
                  <button onClick={() => setQty((q) => Math.max(1, q - 1))} aria-label="Decrease">−</button>
                  <span>{qty}</span>
                  <button onClick={() => setQty((q) => Math.min(maxQty || 1, q + 1))} aria-label="Increase">+</button>
                </div>
                <button className="btn" disabled={soldOut} onClick={() => add(p.slug, qty, p.name)}>Add to Cart <i className="fa-solid fa-bag-shopping" /></button>
              </div>
              <button className="btn btn-outline btn-block" disabled={soldOut} onClick={() => { add(p.slug, qty, p.name); navigate("/checkout"); }}>Buy it now</button>
              <div className="pd__perks">
                <span><i className="fa-solid fa-truck-fast" />Free shipping over {money(settings.freeShippingAt)}</span>
                <span><i className="fa-solid fa-money-bill-wave" />Cash on delivery</span>
                <span><i className="fa-solid fa-rotate-left" />7-day easy returns</span>
              </div>
              <details className="acc" open><summary>How to use</summary><p>Warm a little oil between your palms and massage into the scalp in small circles for 5 minutes. Work the rest through to the ends. Leave on for at least 1 hour (or overnight) and wash with a mild shampoo. Use 2–3 times a week.</p></details>
              <details className="acc"><summary>Ingredients</summary><p>Amla (Emblica officinalis) extract, Bhringraj (Eclipta alba) extract, cold-pressed coconut oil, sesame oil, vitamin E.</p></details>
            </div>
          </div>
        </div>
      </section>

      <Reviews slug={p.slug} onChanged={load} />

      <section className="featured featured--related">
        <div className="container">
          <div className="section-head"><div><p className="eyebrow">You may also like</p><h2 className="section-title">Complete the Ritual</h2></div></div>
          <div className="grid-products grid-products--3">{data.related.map((r) => <ProductCard key={r.slug} p={r} />)}</div>
        </div>
      </section>
    </>
  );
}
