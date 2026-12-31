/**
 * Google Analytics 4. Off unless VITE_GA_ID is set in a production build, so local work never lands in the reports.
 *
 * Only shopping activity is sent. Names, phones, emails and addresses never are, and page addresses are cleaned first:
 * a password reset link or an order lookup carries private values after the "?".
 * Page views are sent from here, so "Page changes based on browser history events" must stay off in GA4.
 */
const ID = import.meta.env.VITE_GA_ID?.trim() || "";
const ON = import.meta.env.PROD && /^G-[A-Z0-9]+$/.test(ID);
const CURRENCY = "PKR";
const PRIVATE = ["/reset-password"]; // nothing is sent from these pages
const KEEP = /^(utm_\w+|gclid|gbraid|wbraid|fbclid)$/; // where a visitor came from

let started = false;
let page = "";

function gtag() { window.dataLayer.push(arguments); } // Google's script expects the arguments object itself

function address() {
  const { origin, pathname, search } = window.location;
  const kept = new URLSearchParams([...new URLSearchParams(search)].filter(([k]) => KEEP.test(k))).toString();
  return origin + pathname + (kept ? `?${kept}` : "");
}

/** Starts GA on the first page that may be tracked, and tells it which page is showing. Returns false when nothing may be sent. */
function sync() {
  if (!ON || PRIVATE.includes(window.location.pathname)) return false;
  const now = address();
  if (!started) {
    started = true;
    window.dataLayer = window.dataLayer || [];
    gtag("js", new Date());
    gtag("config", ID, { send_page_view: false, page_location: now, allow_google_signals: false, allow_ad_personalization_signals: false });
    const load = () => document.head.appendChild(Object.assign(document.createElement("script"), { async: true, src: `https://www.googletagmanager.com/gtag/js?id=${ID}` }));
    if (document.readyState === "complete") load(); else window.addEventListener("load", load, { once: true }); // after the page itself
  } else if (now !== page) {
    gtag("set", { page_location: now, page_referrer: page });
  }
  page = now;
  return true;
}

/** Tracking must never break the shop. */
function send(name, data) {
  try { if (sync()) gtag("event", name, data); } catch { /* ignored */ }
}

const item = ({ slug, name, size, price, qty = 1 }) => ({ item_id: slug, item_name: name, item_variant: size, price, quantity: qty });
const sum = (lines) => lines.reduce((s, l) => s + l.price * l.qty, 0);

export const trackPage = () => send("page_view", { page_title: document.title });
export const trackProduct = (p) => send("view_item", { currency: CURRENCY, value: p.price, items: [item(p)] });
export const trackAdd = (line) => send("add_to_cart", { currency: CURRENCY, value: sum([line]), items: [item(line)] });
export const trackCheckout = (quote) => send("begin_checkout", { currency: CURRENCY, value: quote.subtotal - quote.discount, coupon: quote.couponCode || undefined, items: quote.lines.map(item) });
export const trackPurchase = (o) => send("purchase", {
  transaction_id: o.orderNumber, // GA counts each order number once
  currency: CURRENCY, value: o.total - o.shippingFee, shipping: o.shippingFee, coupon: o.couponCode || undefined, items: o.items.map(item)
});
