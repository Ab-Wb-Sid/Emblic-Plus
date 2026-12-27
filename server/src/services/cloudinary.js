import { env } from "../config/env.js";

/** The Cloudinary client, loaded only when an image is stored or opened. */
export async function getCloudinary() {
  const { v2: cloudinary } = await import("cloudinary");
  cloudinary.config({ cloud_name: env.cloudinary.cloudName, api_key: env.cloudinary.apiKey, api_secret: env.cloudinary.apiSecret });
  return cloudinary;
}

export async function uploadToCloudinary(buffer, options) {
  const cloudinary = await getCloudinary();
  return new Promise((resolve, reject) => {
    cloudinary.uploader.upload_stream({ resource_type: "image", ...options }, (err, r) => (err ? reject(err) : resolve(r))).end(buffer);
  });
}
