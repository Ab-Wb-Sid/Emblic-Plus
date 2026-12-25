import { Routes, Route } from "react-router-dom";
import Layout from "./components/Layout.jsx";
import Home from "./pages/Home.jsx";
import Shop from "./pages/Shop.jsx";
import Product from "./pages/Product.jsx";
import Cart from "./pages/Cart.jsx";
import Checkout from "./pages/Checkout.jsx";
import OrderDone from "./pages/OrderDone.jsx";
import Track from "./pages/Track.jsx";
import { Login, Register } from "./pages/Auth.jsx";
import { ForgotPassword, ResetPassword } from "./pages/PasswordReset.jsx";
import Account from "./pages/Account.jsx";
import Ingredients from "./pages/Ingredients.jsx";
import Legal from "./pages/Legal.jsx";
import NotFound from "./pages/NotFound.jsx";

export default function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route index element={<Home />} />
        <Route path="shop" element={<Shop />} />
        <Route path="ingredients" element={<Ingredients />} />
        <Route path="product/:slug" element={<Product />} />
        <Route path="cart" element={<Cart />} />
        <Route path="checkout" element={<Checkout />} />
        <Route path="order-confirmed" element={<OrderDone />} />
        <Route path="track" element={<Track />} />
        <Route path="login" element={<Login />} />
        <Route path="register" element={<Register />} />
        <Route path="account" element={<Account />} />
        <Route path="forgot-password" element={<ForgotPassword />} />
        <Route path="reset-password" element={<ResetPassword />} />
        <Route path="privacy" element={<Legal doc="privacy" />} />
        <Route path="terms" element={<Legal doc="terms" />} />
        <Route path="returns" element={<Legal doc="returns" />} />
        <Route path="*" element={<NotFound />} />
      </Route>
    </Routes>
  );
}
