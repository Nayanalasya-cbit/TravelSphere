import api from "../api/client";
import { uploadImage } from "../api/uploadImage";
import { shrinkImage } from "./shrinkImage";

// items: free photos { id, title, thumbUrl, place } and uploads { id, file, thumbUrl, place }.
// place is the stop a photo shows, or "" for the whole trip. coverId: one of the items, or null.
export const NO_PHOTOS = { items: [], coverId: null };

export const findCover = ({ items, coverId }) => items.find(({ id }) => id === coverId);

// The first photo becomes the cover, unless the trip already has one.
export const addPhotos = ({ items, coverId }, added, hasCover) => ({
  items: [...items, ...added],
  coverId: coverId ?? (hasCover ? null : (added[0]?.id ?? null)),
});

export function removePhoto({ items, coverId }, id, hasCover) {
  const left = items.filter((item) => item.id !== id);
  if (coverId !== id) return { items: left, coverId };
  return { items: left, coverId: hasCover ? null : (left[0]?.id ?? null) };
}

// -> the trip fields for the cover, or {} to keep the current one
export async function saveCover(photos) {
  const cover = findCover(photos);
  if (!cover) return {};

  if (cover.title) {
    const { data } = await api.post("/api/photos/import", { title: cover.title });
    return { image: data.imageUrl, imageCredit: data.credit };
  }
  const small = await shrinkImage(cover.file);
  return { image: await uploadImage(new File([small], "cover.jpg", { type: small.type })) };
}

const saveOne = async (url, { title, file, place }) => {
  if (title) return api.post(`${url}/import`, { title, place });

  const formData = new FormData();
  formData.append("place", place);
  formData.append("image", await shrinkImage(file), "photo.jpg");
  return api.post(url, formData);
};

// Adds the photos to the scrapbook. The cover is only added when it shows a stop, so it
// also appears there. Returns how many failed: the trip itself is already saved, so one
// bad photo must not stop the rest.
export async function saveToScrapbook(tripId, photos) {
  let failed = 0;

  for (const item of photos.items) {
    if (item.id === photos.coverId && !item.place) continue;
    try {
      await saveOne(`/api/trips/${tripId}/photos`, item);
    } catch {
      failed += 1;
    }
  }
  return failed;
}
