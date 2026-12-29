import { Link } from "react-router-dom";
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { api, money } from "../api.js";
import { Card, Err, PageHead, Status, useLoad } from "../components/ui.jsx";

const orders = (n) => `${n} order${n === 1 ? "" : "s"}`;
const short = (v) => (v >= 1000 ? `${v / 1000}k` : v);

const Stat = ({ label, value, sub, tone = "", to }) => {
  const Tag = to ? Link : "div";
  return <Tag to={to} className={`stat ${tone}`}><span>{label}</span><strong>{value}</strong><small>{sub}</small></Tag>;
};

function DayTip({ active, payload }) {
  if (!active || !payload?.length) return null;
  const d = payload[0].payload;
  return <div className="tip"><strong>{money(d.revenue)}</strong><span>{d.label}, {orders(d.orders)}</span></div>;
}

export default function Overview() {
  const { data: s, error, loading } = useLoad(() => api.get("/stats"));
  if (loading) return <p className="muted">Loading…</p>;
  if (error) return <Err>{error}</Err>;

  const chart = s.dailyRevenue.map((d) => ({ ...d, label: new Date(d.date + "T00:00:00").toLocaleDateString("en-PK", { day: "numeric", month: "short" }) }));
  return (
    <>
      <PageHead title="Overview">{s.paymentsToCheck > 0 && <Link className="btn" to="/orders?payment=review">{s.paymentsToCheck} payment{s.paymentsToCheck === 1 ? "" : "s"} to check</Link>}</PageHead>
      <div className="stats">
        <Stat label="Pending orders" value={s.pendingOrders} sub={`${s.totalOrders} orders in total, ${s.totalCustomers} customers`} tone="stat--lime" to="/orders?status=pending" />
        <Stat label="Today" value={money(s.today.revenue)} sub={orders(s.today.orders)} />
        <Stat label="Last 7 days" value={money(s.week.revenue)} sub={orders(s.week.orders)} />
        <Stat label="Last 30 days" value={money(s.month.revenue)} sub={orders(s.month.orders)} tone="stat--sage" />
      </div>

      <Card title="Revenue, last 14 days">
        <div className="chart" role="img" aria-label={`Revenue per day. ${chart.filter((d) => d.revenue).map((d) => `${d.label}: ${money(d.revenue)}`).join(", ") || "No sales yet"}.`}>
          <ResponsiveContainer>
            <BarChart data={chart} margin={{ top: 8, right: 0, left: 0, bottom: 0 }}>
              <CartesianGrid vertical={false} stroke="#0c3b27" strokeOpacity={0.14} />
              <XAxis dataKey="label" tick={{ fontSize: 14, fill: "#3f6050" }} tickLine={false} axisLine={{ stroke: "#0c3b27" }} interval="preserveStartEnd" minTickGap={18} />
              <YAxis tick={{ fontSize: 14, fill: "#3f6050" }} tickLine={false} axisLine={false} width={44} tickFormatter={short} />
              <Tooltip content={<DayTip />} cursor={{ fill: "#c3d3c8", fillOpacity: 0.5 }} isAnimationActive={false} />
              <Bar dataKey="revenue" fill="#0c3b27" maxBarSize={44} isAnimationActive={false} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </Card>

      <div className="grid3">
        <Card title="Orders by status">
          {Object.keys(s.statusCounts).length === 0 ? <p className="muted">No orders yet.</p> : (
            <ul className="plain">{["pending", "confirmed", "shipped", "delivered", "cancelled"].filter((k) => s.statusCounts[k]).map((k) => <li key={k}><Link to={`/orders?status=${k}`}><Status s={k} /></Link><strong>{s.statusCounts[k]}</strong></li>)}</ul>
          )}
        </Card>
        <Card title="Units sold">
          {s.topProducts.length === 0 ? <p className="muted">No sales yet.</p> : (
            <ul className="plain">{s.topProducts.map((p) => <li key={p.slug}><span>{p.name}</span><strong>{p.qty}</strong></li>)}</ul>
          )}
        </Card>
        <Card title="Low stock">
          <p className="muted">Products with {s.lowStockThreshold} or fewer left.</p>
          {s.lowStock.length === 0 ? <p>Everything is well stocked.</p> : (
            <ul className="plain">{s.lowStock.map((p) => <li key={p.slug}><span>{p.name}{!p.isActive && <span className="muted"> (hidden)</span>}</span><strong className="danger">{p.stock === 0 ? "Sold out" : `${p.stock} left`}</strong></li>)}</ul>
          )}
        </Card>
      </div>
    </>
  );
}
