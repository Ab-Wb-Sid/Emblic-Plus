import { useState } from "react";
import { api, fmtDay, money } from "../api.js";
import { Card, Err, PageHead, Pager, useLoad } from "../components/ui.jsx";

export default function Customers() {
  const [q, setQ] = useState("");
  const [term, setTerm] = useState("");
  const [page, setPage] = useState(1);
  const { data, error } = useLoad(() => api.get(`/customers?page=${page}&q=${encodeURIComponent(term)}`), [page, term]);
  return (
    <>
      <PageHead title="Customers" />
      <Card>
        <form className="filters" onSubmit={(e) => { e.preventDefault(); setPage(1); setTerm(q.trim()); }}>
          <input type="search" aria-label="Search customers" placeholder="Search name, email or phone" value={q} onChange={(e) => setQ(e.target.value)} />
        </form>
        <Err>{error}</Err>
        <p className="muted small">Customers with an account. Guest orders appear under Orders only.</p>
        <div className="tablewrap"><table className="rows">
          <thead><tr><th>Name</th><th>Email</th><th>Phone</th><th>Joined</th><th>Orders</th><th>Spent</th></tr></thead>
          <tbody>{data?.customers.map((c) => <tr key={c.id}><td><strong>{c.name}</strong></td><td data-l="Email">{c.email}</td><td data-l="Phone">{c.phone || "None"}</td><td data-l="Joined">{fmtDay(c.joinedAt)}</td><td data-l="Orders">{c.orders}</td><td data-l="Spent">{money(c.spent)}</td></tr>)}
            {data?.customers.length === 0 && <tr><td colSpan="6" className="muted center">No customers yet.</td></tr>}</tbody>
        </table></div>
        {data && <Pager page={data.page} pages={data.pages} onPage={setPage} />}
      </Card>
    </>
  );
}
