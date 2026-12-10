import { Link } from "react-router-dom";
import { NAV } from "./Header.jsx";

export default function Footer() {
  return (
    <footer className="footer">
      <div className="container">
        <div className="footer__top">
          <Link to="/" className="logo"><span className="logo__name">Emblic</span><span className="logo__plus">plus</span></Link>
          <nav className="footer__links">
            {NAV.map(([to, hash, label]) => <Link key={label} to={hash ? { pathname: to, hash: `#${hash}` } : to}>{label}</Link>)}
            <Link to="/track">Track order</Link>
          </nav>
          <div className="footer__social">
            <a href="#" aria-label="Instagram"><i className="fa-brands fa-instagram" /></a>
            <a href="#" aria-label="Facebook"><i className="fa-brands fa-facebook-f" /></a>
            <a href="#" aria-label="YouTube"><i className="fa-brands fa-youtube" /></a>
            <a href="#" aria-label="X"><i className="fa-brands fa-x-twitter" /></a>
          </div>
        </div>
        <div className="footer__bottom">
          <p>© {new Date().getFullYear()} Emblic Plus. All rights reserved.</p>
          <p><Link to="/privacy">Privacy Policy</Link> &nbsp;|&nbsp; <Link to="/terms">Terms &amp; Conditions</Link> &nbsp;|&nbsp; <Link to="/returns">Returns &amp; Refunds</Link></p>
        </div>
      </div>
    </footer>
  );
}
