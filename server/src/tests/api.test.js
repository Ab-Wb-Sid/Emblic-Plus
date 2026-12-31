/**
 * End-to-end API tests against a REAL MongoDB.
 * Skipped unless TEST_MONGODB_URI is set, e.g.
 *   TEST_MONGODB_URI=mongodb://127.0.0.1:27017/emblic-test npm test
 * The database named in the URI is WIPED at the start. Never point it at production data.
 */
import test, { before, after } from "node:test";
import assert from "node:assert/strict";
import mongoose from "mongoose";

const URI = process.env.TEST_MONGODB_URI;
const skip = !URI && "set TEST_MONGODB_URI to run API tests";

let server, base, Product, Coupon, User, Order, Settings;

/** tiny fetch wrapper with its own cookie jar (one per "browser") */
function browser() {
  const jar = new Map();
  return async (path, { method = "GET", body } = {}) => {
    const res = await fetch(base + path, {
      method,
      headers: { "Content-Type": "application/json", cookie: [...jar].map(([k, v]) => `${k}=${v}`).join("; ") },
      body: body ? JSON.stringify(body) : undefined
    });
    for (const c of res.headers.getSetCookie()) {
      const [pair] = c.split(";");
      const [k, ...v] = pair.split("=");
      v.join("=") ? jar.set(k, v.join("=")) : jar.delete(k);
    }
    return { status: res.status, body: await res.json().catch(() => null) };
  };
}

const customerBody = { firstName: "Ayesha", lastName: "Khan", phone: "0300-1234567", email: "" };
const shippingBody = { address: "House 12, Street 4, DHA", city: "Lahore", postal: "", notes: "" };
const orderOf = (items, extra = {}) => ({ items, customer: customerBody, shipping: shippingBody, paymentMethod: "cod", ...extra });

before(async () => {
  if (skip) return;
  process.env.MONGODB_URI = URI;
  process.env.NODE_ENV = "test";
  for (const k of ["CLOUD_NAME", "API_KEY", "API_SECRET"]) process.env[`CLOUDINARY_${k}`] = ""; // never touch the real account
  mongoose.set("strictQuery", true);
  await mongoose.connect(URI);
  await mongoose.connection.dropDatabase();

  ({ default: Product } = await import("../models/Product.js"));
  ({ default: Coupon } = await import("../models/Coupon.js"));
  ({ default: User } = await import("../models/User.js"));
  ({ default: Order } = await import("../models/Order.js"));
  ({ default: Settings } = await import("../models/Settings.js"));

  await Settings.get();
  await Product.create([
    { slug: "hair-oil-200", name: "Hair Oil", size: "200ml", category: "single", price: 1450, stock: 5, images: ["/images/p-single.jpg"], baseRating: 4.8, baseCount: 10, ratingAvg: 4.8, ratingCount: 10 },
    { slug: "family-pack", name: "Family Pack", size: "3 x 200ml", category: "bundle", price: 3750, stock: 2, images: ["/images/p-family.jpg"] },
    { slug: "hidden", name: "Hidden", category: "single", price: 100, stock: 9, isActive: false }
  ]);
  await Coupon.create([
    { code: "EMBLIC10", type: "percent", value: 10 },
    { code: "ONCE", type: "percent", value: 50, usageLimit: 1 }
  ]);
  await User.create({ name: "Admin", email: "admin@test.pk", role: "admin", passwordHash: await User.hash("AdminPass123") });

  const { default: app } = await import("../app.js");
  server = app.listen(0);
  base = `http://127.0.0.1:${server.address().port}`;
});

after(async () => {
  server?.close();
  if (!skip) await mongoose.disconnect();
});

/* ---------------- catalog ---------------- */
test("catalog lists only active products and supports sort + search", { skip }, async () => {
  const api = browser();
  const all = await api("/api/products");
  assert.equal(all.status, 200);
  assert.deepEqual(all.body.items.map((p) => p.slug).sort(), ["family-pack", "hair-oil-200"]);

  const high = await api("/api/products?sort=high");
  assert.equal(high.body.items[0].slug, "family-pack");
  assert.equal((await api("/api/products?q=family")).body.total, 1);
  assert.equal((await api("/api/products?category=single")).body.items.length, 1);
  assert.equal((await api("/api/products/hidden")).status, 404);
});

test("regex characters in search are treated as plain text", { skip }, async () => {
  const api = browser();
  const r = await api("/api/products?q=.*");
  assert.equal(r.status, 200);
  assert.equal(r.body.total, 0);
});

/* ---------------- quote ---------------- */
test("quote prices from the database and applies coupon + shipping", { skip }, async () => {
  const api = browser();
  const r = await api("/api/cart/quote", { method: "POST", body: { items: [{ slug: "hair-oil-200", qty: 1 }], couponCode: "emblic10" } });
  assert.equal(r.status, 200);
  assert.equal(r.body.subtotal, 1450);
  assert.equal(r.body.discount, 145);
  assert.equal(r.body.shipping, 250);
  assert.equal(r.body.total, 1555);
  assert.equal(r.body.couponCode, "EMBLIC10");
});

test("quote drops unknown/inactive products and reports a bad coupon without failing", { skip }, async () => {
  const api = browser();
  const r = await api("/api/cart/quote", { method: "POST", body: { items: [{ slug: "hidden", qty: 1 }, { slug: "hair-oil-200", qty: 1 }], couponCode: "NOPE" } });
  assert.equal(r.status, 200);
  assert.deepEqual(r.body.removed, ["hidden"]);
  assert.equal(r.body.discount, 0);
  assert.match(r.body.couponError, /valid/);
});

