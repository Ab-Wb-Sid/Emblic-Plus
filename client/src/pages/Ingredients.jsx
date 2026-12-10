import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { CATEGORIES, EVIDENCE, INGREDIENTS, SECRET, CAT_STYLE } from "../data/ingredients.js";
import IngImage from "../components/IngImage.jsx";
import { useSeo } from "../utils.js";

const CAT_LABEL = Object.fromEntries(CATEGORIES);
const HERO_SLUGS = ["amla", "rosemary-leaves", "black-seed-oil", "hibiscus-flowers", "coconut-oil", "neem-leaves", "castor-oil"];

function EvidenceBadge({ level }) {
  const e = EVIDENCE[level];
  return (
    <span className={`ev ev--${level}`} title={e.hint}>
      <i className={`fa-solid ${e.icon}`} /> {e.label}
    </span>
  );
}

/* ---------- Card ---------- */
function Card({ ing, index, onOpen }) {
  return (
    <article className="icard" style={{ "--d": `${(index % 6) * 60}ms` }}>
      <button className="icard__btn" onClick={() => onOpen(ing.slug)} aria-label={`${ing.name}: details and sources`}>
        <span className="icard__media">
          <IngImage ing={ing} />
          <span className="icard__cat" style={{ background: CAT_STYLE[ing.category].bg }}>{CAT_LABEL[ing.category]}</span>
          {ing.featured && <span className="icard__star"><i className="fa-solid fa-star" /> Star</span>}
        </span>
        <span className="icard__body">
          <span className="icard__name">{ing.name}</span>
          <span className="icard__latin">{ing.botanical}</span>
          <span className="icard__tag">{ing.tagline}</span>
          <span className="icard__chips">
            {ing.benefits.slice(0, 2).map((b) => <span key={b} className="icard__chip">{b}</span>)}
          </span>
          <span className="icard__foot">
            <EvidenceBadge level={ing.evidence} />
            <span className="icard__more">Details <i className="fa-solid fa-arrow-right" /></span>
          </span>
        </span>
      </button>
    </article>
  );
}

