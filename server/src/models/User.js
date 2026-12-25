import mongoose from "mongoose";

// Prefer native bcrypt (runs on libuv's thread pool, so logins don't stall every other request).
// Falls back to bcryptjs (pure JS, same hashes) if the native module isn't installed.
const bcrypt = await import("bcrypt").then((m) => m.default).catch(() => import("bcryptjs").then((m) => m.default));

// Production always uses cost 12. Only the test run (NODE_ENV=test) drops it, so the suite isn't slow.
const rounds = () => (process.env.NODE_ENV === "test" ? 4 : 12);

const addressSchema = new mongoose.Schema(
  { label: String, address: String, city: String, postal: String },
  { _id: false }
);

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 80 },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    passwordHash: { type: String, required: true, select: false },
    role: { type: String, enum: ["customer", "admin"], default: "customer" },
    // bumped on every password change; sessions signed with an older number are rejected
    tokenVersion: { type: Number, default: 0 },
    // password reset: only a hash of the emailed token is stored
    resetTokenHash: { type: String, select: false },
    resetExpiresAt: { type: Date, select: false },
    resetSentAt: { type: Date, select: false },
    phone: { type: String, trim: true },
    addresses: [addressSchema]
  },
  { timestamps: true }
);

userSchema.methods.checkPassword = function (plain) {
  return bcrypt.compare(plain, this.passwordHash);
};
userSchema.statics.hash = (plain) => bcrypt.hash(plain, rounds());

export default mongoose.model("User", userSchema);
