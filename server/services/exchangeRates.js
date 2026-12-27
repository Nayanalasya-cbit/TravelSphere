// Daily reference rates from central banks, through Frankfurter. No key needed.
// Docs: https://frankfurter.dev/
const DEFAULT_URL = "https://api.frankfurter.dev";
const TIMEOUT_MS = 8_000;

// -> how much one unit of `base` is worth in `quote`
const fetchRate = async (base, quote) => {
  if (base === quote) return 1;

  const url = new URL(`/v2/rate/${base}/${quote}`, process.env.RATES_URL || DEFAULT_URL);
  const res = await fetch(url, { signal: AbortSignal.timeout(TIMEOUT_MS) });
  if (!res.ok) throw new Error(`Frankfurter answered ${res.status}`);

  const { rate } = await res.json();
  if (!(rate > 0)) throw new Error("Frankfurter sent no rate");
  return rate;
};

module.exports = { fetchRate };
