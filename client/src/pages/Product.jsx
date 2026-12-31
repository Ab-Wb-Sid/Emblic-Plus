import { useEffect, useRef, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import Stars from "../components/Stars.jsx";
import Bottles, { bottleCount } from "../components/Bottles.jsx";
import Icon from "../components/Icon.jsx";
import ProductCard, { Qty, StockNote, packCount, plainName, saving } from "../components/ProductCard.jsx";
import { useShop } from "../context/ShopContext.jsx";
import { useAuth } from "../context/AuthContext.jsx";
import { api } from "../api.js";
import { INGREDIENTS, TOTAL } from "../data/ingredients.js";
import { trackProduct } from "../lib/analytics.js";
import { gsap, useGSAP, useTitleReveal, prefersReduced } from "../lib/motion.js";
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
    <section className="revs" aria-labelledby="reviews-title">
      <h2 className="h1" id="reviews-title">Customer reviews</h2>
      <div className="revs__list">
        {reviews.length === 0 && <p className="lead">No reviews yet. Be the first after your order arrives.</p>}
        {reviews.map((r) => (
          <article className="rev" key={r.id}>
            <Stars rating={r.rating} />
            {r.comment && <p className="lead">{r.comment}</p>}
            <p className="small soft">{r.name}, {fmtDate(r.createdAt)}</p>
          </article>
        ))}
      </div>
      <div className="revs__form">
        <h3 className="h3">Write a review</h3>
        {user ? (
          <form onSubmit={submit} className="stack">
            <label className="field"><span>Rating</span>
              <select value={form.rating} onChange={(e) => setForm({ ...form, rating: Number(e.target.value) })}>
                {[5, 4, 3, 2, 1].map((n) => <option key={n} value={n}>{n} star{n === 1 ? "" : "s"}</option>)}
              </select>
            </label>
            <label className="field"><span>Your review</span>
              <textarea rows="4" maxLength="600" value={form.comment} onChange={(e) => setForm({ ...form, comment: e.target.value })} placeholder="How did it work for you?" />
            </label>
            <button className="btn">Submit review</button>
            {msg.text && <p className={msg.ok ? "form-ok" : "form-error"} role="status">{msg.text}</p>}
          </form>
        ) : (
          <p>Please <Link to="/login" state={{ from: `/product/${slug}` }} className="link">log in</Link> to review a product you've received.</p>
        )}
      </div>
    </section>
  );
}

// Product photo or cut-out bottles; the bottles rise into the panel once.
function Gallery({ p }) {
  const [img, setImg] = useState(0);
  const panel = useRef(null);
  const images = p.images?.length ? p.images : [p.image];
  const alt = `${p.name} ${p.size}`;

  useGSAP(() => {
    if (prefersReduced()) return;
    gsap.from(".bottles:not(.bottles--photo) img", { yPercent: 112, duration: 1.2, stagger: 0.1, ease: "power4.out", clearProps: "transform" });
  }, { scope: panel });

  return (
    <div className="pdp__gallery">
      <div ref={panel} className={`pdp__panel ${packCount(p) > 2 ? "pdp__panel--lime" : ""} ${bottleCount(images[img]) ? "" : "pdp__panel--photo"}`}>
        <Bottles image={images[img]} alt={alt} eager />
      </div>
      {images.length > 1 && (
        <div className="pdp__thumbs">
          {images.map((src, i) => (
            <button key={src} className={i === img ? "is-active" : ""} onClick={() => setImg(i)} aria-label={`Show picture ${i + 1} of ${images.length}`} aria-pressed={i === img}><Bottles image={src} eager /></button>
          ))}
        </div>
      )}
    </div>
  );
}

function Name({ children }) {
  const ref = useRef(null);
  useTitleReveal(ref);
  return <h1 ref={ref} className="h1">{children}</h1>;
}

