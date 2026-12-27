// Free photos from Wikimedia Commons. No key needed, but most licences require
// naming the photographer, so every photo travels with its credit.
const ApiError = require("../utils/ApiError");
const userAgent = require("../utils/userAgent");
const { looksLikeImage, MAX_FILE_SIZE } = require("../middleware/uploadMiddleware");

const API_URL = "https://commons.wikimedia.org/w/api.php";
const TIMEOUT_MS = 10_000;
const SEARCH_COUNT = 50; // many are dropped by the filters below
const MAX_PHOTOS = 9;
const ENOUGH_PHOTOS = 4;
const THUMB_WIDTH = 500; // Wikimedia only serves certain widths quickly: 500 and 1280 are two
const FULL_WIDTH = 1280;

// Only photos that Commons users reviewed as "quality" or "featured" images.
const REVIEWED = "haswbstatement:P6731=Q63348069|P6731=Q63348049";

const NOT_TRAVEL =
  /\b(map|plan|painting|drawing|portraits?|logo|coat of arms|interior|ambulatory|nave|altar|pulpit|chapel|chandelier|showroom|ikea|office|conference|wikimedia\w*|residential|construction|road sign|bus|duck|bird|butterfly|insect|flower)\b/i;
const SCENIC =
  /skyline|panorama|view|sunset|sunrise|night|beach|coast|island|bay|lake|river|falls|mountain|valley|hill|fort|palace|castle|temple|mandir|masjid|mosque|minar|cathedral|basilica|tower|bridge|square|garden|market|street/i;

const callCommons = async (params) => {
  const url = new URL(API_URL);
  url.search = new URLSearchParams({
    action: "query",
    format: "json",
    formatversion: "2",
    prop: "imageinfo",
    iiprop: "url|mime|size|extmetadata",
    iiextmetadatafilter: "Artist|LicenseShortName|LicenseUrl|DateTimeOriginal",
    ...params,
  });

  const res = await fetch(url, {
    headers: { "User-Agent": userAgent() },
    signal: AbortSignal.timeout(TIMEOUT_MS),
  });
  if (!res.ok) throw new Error(`Wikimedia Commons answered ${res.status}`);

  return (await res.json()).query?.pages ?? [];
};

// Commons returns small pieces of HTML. The client shows the result as plain text.
const toText = (html = "") =>
  html
    .replace(/<[^>]*>/g, "")
    .replace(/&amp;/g, "&")
    .replace(/&quot;/g, '"')
    .replace(/&#0?39;/g, "'")
    .replace(/&nbsp;|\s+/g, " ")
    .trim();

const toPhoto = ({ title, imageinfo: [info] }) => {
  const { Artist, LicenseShortName, LicenseUrl } = info.extmetadata ?? {};
  const licenseUrl = LicenseUrl?.value ?? "";

  return {
    title,
    thumbUrl: info.thumburl,
    credit: {
      author: toText(Artist?.value).slice(0, 120) || "Unknown author",
      license: toText(LicenseShortName?.value).slice(0, 60),
      licenseUrl: licenseUrl.startsWith("https://") ? licenseUrl : "",
      pageUrl: info.descriptionurl,
    },
  };
};

// Leaves out subjects that don't show the place, maps, paintings, very old pictures, and shapes that crop badly.
const isTravelPhoto = ({ title, imageinfo }) => {
  const info = imageinfo?.[0];
  if (!info?.thumburl || info.mime !== "image/jpeg") return false;
  if (!info.extmetadata?.LicenseShortName?.value) return false;
  if (NOT_TRAVEL.test(title)) return false;

  const years = toText(info.extmetadata.DateTimeOriginal?.value).match(/\b(1[5-9]|20)\d\d\b/g);
  const shape = info.width / info.height;

  return Number(years?.[0]) >= 1990 && info.width >= FULL_WIDTH && shape >= 1.2 && shape <= 2.2;
};

const search = async (words) => {
  const pages = await callCommons({
    generator: "search",
    gsrnamespace: "6",
    gsrlimit: String(SEARCH_COUNT),
    gsrsearch: `${words} filetype:bitmap ${REVIEWED}`,
    iiurlwidth: String(THUMB_WIDTH),
  });

  return pages
    .filter(isTravelPhoto)
    // Scenic titles first, then the order Commons ranked them in.
    .toSorted((a, b) => SCENIC.test(b.title) - SCENIC.test(a.title) || a.index - b.index)
    .slice(0, MAX_PHOTOS)
    .map(toPhoto);
};

// Keeps search operators such as "-" or "incategory:" out of the query.
const toWords = (text) => text.replace(/[^\p{L}\p{N}\s]/gu, " ").replace(/\s+/g, " ").trim();

const findPhotos = async (destination) => {
  const photos = await search(toWords(destination));
  if (photos.length >= ENOUGH_PHOTOS || !destination.includes(",")) return photos;

  // "Paris, France" can be too strict, so try "Paris" alone.
  const more = await search(toWords(destination.split(",")[0]));
  const seen = new Set(photos.map((photo) => photo.title));
  return [...photos, ...more.filter((photo) => !seen.has(photo.title))].slice(0, MAX_PHOTOS);
};

// files: names such as "Appam.jpg" -> Map: file -> credit. Files that aren't on Commons are
// left out, because then nobody could check the licence.
const findCredits = async (files) => {
  if (files.length === 0) return new Map();

  const nameOf = (title) => title.replace(/^File:/, "").replace(/_/g, " ");
  const pages = await callCommons({ titles: files.map((file) => `File:${file}`).join("|") });
  const credits = new Map(
    pages
      .filter(({ imageinfo }) => imageinfo?.[0])
      .map((page) => [nameOf(page.title), toPhoto(page).credit])
  );
  return new Map(
    files.filter((file) => credits.has(nameOf(file))).map((file) => [file, credits.get(nameOf(file))])
  );
};

// Downloads one photo by its Commons title. The address always comes from Commons,
// never from the user, so this can't be used to fetch other addresses.
const downloadPhoto = async (title) => {
  const [page] = await callCommons({ titles: title, iiurlwidth: String(FULL_WIDTH) });
  if (!page || page.missing || !isTravelPhoto(page)) {
    throw new ApiError(404, "That photo is no longer available. Choose another one.");
  }

  const url = new URL(page.imageinfo[0].thumburl);
  if (url.protocol !== "https:" || !url.hostname.endsWith(".wikimedia.org")) {
    throw new Error(`Unexpected photo address: ${url.hostname}`);
  }

  const res = await fetch(url, {
    headers: { "User-Agent": userAgent() },
    signal: AbortSignal.timeout(TIMEOUT_MS),
  });
  if (!res.ok) throw new Error(`Photo download answered ${res.status}`);

  const buffer = Buffer.from(await res.arrayBuffer());
  if (buffer.length > MAX_FILE_SIZE || !looksLikeImage(buffer)) {
    throw new Error("Photo download was too large or not an image");
  }

  return { buffer, credit: toPhoto(page).credit };
};

module.exports = { findPhotos, findCredits, downloadPhoto };
