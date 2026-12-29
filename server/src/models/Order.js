import mongoose from "mongoose";

const itemSchema = new mongoose.Schema(
  {
    product: { type: mongoose.Schema.Types.ObjectId, ref: "Product", required: true },
    slug: String,
    name: String,
    size: String,
    image: String,
    price: { type: Number, required: true }, // price at time of purchase
    qty: { type: Number, required: true, min: 1 }
  },
  { _id: false }
);

export const ORDER_STATUSES = ["pending", "confirmed", "shipped", "delivered", "cancelled"];

/** How many screenshots a customer can send for one order. */
export const MAX_CUSTOMER_PROOFS = 3;

const orderSchema = new mongoose.Schema(
  {
    orderNumber: { type: String, unique: true, index: true },
    user: { type: mongoose.Schema.Types.ObjectId, ref: "User", default: null, index: true },
    items: { type: [itemSchema], required: true },
    customer: {
      firstName: String,
      lastName: String,
      phone: String,
      email: String
    },
    shipping: { address: String, city: String, postal: String, notes: String },
    paymentMethod: { type: String, enum: ["cod", "bank"], default: "cod" },
    paymentStatus: { type: String, enum: ["pending", "paid"], default: "pending" },
    // a screenshot the customer sent: it never marks the order paid, staff check the money arrived first
    proofStatus: { type: String, enum: ["none", "review", "rejected"], default: "none", index: true },
    proofReason: { type: String, default: "" }, // why it was rejected, shown to the customer
    proofEmailed: { type: Boolean, default: false }, // whether the rejection also went out by email
    proofUploads: { type: Number, default: 0 },
    status: { type: String, enum: ORDER_STATUSES, default: "pending", index: true },
    statusHistory: [
      { status: String, at: { type: Date, default: Date.now }, note: String, _id: false }
    ],
    subtotal: Number,
    discount: { type: Number, default: 0 },
    couponCode: String,
    shippingFee: Number,
    total: Number
  },
  { timestamps: true }
);

orderSchema.index({ createdAt: -1 });
orderSchema.index({ "customer.phone": 1 });

export default mongoose.model("Order", orderSchema);
