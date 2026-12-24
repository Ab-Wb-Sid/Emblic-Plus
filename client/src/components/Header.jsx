import { useEffect, useState } from "react";
import { Link, NavLink, useLocation } from "react-router-dom";
import { useShop } from "../context/ShopContext.jsx";
import { useAuth } from "../context/AuthContext.jsx";
import { TESTIMONIALS } from "../data/testimonials.js";

export const NAV = [
  ["/", "home", "Home"], ["/", "about", "About"], ["/", "benefits", "Benefits"],
  ["/ingredients", "", "Ingredients"], ["/shop", "", "Shop"], ...(TESTIMONIALS.length ? [["/", "reviews", "Reviews"]] : [])
];

export default function Header() {
  const { count, openDrawer, openSearch } = useShop();
  const { user } = useAuth();
  const { pathname } = useLocation();
  const [scrolled, setScrolled] = useState(false);
  const [menu, setMenu] = useState(false);
  const [section, setSection] = useState("home");
  const isHome = pathname === "/";

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 40);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => setMenu(false), [pathname]);

  // Publish the real header height so sticky bars (e.g. the ingredients toolbar) sit flush beneath it at every width.
  useEffect(() => {
    const el = document.getElementById("header");
    if (!el) return;
    const set = () => document.documentElement.style.setProperty("--header-h", `${el.offsetHeight}px`);
    set();
    // Wait for the header's shrink animation to finish: writing a :root variable on every frame restyles the whole page.
    let timer;
    const ro = new ResizeObserver(() => { clearTimeout(timer); timer = setTimeout(set, 150); });
    ro.observe(el);
    return () => { clearTimeout(timer); ro.disconnect(); };
  }, []);

  // Close the mobile menu with Escape or when tapping anywhere outside it.
  useEffect(() => {
    if (!menu) return;
    const onKey = (e) => e.key === "Escape" && setMenu(false);
    const onTap = (e) => !e.target.closest("#header") && setMenu(false);
    document.addEventListener("keydown", onKey);
    document.addEventListener("pointerdown", onTap);
    return () => { document.removeEventListener("keydown", onKey); document.removeEventListener("pointerdown", onTap); };
  }, [menu]);

  // highlight the nav link of the home-page section in view
  useEffect(() => {
    if (!isHome) return;
    const io = new IntersectionObserver((entries) => {
      entries.forEach((en) => en.isIntersecting && setSection(en.target.id));
    }, { rootMargin: "-45% 0px -50% 0px" });
    document.querySelectorAll("section[id]").forEach((s) => io.observe(s));
    return () => io.disconnect();
  }, [isHome]);

  const isActive = (to, hash) => (!hash ? pathname.startsWith(to) : isHome && hash === section);

  return (
    <header className={`header ${isHome ? "header--over" : ""} ${scrolled ? "scrolled" : ""}`} id="header">
      <div className="container header__inner">
        <Link to="/" className="logo" aria-label="Emblic Plus home"><span className="logo__name">Emblic</span><span className="logo__plus">plus</span></Link>
        <nav className={`nav ${menu ? "open" : ""}`} id="nav">
          {NAV.map(([to, hash, label]) => (
            <Link key={label} to={hash ? { pathname: to, hash: `#${hash}` } : to} className={isActive(to, hash) ? "active" : ""}>{label}</Link>
          ))}
        </nav>
        <div className="header__icons">
          <button onClick={openSearch} aria-label="Search"><i className="fa-solid fa-magnifying-glass" /></button>
          <Link to={user ? "/account" : "/login"} className="icon-link" aria-label={user ? "My account" : "Log in"}><i className="fa-regular fa-user" /></Link>
          <button className="cart-btn" onClick={openDrawer} aria-label="Open cart">
            <i className="fa-solid fa-bag-shopping" />
            {count > 0 && <span className="cart-count">{count}</span>}
          </button>
          <button className="burger" onClick={() => setMenu((m) => !m)} aria-label="Menu" aria-expanded={menu}>
            <i className={menu ? "fa-solid fa-xmark" : "fa-solid fa-bars"} />
          </button>
        </div>
      </div>
    </header>
  );
}
