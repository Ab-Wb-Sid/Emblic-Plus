import { useRef } from "react";
import { Link } from "react-router-dom";
import { useShop } from "../../context/ShopContext.jsx";
import { money } from "../../utils.js";
import { gsap, useGSAP, prefersReduced, scrollTo } from "../../lib/motion.js";
import { OIL_SECONDS, PHOTO, createHairOil, cropFor } from "./hairOil.js";
import { createStream } from "./stream.js";

// Measured on /images/bottle.webp (142 × 600): the bottle's own axis runs down the middle, the open neck sits at y = 79.
const BOTTLE = { ratio: 142 / 600, axis: 0.5, neck: (300 - 79) / 600 };

const POINTS = [["35+ ingredients", "Every one natural"], ["Gentle on the scalp", "Safe for daily use"], ["All hair types", "Straight, wavy or curly"]];

const clamp = (n, lo, hi) => Math.min(hi, Math.max(lo, n));
/** 0..1 progress of `n` between two points. */
const ramp = (n, from, to) => clamp((n - from) / (to - from), 0, 1);
const easeInOut = gsap.parseEase("power2.inOut");

/** What the oil does by itself after the bottle has tipped. Seconds: [start, end]. */
const POUR = { fall: [0, 0.7], run: [0.66, 8], thin: [4.6, 6.8], stop: [6.6, 7.4], drips: [7.5, 8.1, 8.9], soak: [6, 12.5], end: 12.6 };

/**
 * Hero + "Start at the scalp": the bottle stands in for the "l" of Emblic, tips over,
 * and pours oil across the section edge onto her hair.
 *
 * Scrolling only tips the bottle. The moment it is fully tipped the oil takes over and runs on its own clock:
 * it plays once, never backwards, and the bottle stays tipped. At the end the hair absorbs the oil. It waits while the scene is covered.
 *
 * The scene is sticky: it scrolls normally until its last line is on screen, then stays still while the next
 * section (`.over` in Home) slides up over it. Its parent must hold both.
 */
export default function Pour({ product }) {
  const { add } = useShop();
  const spot = useRef(null);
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
    let tilt = 0;
    let poured = false; // latched once the bottle has tipped
    let time = 0; // seconds since then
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

      // stay still once the end of the scene is on screen, but never before her whole head is
      const head = photoTop - clamp(vh - a.height, vh * 0.08, vh * 0.3);
      const end = Math.max(box.height - vh, head);
      // svh, the screen with a phone's address bar showing, so the last line is never left below the fold
      root.current.style.top = `min(${-head}px, calc(100svh - ${box.height}px))`;
      const about = reduced ? photoTop : Math.min(photoTop, end); // past `end` the next section would already cover it
      Object.assign(spot.current.style, { top: `${about}px`, height: `${box.height - about}px` });
      geo = { turn, shift, h, tipped: Math.min(vh * 0.32, head * 0.45), end };
    };

    const render = () => {
      const { turn, shift, h } = geo;
      gsap.set(bottle, { rotation: tilt * turn, x: tilt * shift, y: -Math.min(1, tilt * 6) * h * 0.03 });
      shadow.style.opacity = Math.max(0, 1 - tilt * 5);
      if (reduced) { // one still picture of the pour
        stream.draw({ head: 1, tail: 0, thin: 1, drips: [], clock: 0 });
        return hair?.draw(OIL_SECONDS + 0.6, 0, 0);
      }
      stream.draw({
        head: ramp(time, ...POUR.fall) ** 1.7,
        tail: ramp(time, ...POUR.stop) ** 1.6,
        thin: 1 - ramp(time, ...POUR.thin) ** 1.3,
        drips: POUR.drips.map((at) => ramp(time, at, at + 0.75)),
        clock: time
      });
      hair?.draw(ramp(time, ...POUR.run) * (OIL_SECONDS + 0.6), time, ramp(time, ...POUR.soak));
    };

    const scrolled = () => clamp(-root.current.getBoundingClientRect().top, 0, geo.end);
    const tiltAt = (at) => easeInOut(ramp(at, vh * 0.01, geo.tipped));
    const redraw = () => {
      measure();
      y = scrolled();
      tilt = reduced || poured ? 1 : tiltAt(y);
      render();
    };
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
      const step = Math.min(delta, 60);
      if (!poured) {
        const goal = scrolled();
        if (goal === y && tilt < 1) return;
        y += (goal - y) * (1 - Math.exp(-step / 70)); // takes the steps out of a mouse wheel
        if (Math.abs(goal - y) < 0.3) y = goal;
        tilt = tiltAt(y);
        if (tilt > 0.985) poured = true;
        return render();
      }
      if (time >= POUR.end) return;
      if (spot.current.getBoundingClientRect().bottom < 0) return; // covered by the next section
      tilt += (1 - tilt) * (1 - Math.exp(-step / 90));
      time = Math.min(POUR.end, time + step / 1000);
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

  // tabbing back to a button in the covered scene: the browser can't scroll to something that is pinned
  const uncover = ({ target }) => {
    if (!target.matches(":focus-visible")) return; // a mouse click means it is already in view
    requestAnimationFrame(() => { // after the browser's own attempt
      const { top, bottom } = target.getBoundingClientRect();
      if (top < 0 || bottom > Math.min(window.innerHeight, spot.current.getBoundingClientRect().bottom)) scrollTo(0);
    });
  };

  const soldOut = product && product.stock < 1;

  return (
    <>
    <div className="pour" ref={root} onFocus={uncover}>
      <section className="hero" id="home">
        <h1 className="hero__word" aria-label="Emblic Plus 100% natural hair oil">
          <span aria-hidden="true">Emb</span><span aria-hidden="true"><span className="hero__l">l</span>ic</span>
        </h1>
        <p className="hero__line">100% natural hair oil for your scalp, roots and lengths.</p>
        <div className="hero__buy">
          <p><span>{product?.size || "200ml"}</span><span>{product ? money(product.price) : "\u00a0"}</span></p>
          {product && !soldOut
            ? <button className="btn" onClick={() => add(product.slug, 1, product.name)}>Add to bag</button>
            : <Link className="btn" to="/shop">{soldOut ? "Sold out, see the packs" : "Shop the oil"}</Link>}
        </div>
        <span className="hero__shadow" aria-hidden="true" />
        <span className="hero__bottle"><img src="/images/bottle.webp?v=2" width="142" height="600" alt="Emblic Plus Hair Oil, 200ml bottle" fetchpriority="high" draggable="false" /></span>
      </section>

      <section className="about">
        <div className="about__photo">
          <img src={PHOTO.src} width={PHOTO.w} height={PHOTO.h} alt="Long dark hair seen from behind, with oil running from the crown down the lengths" />
          <canvas aria-hidden="true" />
        </div>
        <div className="about__text">
          <h2 className="h1">Start at the scalp.</h2>
          <p className="lead">Pour a little on, massage for 5 minutes, then leave it in for an hour or overnight. Wash it out with shampoo.</p>
        </div>
        <div className="about__points">
          <dl>{POINTS.map(([t, d]) => <div key={t}><dt>{t}</dt><dd>{d}</dd></div>)}</dl>
        </div>
      </section>
      <canvas className="pour__stream" aria-hidden="true" />
    </div>
    {/* where "About" is on the page: links and the menu use this, because the pinned scene has no fixed place */}
    <div className="about-spot" id="about" ref={spot} />
    </>
  );
}
