import { plainName } from "./ProductCard.jsx";
import Bottles from "./Bottles.jsx";
import { useShop } from "../context/ShopContext.jsx";
import { money, fmtDate } from "../utils.js";

const LABEL = { pending: "Pending", confirmed: "Confirmed", shipped: "Shipped", delivered: "Delivered", cancelled: "Cancelled" };
const STEPS = ["pending", "confirmed", "shipped", "delivered"];
const BANK_ROWS = [["bankName", "Bank"], ["accountTitle", "Account title"], ["accountNumber", "Account number"], ["iban", "IBAN"], ["jazzcash", "JazzCash"], ["easypaisa", "Easypaisa"]];

/** Lets a heading with a customer name shrink until its longest word fits (see --len in account.css). */
export const longestWord = (text) => Math.max(...text.split(/\s+/).map((w) => w.length));

/** Order lines, also used by the checkout summary. Each line: { slug, image, name, size, qty, total } */
export function Minis({ lines }) {
  return (
    <ul className="minis">
      {lines.map((i) => (
        <li className="mini" key={i.slug}>
          <span className="mini__img"><Bottles image={i.image} /></span>
          <span className="mini__name">{plainName(i.name)}<small>{i.size}{i.size && ", "}qty {i.qty}</small></span>
          <span className="mini__price">{money(i.total)}</span>
        </li>
      ))}
    </ul>
  );
}

function Timeline({ order }) {
  const history = order.statusHistory || [];
  const cancelled = order.status === "cancelled";
  // A cancelled order shows only what really happened; any other shows the whole route with the rest still to come.
  const steps = cancelled ? [...new Set([...history.map((h) => h.status), "cancelled"])] : STEPS;
  const at = steps.indexOf(order.status);
  return (
    <ol className="steps" aria-label="Order progress">
      {steps.map((s, i) => {
        const state = i > at ? "todo" : s === "cancelled" ? "cancelled" : i === at ? "now" : "done";
        return (
          <li key={s} className={`steps__item steps__item--${state}`} aria-current={i === at ? "step" : undefined}>
            <strong>{LABEL[s] || s}</strong>
            {state === "todo" ? <span className="sr">Not yet</span> : history.filter((h) => h.status === s).map((h, j) => (
              <span key={j}>{fmtDate(h.at)}{h.note && <small>{h.note}</small>}</span>
            ))}
          </li>
        );
      })}
    </ol>
  );
}

/** Transfers are matched by hand: the customer sends the screenshot on WhatsApp and staff attach it to the order. */
function SendProof({ order, className = "" }) {
  const { settings } = useShop();
  if (!settings.whatsapp || order.paymentMethod !== "bank" || order.paymentStatus === "paid" || order.status === "cancelled") return null;
  const text = `Hi Emblic Plus! I have paid ${money(order.total)} for order ${order.orderNumber}. Here is my payment screenshot:`;
  return <a className={`btn ${className}`} href={`https://wa.me/${settings.whatsapp}?text=${encodeURIComponent(text)}`} target="_blank" rel="noreferrer">Send payment screenshot</a>;
}

function BankBox({ order, bank }) {
  const { settings } = useShop();
  const rows = BANK_ROWS.filter(([k]) => bank[k]);
  return (
    <section className="bank" aria-label="Payment details">
      {rows.length > 0 ? (
        <>
          <h3>Send {money(order.total)} to {rows.some(([k]) => k === "jazzcash" || k === "easypaisa") ? "any of these accounts" : "this account"}</h3>
          <dl>
            {rows.map(([k, label]) => <div key={k}><dt>{label}</dt><dd>{bank[k]}</dd></div>)}
            <div className="bank__ref"><dt>Payment reference</dt><dd>{order.orderNumber}</dd></div>
          </dl>
        </>
      ) : <h3>We'll give you the account details when we call to confirm.</h3>}
      <p>{rows.length > 0 ? "Write your order number" : <>Use <strong>{order.orderNumber}</strong></>} as the payment reference.{settings.whatsapp && " Then send us your payment screenshot on WhatsApp."} Your order ships once payment is confirmed.</p>
      <SendProof order={order} className="btn--lime bank__send" />
    </section>
  );
}

export function OrderCard({ order, bank, as: Heading = "h2" }) {
  return (
    <article className="order">
      <header className="order__head">
        <Heading className="order__no">{order.orderNumber}</Heading>
        <p>{fmtDate(order.createdAt)}</p>
      </header>
      {bank && <BankBox order={order} bank={bank} />}
      <div className="order__body">
        <Timeline order={order} />
        <Minis lines={order.items.map((i) => ({ ...i, total: i.price * i.qty }))} />
        {order.discount > 0 && <p className="order__row"><span>Discount{order.couponCode ? ` (${order.couponCode})` : ""}</span><span>−{money(order.discount)}</span></p>}
        {order.shippingFee >= 0 && <p className="order__row"><span>Shipping</span><span>{order.shippingFee ? money(order.shippingFee) : "Free"}</span></p>}
        <p className="order__foot">
          <span>{order.paymentMethod === "cod" ? "Cash on delivery" : "Bank or wallet transfer"}, {order.paymentStatus === "paid" ? "payment received" : order.paymentMethod === "cod" ? "pay on delivery" : "waiting for payment"}</span>
          <strong>{money(order.total)}</strong>
        </p>
        {!bank && <SendProof order={order} className="btn--line btn--sm order__send" />}
      </div>
    </article>
  );
}
