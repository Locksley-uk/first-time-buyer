import { describe, expect, it } from "vitest";
import { foundFields, parseListing, sanitiseListing } from "./listing";

// Shaped like text copied from a Zoopla listing page (made-up property).
const FLAT = `
Skip to content
2 bed flat for sale
Chapel Street, Leeds LS6 3AB
Guide price
£185,000
2 beds 1 bath 1 reception
Est. £850 pcm mortgage
Key features
Leasehold
Second floor
Allocated parking
Property details
Tenure: Leasehold
Time remaining on lease: 122 years
Service charge: £1,450 per year
Ground rent: £150 per year
Council tax band: B
EPC rating: C (74)
Share this listing https://www.zoopla.co.uk/for-sale/details/67891234/?search_identifier=abc
`;

const HOUSE = `3 bedroom semi-detached house for sale
Offers in excess of £325,000
Elm Grove, Harrogate HG1
3 bedrooms · 2 bathrooms
Tenure Freehold
Council Tax Band: D
Energy rating D
Last sold for £210,000 in 2016
Similar homes to rent from £1,200 pcm`;

const OTHER = `Studio for sale, Kings Road, Brighton BN1 2PG
£95k
Leasehold — 85 years remaining
Service charge £95 per month. Ground rent: peppercorn
EPC: E`;

describe("parseListing", () => {
  it("reads a leasehold flat", () => {
    const d = parseListing(FLAT);
    expect(d).toMatchObject({
      price: 185_000, priceQualifier: "Guide price", beds: 2, propertyType: "flat", tenure: "leasehold",
      leaseYears: 122, serviceChargeYearly: 1_450, groundRentYearly: 150, epc: "C", councilTaxBand: "B",
      url: "https://www.zoopla.co.uk/for-sale/details/67891234/?search_identifier=abc",
    });
    expect(d.name).toBe("2-bed flat, Chapel Street, Leeds LS6 3AB");
  });

  it("reads a freehold house and ignores sold prices and rents", () => {
    const d = parseListing(HOUSE);
    expect(d).toMatchObject({
      price: 325_000, priceQualifier: "Offers in excess of", beds: 3, propertyType: "semi-detached house",
      tenure: "freehold", leaseYears: null, epc: "D", councilTaxBand: "D",
    });
    expect(d.name).toBe("3-bed semi-detached house, Elm Grove, Harrogate HG1");
  });

  it("handles £95k, monthly service charges, peppercorn rent and studios", () => {
    const d = parseListing(OTHER);
    expect(d).toMatchObject({
      price: 95_000, beds: 0, tenure: "leasehold", leaseYears: 85,
      serviceChargeYearly: 1_140, groundRentYearly: 0, epc: "E",
    });
  });

  it("leaves things empty rather than guessing", () => {
    const d = parseListing("Lovely home, must be seen. Call the agent.");
    expect(d.price).toBeNull();
    expect(d.tenure).toBeNull();
    expect(foundFields(d).found).toHaveLength(0);
  });

  it("doesn't read 'Council tax band: Ask agent' as a band", () => {
    expect(parseListing("Council tax band: Ask agent").councilTaxBand).toBeNull();
    expect(parseListing("EPC rating: Ask agent").epc).toBeNull();
  });

  it("lists what's missing, skipping leasehold-only fields for freehold", () => {
    const { missing } = foundFields(parseListing(HOUSE));
    expect(missing.map((m) => m.key)).toEqual([]);
  });
});

describe("sanitiseListing", () => {
  it("drops bad values from outside the app", () => {
    const d = sanitiseListing({ price: -5, beds: 3.4, tenure: "castle", epc: "Z", councilTaxBand: "b", url: "https://evil.example", name: "x".repeat(500) });
    expect(d).toMatchObject({ price: null, beds: 3, tenure: null, epc: null, councilTaxBand: "B", url: null });
    expect(d.name).toHaveLength(120);
  });
});
