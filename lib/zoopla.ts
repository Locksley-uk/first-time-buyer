// Zoopla has no public listings API, so the app links out to Zoopla's own
// search pages and lets users save homes they find there. The query
// parameters below (price_max, beds_min) are taken from Zoopla's public search
// URLs, not from a documented API, and may change.

export const PROPERTY_TYPES = [
  { id: "property", label: "Any type" },
  { id: "houses", label: "Houses" },
  { id: "flats", label: "Flats" },
] as const;

export type PropertyType = (typeof PROPERTY_TYPES)[number]["id"];

export interface ZooplaSearch {
  location: string;
  maxPrice: number;
  minBeds: number;
  propertyType: PropertyType;
}

/** "Milton Keynes" -> "milton-keynes", "SW1A 1AA" -> "sw1a-1aa". */
export function locationSlug(location: string): string {
  return location
    .trim()
    .toLowerCase()
    .replace(/&/g, " and ")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

export function zooplaSearchUrl(s: ZooplaSearch): string {
  const slug = locationSlug(s.location) || "uk";
  const url = new URL(`https://www.zoopla.co.uk/for-sale/${s.propertyType}/${slug}/`);
  if (s.minBeds > 0) url.searchParams.set("beds_min", String(Math.round(s.minBeds)));
  if (s.maxPrice > 0) url.searchParams.set("price_max", String(Math.round(s.maxPrice)));
  return url.toString();
}

/** Accepts only https links on zoopla.co.uk, so saved links are safe to render. */
export function normaliseZooplaUrl(input: string): string | null {
  const raw = input.trim();
  if (!raw) return null;
  try {
    const url = new URL(raw.startsWith("http") ? raw : `https://${raw}`);
    const host = url.hostname.toLowerCase();
    if (url.protocol !== "https:" && url.protocol !== "http:") return null;
    if (host !== "zoopla.co.uk" && host !== "www.zoopla.co.uk") return null;
    url.protocol = "https:";
    url.hostname = "www.zoopla.co.uk";
    url.hash = "";
    return url.toString();
  } catch {
    return null;
  }
}

/** Zoopla listing pages look like /for-sale/details/12345678/. */
export function zooplaListingId(url: string): string | null {
  return url.match(/\/details\/(\d+)/)?.[1] ?? null;
}
