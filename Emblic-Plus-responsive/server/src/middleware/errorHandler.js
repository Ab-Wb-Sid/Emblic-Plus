import multer from "multer";
import { env } from "../config/env.js";
import { ApiError } from "../utils/ApiError.js";

export const notFoundHandler = (req, res) => res.status(404).json({ message: `Route not found: ${req.method} ${req.originalUrl}` });

// eslint-disable-next-line no-unused-vars
export function errorHandler(err, req, res, _next) {
  if (err instanceof ApiError) return res.status(err.status).json({ message: err.message, errors: err.errors });
  if (err?.code === 11000) {
    const field = Object.keys(err.keyPattern || {})[0] || "value";
    return res.status(409).json({ message: `That ${field} is already in use.`, errors: { [field]: "Already in use" } });
  }
  if (err?.name === "CastError") return res.status(400).json({ message: "Invalid id" });
  if (err?.name === "ValidationError") return res.status(400).json({ message: err.message });
  if (err instanceof multer.MulterError) return res.status(400).json({ message: err.message });
  if (err?.type === "entity.parse.failed") return res.status(400).json({ message: "Invalid JSON body" });

  console.error(err);
  res.status(500).json({ message: env.isProd ? "Something went wrong" : err.message });
}
