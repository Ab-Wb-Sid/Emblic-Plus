import test from "node:test";
import assert from "node:assert/strict";
import { productionConfigErrors } from "../config/env.js";

const vars = {
  MONGODB_URI: "mongodb+srv://u:p@cluster.example.mongodb.net/emblic-plus?retryWrites=true",
  JWT_SECRET: "a".repeat(64), JWT_ADMIN_SECRET: "b".repeat(64),
  CLIENT_URLS: "https://emblicplus.com", SHOP_URL: "https://emblicplus.com",
  CLOUDINARY_CLOUD_NAME: "x", CLOUDINARY_API_KEY: "x", CLOUDINARY_API_SECRET: "x"
};
const config = { clientUrls: ["https://emblicplus.com"], shopUrl: "https://emblicplus.com", cookieSameSite: "lax", cookieSecure: true };

test("a complete production configuration passes", () => {
  assert.deepEqual(productionConfigErrors(vars, config), []);
});

test("missing Cloudinary, weak secrets and unsafe cookies are refused", () => {
  const errors = productionConfigErrors(
    { ...vars, CLOUDINARY_API_KEY: "", JWT_SECRET: "short", MONGODB_URI: "mongodb+srv://u:p@h.net/?x=1" },
    { ...config, cookieSecure: false }
  ).join("|");
  for (const word of ["CLOUDINARY_API_KEY", "JWT_SECRET", "database name", "COOKIE_SECURE"]) assert.ok(errors.includes(word), word);
});
