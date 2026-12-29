import crypto from "node:crypto";
import Order, { MAX_CUSTOMER_PROOFS } from "../models/Order.js";
import PaymentScreenshot from "../models/PaymentScreenshot.js";
import { sendPaymentRejectedEmail } from "../services/orderEmails.js";
import { deletePrivateImage, openPrivateImage, savePrivateImage } from "../services/privateImages.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { badRequest, conflict, notFound } from "../utils/ApiError.js";
import { toOrderDTO } from "../utils/dto.js";
import { findGuestOrder } from "./orders.controller.js";

const MAX_BY_STAFF = 5;

const toDTO = (s) => ({ id: String(s._id), size: s.size, from: s.uploadedBy ? "staff" : "customer", createdAt: s.createdAt });

/** The browser only claims a file type; the first bytes prove it. */
function imageFormat(buf) {
  if (buf.length < 12) return null;
  if (buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return "jpg";
  if (buf.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return "png";
  if (buf.toString("latin1", 0, 4) === "RIFF" && buf.toString("latin1", 8, 12) === "WEBP") return "webp";
  return null;
}

export const listScreenshots = asyncHandler(async (req, res) => {
  const shots = await PaymentScreenshot.find({ order: req.params.id }).sort({ createdAt: 1 });
  const reused = await PaymentScreenshot.find({ hash: { $in: shots.map((s) => s.hash).filter(Boolean) }, order: { $ne: req.params.id } }).select("hash orderNumber").lean();
  const usedOn = new Map(reused.map((s) => [s.hash, s.orderNumber]));
  res.json({ screenshots: shots.map((s) => ({ ...toDTO(s), usedOn: usedOn.get(s.hash) || "" })) });
});

function readImage(file) {
  if (!file) throw badRequest("Choose a screenshot to attach");
  const format = imageFormat(file.buffer);
  if (!format) throw badRequest("Only JPG, PNG or WebP images are allowed");
  return format;
}

/** Stores the image and its record. `undo` takes both out again when a later step fails. */
async function storeShot(order, file, format, uploadedBy) {
  const stored = await savePrivateImage(file.buffer, { name: order.orderNumber, format });
  const drop = () => deletePrivateImage(stored).catch(() => console.error(`Unused payment screenshot left in storage: ${stored.key}`));
  const hash = crypto.createHash("sha256").update(file.buffer).digest("hex");
  const shot = await PaymentScreenshot.create({ order: order._id, orderNumber: order.orderNumber, ...stored, size: file.size, hash, uploadedBy })
    .catch(async (e) => { await drop(); throw e; });
  return { shot, undo: async () => { await PaymentScreenshot.deleteOne({ _id: shot._id }); await drop(); } };
}

const CLEARED = { proofStatus: "none", proofReason: "" };
const CONFIRMED = { status: "confirmed", note: "Payment received" };

/**
 * The customer sends a screenshot from the order page. This only asks staff to check it: a screenshot is easy to
 * fake or reuse, so the order stays unpaid until an admin has seen the money and approves.
 */
export const sendProof = asyncHandler(async (req, res) => {
  const format = readImage(req.file);
  const order = await findGuestOrder(req.body);
  if (order.paymentMethod !== "bank") throw conflict("This order is paid in cash on delivery.");

  // take one of the allowed uploads first, in a single step, so sending many at once can't get past the limit
  const open = { _id: order._id, paymentStatus: "pending", status: { $in: ["pending", "confirmed", "shipped"] } };
  const claimed = await Order.updateOne({ ...open, proofUploads: { $not: { $gte: MAX_CUSTOMER_PROOFS } } }, { $inc: { proofUploads: 1 } });
  if (claimed.modifiedCount !== 1) {
    throw conflict((order.proofUploads || 0) >= MAX_CUSTOMER_PROOFS
      ? "You've sent the most screenshots allowed for this order. Please contact us."
      : "This order doesn't need a payment screenshot.");
  }
  let saved;
  try {
    saved = await storeShot(order, req.file, format, null);
    const updated = await Order.findOneAndUpdate(open, { $set: { proofStatus: "review", proofReason: "" } }, { returnDocument: "after" });
    if (!updated) throw conflict("This order was just changed. Please look it up again.");
    res.status(201).json({ order: toOrderDTO(updated) });
  } catch (e) {
    await saved?.undo();
    await Order.updateOne({ _id: order._id }, { $inc: { proofUploads: -1 } });
    throw e;
  }
});

/** An admin's answer to a customer's screenshot: approve (paid, and confirmed if it was pending) or reject with a reason. */
export const reviewPayment = asyncHandler(async (req, res) => {
  const { approve, reason } = req.body;
  const order = await Order.findById(req.params.id);
  if (!order) throw notFound("Order not found");
  const confirm = approve && order.status === "pending";
  const updated = await Order.findOneAndUpdate(
    { _id: order._id, status: order.status, proofStatus: "review", paymentStatus: "pending" },
    approve
      ? { $set: { ...CLEARED, paymentStatus: "paid", ...(confirm && { status: "confirmed" }) }, ...(confirm && { $push: { statusHistory: { ...CONFIRMED, at: new Date() } } }) }
      : { $set: { proofStatus: "rejected", proofReason: reason, proofEmailed: false } },
    { returnDocument: "after" }
  );
  if (!updated) throw conflict("This payment was already checked. Reload the order.");

  const dto = toOrderDTO(updated);
  if (!approve && (await sendPaymentRejectedEmail(dto))) {
    dto.proof.emailed = true;
    await Order.updateOne({ _id: order._id }, { $set: { proofEmailed: true } });
  }
  res.json({ order: dto });
});

/**
 * Attaching a screenshot records the payment: the order becomes paid and, with `confirm`, a pending order
 * moves to confirmed in the same step. The customer sees both the next time they open their order.
 */
export const addScreenshot = asyncHandler(async (req, res) => {
  const format = readImage(req.file);
  const order = await Order.findById(req.params.id);
  if (!order) throw notFound("Order not found");
  if (order.status === "cancelled") throw conflict("A cancelled order can't be changed.");
  if ((await PaymentScreenshot.countDocuments({ order: order._id, uploadedBy: { $ne: null } })) >= MAX_BY_STAFF) throw conflict(`You can attach up to ${MAX_BY_STAFF} screenshots to an order.`);

  const { shot, undo } = await storeShot(order, req.file, format, req.admin._id);

  const confirm = req.body.confirm === "true" && order.status === "pending";
  // matches on the status we just read, so this can't overwrite a change (a cancellation, say) made in the meantime
  const updated = await Order.findOneAndUpdate(
    { _id: order._id, status: order.status },
    {
      $set: { ...CLEARED, paymentStatus: "paid", ...(confirm && { status: "confirmed" }) },
      ...(confirm && { $push: { statusHistory: { ...CONFIRMED, at: new Date() } } })
    },
    { returnDocument: "after" }
  );
  if (!updated) {
    await undo();
    throw conflict("This order was just changed. Reload it and try again.");
  }
  res.status(201).json({ order: toOrderDTO(updated), screenshot: toDTO(shot) });
});

/** Sends a logged-in admin on to a fresh private link, so the address on the order page never goes stale. */
export const getScreenshotImage = asyncHandler(async (req, res) => {
  const shot = await PaymentScreenshot.findById(req.params.id);
  if (!shot) throw notFound("Screenshot not found");
  const { url, file } = await openPrivateImage(shot);
  res.set("Cache-Control", "private, no-store");
  if (url) return res.redirect(url);
  res.sendFile(file, { cacheControl: false });
});

/** Removes the image only. Whether the order counts as paid is a separate decision. */
export const deleteScreenshot = asyncHandler(async (req, res) => {
  const shot = await PaymentScreenshot.findById(req.params.id);
  if (!shot) throw notFound("Screenshot not found");
  await deletePrivateImage(shot); // first, so a failure leaves the record and it can be tried again
  await PaymentScreenshot.deleteOne({ _id: shot._id });
  if (!(await PaymentScreenshot.countDocuments({ order: shot.order }))) await Order.updateOne({ _id: shot.order, proofStatus: "review" }, { $set: CLEARED });
  res.json({ ok: true });
});
