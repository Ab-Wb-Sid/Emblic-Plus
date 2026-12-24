import Review from "../models/Review.js";
import Product from "../models/Product.js";
import Order from "../models/Order.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { notFound, forbidden } from "../utils/ApiError.js";

/** shown rating = historic baseline + approved reviews */
export async function recomputeRating(productId) {
  const product = await Product.findById(productId);
  if (!product) return;
  const approved = await Review.find({ product: product._id, status: "approved" }).select("rating").lean();
  const sum = approved.reduce((t, r) => t + r.rating, 0) + product.baseRating * product.baseCount;
  const count = approved.length + product.baseCount;
  product.ratingCount = count;
  product.ratingAvg = count ? Math.round((sum / count) * 10) / 10 : 0;
  await product.save();
}

export const listReviews = asyncHandler(async (req, res) => {
  const product = await Product.findOne({ slug: req.params.slug.toLowerCase(), isActive: true });
  if (!product) throw notFound("Product not found");
  const reviews = await Review.find({ product: product._id, status: "approved" }).sort({ createdAt: -1 }).limit(50);
  res.json({ reviews: reviews.map((r) => ({ id: String(r._id), name: r.name, rating: r.rating, comment: r.comment, createdAt: r.createdAt })) });
});

export const createReview = asyncHandler(async (req, res) => {
  const product = await Product.findOne({ slug: req.params.slug.toLowerCase(), isActive: true });
  if (!product) throw notFound("Product not found");

  const bought = await Order.exists({ user: req.user._id, status: "delivered", "items.product": product._id });
  if (!bought) throw forbidden("You can review a product after your order has been delivered.");

  // one review per customer per product; editing it sends it back to moderation
  await Review.findOneAndUpdate(
    { product: product._id, user: req.user._id },
    { $set: { name: req.user.name, rating: req.body.rating, comment: req.body.comment, status: "pending" } },
    { upsert: true, returnDocument: "after" }
  );
  await recomputeRating(product._id);
  res.status(201).json({ message: "Thanks! Your review will appear once it has been approved." });
});
