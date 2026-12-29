import { useEffect, useRef, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import ProductCard, { ProductSkeletons, packName } from "../components/ProductCard.jsx";
import { api } from "../api.js";
import { useShop } from "../context/ShopContext.jsx";
import { TOTAL } from "../data/ingredients.js";
import { money, useSeo } from "../utils.js";
import { gsap, ScrollTrigger, useGSAP, useTitleReveal, prefersReduced } from "../lib/motion.js";

const WORDS = ["", "one", "two", "three", "four", "five", "six"];
const INSIDE = ["amla", "rosemary-leaves", "black-seed-oil", "castor-oil"];

const headline = (n) => (n === 1 ? "One oil, ready to buy." : `One oil, ${WORDS[n] || "many"} ways to buy.`);

// "Twin and family packs ship free." from whatever is on sale and above the free-shipping line
function freeShippingNote(items, limit) {
  const free = items.filter((p) => p.price >= limit).map(packName);
  if (!free.length) return "Counted on your whole bag.";
  if (!free.every((n) => /^\w+ pack$/.test(n)) || free.length > 3) return "Some packs reach it on their own.";
  if (free.length === 1) return `The ${free[0].toLowerCase()} ships free.`;
  const names = free.map((n, i) => (i ? n.toLowerCase() : n).replace(/ pack$/, ""));
  return `${names.slice(0, -1).join(", ")} and ${names.at(-1)} packs ship free.`;
}

// Its own component: a changed headline mounts fresh instead of fighting the split-up lines.
function Title({ text }) {
  const ref = useRef(null);
  useTitleReveal(ref);
  return <h1 ref={ref} className="display shop__title">{text}</h1>;
}

export default function Shop() {
  useSeo("Shop", "100% natural hair oil in singles, bundles and gift sets. Free shipping on larger orders across Pakistan.");
  const { settings } = useShop();
  const [params] = useSearchParams();
  const cat = params.get("cat") || "all";
  const [data, setData] = useState(null);
  const [error, setError] = useState("");
  const [tries, setTries] = useState(0);
  const grid = useRef(null);

  useEffect(() => {
    let live = true;
    setData(null); setError("");
    api.get(`/products?sort=featured${cat !== "all" ? `&category=${encodeURIComponent(cat)}` : ""}`)
      .then((r) => live && setData(r)).catch((e) => live && setError(e.message));
    return () => { live = false; };
  }, [cat, tries]);

  const items = data?.items || [];
  const n = items.length || 3;

  // Bottles rise out of the hairline, card after card, as each row comes into view.
  useGSAP(() => {
    if (!items.length || prefersReduced()) return;
    const pics = (cards) => cards.flatMap((c) => [...c.querySelectorAll(".bottles img")]);
    const cards = gsap.utils.toArray(".pcard");
    gsap.set(pics(cards), { yPercent: 112 });
    ScrollTrigger.batch(cards, {
      start: "top 88%", once: true,
      onEnter: (batch) => gsap.to(pics(batch), { yPercent: 0, duration: 1.15, stagger: 0.1, delay: 0.15, ease: "power4.out", clearProps: "transform" })
    });
  }, { scope: grid, dependencies: [data], revertOnUpdate: true });

  return (
    <>
      <section className="masthead">
        <Title key={headline(n)} text={headline(n)} />
        <p className="lead">The same 100% natural hair oil in every bottle, with {TOTAL} ingredients.{n > 1 && " The more you take, the less each one costs."}</p>
      </section>

      <section aria-label="Products" aria-busy={!data && !error}>
        {error ? (
          <div className="shop__state" role="alert">
            <p className="h2">We couldn’t load the shop.</p>
            <p>{error}</p>
            <button className="btn btn--line" onClick={() => setTries((t) => t + 1)}>Try again</button>
          </div>
        ) : data && !items.length ? (
          <div className="shop__state">
            <p className="h2">{cat === "all" ? "Nothing on sale right now." : "Nothing here yet."}</p>
            {cat === "all" ? <p>Please check back soon.</p> : <Link to="/shop" className="btn btn--line">See everything</Link>}
          </div>
        ) : (
          <div className="pgrid" ref={grid}>
            {data ? items.map((p, i) => <ProductCard key={p.slug} p={p} index={i} eager={i < 3} />) : <ProductSkeletons />}
          </div>
        )}
      </section>

      <ul className="shop__perks">
        <li><h2 className="h3">Cash on delivery</h2><p>Pay when the parcel reaches you.</p></li>
        <li><h2 className="h3">Free over {money(settings.freeShippingAt)}</h2><p>{freeShippingNote(items, settings.freeShippingAt)}</p></li>
        <li><h2 className="h3">7-day returns</h2><p>Easy returns within a week of delivery.</p></li>
      </ul>

      <section className="shop__inside">
        <h2>Want to know what’s inside first?</h2>
        <div className="shop__thumbs" aria-hidden="true">
          {INSIDE.map((s) => <img key={s} src={`/images/ingredients/${s}.webp`} alt="" loading="lazy" />)}
        </div>
        <Link to="/ingredients" className="btn btn--line">See the ingredients</Link>
      </section>
    </>
  );
}
