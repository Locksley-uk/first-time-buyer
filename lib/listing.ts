// Reads the details Keystone needs out of listing text the buyer copied from
// Zoopla (or another portal) and pasted in. Nothing is fetched from Zoopla:
// this only reads text the buyer gives us. Anything it isn't sure about is
// left empty for the buyer to fill in.

import { normaliseZooplaUrl } from "./zoopla";

export type ListingTenure = "freehold" | "leasehold" | "share-of-freehold";

export interface ListingDetails {
  name: string | null;
  url: string | null;
  price: number | null;
  /** e.g. "Offers over", "Guide price". */
  priceQualifier: string | null;
  beds: number | null;
  propertyType: string | null;
  tenure: ListingTenure | null;
  leaseYears: number | null;
  serviceChargeYearly: number | null;
  groundRentYearly: number | null;
  epc: string | null;
  councilTaxBand: string | null;
}

export const LISTING_FIELDS: { key: keyof ListingDetails; label: string }[] = [
  { key: "price", label: "price" },
  { key: "beds", label: "bedrooms" },
  { key: "tenure", label: "tenure" },
  { key: "leaseYears", label: "lease length" },
  { key: "serviceChargeYearly", label: "service charge" },
  { key: "groundRentYearly", label: "ground rent" },
  { key: "epc", label: "EPC rating" },
  { key: "councilTaxBand", label: "council tax band" },
  { key: "name", label: "address" },
  { key: "url", label: "Zoopla link" },
];

export const EMPTY_LISTING: ListingDetails = {
  name: null, url: null, price: null, priceQualifier: null, beds: null, propertyType: null,
  tenure: null, leaseYears: null, serviceChargeYearly: null, groundRentYearly: null, epc: null, councilTaxBand: null,
};

const MONEY = String.raw`£\s?(\d{1,3}(?:,\d{3})+|\d+)(?:\.(\d{1,2}))?\s*(k|m)?\b`;

function money(whole: string, pence?: string, unit?: string): number {
  let n = Number(whole.replace(/,/g, "")) + (pence ? Number(`0.${pence}`) : 0);
  if (unit?.toLowerCase() === "k") n *= 1_000;
  if (unit?.toLowerCase() === "m") n *= 1_000_000;
  return n;
}