/* ---------------- orders ---------------- */
test("client-supplied prices and totals are ignored", { skip }, async () => {
  const api = browser();
  const r = await api("/api/orders", {
    method: "POST",
    body: orderOf([{ slug: "hair-oil-200", qty: 1, price: 1, total: 1 }], { total: 1, subtotal: 1, discount: 99999 })
  });
  assert.equal(r.status, 201);
  assert.equal(r.body.order.total, 1700); // 1450 + 250 shipping, whatever the browser claimed
  assert.match(r.body.order.orderNumber, /^EP-\d{6}$/);
  assert.equal((await Product.findOne({ slug: "hair-oil-200" })).stock, 4);
});

test("order validation reports field errors", { skip }, async () => {
  const api = browser();
  const r = await api("/api/orders", { method: "POST", body: orderOf([{ slug: "hair-oil-200", qty: 1 }], { customer: { ...customerBody, phone: "12345" } }) });
  assert.equal(r.status, 400);
  assert.ok(r.body.errors["customer.phone"]);
});

test("cannot order more than is in stock, and stock is untouched on failure", { skip }, async () => {
  const api = browser();
  const before = (await Product.findOne({ slug: "family-pack" })).stock;
  const r = await api("/api/orders", { method: "POST", body: orderOf([{ slug: "family-pack", qty: 3 }]) });
  assert.equal(r.status, 409);
  assert.equal((await Product.findOne({ slug: "family-pack" })).stock, before);
});

test("a failed multi-item order rolls back the stock it had reserved", { skip }, async () => {
  const api = browser();
  const oil = (await Product.findOne({ slug: "hair-oil-200" })).stock;
  await Product.updateOne({ slug: "family-pack" }, { stock: 0 });
  const r = await api("/api/orders", { method: "POST", body: orderOf([{ slug: "hair-oil-200", qty: 1 }, { slug: "family-pack", qty: 1 }]) });
  assert.equal(r.status, 409);
  assert.equal((await Product.findOne({ slug: "hair-oil-200" })).stock, oil);
  await Product.updateOne({ slug: "family-pack" }, { stock: 2 });
});

test("two simultaneous orders for the last item: exactly one wins", { skip }, async () => {
  await Product.updateOne({ slug: "family-pack" }, { stock: 1 });
  const a = browser(), b = browser();
  const [r1, r2] = await Promise.all([
    a("/api/orders", { method: "POST", body: orderOf([{ slug: "family-pack", qty: 1 }]) }),
    b("/api/orders", { method: "POST", body: orderOf([{ slug: "family-pack", qty: 1 }]) })
  ]);
  assert.deepEqual([r1.status, r2.status].sort(), [201, 409]);
  assert.equal((await Product.findOne({ slug: "family-pack" })).stock, 0);
  await Product.updateOne({ slug: "family-pack" }, { stock: 2 });
});

test("a coupon with a usage limit works once, then is refused", { skip }, async () => {
  const api = browser();
  const first = await api("/api/orders", { method: "POST", body: orderOf([{ slug: "hair-oil-200", qty: 1 }], { couponCode: "ONCE" }) });
  assert.equal(first.status, 201);
  assert.equal(first.body.order.discount, 725);
  const second = await api("/api/orders", { method: "POST", body: orderOf([{ slug: "hair-oil-200", qty: 1 }], { couponCode: "ONCE" }) });
  assert.equal(second.status, 400);
});

test("bank-transfer orders return the bank details", { skip }, async () => {
  await Settings.updateOne({ key: "main" }, { "bank.bankName": "HBL", "bank.accountNumber": "1234" });
  const api = browser();
  const r = await api("/api/orders", { method: "POST", body: orderOf([{ slug: "hair-oil-200", qty: 1 }], { paymentMethod: "bank" }) });
  assert.equal(r.status, 201);
  assert.equal(r.body.bank.bankName, "HBL");
});

test("guest tracking needs the right order number AND phone", { skip }, async () => {
  const api = browser();
  const placed = await api("/api/orders", { method: "POST", body: orderOf([{ slug: "hair-oil-200", qty: 1 }]) });
  const n = placed.body.order.orderNumber;
  assert.equal((await api(`/api/orders/track?orderNumber=${n}&phone=03001234567`)).status, 200);
  assert.equal((await api(`/api/orders/track?orderNumber=${n}&phone=0300-1234567`)).status, 200);
  assert.equal((await api(`/api/orders/track?orderNumber=${n}&phone=03111111111`)).status, 404);
});

/* ---------------- auth + admin protection ---------------- */
test("register, me, logout, login", { skip }, async () => {
  const api = browser();
  const reg = await api("/api/auth/register", { method: "POST", body: { name: "Sara Ahmed", email: "Sara@Test.pk", password: "password123" } });
  assert.equal(reg.status, 201);
  assert.equal((await api("/api/auth/me")).body.user.email, "sara@test.pk");
  assert.equal((await api("/api/auth/register", { method: "POST", body: { name: "Sara", email: "sara@test.pk", password: "password123" } })).status, 409);
  await api("/api/auth/logout", { method: "POST" });
  assert.equal((await api("/api/auth/me")).body.user, null);
  assert.equal((await api("/api/auth/login", { method: "POST", body: { email: "sara@test.pk", password: "wrong-password" } })).status, 401);
  assert.equal((await api("/api/auth/login", { method: "POST", body: { email: "sara@test.pk", password: "password123" } })).status, 200);
});

