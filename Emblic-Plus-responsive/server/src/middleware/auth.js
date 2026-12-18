import jwt from "jsonwebtoken";
import { env } from "../config/env.js";
import User from "../models/User.js";
import { unauthorized, forbidden } from "../utils/ApiError.js";

export const USER_COOKIE = "ep_token";
export const ADMIN_COOKIE = "ep_admin";
const WEEK = 7 * 24 * 60 * 60 * 1000;

export const cookieOptions = (maxAge = WEEK) => ({
  httpOnly: true,
  secure: env.cookieSecure,
  sameSite: env.cookieSameSite,
  maxAge,
  path: "/"
});

/** Shop and admin use separate cookies + secrets, so a customer session can never become an admin one. */
export function issueSession(res, user, { admin = false } = {}) {
  const secret = admin ? env.jwtAdminSecret : env.jwtSecret;
  const token = jwt.sign({ sub: String(user._id), role: user.role, v: user.tokenVersion || 0 }, secret, { expiresIn: admin ? "12h" : "7d" });
  res.cookie(admin ? ADMIN_COOKIE : USER_COOKIE, token, cookieOptions(admin ? 12 * 60 * 60 * 1000 : WEEK));
}

export function clearSession(res, { admin = false } = {}) {
  const { maxAge, ...opts } = cookieOptions();
  res.clearCookie(admin ? ADMIN_COOKIE : USER_COOKIE, opts);
}

async function userFromCookie(req, cookieName, secret) {
  const token = req.cookies?.[cookieName];
  if (!token) return null;
  try {
    const { sub, v = 0 } = jwt.verify(token, secret);
    const user = await User.findById(sub);
    return user && (user.tokenVersion || 0) === v ? user : null;
  } catch {
    return null;
  }
}

export async function optionalAuth(req, _res, next) {
  try { req.user = await userFromCookie(req, USER_COOKIE, env.jwtSecret); next(); } catch (e) { next(e); }
}

export async function requireAuth(req, _res, next) {
  try {
    const user = await userFromCookie(req, USER_COOKIE, env.jwtSecret);
    if (!user) return next(unauthorized());
    req.user = user;
    next();
  } catch (e) { next(e); }
}

/** Role is re-read from the database on every request, never trusted from the token alone. */
export async function requireAdmin(req, _res, next) {
  try {
    const user = await userFromCookie(req, ADMIN_COOKIE, env.jwtAdminSecret);
    if (!user) return next(unauthorized("Admin login required"));
    if (user.role !== "admin") return next(forbidden("Admin access only"));
    req.admin = user;
    next();
  } catch (e) { next(e); }
}
