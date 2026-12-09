import test from "node:test";
import assert from "node:assert/strict";
import { computeTotals } from "../utils/pricing.js";

const settings = { shippingFee: 250, freeShippingAt: 3000 };
const line = (price, qty = 1) => ({ price, qty });
const pct = (value, extra = {}) => ({ code: "T", type: "percent", value, isActive: true, usedCount: 0, usageLimit: 0, minSubtotal: 0, expiresAt: null, ...extra });

test("empty cart costs nothing, shipping included", () => {
  const t = computeTotals({ lines: [], settings });
  assert.deepEqual([t.subtotal, t.shipping, t.total], [0, 0, 0]);
});

test("below the free-shipping line: PKR 250 delivery is added", () => {
  const t = computeTotals({ lines: [line(1450)], settings });
  assert.equal(t.shipping, 250);
  assert.equal(t.total, 1700);
});

test("at or above PKR 3,000 shipping is free", () => {
  assert.equal(computeTotals({ lines: [line(3000)], settings }).shipping, 0);
  assert.equal(computeTotals({ lines: [line(3750)], settings }).total, 3750);
});

test("quantities multiply", () => {
  assert.equal(computeTotals({ lines: [line(1450, 3)], settings }).subtotal, 4350);
});

test("EMBLIC10 takes 10% off the subtotal", () => {
  const t = computeTotals({ lines: [line(1450)], coupon: pct(10), settings });
  assert.equal(t.discount, 145);
  assert.equal(t.total, 1450 - 145 + 250);
  assert.equal(t.couponApplied, true);
});

test("free shipping is judged AFTER the discount (same as the original static site)", () => {
  const t = computeTotals({ lines: [line(3250)], coupon: pct(10), settings }); // 3250 - 325 = 2925 < 3000
  assert.equal(t.shipping, 250);
});

test("expired coupon is refused with a reason", () => {
  const t = computeTotals({ lines: [line(1450)], coupon: pct(10, { expiresAt: new Date("2020-01-01") }), settings });
  assert.equal(t.discount, 0);
  assert.match(t.couponError, /expired/i);
});

test("coupon that reached its usage limit is refused", () => {
  const t = computeTotals({ lines: [line(1450)], coupon: pct(10, { usageLimit: 5, usedCount: 5 }), settings });
  assert.equal(t.couponApplied, false);
});

test("inactive coupon is refused", () => {
  assert.equal(computeTotals({ lines: [line(1450)], coupon: pct(10, { isActive: false }), settings }).couponApplied, false);
});

test("minimum spend is enforced", () => {
  const t = computeTotals({ lines: [line(1450)], coupon: pct(10, { minSubtotal: 2000 }), settings });
  assert.equal(t.couponApplied, false);
  assert.match(t.couponError, /2,000/);
});

test("fixed coupon can never push the subtotal below zero", () => {
  const t = computeTotals({ lines: [line(500)], coupon: { ...pct(0), type: "fixed", value: 9999 }, settings });
  assert.equal(t.discount, 500);
  assert.equal(t.total, 250);
});

test("percent above 100 is capped", () => {
  assert.equal(computeTotals({ lines: [line(1000)], coupon: pct(500), settings }).discount, 1000);
});
