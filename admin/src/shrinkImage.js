const MAX_SIDE = 1800;

/** Phone screenshots are several MB. Re-saves big ones as a smaller JPG that is still easy to read. */
export async function shrinkImage(file) {
  if (file.size < 400 * 1024) return file;
  try {
    const img = await createImageBitmap(file);
    const scale = Math.min(1, MAX_SIDE / Math.max(img.width, img.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(img.width * scale);
    canvas.height = Math.round(img.height * scale);
    const ctx = canvas.getContext("2d");
    ctx.fillStyle = "#fff"; // JPG has no transparency
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
    const blob = await new Promise((ok) => canvas.toBlob(ok, "image/jpeg", 0.85));
    return blob && blob.size < file.size ? new File([blob], "payment.jpg", { type: "image/jpeg" }) : file;
  } catch {
    return file; // let the server decide
  }
}
