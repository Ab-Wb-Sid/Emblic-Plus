import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import Pour from "../components/pour/Pour.jsx";
import Bottles, { bottleCount } from "../components/Bottles.jsx";
import Stars from "../components/Stars.jsx";
import { packName } from "../components/ProductCard.jsx";
import { api } from "../api.js";
import { money, useSeo } from "../utils.js";
import { FEATURED, INGREDIENTS } from "../data/ingredients.js";
import { TESTIMONIALS } from "../data/testimonials.js";
import { gsap, useGSAP, prefersReduced } from "../lib/motion.js";

const LEADS = [
  ["amla", "Amla", "One of the richest natural sources of vitamin C, and the fruit Emblic is named after."],
  ["rosemary-leaves", "Rosemary", "The most talked-about hair herb today, with a clinical trial behind it."],
  ["black-seed-oil", "Black seed oil", "Rich in thymoquinone. Traditionally used to soothe the scalp."],
  ["castor-oil", "Castor oil", "A thick, moisturising oil that coats and softens dry strands."]
];
const REST = INGREDIENTS.length - FEATURED.length;

function Pack({ p }) {
  const many = bottleCount(p.image) > 2;
  return (
    <Link to={`/product/${p.slug}`} className={`pack ${many ? "pack--big" : ""}`}>
      <h3 className="h2">{packName(p)}</h3>
      <Bottles image={p.image} variant="step" className="pack__img" />
      <p className="pack__price">
        <span>{p.size}</span>
        {p.stock < 1 ? <span>Sold out</span> : <><span>{money(p.price)}</span>{p.oldPrice ? <s>{money(p.oldPrice)}</s> : null}</>}
      </p>
    </Link>
  );
}

export default function Home() {
  useSeo("", "Emblic Plus Hair Oil: amla, rosemary, black seed, coconut and 20+ more herbs and natural oils for your scalp, roots and lengths.");
  const [products, setProducts] = useState(null);
  const root = useRef(null);

  useEffect(() => { api.get("/products?limit=8").then((r) => setProducts(r.items)).catch(() => setProducts([])); }, []);

  useGSAP(() => {
    if (prefersReduced()) return;
    // the photos open upwards like shutters
    gsap.from(".lead4__img", { clipPath: "inset(100% 0 0 0)", duration: 1.1, stagger: 0.09, ease: "power3.inOut", scrollTrigger: { trigger: ".lead4__grid", start: "top 82%", once: true } });
    gsap.from(".lead4__img img", { scale: 1.25, duration: 1.5, stagger: 0.09, scrollTrigger: { trigger: ".lead4__grid", start: "top 82%", once: true } });
  }, { scope: root });

  useGSAP(() => {
    if (prefersReduced() || !products?.length) return;
    // the bottles rise into their cards, one after another
    gsap.utils.toArray(".pack").forEach((card, i) => {
      gsap.from(card.querySelectorAll(".pack__img img"), { yPercent: 115, duration: 1.1, delay: window.innerWidth > 760 ? i * 0.12 : 0, stagger: 0.1, ease: "power4.out", scrollTrigger: { trigger: card, start: "top 78%", once: true } });
    });
  }, { scope: root, dependencies: [products] });

  const single = products?.find((p) => p.slug === "hair-oil-200") || products?.[0];

  return (
    <div ref={root}>
      <Pour product={single} />

      <section className="lead4" id="blend">
        <div className="lead4__head">
          <h2 className="h1">Four lead the blend.{" "}<br />Twenty-two back them up.</h2>
          <Link to="/ingredients" className="btn btn--lime">See the other {REST} ingredients</Link>
        </div>
        <div className="lead4__grid">
          {LEADS.map(([slug, name, line]) => (
            <Link key={slug} to={{ pathname: "/ingredients", hash: `#${slug}` }}>
              <span className="lead4__img"><img src={`/images/ingredients/${slug}.webp`} alt="" loading="lazy" /></span>
              <h3 className="h3">{name}</h3>
              <p>{line}</p>
            </Link>
          ))}
        </div>
      </section>

      {products?.length !== 0 && (
        <section className={`packs packs--${products?.length || 3}`} id="shop" aria-label="Shop the oil">
          {products ? products.map((p) => <Pack key={p.slug} p={p} />) : [1, 2, 3].map((i) => <div key={i} className="pack skeleton" />)}
        </section>
      )}

      {TESTIMONIALS.length > 0 && (
        <section className="voices" id="reviews">
          <h2 className="h1">What customers say.</h2>
          <div className="voices__list">
            {TESTIMONIALS.map((t) => (
              <figure key={`${t.name}-${t.city}`}>
                <Stars rating={t.rating} />
                <blockquote className="h3">{t.text}</blockquote>
                <figcaption>{t.name}, {t.city}</figcaption>
              </figure>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
