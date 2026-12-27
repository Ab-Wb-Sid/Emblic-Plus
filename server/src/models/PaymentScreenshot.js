import mongoose from "mongoose";

/**
 * Proof of payment that staff attach to an order. The image itself lives in this collection, not in public image
 * storage, because it shows a customer's bank details: the only way to read it is through the admin API.
 */
const paymentScreenshotSchema = new mongoose.Schema(
  {
    order: { type: mongoose.Schema.Types.ObjectId, ref: "Order", required: true, index: true },
    orderNumber: { type: String, required: true },
    image: { type: Buffer, required: true, select: false }, // never loaded by accident with a list
    mimeType: { type: String, required: true },
    size: Number,
    uploadedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" }
  },
  { timestamps: true }
);

export default mongoose.model("PaymentScreenshot", paymentScreenshotSchema);
