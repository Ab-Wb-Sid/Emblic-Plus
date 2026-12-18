import { money, imgSrc, fmtDate } from "../utils.js";

const LABEL = { pending: "Pending", confirmed: "Confirmed", shipped: "Shipped", delivered: "Delivered", cancelled: "Cancelled" };
export const StatusBadge = ({ status }) => <span className={`status status--${status}`}>{LABEL[status] || status}</span>;

export function OrderCard({ order, bank }) {
  return (
    <div className="order-card">
      <div className="order-card__head">
        <div><strong>{order.orderNumber}</strong><span className="muted small"> · {fmtDate(order.createdAt)}</span></div>
        <StatusBadge status={order.status} />
      </div>
      <div className="order-card__items">
        {order.items.map((i) => (
          <div className="mini" key={i.slug}>
            <span className="mini__img"><img src={imgSrc(i.image)} alt="" /><b>{i.qty}</b></span>
            <span className="mini__name">{i.name}<small>{i.size}</small></span>
            <span>{money(i.price * i.qty)}</span>
          </div>
        ))}
      </div>
      <div className="order-card__foot">
        <span className="muted small">{order.paymentMethod === "cod" ? "Cash on delivery" : "Bank / wallet transfer"} · {order.paymentStatus === "paid" ? "Paid" : "Payment pending"}</span>
        <strong>{money(order.total)}</strong>
      </div>
      {order.statusHistory?.length > 0 && (
        <ol className="timeline">
          {order.statusHistory.map((h, i) => (
            <li key={i}><StatusBadge status={h.status} /> <span className="muted small">{fmtDate(h.at)}{h.note ? ` · ${h.note}` : ""}</span></li>
          ))}
        </ol>
      )}
      {bank && (
        <div className="note bank-box">
          <strong>Send your payment to:</strong>
          <ul>
            {bank.bankName && <li>Bank: {bank.bankName}</li>}
            {bank.accountTitle && <li>Account title: {bank.accountTitle}</li>}
            {bank.accountNumber && <li>Account no: {bank.accountNumber}</li>}
            {bank.iban && <li>IBAN: {bank.iban}</li>}
            {bank.jazzcash && <li>JazzCash: {bank.jazzcash}</li>}
            {bank.easypaisa && <li>Easypaisa: {bank.easypaisa}</li>}
          </ul>
          <span className="small">Use <strong>{order.orderNumber}</strong> as the payment reference. Your order ships once payment is confirmed.</span>
        </div>
      )}
    </div>
  );
}
