/**
 * npm run seed            → add the starter data that doesn't exist yet (safe to re-run; never overwrites your edits)
 * npm run seed -- --fresh → wipe products, coupons and orders first, then reseed
 */
import mongoose from "mongoose";
import { env } from "../config/env.js";
import { connectDB } from "../config/db.js";
import Product from "../models/Product.js";
import Coupon from "../models/Coupon.js";
import Order from "../models/Order.js";
import Counter from "../models/Counter.js";
import Settings from "../models/Settings.js";
import User from "../models/User.js";

const P = (n, o) => ({ isActive: true, sortOrder: n, ...o, baseRating: o.ratingAvg, baseCount: o.ratingCount });

const products = [
  P(1, {
    slug: "hair-oil-200", name: "Emblic Plus Hair Oil", size: "200ml", category: "single", price: 1450, oldPrice: 1800,
    ratingAvg: 0, ratingCount: 0, images: ["/images/p-single.jpg"], tag: "Bestseller", stock: 120,
    short: "Our signature amla blend for a stronger, shinier mane.",
    description: "A pure blend of cold-pressed amla, bhringraj, coconut and sesame oils that nourishes the scalp, strengthens roots and brings back natural shine. Light enough for weekly use, rich enough to make a difference.",
    details: ["200ml bottle", "Lasts 6–8 weeks", "Suitable for all hair types", "Free from mineral oil & parabens"]
  }),
  P(2, {
    slug: "twin-pack", name: "Twin Pack", size: "2 × 200ml", category: "bundle", price: 2650, oldPrice: 2900,
    ratingAvg: 0, ratingCount: 0, images: ["/images/p-twin.jpg"], tag: "Save 9%", stock: 80,
    short: "One for you, one to share — or stock up for 3 months.",
    description: "Two bottles of Emblic Plus Hair Oil at a better price. Ideal for a full 12-week routine, or to share with someone who's been asking about your hair.",
    details: ["2 × 200ml bottles", "Lasts 12–16 weeks", "Suitable for all hair types", "Free from mineral oil & parabens"]
  }),
  P(3, {
    slug: "family-pack", name: "Family Pack", size: "3 × 200ml", category: "bundle", price: 3750, oldPrice: 4350,
    ratingAvg: 0, ratingCount: 0, images: ["/images/p-family.jpg"], tag: "Best value", stock: 60,
    short: "Three bottles for the whole household. Ships free.",
    description: "Three bottles of Emblic Plus Hair Oil for the whole family. Our best price per bottle, and it qualifies for free shipping anywhere in Pakistan.",
    details: ["3 × 200ml bottles", "Free shipping included", "Suitable for all hair types", "Free from mineral oil & parabens"]
  }),
  P(4, {
    slug: "ritual-gift-set", name: "Amla Ritual Gift Set", size: "Oil + comb + wrap", category: "gift", price: 2250, oldPrice: null,
    ratingAvg: 0, ratingCount: 0, images: ["/images/p-gift.jpg"], tag: "New", stock: 40,
    short: "Hair oil, neem-wood comb and cotton hair wrap in a gift box.",
    description: "Everything for a weekly oiling ritual: a 200ml bottle of Emblic Plus Hair Oil, a hand-finished neem-wood comb and a soft cotton hair wrap, packed in a kraft gift box with a handwritten note.",
    details: ["200ml Emblic Plus Hair Oil", "Neem-wood comb", "Cotton hair wrap", "Gift box + note card"]
  })
];

const coupons = [
  { code: "EMBLIC10", type: "percent", value: 10 },
  { code: "WELCOME5", type: "percent", value: 5 }
];

// Anything that isn't a database on this machine is treated as real data.
const isLocalDb = /^mongodb:\/\/([^@/]*@)?(localhost|127\.0\.0\.1)(:\d+)?\//.test(env.mongoUri);
if (!isLocalDb && process.argv.includes("--fresh")) {
  console.error("Refused: --fresh only works on a local database.");
  process.exit(1);
}
if (!isLocalDb && (env.admin.password === "ChangeMe123!" || env.admin.password.length < 12)) {
  console.error("Refused: set ADMIN_PASSWORD (12+ characters) before seeding a remote database.");
  process.exit(1);
}

await connectDB();

if (process.argv.includes("--fresh")) {
  await Promise.all([Product.deleteMany({}), Coupon.deleteMany({}), Order.deleteMany({}), Counter.deleteMany({})]);
  console.log("Wiped products, coupons, orders.");
}

for (const p of products) await Product.updateOne({ slug: p.slug }, { $setOnInsert: p }, { upsert: true });
for (const c of coupons) await Coupon.updateOne({ code: c.code }, { $setOnInsert: c }, { upsert: true });
await Settings.get();

const { email, name, password } = env.admin;
const existing = await User.findOne({ email });
if (!existing) {
  await User.create({ name, email, role: "admin", passwordHash: await User.hash(password) });
  console.log(`Admin created → ${email}  (password from ADMIN_PASSWORD in .env — change it after first login)`);
} else if (existing.role !== "admin") {
  existing.role = "admin";
  await existing.save();
  console.log(`Existing user ${email} promoted to admin.`);
} else {
  console.log(`Admin ${email} already exists.`);
}

console.log(`Products: ${await Product.countDocuments()} · Coupons: ${await Coupon.countDocuments()}`);
await mongoose.disconnect();
