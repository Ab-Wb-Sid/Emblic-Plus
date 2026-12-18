import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import ProductCard, { ProductSkeletons } from "../components/ProductCard.jsx";
import { api } from "../api.js";
import { useShop } from "../context/ShopContext.jsx";
import { money, useSeo } from "../utils.js";

const CATS = [["all", "All"], ["single", "Single"], ["bundle", "Bundles"], ["gift", "Gift Sets"]];

export default function Shop() {
  useSeo("Shop", "Amla hair oil in singles, bundles and gift sets. Free shipping on larger orders across Pakistan.");
  const { settings } = useShop();
  const [params, setParams] = useSearchParams();
  const cat = params.get("cat") || "all";
  const [sort, setSort] = useState("featured");
  const [data, setData] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    setData(null); setError("");
    api.get(`/products?sort=${sort}${cat !== "all" ? `&category=${cat}` : ""}`).then(setData).catch((e) => setError(e.message));
  }, [cat, sort]);

  return (
    <>
      <section className="page-hero">
        <div className="container">
          <p className="eyebrow">Shop</p>
          <h1 className="section-title">Pure Care, Bottled</h1>
          <p className="muted">Amla hair oil in singles, bundles and gift sets. Free shipping over {money(settings.freeShippingAt)}.</p>
        </div>
      </section>
      <section className="shop">
        <div className="container">
          <div className="toolbar">
            <div className="chips">
              {CATS.map(([v, label]) => (
                <button key={v} className={`chip ${cat === v ? "active" : ""}`} onClick={() => setParams(v === "all" ? {} : { cat: v })}>{label}</button>
              ))}
            </div>
            <div className="toolbar__right">
              <span className="muted small">{data ? `${data.total} product${data.total === 1 ? "" : "s"}` : ""}</span>
              <select value={sort} onChange={(e) => setSort(e.target.value)} aria-label="Sort products">
                <option value="featured">Featured</option>
                <option value="low">Price: low to high</option>
                <option value="high">Price: high to low</option>
                <option value="rating">Top rated</option>
              </select>
            </div>
          </div>
          {error && <p className="form-error">{error}</p>}
          <div className="grid-products">
            {data ? data.items.map((p) => <ProductCard key={p.slug} p={p} />) : !error && <ProductSkeletons />}
          </div>
          {data && data.items.length === 0 && <div className="empty"><p>No products in this category yet.</p></div>}
        </div>
      </section>
    </>
  );
}