/* ---------- Detail modal ---------- */
function Modal({ list, slug, onClose, onGo }) {
  const idx = list.findIndex((i) => i.slug === slug);
  const ing = list[idx];
  const closeRef = useRef(null);
  const scrollRef = useRef(null);

  useEffect(() => {
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    closeRef.current?.focus();
    return () => { document.body.style.overflow = prevOverflow; };
  }, []);

  useEffect(() => { scrollRef.current?.scrollTo({ top: 0 }); }, [slug]);

  useEffect(() => {
    const onKey = (e) => {
      if (e.key === "Escape") onClose();
      if (e.key === "ArrowRight" && idx < list.length - 1) onGo(list[idx + 1].slug);
      if (e.key === "ArrowLeft" && idx > 0) onGo(list[idx - 1].slug);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [idx, list, onClose, onGo]);

  if (!ing) return null;
  const prev = list[idx - 1];
  const next = list[idx + 1];

  return (
    <div className="imodal" role="dialog" aria-modal="true" aria-label={ing.name} onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className="imodal__panel">
        <button ref={closeRef} className="imodal__close" onClick={onClose} aria-label="Close"><i className="fa-solid fa-xmark" /></button>

        <div className="imodal__media">
          <IngImage ing={ing} eager />
          <span className="icard__cat" style={{ background: CAT_STYLE[ing.category].bg }}>{CAT_LABEL[ing.category]}</span>
        </div>

        <div className="imodal__content" ref={scrollRef}>
          <EvidenceBadge level={ing.evidence} />
          <h2 className="imodal__title">{ing.name}</h2>
          <p className="icard__latin">{ing.botanical}</p>
          <p className="imodal__tag">{ing.tagline}</p>

          <h4 className="imodal__h">Key benefits</h4>
          <ul className="imodal__benefits">
            {ing.benefits.map((b) => <li key={b}><i className="fa-solid fa-circle-check" /> {b}</li>)}
          </ul>

          <h4 className="imodal__h">What we know</h4>
          <p className="imodal__about">{ing.about}</p>
          {ing.note && (
            <p className="imodal__note"><i className="fa-solid fa-circle-info" /> <span><strong>Worth knowing:</strong> {ing.note}</span></p>
          )}

          <h4 className="imodal__h">Sources <span className="imodal__hint">open in a new tab</span></h4>
          <ol className="imodal__sources">
            {ing.sources.map((s) => (
              <li key={s.url}>
                <a href={s.url} target="_blank" rel="noopener noreferrer">{s.label} <i className="fa-solid fa-arrow-up-right-from-square" /></a>
              </li>
            ))}
          </ol>
        </div>

        <footer className="imodal__nav">
          <button disabled={!prev} onClick={() => prev && onGo(prev.slug)}><i className="fa-solid fa-arrow-left" /> <span>{prev ? prev.name : "Start"}</span></button>
          <span className="imodal__count">{idx + 1} / {list.length}</span>
          <button disabled={!next} onClick={() => next && onGo(next.slug)}><span>{next ? next.name : "End"}</span> <i className="fa-solid fa-arrow-right" /></button>
        </footer>
      </div>
    </div>
  );
}

/* ---------- Page ---------- */
export default function Ingredients() {
  useSeo(
    "Ingredients",
    "Every herb, leaf, seed and oil in Emblic Plus hair oil, with what each is traditionally used for, what research says, and links to the sources."
  );
  const { hash } = useLocation();
  const [cat, setCat] = useState("all");
  const [q, setQ] = useState("");
  const [openSlug, setOpenSlug] = useState(null);

  // arriving from the home page (/ingredients#amla) opens that ingredient
  useEffect(() => {
    const slug = hash.replace("#", "");
    if (slug && INGREDIENTS.some((i) => i.slug === slug)) {
      setCat("all");
      setQ("");
      setOpenSlug(slug);
    }
  }, [hash]);

  const open = useCallback((slug) => {
    setOpenSlug(slug);
    window.history.replaceState(null, "", `#${slug}`);
  }, []);
  const close = useCallback(() => {
    setOpenSlug(null);
    window.history.replaceState(null, "", window.location.pathname);
  }, []);

  const counts = useMemo(() => {
    const c = { all: INGREDIENTS.length };
    INGREDIENTS.forEach((i) => { c[i.category] = (c[i.category] || 0) + 1; });
    return c;
  }, []);

  const list = useMemo(() => {
    const term = q.trim().toLowerCase();
    return INGREDIENTS.filter((i) => {
      if (cat !== "all" && i.category !== cat) return false;
      if (!term) return true;
      return [i.name, i.botanical, i.tagline, ...i.benefits].join(" ").toLowerCase().includes(term);
    });
  }, [cat, q]);

  const heroItems = HERO_SLUGS.map((s) => INGREDIENTS.find((i) => i.slug === s)).filter(Boolean);
  // if a deep link opened an ingredient the current filter hides, step through the full list instead
  const modalList = list.some((i) => i.slug === openSlug) ? list : INGREDIENTS;

  return (
    <>
      {/* ========== HERO ========== */}
      <section className="ihero">
        <div className="container ihero__grid">
          <div>
            <p className="eyebrow ihero__eyebrow">Ingredients</p>
            <h1 className="ihero__title">What&rsquo;s inside <em>Emblic Plus</em></h1>
            <p className="ihero__text">
              Oils, leaves, flowers, seeds and herbs, each chosen from long South Asian hair-care tradition. For every one you can see
              what it&rsquo;s used for, what the research really says, and the original sources to check for yourself.
            </p>
            <ul className="ihero__stats">
              <li><strong>{INGREDIENTS.length}</strong><span>ingredients</span></li>
              <li><strong>5</strong><span>groups</span></li>
              <li><strong>{INGREDIENTS.reduce((n, i) => n + i.sources.length, 0)}</strong><span>source links</span></li>
            </ul>
          </div>
          <div className="ihero__faces" aria-hidden="true">
            {heroItems.map((ing, i) => (
              <span key={ing.slug} className={`ihero__face ihero__face--${i + 1}`}><IngImage ing={ing} eager /></span>
            ))}
          </div>
        </div>
      </section>

      {/* ========== TOOLBAR ========== */}
      <div className="itools">
        <div className="container itools__inner">
          <div className="itools__chips" role="tablist" aria-label="Ingredient groups">
            {CATEGORIES.map(([v, label]) => (
              <button key={v} role="tab" aria-selected={cat === v} className={`ichip ${cat === v ? "active" : ""}`} onClick={() => setCat(v)}>
                {label} <span>{counts[v]}</span>
              </button>
            ))}
          </div>
          <label className="itools__search">
            <i className="fa-solid fa-magnifying-glass" />
            <input type="search" placeholder="Search ingredient or benefit" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search ingredients" />
            {q && <button type="button" onClick={() => setQ("")} aria-label="Clear search"><i className="fa-solid fa-xmark" /></button>}
          </label>
        </div>
      </div>

      {/* ========== GRID ========== */}
      <section className="igrid-section">
        <div className="container">
          <div className="igrid-meta" aria-live="polite">
            <span>Showing <strong>{list.length}</strong> of {INGREDIENTS.length}</span>
            <span className="igrid-legend">
              {Object.entries(EVIDENCE).map(([k, v]) => <span key={k} className={`ev ev--${k}`}><i className={`fa-solid ${v.icon}`} /> {v.label}</span>)}
            </span>
          </div>

          {list.length ? (
            <div className="igrid" key={`${cat}-${q}`}>
              {list.map((ing, i) => <Card key={ing.slug} ing={ing} index={i} onOpen={open} />)}
            </div>
          ) : (
            <div className="iempty">
              <i className="fa-solid fa-seedling" />
              <h3>No ingredient matches &ldquo;{q}&rdquo;</h3>
              <p>Try a different word, such as &ldquo;dandruff&rdquo;, &ldquo;shine&rdquo; or &ldquo;scalp&rdquo;.</p>
              <button className="btn btn-sm" onClick={() => { setQ(""); setCat("all"); }}>Show all ingredients</button>
            </div>
          )}

          {/* ========== SECRET INGREDIENTS ========== */}
          <article className="isecret" id="secret">
            <div className="isecret__text">
              <p className="eyebrow isecret__eyebrow"><i className="fa-solid fa-lock" /> The final touch</p>
              <h2 className="isecret__title">{SECRET.title}</h2>
              <p>{SECRET.text}</p>
            </div>
            <div className="isecret__orbs" aria-hidden="true">
              <span><i className="fa-solid fa-question" /></span>
              <span><i className="fa-solid fa-question" /></span>
              <span><i className="fa-solid fa-question" /></span>
            </div>
          </article>

          <aside className="idisclaimer">
            <i className="fa-solid fa-circle-info" />
            <p>
              <strong>About these notes.</strong> They describe research on the individual ingredients, not on Emblic Plus as a finished
              product. Many studies are small, use animals or lab cells, or test a different form (for example capsules instead of oil),
              and natural does not mean risk-free. Patch-test before first use, and see a doctor for sudden or severe hair loss.
            </p>
          </aside>

          <div className="center icta">
            <h3>Ready to try the blend?</h3>
            <Link to="/shop" className="btn">Shop Emblic Plus <i className="fa-solid fa-arrow-right" /></Link>
          </div>
        </div>
      </section>

      {openSlug && <Modal list={modalList} slug={openSlug} onClose={close} onGo={open} />}
    </>
  );
}
