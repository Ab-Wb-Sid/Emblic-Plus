import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
export const UPLOAD_DIR = path.resolve(here, "../../uploads"); // served to everyone at /uploads
export const PRIVATE_DIR = path.resolve(here, "../../private-uploads"); // never served directly
