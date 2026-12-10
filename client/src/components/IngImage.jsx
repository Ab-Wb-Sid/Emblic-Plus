import { useState } from "react";
import { CAT_STYLE, imageFor } from "../data/ingredients.js";

// Shows the ingredient photo; if the file is missing, falls back to a coloured icon tile.
export default function IngImage({ ing, className = "", eager = false }) {
  const [failed, setFailed] = useState(false);
  const style = CAT_STYLE[ing.category];
  if (failed) {
    return (
      <span className={`ing-img ing-img--fallback ${className}`} style={{ background: style.bg }} aria-hidden="true">
        <i className={`fa-solid ${ing.icon || style.icon}`} />
      </span>
    );
  }
  return (
    <img
      className={`ing-img ${className}`}
      src={imageFor(ing)}
      alt={`${ing.name}`}
      loading={eager ? "eager" : "lazy"}
      decoding="async"
      onError={() => setFailed(true)}
    />
  );
}
