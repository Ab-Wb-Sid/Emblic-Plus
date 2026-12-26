import { useRef } from "react";
import { Link } from "react-router-dom";
import { useTitleReveal } from "../lib/motion.js";
import { useSeo } from "../utils.js";

export default function NotFound() {
  useSeo("Page not found");
  const title = useRef(null);
  useTitleReveal(title);
  return (
    <section className="lost">
      <h1 className="display" ref={title}>We couldn’t find that page.</h1>
      <div>
        <p className="lead">It may have moved, or the link is wrong.</p>
        <Link to="/shop" className="btn">Back to the shop</Link>
      </div>
    </section>
  );
}
