import { useRef } from "react";
import { Link } from "react-router-dom";
import { useShop } from "../../context/ShopContext.jsx";
import { money } from "../../utils.js";
import { gsap, useGSAP, prefersReduced } from "../../lib/motion.js";
import { OIL_SECONDS, PHOTO, createHairOil, cropFor } from "./hairOil.js";
import { createStream } from "./stream.js";

// Measured on /images/bottle.webp (142 × 600): the bottle's own axis runs down the middle, the open neck sits at y = 79.
const BOTTLE = { ratio: 142 / 600, axis: 0.5, neck: (300 - 79) / 600 };

const POINTS = [["100% natural", "No harmful chemicals"], ["Gentle on the scalp", "Safe for daily use"], ["All hair types", "Straight, wavy or curly"]];

const clamp = (n, lo, hi) => Math.min(hi, Math.max(lo, n));
/** 0..1 progress of `y` between two scroll positions. */
const ramp = (y, from, to) => clamp((y - from) / (to - from), 0, 1);
const easeInOut = gsap.parseEase("power2.inOut");

/**
 * Hero + "Start at the scalp": the bottle stands in for the "l" of Emblic, tips over,
 * and pours oil across the section edge onto her hair.
 *
 * Scrolling is the only clock. Down moves the pour forward, up takes it back, and stopping stops it.
 * The scene sticks for a while once her head is in view (`hold`), so the oil can reach the ends of her hair.
 */
