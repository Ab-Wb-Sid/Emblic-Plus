import { useState } from "react";
import { Link, useParams, useSearchParams } from "react-router-dom";
import { api, fmt, fmtDay, money, imgSrc } from "../api.js";
import { Card, Err, PageHead, Pager, Status, useLoad } from "../components/ui.jsx";

const STATUSES = ["pending", "confirmed", "shipped", "delivered", "cancelled"];

export function Orders() {
  const [sp, setSp] = useSearchParams();
  const [q, setQ] = useState(sp.get("q") || "");
  const p = Object.fromEntries(sp);
  const page = Number(p.page) || 1;
  const qs = new URLSearchParams({ ...p, page }).toString();
  const { data, error, loading } = useLoad(() => api.get(`/orders?${qs}`), [qs]);

  const setParam = (k, v) => { const n = { ...p, page: 1 }; v ? (n[k] = v) : delete n[k]; setSp(n); };

  return (
    <>
      <PageHead title="Orders" />
      <Card>
        <div className="filters">
          <form onSubmit={(e) => { e.preventDefault(); setParam("q", q.trim()); }}>
            <input type="search" aria-label="Search orders" placeholder="Order number, name, phone" value={q} onChange={(e) => setQ(e.target.value)} />
          </form>
          <select aria-label="Order status" value={p.status || ""} onChange={(e) => setParam("status", e.target.value)}>
            <option value="">All statuses</option>{STATUSES.map((s) => <option key={s}>{s}</option>)}
          </select>
          <select aria-label="Payment" value={p.payment || ""} onChange={(e) => setParam("payment", e.target.value)}>
            <option value="">Any payment</option><option value="pending">Unpaid</option><option value="paid">Paid</option>
          </select>
          <label className="inline">From<input type="date" value={p.from || ""} onChange={(e) => setParam("from", e.target.value)} /></label>
          <label className="inline">To<input type="date" value={p.to || ""} onChange={(e) => setParam("to", e.target.value)} /></label>
        </div>
        <Err>{error}</Err>
        <div className="tablewrap">
          <table className="rows">
            <thead><tr><th>Order</th><th>Date</th><th>Customer</th><th>City</th><th>Total</th><th>Payment</th><th>Status</th></tr></thead>
            <tbody>
              {data?.orders.map((o) => (
                <tr key={o.id}>
                  <td><Link to={`/orders/${o.id}`}><strong>{o.orderNumber}</strong></Link></td>
                  <td data-l="Date">{fmtDay(o.createdAt)}</td>
                  <td data-l="Customer">{o.customer.firstName} {o.customer.lastName}<br /><small className="muted">{o.customer.phone}</small></td>
                  <td data-l="City">{o.shipping.city}</td>
                  <td data-l="Total">{money(o.total)}</td>
                  <td data-l="Payment">{o.paymentMethod === "cod" ? "COD" : "Transfer"}, {o.paymentStatus === "paid" ? "paid" : "unpaid"}</td>
                  <td data-l="Status"><Status s={o.status} /></td>
                </tr>
              ))}
              {!loading && data?.orders.length === 0 && <tr><td colSpan="7" className="muted center">No orders match.</td></tr>}
            </tbody>
          </table>
        </div>
        {data && <Pager page={data.page} pages={data.pages} onPage={(n) => setSp({ ...p, page: n })} />}
      </Card>
    </>
  );
}

