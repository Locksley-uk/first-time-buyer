import { describe, expect, it } from "vitest";
import { assessHome, maxAffordablePrice, type SavedHome } from "./homes";
import { DEFAULT_PROFILE } from "./types";
import { locationSlug, normaliseZooplaUrl, zooplaListingId, zooplaSearchUrl } from "./zoopla";

const home = (over: Partial<SavedHome> = {}): SavedHome => ({
  id: "1", name: "Test", url: null, price: 250_000, beds: 2, tenure: "freehold",
  leaseYears: 0, serviceChargeYearly: 0, groundRentYearly: 0, epc: "C",
  councilTaxBand: "C", notes: "", savedAt: "2026-12-01", ...over,
});
const mortgage = { ratePct: 4.5, termYears: 30 };

describe("zooplaSearchUrl", () => {
  it("builds a search URL with filters", () => {
    expect(zooplaSearchUrl({ location: "Milton Keynes", maxPrice: 250_000, minBeds: 2, propertyType: "property" }))
      .toBe("https://www.zoopla.co.uk/for-sale/property/milton-keynes/?beds_min=2&price_max=250000");
  });
  it("supports property types and postcodes", () => {
    expect(zooplaSearchUrl({ location: "SW1A 1AA", maxPrice: 0, minBeds: 0, propertyType: "flats" }))
      .toBe("https://www.zoopla.co.uk/for-sale/flats/sw1a-1aa/");
  });
  it("falls back to the whole UK", () => {
    expect(zooplaSearchUrl({ location: "  ", maxPrice: 100_000, minBeds: 0, propertyType: "houses" }))
      .toBe("https://www.zoopla.co.uk/for-sale/houses/uk/?price_max=100000");
  });
  it("slugs awkward names", () => {
    expect(locationSlug("Brighton & Hove")).toBe("brighton-and-hove");
    expect(locationSlug("St. Albans")).toBe("st-albans");
  });
});

describe("normaliseZooplaUrl", () => {
  it("accepts Zoopla listing links", () => {
    expect(normaliseZooplaUrl("zoopla.co.uk/for-sale/details/12345678/#photos"))
      .toBe("https://www.zoopla.co.uk/for-sale/details/12345678/");
  });
  it("rejects other sites and schemes", () => {
    expect(normaliseZooplaUrl("https://evil.example/zoopla.co.uk")).toBeNull();
    expect(normaliseZooplaUrl("https://zoopla.co.uk.evil.example/x")).toBeNull();
    expect(normaliseZooplaUrl("javascript:alert(1)")).toBeNull();
  });
  it("finds the listing id", () => {
    expect(zooplaListingId("https://www.zoopla.co.uk/for-sale/details/987654/")).toBe("987654");
  });
});

describe("maxAffordablePrice", () => {
  it("uses the top of the borrowing range and deposit %", () => {
    // £40k × 4.5 = £180k borrowing; at 10% deposit → £200k
    expect(maxAffordablePrice(DEFAULT_PROFILE)).toBe(200_000);
  });
});

describe("assessHome", () => {
  it("adds leasehold charges to the monthly cost", () => {
    const a = assessHome(home({ tenure: "leasehold", leaseYears: 120, serviceChargeYearly: 1_800, groundRentYearly: 0 }), DEFAULT_PROFILE, mortgage);
    expect(a.leaseholdMonthly).toBe(150);
    expect(a.monthlyTotal).toBeCloseTo(a.mortgageMonthly + 150);
  });
  it("flags short leases, poor EPC and over-borrowing", () => {
    const a = assessHome(home({ tenure: "leasehold", leaseYears: 75, epc: "F" }), DEFAULT_PROFILE, mortgage);
    const text = a.flags.map((f) => f.text).join(" ");
    expect(text).toMatch(/Short lease/);
    expect(text).toMatch(/EPC rating F/);
    expect(text).toMatch(/more than the typical maximum/);
  });
  it("flags the LISA cap", () => {
    const a = assessHome(home({ price: 460_000 }), { ...DEFAULT_PROFILE, hasLisa: true, income1: 200_000 }, mortgage);
    expect(a.flags.some((f) => /Lifetime ISA/.test(f.text))).toBe(true);
  });
  it("ignores leasehold charges for freehold", () => {
    const a = assessHome(home({ serviceChargeYearly: 1_000 }), DEFAULT_PROFILE, mortgage);
    expect(a.leaseholdMonthly).toBe(0);
  });
});

describe("parseSavedHomes", () => {
  it("drops invalid entries, clamps values and strips links", async () => {
    const { parseSavedHomes } = await import("./homes");
    const out = parseSavedHomes([
      { name: "x".repeat(500), price: 200_000, tenure: "castle", epc: "Z", url: "https://evil.example", beds: -3 },
      { price: "free" },
      null,
    ]);
    expect(out).toHaveLength(1);
    expect(out[0].name).toHaveLength(120);
    expect(out[0].tenure).toBe("freehold");
    expect(out[0].epc).toBe("");
    expect(out[0].url).toBeNull();
    expect(out[0].beds).toBe(0);
  });
  it("caps the number of homes", async () => {
    const { parseSavedHomes } = await import("./homes");
    expect(parseSavedHomes(Array.from({ length: 30 }, () => ({ price: 1 })))).toHaveLength(10);
  });
});