test("NoSQL operator injection in login is rejected", { skip }, async () => {
  const api = browser();
  const r = await api("/api/auth/login", { method: "POST", body: { email: { $gt: "" }, password: { $gt: "" } } });
  assert.equal(r.status, 400);
});

test("a customer (or nobody) can never reach /api/admin", { skip }, async () => {
  const guest = browser();
  assert.equal((await guest("/api/admin/stats")).status, 401);

  const cust = browser();
  await cust("/api/auth/login", { method: "POST", body: { email: "sara@test.pk", password: "password123" } });
  assert.equal((await cust("/api/admin/orders")).status, 401); // customer cookie is not an admin cookie
  assert.equal((await cust("/api/admin/auth/login", { method: "POST", body: { email: "sara@test.pk", password: "password123" } })).status, 403);
});

/* ---------------- admin workflow ---------------- */
test("admin: dashboard, order status, cancel restores stock, product CRUD, coupons, settings", { skip }, async () => {
  const admin = browser();
  assert.equal((await admin("/api/admin/auth/login", { method: "POST", body: { email: "admin@test.pk", password: "AdminPass123" } })).status, 200);

  const stats = await admin("/api/admin/stats");
  assert.equal(stats.status, 200);
  assert.ok(stats.body.totalOrders >= 5);
  assert.equal(stats.body.dailyRevenue.length, 14);
  assert.ok(stats.body.topProducts[0].qty >= 1);

  // order status flow
  const list = await admin("/api/admin/orders?status=pending");
  assert.ok(list.body.orders.length >= 5);
  const order = list.body.orders[0];
  const stockBefore = (await Product.findOne({ slug: order.items[0].slug })).stock;
  const cancelled = await admin(`/api/admin/orders/${order.id}`, { method: "PATCH", body: { status: "cancelled", note: "customer request" } });
  assert.equal(cancelled.body.order.status, "cancelled");
  assert.equal((await Product.findOne({ slug: order.items[0].slug })).stock, stockBefore + order.items[0].qty);
  assert.equal((await admin(`/api/admin/orders/${order.id}`, { method: "PATCH", body: { status: "shipped" } })).status, 409);

  // COD delivered => paid
  const other = list.body.orders.find((o) => o.paymentMethod === "cod" && o.id !== order.id);
  const delivered = await admin(`/api/admin/orders/${other.id}`, { method: "PATCH", body: { status: "delivered" } });
  assert.equal(delivered.body.order.paymentStatus, "paid");
  assert.equal(delivered.body.order.statusHistory.length, 2);

  // product CRUD
  const created = await admin("/api/admin/products", { method: "POST", body: { name: "Rose Serum", category: "single", price: 999, stock: 10, images: ["/uploads/x.jpg"] } });
  assert.equal(created.status, 201);
  assert.equal(created.body.product.slug, "rose-serum");
  const id = created.body.product._id;
  const upd = await admin(`/api/admin/products/${id}`, { method: "PUT", body: { name: "Rose Serum", category: "single", price: 1099, stock: 8, isActive: false } });
  assert.equal(upd.body.product.price, 1099);
  assert.equal((await browser()("/api/products/rose-serum")).status, 404); // inactive => hidden from shop
  assert.equal((await admin(`/api/admin/products/${id}`, { method: "DELETE" })).status, 200);
  assert.equal((await admin("/api/admin/products", { method: "POST", body: { name: "x", category: "single", price: -5 } })).status, 400);

  // coupons
  const c = await admin("/api/admin/coupons", { method: "POST", body: { code: "summer15", type: "percent", value: 15 } });
  assert.equal(c.body.coupon.code, "SUMMER15");
  assert.equal((await admin("/api/admin/coupons", { method: "POST", body: { code: "SUMMER15", type: "percent", value: 15 } })).status, 409);
  assert.equal((await admin("/api/admin/coupons", { method: "POST", body: { code: "BIG", type: "percent", value: 150 } })).status, 400);

  // settings drive pricing
  await admin("/api/admin/settings", { method: "PUT", body: { shippingFee: 300, freeShippingAt: 2000, lowStockThreshold: 5, whatsapp: "+92 300 1234567" } });
  const q = await browser()("/api/cart/quote", { method: "POST", body: { items: [{ slug: "hair-oil-200", qty: 1 }] } });
  assert.equal(q.body.shipping, 300);
  assert.equal((await browser()("/api/settings")).body.whatsapp, "923001234567");
  await admin("/api/admin/settings", { method: "PUT", body: { shippingFee: 250, freeShippingAt: 3000, lowStockThreshold: 5, whatsapp: "" } });

  // customers + csv export
  assert.equal((await admin("/api/admin/customers")).body.customers.length, 1);
  assert.equal((await admin("/api/admin/auth/me")).body.user.role, "admin");
});

