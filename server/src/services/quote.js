import Product from "../models/Product.js";
import Coupon from "../models/Coupon.js";
import Settings from "../models/Settings.js";
import { FIRST_ORDER_CODES, hasEarlierOrder } from "./firstOrder.js";
import { computeTotals } from "../utils/pricing.js";

/**
 * Turns [{slug, qty}] + optional coupon code into a fully priced cart,
 * using ONLY database prices. Shared by /cart/quote and /orders.
 */
export async function buildQuote(items, couponCode, who = {}) {
  const settings = await Settings.get();

  // merge duplicate slugs, cap qty
  const wanted = new Map();
  for (const { slug, qty } of items) wanted.set(slug, Math.min(20, (wanted.get(slug) || 0) + qty));

  const products = await Product.find({ slug: { $in: [...wanted.keys()] }, isActive: true });
  const bySlug = new Map(products.map((p) => [p.slug, p]));

  const lines = [];
  const removed = [];
  for (const [slug, qty] of wanted) {
    const p = bySlug.get(slug);
    if (!p) { removed.push(slug); continue; }
    lines.push({
      product: p._id,
      slug: p.slug,
      name: p.name,
      size: p.size,
      image: p.images?.[0] || "",
      price: p.price,
      qty,
      lineTotal: p.price * qty,
      stock: p.stock,
      inStock: p.stock >= qty
    });
  }

  const coupon = couponCode ? await Coupon.findOne({ code: couponCode.toUpperCase() }) : null;
  const couponMissing = Boolean(couponCode) && !coupon;
  const notFirst = Boolean(coupon) && FIRST_ORDER_CODES.includes(coupon.code) && (await hasEarlierOrder(who));
  const totals = computeTotals({ lines, coupon: notFirst ? null : coupon, settings });

  return {
    lines,
    removed,
    coupon,
    ...totals,
    couponCode: totals.couponApplied ? coupon.code : null,
    couponError: couponMissing ? "That code isn't valid." : notFirst ? `${coupon.code} is only for your first order.` : totals.couponError,
    shippingFee: settings.shippingFee,
    freeShippingAt: settings.freeShippingAt,
    settings
  };
}

/** What we send to the browser (no coupon doc / settings / internal ids). */
export const publicQuote = ({ coupon, settings, ...q }) => ({
  ...q,
  lines: q.lines.map(({ product, ...l }) => l)
});
