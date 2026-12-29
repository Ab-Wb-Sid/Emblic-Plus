import { imgSrc } from "../utils.js";

/** The seeded product photos have cut-out versions; anything uploaded in the admin is shown as the photo it is. */
const CUTOUTS = { "/images/p-single.jpg": 1, "/images/p-twin.jpg": 2, "/images/p-family.jpg": 3 };
export const bottleCount = (src) => CUTOUTS[src] || 0;

/**
 * Product picture used on every card.
 * Give the parent a height; bottles scale to it. variant "row" = side by side, "step" = each one stands a little higher.
 */
export default function Bottles({ image, alt = "", variant = "row", eager = false, className = "" }) {
  const n = bottleCount(image);
  const loading = eager ? "eager" : "lazy";
  if (!n) return <span className={`bottles bottles--photo ${className}`}><img src={imgSrc(image)} alt={alt} loading={loading} /></span>;
  return (
    <span className={`bottles bottles--${variant} bottles--${n} ${className}`} role="img" aria-label={alt || undefined} aria-hidden={alt ? undefined : true}>
      {Array.from({ length: n }, (_, i) => <img key={i} src="/images/bottle.webp?v=2" width="142" height="600" alt="" loading={loading} draggable="false" />)}
    </span>
  );
}
