import jwt from "jsonwebtoken";
import { env } from "../config/env.js";
import User from "../models/User.js";
import { unauthorized, forbidden } from "../utils/ApiError.js";

export const USER_COOKIE = "ep_token";
export const ADMIN_COOKIE = "ep_admin";
const MINUTE = 60 * 1000;
const WEEK = 7 * 24 * 60 * MINUTE;

/** Admin sessions end after a quiet spell, and in any case this long after logging in. */
export const ADMIN_MAX = 12 * 60 * MINUTE;
// The dashboard counts mouse and keyboard use, the server only sees requests (about one a minute), so it waits a little longer.
const ADMIN_IDLE = (env.adminIdleMinutes + 3) * MINUTE;

export const cookieOptions = (maxAge = WEEK) => ({
  httpOnly: true,
  secure: env.cookieSecure,
  sameSite: env.cookieSameSite,
  maxAge,
  path: "/"
});

/** Shop and admin use separate cookies + secrets, so a customer session can never become an admin one. */
export function issueSession(res, user, { admin = false, start = Date.now() } = {}) {
  const claims = { sub: String(user._id), role: user.role, v: user.tokenVersion || 0 };
  if (!admin) return res.cookie(USER_COOKIE, jwt.sign(claims, env.jwtSecret, { expiresIn: "7d" }), cookieOptions(WEEK));
  const life = Math.max(0, Math.min(ADMIN_IDLE, start + ADMIN_MAX - Date.now()));
  res.cookie(ADMIN_COOKIE, jwt.sign({ ...claims, start }, env.jwtAdminSecret, { expiresIn: Math.floor(life / 1000) }), cookieOptions(life));
}

/** What the dashboard needs to warn before it logs out. Times left, not clock times: the computer's clock may be wrong. */
export const adminSession = (start = Date.now()) => ({ idleMinutes: env.adminIdleMinutes, endsIn: start + ADMIN_MAX - Date.now() });

export function clearSession(res, { admin = false } = {}) {
  const { maxAge, ...opts } = cookieOptions();
  res.clearCookie(admin ? ADMIN_COOKIE : USER_COOKIE, opts);
}

/** @returns {Promise<{ user, claims } | null>} */
async function readSession(req, cookieName, secret) {
  const token = req.cookies?.[cookieName];
  if (!token) return null;
  try {
    const claims = jwt.verify(token, secret);
    const user = await User.findById(claims.sub);
    return user && (user.tokenVersion || 0) === (claims.v || 0) ? { user, claims } : null;
  } catch {
    return null;
  }
}
const userFromCookie = async (...args) => (await readSession(...args))?.user || null;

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

/**
 * Role is re-read from the database on every request, never trusted from the token alone.
 * Each request also moves the idle deadline on, at most once a minute.
 */
export async function requireAdmin(req, res, next) {
  try {
    const { user, claims } = (await readSession(req, ADMIN_COOKIE, env.jwtAdminSecret)) || {};
    if (!user || !claims.start) return next(unauthorized("Admin login required"));
    if (user.role !== "admin") return next(forbidden("Admin access only"));
    req.admin = user;
    req.adminStart = claims.start;
    if (Date.now() - claims.iat * 1000 > MINUTE) issueSession(res, user, { admin: true, start: claims.start });
    next();
  } catch (e) { next(e); }
}
