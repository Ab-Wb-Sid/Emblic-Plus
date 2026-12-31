import dotenv from "dotenv";
dotenv.config();

const isProd = process.env.NODE_ENV === "production";

export const env = {
  isProd,
  port: Number(process.env.PORT) || 5000,
  mongoUri: process.env.MONGODB_URI || "mongodb://127.0.0.1:27017/emblic-plus",
  jwtSecret: process.env.JWT_SECRET || "dev-customer-secret",
  jwtAdminSecret: process.env.JWT_ADMIN_SECRET || "dev-admin-secret",
  // an admin who does nothing for this long is logged out
  adminIdleMinutes: Math.min(720, Math.max(5, Number(process.env.ADMIN_IDLE_MINUTES) || 30)),
  clientUrls: (process.env.CLIENT_URLS || "http://localhost:5173,http://localhost:5174")
    .split(",").map((s) => s.trim().replace(/\/+$/, "")).filter(Boolean),
  cookieSameSite: (process.env.COOKIE_SAMESITE || "lax").toLowerCase(),
  cookieSecure: process.env.COOKIE_SECURE ? process.env.COOKIE_SECURE === "true" : isProd,
  admin: {
    name: process.env.ADMIN_NAME || "Emblic Admin",
    email: (process.env.ADMIN_EMAIL || "admin@emblicplus.com").toLowerCase(),
    password: process.env.ADMIN_PASSWORD || "ChangeMe123!"
  },
  mail: {
    host: process.env.SMTP_HOST || "",
    port: Number(process.env.SMTP_PORT) || 587,
    user: process.env.SMTP_USER || "",
    pass: process.env.SMTP_PASS || "",
    from: process.env.MAIL_FROM || "Emblic Plus <no-reply@emblicplus.com>"
  },
  // optional: newsletter sign-ups are copied to this Brevo list
  brevo: {
    apiKey: process.env.BREVO_API_KEY || "",
    listId: Number(process.env.BREVO_LIST_ID) || 0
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

/** Returns every reason this configuration is unsafe for production (empty when it is fine). */
export function productionConfigErrors(vars, config) {
  const errors = [];
  const required = [
    "MONGODB_URI", "JWT_SECRET", "JWT_ADMIN_SECRET", "CLIENT_URLS", "SHOP_URL",
    "CLOUDINARY_CLOUD_NAME", "CLOUDINARY_API_KEY", "CLOUDINARY_API_SECRET"
  ];
  for (const name of required) if (!vars[name]?.trim()) errors.push(`${name} is not set`);

  for (const name of ["JWT_SECRET", "JWT_ADMIN_SECRET"]) {
    const v = vars[name];
    if (v && (v.length < 32 || v.startsWith("change-me") || v.startsWith("dev-")))
      errors.push(`${name} must be a random string of at least 32 characters`);
  }
  if (vars.JWT_SECRET && vars.JWT_SECRET === vars.JWT_ADMIN_SECRET) errors.push("JWT_SECRET and JWT_ADMIN_SECRET must differ");

  // without a database name MongoDB silently uses one called "test"
  if (vars.MONGODB_URI && !/^mongodb(\+srv)?:\/\/[^/]+\/[^/?]+/.test(vars.MONGODB_URI))
    errors.push("MONGODB_URI must include a database name, e.g. ...mongodb.net/emblic-plus?...");

  const httpsOrigin = (u) => /^https:\/\/[^/*\s]+$/.test(u);
  if (vars.CLIENT_URLS && !(config.clientUrls.length && config.clientUrls.every(httpsOrigin)))
    errors.push("CLIENT_URLS must be a comma-separated list of https:// origins");
  if (vars.SHOP_URL && !httpsOrigin(config.shopUrl)) errors.push("SHOP_URL must be an https:// origin");

  if (!["lax", "strict", "none"].includes(config.cookieSameSite)) errors.push("COOKIE_SAMESITE must be lax, strict or none");
  if (!config.cookieSecure) errors.push("COOKIE_SECURE cannot be false in production");
  return errors;
}

if (isProd) {
  const errors = productionConfigErrors(process.env, env);
  if (errors.length) {
    console.error(`FATAL: invalid production configuration:\n - ${errors.join("\n - ")}`);
    process.exit(1);
  }
  // order emails are optional by design (an order must never depend on them), so warn instead of stopping
  if (!env.hasMail) console.warn("WARNING: SMTP_HOST, SMTP_USER or SMTP_PASS is missing. Order emails are disabled.");
}