export default function Product() {
  const { slug } = useParams();
  const navigate = useNavigate();
  const { add, settings } = useShop();
  const [data, setData] = useState(null);
  const [error, setError] = useState(null);
  const [qty, setQty] = useState(1);
  const [buyInView, setBuyInView] = useState(true);
  const buy = useRef(null);

  const load = () => api.get(`/products/${slug}`).then(setData).catch((e) => setError(e));
  useEffect(() => { setData(null); setError(null); setQty(1); load(); }, [slug]); // eslint-disable-line

  const p = data?.product;

  useEffect(() => { if (p) trackProduct(p); }, [p?.slug]); // eslint-disable-line react-hooks/exhaustive-deps

  // Phones: the buy bar shows whenever the real buttons are off screen.
  useEffect(() => {
    if (!p || !buy.current) return;
    const io = new IntersectionObserver(([e]) => setBuyInView(e.isIntersecting));
    io.observe(buy.current);
    return () => io.disconnect();
  }, [p?.slug]); // eslint-disable-line react-hooks/exhaustive-deps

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
    ...(p.reviews > 0 && { aggregateRating: { "@type": "AggregateRating", ratingValue: p.rating, reviewCount: p.reviews } })
  });

  if (error?.status === 404) return <NotFound />;
  if (error) return <section className="page"><p className="h2">We couldn’t load this product.</p><p className="pdp__error" role="alert">{error.message}</p><button className="btn btn--line" onClick={() => { setError(null); load(); }}>Try again</button></section>;
  if (!p) return <section className="pdp" aria-busy="true"><div className="pdp__panel skeleton" /><div className="pdp__info"><div className="skeleton pdp__bone" /><div className="skeleton pdp__bone pdp__bone--short" /></div></section>;

  const soldOut = p.stock < 1;
  const maxQty = Math.min(20, p.stock);
  const addToBag = () => add(p, qty);
  const facts = [...(p.details || []), "Cash on delivery", ...(p.price >= settings.freeShippingAt ? [] : [`Free shipping over ${money(settings.freeShippingAt)}`]), "7-day easy returns"];

  return (
    <>
      <div className="pdp__outer">
        <section className="pdp" aria-label={p.name}>
          <Gallery key={p.slug} p={p} />
          <div className="pdp__info">
            <nav className="pdp__crumbs" aria-label="Breadcrumb"><Link to="/shop">Shop</Link><span aria-hidden="true">/</span><span aria-current="page">{plainName(p.name)}</span></nav>
            <Name key={p.slug}>{plainName(p.name)}</Name>
            <p className="lead">{p.size}</p>
            {p.reviews > 0 && <Stars rating={p.rating}><span>{p.rating} from {p.reviews} review{p.reviews === 1 ? "" : "s"}</span></Stars>}
            <div className="pcard__prices pdp__prices">
              <p className="h2">{money(p.price)}</p>
              {saving(p) > 0 && <p><s>{money(p.oldPrice)}</s>, save {saving(p).toLocaleString("en-PK")}</p>}
            </div>
            <p className="pdp__desc">{p.description}</p>
            <StockNote stock={p.stock} />
            <div className="pdp__buy" ref={buy}>
              <Qty value={qty} max={maxQty} onChange={setQty} disabled={soldOut} />
              <button className="btn" disabled={soldOut} onClick={addToBag}>{soldOut ? "Sold out" : "Add to bag"}</button>
              {!soldOut && <button className="btn btn--line" onClick={() => { addToBag(); navigate("/checkout"); }}>Buy it now</button>}
            </div>
            <ul className="pdp__facts">{facts.map((d) => <li key={d}>{d}</li>)}</ul>
            <details className="acc" open><summary>How to use <Icon name="plus" size={20} className="acc__plus" /><Icon name="minus" size={20} className="acc__minus" /></summary><p>Warm a little oil between your palms and massage into the scalp in small circles for 5 minutes. Work the rest through to the ends. Leave on for at least 1 hour (or overnight) and wash with a mild shampoo. Use 2 to 3 times a week.</p></details>
            <details className="acc"><summary>Ingredients <Icon name="plus" size={20} className="acc__plus" /><Icon name="minus" size={20} className="acc__minus" /></summary><p>{INGREDIENTS.map((i) => i.name).join(", ")}. <strong>Plus the secret ingredients of our recipe: {TOTAL} in all, every one natural.</strong> <Link to="/ingredients" className="link">See what each one does</Link></p></details>
          </div>
        </section>
        {!soldOut && (
          <div className={`buybar ${buyInView ? "" : "is-on"}`} inert={buyInView ? "" : undefined}>
            <span>{money(p.price * qty)}</span>
            <button className="btn btn--lime" onClick={addToBag}>Add to bag</button>
          </div>
        )}
      </div>

      <Reviews slug={p.slug} onChanged={load} />

      {data.related.length > 0 && (
        <section className="related">
          <h2 className="h1">Other ways to buy</h2>
          <div className="pgrid pgrid--related">{data.related.map((r, i) => <ProductCard key={r.slug} p={r} index={(packCount(r) || i + 1) - 1} as="h3" />)}</div>
        </section>
      )}
    </>
  );
}
