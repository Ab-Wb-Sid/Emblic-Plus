import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { EVIDENCE, FEATURED, GROUPS, INGREDIENTS, SECRET, TOTAL } from "../data/ingredients.js";
import IngredientPanel, { Evidence } from "../components/IngredientPanel.jsx";
import Icon from "../components/Icon.jsx";
import { useSeo } from "../utils.js";
import { gsap, useGSAP, useTitleReveal, prefersReduced } from "../lib/motion.js";

const REST = INGREDIENTS.filter((i) => !i.featured);
const SECTIONS = GROUPS.map((g) => ({ ...g, rows: REST.filter((i) => g.categories.includes(i.category)) }));
const ROWS = SECTIONS.flatMap((g) => g.rows);
const FILTERS = Object.keys(EVIDENCE).map((k) => [k, ROWS.filter((i) => i.evidence === k).length]);

const ONES = "zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen".split(" ");
const TENS = ["", "", "twenty", "thirty", "forty", "fifty", "sixty", "seventy", "eighty", "ninety"];
const inWords = (n) => (n < 20 ? ONES[n] : TENS[Math.floor(n / 10)] + (n % 10 ? `-${ONES[n % 10]}` : ""));

const capital = (s) => s[0].toUpperCase() + s.slice(1);

const leads = FEATURED.map((i, n) => (n ? i.short.toLowerCase() : i.short));
const LEAD_NAMES = `${leads.slice(0, -1).join(", ")} and ${leads.at(-1)}`;

function Row({ ing, shown, onOpen }) {
  return (
    <li className={`ing-fold ${shown ? "" : "is-off"}`} id={`row-${ing.slug}`}>
      <div className="ing-fold__in">
        <button type="button" className="ing-row" aria-haspopup="dialog" onClick={() => onOpen(ing.slug)}>
          <span className="ing-row__name h3">{ing.short}</span>
          <span className="ing-row__latin" lang="la">{ing.botanical}</span>
          <span className="ing-row__line">{ing.line}</span>
          <Evidence level={ing.evidence} className="ing-row__ev" />
          <Icon name="plus" size={18} className="ing-row__plus" />
        </button>
        <span className="ing-rule" aria-hidden="true" />
      </div>
    </li>
  );
}

export default function Ingredients() {
  useSeo(
    "Ingredients",
    "Every herb, leaf, seed and oil in Emblic Plus hair oil, with what each is traditionally used for, what research says, and links to the sources."
  );
  const { hash, key } = useLocation();
  const [filter, setFilter] = useState("all");
  const [openSlug, setOpenSlug] = useState(null);
  const page = useRef(null);
  const title = useRef(null);
  const opener = useRef(null);
  useTitleReveal(title);

  // arriving from another page (/ingredients#amla) opens that ingredient
  useEffect(() => {
    const slug = decodeURIComponent(hash.slice(1));
    const found = INGREDIENTS.some((i) => i.slug === slug);
    if (found) setFilter("all");
    setOpenSlug(found ? slug : null);
  }, [hash, key]);

  // keep the router's own history state, only the address changes
  const setUrl = (url) => window.history.replaceState(window.history.state, "", url);
  const go = useCallback((slug) => { setOpenSlug(slug); setUrl(`#${slug}`); }, []);
  const open = (slug) => { opener.current = document.activeElement; go(slug); };
  const close = useCallback(() => {
    setOpenSlug(null);
    setUrl(window.location.pathname + window.location.search);
    (opener.current || title.current)?.focus({ preventScroll: true });
    opener.current = null;
  }, []);

  const isShown = (i) => filter === "all" || i.evidence === filter;
  const count = ROWS.filter(isShown).length;
  // the four lead ingredients have no row here, but stepping through "all" includes them
  const panelList = useMemo(() => (filter === "all" ? [...FEATURED, ...ROWS] : ROWS.filter((i) => i.evidence === filter)), [filter]);

  // the hairlines of each group draw in from the left, once
  useGSAP(() => {
    if (prefersReduced()) return;
    gsap.utils.toArray(".ing-group__list").forEach((list) => {
      gsap.from(list.querySelectorAll(".ing-rule"), {
        scaleX: 0, duration: 1.1, stagger: 0.06, ease: "power3.inOut",
        scrollTrigger: { trigger: list, start: "top 85%", once: true }
      });
    });
  }, { scope: page });

  let tone = 0; // mist and sage keep alternating when a filter hides a group

  return (
    <div ref={page}>
      <header className="masthead ing-head">
        <h1 ref={title} className="display" tabIndex={-1}>{capital(inWords(ROWS.length))} more.</h1>
        <p className="lead">{LEAD_NAMES} <Link className="link" to={{ pathname: "/", hash: "#blend" }}>lead the blend</Link>. These work alongside them, in a recipe of {TOTAL} natural ingredients. Each one says how well it has really been studied.</p>
      </header>

      <div className="ing-tools">
        <div className="ing-filters" role="group" aria-label="Filter by evidence">
          <button type="button" className="ing-filter" aria-pressed={filter === "all"} onClick={() => setFilter("all")}>All {ROWS.length}</button>
          {FILTERS.map(([k, n]) => (
            <button key={k} type="button" className="ing-filter" title={EVIDENCE[k].hint} aria-pressed={filter === k} onClick={() => setFilter(k)}>
              <Evidence level={k} /><span>, {n}</span>
            </button>
          ))}
        </div>
        <p className="ing-tools__hint">Open any row for its benefits and sources.</p>
        <p className="ing-sr" role="status">Showing {count} of {ROWS.length} ingredients</p>
      </div>

      {SECTIONS.map((g) => {
        const on = g.rows.some(isShown);
        const sage = on && tone++ % 2 === 1;
        return (
          <section key={g.id} className={`ing-fold ing-group ${on ? "" : "is-off"} ${sage ? "ing-group--sage" : ""}`} aria-labelledby={`ing-${g.id}`}>
            <div className="ing-fold__in">
              <div className="ing-group__grid">
                <div className="ing-group__side">
                  <h2 className="ing-group__title" id={`ing-${g.id}`}>{g.title}</h2>
                  <img className={`ing-group__photo ${g.wide ? "ing-group__photo--wide" : ""}`} src={g.image} alt="" loading="lazy" decoding="async" />
                </div>
                <div className="ing-group__list">
                  <span className="ing-rule" aria-hidden="true" />
                  <ul>{g.rows.map((i) => <Row key={i.slug} ing={i} shown={isShown(i)} onOpen={open} />)}</ul>
                </div>
              </div>
            </div>
          </section>
        );
      })}

      <section className="ing-secret" id="secret">
        <h2 className="h1">{SECRET.title}</h2>
        <p className="lead">{SECRET.text}</p>
      </section>

      <section className="ing-note" aria-label="About this research">
        <p>Research here is on the individual ingredients, not on Emblic Plus as a finished product. Many studies are small, or use animals or lab cells. Patch-test before first use, and see a doctor for sudden or severe hair loss.</p>
        <Link to="/shop" className="btn">Shop the oil</Link>
      </section>

      <IngredientPanel list={panelList} slug={openSlug} onClose={close} onGo={go} />
    </div>
  );
}
