import Settings from "../models/Settings.js";
import Subscriber from "../models/Subscriber.js";
import { asyncHandler } from "../utils/asyncHandler.js";

export const publicSettings = asyncHandler(async (_req, res) => {
  const s = await Settings.get();
  res.json({ currency: "PKR", shippingFee: s.shippingFee, freeShippingAt: s.freeShippingAt, whatsapp: s.whatsapp, contactEmail: s.contactEmail });
});

export const subscribe = asyncHandler(async (req, res) => {
  await Subscriber.updateOne({ email: req.body.email }, { $setOnInsert: { email: req.body.email } }, { upsert: true });
  res.status(201).json({ message: "Thanks for subscribing!", code: "WELCOME5" });
});
