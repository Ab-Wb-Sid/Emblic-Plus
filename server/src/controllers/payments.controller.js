import Order from "../models/Order.js";
import PaymentScreenshot from "../models/PaymentScreenshot.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { badRequest, conflict, notFound } from "../utils/ApiError.js";
import { toOrderDTO } from "../utils/dto.js";

const MAX_PER_ORDER = 5;

const toDTO = (s) => ({ id: String(s._id), size: s.size, createdAt: s.createdAt });

/** The browser only claims a file type; the first bytes prove it. */
function imageType(buf) {
  if (buf.length < 12) return null;
  if (buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return "image/jpeg";
  if (buf.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return "image/png";
  if (buf.toString("latin1", 0, 4) === "RIFF" && buf.toString("latin1", 8, 12) === "WEBP") return "image/webp";
  return null;
}

export const listScreenshots = asyncHandler(async (req, res) => {
  const shots = await PaymentScreenshot.find({ order: req.params.id }).sort({ createdAt: 1 });
  res.json({ screenshots: shots.map(toDTO) });
});

/**
 * Attaching a screenshot records the payment: the order becomes paid and, with `confirm`, a pending order
 * moves to confirmed in the same step. The customer sees both the next time they open their order.
 */
export const addScreenshot = asyncHandler(async (req, res) => {
  if (!req.file) throw badRequest("Choose a screenshot to attach");
  const mimeType = imageType(req.file.buffer);
  if (!mimeType) throw badRequest("Only JPG, PNG or WebP images are allowed");

  const order = await Order.findById(req.params.id);
  if (!order) throw notFound("Order not found");
  if (order.status === "cancelled") throw conflict("A cancelled order can't be changed.");
  if ((await PaymentScreenshot.countDocuments({ order: order._id })) >= MAX_PER_ORDER) throw conflict(`An order can have up to ${MAX_PER_ORDER} screenshots.`);

  const shot = await PaymentScreenshot.create({
    order: order._id, orderNumber: order.orderNumber, image: req.file.buffer, mimeType, size: req.file.size, uploadedBy: req.admin._id
  });

  const confirm = req.body.confirm === "true" && order.status === "pending";
  // matches on the status we just read, so this can't overwrite a change (a cancellation, say) made in the meantime
  const updated = await Order.findOneAndUpdate(
    { _id: order._id, status: order.status },
    {
      $set: { paymentStatus: "paid", ...(confirm && { status: "confirmed" }) },
      ...(confirm && { $push: { statusHistory: { status: "confirmed", note: "Payment received", at: new Date() } } })
    },
    { returnDocument: "after" }
  );
  if (!updated) {
    await PaymentScreenshot.deleteOne({ _id: shot._id });
    throw conflict("This order was just changed. Reload it and try again.");
  }
  res.status(201).json({ order: toOrderDTO(updated), screenshot: toDTO(shot) });
});

export const getScreenshotImage = asyncHandler(async (req, res) => {
  const shot = await PaymentScreenshot.findById(req.params.id).select("+image");
  if (!shot) throw notFound("Screenshot not found");
  res.set({ "Content-Type": shot.mimeType, "Cache-Control": "private, no-store" }).send(shot.image);
});

/** Removes the image only. Whether the order counts as paid is a separate decision. */
export const deleteScreenshot = asyncHandler(async (req, res) => {
  const { deletedCount } = await PaymentScreenshot.deleteOne({ _id: req.params.id });
  if (!deletedCount) throw notFound("Screenshot not found");
  res.json({ ok: true });
});
