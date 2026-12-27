# 0010. Studio design system, with GSAP, Lenis and one WebGL shader for motion

- **Status:** Accepted
- **Date:** 2026-12-27

## Context
The storefront was redesigned (flat colour blocks, one typeface, a bottle that pours oil onto hair on the home page). The pour is a sequence (tilt, stream, oil running through the hair) where scrolling tips the bottle and the oil then runs once on its own, never backwards, and is absorbed at the end. It must stay smooth on phones.

## Decision
- **GSAP + ScrollTrigger** run every animation. All imports go through `client/src/lib/motion.js`, which registers the plugins once.
- **Lenis** smooths wheel scrolling and shares GSAP's clock. It is off when the visitor prefers reduced motion.
- **The oil on the hair is a small WebGL shader** (`components/pour/hairOil.js`) over the real photo. `oil-map.webp` says when and where oil arrives. Without WebGL the plain photo shows.
- Fonts are self-hosted and Font Awesome is gone, so the shop loads nothing from third-party hosts.

- **The admin uses the same tokens and components in `admin/src/admin.css`**, with no animation library. Order states carry a marker that fills up as well as a colour.

## Alternatives considered
- **Motion (Framer Motion):** very good for component transitions, weaker for one long timeline that drives a canvas and a shader.
- **A video of the pour:** a larger download, can't cross the edge between two sections, and can't adapt to the screen shape.

## Consequences
- `hair.webp` and `oil-map.webp` belong together. A new hair photo needs a new map.
- Animation code must clean up through `useGSAP` and respect `prefersReduced()`.
- The seeded product photos (`p-single`, `p-twin`, `p-family`) are drawn as cut-out bottles by `Bottles.jsx`. Images uploaded in the admin are shown as uploaded.
