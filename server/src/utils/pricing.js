/**
 * THE ONLY place where money is calculated.
 * Used by /cart/quote (what the shopper sees) and /orders (what is charged),
 * so the two can never disagree. Nothing in here trusts the browser.
 */

export function checkCoupon(coupon, subtotal, now = new Date()) {
  if (!coupon || !coupon.isActive) return { ok: false, reason: "That code isn't valid." };
  if (coupon.expiresAt && new Date(coupon.expiresAt) < now) return { ok: false, reason: "This code has expired." };
  if (coupon.usageLimit > 0 && coupon.usedCount >= coupon.usageLimit)
    return { ok: false, reason: "This code has been fully used." };
  if (coupon.minSubtotal && subtotal < coupon.minSubtotal)
    return { ok: false, reason: `Spend at least PKR ${coupon.minSubtotal.toLocaleString("en-PK")} to use this code.` };
  return { ok: true };
}

export function couponDiscount(coupon, subtotal) {
  if (coupon.type === "fixed") return Math.min(Math.round(coupon.value), subtotal);
  return Math.round((subtotal * Math.min(coupon.value, 100)) / 100);
}

/**
 * @param {{price:number, qty:number}[]} lines
 * @param {object|null} coupon  Coupon document (or plain object) or null
 * @param {{shippingFee:number, freeShippingAt:number}} settings
 */
export function computeTotals({ lines, coupon = null, settings, now = new Date() }) {
  const subtotal = lines.reduce((sum, l) => sum + l.price * l.qty, 0);

  let discount = 0;
  let couponError = null;
  let couponApplied = false;
  if (coupon) {
    const check = checkCoupon(coupon, subtotal, now);
    if (check.ok) {
      discount = couponDiscount(coupon, subtotal);
      couponApplied = true;
    } else {
      couponError = check.reason;
    }
  }

  const afterDiscount = subtotal - discount;
  const shipping = subtotal === 0 || afterDiscount >= settings.freeShippingAt ? 0 : settings.shippingFee;

  return { subtotal, discount, shipping, total: afterDiscount + shipping, couponApplied, couponError };
}