const PERIOD = /^\s*(?:\(|-|–)?\s*(per\s+(?:calendar\s+)?(month|annum|year|quarter|week)|pcm|pa\b|p\.a\.|pw\b|a\s+(month|year|week)|monthly|yearly|annually|quarterly|weekly|\/\s*(month|year|yr|mo|week|pa))/i;

function toYearly(amount: number, period: string | undefined): number {
  const p = (period ?? "").toLowerCase();
  if (/month|pcm|\/\s*mo/.test(p)) return amount * 12;
  if (/quarter/.test(p)) return amount * 4;
  if (/week|pw/.test(p)) return amount * 52;
  return amount;
}

/** Amount stated next to a label, converted to £ a year. 0 for "peppercorn". */
function chargeAfter(text: string, label: RegExp): number | null {
  const m = text.match(new RegExp(label.source + String.raw`[^£\n]{0,25}?(?:` + MONEY + `)`, "i"));
  if (m) {
    const amount = money(m[1], m[2], m[3]);
    const rest = text.slice((m.index ?? 0) + m[0].length);
    return Math.round(toYearly(amount, rest.match(PERIOD)?.[0]));
  }
  if (new RegExp(label.source + String.raw`[^\n]{0,25}peppercorn`, "i").test(text)) return 0;
  return null;
}

function findPrice(text: string): { price: number; qualifier: string | null } | null {
  const re = new RegExp(
    String.raw`(guide price|offers over|offers in excess of|offers in the region of|oiro|oieo|asking price|fixed price|offers from|from)?[\s:]*` + MONEY,
    "gi",
  );
  for (const m of text.matchAll(re)) {
    const start = m.index ?? 0;
    const before = text.slice(Math.max(0, start - 40), start).toLowerCase();
    const after = text.slice(start + m[0].length, start + m[0].length + 20);
    // Skip rents, charges, estimates and other prices that aren't the asking price.
    if (PERIOD.test(after)) continue;
    if (/(service charge|ground rent|council tax|deposit|stamp duty|mortgage|repayment|sold|estimate|valuation|rent|reduced from|was)\s*[:\-]?\s*$/.test(before.trim() + " ")) continue;
    if (/(service charge|ground rent|council tax|stamp duty|mortgage|last sold|sold for|estimated)[^\n]*$/.test(before)) continue;
    const price = money(m[2], m[3], m[4]);
    if (price < 10_000 || price > 50_000_000) continue;
    const q = m[1] && m[1].toLowerCase() !== "from" ? m[1].replace(/\b\w/, (c) => c.toUpperCase()) : null;
    return { price: Math.round(price), qualifier: q };
  }
  return null;
}

function findTenure(text: string): ListingTenure | null {
  const labelled = text.match(/tenure\s*[:\-]?\s*(share of freehold|leasehold|freehold)/i);
  const word = (labelled?.[1] ?? "").toLowerCase();
  if (word === "share of freehold") return "share-of-freehold";
  if (word === "leasehold") return "leasehold";
  if (word === "freehold") return "freehold";
  if (/share of (the )?freehold/i.test(text)) return "share-of-freehold";
  const lease = /\bleasehold\b/i.test(text);
  const free = /\bfreehold\b/i.test(text);
  if (lease && !free) return "leasehold";
  if (free && !lease) return "freehold";
  return null;
}

function findLeaseYears(text: string): number | null {
  const patterns = [
    /(?:time remaining on lease|remaining lease|lease remaining|years remaining|unexpired (?:term|lease)|lease length|length of lease|lease term)[^\d\n]{0,25}(\d{2,4})\s*(?:years?|yrs)?/i,
    /(\d{2,4})\s*(?:years?|yrs)\s*(?:remaining|left|unexpired)/i,
    /(\d{2,4})\s*(?:years?|yrs)\s*(?:left\s+)?on\s+(?:the\s+)?lease/i,
  ];
  for (const re of patterns) {
    const m = text.match(re);
    if (m) {
      const n = Number(m[1]);
      if (n > 0 && n <= 999) return n;
    }
  }
  return null;
}

const TYPES = [
  "end of terrace house", "semi-detached house", "terraced house", "detached house", "town house",
  "maisonette", "bungalow", "apartment", "cottage", "studio", "flat", "house",
];

function findType(text: string): string | null {
  const lower = text.toLowerCase();
  let best: { t: string; i: number } | null = null;
  for (const t of TYPES) {
    const i = lower.search(new RegExp(String.raw`\b${t.replace(/ /g, String.raw`[\s-]`)}\b`));
    if (i >= 0 && (!best || i < best.i)) best = { t, i };
  }
  return best ? (best.t === "apartment" ? "flat" : best.t) : null;
}

const POSTCODE = /\b([A-Z]{1,2}\d[A-Z\d]?)(\s*\d[A-Z]{2})?\b/;

function findAddress(lines: string[]): string | null {
  for (const raw of lines.slice(0, 25)) {
    const line = raw.trim();
    if (!line || line.length > 90 || line.includes("£") || /for sale|bed|bath|reception/i.test(line)) continue;
    if (line.includes(",") && POSTCODE.test(line)) return line.replace(/\s+/g, " ");
  }
  return null;
}

export function parseListing(input: string): ListingDetails {
  const text = input.replace(/ /g, " ").replace(/\r/g, "");
  const lines = text.split("\n");
  const out: ListingDetails = { ...EMPTY_LISTING };

  const url = text.match(/(?:https?:\/\/)?(?:www\.)?zoopla\.co\.uk\/[^\s)"']+/i)?.[0];
  out.url = url ? normaliseZooplaUrl(url) : null;

  const price = findPrice(text);
  if (price) { out.price = price.price; out.priceQualifier = price.qualifier; }

  const beds = text.match(/\b(\d{1,2})\s*(?:bed(?:room)?s?)\b/i);
  if (beds) out.beds = Number(beds[1]);
  else if (/\bstudio\b/i.test(text)) out.beds = 0;

  out.propertyType = findType(text);
  out.tenure = findTenure(text);
  out.leaseYears = out.tenure === "freehold" ? null : findLeaseYears(text);
  out.serviceChargeYearly = chargeAfter(text, /service charge/);
  out.groundRentYearly = chargeAfter(text, /ground rent/);
  out.epc = text.match(/(?:\bepc\b|energy (?:efficiency )?rating|energy performance)(?:\s*rating)?\s*[:\-]?\s*(?:band\s*)?([A-G])\b(?![a-z])/i)?.[1].toUpperCase() ?? null;
  out.councilTaxBand = text.match(/council tax(?:\s*band)?\s*[:\-]?\s*(?:band\s*)?([A-I])\b(?![a-z])/i)?.[1].toUpperCase() ?? null;

  const address = findAddress(lines);
  const label = [out.beds !== null && out.beds > 0 ? `${out.beds}-bed` : null, out.propertyType].filter(Boolean).join(" ");
  out.name = address ? (label ? `${label}, ${address}` : address) : null;
  return out;
}

const num = (v: unknown, max: number) =>
  typeof v === "number" && Number.isFinite(v) && v >= 0 && v <= max ? Math.round(v) : null;
const str = (v: unknown, max: number) => (typeof v === "string" && v.trim() ? v.trim().slice(0, max) : null);

/** Checks details that came from outside the app (e.g. the Claude extractor). */
export function sanitiseListing(raw: unknown): ListingDetails {
  const r = (raw && typeof raw === "object" ? raw : {}) as Record<string, unknown>;
  const tenure = r.tenure === "freehold" || r.tenure === "leasehold" || r.tenure === "share-of-freehold" ? r.tenure : null;
  const epc = typeof r.epc === "string" && /^[A-G]$/i.test(r.epc) ? r.epc.toUpperCase() : null;
  const band = typeof r.councilTaxBand === "string" && /^[A-I]$/i.test(r.councilTaxBand) ? r.councilTaxBand.toUpperCase() : null;
  const url = typeof r.url === "string" ? normaliseZooplaUrl(r.url) : null;
  return {
    name: str(r.name, 120),
    url,
    price: num(r.price, 50_000_000),
    priceQualifier: str(r.priceQualifier, 40),
    beds: num(r.beds, 20),
    propertyType: str(r.propertyType, 40),
    tenure,
    leaseYears: tenure === "freehold" ? null : num(r.leaseYears, 999),
    serviceChargeYearly: num(r.serviceChargeYearly, 100_000),
    groundRentYearly: num(r.groundRentYearly, 100_000),
    epc,
    councilTaxBand: band,
  };
}

/** Which of the fields people care about were found. */
export function foundFields(d: ListingDetails) {
  const found = LISTING_FIELDS.filter((f) => d[f.key] !== null);
  const missing = LISTING_FIELDS.filter((f) => d[f.key] === null && f.key !== "url" && !(f.key === "leaseYears" && d.tenure === "freehold") && !((f.key === "serviceChargeYearly" || f.key === "groundRentYearly") && d.tenure === "freehold"));
  return { found, missing };
}
