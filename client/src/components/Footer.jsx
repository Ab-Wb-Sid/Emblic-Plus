import { useRef } from "react";
import { Link } from "react-router-dom";
import { NAV } from "./Header.jsx";
import Icon from "./Icon.jsx";
import Newsletter from "./Newsletter.jsx";
import { SOCIAL } from "../data/social.js";
import { useShop } from "../context/ShopContext.jsx";
import { useAuth } from "../context/AuthContext.jsx";
import { gsap, useGSAP, prefersReduced } from "../lib/motion.js";

export default function Footer() {
  const { settings, openSearch } = useShop();
  const { user } = useAuth();
  const mark = useRef(null);

  // The wordmark rises letter by letter out of the footer line.
  useGSAP(() => {
    if (prefersReduced()) return;
    gsap.from(mark.current.querySelectorAll(".footer__letter"), {
      yPercent: 110, duration: 1.1, stagger: 0.035, ease: "power4.out",
      scrollTrigger: { trigger: mark.current, start: "top 96%", once: true }
    });
  }, { scope: mark });

  return (
    <footer className="footer">
      <div className="footer__top">
        <div className="footer__news">
          <h2>Get 5% off your<br />first order.</h2>
          <Newsletter />
          <p>Hair-care tips and early access to offers.</p>
        </div>
        <nav className="footer__col" aria-label="Pages">
          <h3>Pages</h3>
          {NAV.map(([to, hash, label]) => <Link key={label} to={hash ? { pathname: to, hash: `#${hash}` } : to}>{label}</Link>)}
        </nav>
        <nav className="footer__col footer__col--help" aria-label="Help">
          <h3>Help</h3>
          <Link to="/track">Track order</Link>
          <Link to="/returns">Returns<span className="hide-sm"> and refunds</span></Link>
          {settings.whatsapp && <a href={`https://wa.me/${settings.whatsapp}?text=${encodeURIComponent("Hi Emblic Plus! I have a question about your hair oil.")}`} target="_blank" rel="noreferrer"><span className="hide-sm">Chat on </span>WhatsApp</a>}
        </nav>
        <nav className="footer__col footer__col--follow" aria-label="Follow">
          <h3>Follow</h3>
          {SOCIAL.map(([label, url, icon]) => <a key={label} className="footer__social" href={url} {...(url === "#" ? { onClick: (e) => e.preventDefault() } : { target: "_blank", rel: "noreferrer" })}><Icon name={icon} size={20} />{label}</a>)}
        </nav>
        <nav className="footer__col footer__col--account" aria-label="Account">
          <h3>Account</h3>
          <Link to={user ? "/account" : "/login"}>{user ? "My account" : "Log in"}</Link>
          <button onClick={openSearch}>Search</button>
        </nav>
      </div>
      <p className="footer__mark" ref={mark} aria-label="Emblic Plus">
        {[..."Emblic Plus"].map((c, i) => <span key={i} className="footer__letter" aria-hidden="true">{c === " " ? "\u00a0" : c}</span>)}
      </p>
      <div className="footer__legal">
        <p>© {new Date().getFullYear()} Emblic Plus. All rights reserved.</p>
        <p><Link to="/privacy">Privacy policy</Link><Link to="/terms">Terms and conditions</Link></p>
      </div>
    </footer>
  );
}
