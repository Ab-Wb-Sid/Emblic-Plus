import crypto from "node:crypto";
import fs from "node:fs/promises";
import path from "node:path";
import Product from "../models/Product.js";
import Order from "../models/Order.js";
import Coupon from "../models/Coupon.js";
import Review from "../models/Review.js";
import User from "../models/User.js";
import Settings from "../models/Settings.js";
import Subscriber from "../models/Subscriber.js";
import { env } from "../config/env.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { ApiError, badRequest, conflict, notFound } from "../utils/ApiError.js";
import { toOrderDTO, escapeRegex, clampInt } from "../utils/dto.js";
import { UPLOAD_DIR } from "../utils/paths.js";
import { recomputeRating } from "./reviews.controller.js";
import { uploadToCloudinary } from "../services/cloudinary.js";
import { sendOrderShippedEmail } from "../services/orderEmails.js";

const paged = (req, def = 20) => {
  const page = clampInt(req.query.page, 1, 1, 10000);
  const limit = clampInt(req.query.limit, def, 1, 100);
  return { page, limit, skip: (page - 1) * limit };
};
const pageInfo = (total, page, limit) => ({ total, page, pages: Math.max(1, Math.ceil(total / limit)) });

/* ======================= STATS ======================= */
const PKT_OFFSET_MS = 5 * 60 * 60 * 1000; // Pakistan Standard Time, UTC+5, no DST
const startOfDayPKT = (daysAgo = 0) => {
  const local = new Date(Date.now() + PKT_OFFSET_MS);
  return new Date(Date.UTC(local.getUTCFullYear(), local.getUTCMonth(), local.getUTCDate() - daysAgo) - PKT_OFFSET_MS);
};

export const stats = asyncHandler(async (_req, res) => {
  const settings = await Settings.get();
  const live = { status: { $ne: "cancelled" } };
  const today = startOfDayPKT(0);
  const since7 = startOfDayPKT(6);
  const since30 = startOfDayPKT(29);
  const since14 = startOfDayPKT(13);

  const revenueSince = async (from) => {
    const [r] = await Order.aggregate([
      { $match: { ...live, createdAt: { $gte: from } } },
      { $group: { _id: null, revenue: { $sum: "$total" }, orders: { $sum: 1 } } }
    ]);
    return { revenue: r?.revenue || 0, orders: r?.orders || 0 };
  };

  const [todayStats, week, month, pending, paymentsToCheck, totalOrders, customers, lowStock, daily, top, statusRows] = await Promise.all([
    revenueSince(today),
    revenueSince(since7),
    revenueSince(since30),
    Order.countDocuments({ status: "pending" }),
    Order.countDocuments({ proofStatus: "review" }),
    Order.countDocuments(),
    User.countDocuments({ role: "customer" }),
    Product.find({ stock: { $lte: settings.lowStockThreshold } }).sort({ stock: 1 }).select("name slug stock isActive").lean(),
    Order.find({ ...live, createdAt: { $gte: since14 } }).select("createdAt total").lean(),
    Order.aggregate([
      { $match: live },
      { $unwind: "$items" },
      { $group: { _id: "$items.slug", qty: { $sum: "$items.qty" } } },
      { $sort: { qty: -1 } },
      { $limit: 5 }
    ]),
    Order.aggregate([{ $group: { _id: "$status", count: { $sum: 1 } } }])
  ]);

  const names = new Map((await Product.find({ slug: { $in: top.map((t) => t._id) } }).select("slug name").lean()).map((p) => [p.slug, p.name]));

  // fill days with no orders so the chart has no gaps
  const byDay = new Map();
  for (const o of daily) {
    const key = new Date(o.createdAt.getTime() + PKT_OFFSET_MS).toISOString().slice(0, 10);
    const d = byDay.get(key) || { revenue: 0, orders: 0 };
    d.revenue += o.total; d.orders += 1;
    byDay.set(key, d);
  }
  const dailyRevenue = Array.from({ length: 14 }, (_, i) => {
    const d = new Date(startOfDayPKT(13 - i).getTime() + PKT_OFFSET_MS);
    const key = d.toISOString().slice(0, 10);
    return { date: key, revenue: byDay.get(key)?.revenue || 0, orders: byDay.get(key)?.orders || 0 };
  });

  res.json({
    today: todayStats,
    week,
    month,
    pendingOrders: pending,
    paymentsToCheck,
    totalOrders,
    totalCustomers: customers,
    lowStock: lowStock.map((p) => ({ name: p.name, slug: p.slug, stock: p.stock, isActive: p.isActive })),
    lowStockThreshold: settings.lowStockThreshold,
    dailyRevenue,
    topProducts: top.map((t) => ({ slug: t._id, name: names.get(t._id) || t._id, qty: t.qty })),
    statusCounts: Object.fromEntries(statusRows.map((s) => [s._id, s.count]))
  });
});

