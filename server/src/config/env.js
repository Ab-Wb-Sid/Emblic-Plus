import dotenv from "dotenv";
dotenv.config();

const isProd = process.env.NODE_ENV === "production";

export const env = {
  isProd,
  port: Number(process.env.PORT) || 5000,
  mongoUri: process.env.MONGODB_URI || "mongodb://127.0.0.1:27017/emblic-plus",
  jwtSecret: process.env.JWT_SECRET || "dev-customer-secret",
  jwtAdminSecret: process.env.JWT_ADMIN_SECRET || "dev-admin-secret",
  clientUrls: (process.env.CLIENT_URLS || "http://localhost:5173,http://localhost:5174")
    .split(",").map((s) => s.trim()).filter(Boolean),
  cookieSameSite: process.env.COOKIE_SAMESITE || (isProd ? "none" : "lax"),
  cookieSecure: process.env.COOKIE_SECURE ? process.env.COOKIE_SECURE === "true" : isProd,
  admin: {
    name: process.env.ADMIN_NAME || "Emblic Admin",
    email: (process.env.ADMIN_EMAIL || "admin@emblicplus.pk").toLowerCase(),
    password: process.env.ADMIN_PASSWORD || "ChangeMe123!"
  },
  mail: {
    host: process.env.SMTP_HOST || "",
    port: Number(process.env.SMTP_PORT) || 587,
    user: process.env.SMTP_USER || "",
    pass: process.env.SMTP_PASS || "",
    from: process.env.MAIL_FROM || "Emblic Plus <no-reply@emblicplus.pk>"
  },
  shopUrl: (process.env.SHOP_URL || "http://localhost:5173").replace(/\/+$/, ""),
  cloudinary: {
    cloudName: process.env.CLOUDINARY_CLOUD_NAME,
    apiKey: process.env.CLOUDINARY_API_KEY,
    apiSecret: process.env.CLOUDINARY_API_SECRET
  }
};

env.hasMail = Boolean(env.mail.host && env.mail.user && env.mail.pass);
env.hasCloudinary = Boolean(env.cloudinary.cloudName && env.cloudinary.apiKey && env.cloudinary.apiSecret);

if (isProd && (env.jwtSecret.startsWith("dev-") || env.jwtAdminSecret.startsWith("dev-"))) {
  console.error("FATAL: set JWT_SECRET and JWT_ADMIN_SECRET in production.");
  process.exit(1);
}