/* ---------------- reviews ---------------- */
test("reviews: only after delivery, moderated, and they move the product rating", { skip }, async () => {
  const sara = browser();
  await sara("/api/auth/login", { method: "POST", body: { email: "sara@test.pk", password: "password123" } });
  assert.equal((await sara("/api/products/hair-oil-200/reviews", { method: "POST", body: { rating: 5, comment: "Great" } })).status, 403); // nothing delivered yet

  const placed = await sara("/api/orders", { method: "POST", body: orderOf([{ slug: "hair-oil-200", qty: 1 }]) });
  assert.equal((await sara("/api/orders/mine")).body.orders.length, 1);

  const admin = browser();
  await admin("/api/admin/auth/login", { method: "POST", body: { email: "admin@test.pk", password: "AdminPass123" } });
  await admin(`/api/admin/orders/${placed.body.order.id}`, { method: "PATCH", body: { status: "delivered" } });

  assert.equal((await sara("/api/products/hair-oil-200/reviews", { method: "POST", body: { rating: 2, comment: "Meh" } })).status, 201);
  assert.equal((await browser()("/api/products/hair-oil-200/reviews")).body.reviews.length, 0); // pending → invisible

  const pending = await admin("/api/admin/reviews?status=pending");
  await admin(`/api/admin/reviews/${pending.body.reviews[0]._id}`, { method: "PATCH", body: { status: "approved" } });
  assert.equal((await browser()("/api/products/hair-oil-200/reviews")).body.reviews.length, 1);

  const p = (await browser()("/api/products/hair-oil-200")).body.product;
  assert.equal(p.reviews, 11); // 10 historic + 1 new
  assert.equal(p.rating, Math.round(((4.8 * 10 + 2) / 11) * 10) / 10);
});

test("newsletter: the code is emailed once per address, and shown only if email fails", { skip }, async () => {
  const { setTransport } = await import("../services/mailer.js");
  const sent = [];
  let down = false;
  setTransport({ async sendMail(m) { if (down) throw new Error("SMTP down"); sent.push(m); } });
  const api = browser();
  const join = (email) => api("/api/newsletter", { method: "POST", body: { email } });
  try {
    const first = await join("a@b.pk");
    assert.equal(first.status, 201);
    assert.equal(first.body.code, undefined);
    assert.equal(sent.length, 1);
    assert.equal(sent[0].to, "a@b.pk");
    assert.ok(sent[0].text.includes("WELCOME5"));

    assert.equal((await join("a@b.pk")).status, 201);
    assert.equal(sent.length, 1, "no second email for the same address");

    down = true;
    assert.equal((await join("c@d.pk")).body.code, "WELCOME5");
    down = false;
    assert.equal((await join("c@d.pk")).body.code, undefined);
    assert.equal(sent.length, 2, "a failed send can be retried");

    assert.equal((await join("bad")).status, 400);
  } finally {
    setTransport(null);
  }
});

/* ---------------- order emails ---------------- */
test("order emails: confirmation on order, shipped once on shipping, never blocks the order", { skip }, async () => {
  const { setTransport } = await import("../services/mailer.js");
  const sent = [];
  let failNext = false;
  setTransport({
    async sendMail(msg) {
      if (failNext) { failNext = false; throw new Error("SMTP down"); }
      sent.push(msg);
    }
  });
  // mail is fire-and-forget, so wait for it to land
  const until = async (fn) => { for (let i = 0; i < 50 && !fn(); i++) await new Promise((r) => setTimeout(r, 20)); };

  try {
    await Product.create({ slug: "mail-test-oil", name: "Mail Test Oil", size: "100ml", category: "single", price: 500, stock: 20 });
    const api = browser();
    const withEmail = { ...customerBody, firstName: "<b>Hira</b>", email: "hira@example.pk" };

    // 1. an order with an email address -> one confirmation, HTML-escaped, with a link that holds no phone number
    const placed = await api("/api/orders", { method: "POST", body: orderOf([{ slug: "mail-test-oil", qty: 2 }], { customer: withEmail }) });
    assert.equal(placed.status, 201);
    await until(() => sent.length === 1);
    assert.equal(sent.length, 1);
    assert.equal(sent[0].to, "hira@example.pk");
    assert.ok(sent[0].subject.includes(placed.body.order.orderNumber));
    assert.ok(!sent[0].html.includes("<b>Hira</b>"), "customer text must be escaped");
    assert.ok(sent[0].html.includes("&lt;b&gt;Hira&lt;/b&gt;"));
    assert.ok(sent[0].text.includes("/track?orderNumber=" + placed.body.order.orderNumber));
    const link = sent[0].text.split("\n").find((l) => l.startsWith("Track your order:"));
    assert.ok(link && !link.includes("1234567") && !link.includes("phone"), "the phone number must not appear in the tracking link");

    // 2. no email address -> nothing is sent
    const noEmail = await api("/api/orders", { method: "POST", body: orderOf([{ slug: "mail-test-oil", qty: 1 }]) });
    assert.equal(noEmail.status, 201);
    await new Promise((r) => setTimeout(r, 100));
    assert.equal(sent.length, 1);

    // 3. a broken mail server must not break the order
    failNext = true;
    const survives = await api("/api/orders", { method: "POST", body: orderOf([{ slug: "mail-test-oil", qty: 1 }], { customer: withEmail }) });
    assert.equal(survives.status, 201);
    assert.ok(await Order.findOne({ orderNumber: survives.body.order.orderNumber }));

    // 4. shipping: one email on the change to "shipped", none when the order is saved again
    const admin = browser();
    await admin("/api/admin/auth/login", { method: "POST", body: { email: "admin@test.pk", password: "AdminPass123" } });
    const before = sent.length;
    const id = placed.body.order.id;
    assert.equal((await admin(`/api/admin/orders/${id}`, { method: "PATCH", body: { status: "confirmed" } })).status, 200);
    await new Promise((r) => setTimeout(r, 100));
    assert.equal(sent.length, before, "confirming an order sends nothing");

    assert.equal((await admin(`/api/admin/orders/${id}`, { method: "PATCH", body: { status: "shipped" } })).status, 200);
    await until(() => sent.length === before + 1);
    assert.equal(sent.length, before + 1);
    assert.ok(sent.at(-1).subject.includes("on its way"));

    assert.equal((await admin(`/api/admin/orders/${id}`, { method: "PATCH", body: { status: "shipped", note: "again" } })).status, 200);
    assert.equal((await admin(`/api/admin/orders/${id}`, { method: "PATCH", body: { paymentStatus: "paid" } })).status, 200);
    await new Promise((r) => setTimeout(r, 100));
    assert.equal(sent.length, before + 1, "re-saving a shipped order must not email again");
  } finally {
    setTransport(null);
  }
});

