// "Fort Kochi (Kerala)" -> "fort-kochi-kerala"
// Keep in step with client/client/src/utils/destinations.js
const slugify = (text) =>
  text
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");

module.exports = slugify;
