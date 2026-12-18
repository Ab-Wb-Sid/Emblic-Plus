import { useEffect } from "react";
import { Outlet, useLocation } from "react-router-dom";
import Header from "./Header.jsx";
import Footer from "./Footer.jsx";
import CartDrawer from "./CartDrawer.jsx";
import SearchOverlay from "./SearchOverlay.jsx";
import { useShop } from "../context/ShopContext.jsx";

function ScrollManager() {
  const { pathname, hash } = useLocation();
  useEffect(() => {
    if (hash) {
      const t = setTimeout(() => document.getElementById(hash.slice(1))?.scrollIntoView({ behavior: "smooth" }), 60);
      return () => clearTimeout(t);
    }
    window.scrollTo(0, 0);
  }, [pathname, hash]);
  return null;
}

export default function Layout() {
  const { toast, openDrawer, closeDrawer, closeSearch, settings } = useShop();
  const { pathname } = useLocation();
  const hideWaOnSmall = pathname === "/cart" || pathname === "/checkout"; // it would sit on top of Apply / Place order

  useEffect(() => {
    const onKey = (e) => e.key === "Escape" && (closeDrawer(), closeSearch());
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [closeDrawer, closeSearch]);

  return (
    <>
      <ScrollManager />
      <Header />
      <main><Outlet /></main>
      <Footer />
      <CartDrawer />
      <SearchOverlay />
      {settings.whatsapp && (
        <a className={`wa-float ${hideWaOnSmall ? "wa-float--hide-sm" : ""}`} href={`https://wa.me/${settings.whatsapp}?text=${encodeURIComponent("Hi Emblic Plus! I have a question about your hair oil.")}`} target="_blank" rel="noreferrer" aria-label="Chat on WhatsApp">
          <i className="fa-brands fa-whatsapp" />
        </a>
      )}
      <div className={`toast ${toast.show ? "show" : ""}`} role="status">
        <i className="fa-solid fa-circle-check" /> {toast.msg} <button onClick={openDrawer}>View cart</button>
      </div>
    </>
  );
}
