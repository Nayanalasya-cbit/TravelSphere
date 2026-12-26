import api from "../api/client";
import { uploadImage } from "../api/uploadImage";
import { shrinkImage } from "./shrinkImage";

// found: a free photo, or null. uploads: [{ id, file, previewUrl }]. coverId: one of the uploads.
export const NO_PHOTOS = { found: null, uploads: [], coverId: null };

// The upload used as the cover. A free photo takes its place.
export const findCover = ({ found, uploads, coverId }) =>
  found ? undefined : uploads.find(({ id }) => id === coverId);

// -> the trip fields for the cover, or {} to keep the current one
export async function saveCover(photos) {
  if (photos.found) {
    const { data } = await api.post("/api/photos/import", { title: photos.found.title });
    return { image: data.imageUrl, imageCredit: data.credit };
  }

  const cover = findCover(photos);
  if (!cover) return {};

  const small = await shrinkImage(cover.file);
  return { image: await uploadImage(new File([small], "cover.jpg", { type: small.type })) };
}

// Adds the other uploads to the scrapbook. Returns how many failed: the trip itself is
// already saved, so one bad photo must not stop the rest.
export async function saveToScrapbook(tripId, photos) {
  const cover = findCover(photos);
  let failed = 0;

  for (const upload of photos.uploads) {
    if (upload === cover) continue;
    try {
      const formData = new FormData();
      formData.append("image", await shrinkImage(upload.file), "photo.jpg");
      await api.post(`/api/trips/${tripId}/photos`, formData);
    } catch {
      failed += 1;
    }
  }
  return failed;
}
