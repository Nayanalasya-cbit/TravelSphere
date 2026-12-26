const MAX_SIDE = 2000;
const QUALITY = 0.85;

// Phone photos are often larger than the 5 MB limit. Redrawing makes them smaller,
// and also removes hidden data such as the GPS position where they were taken.
export async function shrinkImage(file) {
  let bitmap;
  try {
    bitmap = await createImageBitmap(file, { imageOrientation: "from-image" });
  } catch {
    const message = "This file can't be opened. Use JPEG, PNG or WebP (not HEIC).";
    throw Object.assign(new Error(message), { userMessage: message });
  }

  const scale = Math.min(1, MAX_SIDE / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);

  const context = canvas.getContext("2d");
  context.fillStyle = "white"; // JPEG has no transparency
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();

  const blob = await new Promise((resolve) => canvas.toBlob(resolve, "image/jpeg", QUALITY));
  if (!blob) throw new Error("The browser could not convert the photo");
  return blob;
}
