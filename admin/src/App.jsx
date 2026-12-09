import { Navigate, NavLink, Outlet, Route, Routes } from "react-router-dom";
import { useAuth } from "./auth.jsx";
import Login from "./pages/Login.jsx";
import Overview from "./pages/Overview.jsx";
import { Orders, OrderDetail } from "./pages/Orders.jsx";
import { Products, ProductForm } from "./pages/Products.jsx";
import Coupons from "./pages/Coupons.jsx";
import Reviews from "./pages/Reviews.jsx";
import Customers from "./pages/Customers.jsx";
import Settings from "./pages/Settings.jsx";

const LINKS = [
  ["/", "fa-chart-line", "Overview"], ["/orders", "fa-box", "Orders"], ["/products", "fa-bottle-droplet", "Products"],
  ["/coupons", "fa-ticket", "Coupons"], ["/reviews", "fa-star", "Reviews"], ["/customers", "fa-users", "Customers"], ["/settings", "fa-gear", "Settings"]
];

function Shell() {
  const { user, ready, logout } = useAuth();
  if (!ready) return <div className="boot">Loading…</div>;
  if (!user) return <Navigate to="/login" replace />;
  return (
    <div className="shell">
      <aside className="sidebar">
        <div className="brand"><span>Emblic</span><em>plus</em><small>Admin</small></div>
        <nav>{LINKS.map(([to, icon, label]) => (
          <NavLink key={to} to={to} end={to === "/"} className={({ isActive }) => (isActive ? "active" : "")}><i className={`fa-solid ${icon}`} />{label}</NavLink>
        ))}</nav>
        <div className="sidebar__foot">
          <span>{user.name}</span>
          <button onClick={logout}><i className="fa-solid fa-right-from-bracket" /> Log out</button>
        </div>
      </aside>
      <main className="content"><Outlet /></main>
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
