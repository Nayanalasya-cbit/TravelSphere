import api from "./client";

const MAX_FILE_SIZE = 5 * 1024 * 1024; // keep in step with the server
export const IMAGE_TYPES = "image/jpeg,image/png,image/webp";

const userError = (message) => Object.assign(new Error(message), { userMessage: message });

// Uploads one image and returns its URL.
export async function uploadImage(file) {
  if (!IMAGE_TYPES.split(",").includes(file.type)) {
    throw userError("Only JPEG, PNG and WebP images are allowed.");
  }
  if (file.size > MAX_FILE_SIZE) {
    throw userError("Image must be 5 MB or smaller.");
  }

  const formData = new FormData();
  formData.append("image", file);

  const res = await api.post("/api/upload", formData);
  return res.data.imageUrl;
}
