import Settings from "../models/Settings.js";
import Subscriber from "../models/Subscriber.js";
import { sendWelcomeCodeEmail, WELCOME_CODE } from "../services/newsletterEmails.js";
import { asyncHandler } from "../utils/asyncHandler.js";

export const publicSettings = asyncHandler(async (_req, res) => {
  const s = await Settings.get();
  res.json({ currency: "PKR", shippingFee: s.shippingFee, freeShippingAt: s.freeShippingAt, whatsapp: s.whatsapp, contactEmail: s.contactEmail });
});

export const subscribe = asyncHandler(async (req, res) => {
  const { email } = req.body;
  await Subscriber.updateOne({ email }, { $setOnInsert: { email } }, { upsert: true });

  // Claim first, so two quick requests (or repeat sign-ups) never send the same address two emails.
  const claim = await Subscriber.updateOne({ email, codeSentAt: null }, { codeSentAt: new Date() });
  if (!claim.modifiedCount)
    return res.status(201).json({ message: "You're already subscribed. We've emailed your code to this address before, so check your inbox and spam folder." });

  if (await sendWelcomeCodeEmail(email))
    return res.status(201).json({ message: "Thanks for subscribing! Your discount code is on its way to your inbox." });

  // Email is off or failed: show the code so the customer isn't left without it, and allow a retry.
  await Subscriber.updateOne({ email }, { codeSentAt: null });
  res.status(201).json({ message: "Thanks for subscribing!", code: WELCOME_CODE });
});
