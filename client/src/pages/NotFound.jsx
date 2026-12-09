import { Link } from "react-router-dom";
import { useSeo } from "../utils.js";

export default function NotFound() {
  useSeo("Page not found");
  return (
    <section className="cart-page"><div className="container">
      <div className="empty empty--page"><i className="fa-solid fa-leaf" /><h3>We couldn't find that page</h3><p className="muted">It may have moved, or the link is wrong.</p><Link to="/shop" className="btn">Back to the shop <i className="fa-solid fa-arrow-right" /></Link></div>
    </div></section>
  );
}