/* ---------------- password change ---------------- */
test("changing a password keeps this session and ends the others", { skip }, async () => {
  const here = browser(), other = browser();
  const email = "pw@test.pk";
  await here("/api/auth/register", { method: "POST", body: { name: "Pw User", email, password: "OldPass123" } });
  await other("/api/auth/login", { method: "POST", body: { email, password: "OldPass123" } });

  const change = (currentPassword) => here("/api/auth/password", { method: "POST", body: { currentPassword, newPassword: "NewPass456" } });
  assert.equal((await change("wrong-pass")).status, 400);
  assert.equal((await change("OldPass123")).status, 200);

  assert.equal((await here("/api/auth/me")).body.user.email, email);
  assert.equal((await other("/api/auth/me")).body.user, null);
  assert.equal((await other("/api/auth/login", { method: "POST", body: { email, password: "OldPass123" } })).status, 401);
  assert.equal((await other("/api/auth/login", { method: "POST", body: { email, password: "NewPass456" } })).status, 200);
  assert.equal((await other("/api/admin/auth/password", { method: "POST", body: {} })).status, 401);
});

/* ---------------- sitemap ---------------- */
test("sitemap lists the shop pages and active products only", { skip }, async () => {
  const res = await fetch(base + "/api/sitemap.xml");
  const xml = await res.text();
  assert.equal(res.status, 200);
  assert.match(res.headers.get("content-type"), /xml/);
  assert.match(xml, /<loc>http:\/\/localhost:5173\/shop<\/loc>/);
  assert.match(xml, /\/product\/hair-oil-200<\/loc>/);
  assert.doesNotMatch(xml, /hidden/);
  assert.doesNotMatch(xml, /checkout|cart|account/);
});

/* ---------------- readiness and cancellation ---------------- */
test("ready endpoint confirms the database answers", { skip }, async () => {
  const r = await browser()("/api/ready");
  assert.equal(r.status, 200);
  assert.equal(r.body.db, "connected");
});

test("two simultaneous cancellations return the stock only once", { skip }, async () => {
  await Product.create({ slug: "cancel-oil", name: "Cancel Oil", category: "single", price: 500, stock: 5 });
  const placed = await browser()("/api/orders", { method: "POST", body: orderOf([{ slug: "cancel-oil", qty: 2 }]) });
  const admin = browser();
  await admin("/api/admin/auth/login", { method: "POST", body: { email: "admin@test.pk", password: "AdminPass123" } });
  const cancel = () => admin(`/api/admin/orders/${placed.body.order.id}`, { method: "PATCH", body: { status: "cancelled" } });
  await Promise.all([cancel(), cancel(), cancel()]);
  assert.equal((await Product.findOne({ slug: "cancel-oil" })).stock, 5);
});

test("WELCOME5 works on the first order only, however the customer checks out", { skip }, async () => {
  await Coupon.updateOne({ code: "WELCOME5" }, { $setOnInsert: { code: "WELCOME5", type: "percent", value: 5 } }, { upsert: true });
  await Product.create({ slug: "first-oil", name: "First Oil", category: "single", price: 1000, stock: 10 });
  const items = [{ slug: "first-oil", qty: 1 }];
  const order = (api, phone, email = "") => api("/api/orders", { method: "POST", body: orderOf(items, { couponCode: "WELCOME5", customer: { ...customerBody, phone, email } }) });

  const first = await order(browser(), "0311-2223334", "New@Example.pk");
  assert.equal(first.status, 201);
  assert.equal(first.body.order.discount, 50);

  const samePhone = await order(browser(), "+923112223334");
  assert.equal(samePhone.status, 400);
  assert.ok(samePhone.body.errors.couponCode);
  assert.equal((await order(browser(), "0322-0000001", "new@example.pk")).status, 400);
  assert.equal((await Product.findOne({ slug: "first-oil" })).stock, 9, "a refused order must not hold stock");

  await Order.updateOne({ orderNumber: first.body.order.orderNumber }, { status: "cancelled" });
  assert.equal((await order(browser(), "0311-2223334")).status, 201, "a cancelled order doesn't count");

  const both = await Promise.all([order(browser(), "0333-7654321"), order(browser(), "0333-7654321")]);
  assert.ok(both.filter((r) => r.status === 201).length <= 1, "simultaneous checkouts get one discount at most");
});

