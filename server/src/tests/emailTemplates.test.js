import test from "node:test";
import assert from "node:assert/strict";
import { orderConfirmation, orderShipped, esc } from "../services/emailTemplates.js";
import { setTransport, sendMail } from "../services/mailer.js";

const order = {
  orderNumber: "EP-000042",
  paymentMethod: "bank",
  paymentStatus: "pending",
  items: [
    { name: "Hair Oil", size: "200ml", price: 1450, qty: 2 },
    { name: "Gift Set", size: "", price: 3000, qty: 1 }
  ],
  customer: { firstName: "Ayesha", lastName: "Khan", phone: "0300-1234567", email: "a@b.pk" },
  shipping: { address: "House 12, DHA", city: "Lahore", postal: "54000" },
  subtotal: 5900,
  discount: 590,
  couponCode: "EMBLIC10",
  shippingFee: 0,
  total: 5310
};
const bank = { bankName: "HBL", accountTitle: "Emblic Plus", accountNumber: "1234", iban: "", jazzcash: "0300-0000000", easypaisa: "" };

test("esc neutralises HTML", () => {
  assert.equal(esc(`<script>"x"&'y'</script>`), "&lt;script&gt;&quot;x&quot;&amp;&#39;y&#39;&lt;/script&gt;");
});

test("confirmation email shows lines, discount, free delivery, total and bank details", () => {
  const m = orderConfirmation(order, { bank, trackUrl: "https://shop.pk/track?orderNumber=EP-000042" });
  assert.ok(m.subject.includes("EP-000042"));
  for (const part of ["Hair Oil", "Gift Set", "EMBLIC10", "Free", "PKR 5,310", "HBL", "JazzCash", "0300-0000000"]) {
    assert.ok(m.html.includes(part), `html missing ${part}`);
    assert.ok(m.text.includes(part), `text missing ${part}`);
  }
  assert.ok(!m.html.includes("IBAN"), "empty bank fields are left out");
  assert.ok(m.html.includes("https://shop.pk/track?orderNumber=EP-000042"));
});

test("cash-on-delivery confirmation has no bank block", () => {
  const m = orderConfirmation({ ...order, paymentMethod: "cod" }, { bank });
  assert.ok(m.text.includes("Cash on delivery"));
  assert.ok(!m.text.includes("HBL"));
});

test("shipped email reminds COD customers of the amount, but not paid orders", () => {
  const cod = orderShipped({ ...order, paymentMethod: "cod" });
  assert.ok(cod.text.includes("keep PKR 5,310 ready"));
  const paid = orderShipped({ ...order, paymentMethod: "cod", paymentStatus: "paid" });
  assert.ok(!paid.text.includes("keep PKR"));
});

test("sendMail never throws, and reports whether it sent", async () => {
  const sent = [];
  setTransport({ async sendMail(m) { sent.push(m); } });
  assert.equal(await sendMail({ to: "a@b.pk", subject: "s", text: "t", html: "h" }), true);
  assert.equal(sent.length, 1);
  assert.equal(await sendMail({ to: "", subject: "s", text: "t" }), false);

  const realError = console.error;
  console.error = () => {};
  try {
    setTransport({ async sendMail() { throw new Error("boom"); } });
    assert.equal(await sendMail({ to: "a@b.pk", subject: "s", text: "t" }), false);
  } finally {
    console.error = realError;
    setTransport(null);
  }
});
