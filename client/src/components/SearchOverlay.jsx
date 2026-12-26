import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { useShop } from "../context/ShopContext.jsx";
import { usePanelFocus } from "./CartDrawer.jsx";
import { plainName } from "./ProductCard.jsx";
import Bottles from "./Bottles.jsx";
import Icon from "./Icon.jsx";
import { api } from "../api.js";
import { money } from "../utils.js";
import { useScrollLock } from "../lib/motion.js";

export default function SearchOverlay() {
  const { searchOpen, closeSearch } = useShop();
  const [q, setQ] = useState("");
  const [hits, setHits] = useState(null);
  const input = useRef(null);
  const panel = useRef(null);
  useScrollLock(searchOpen);
  usePanelFocus(searchOpen, panel, input);

  useEffect(() => { if (!searchOpen) setQ(""); }, [searchOpen]);

  useEffect(() => {
    if (!searchOpen) return;
    let live = true;
    const t = setTimeout(() => api.get(`/products?limit=8&q=${encodeURIComponent(q)}`).then((r) => live && setHits(r.items)).catch(() => live && setHits([])), 200);
    return () => { live = false; clearTimeout(t); };
  }, [q, searchOpen]);

  return (
    <>
      <div className={`scrim ${searchOpen ? "is-open" : ""}`} onClick={closeSearch} />
      <div ref={panel} className={`search ${searchOpen ? "is-open" : ""}`} role="dialog" aria-modal="true" aria-label="Search" inert={searchOpen ? undefined : ""} data-lenis-prevent>
        <div className="search__field">
          <input ref={input} type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search products" aria-label="Search products" autoComplete="off" />
          <button className="panel-close" onClick={closeSearch} aria-label="Close search"><Icon name="close" size={22} /></button>
        </div>
        <div className="search__results" aria-live="polite">
          {hits?.length > 0 && (
            <ul>
              {hits.map((p) => (
                <li key={p.slug}>
                  <Link to={`/product/${p.slug}`} className="search__hit" onClick={closeSearch}>
                    <span className="mini__img"><Bottles image={p.image} /></span>
                    <span className="search__name">{plainName(p.name)}</span>
                    <span className="search__size">{p.size}</span>
                    <span className="search__price">{money(p.price)}</span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
          {hits?.length === 0 && <p className="search__none">{q ? `No products match “${q}”.` : "No products to show."}</p>}
        </div>
      </div>
    </>
  );
}
