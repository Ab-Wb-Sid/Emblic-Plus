import multer from "multer";
import { badRequest } from "../utils/ApiError.js";

const ALLOWED = ["image/jpeg", "image/png", "image/webp"];

export const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 4 * 1024 * 1024, files: 1 },
  fileFilter: (_req, file, cb) => (ALLOWED.includes(file.mimetype) ? cb(null, true) : cb(badRequest("Only JPG, PNG or WebP images are allowed")))
});