/* ======================= PRODUCTS ======================= */
export const listProducts = asyncHandler(async (_req, res) => {
  res.json({ products: await Product.find().sort({ sortOrder: 1, createdAt: 1 }).lean() });
});

export const getProduct = asyncHandler(async (req, res) => {
  const p = await Product.findById(req.params.id).lean();
  if (!p) throw notFound("Product not found");
  res.json({ product: p });
});

export const createProduct = asyncHandler(async (req, res) => {
  const product = await Product.create(req.body);
  res.status(201).json({ product });
});

export const updateProduct = asyncHandler(async (req, res) => {
  const product = await Product.findByIdAndUpdate(req.params.id, { $set: req.body }, { returnDocument: "after", runValidators: true });
  if (!product) throw notFound("Product not found");
  res.json({ product });
});

export const deleteProduct = asyncHandler(async (req, res) => {
  const product = await Product.findByIdAndDelete(req.params.id);
  if (!product) throw notFound("Product not found");
  await Review.deleteMany({ product: product._id });
  res.json({ ok: true });
});

/* ======================= ORDERS ======================= */
export const listOrders = asyncHandler(async (req, res) => {
  const { status, payment, q, from, to } = req.query;
  const { page, limit, skip } = paged(req);
  const filter = {};
  if (status) filter.status = status;
  if (payment === "review") filter.proofStatus = "review";
  else if (payment) filter.paymentStatus = payment;
  if (from || to) {
    filter.createdAt = {};
    if (from) filter.createdAt.$gte = new Date(`${from}T00:00:00+05:00`);
    if (to) filter.createdAt.$lte = new Date(`${to}T23:59:59.999+05:00`);
  }
  if (typeof q === "string" && q.trim()) {
    const rx = new RegExp(escapeRegex(q.trim().slice(0, 40)), "i");
    filter.$or = [{ orderNumber: rx }, { "customer.phone": rx }, { "customer.firstName": rx }, { "customer.lastName": rx }, { "shipping.city": rx }];
  }
  const [orders, total] = await Promise.all([
    Order.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit),
    Order.countDocuments(filter)
  ]);
  res.json({ orders: orders.map(toOrderDTO), ...pageInfo(total, page, limit) });
});

export const getOrder = asyncHandler(async (req, res) => {
  const order = await Order.findById(req.params.id);
  if (!order) throw notFound("Order not found");
  res.json({ order: toOrderDTO(order) });
});

export const updateOrder = asyncHandler(async (req, res) => {
  const { status, paymentStatus, note } = req.body;
  const order = await Order.findById(req.params.id);
  if (!order) throw notFound("Order not found");

  let justShipped = false;
  if (status && status !== order.status) {
    if (order.status === "cancelled") throw conflict("A cancelled order can't be changed.");
    if (status === "cancelled") {
      // claim the cancellation first, so two simultaneous requests can't both return the stock
      const claim = await Order.updateOne({ _id: order._id, status: { $ne: "cancelled" } }, { $set: { status: "cancelled" } });
      if (claim.modifiedCount !== 1) throw conflict("A cancelled order can't be changed.");
      // give the stock (and the coupon use) back
      await Promise.all(order.items.map((i) => Product.updateOne({ _id: i.product }, { $inc: { stock: i.qty } })));
      if (order.couponCode) await Coupon.updateOne({ code: order.couponCode, usedCount: { $gt: 0 } }, { $inc: { usedCount: -1 } });
    }
    order.status = status;
    order.statusHistory.push({ status, note: note || "", at: new Date() });
    if (status === "delivered" && order.paymentMethod === "cod") order.paymentStatus = "paid";
    justShipped = status === "shipped"; // only a real change to "shipped" sends mail, so re-saving never emails twice
  }
  if (paymentStatus) order.paymentStatus = paymentStatus;
  if (order.paymentStatus === "paid" || order.status === "cancelled") Object.assign(order, { proofStatus: "none", proofReason: "" }); // nothing left to check
  await order.save();
  res.json({ order: toOrderDTO(order) });
  if (justShipped) sendOrderShippedEmail(order);
});

