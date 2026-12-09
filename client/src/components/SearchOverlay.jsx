import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { useShop } from "../context/ShopContext.jsx";
import { api } from "../api.js";
import { money, imgSrc } from "../utils.js";

export default function SearchOverlay() {
  const { searchOpen, closeSearch } = useShop();
  const [q, setQ] = useState("");
  const [hits, setHits] = useState([]);
  const input = useRef();

  useEffect(() => { if (searchOpen) input.current?.focus(); else setQ(""); }, [searchOpen]);

  useEffect(() => {
    if (!searchOpen) return;
    const t = setTimeout(() => api.get(`/products?limit=8&q=${encodeURIComponent(q)}`).then((r) => setHits(r.items)).catch(() => setHits([])), 200);
    return () => clearTimeout(t);
  }, [q, searchOpen]);

  if (!searchOpen) return null;
  return (
    <div className="search" onClick={(e) => e.target === e.currentTarget && closeSearch()}>
      <div className="search__box">
        <div className="search__field">
          <i className="fa-solid fa-magnifying-glass" />
          <input ref={input} type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search products…" autoComplete="off" />
          <button className="icon-btn" onClick={closeSearch} aria-label="Close search"><i className="fa-solid fa-xmark" /></button>
        </div>
        <div className="search__results">
          {hits.length ? hits.map((p) => (
            <Link key={p.slug} to={`/product/${p.slug}`} className="search__hit" onClick={closeSearch}>
              <img src={imgSrc(p.image)} alt="" /><span><strong>{p.name}</strong><small>{p.size}</small></span><em>{money(p.price)}</em>
            </Link>
          )) : <p className="muted small">No products match “{q}”.</p>}
        </div>
      </div>
    </div>
  );
}
