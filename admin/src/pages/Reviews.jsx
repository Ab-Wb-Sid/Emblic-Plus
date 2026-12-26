import { useState } from "react";
import { api, fmtDay } from "../api.js";
import { Card, Err, PageHead, Status, useLoad } from "../components/ui.jsx";

const stars = (n) => "★".repeat(n) + "☆".repeat(5 - n);

export default function Reviews() {
  const [status, setStatus] = useState("pending");
  const { data, error, reload } = useLoad(() => api.get(`/reviews?status=${status}`), [status]);
  const set = async (r, s) => { await api.patch(`/reviews/${r._id}`, { status: s }); reload(); };
  const del = async (r) => { if (window.confirm("Delete this review?")) { await api.del(`/reviews/${r._id}`); reload(); } };

  return (
    <>
      <PageHead title="Reviews">
        {[["pending", "Waiting"], ["approved", "Approved"], ["rejected", "Rejected"]].map(([k, label]) => (
          <button key={k} className={`pill ${status === k ? "is-active" : ""}`} aria-pressed={status === k} onClick={() => setStatus(k)}>{label}</button>
        ))}
      </PageHead>
      <Err>{error}</Err>
      {data?.reviews.length === 0 && <Card><p className="muted">No {status === "pending" ? "waiting" : status} reviews.</p></Card>}
      {data?.reviews.map((r) => (
        <Card key={r._id} className="review">
          <div className="review__top"><strong role="img" aria-label={`${r.rating} out of 5 stars`}>{stars(r.rating)}</strong><span>{r.product?.name || "Deleted product"}</span><Status s={r.status === "approved" ? "delivered" : r.status === "rejected" ? "cancelled" : "pending"} label={r.status} /></div>
          <p>{r.comment || <em className="muted">No comment</em>}</p>
          <small className="muted">{r.name}, {fmtDay(r.createdAt)}</small>
          <div className="btnrow">
            {r.status !== "approved" && <button className="btn btn--sm" onClick={() => set(r, "approved")}>Approve</button>}
            {r.status !== "rejected" && <button className="btn btn--ghost btn--sm" onClick={() => set(r, "rejected")}>Reject</button>}
            <button className="btn btn--danger btn--sm" onClick={() => del(r)}>Delete</button>
          </div>
        </Card>
      ))}
    </>
  );
}
