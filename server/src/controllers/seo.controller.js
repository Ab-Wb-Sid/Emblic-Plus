import Product from "../models/Product.js";
import { env } from "../config/env.js";
import { asyncHandler } from "../utils/asyncHandler.js";

// Public pages worth indexing. Cart, checkout, account and tracking are left out on purpose.
const PAGES = ["", "/shop", "/ingredients", "/privacy", "/terms", "/returns"];

const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

export const sitemap = asyncHandler(async (_req, res) => {
  const products = await Product.find({ isActive: true }).select("slug updatedAt").sort("slug").lean();
  const urls = [
    ...PAGES.map((p) => ({ loc: env.shopUrl + p })),
    ...products.map((p) => ({ loc: `${env.shopUrl}/product/${encodeURIComponent(p.slug)}`, lastmod: p.updatedAt }))
  ];
  const body = urls
    .map((u) => `  <url><loc>${esc(u.loc)}</loc>${u.lastmod ? `<lastmod>${new Date(u.lastmod).toISOString().slice(0, 10)}</lastmod>` : ""}</url>`)
    .join("\n");
  res.type("application/xml").send(`<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${body}\n</urlset>\n`);
});
