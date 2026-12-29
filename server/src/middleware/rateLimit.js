import rateLimit from "express-rate-limit";

const make = (windowMs, limit, message) =>
  rateLimit({ windowMs, limit, standardHeaders: "draft-7", legacyHeaders: false, message: { message } });

export const apiLimiter = make(15 * 60 * 1000, 600, "Too many requests, please slow down.");
export const authLimiter = make(15 * 60 * 1000, 30, "Too many login attempts. Try again in 15 minutes.");
export const orderLimiter = make(60 * 60 * 1000, 30, "Too many orders from this connection. Try again later.");
export const trackLimiter = make(15 * 60 * 1000, 30, "Too many lookups. Try again later.");
export const proofLimiter = make(60 * 60 * 1000, 20, "Too many uploads from this connection. Try again later.");
export const newsletterLimiter = make(60 * 60 * 1000, 20, "Too many sign-ups from this connection. Try again later.");
export const resetLimiter = make(15 * 60 * 1000, 20, "Too many attempts. Try again in 15 minutes.");
