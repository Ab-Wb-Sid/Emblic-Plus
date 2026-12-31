import { createContext, useContext, useEffect, useRef, useState, useCallback, useMemo } from "react";
import { api } from "../api.js";
import { trackAdd } from "../lib/analytics.js";

const ShopContext = createContext(null);
export const useShop = () => useContext(ShopContext);

const CART_KEY = "emblic-cart-v2";
const COUPON_KEY = "emblic-coupon";
const EMPTY_QUOTE = { lines: [], subtotal: 0, discount: 0, shipping: 0, total: 0, couponCode: null };

const read = (k, fallback) => { try { return JSON.parse(localStorage.getItem(k)) ?? fallback; } catch { return fallback; } };
const write = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* storage blocked: cart lives in memory */ } };

export function ShopProvider({ children }) {
  const [settings, setSettings] = useState({ currency: "PKR", shippingFee: 250, freeShippingAt: 3000, whatsapp: "", contactEmail: "" });
  const [cart, setCart] = useState(() => read(CART_KEY, []));      // [{ slug, qty }] — prices are NEVER stored here
  const [couponCode, setCouponCode] = useState(() => read(COUPON_KEY, null));
  const [quote, setQuote] = useState(null);                        // server-priced cart
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [toast, setToast] = useState({ msg: "", show: false });
  const reqId = useRef(0);
  const toastTimer = useRef();

  useEffect(() => { api.get("/settings").then(setSettings).catch(() => {}); }, []);
  useEffect(() => write(CART_KEY, cart), [cart]);
  useEffect(() => write(COUPON_KEY, couponCode), [couponCode]);

  // Re-price the cart on the server whenever it changes.
  useEffect(() => {
    if (!cart.length) { setQuote(EMPTY_QUOTE); return; }
    const id = ++reqId.current;
    const t = setTimeout(async () => {
      try {
        const q = await api.post("/cart/quote", { items: cart, couponCode });
        if (id !== reqId.current) return; // a newer request superseded this one
        if (q.removed?.length) setCart((c) => c.filter((i) => !q.removed.includes(i.slug)));
        if (couponCode && q.couponError) setCouponCode(null);
        setQuote(q);
      } catch { /* keep the last good quote */ }
    }, 120);
    return () => clearTimeout(t);
  }, [cart, couponCode]);

  const notify = useCallback((msg) => {
    setToast({ msg, show: true });
    clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToast((t) => ({ ...t, show: false })), 2800);
  }, []);

  const add = useCallback(({ slug, name, size, price }, qty = 1) => {
    setCart((c) => {
      const line = c.find((i) => i.slug === slug);
      return line ? c.map((i) => (i.slug === slug ? { ...i, qty: Math.min(20, i.qty + qty) } : i)) : [...c, { slug, qty: Math.min(20, qty) }];
    });
    trackAdd({ slug, name, size, price, qty });
    notify(`${name || "Item"} added to your bag`);
  }, [notify]);

  const setQty = useCallback((slug, qty) => {
    setCart((c) => (qty < 1 ? c.filter((i) => i.slug !== slug) : c.map((i) => (i.slug === slug ? { ...i, qty: Math.min(20, qty) } : i))));
  }, []);
  const remove = useCallback((slug) => setCart((c) => c.filter((i) => i.slug !== slug)), []);
  const clear = useCallback(() => { setCart([]); setCouponCode(null); }, []);

  const applyCoupon = useCallback(async (code) => {
    const clean = code.trim();
    if (!clean) return { ok: false, message: "Enter a discount code." };
    try {
      const q = await api.post("/cart/quote", { items: cart, couponCode: clean });
      if (q.couponError || !q.couponCode) return { ok: false, message: q.couponError || "That code isn't valid." };
      setCouponCode(q.couponCode);
      return { ok: true, message: `Code ${q.couponCode} applied. You save PKR ${q.discount.toLocaleString("en-PK")}.` };
    } catch (e) { return { ok: false, message: e.message }; }
  }, [cart]);

  const count = useMemo(() => cart.reduce((s, i) => s + i.qty, 0), [cart]);

  const value = {
    settings, cart, count, quote: quote || EMPTY_QUOTE, quoteReady: quote !== null || cart.length === 0, couponCode,
    add, setQty, remove, clear, applyCoupon, removeCoupon: () => setCouponCode(null),
    drawerOpen, openDrawer: () => setDrawerOpen(true), closeDrawer: () => setDrawerOpen(false),
    searchOpen, openSearch: () => setSearchOpen(true), closeSearch: () => setSearchOpen(false),
    toast, notify
  };
  return <ShopContext.Provider value={value}>{children}</ShopContext.Provider>;
}