/* ======================= COUPONS ======================= */
export const listCoupons = asyncHandler(async (_req, res) => {
  res.json({ coupons: await Coupon.find().sort({ createdAt: -1 }).lean() });
});
export const createCoupon = asyncHandler(async (req, res) => {
  res.status(201).json({ coupon: await Coupon.create(req.body) });
});
export const updateCoupon = asyncHandler(async (req, res) => {
  const coupon = await Coupon.findByIdAndUpdate(req.params.id, { $set: req.body }, { returnDocument: "after", runValidators: true });
  if (!coupon) throw notFound("Coupon not found");
  res.json({ coupon });
});
export const deleteCoupon = asyncHandler(async (req, res) => {
  if (!(await Coupon.findByIdAndDelete(req.params.id))) throw notFound("Coupon not found");
  res.json({ ok: true });
});

/* ======================= REVIEWS ======================= */
export const listReviews = asyncHandler(async (req, res) => {
  const filter = req.query.status ? { status: req.query.status } : {};
  const reviews = await Review.find(filter).sort({ createdAt: -1 }).limit(200).populate("product", "name slug").lean();
  res.json({ reviews });
});
export const moderateReview = asyncHandler(async (req, res) => {
  const review = await Review.findByIdAndUpdate(req.params.id, { status: req.body.status }, { returnDocument: "after" });
  if (!review) throw notFound("Review not found");
  await recomputeRating(review.product);
  res.json({ review });
});
export const deleteReview = asyncHandler(async (req, res) => {
  const review = await Review.findByIdAndDelete(req.params.id);
  if (!review) throw notFound("Review not found");
  await recomputeRating(review.product);
  res.json({ ok: true });
});

/* ======================= CUSTOMERS ======================= */
export const listCustomers = asyncHandler(async (req, res) => {
  const { page, limit, skip } = paged(req);
  const filter = { role: "customer" };
  if (typeof req.query.q === "string" && req.query.q.trim()) {
    const rx = new RegExp(escapeRegex(req.query.q.trim().slice(0, 40)), "i");
    filter.$or = [{ name: rx }, { email: rx }, { phone: rx }];
  }
  const [users, total] = await Promise.all([
    User.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit).lean(),
    User.countDocuments(filter)
  ]);
  const spend = await Order.aggregate([
    { $match: { user: { $in: users.map((u) => u._id) }, status: { $ne: "cancelled" } } },
    { $group: { _id: "$user", orders: { $sum: 1 }, spent: { $sum: "$total" } } }
  ]);
  const byUser = new Map(spend.map((s) => [String(s._id), s]));
  res.json({
    customers: users.map((u) => ({
      id: String(u._id), name: u.name, email: u.email, phone: u.phone, joinedAt: u.createdAt,
      orders: byUser.get(String(u._id))?.orders || 0, spent: byUser.get(String(u._id))?.spent || 0
    })),
    ...pageInfo(total, page, limit)
  });
});

/* ======================= SETTINGS ======================= */
export const getSettings = asyncHandler(async (_req, res) => res.json({ settings: await Settings.get() }));
export const updateSettings = asyncHandler(async (req, res) => {
  const settings = await Settings.findOneAndUpdate({ key: "main" }, { $set: req.body }, { returnDocument: "after", upsert: true });
  res.json({ settings });
});

/* ======================= SUBSCRIBERS ======================= */
export const exportSubscribers = asyncHandler(async (_req, res) => {
  const subs = await Subscriber.find().sort({ createdAt: -1 }).lean();
  const csv = ["email,subscribed_at", ...subs.map((s) => `${s.email},${s.createdAt.toISOString()}`)].join("\n");
  res.header("Content-Type", "text/csv").attachment("subscribers.csv").send(csv);
});

/* ======================= IMAGE UPLOAD ======================= */
const EXT = { "image/jpeg": ".jpg", "image/png": ".png", "image/webp": ".webp" };

export const uploadImage = asyncHandler(async (req, res) => {
  if (!req.file) throw badRequest("Choose an image to upload");

  if (env.hasCloudinary) {
    const result = await uploadToCloudinary(req.file.buffer, { folder: "emblic-plus" });
    return res.status(201).json({ url: result.secure_url });
  }

  if (env.isProd) throw new ApiError(503, "Image storage is not configured");

  // local fallback (fine for development; most free hosts wipe the disk on redeploy, so use Cloudinary in production)
  await fs.mkdir(UPLOAD_DIR, { recursive: true });
  const name = `${Date.now()}-${crypto.randomBytes(6).toString("hex")}${EXT[req.file.mimetype]}`;
  await fs.writeFile(path.join(UPLOAD_DIR, name), req.file.buffer);
  res.status(201).json({ url: `/uploads/${name}` });
});
