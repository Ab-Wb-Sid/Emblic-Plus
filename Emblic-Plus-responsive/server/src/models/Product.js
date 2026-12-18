import mongoose from "mongoose";

const productSchema = new mongoose.Schema(
  {
    slug: { type: String, required: true, unique: true, lowercase: true, trim: true },
    name: { type: String, required: true, trim: true },
    size: { type: String, trim: true },
    category: { type: String, enum: ["single", "bundle", "gift"], required: true, index: true },
    price: { type: Number, required: true, min: 0 },
    oldPrice: { type: Number, min: 0, default: null },
    images: { type: [String], default: [] },
    tag: { type: String, trim: true },
    short: { type: String, trim: true },
    description: { type: String, trim: true },
    details: { type: [String], default: [] },
    stock: { type: Number, required: true, min: 0, default: 0 },
    isActive: { type: Boolean, default: true, index: true },
    sortOrder: { type: Number, default: 0 },
    // shown rating = baseline (historic ratings you already had) + approved reviews
    baseRating: { type: Number, default: 0 },
    baseCount: { type: Number, default: 0 },
    ratingAvg: { type: Number, default: 0 },
    ratingCount: { type: Number, default: 0 }
  },
  { timestamps: true }
);


export default mongoose.model("Product", productSchema);
