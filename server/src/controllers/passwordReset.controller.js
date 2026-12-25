import crypto from "node:crypto";
import User from "../models/User.js";
import { env } from "../config/env.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { badRequest } from "../utils/ApiError.js";
import { issueSession } from "../middleware/auth.js";
import { sendPasswordResetEmail } from "../services/accountEmails.js";

const MINUTE = 60 * 1000;
const sha256 = (s) => crypto.createHash("sha256").update(s).digest("hex");

/** Same answer whether or not the account exists, so this can't be used to find out who is registered. */
export const forgotPassword = asyncHandler(async (req, res) => {
  const { email } = req.body;
  const token = crypto.randomBytes(32).toString("hex");
  const now = Date.now();
  // customers only; at most one email per account every 2 minutes
  const r = await User.updateOne(
    { email, role: "customer", $or: [{ resetSentAt: null }, { resetSentAt: { $lt: new Date(now - 2 * MINUTE) } }] },
    { resetTokenHash: sha256(token), resetExpiresAt: new Date(now + 30 * MINUTE), resetSentAt: new Date(now) }
  );
  res.json({ message: "If an account exists for that email, we've sent a reset link. It works for 30 minutes." });
  // The token sits after "#" so it never reaches a web server log. Not awaited, so timing gives nothing away.
  if (r.modifiedCount) sendPasswordResetEmail(email, `${env.shopUrl}/reset-password#token=${token}`);
});

export const resetPassword = asyncHandler(async (req, res) => {
  const { token, password } = req.body;
  const passwordHash = await User.hash(password);
  // one atomic step, so a link works once; bumping tokenVersion signs out every existing session
  const user = await User.findOneAndUpdate(
    { resetTokenHash: sha256(token), resetExpiresAt: { $gt: new Date() }, role: "customer" },
    { $set: { passwordHash }, $inc: { tokenVersion: 1 }, $unset: { resetTokenHash: 1, resetExpiresAt: 1 } },
    { returnDocument: "after" }
  );
  if (!user) throw badRequest("This link is invalid or has expired. Please ask for a new one.");
  issueSession(res, user);
  res.json({ ok: true });
});
