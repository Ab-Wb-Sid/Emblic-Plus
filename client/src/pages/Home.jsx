import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import Pour from "../components/pour/Pour.jsx";
import Bottles, { bottleCount } from "../components/Bottles.jsx";
import Stars from "../components/Stars.jsx";
import { packName } from "../components/ProductCard.jsx";
import { api } from "../api.js";
import { money, useSeo } from "../utils.js";
import { TOTAL } from "../data/ingredients.js";
import { TESTIMONIALS } from "../data/testimonials.js";
import { gsap, useGSAP, prefersReduced } from "../lib/motion.js";

const LEADS = [
  ["amla", "Amla", "One of the richest natural sources of vitamin C, and the fruit Emblic is named after."],
  ["rosemary-leaves", "Rosemary", "The most talked-about hair herb today, with a clinical trial behind it."],
  ["black-seed-oil", "Black seed oil", "Rich in thymoquinone. Traditionally used to soothe the scalp."],
  ["castor-oil", "Castor oil", "A thick, moisturising oil that coats and softens dry strands."]
];

function Pack({ p }) {
  const many = bottleCount(p.image) > 2;
  return (
    <Link to={`/product/${p.slug}`} className={`pack ${many ? "pack--big" : ""} ${bottleCount(p.image) ? "" : "pack--photo"}`}>
      <h3 className="h2">{packName(p)}</h3>
      <Bottles image={p.image} variant="step" className="pack__img" eager />
      <p className="pack__price">
        <span>{p.size}</span>
        {p.stock < 1 ? <span>Sold out</span> : <><span>{money(p.price)}</span>{p.oldPrice ? <s>{money(p.oldPrice)}</s> : null}</>}
      </p>
    </Link>
  );
}

export default function Home() {
  useSeo("", `Emblic Plus is a 100% natural hair oil with ${TOTAL} ingredients, including amla, rosemary, black seed and coconut, for your scalp, roots and lengths.`);
  const [products, setProducts] = useState(null);
  const root = useRef(null);

  useEffect(() => { api.get("/products?limit=8").then((r) => setProducts(r.items)).catch(() => setProducts([])); }, []);

  useGSAP(() => {
    if (prefersReduced()) return;
    // the photos open upwards like shutters
    gsap.from(".lead4__img", { clipPath: "inset(100% 0 0 0)", duration: 1.1, stagger: 0.09, ease: "power3.inOut", scrollTrigger: { trigger: ".lead4__grid", start: "top 82%", once: true } });
    gsap.from(".lead4__img img", { scale: 1.25, duration: 1.5, stagger: 0.09, scrollTrigger: { trigger: ".lead4__grid", start: "top 82%", once: true } });
  }, { scope: root });

  const single = products?.find((p) => p.slug === "hair-oil-200") || products?.[0];

  return (
    <div className="home" ref={root}>
      <Pour product={single} />

      <div className="over">
      <section className="lead4" id="blend">
        <div className="lead4__head">
          <h2 className="h1">Four lead the blend.{" "}<br />Over thirty back them up.</h2>
          <Link to="/ingredients" className="btn btn--lime">See the ingredients</Link>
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
        <section id="shop" className="packs" aria-label="Shop the oil">
          <div className={`packs__row packs__row--${Math.min(products?.length || 3, 3)}`}>
            {products ? products.slice(0, 3).map((p) => <Pack key={p.slug} p={p} />) : [1, 2, 3].map((i) => <div key={i} className="pack skeleton" />)}
          </div>
          {/* a 4th product onwards gets wide cards of its own, so the first three keep their size */}
          {products?.length > 3 && <div className="packs__row packs__row--more">{products.slice(3).map((p) => <Pack key={p.slug} p={p} />)}</div>}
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
    </div>
  );
}