test("password reset: single-use emailed link, no account disclosure, old sessions end", { skip }, async () => {
  const { setTransport } = await import("../services/mailer.js");
  const sent = [];
  setTransport({ async sendMail(m) { sent.push(m); } });
  const post = (api, path, body) => api(path, { method: "POST", body });
  try {
    const old = browser();
    await post(old, "/api/auth/register", { name: "Reset Me", email: "reset@test.pk", password: "oldpassword1" });

    const known = await post(browser(), "/api/auth/forgot-password", { email: "Reset@Test.pk" });
    const unknown = await post(browser(), "/api/auth/forgot-password", { email: "nobody@test.pk" });
    const admin = await post(browser(), "/api/auth/forgot-password", { email: "admin@test.pk" });
    assert.deepEqual(known.body, unknown.body);
    assert.deepEqual(known.body, admin.body);
    await new Promise((r) => setTimeout(r, 100));
    assert.equal(sent.length, 1, "only the real customer gets mail");
    await post(browser(), "/api/auth/forgot-password", { email: "reset@test.pk" });
    await new Promise((r) => setTimeout(r, 100));
    assert.equal(sent.length, 1, "cooldown between emails");

    const token = sent[0].text.match(/#token=([a-f0-9]{64})/)[1];
    assert.equal((await post(browser(), "/api/auth/reset-password", { token: "0".repeat(64), password: "newpassword1" })).status, 400);
    assert.equal((await post(browser(), "/api/auth/reset-password", { token, password: "short" })).status, 400);
    assert.equal((await post(browser(), "/api/auth/reset-password", { token, password: "newpassword1" })).status, 200);
    assert.equal((await post(browser(), "/api/auth/reset-password", { token, password: "another12345" })).status, 400, "link works once");

    assert.equal((await old("/api/auth/me")).body.user, null, "old session ended");
    assert.equal((await post(browser(), "/api/auth/login", { email: "reset@test.pk", password: "oldpassword1" })).status, 401);
    assert.equal((await post(browser(), "/api/auth/login", { email: "reset@test.pk", password: "newpassword1" })).status, 200);

    await User.updateOne({ email: "reset@test.pk" }, { resetSentAt: null });
    await post(browser(), "/api/auth/forgot-password", { email: "reset@test.pk" });
    await new Promise((r) => setTimeout(r, 100));
    const expired = sent[1].text.match(/#token=([a-f0-9]{64})/)[1];
    await User.updateOne({ email: "reset@test.pk" }, { resetExpiresAt: new Date(Date.now() - 1000) });
    assert.equal((await post(browser(), "/api/auth/reset-password", { token: expired, password: "newpassword2" })).status, 400);
  } finally {
    setTransport(null);
  }
});

test("a slow first save cannot give two first-order discounts", { skip }, async () => {
  await Product.create({ slug: "slow-oil", name: "Slow Oil", category: "single", price: 1000, stock: 10 });
  const create = Order.create;
  let calls = 0;
  Order.create = async function (...a) {
    if (++calls === 1) { const doc = new Order(a[0]); await new Promise((r) => setTimeout(r, 300)); return doc.save(); }
    return create.apply(this, a);
  };
  try {
    const send = () => browser()("/api/orders", { method: "POST", body: orderOf([{ slug: "slow-oil", qty: 1 }], { couponCode: "WELCOME5", customer: { ...customerBody, phone: "0346-7778889" } }) });
    const r = await Promise.all([send(), send()]);
    assert.equal(r.filter((x) => x.status === 201).length, 1);
    assert.equal((await Product.findOne({ slug: "slow-oil" })).stock, 9);
  } finally {
    Order.create = create;
  }
});

test("newsletter sign-up is copied to the Brevo list once, and a failure is retried next time", { skip }, async () => {
  const { env } = await import("../config/env.js");
  const real = globalThis.fetch;
  const added = [];
  let status = 500;
  env.brevo.apiKey = "k"; env.brevo.listId = 7;
  globalThis.fetch = (url, o) => {
    if (!String(url).startsWith("https://api.brevo.com/")) return real(url, o);
    added.push(JSON.parse(o.body).email);
    return Promise.resolve(new Response(status === 204 ? null : "boom", { status }));
  };
  const join = async () => {
    assert.equal((await browser()("/api/newsletter", { method: "POST", body: { email: "sync@test.pk" } })).status, 201);
    await new Promise((r) => setTimeout(r, 150));
  };
  const originalError = console.error;
  console.error = () => {};
  try {
    await join();             // Brevo is down: sign-up still succeeds
    status = 204;
    await join();             // retried and added
    await join();             // already added: no further call
    assert.deepEqual(added, ["sync@test.pk", "sync@test.pk"]);
  } finally {
    globalThis.fetch = real; console.error = originalError; env.brevo.apiKey = ""; env.brevo.listId = 0;
  }
});

/* ---------------- payment screenshots ---------------- */
test("admin: a payment screenshot marks the order paid, confirms it and stays private", { skip }, async () => {
  const PaymentScreenshot = (await import("../models/PaymentScreenshot.js")).default;
  await Product.create({ slug: "proof-oil", name: "Proof Oil", category: "single", price: 1000, stock: 20 });
  const place = async () => (await browser()("/api/orders", { method: "POST", body: orderOf([{ slug: "proof-oil", qty: 1 }], { paymentMethod: "bank" }) })).body.order;

  const login = await fetch(`${base}/api/admin/auth/login`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ email: "admin@test.pk", password: "AdminPass123" }) });
  const cookie = login.headers.getSetCookie().map((c) => c.split(";")[0]).join("; ");
  const png = Buffer.concat([Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]), Buffer.alloc(40, 7)]);
  const attach = (id, { bytes = png, type = "image/png", confirm = "true", headers = { cookie } } = {}) => {
    const form = new FormData();
    form.append("image", new Blob([bytes], { type }), "proof.png");
    form.append("confirm", confirm);
    return fetch(`${base}/api/admin/orders/${id}/screenshots`, { method: "POST", headers, body: form });
  };
  const get = (path, headers = { cookie }) => fetch(base + path, { headers });

  const order = await place();
  assert.equal((await attach(order.id, { headers: {} })).status, 401);
  assert.equal((await attach(order.id, { bytes: Buffer.from("<script>not an image</script>") })).status, 400);
  assert.equal(await PaymentScreenshot.countDocuments(), 0);

  const res = await attach(order.id);
  assert.equal(res.status, 201);
  const { order: updated, screenshot } = await res.json();
  assert.equal(updated.paymentStatus, "paid");
  assert.equal(updated.status, "confirmed");

  // what the customer sees: the new status, never the screenshot
  const seen = (await browser()(`/api/orders/track?orderNumber=${order.orderNumber}&phone=03001234567`)).body.order;
  assert.equal(seen.status, "confirmed");
  assert.equal(seen.paymentStatus, "paid");
  assert.equal(seen.statusHistory.at(-1).note, "Payment received");
  assert.ok(!JSON.stringify(seen).includes(screenshot.id));

  const list = await (await get(`/api/admin/orders/${order.id}/screenshots`)).json();
  assert.equal(list.screenshots.length, 1);
  assert.deepEqual(Object.keys(list.screenshots[0]).sort(), ["createdAt", "from", "id", "size", "usedOn"]);
  assert.ok(JSON.stringify(await PaymentScreenshot.findById(screenshot.id).lean()).length < 1000, "the database holds a reference, not the image");
  const image = await get(`/api/admin/screenshots/${screenshot.id}/image`);
  assert.equal(image.headers.get("content-type"), "image/png");
  assert.deepEqual(Buffer.from(await image.arrayBuffer()), png);
  assert.equal((await get(`/api/admin/screenshots/${screenshot.id}/image`, {})).status, 401);

  // a second one never moves an order backwards or adds a second "confirmed"
  const again = (await (await attach(order.id)).json()).order;
  assert.equal(again.statusHistory.filter((h) => h.status === "confirmed").length, 1);

  // without "confirm" only the payment changes
  const other = await place();
  const paidOnly = (await (await attach(other.id, { confirm: "false" })).json()).order;
  assert.equal(paidOnly.status, "pending");
  assert.equal(paidOnly.paymentStatus, "paid");

  const gone = await fetch(`${base}/api/admin/screenshots/${screenshot.id}`, { method: "DELETE", headers: { cookie } });
  assert.equal(gone.status, 200);
  assert.equal((await get(`/api/admin/screenshots/${screenshot.id}/image`)).status, 404);

  await fetch(`${base}/api/admin/orders/${other.id}`, { method: "PATCH", headers: { cookie, "Content-Type": "application/json" }, body: JSON.stringify({ status: "cancelled" }) });
  assert.equal((await attach(other.id)).status, 409);
});

