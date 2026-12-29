import Order from "../models/Order.js";
import Product from "../models/Product.js";
import Coupon from "../models/Coupon.js";
import Counter from "../models/Counter.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { badRequest, conflict, notFound } from "../utils/ApiError.js";
import { buildQuote } from "../services/quote.js";
import { FIRST_ORDER_CODES, hasEarlierOrder, oneAtATime } from "../services/firstOrder.js";
import { toOrderDTO } from "../utils/dto.js";
import { sendOrderPlacedEmail } from "../services/orderEmails.js";

const digits = (s = "") => String(s).replace(/\D/g, "").slice(-10);

export const createOrder = asyncHandler(async (req, res) => {
  const { items, couponCode, customer, shipping, paymentMethod } = req.body;

  // 1. Price everything on the server. Client-sent prices don't exist in this API.
  const who = { userId: req.user?._id, phone: customer.phone, emails: [customer.email, req.user?.email] };
  const q = await buildQuote(items, couponCode, who);
  if (q.removed.length) throw badRequest("Some products are no longer available. Please review your cart.");
  const short = q.lines.find((l) => !l.inStock);
  if (short) throw conflict(short.stock > 0 ? `Only ${short.stock} of ${short.name} left in stock.` : `${short.name} is out of stock.`);
  if (couponCode && !q.couponApplied) throw badRequest(q.couponError || "That code isn't valid.", { couponCode: q.couponError || "That code isn't valid." });

  // 2. Reserve stock with atomic conditional updates (two shoppers can't both take the last bottle).
  const reserved = [];
  let couponReserved = false;
  try {
    for (const l of q.lines) {
      const r = await Product.updateOne({ _id: l.product, isActive: true, stock: { $gte: l.qty } }, { $inc: { stock: -l.qty } });
      if (r.modifiedCount !== 1) throw conflict(`Sorry, ${l.name} just sold out. Please update your cart.`);
      reserved.push(l);
    }
    if (q.coupon) {
      // increment first, then check the limit: a single atomic update, so two shoppers can't both take the last use
      const c = await Coupon.findOneAndUpdate({ _id: q.coupon._id, isActive: true }, { $inc: { usedCount: 1 } }, { returnDocument: "after" });
      if (!c) throw badRequest("That code isn't valid.");
      if (c.usageLimit > 0 && c.usedCount > c.usageLimit) {
        await Coupon.updateOne({ _id: c._id }, { $inc: { usedCount: -1 } });
        throw badRequest("This code has been fully used.");
      }
      couponReserved = true;
    }

    // 3. Create the order (price captured per line, so later price edits never change old orders).
    const seq = await Counter.next("order");
    const data = {
      orderNumber: `EP-${String(seq).padStart(6, "0")}`,
      user: req.user?._id || null,
      items: q.lines.map(({ product, slug, name, size, image, price, qty }) => ({ product, slug, name, size, image, price, qty })),
      customer,
      shipping,
      paymentMethod,
      subtotal: q.subtotal,
      discount: q.discount,
      couponCode: q.couponCode,
      shippingFee: q.shipping,
      total: q.total,
      statusHistory: [{ status: "pending", note: "Order placed" }]
    };

    // A first-order code is checked again and the order saved as one step, so two checkouts can't both use it.
    const order = !FIRST_ORDER_CODES.includes(q.couponCode)
      ? await Order.create(data)
      : await oneAtATime(async () => {
          if (await hasEarlierOrder(who)) {
            const message = `${q.couponCode} is only for your first order.`;
            throw badRequest(message, { couponCode: message });
          }
          return Order.create(data);
        });

    const bank = paymentMethod === "bank" ? q.settings.bank : null;
    res.status(201).json({ order: toOrderDTO(order), bank });

    // Not awaited on purpose: the customer already has their confirmation, and a mail failure must never undo an order.
    sendOrderPlacedEmail(order, bank);
  } catch (err) {
    // roll back whatever we reserved
    await Promise.all(reserved.map((l) => Product.updateOne({ _id: l.product }, { $inc: { stock: l.qty } })));
    if (couponReserved) await Coupon.updateOne({ _id: q.coupon._id, usedCount: { $gt: 0 } }, { $inc: { usedCount: -1 } });
    throw err;
  }
});

/** Guests prove an order is theirs with its number and the phone number used at checkout. */
export async function findGuestOrder({ orderNumber, phone }) {
  const order = await Order.findOne({ orderNumber: String(orderNumber).toUpperCase() });
  if (!order || digits(order.customer.phone) !== digits(phone)) throw notFound("We couldn't find an order with those details.");
  return order;
}

export const trackOrder = asyncHandler(async (req, res) => {
  res.json({ order: toOrderDTO(await findGuestOrder(req.query)) });
});

export const myOrders = asyncHandler(async (req, res) => {
  const orders = await Order.find({ user: req.user._id }).sort({ createdAt: -1 }).limit(100);
  res.json({ orders: orders.map(toOrderDTO) });
});
