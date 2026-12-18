import { Link, Navigate, useLocation } from "react-router-dom";
import { OrderCard } from "../components/OrderBits.jsx";
import { money, useSeo } from "../utils.js";

export default function OrderDone() {
  useSeo("Order placed", undefined, { noindex: true });
  const { state } = useLocation();
  if (!state?.order) return <Navigate to="/track" replace />; // page was refreshed: the details are in "Track order"
  const { order, bank } = state;
  return (
    <section className="checkout"><div className="container">
      <div className="done">
        <span className="done__icon"><i className="fa-solid fa-check" /></span>
        <p className="eyebrow">Order placed</p>
        <h1 className="section-title">Thank you, {order.customer.firstName}!</h1>
        <p>Your order <strong>{order.orderNumber}</strong> for <strong>{money(order.total)}</strong> has been received.
          We'll call <strong>{order.customer.phone}</strong> to confirm, then ship to {order.shipping.city} within 2–4 working days.</p>
        <p className="muted small">Keep your order number: you can follow your delivery any time under “Track order”.</p>
      </div>
      <div className="done-card"><OrderCard order={order} bank={bank} /></div>
      <p className="center"><Link to="/shop" className="btn">Continue shopping <i className="fa-solid fa-arrow-right" /></Link></p>
    </div></section>
  );
}