test("customer payment screenshot: waits for an admin, can be rejected and sent again, never pays by itself", { skip }, async () => {
  const PaymentScreenshot = (await import("../models/PaymentScreenshot.js")).default;
  await Product.create({ slug: "send-oil", name: "Send Oil", category: "single", price: 1000, stock: 20 });
  const place = async (paymentMethod = "bank") => (await browser()("/api/orders", { method: "POST", body: orderOf([{ slug: "send-oil", qty: 1 }], { paymentMethod }) })).body.order;
  const login = await fetch(`${base}/api/admin/auth/login`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ email: "admin@test.pk", password: "AdminPass123" }) });
  const cookie = login.headers.getSetCookie().map((c) => c.split(";")[0]).join("; ");
  const png = Buffer.concat([Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]), Buffer.alloc(40, 9)]);
  const send = async (orderNumber, { phone = "03001234567", bytes = png, field = "phone" } = {}) => {
    const form = new FormData();
    form.append("orderNumber", orderNumber);
    form.append(field, phone);
    form.append("image", new Blob([bytes], { type: "image/png" }), "proof.png");
    const res = await fetch(`${base}/api/orders/payment-proof`, { method: "POST", body: form });
    return { status: res.status, body: await res.json() };
  };
  const admin = async (path, body, headers = { cookie }) => {
    const res = await fetch(`${base}/api/admin${path}`, { method: body ? "POST" : "GET", headers: { ...headers, "Content-Type": "application/json" }, body: body && JSON.stringify(body) });
    return { status: res.status, body: await res.json() };
  };

  const order = await place();
  assert.equal((await send(order.orderNumber, { phone: "03009999999" })).status, 404); // someone else's order
  assert.equal((await send(order.orderNumber, { field: "phone[$ne]", phone: "x" })).status, 400);
  assert.equal((await send(order.orderNumber, { bytes: Buffer.from("not an image at all") })).status, 400);
  assert.equal((await send((await place("cod")).orderNumber)).status, 409);

  const sent = await send(order.orderNumber);
  assert.equal(sent.status, 201);
  assert.deepEqual([sent.body.order.paymentStatus, sent.body.order.status, sent.body.order.proof], ["pending", "pending", { status: "review", reason: "", emailed: false, left: 2 }]);
  assert.ok((await admin("/orders?payment=review")).body.orders.some((o) => o.id === order.id));

  const review = `/orders/${order.id}/payment-review`;
  assert.equal((await admin(review, { approve: true }, {})).status, 401);
  assert.equal((await admin(review, { approve: false })).status, 400); // a reason is needed
  const rejected = (await admin(review, { approve: false, reason: "Amount doesn't match" })).body.order;
  assert.deepEqual([rejected.paymentStatus, rejected.proof.status, rejected.proof.reason], ["pending", "rejected", "Amount doesn't match"]);
  assert.equal((await admin(review, { approve: true })).status, 409); // already answered

  assert.equal((await send(order.orderNumber)).body.order.proof.status, "review");
  // the reason is also emailed when the order has an address, and the admin is told whether it went
  const { setTransport } = await import("../services/mailer.js");
  const mails = [];
  setTransport({ async sendMail(m) { mails.push(m); } });
  await Order.updateOne({ _id: order.id }, { $set: { "customer.email": "buyer@test.pk" } });
  const again = (await admin(review, { approve: false, reason: "Payment <b>not</b> received" })).body.order;
  setTransport(null);
  assert.equal(rejected.proof.emailed, false); // the first rejection had no address to write to
  assert.equal(again.proof.emailed, true);
  assert.equal(mails.length, 1);
  assert.equal(mails[0].to, "buyer@test.pk");
  assert.match(mails[0].text, /Reason: Payment <b>not<\/b> received/);
  assert.ok(!mails[0].html.includes("<b>not</b>"));
  assert.equal((await send(order.orderNumber)).status, 201);

  const approved = (await admin(review, { approve: true })).body.order;
  assert.deepEqual([approved.paymentStatus, approved.status, approved.proof.status], ["paid", "confirmed", "none"]);
  assert.equal(approved.statusHistory.at(-1).note, "Payment received");
  assert.equal((await send(order.orderNumber)).status, 409); // already paid

  // the same image on another order is pointed out, and only three uploads are accepted
  const other = await place();
  const codes = [];
  for (let i = 0; i < 4; i++) codes.push((await send(other.orderNumber)).status);
  assert.deepEqual(codes, [201, 201, 201, 409]);
  assert.equal(await PaymentScreenshot.countDocuments({ order: other.id }), 3);
  const { screenshots } = (await admin(`/orders/${other.id}/screenshots`)).body;
  assert.equal(screenshots[0].from, "customer");
  assert.equal(screenshots[0].usedOn, order.orderNumber);
});

