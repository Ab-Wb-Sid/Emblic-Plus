import { asyncHandler } from "../utils/asyncHandler.js";
import { buildQuote, publicQuote } from "../services/quote.js";

const who = (req) => (req.user ? { userId: req.user._id, phone: req.user.phone, emails: [req.user.email] } : {});

/** Price a cart. Never fails because of a bad coupon: it reports couponError instead. */
export const quote = asyncHandler(async (req, res) => {
  const q = await buildQuote(req.body.items, req.body.couponCode, who(req));
  res.json(publicQuote(q));
});

export const validateCoupon = asyncHandler(async (req, res) => {
  const q = await buildQuote(req.body.items, req.body.code, who(req));
  if (!q.couponApplied) return res.status(400).json({ message: q.couponError || "That code isn't valid." });
  res.json({ code: q.couponCode, discount: q.discount, total: q.total });
});
