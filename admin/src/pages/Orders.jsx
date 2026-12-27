import { useState } from "react";
import { Link, useParams, useSearchParams } from "react-router-dom";
import { api, fmt, fmtDay, money, imgSrc } from "../api.js";
import PaymentCard from "../components/PaymentCard.jsx";
import { Card, Err, Icon, PageHead, Pager, Status, useLoad } from "../components/ui.jsx";

const STATUSES = ["pending", "confirmed", "shipped", "delivered", "cancelled"];
const STEPS = STATUSES.slice(0, 4);
const nextStep = (status) => (status === "cancelled" ? undefined : STEPS[STEPS.indexOf(status) + 1]);

const ICONS = {
  pending: "M12 7v5l3 2M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0Z",
  confirmed: "M5 12.5l4.5 4.5L19 7.5",
  shipped: "M2 6h12v11H2zM14 10h4l4 4v3h-8M9 18a2 2 0 1 1-4 0 2 2 0 0 1 4 0M20 18a2 2 0 1 1-4 0 2 2 0 0 1 4 0",
  delivered: "M12 3l8 4.5v9L12 21l-8-4.5v-9zM4 7.5l8 4.5 8-4.5M12 12v9",
  cancelled: "M6 6l12 12M18 6L6 18",
  payment: "M12 16V4M7 9l5-5 5 5M4 16v4h16v-4",
  search: "M20 20l-4.2-4.2M18 11a7 7 0 1 1-14 0 7 7 0 0 1 14 0Z",
  view: "M2 12s3.6-6.5 10-6.5S22 12 22 12s-3.6 6.5-10 6.5S2 12 2 12ZM15 12a3 3 0 1 1-6 0 3 3 0 0 1 6 0Z",
  print: "M7 8V3h10v5M7 17H4V8h16v9h-3M7 14h10v7H7z",
  back: "M19 12H5M11 6l-6 6 6 6",
};

/** The one thing to do next with an order, right in the list. */
function NextStep({ order: o, onMoved, onError }) {
  const [busy, setBusy] = useState(false);
  const next = nextStep(o.status);
  if (!next) return null;
  if (o.proof?.status === "review") return <Link className="btn btn--sm btn--soft" to={`/orders/${o.id}`}><Icon d={ICONS.search} />Check payment</Link>;
  if (next === "confirmed" && o.paymentMethod === "bank" && o.paymentStatus !== "paid") return <Link className="btn btn--sm btn--soft" to={`/orders/${o.id}`}><Icon d={ICONS.payment} />Add payment</Link>;
  const move = async () => {
    if (!window.confirm(`Move ${o.orderNumber} to ${next}? The customer will see this${next === "shipped" && o.customer.email ? " and get an email" : ""}.`)) return;
    setBusy(true); onError("");
    try { await api.patch(`/orders/${o.id}`, { status: next }); onMoved(); } catch (e) { onError(`${o.orderNumber}: ${e.message}`); } finally { setBusy(false); }
  };
  return <button className="btn btn--sm btn--soft" onClick={move} disabled={busy}><Icon d={ICONS[next]} />{busy ? "Moving…" : `Move to ${next}`}</button>;
}

function Steps({ status }) {
  const at = STEPS.indexOf(status);
  return <ol className="track">{STEPS.map((s, i) => <li key={s} className={i < at ? "is-done" : i === at ? "is-now" : ""} aria-current={i === at ? "step" : undefined}>{s}</li>)}</ol>;
}

