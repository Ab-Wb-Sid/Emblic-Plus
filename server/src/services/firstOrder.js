import Order from "../models/Order.js";

/** Coupon codes that only work on a customer's first order. */
export const FIRST_ORDER_CODES = ["WELCOME5"];

const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/**
 * Has this person ordered before? Matched on account, phone number (last 10 digits) or email,
 * so checking out as a guest doesn't reset it. Cancelled orders don't count.
 * @param who {userId, phone, emails}
 */
export async function hasEarlierOrder({ userId, phone, emails = [] }) {
  const or = [];
  if (userId) or.push({ user: userId });
  const d = String(phone || "").replace(/\D/g, "").slice(-10);
  if (d.length === 10) or.push({ "customer.phone": new RegExp(`${d.slice(0, 3)}-?${d.slice(3)}$`) });
  for (const e of emails) if (e) or.push({ "customer.email": new RegExp(`^${esc(e.trim())}$`, "i") });
  if (!or.length) return false;
  return Boolean(await Order.exists({ $or: or, status: { $ne: "cancelled" } }));
}

let queue = Promise.resolve();
/**
 * Runs one first-order checkout at a time, so "has this person ordered?" and saving the order can't interleave.
 * In memory: correct while the API runs as a single instance.
 */
export function oneAtATime(task) {
  const result = queue.then(task);
  queue = result.catch(() => {});
  return result;
}
