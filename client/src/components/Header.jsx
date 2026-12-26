import { useEffect, useRef, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { useShop } from "../context/ShopContext.jsx";
import { useAuth } from "../context/AuthContext.jsx";

export const NAV = [["/", "", "Home"], ["/", "about", "About"], ["/ingredients", "", "Ingredients"], ["/shop", "", "Shop"]];

export default function Header() {
  const { count, openDrawer, openSearch } = useShop();
  const { user } = useAuth();
  const { pathname } = useLocation();
  const [aboutInView, setAboutInView] = useState(false);
  const [mode, setMode] = useState("top"); // top | hidden | shown
  const lastY = useRef(0);

  // Sits at the top of the page like in print; comes back as a solid bar when the visitor scrolls up.
  useEffect(() => {
    const onScroll = () => {
      const y = window.scrollY;
      const d = y - lastY.current;
      if (y < 8) setMode("top");
      else if (d > 4) setMode((m) => (m === "top" && y < 90 ? m : "hidden"));
      else if (d < -4) setMode((m) => (m === "top" ? m : "shown"));
      lastY.current = y;
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  // On the home page the "About" pill lights up while its section is on screen.
  useEffect(() => {
    setAboutInView(false);
    const el = pathname === "/" && document.getElementById("about");
    if (!el) return;
    const io = new IntersectionObserver(([e]) => setAboutInView(e.isIntersecting), { rootMargin: "-45% 0px -50% 0px" });
    io.observe(el);
    return () => io.disconnect();
  }, [pathname]);

  const isActive = (to, hash) => (to !== "/" ? pathname.startsWith(to) || (to === "/shop" && pathname.startsWith("/product")) : pathname === "/" && (hash === "about") === aboutInView);

  return (
    <header className={`header header--${mode}`} id="header">
      <nav className="header__nav" aria-label="Main">
        {NAV.map(([to, hash, label]) => (
          <Link key={label} to={hash ? { pathname: to, hash: `#${hash}` } : to} className={`pill ${isActive(to, hash) ? "is-active" : ""}`} aria-current={isActive(to, hash) ? "page" : undefined}>{label}</Link>
        ))}
      </nav>
      <div className="header__tools">
        <button className="header__link" onClick={openSearch}>Search</button>
        <Link className="header__link" to={user ? "/account" : "/login"}>{user ? "Account" : "Log in"}</Link>
        <button className="header__link" onClick={openDrawer} aria-label={`Open bag, ${count} item${count === 1 ? "" : "s"}`}>Bag ({count})</button>
      </div>
      <button className="header__bag" onClick={openDrawer} aria-label={`Open bag, ${count} item${count === 1 ? "" : "s"}`}>{count}</button>
    </header>
  );
}
