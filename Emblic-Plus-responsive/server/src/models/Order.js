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
