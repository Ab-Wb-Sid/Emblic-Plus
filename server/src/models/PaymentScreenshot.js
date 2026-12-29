import mongoose from "mongoose";

/**
 * Proof of payment for an order, sent by the customer or attached by staff. The image itself is in private storage (services/privateImages.js);
 * this collection holds only where to find it, so it stays small however many orders there are.
 */
const paymentScreenshotSchema = new mongoose.Schema(
  {
    order: { type: mongoose.Schema.Types.ObjectId, ref: "Order", required: true, index: true },
    orderNumber: { type: String, required: true },
    key: { type: String, required: true }, // the image's id in storage; never sent to the browser
    format: { type: String, required: true },
    size: Number,
    hash: { type: String, index: true }, // spots the same image being used for two orders
    uploadedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", default: null } // the admin; empty when the customer sent it
  },
  { timestamps: true }
);

export default mongoose.model("PaymentScreenshot", paymentScreenshotSchema);
