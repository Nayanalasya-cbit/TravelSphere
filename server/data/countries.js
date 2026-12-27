// Facts a traveller may rely on, so they are written down here and never asked from the AI.
// Checked on 26 December 2026 against:
//   https://en.wikipedia.org/wiki/List_of_emergency_telephone_numbers
//   https://en.wikipedia.org/wiki/Mains_electricity_by_country
// A country without `emergency` had unclear or conflicting sources: the page then only
// links to official advice. Add a number only after checking a government website.
const all = (number) => [{ label: "Police, ambulance, fire", number }];
const each = (police, ambulance, fire) => [
  { label: "Police", number: police },
  { label: "Ambulance", number: ambulance },
  ...(fire ? [{ label: "Fire", number: fire }] : []),
];

const country = (currency, plugs, volts, emergency) => ({ currency, plugs, volts, emergency });

module.exports = {
  AE: country("AED", ["G"], "230 V", each("999", "998", "997")),
  AR: country("ARS", ["C", "I"], "220 V", each("911", "107", "100")),
  AT: country("EUR", ["C", "F"], "230 V", all("112")),
  AU: country("AUD", ["I"], "230 V", all("000")),
  BE: country("EUR", ["C", "E"], "230 V", all("112")),
  BR: country("BRL", ["C", "N"], "127 V or 220 V", each("190", "192", "193")),
  BT: country("BTN", ["C", "D", "F", "G", "M"], "230 V", each("113", "112", "110")),
  CA: country("CAD", ["A", "B"], "120 V", all("911")),
  CH: country("CHF", ["C", "J"], "230 V", each("117", "144", "118")),
  CN: country("CNY", ["A", "I"], "220 V", each("110", "120", "119")),
  CZ: country("CZK", ["C", "E"], "230 V", all("112")),
  DE: country("EUR", ["C", "F"], "230 V", each("110", "112", "112")),
  DK: country("DKK", ["C", "E", "F", "K"], "230 V", all("112")),
  EG: country("EGP", ["C", "F"], "220 V", each("122", "123", "180")),
  ES: country("EUR", ["C", "F"], "230 V", all("112")),
  FI: country("EUR", ["C", "F"], "230 V", all("112")),
  FR: country("EUR", ["C", "E"], "230 V", all("112")),
  GB: country("GBP", ["G"], "230 V", all("999")),
  GR: country("EUR", ["C", "F"], "230 V", all("112")),
  HK: country("HKD", ["G"], "220 V", all("999")),
  HR: country("EUR", ["C", "F"], "230 V", all("112")),
  HU: country("HUF", ["C", "F"], "230 V", all("112")),
  ID: country("IDR", ["C", "F"], "230 V"),
  IE: country("EUR", ["G"], "230 V", all("112")),
  IN: country("INR", ["C", "D", "M"], "230 V", all("112")),
  IS: country("ISK", ["C", "F"], "230 V", all("112")),
  IT: country("EUR", ["C", "F", "L"], "230 V", all("112")),
  JP: country("JPY", ["A", "B"], "100 V", each("110", "119", "119")),
  KE: country("KES", ["G"], "240 V", all("999")),
  KH: country("KHR", ["A", "C", "G"], "230 V", each("117", "119", "118")),
  KR: country("KRW", ["C", "F"], "220 V", each("112", "119", "119")),
  LK: country("LKR", ["D", "G", "M"], "230 V"),
  MA: country("MAD", ["C", "E"], "220 V"),
  MU: country("MUR", ["C", "E", "G"], "230 V"),
  MV: country("MVR", ["D", "G", "J", "K", "L"], "230 V"),
  MX: country("MXN", ["A", "B"], "127 V", all("911")),
  MY: country("MYR", ["C", "G", "M"], "230 V", all("999")),
  NL: country("EUR", ["C", "F"], "230 V", all("112")),
  NO: country("NOK", ["C", "F"], "230 V", each("112", "113", "110")),
  NP: country("NPR", ["C", "D", "M"], "230 V", each("100", "102", "101")),
  NZ: country("NZD", ["I"], "230 V", all("111")),
  OM: country("OMR", ["G"], "240 V", all("9999")),
  PE: country("PEN", ["A", "B", "C"], "220 V"),
  PH: country("PHP", ["A", "B", "C"], "230 V", all("911")),
  PL: country("PLN", ["C", "E"], "230 V", all("112")),
  PT: country("EUR", ["C", "E", "F"], "230 V", all("112")),
  QA: country("QAR", ["D", "G"], "240 V", all("999")),
  SA: country("SAR", ["G"], "230 V"),
  SE: country("SEK", ["C", "F"], "230 V", all("112")),
  SG: country("SGD", ["C", "G", "M"], "230 V", each("999", "995", "995")),
  TH: country("THB", ["A", "B", "C", "O"], "230 V", each("191", "1669", "199")),
  TR: country("TRY", ["C", "F"], "230 V", all("112")),
  TW: country("TWD", ["A", "B"], "110 V", each("110", "119", "119")),
  US: country("USD", ["A", "B"], "120 V", all("911")),
  VN: country("VND", ["A", "B", "C", "F"], "220 V", each("113", "115", "114")),
  ZA: country("ZAR", ["C", "M", "N"], "230 V", each("10111", "10177")),
};