test("admin session: ends when idle, moves on with activity, never outlives 12 hours", { skip }, async () => {
  const { default: jwt } = await import("jsonwebtoken");
  const { env } = await import("../config/env.js");
  const { ADMIN_COOKIE, ADMIN_MAX } = await import("../middleware/auth.js");
  const min = 60 * 1000;
  const boss = await User.findOne({ email: "admin@test.pk" });
  const now = Date.now();
  // a session that started and was last used some minutes ago
  const visit = async ({ startedAgo, usedAgo, idle = env.adminIdleMinutes + 3, start = now - startedAgo * min }) => {
    const token = jwt.sign({ sub: String(boss._id), role: "admin", v: boss.tokenVersion || 0, start, iat: Math.floor((now - usedAgo * min) / 1000), exp: Math.floor((now + (idle - usedAgo) * min) / 1000) }, env.jwtAdminSecret);
    const res = await fetch(`${base}/api/admin/auth/me`, { headers: { cookie: `${ADMIN_COOKIE}=${token}` } });
    const set = res.headers.getSetCookie().find((c) => c.startsWith(`${ADMIN_COOKIE}=`));
    return { status: res.status, body: await res.json(), renewed: set && jwt.decode(set.split(";")[0].split("=")[1]) };
  };

  assert.equal((await visit({ startedAgo: 60, usedAgo: 40 })).status, 401); // left alone too long
  assert.equal((await visit({ startedAgo: 5, usedAgo: 5, start: null, idle: 720 })).status, 401); // the old 12 hour kind

  const fresh = await visit({ startedAgo: 0.2, usedAgo: 0.2 });
  assert.equal(fresh.status, 200);
  assert.equal(fresh.renewed, undefined); // not on every single request

  const active = await visit({ startedAgo: 100, usedAgo: 10 });
  assert.equal(active.status, 200);
  assert.equal(active.renewed.start, now - 100 * min); // still counted from the login
  assert.ok(Math.abs(active.renewed.exp * 1000 - (Date.now() + (env.adminIdleMinutes + 3) * min)) < 10000);
  assert.equal(active.body.session.idleMinutes, env.adminIdleMinutes);

  const late = await visit({ startedAgo: 710, usedAgo: 2 });
  assert.ok(late.renewed.exp * 1000 <= now - 710 * min + ADMIN_MAX + 1000);
});
