import { useEffect, useMemo, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { CATEGORIES, CAT_STYLE, EVIDENCE, INGREDIENTS, SECRET } from "../data/ingredients.js";
import { useSeo } from "../utils.js";

function EvidenceBadge({ level }) {
  const e = EVIDENCE[level];
  return (
    <span className={`ev ev--${level}`} title={e.hint}>
      <i className={`fa-solid ${e.icon}`} /> {e.label}
    </span>
  );
}

function IngredientRow({ ing, open, onToggle }) {
  const style = CAT_STYLE[ing.category];
  return (
    <article className={`ing ${open ? "open" : ""}`} id={ing.slug}>
      <div className="ing__badge" style={{ background: style.bg }} aria-hidden="true">
        <i className={`fa-solid ${ing.icon || style.icon}`} />
      </div>
      <div className="ing__body">
        <header className="ing__head">
          <div>
            <h3>{ing.name}</h3>
            <p className="ing__latin">{ing.botanical}</p>
          </div>
          <EvidenceBadge level={ing.evidence} />
        </header>
        <p className="ing__tag">{ing.tagline}</p>
        <ul className="ing__benefits">
          {ing.benefits.map((b) => (
            <li key={b}><i className="fa-solid fa-circle-check" /> {b}</li>
          ))}
        </ul>

        <button className="ing__toggle" onClick={onToggle} aria-expanded={open} aria-controls={`${ing.slug}-more`}>
          {open ? "Hide details" : "Details & sources"} <i className={`fa-solid fa-chevron-${open ? "up" : "down"}`} />
        </button>

        {open && (
          <div className="ing__more" id={`${ing.slug}-more`}>
            <p>{ing.about}</p>
            {ing.note && (
              <p className="ing__note"><i className="fa-solid fa-circle-info" /> <span>{ing.note}</span></p>
            )}
            <h5>Sources</h5>
            <ul className="ing__sources">
              {ing.sources.map((s) => (
                <li key={s.url}>
                  <a href={s.url} target="_blank" rel="noopener noreferrer">{s.label} <i className="fa-solid fa-arrow-up-right-from-square" /></a>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
    </article>
  );
}

export default function Ingredients() {
  useSeo(
    "Ingredients",
    "Every herb, leaf, seed and oil in Emblic Plus hair oil, with what each is traditionally used for, what research says, and links to the sources."
  );
  const { hash } = useLocation();
  const [cat, setCat] = useState("all");
  const [openSlug, setOpenSlug] = useState(null);

  // open the card a visitor arrives at from the home page (/ingredients#amla)
  useEffect(() => {
    const slug = hash.replace("#", "");
    if (!slug) return;
    const found = INGREDIENTS.find((i) => i.slug === slug);
    if (found) {
      setCat("all");
      setOpenSlug(slug);
    }
  }, [hash]);

  const counts = useMemo(() => {
    const c = { all: INGREDIENTS.length };
    INGREDIENTS.forEach((i) => { c[i.category] = (c[i.category] || 0) + 1; });
    return c;
  }, []);

  const list = cat === "all" ? INGREDIENTS : INGREDIENTS.filter((i) => i.category === cat);

  return (
    <>
      <section className="page-hero">
        <div className="container">
          <p className="eyebrow">Ingredients</p>
          <h1 className="section-title">What&rsquo;s Inside Emblic Plus</h1>
          <p className="muted ing-hero__text">
            {INGREDIENTS.length} oils, leaves, flowers, seeds and herbs, plus a few secrets. For each one you&rsquo;ll find what it is
            traditionally used for, what the research actually says, and links to the original sources so you can check for yourself.
          </p>
          <div className="ing-legend" aria-label="How to read the evidence badges">
            {Object.entries(EVIDENCE).map(([k, v]) => (
              <span key={k} className={`ev ev--${k}`}><i className={`fa-solid ${v.icon}`} /> {v.label}</span>
            ))}
          </div>
        </div>
      </section>

      <section className="ing-section">
        <div className="container ing-wrap">
          <div className="chips ing-chips" role="tablist" aria-label="Ingredient categories">
            {CATEGORIES.map(([v, label]) => (
              <button key={v} role="tab" aria-selected={cat === v} className={`chip ${cat === v ? "active" : ""}`} onClick={() => setCat(v)}>
                {label} <span className="chip__n">{counts[v]}</span>
              </button>
            ))}
          </div>

          <div className="ing-list">
            {list.map((ing) => (
              <IngredientRow
                key={ing.slug}
                ing={ing}
                open={openSlug === ing.slug}
                onToggle={() => setOpenSlug((s) => (s === ing.slug ? null : ing.slug))}
              />
            ))}
          </div>

          {/* ========== SECRET INGREDIENTS ========== */}
          <article className="secret" id="secret">
            <span className="secret__lock"><i className="fa-solid fa-lock" /></span>
            <div>
              <p className="eyebrow secret__eyebrow">The final touch</p>
              <h2 className="section-title secret__title">{SECRET.title}</h2>
              <p>{SECRET.text}</p>
            </div>
          </article>

          <aside className="ing-disclaimer">
            <p>
              <strong>About these notes.</strong> They describe research on the individual ingredients, not on Emblic Plus as a finished
              product. Many studies are small, use animals or lab cells, or test a different form (for example capsules instead of oil), and
              natural does not mean risk-free. Patch-test before first use, and see a doctor for sudden or severe hair loss.
            </p>
          </aside>

          <div className="center ing-cta">
            <Link to="/shop" className="btn">Shop Emblic Plus <i className="fa-solid fa-arrow-right" /></Link>
          </div>
        </div>
      </section>
    </>
  );
}