export function Orders() {
  const [sp, setSp] = useSearchParams();
  const [q, setQ] = useState(sp.get("q") || "");
  const p = Object.fromEntries(sp);
  const page = Number(p.page) || 1;
  const qs = new URLSearchParams({ ...p, page }).toString();
  const { data, error, loading, reload } = useLoad(() => api.get(`/orders?${qs}`), [qs]);
  const [moveError, setMoveError] = useState("");

  const setParam = (k, v) => { const n = { ...p, page: 1 }; v ? (n[k] = v) : delete n[k]; setSp(n); };

  // "Payments to check" sits in the same row as the statuses, so only one of them is on at a time
  const tab = p.payment === "review" ? "review" : p.status || "";
  const setTab = (t) => {
    const { status, payment, ...n } = p;
    setSp({ ...n, page: 1, ...(t === "review" ? { payment: t } : { ...(t && { status: t }), ...(payment && payment !== "review" && { payment }) }) });
  };

  return (
    <>
      <PageHead title="Orders" />
      <Card>
        <div className="filters" role="group" aria-label="Order status">
          {["", ...STATUSES].map((s) => <button key={s} className={`pill cap ${tab === s ? "is-active" : ""}`} aria-pressed={tab === s} onClick={() => setTab(s)}>{s || "All orders"}</button>)}
          <button className={`pill ${tab === "review" ? "is-active" : ""}`} aria-pressed={tab === "review"} onClick={() => setTab("review")}>Payments to check</button>
        </div>
        <div className="filters">
          <form onSubmit={(e) => { e.preventDefault(); setParam("q", q.trim()); }}>
            <input type="search" aria-label="Search orders" placeholder="Order number, name, phone" value={q} onChange={(e) => setQ(e.target.value)} />
          </form>
          <select aria-label="Payment" value={p.payment || ""} onChange={(e) => setParam("payment", e.target.value)}>
            <option value="">Any payment</option><option value="pending">Unpaid</option><option value="paid">Paid</option><option value="review">To check</option>
          </select>
          <label className="inline">From<input type="date" value={p.from || ""} onChange={(e) => setParam("from", e.target.value)} /></label>
          <label className="inline">To<input type="date" value={p.to || ""} onChange={(e) => setParam("to", e.target.value)} /></label>
        </div>
        <Err>{error || moveError}</Err>
        <div className="tablewrap">
          <table className="orders-table rows">
            <thead><tr><th>Order</th><th>Date</th><th>Customer</th><th>City</th><th>Total</th><th>Payment</th><th>Status</th><th>Next step</th></tr></thead>
            <tbody>
              {data?.orders.map((o) => (
                <tr key={o.id}>
                  <td><Link to={`/orders/${o.id}`}><strong>{o.orderNumber}</strong></Link></td>
                  <td data-l="Date">{fmtDay(o.createdAt)}</td>
                  <td data-l="Customer">{o.customer.firstName} {o.customer.lastName}<br /><small className="muted">{o.customer.phone}</small></td>
                  <td data-l="City">{o.shipping.city}</td>
                  <td data-l="Total">{money(o.total)}</td>
                  <td data-l="Payment">{o.paymentMethod === "cod" ? "COD" : "Transfer"}, {o.paymentStatus === "paid" ? "paid" : o.proof?.status === "review" ? "to check" : o.proof?.status === "rejected" ? "rejected" : "unpaid"}</td>
                  <td data-l="Status"><Status s={o.status} /></td>
                  <td className="acts acts--order"><NextStep order={o} onMoved={reload} onError={setMoveError} /><Link className="iconbtn" to={`/orders/${o.id}`} aria-label={`Open ${o.orderNumber}`} title="Open order"><Icon d={ICONS.view} /></Link></td>
                </tr>
              ))}
              {!loading && data?.orders.length === 0 && <tr><td colSpan="8" className="muted center">No orders match.</td></tr>}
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
  const next = nextStep(o.status); // gets the tinted button

  return (
    <>
      <PageHead title={`Order ${o.orderNumber}`}>
        <button className="btn btn--ghost" onClick={() => window.print()}><Icon d={ICONS.print} />Print invoice</button>
        <Link to="/orders" className="btn btn--ghost"><Icon d={ICONS.back} />All orders</Link>
      </PageHead>

      <div className="grid2 no-print">
        <div>
        <Card title="Move this order">
          {cancelled ? <><p className="now"><Status s={o.status} /></p><p className="muted">Cancelled orders can't be changed. Stock was returned.</p></> : (
            <>
              <Steps status={o.status} />
              <p className="muted hintline">The customer sees this in their account and on Track order.</p>
              <input aria-label="Note for the customer" maxLength="200" placeholder="Note the customer will see, e.g. TCS tracking number" value={note} onChange={(e) => setNote(e.target.value)} />
              <div className="btnrow">
                {[...new Set([next, ...STATUSES])].filter((s) => s && s !== o.status).map((s) => (
                  <button key={s} className={`btn ${s === "cancelled" ? "btn--danger" : s === next ? "btn--soft" : "btn--ghost"}`}
                    onClick={() => (s !== "cancelled" || window.confirm("Cancel this order and return stock?")) && update({ status: s })}><Icon d={ICONS[s]} />{s === "cancelled" ? "Cancel order" : `Move to ${s}`}</button>
                ))}
              </div>
            </>
          )}
          <Err>{msg}</Err>
        </Card>
        <Card title="History">
          <ol className="history">{o.statusHistory.map((h, i) => <li key={i}><Status s={h.status} /> <small className="muted">{fmt(h.at)}{h.note ? `, ${h.note}` : ""}</small></li>)}</ol>
        </Card>
        </div>
        <PaymentCard order={o} onChange={reload} />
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