export function OrderDetail() {
  const { id } = useParams();
  const { data, error, reload } = useLoad(() => api.get(`/orders/${id}`), [id]);
  const [note, setNote] = useState("");
  const [msg, setMsg] = useState("");
  const o = data?.order;

  const update = async (body) => {
    setMsg("");
    try { await api.patch(`/orders/${id}`, { ...body, note }); setNote(""); reload(); }
    catch (e) { setMsg(e.message); }
  };

  if (error) return <Err>{error}</Err>;
  if (!o) return <p className="muted">Loading…</p>;
  const cancelled = o.status === "cancelled";
  const next = STATUSES[STATUSES.indexOf(o.status) + 1]; // the usual next step gets the solid button

  return (
    <>
      <PageHead title={`Order ${o.orderNumber}`}>
        <button className="btn btn--ghost" onClick={() => window.print()}>Print invoice</button>
        <Link to="/orders" className="btn btn--ghost">All orders</Link>
      </PageHead>

      <div className="grid2 no-print">
        <Card title="Update status">
          <p className="now"><Status s={o.status} /><span className="muted">Payment {o.paymentStatus}</span></p>
          {cancelled ? <p className="muted">Cancelled orders can't be changed. Stock was returned.</p> : (
            <>
              <input aria-label="Note" placeholder="Optional note, e.g. courier tracking number" value={note} onChange={(e) => setNote(e.target.value)} />
              <div className="btnrow">
                {STATUSES.filter((s) => s !== o.status).map((s) => (
                  <button key={s} className={`btn ${s === "cancelled" ? "btn--danger" : s === next ? "" : "btn--ghost"}`}
                    onClick={() => (s !== "cancelled" || window.confirm("Cancel this order and return stock?")) && update({ status: s })}>Mark {s}</button>
                ))}
              </div>
              <button className="btn btn--ghost" onClick={() => update({ paymentStatus: o.paymentStatus === "paid" ? "pending" : "paid" })}>
                Mark payment {o.paymentStatus === "paid" ? "unpaid" : "paid"}
              </button>
            </>
          )}
          <Err>{msg}</Err>
        </Card>
        <Card title="History">
          <ol className="history">{o.statusHistory.map((h, i) => <li key={i}><Status s={h.status} /> <small className="muted">{fmt(h.at)}{h.note ? `, ${h.note}` : ""}</small></li>)}</ol>
        </Card>
      </div>

      <Card className="invoice">
        <div className="invoice__head">
          <div><div className="brand--inv">Emblic Plus</div><small>Invoice / packing slip</small></div>
          <div className="right"><strong>{o.orderNumber}</strong><br /><small>{fmt(o.createdAt)}</small></div>
        </div>
        <div className="invoice__cols">
          <div><h3>Ship to</h3><p>{o.customer.firstName} {o.customer.lastName}<br />{o.shipping.address}<br />{o.shipping.city} {o.shipping.postal}<br />{o.customer.phone}{o.customer.email && <><br />{o.customer.email}</>}</p>{o.shipping.notes && <p><em>Note: {o.shipping.notes}</em></p>}</div>
          <div><h3>Payment</h3><p>{o.paymentMethod === "cod" ? "Cash on delivery" : "Bank / wallet transfer"}<br />Status: {o.paymentStatus}</p></div>
        </div>
        <table>
          <thead><tr><th></th><th>Item</th><th>Price</th><th>Qty</th><th className="right">Total</th></tr></thead>
          <tbody>{o.items.map((i) => (
            <tr key={i.slug}><td><img className="thumb" src={imgSrc(i.image)} alt="" /></td><td>{i.name}<br /><small className="muted">{i.size}</small></td><td>{money(i.price)}</td><td>{i.qty}</td><td className="right">{money(i.price * i.qty)}</td></tr>
          ))}</tbody>
        </table>
        <div className="totals">
          <div><span>Subtotal</span><span>{money(o.subtotal)}</span></div>
          {o.discount > 0 && <div><span>Discount ({o.couponCode})</span><span>− {money(o.discount)}</span></div>}
          <div><span>Shipping</span><span>{o.shippingFee ? money(o.shippingFee) : "Free"}</span></div>
          <div className="grand"><span>Total{o.paymentMethod === "cod" && o.paymentStatus !== "paid" ? " to collect" : ""}</span><span>{money(o.total)}</span></div>
        </div>
      </Card>
    </>
  );
}
