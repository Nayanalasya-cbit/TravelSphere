// Looks up the coordinates and photos of many places in one request. Most well-known sights
// have a Wikipedia article, so this saves most of the one-per-second map lookups.
const userAgent = require("../utils/userAgent");

const API_URL = "https://en.wikipedia.org/w/api.php";
const TIMEOUT_MS = 6_000;
const MAX_TITLES = 50; // API limit per request
const INVALID_IN_TITLES = /[<>[\]{}|#]/;

const PHOTO_WIDTH = 500; // one of the sizes Wikimedia serves quickly

// "Munnar_Overview.jpg" -> its Commons page, which names the photographer and licence
const toPhoto = ({ thumbnail, pageimage }) =>
  thumbnail && pageimage
    ? {
        url: thumbnail.source,
        creditUrl: `https://commons.wikimedia.org/wiki/File:${encodeURIComponent(pageimage)}`,
      }
    : null;

// -> Map: name -> { lat, lon, title, photo }. Names without an article or location are left out.
const requestPlaces = async (names) => {
  const url = new URL(API_URL);
  url.search = new URLSearchParams({
    action: "query",
    format: "json",
    formatversion: "2",
    redirects: "1",
    prop: "coordinates|pageimages",
    colimit: "max",
    pilimit: "max",
    piprop: "thumbnail|name",
    pithumbsize: String(PHOTO_WIDTH),
    titles: names.join("|"),
  });

  const res = await fetch(url, {
    headers: { "User-Agent": userAgent() },
    signal: AbortSignal.timeout(TIMEOUT_MS),
  });
  if (!res.ok) throw new Error(`Wikipedia answered ${res.status}`);

  const { query = {} } = await res.json();
  const renamed = new Map(
    [...(query.normalized ?? []), ...(query.redirects ?? [])].map(({ from, to }) => [from, to])
  );
  const pages = new Map((query.pages ?? []).map((page) => [page.title, page]));

  const found = new Map();
  for (const name of names) {
    // A name can first be normalized and then redirected.
    const once = renamed.get(name) ?? name;
    const title = renamed.get(once) ?? once;
    const page = pages.get(title);
    const coordinates = page?.coordinates?.[0];
    if (coordinates) {
      found.set(name, {
        lat: coordinates.lat,
        lon: coordinates.lon,
        title,
        photo: toPhoto(page),
      });
    }
  }
  return found;
};

const findPlaces = async (names) => {
  const valid = names.filter((name) => !INVALID_IN_TITLES.test(name));
  const found = new Map();

  for (let i = 0; i < valid.length; i += MAX_TITLES) {
    const part = await requestPlaces(valid.slice(i, i + MAX_TITLES));
    part.forEach((value, name) => found.set(name, value));
  }
  return found;
};

module.exports = { findPlaces };
