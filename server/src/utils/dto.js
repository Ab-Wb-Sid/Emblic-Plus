import { MAX_CUSTOMER_PROOFS } from "../models/Order.js";

export const toProductDTO = (p) => ({
  id: String(p._id),
  slug: p.slug,
  name: p.name,
  size: p.size,
  category: p.category,
  price: p.price,
  oldPrice: p.oldPrice,
  images: p.images,
  image: p.images?.[0] || "",
  tag: p.tag,
  short: p.short,
  description: p.description,
  details: p.details,
  stock: p.stock,
  rating: p.ratingAvg,
  reviews: p.ratingCount
});

export const toOrderDTO = (o) => ({
  id: String(o._id),
  orderNumber: o.orderNumber,
  status: o.status,
  paymentMethod: o.paymentMethod,
  paymentStatus: o.paymentStatus,
  proof: { status: o.proofStatus || "none", reason: o.proofReason || "", emailed: Boolean(o.proofEmailed), left: Math.max(0, MAX_CUSTOMER_PROOFS - (o.proofUploads || 0)) },
  items: o.items.map((i) => ({ slug: i.slug, name: i.name, size: i.size, image: i.image, price: i.price, qty: i.qty })),
  customer: o.customer,
  shipping: o.shipping,
  subtotal: o.subtotal,
  discount: o.discount,
  couponCode: o.couponCode,
  shippingFee: o.shippingFee,
  total: o.total,
  statusHistory: o.statusHistory,
  createdAt: o.createdAt
});

export const escapeRegex = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
export const clampInt = (v, def, min, max) => Math.min(max, Math.max(min, Number.parseInt(v, 10) || def));
