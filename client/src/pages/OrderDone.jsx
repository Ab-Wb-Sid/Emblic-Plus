import { useRef } from "react";
import { Link, Navigate, useLocation } from "react-router-dom";
import { gsap, useGSAP, prefersReduced, useTitleReveal } from "../lib/motion.js";
import { longestWord, OrderCard } from "../components/OrderBits.jsx";
import { money, useSeo } from "../utils.js";

/** A thread of oil: falls from the top right, curls once where it lands, then runs left as the rule above the order. */
function threadPath(w, h) {
  const phone = w <= 960;
  const r = phone ? 17 : 40;
  const x = w - (phone ? 34 : 345); // clear of the header links
  const top = phone ? 92 : 0;
  const floor = h - (phone ? 5 : 8);
  const k = r * 0.5523; // circle as beziers
  return `M${x} ${top} V${floor - r}`
    + ` c0 ${k} ${k - r} ${r} ${-r} ${r} s${-r} ${k - r} ${-r} ${-r} s${r - k} ${-r} ${r} ${-r} s${r} ${r - k} ${r} ${r}`
    + ` c0 ${k} ${k - r} ${r} ${-r} ${r} H0`;
}

function Done({ order, bank, onChange }) {
  const root = useRef(null);
  const title = useRef(null);
  useTitleReveal(title);

  useGSAP(() => {
    const hero = root.current.querySelector(".done__hero");
    const svg = root.current.querySelector(".done__oil");
    const path = svg.firstElementChild;
    const draw = () => {
      const { offsetWidth: w, offsetHeight: h } = hero;
      svg.setAttribute("viewBox", `0 0 ${w} ${h}`);
      path.setAttribute("d", threadPath(w, h));
    };
    draw();
    const ro = new ResizeObserver(draw);
    ro.observe(hero);
    if (!prefersReduced()) {
      const len = Math.ceil(path.getTotalLength());
      gsap.fromTo(path, { strokeDasharray: len, strokeDashoffset: len }, { strokeDashoffset: 0, duration: 2, delay: 0.2, ease: "power1.inOut", clearProps: "strokeDasharray,strokeDashoffset" });
    }
    return () => ro.disconnect();
  }, { scope: root });

  return (
    <div className="done" ref={root}>
      <header className="done__hero">
        <svg className="done__oil" aria-hidden="true" focusable="false"><path /></svg>
        <h1 className="display done__title" ref={title} style={{ "--len": longestWord(`${order.customer.firstName}.`) }}>Thank you,<br />{order.customer.firstName}.</h1>
      </header>
      <div className="done__grid">
        <div className="done__text">
          <p className="lead">Your order <strong>{order.orderNumber}</strong> for <strong>{money(order.total)}</strong> has been received. We'll call <strong>{order.customer.phone}</strong> to confirm, then ship to {order.shipping.city} within 2 to 4 working days.</p>
          <p>Keep your order number. You can follow your delivery any time under <Link to={`/track?orderNumber=${order.orderNumber}`} className="link">Track order</Link>.</p>
        </div>
        <OrderCard order={order} bank={bank} onChange={onChange} />
        <Link to="/shop" className="btn">Continue shopping</Link>
      </div>
    </div>
  );
}

export default function OrderDone() {
  useSeo("Order placed", undefined, { noindex: true });
  const { state } = useLocation();
  if (!state?.order) return <Navigate to="/track" replace />; // page was refreshed: the details are in "Track order"
  // keeps the sent screenshot after a refresh; a router navigation would jump back to the top of the page
  const remember = (order) => window.history.replaceState({ ...window.history.state, usr: { ...state, order } }, "");
  return <Done order={state.order} bank={state.bank} onChange={remember} />;
}
