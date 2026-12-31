import { useEffect, useRef } from "react";
import { Link, Navigate, NavLink, Outlet, Route, Routes, useLocation } from "react-router-dom";
import { useAuth } from "./auth.jsx";
import Login from "./pages/Login.jsx";
import Overview from "./pages/Overview.jsx";
import { Orders, OrderDetail } from "./pages/Orders.jsx";
import { Products, ProductForm } from "./pages/Products.jsx";
import Coupons from "./pages/Coupons.jsx";
import Reviews from "./pages/Reviews.jsx";
import Customers from "./pages/Customers.jsx";
import Settings from "./pages/Settings.jsx";

const LINKS = [["/", "Overview"], ["/orders", "Orders"], ["/products", "Products"], ["/coupons", "Coupons"], ["/reviews", "Reviews"], ["/customers", "Customers"], ["/settings", "Settings"]];

function Shell() {
  const { user, ready, warning, logout } = useAuth();
  const { pathname, search } = useLocation();
  const nav = useRef(null);
  // on phones the menu is a sideways strip: keep the current page's pill in view, and start each page at its top
  useEffect(() => {
    window.scrollTo(0, 0);
    const strip = nav.current;
    const pill = strip?.querySelector(".active");
    if (pill) strip.scrollLeft = pill.offsetLeft - (strip.clientWidth - pill.offsetWidth) / 2;
  }, [pathname, ready, user]);

  if (!ready) return <div className="boot">Loading…</div>;
  if (!user) return <Navigate to="/login" replace state={{ from: pathname + search }} />;
  return (
    <div className="shell">
      <aside className="sidebar">
        <Link to="/" className="brand">Emblic Plus<small>Admin</small></Link>
        <nav ref={nav} aria-label="Main">{LINKS.map(([to, label]) => <NavLink key={to} to={to} end={to === "/"} className={({ isActive }) => (isActive ? "active" : "")}>{label}</NavLink>)}</nav>
        <div className="sidebar__foot">
          <span>{user.name}</span>
          <button onClick={logout}>Log out</button>
        </div>
      </aside>
      <main className="content"><Outlet /></main>
      {warning && (
        <div className="timeout" role="alert">
          {warning.kind === "idle"
            ? <><p>No activity for a while, so you'll be logged out soon. <span aria-hidden="true">{warning.seconds} seconds left.</span></p><button className="btn btn--sm">Stay logged in</button></>
            : <p>For security, you'll be logged out in a few minutes. Save your work, then log in again.</p>}
        </div>
      )}
    </div>
  );
}

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<Login />} />
      <Route element={<Shell />}>
        <Route index element={<Overview />} />
        <Route path="orders" element={<Orders />} />
        <Route path="orders/:id" element={<OrderDetail />} />
        <Route path="products" element={<Products />} />
        <Route path="products/new" element={<ProductForm />} />
        <Route path="products/:id" element={<ProductForm />} />
        <Route path="coupons" element={<Coupons />} />
        <Route path="reviews" element={<Reviews />} />
        <Route path="customers" element={<Customers />} />
        <Route path="settings" element={<Settings />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Route>
    </Routes>
  );
}
