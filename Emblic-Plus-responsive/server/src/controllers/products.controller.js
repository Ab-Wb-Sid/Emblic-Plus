import Product from "../models/Product.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { notFound } from "../utils/ApiError.js";
import { toProductDTO, escapeRegex, clampInt } from "../utils/dto.js";

const SORTS = {
  featured: { sortOrder: 1, createdAt: 1 },
  low: { price: 1 },
  high: { price: -1 },
  rating: { ratingAvg: -1, ratingCount: -1 }
};

export const listProducts = asyncHandler(async (req, res) => {
  const { category, sort = "featured", q } = req.query;
  const page = clampInt(req.query.page, 1, 1, 1000);
  const limit = clampInt(req.query.limit, 24, 1, 60);

  const filter = { isActive: true };
  if (["single", "bundle", "gift"].includes(category)) filter.category = category;
  if (typeof q === "string" && q.trim()) {
    const rx = new RegExp(escapeRegex(q.trim().slice(0, 60)), "i");
    filter.$or = [{ name: rx }, { size: rx }, { short: rx }, { category: rx }];
  }

  const [items, total] = await Promise.all([
    Product.find(filter).sort(SORTS[sort] || SORTS.featured).skip((page - 1) * limit).limit(limit).lean(),
    Product.countDocuments(filter)
  ]);

  res.json({ items: items.map(toProductDTO), total, page, pages: Math.max(1, Math.ceil(total / limit)) });
});

export const getProduct = asyncHandler(async (req, res) => {
  const product = await Product.findOne({ slug: req.params.slug.toLowerCase(), isActive: true }).lean();
  if (!product) throw notFound("Product not found");
  const related = await Product.find({ isActive: true, _id: { $ne: product._id } }).sort(SORTS.featured).limit(3).lean();
  res.json({ product: toProductDTO(product), related: related.map(toProductDTO) });
});