export default function Pour({ product }) {
  const { add } = useShop();
  const track = useRef(null);
  const root = useRef(null);

  useGSAP(() => {
    const $ = (s) => root.current.querySelector(s);
    const bottle = $(".hero__bottle");
    const shadow = $(".hero__shadow");
    const photoBox = $(".about__photo");
    const photo = photoBox.querySelector("img");
    const hairCanvas = photoBox.querySelector("canvas");
    const stream = createStream($(".pour__stream"));
    const reduced = prefersReduced();

    let geo = null;
    let hair = null;
    let vh = window.innerHeight;
    let vw = window.innerWidth;
    let y = null; // scroll distance being drawn; eases towards the real one
    let gone = false;

    const measure = () => {
      const box = root.current.getBoundingClientRect();
      const l = $(".hero__l").getBoundingClientRect();
      const a = photoBox.getBoundingClientRect();
      const phone = vw <= 760;
      const h = phone ? Math.min(vw * 0.74, vh * 0.4) : Math.min(vh * 0.75, vw * 0.475);
      const centre = { x: l.left - box.left + l.width / 2, y: l.top - box.top + l.height / 2 + (phone ? h * 0.19 : 0) };
      Object.assign(bottle.style, { height: `${h}px`, width: `${h * BOTTLE.ratio}px`, left: `${centre.x - h * BOTTLE.ratio * BOTTLE.axis}px`, top: `${centre.y - h / 2}px`, transformOrigin: `${BOTTLE.axis * 100}% 50%`, visibility: "visible" });
      Object.assign(shadow.style, { width: `${h * 0.36}px`, left: `${centre.x - h * 0.18}px`, top: `${centre.y + h * 0.465}px` });

      const turn = phone ? -172 : -120;
      const rad = (turn * Math.PI) / 180;
      const dir = { x: Math.sin(rad), y: -Math.cos(rad) }; // where the neck points once tipped
      const crop = cropFor(a.width, a.height);
      const photoTop = a.top - box.top;
      const to = { x: a.left - box.left + crop.crown.x, y: photoTop + crop.crown.y };
      // on phones the neck ends up right above her crown
      const shift = phone ? to.x - (centre.x + dir.x * h * BOTTLE.neck) + 2 : 0;
      const from = { x: centre.x + shift + dir.x * h * BOTTLE.neck, y: centre.y + dir.y * h * BOTTLE.neck };
      stream.layout({ from, dir, to, size: h / 675 * (phone ? 1.55 : 1) });
      photo.style.objectPosition = `${crop.w < 1 ? (crop.x / (1 - crop.w)) * 100 : 50}% 0`;
      hair?.resize(a.width, a.height);

      // where the scene sticks: her whole head on screen, with some of the falling oil above it
      const stick = photoTop - clamp(vh - a.height, vh * 0.08, vh * 0.3);
      const hold = reduced ? 0 : vh * 0.9;
      root.current.style.top = `${-stick}px`;
      track.current.style.height = `${box.height + hold}px`;
      const land = Math.min(vh * 0.5, stick * 0.7);
      geo = { turn, shift, h, land, stick, hold, end: stick + hold };
    };

    const render = () => {
      const { turn, shift, h, land, hold, end } = geo;
      const tilt = reduced ? 1 : easeInOut(ramp(y, vh * 0.01, land * 0.62));
      const head = reduced ? 1 : ramp(y, land * 0.56, land) ** 1.6;
      const oil = reduced ? 1 : ramp(y, land, end - hold * 0.1);
      const thin = reduced ? 1 : 1 - ramp(y, end - hold * 0.4, end - hold * 0.12);
      const tail = reduced ? 0 : ramp(y, end - hold * 0.22, end - hold * 0.02) ** 1.5;
      const flow = y / 130; // the ripples travel with the scroll too
      gsap.set(bottle, { rotation: tilt * turn, x: tilt * shift, y: -Math.min(1, tilt * 6) * h * 0.03 });
      shadow.style.opacity = Math.max(0, 1 - tilt * 5);
      stream.draw(head, tail, thin, flow);
      hair?.draw(oil * OIL_SECONDS, flow);
    };

    const scrolled = () => clamp(-track.current.getBoundingClientRect().top, 0, geo.end);
    const redraw = () => { measure(); y = scrolled(); render(); };
    redraw();

    const ro = new ResizeObserver(redraw);
    ro.observe(root.current);
    // a phone's address bar sliding away also fires "resize": ignore those small height changes
    const onResize = () => {
      if (window.innerWidth === vw && Math.abs(window.innerHeight - vh) < 130) return;
      vw = window.innerWidth;
      vh = window.innerHeight;
      redraw();
    };
    window.addEventListener("resize", onResize);
    document.fonts.ready.then(() => { if (!gone) redraw(); });

    createHairOil(hairCanvas, () => gone).then((h) => {
      if (!h) return;
      hair = h;
      redraw();
      hairCanvas.style.opacity = 1;
    }).catch(() => {}); // the plain photo stays

    const tick = (_, delta) => {
      const goal = scrolled();
      if (goal === y) return;
      y += (goal - y) * (1 - Math.exp(-Math.min(delta, 60) / 70)); // takes the steps out of a mouse wheel
      if (Math.abs(goal - y) < 0.3) y = goal;
      render();
    };
    if (!reduced) gsap.ticker.add(tick);

    return () => {
      gone = true;
      gsap.ticker.remove(tick);
      window.removeEventListener("resize", onResize);
      ro.disconnect();
      hair?.destroy();
    };
  }, { scope: root });

  const soldOut = product && product.stock < 1;

  return (
    <div className="pour-track" ref={track}>
    <div className="pour" ref={root}>
      <section className="hero" id="home">
        <h1 className="hero__word" aria-label="Emblic Plus amla hair oil">
          <span aria-hidden="true">Emb</span><span aria-hidden="true"><span className="hero__l">l</span>ic</span>
        </h1>
        <p className="hero__line">Amla hair oil for your scalp, roots and lengths.</p>
        <div className="hero__buy">
          <p><span>{product?.size || "200ml"}</span><span>{product ? money(product.price) : "\u00a0"}</span></p>
          {product && !soldOut
            ? <button className="btn" onClick={() => add(product.slug, 1, product.name)}>Add to bag</button>
            : <Link className="btn" to="/shop">{soldOut ? "Sold out, see the packs" : "Shop the oil"}</Link>}
        </div>
        <span className="hero__shadow" aria-hidden="true" />
        <span className="hero__bottle"><img src="/images/bottle.webp" width="142" height="600" alt="Emblic Plus Hair Oil, 200ml bottle" fetchpriority="high" draggable="false" /></span>
      </section>

      <section className="about" id="about">
        <div className="about__photo">
          <img src={PHOTO.src} width={PHOTO.w} height={PHOTO.h} alt="Long dark hair seen from behind, with oil running from the crown down the lengths" />
          <canvas aria-hidden="true" />
        </div>
        <div className="about__text">
          <h2 className="h1">Start at the scalp.</h2>
          <p className="lead">Pour a little on, massage for 5 minutes, then leave it in for an hour or overnight.</p>
        </div>
        <div className="about__points">
          <dl>{POINTS.map(([t, d]) => <div key={t}><dt>{t}</dt><dd>{d}</dd></div>)}</dl>
        </div>
      </section>
      <canvas className="pour__stream" aria-hidden="true" />
    </div>
    </div>
  );
}
