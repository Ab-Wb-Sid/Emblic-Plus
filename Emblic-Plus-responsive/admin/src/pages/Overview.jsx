import { Link } from "react-router-dom";
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { api, money } from "../api.js";
import { Card, Err, PageHead, useLoad } from "../components/ui.jsx";

const Stat = ({ icon, label, value, sub }) => (
  <div className="stat"><i className={`fa-solid ${icon}`} /><div><span>{label}</span><strong>{value}</strong>{sub && <small>{sub}</small>}</div></div>
);

export default function Overview() {
  const { data: s, error, loading } = useLoad(() => api.get("/stats"));
  if (loading) return <p className="muted">Loading…</p>;
  if (error) return <Err>{error}</Err>;

  const chart = s.dailyRevenue.map((d) => ({ ...d, label: new Date(d.date + "T00:00:00").toLocaleDateString("en-PK", { day: "numeric", month: "short" }) }));
  return (
    <>
      <PageHead title="Overview" />
      <div className="stats">
        <Stat icon="fa-sun" label="Today" value={money(s.today.revenue)} sub={`${s.today.orders} order${s.today.orders === 1 ? "" : "s"}`} />
        <Stat icon="fa-calendar-week" label="Last 7 days" value={money(s.week.revenue)} sub={`${s.week.orders} orders`} />
        <Stat icon="fa-calendar" label="Last 30 days" value={money(s.month.revenue)} sub={`${s.month.orders} orders`} />
        <Stat icon="fa-hourglass-half" label="Pending orders" value={s.pendingOrders} sub={`${s.totalOrders} total · ${s.totalCustomers} customers`} />
      </div>

      <div className="grid2">
        <Card title="Revenue — last 14 days">
          <div style={{ height: 260 }}>
            <ResponsiveContainer>
              <BarChart data={chart} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} />
                <XAxis dataKey="label" tick={{ fontSize: 11 }} interval={1} />
                <YAxis tick={{ fontSize: 11 }} width={48} />
                <Tooltip formatter={(v, n) => (n === "revenue" ? money(v) : v)} />
                <Bar dataKey="revenue" fill="#1d5a3a" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>

        <Card title="Order status">
          {Object.keys(s.statusCounts).length === 0 ? <p className="muted">No orders yet.</p> : (
            <ul className="plain">{Object.entries(s.statusCounts).map(([k, v]) => <li key={k}><Link to={`/orders?status=${k}`}><span className={`status status--${k}`}>{k}</span></Link><strong>{v}</strong></li>)}</ul>
          )}
        </Card>

        <Card title="Top products (units sold)">
          {s.topProducts.length === 0 ? <p className="muted">No sales yet.</p> : (
            <ul className="plain">{s.topProducts.map((p) => <li key={p.slug}><span>{p.name}</span><strong>{p.qty}</strong></li>)}</ul>
          )}
        </Card>

        <Card title={`Low stock (≤ ${s.lowStockThreshold})`}>
          {s.lowStock.length === 0 ? <p className="muted">All products are well stocked.</p> : (
            <ul className="plain">{s.lowStock.map((p) => <li key={p.slug}><span>{p.name}{!p.isActive && <em className="muted"> (hidden)</em>}</span><strong className={p.stock === 0 ? "danger" : "warn"}>{p.stock === 0 ? "Out" : p.stock}</strong></li>)}</ul>
          )}
        </Card>
      </div>
    </>
  );
}
