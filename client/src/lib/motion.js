/**
 * One place that sets up animation for the whole shop.
 *  - gsap + ScrollTrigger: timelines and scroll-driven reveals
 *  - Lenis: smooth wheel scrolling, driven by gsap's ticker so both share one clock
 * Import gsap / useGSAP from here, never from the packages, so plugins are always registered.
 */
import { useEffect } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { SplitText } from "gsap/SplitText";
import { useGSAP } from "@gsap/react";
import Lenis from "lenis";
import "lenis/dist/lenis.css";

gsap.registerPlugin(ScrollTrigger, SplitText, useGSAP);
gsap.defaults({ ease: "power3.out", duration: 0.9 });

export { gsap, ScrollTrigger, SplitText, useGSAP };

export const prefersReduced = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

let lenis = null;
let locks = 0;

/** Starts smooth scrolling. Called once, by Layout. */
export function useSmoothScroll() {
  useEffect(() => {
    if (prefersReduced()) return; // native scrolling
    lenis = new Lenis({ lerp: 0.12, anchors: false });
    if (locks) lenis.stop();
    lenis.on("scroll", ScrollTrigger.update);
    const tick = (time) => lenis?.raf(time * 1000);
    gsap.ticker.add(tick);
    gsap.ticker.lagSmoothing(0);
    return () => { gsap.ticker.remove(tick); lenis?.destroy(); lenis = null; };
  }, []);
}

/** target: number, element or selector. Works with or without Lenis. */
export function scrollTo(target, { immediate = false, offset = 0 } = {}) {
  if (lenis) return lenis.scrollTo(target, { immediate, offset, force: true });
  const el = typeof target === "string" ? document.querySelector(target) : target;
  const top = typeof target === "number" ? target : el ? el.getBoundingClientRect().top + window.scrollY : 0;
  window.scrollTo({ top: top + offset, behavior: "auto" });
}

/** Freezes the page behind an open drawer or dialog. Give the panel's own scroll area `data-lenis-prevent`. */
export function useScrollLock(active) {
  useEffect(() => {
    if (!active) return;
    locks += 1;
    lenis?.stop();
    const bar = window.innerWidth - document.documentElement.clientWidth;
    document.body.style.overflow = "hidden";
    document.body.style.paddingRight = bar ? `${bar}px` : "";
    return () => {
      locks -= 1;
      if (locks) return;
      document.body.style.overflow = "";
      document.body.style.paddingRight = "";
      lenis?.start();
    };
  }, [active]);
}

/**
 * Page-title entrance: each line rises out of its own mask. Use on the ONE display heading of a page.
 * const ref = useRef(null); useTitleReveal(ref);  <h1 ref={ref} className="display">…</h1>
 */
export function useTitleReveal(ref, deps = []) {
  useGSAP(() => {
    if (!ref.current || prefersReduced()) return;
    let split;
    let live = true;
    // wait for the real font, or the lines are measured with the fallback
    document.fonts.ready.then(() => {
      if (!live || !ref.current) return;
      split = SplitText.create(ref.current, {
        type: "lines", mask: "lines", linesClass: "split-line", autoSplit: true,
        onSplit: (s) => gsap.from(s.lines, { yPercent: 105, duration: 1, stagger: 0.09, ease: "power4.out", onComplete: () => s.revert() })
      });
    });
    return () => { live = false; split?.revert(); };
  }, { dependencies: deps, scope: ref });
}
