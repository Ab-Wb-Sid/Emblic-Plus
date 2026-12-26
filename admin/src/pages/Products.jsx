import { useEffect, useRef, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { api, imgSrc, money } from "../api.js";
import { Card, Err, PageHead, useLoad } from "../components/ui.jsx";

export function Products() {
  const { data, error, reload } = useLoad(() => api.get("/products"));
  const toggle = async (p) => { const { _id, ...rest } = p; await api.put(`/products/${_id}`, { ...rest, isActive: !p.isActive }); reload(); };
  const del = async (p) => { if (window.confirm(`Delete "${p.name}"? Past orders keep their own copy of the item.`)) { await api.del(`/products/${p._id}`); reload(); } };

  return (
    <>
      <PageHead title="Products"><Link to="/products/new" className="btn">Add product</Link></PageHead>
      <Card>
        <Err>{error}</Err>
        <div className="tablewrap"><table className="rows rows--img">
          <thead><tr><th></th><th>Name</th><th>Category</th><th>Price</th><th>Stock</th><th>Visible</th><th></th></tr></thead>
          <tbody>{data?.products.map((p) => (
            <tr key={p._id}>
              <td><img className="thumb" src={imgSrc(p.images?.[0])} alt="" /></td>
              <td><Link to={`/products/${p._id}`}><strong>{p.name}</strong></Link><br /><small className="muted">{p.size}</small></td>
              <td data-l="Category" className="cap">{p.category}</td>
              <td data-l="Price">{money(p.price)}{p.oldPrice ? <><br /><small className="muted"><s>{money(p.oldPrice)}</s></small></> : null}</td>
              <td data-l="Stock" className={p.stock <= 5 ? "danger" : ""}>{p.stock === 0 ? "Sold out" : p.stock}</td>
              <td data-l="Visible"><label className="switch"><input type="checkbox" aria-label={`Show ${p.name} in the shop`} checked={p.isActive} onChange={() => toggle(p)} /><span /></label></td>
              <td className="acts"><Link to={`/products/${p._id}`} className="btn btn--ghost btn--sm">Edit</Link> <button className="btn btn--danger btn--sm" onClick={() => del(p)}>Delete</button></td>
            </tr>
          ))}</tbody>
        </table></div>
      </Card>
    </>
  );
}

const Icon = ({ d }) => <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={d} /></svg>;

const BLANK = { name: "", slug: "", size: "", category: "single", price: "", oldPrice: "", stock: 0, tag: "", short: "", description: "", detailsText: "", images: [], isActive: true, sortOrder: 0 };

export function ProductForm() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [f, setF] = useState(BLANK);
  const [errors, setErrors] = useState({});
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);
  const [uploading, setUploading] = useState(false);
  const file = useRef();

  useEffect(() => {
    if (!id) return;
    api.get(`/products/${id}`).then(({ product: p }) => setF({ ...BLANK, ...p, oldPrice: p.oldPrice ?? "", detailsText: (p.details || []).join("\n") })).catch((e) => setMsg(e.message));
  }, [id]);

  const set = (k) => (e) => setF((x) => ({ ...x, [k]: e.target.type === "checkbox" ? e.target.checked : e.target.value }));

  const upload = async (e) => {
    const files = [...e.target.files];
    if (!files.length) return;
    setUploading(true); setMsg("");
    try {
      const urls = [];
      for (const fl of files) urls.push((await api.upload(fl)).url);
      setF((x) => ({ ...x, images: [...x.images, ...urls] }));
    } catch (err) { setMsg(err.message); } finally { setUploading(false); file.current.value = ""; }
  };
  const move = (i, d) => setF((x) => { const a = [...x.images]; const j = i + d; if (j < 0 || j >= a.length) return x; [a[i], a[j]] = [a[j], a[i]]; return { ...x, images: a }; });

  const save = async (e) => {
    e.preventDefault(); setBusy(true); setErrors({}); setMsg("");
    const body = {
      name: f.name, slug: f.slug || undefined, size: f.size, category: f.category, price: f.price, oldPrice: f.oldPrice === "" ? null : f.oldPrice,
      stock: f.stock, tag: f.tag, short: f.short, description: f.description, images: f.images, isActive: f.isActive, sortOrder: f.sortOrder,
      details: f.detailsText.split("\n").map((s) => s.trim()).filter(Boolean)
    };
    try { id ? await api.put(`/products/${id}`, body) : await api.post("/products", body); navigate("/products"); }
    catch (err) { setErrors(err.errors || {}); setMsg(err.message); } finally { setBusy(false); }
  };

  const E = ({ k }) => (errors[k] ? <small className="err">{errors[k]}</small> : null);

  return (
    <>
      <PageHead title={id ? "Edit product" : "New product"}><Link to="/products" className="btn btn--ghost">All products</Link></PageHead>
      <form onSubmit={save} className="grid2">
        <Card title="Details">
          <label>Name<input value={f.name} onChange={set("name")} required /><E k="name" /></label>
          <div className="two"><label>Size / pack<input value={f.size} onChange={set("size")} placeholder="200ml" /></label>
            <label>Category<select value={f.category} onChange={set("category")}><option value="single">Single</option><option value="bundle">Bundle</option><option value="gift">Gift set</option></select></label></div>
          <label>URL slug <small className="muted">(leave empty to generate from the name)</small><input value={f.slug} onChange={set("slug")} /><E k="slug" /></label>
          <label>Short line<input value={f.short} onChange={set("short")} maxLength="200" /></label>
          <label>Description<textarea rows="4" value={f.description} onChange={set("description")} /></label>
          <label>Bullet points <small className="muted">(one per line)</small><textarea rows="4" value={f.detailsText} onChange={set("detailsText")} /></label>
        </Card>
        <div>
          <Card title="Price and stock">
            <div className="two"><label>Price (PKR)<input type="number" min="0" value={f.price} onChange={set("price")} required /><E k="price" /></label>
              <label>Old price <small className="muted">(strike-through)</small><input type="number" min="0" value={f.oldPrice} onChange={set("oldPrice")} /></label></div>
            <div className="two"><label>Stock<input type="number" min="0" value={f.stock} onChange={set("stock")} required /></label>
              <label>Badge text<input value={f.tag} onChange={set("tag")} placeholder="Bestseller" maxLength="30" /></label></div>
            <div className="two"><label>Sort order<input type="number" value={f.sortOrder} onChange={set("sortOrder")} /></label>
              <label className="check"><input type="checkbox" checked={f.isActive} onChange={set("isActive")} /> Visible in the shop</label></div>
          </Card>
          <Card title="Images">
            <div className="imgs">{f.images.map((src, i) => (
              <div key={src + i} className="imgs__item"><img src={imgSrc(src)} alt="" />
                <div><button type="button" onClick={() => move(i, -1)} aria-label="Move left"><Icon d="M15 5l-7 7 7 7" /></button><button type="button" onClick={() => move(i, 1)} aria-label="Move right"><Icon d="M9 5l7 7-7 7" /></button>
                  <button type="button" onClick={() => setF((x) => ({ ...x, images: x.images.filter((_, j) => j !== i) }))} aria-label="Remove image"><Icon d="M6 6l12 12M18 6L6 18" /></button></div>
                {i === 0 && <span className="imgs__main">Main</span>}</div>
            ))}</div>
            <input ref={file} type="file" accept="image/jpeg,image/png,image/webp" multiple onChange={upload} hidden />
            <button type="button" className="btn btn--ghost" onClick={() => file.current.click()} disabled={uploading}>{uploading ? "Uploading…" : "Upload images"}</button>
            <small className="muted hint">JPG, PNG or WebP, up to 4 MB each. The first image is the main one.</small>
          </Card>
          <Err>{msg}</Err>
          <button className="btn" disabled={busy}>{busy ? "Saving…" : "Save product"}</button>
        </div>
      </form>
    </>
  );
}
