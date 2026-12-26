import { useRef, useState } from "react";
import { Link } from "react-router-dom";
import { useShop } from "../../context/ShopContext.jsx";
import { money } from "../../utils.js";
import { gsap, ScrollTrigger, useGSAP, prefersReduced } from "../../lib/motion.js";
import { OIL_SECONDS, PHOTO, createHairOil, cropFor } from "./hairOil.js";
import { createStream } from "./stream.js";

// Measured on /images/bottle.webp (142 × 600): the bottle's own axis runs down the middle, the open neck sits at y = 79.
const BOTTLE = { ratio: 142 / 600, axis: 0.5, neck: (300 - 79) / 600 };

const POINTS = [["100% natural", "No harmful chemicals"], ["Gentle on the scalp", "Safe for daily use"], ["All hair types", "Straight, wavy or curly"]];

/**
 * Hero + "Start at the scalp": the bottle stands in for the "l" of Emblic, tips over,
 * and pours oil across the section edge onto her hair.
 *
 * One GSAP timeline runs the story. It waits after the first drops land until her head is on screen,
 * and stops while the scene is out of view.
 */
export default function Pour({ product }) {
  const { add } = useShop();
  const root = useRef(null);
  const [status, setStatus] = useState("playing"); // playing | paused | done | still
  const ctl = useRef(null);

  useGSAP(() => {
    const $ = (s) => root.current.querySelector(s);
    const bottle = $(".hero__bottle");
    const shadow = $(".hero__shadow");
    const about = $(".about");
    const photo = $(".about__photo img");
    const hairCanvas = $(".about__photo canvas");
    const stream = createStream($(".pour__stream"));
    const reduced = prefersReduced();

    const s = { turn: 0, lift: 0, head: 0, tail: 0, thin: 1, oil: 0, soak: 0 };
    let geo = null;
    let hair = null;
    let clock = 0;
    let dirty = true;
    let onScreen = true;
    let hairSeen = false;
    let waiting = false;
    let userPaused = false;
    let gone = false;

    const measure = () => {
      const box = root.current.getBoundingClientRect();
      const l = $(".hero__l").getBoundingClientRect();
      const a = about.querySelector(".about__photo").getBoundingClientRect();
      const phone = window.innerWidth <= 760;
      const h = phone ? Math.min(window.innerWidth * 0.74, window.innerHeight * 0.4) : Math.min(window.innerHeight * 0.75, window.innerWidth * 0.475);
      const centre = { x: l.left - box.left + l.width / 2, y: l.top - box.top + l.height / 2 + (phone ? h * 0.19 : 0) };
      Object.assign(bottle.style, { height: `${h}px`, width: `${h * BOTTLE.ratio}px`, left: `${centre.x - h * BOTTLE.ratio * BOTTLE.axis}px`, top: `${centre.y - h / 2}px`, transformOrigin: `${BOTTLE.axis * 100}% 50%`, visibility: "visible" });
      Object.assign(shadow.style, { width: `${h * 0.36}px`, left: `${centre.x - h * 0.18}px`, top: `${centre.y + h * 0.465}px` });

      const turn = phone ? -172 : -120;
      const rad = (turn * Math.PI) / 180;
      const dir = { x: Math.sin(rad), y: -Math.cos(rad) }; // where the neck points once tipped
      const crop = cropFor(a.width, a.height);
      const to = { x: a.left - box.left + crop.crown.x, y: a.top - box.top + crop.crown.y };
      // on phones the neck ends up right above her crown
      const shift = phone ? to.x - (centre.x + dir.x * h * BOTTLE.neck) + 2 : 0;
      const from = { x: centre.x + shift + dir.x * h * BOTTLE.neck, y: centre.y + dir.y * h * BOTTLE.neck };
      geo = { turn, shift, h };
      stream.layout({ from, dir, to, size: h / 675 * (phone ? 1.55 : 1) });
      photo.style.objectPosition = `${crop.w < 1 ? (crop.x / (1 - crop.w)) * 100 : 50}% 0`;
      hair?.resize(a.width, a.height);
      dirty = true;
    };

    const render = () => {
      gsap.set(bottle, { rotation: s.turn * geo.turn, x: s.turn * geo.shift, y: -s.lift * geo.h * 0.03 });
      shadow.style.opacity = Math.max(0, 1 - s.turn * 5);
      stream.draw(s.head, s.tail, s.thin, clock);
      hair?.draw(s.oil, s.soak, clock);
    };

    measure();
    const ro = new ResizeObserver(() => { measure(); render(); });
    ro.observe(root.current);
    createHairOil(hairCanvas, () => gone).then((h) => {
      if (!h) return;
      hair = h;
      measure();
      render();
      hairCanvas.style.opacity = 1;
    }).catch(() => {}); // the plain photo stays

    if (reduced) {
      Object.assign(s, { turn: 1, head: 1, oil: OIL_SECONDS, soak: 0.6 });
      render();
      setStatus("still");
      return () => { gone = true; ro.disconnect(); hair?.destroy(); };
    }

    const tl = gsap.timeline({ paused: true, onComplete: () => setStatus("done") });
    tl.to(s, { lift: 1, duration: 0.5, ease: "power2.out" }, 0.9)
      .to(s, { turn: 1, duration: 1.5, ease: "power3.inOut" }, 1)
      .to(s, { head: 1, duration: 0.75, ease: "power1.in" }, 2.45)
      .addPause("+=0.02", () => { if (hairSeen) queueMicrotask(sync); else waiting = true; })
      .to(s, { oil: OIL_SECONDS, duration: OIL_SECONDS * 0.95, ease: "none" })
      .to(s, { thin: 0, duration: 1, ease: "power1.in" }, "-=2.4")
      .to(s, { tail: 1, duration: 0.6, ease: "power1.in" }, "-=1.4")
      .to(s, { turn: 0, lift: 0, duration: 1.6, ease: "power3.inOut" }, "-=0.7")
      .to(s, { soak: 1, duration: 3, ease: "sine.inOut" }, "<");

    // plays only when the visitor wants it to, and can see it
    function sync() {
      if (gone) return;
      if (waiting && hairSeen) waiting = false;
      tl.paused(userPaused || !onScreen || waiting);
      dirty = true;
    }

    const tick = (_, delta) => {
      if (!onScreen || userPaused) { if (dirty) { render(); dirty = false; } return; }
      const busy = s.head - s.tail > 0.004 || tl.isActive();
      if (!busy && !dirty) return;
      clock += Math.min(delta, 50) / 1000;
      render();
      dirty = false;
    };
    gsap.ticker.add(tick);

    ScrollTrigger.create({ trigger: root.current, start: "top bottom", end: "bottom top", onToggle: (t) => { onScreen = t.isActive; sync(); } });
    ScrollTrigger.create({ trigger: about, start: "top 88%", end: "bottom top", onEnter: () => { hairSeen = true; sync(); } });

    const img = bottle.querySelector("img");
    Promise.all([document.fonts.ready, img.decode?.().catch(() => {})]).then(() => { if (gone) return; measure(); render(); sync(); });

    ctl.current = () => {
      if (tl.progress() === 1) {
        Object.assign(s, { head: 0, tail: 0, thin: 1, oil: 0, soak: 0 });
        userPaused = false;
        setStatus("playing");
        tl.pause(0);
        return sync();
      }
      userPaused = !userPaused;
      setStatus(userPaused ? "paused" : "playing");
      sync();
    };

    return () => { gone = true; gsap.ticker.remove(tick); ro.disconnect(); hair?.destroy(); };
  }, { scope: root });

  const soldOut = product && product.stock < 1;

  return (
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
          {status !== "still" && (
            <button className="pill about__pause" onClick={() => ctl.current?.()}>{{ playing: "Pause", paused: "Play", done: "Replay" }[status]}</button>
          )}
        </div>
      </section>
      <canvas className="pour__stream" aria-hidden="true" />
    </div>
  );
}
