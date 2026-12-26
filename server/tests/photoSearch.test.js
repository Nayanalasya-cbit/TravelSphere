const { test, afterEach } = require("node:test");
const assert = require("node:assert/strict");
const { findPhotos, downloadPhoto } = require("../services/photoSearch");

const originalFetch = globalThis.fetch;
afterEach(() => {
  globalThis.fetch = originalFetch;
});

const page = (index, title, changes = {}, year = "2015-04-05 11:08:50") => ({
  index,
  title: `File:${title}`,
  imageinfo: [
    {
      mime: "image/jpeg",
      width: 4500,
      height: 3000,
      thumburl: "https://thumb.wikimedia.org/x.jpg",
      descriptionurl: "https://commons.wikimedia.org/wiki/File:X.jpg",
      extmetadata: {
        Artist: { value: '<a href="//x">Ann &amp; Bo</a>' },
        LicenseShortName: { value: "CC BY-SA 4.0" },
        LicenseUrl: { value: "https://creativecommons.org/licenses/by-sa/4.0" },
        DateTimeOriginal: { value: year },
      },
      ...changes,
    },
  ],
});

const fakeCommons = (pages) => {
  const searches = [];
  globalThis.fetch = async (url) => {
    searches.push(url.searchParams?.get("gsrsearch"));
    return new Response(JSON.stringify({ query: { pages } }));
  };
  return searches;
};

test("keeps modern landscape photos, scenic ones first, with their credit", async () => {
  fakeCommons([
    page(3, "Birla Mandir in Hyderabad.jpg"),
    page(1, "Something in Hyderabad.jpg"),
    page(2, "IKEA showroom, Hyderabad.jpg"),
    page(4, "Turgot map of Paris.jpg"),
    page(5, "Old view.jpg", {}, "between 24 April 1838 and 4 May 1838"),
    page(6, "Tall tower.jpg", { width: 3000, height: 4500 }),
  ]);
  const photos = await findPhotos("Hyderabad");

  assert.deepEqual(
    photos.map((photo) => photo.title),
    ["File:Birla Mandir in Hyderabad.jpg", "File:Something in Hyderabad.jpg"]
  );
  assert.equal(photos[0].credit.author, "Ann & Bo");
  assert.equal(photos[0].credit.license, "CC BY-SA 4.0");
});

test("tries the city alone when city and country find too little", async () => {
  const searches = fakeCommons([]);
  await findPhotos('Paris, France incategory:"x"');
  assert.ok(searches[0].startsWith("Paris France incategory x filetype"));
  assert.ok(searches[1].startsWith("Paris filetype"));
});

test("never downloads from another site", async () => {
  fakeCommons([page(1, "Beach.jpg", { thumburl: "https://evil.example/x.jpg" })]);
  await assert.rejects(downloadPhoto("File:Beach.jpg"), /Unexpected photo address/);
});
