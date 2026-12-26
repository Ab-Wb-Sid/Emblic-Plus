import { useEffect, useRef, useState } from "react";
import Icon from "./Icon.jsx";
import { EVIDENCE, imageFor } from "../data/ingredients.js";
import { useScrollLock } from "../lib/motion.js";

/** Full, half or empty circle plus its label. */
export function Evidence({ level, className = "" }) {
  return (
    <span className={`ing-ev ing-ev--${level} ${className}`}>
      <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true" focusable="false">
        <circle cx="8" cy="8" r="6.7" fill={level === "human" ? "currentColor" : "none"} stroke="currentColor" strokeWidth="1.5" />
        {level === "lab" && <path d="M8 1.3a6.7 6.7 0 0 1 0 13.4z" fill="currentColor" />}
      </svg>
      {EVIDENCE[level].label}
    </span>
  );
}

const FOCUSABLE = "a[href], button:not(:disabled)";

/** Everything we know about one ingredient. `list` is what previous / next step through. */
export default function IngredientPanel({ list, slug, onClose, onGo }) {
  const open = Boolean(slug);
  const panel = useRef(null);
  const closeBtn = useRef(null);
  const shown = useRef(null);
  const [failed, setFailed] = useState(null);
  useScrollLock(open);

  // keep the last ingredient on screen while the panel slides away
  if (open) shown.current = slug;
  const idx = list.findIndex((i) => i.slug === shown.current);
  const ing = list[idx];
  const prev = list[(idx - 1 + list.length) % list.length];
  const next = list[(idx + 1) % list.length];

  useEffect(() => { if (open) closeBtn.current?.focus({ preventScroll: true }); }, [open]);
  useEffect(() => {
    if (!slug) return;
    panel.current?.scrollTo(0, 0);
    if (document.activeElement === document.body) closeBtn.current?.focus({ preventScroll: true }); // the focused source link went with the old ingredient
  }, [slug]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e) => {
      if (e.altKey || e.ctrlKey || e.metaKey) return;
      if (e.key === "Escape") onClose();
      else if (e.key === "ArrowRight") onGo(next.slug);
      else if (e.key === "ArrowLeft") onGo(prev.slug);
      else if (e.key === "Tab") {
        const items = [...panel.current.querySelectorAll(FOCUSABLE)];
        const at = items.indexOf(document.activeElement);
        if (e.shiftKey ? at <= 0 : at === -1 || at === items.length - 1) {
          e.preventDefault();
          items[e.shiftKey ? items.length - 1 : 0].focus();
        }
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, next, prev, onClose, onGo]);

  return (
    <div className={`ipanel ${open ? "is-open" : ""}`}>
      <div className="ipanel__scrim" onClick={onClose} />
      <div className="ipanel__panel" ref={panel} role="dialog" aria-modal="true" aria-labelledby="ipanel-name" data-lenis-prevent>
        {ing && (
          <>
            <div className="ipanel__bar">
              <p aria-live="polite"><span className="ing-sr">{ing.name}, </span>{idx + 1} of {list.length}</p>
              <button ref={closeBtn} type="button" className="ipanel__close" onClick={onClose}>Close <Icon name="close" size={18} /></button>
            </div>

            <div className="ipanel__body" key={ing.slug}>
              <h2 className="ipanel__name" id="ipanel-name">{ing.name}</h2>
              <div className="ipanel__meta">
                <p className="ipanel__latin" lang="la">{ing.botanical}</p>
                <Evidence level={ing.evidence} />
              </div>
              {failed !== ing.slug && <img className="ipanel__photo" src={imageFor(ing)} alt={ing.name} onError={() => setFailed(ing.slug)} />}
              <p className="ipanel__tag">{ing.tagline}</p>

              <h3 className="ipanel__h">Benefits</h3>
              <ul className="ipanel__list">{ing.benefits.map((b) => <li key={b}>{b}</li>)}</ul>

              <h3 className="ipanel__h">What we know</h3>
              <p>{ing.about}</p>

              {ing.note && (
                <div className="ipanel__note">
                  <h3>Worth knowing</h3>
                  <p>{ing.note}</p>
                </div>
              )}

              <h3 className="ipanel__h">Sources</h3>
              <p className="ipanel__hint">Each link opens in a new tab.</p>
              <ol className="ipanel__list ipanel__list--links">
                {ing.sources.map((s) => (
                  <li key={s.url}><a href={s.url} target="_blank" rel="noopener noreferrer"><span>{s.label}</span><Icon name="out" size={18} /></a></li>
                ))}
              </ol>
            </div>

            <div className="ipanel__nav">
              <button type="button" onClick={() => onGo(prev.slug)} aria-label={`Previous: ${prev.short}`}><Icon name="left" size={20} /><span>{prev.short}</span></button>
              <button type="button" onClick={() => onGo(next.slug)} aria-label={`Next: ${next.short}`}><span>{next.short}</span><Icon name="right" size={20} /></button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
