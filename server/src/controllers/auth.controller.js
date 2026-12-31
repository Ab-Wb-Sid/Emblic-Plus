import User from "../models/User.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { badRequest, conflict, unauthorized, forbidden } from "../utils/ApiError.js";
import { adminSession, issueSession, clearSession } from "../middleware/auth.js";


const publicUser = (u) => ({ id: String(u._id), name: u.name, email: u.email, role: u.role, phone: u.phone, addresses: u.addresses });

async function verifyCredentials({ email, password }) {
  const user = await User.findOne({ email }).select("+passwordHash");
  // compare even when the user doesn't exist so response time doesn't reveal which emails are registered
  const ok = await (user ? user.checkPassword(password) : User.hash("x").then(() => false));
  if (!user || !ok) throw unauthorized("Incorrect email or password");
  return user;
}

/* ---------- customers ---------- */
export const register = asyncHandler(async (req, res) => {
  const { name, email, password, phone } = req.body;
  if (await User.exists({ email })) throw conflict("An account with this email already exists.");
  const user = await User.create({ name, email, phone, passwordHash: await User.hash(password) });
  issueSession(res, user);
  res.status(201).json({ user: publicUser(user) });
});

export const login = asyncHandler(async (req, res) => {
  const user = await verifyCredentials(req.body);
  issueSession(res, user);
  res.json({ user: publicUser(user) });
});

export const logout = (_req, res) => { clearSession(res); res.json({ ok: true }); };

export const me = asyncHandler(async (req, res) => {
  res.json({ user: req.user ? publicUser(req.user) : null });
});

export const updateProfile = asyncHandler(async (req, res) => {
  const { name, phone, address } = req.body;
  if (name !== undefined) req.user.name = name;
  if (phone !== undefined) req.user.phone = phone;
  if (address) req.user.addresses = address.address ? [{ label: "Home", ...address }] : [];
  await req.user.save();
  res.json({ user: publicUser(req.user) });
});

/* ---------- admin ---------- */
export const adminLogin = asyncHandler(async (req, res) => {
  const user = await verifyCredentials(req.body);
  if (user.role !== "admin") throw forbidden("This account is not an admin.");
  issueSession(res, user, { admin: true });
  res.json({ user: publicUser(user), session: adminSession() });
});

export const adminLogout = (_req, res) => { clearSession(res, { admin: true }); res.json({ ok: true }); };

export const adminMe = (req, res) => res.json({ user: publicUser(req.admin), session: adminSession(req.adminStart) });

/* ---------- password (customers and admins) ---------- */
const changePasswordFor = ({ admin }) => asyncHandler(async (req, res) => {
  const { currentPassword, newPassword } = req.body;
  const user = await User.findById((admin ? req.admin : req.user)._id).select("+passwordHash");
  // 400, not 401: the session is fine, only the typed password is wrong
  if (!(await user.checkPassword(currentPassword))) {
    throw badRequest("Your current password is incorrect.", { currentPassword: "Incorrect password" });
  }
  user.passwordHash = await User.hash(newPassword);
  user.tokenVersion = (user.tokenVersion || 0) + 1;
  user.set({ resetTokenHash: undefined, resetExpiresAt: undefined }); // cancel any emailed reset link
  await user.save();
  issueSession(res, user, { admin }); // keep this browser signed in
  res.json({ ok: true });
});
export const changePassword = changePasswordFor({ admin: false });
export const adminChangePassword = changePasswordFor({ admin: true });
