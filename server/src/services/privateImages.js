import crypto from "node:crypto";
import fs from "node:fs/promises";
import path from "node:path";
import { env } from "../config/env.js";
import { ApiError } from "../utils/ApiError.js";
import { PRIVATE_DIR } from "../utils/paths.js";
import { getCloudinary, uploadToCloudinary } from "./cloudinary.js";

/**
 * Images only staff may see. In Cloudinary they are "authenticated": the plain image address is refused, and the
 * only way in is a signed link that stops working after a few minutes. The database keeps just the reference.
 */
const FOLDER = "payment-screenshots";
const LINK_SECONDS = 5 * 60;
const TYPE = "authenticated";
const LOCAL = "local/"; // development without Cloudinary: a folder on disk that is never served directly

const localPath = (key) => path.join(PRIVATE_DIR, path.basename(key));
const storageError = (action) => (err) => {
  console.error(`Cloudinary could not ${action} a private image:`, err?.message || err);
  throw new ApiError(502, `Couldn't ${action} the screenshot. Please try again.`);
};

/** Stores the image and returns what is needed to find it again. */
export async function savePrivateImage(buffer, { name, format }) {
  const id = `${name}-${crypto.randomBytes(6).toString("hex")}`;
  if (env.hasCloudinary) {
    const r = await uploadToCloudinary(buffer, { folder: FOLDER, public_id: id, type: TYPE }).catch(storageError("save"));
    return { key: r.public_id, format: r.format };
  }
  if (env.isProd) throw new ApiError(503, "Image storage is not configured");
  await fs.mkdir(PRIVATE_DIR, { recursive: true });
  await fs.writeFile(localPath(`${id}.${format}`), buffer);
  return { key: `${LOCAL}${id}.${format}`, format };
}

/** Returns `{ url }`, a short-lived link, or `{ file }` for an image kept on disk. */
export async function openPrivateImage({ key, format }) {
  if (key.startsWith(LOCAL)) return { file: localPath(key) };
  const cloudinary = await getCloudinary();
  return { url: cloudinary.utils.private_download_url(key, format, { type: TYPE, expires_at: Math.floor(Date.now() / 1000) + LINK_SECONDS }) };
}

export async function deletePrivateImage({ key }) {
  if (key.startsWith(LOCAL)) return fs.rm(localPath(key), { force: true });
  const cloudinary = await getCloudinary();
  const r = await cloudinary.uploader.destroy(key, { type: TYPE, invalidate: true }).catch(storageError("remove"));
  if (!["ok", "not found"].includes(r.result)) storageError("remove")(r.result);
}
