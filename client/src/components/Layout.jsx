import { useEffect, useRef } from "react";
import { Outlet, useLocation, useNavigationType } from "react-router-dom";
import Header from "./Header.jsx";
import Footer from "./Footer.jsx";
import CartDrawer from "./CartDrawer.jsx";
import SearchOverlay from "./SearchOverlay.jsx";
import { useShop } from "../context/ShopContext.jsx";
import { trackPage } from "../lib/analytics.js";
import { ScrollTrigger, scrollTo, useSmoothScroll } from "../lib/motion.js";

function ScrollManager() {
  const { pathname, hash, key } = useLocation();
  const type = useNavigationType();
  const lastPath = useRef(null);
  useEffect(() => {
    const newPage = lastPath.current !== pathname;
    lastPath.current = pathname;
    if (hash) {
      const t = setTimeout(() => { const el = document.getElementById(hash.slice(1)); if (el) scrollTo(el); else if (newPage && type !== "POP") scrollTo(0, { immediate: true }); }, 80);
      return () => clearTimeout(t);
    }
    if (type !== "POP") scrollTo(0, { immediate: true }); // back / forward keep the browser's own position
  }, [pathname, hash, key]); // eslint-disable-line react-hooks/exhaustive-deps

  // Data and images change page height after load; keep scroll triggers accurate.
  useEffect(() => {
    let t;
    const ro = new ResizeObserver(() => { clearTimeout(t); t = setTimeout(() => ScrollTrigger.refresh(), 200); });
    ro.observe(document.getElementById("page"));
    return () => { clearTimeout(t); ro.disconnect(); };
  }, []);
  return null;
}

export default function Layout() {
  const { toast, drawerOpen, openDrawer, closeDrawer, closeSearch } = useShop();
  const { pathname } = useLocation();
  useSmoothScroll();

  // a link inside the bag or search takes you to its page, not behind the panel
  useEffect(() => { closeDrawer(); closeSearch(); }, [pathname]); // eslint-disable-line react-hooks/exhaustive-deps

  // a moment later, so the page has set its own title
  useEffect(() => { const t = setTimeout(trackPage, 500); return () => clearTimeout(t); }, [pathname]);

  useEffect(() => {
    const onKey = (e) => e.key === "Escape" && (closeDrawer(), closeSearch());
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [closeDrawer, closeSearch]);

  return (
    <>
      <a className="skip" href="#page">Skip to content</a>
      <ScrollManager />
      <Header />
      <main id="page" tabIndex={-1}><Outlet /></main>
      <Footer />
      <CartDrawer />
      <SearchOverlay />
      <div className={`toast ${toast.show && !drawerOpen ? "is-on" : ""}`} role="status">
        <span>{toast.msg}</span><button onClick={openDrawer} tabIndex={toast.show ? 0 : -1}>View bag</button>
      </div>
    </>
  );
}
