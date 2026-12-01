import { describe, expect, it } from "vitest";
import {
  latestOffer, median, offerMessage, planOffer, roundOffer, surveyMessage, surveyReduction, type OfferInputs,
} from "./negotiate";

const money = (n: number) => `£${Math.round(n).toLocaleString("en-GB")}`;
const base: OfferInputs = {
  asking: 250_000, listing: "asking", weeksOnMarket: 2, reduced: false,
  comparables: [], repairs: 0, market: "normal", homeReportValue: 0,
};
const plan = (over: Partial<OfferInputs> = {}, budgetMax = 400_000, nation: "england" | "scotland" = "england") =>
  planOffer({ ...base, ...over }, { nation, budgetMax, money });

describe("helpers", () => {
  it("rounds to £1,000 over £100k and £500 below", () => {
    expect(roundOffer(243_499)).toBe(243_000);
    expect(roundOffer(87_260)).toBe(87_500);
  });
  it("finds the median and ignores blanks", () => {
    expect(median([300, 100, 200, 0])).toBe(200);
    expect(median([100, 200])).toBe(150);
    expect(median([0])).toBeNull();
  });
});

describe("planOffer (England, Wales, NI)", () => {
  it("starts below the asking price in a normal market", () => {
    const p = plan();
    expect(p.opening).toBe(240_000); // 4% below
    expect(p.target).toBe(245_000); // 2% below
    expect(p.walkAway).toBe(253_000); // value + 1% (£252,500), rounded
    expect(p.opening).toBeLessThan(p.target);
    expect(p.target).toBeLessThanOrEqual(p.walkAway);
  });

  it("uses sold prices when there are two or more, and flags a high asking price", () => {
    const p = plan({ comparables: [230_000, 235_000, 232_000] });
    expect(p.fairValue).toBe(232_000);
    expect(p.opening).toBeLessThan(232_000);
    expect(p.warnings.join(" ")).toMatch(/above what similar homes sold for/);
  });

  it("gives more room when the home has been for sale a long time and the price was cut", () => {
    const quick = plan({ market: "slow" });
    const stale = plan({ market: "slow", weeksOnMarket: 14, reduced: true });
    expect(stale.opening).toBeLessThan(quick.opening);
  });

  it("takes off known repairs", () => {
    expect(plan({ repairs: 10_000 }).target).toBe(roundOffer((250_000 - 10_000) * 0.98));
  });

  it("says when even the opening offer is out of reach, without capping the figures", () => {
    const p = plan({}, 200_000);
    expect(p.outOfReach).toBe(true);
    expect(p.opening).toBe(240_000);
    expect(p.warnings[0]).toMatch(/out of reach/);
  });

  it("never goes above the budget", () => {
    // Opening offer in a busy market is £248,000; a £248,000 budget caps the rest.
    const p = plan({ market: "busy" }, 248_000);
    expect(p.outOfReach).toBe(false);
    expect(p.walkAway).toBe(248_000);
    expect(p.target).toBeLessThanOrEqual(248_000);
    expect(p.warnings.join(" ")).toMatch(/budget tops out/);
  });

  it("fixed price: no discount and no going over", () => {
    const p = plan({ listing: "fixed" });
    expect(p.opening).toBe(250_000);
    expect(p.walkAway).toBe(250_000);
  });
});

describe("planOffer (Scotland)", () => {
  it("suggests going over the offers-over price in a busy market", () => {
    const p = plan({ listing: "offers-over", market: "busy", asking: 200_000, homeReportValue: 210_000 }, 400_000, "scotland");
    expect(p.scotland).toBe(true);
    expect(p.opening).toBe(210_000);
    expect(p.target).toBe(220_000);
    expect(p.warnings.join(" ")).toMatch(/Home Report valuation/);
  });
});

describe("survey and messages", () => {
  it("asks for the cost of the repairs", () => {
    expect(surveyReduction(250_000, 6_500)).toEqual({ reduction: 6_500, newPrice: 243_500, sharePct: 0.026 });
  });
  it("finds the latest offer", () => {
    const log = [
      { id: "a", date: "2026-11-01", amount: 240_000, status: "rejected" as const, counter: 0, note: "" },
      { id: "b", date: "2026-11-05", amount: 245_000, status: "waiting" as const, counter: 0, note: "" },
    ];
    expect(latestOffer(log)!.id).toBe("b");
    expect(latestOffer([])).toBeNull();
  });
  it("writes an offer message with the buyer's strengths", () => {
    const m = offerMessage({
      homeName: "12 Elm Grove", amount: 240_000, aipAmount: 225_000, buyerName: "", scotland: false, money,
      strengths: { firstTimeBuyer: true, aip: true, depositReady: true, flexible: false, offMarket: true },
      reasons: ["recent sold prices nearby"],
    });
    expect(m).toContain("offer £240,000 for 12 Elm Grove, subject to survey and contract");
    expect(m).toContain("first-time buyer with no chain");
    expect(m).toContain("up to £225,000");
    expect(m).toContain("taken off the market");
    expect(m).toContain("[your name]");
  });
  it("writes a survey renegotiation message", () => {
    const m = surveyMessage({ homeName: "12 Elm Grove", agreedPrice: 245_000, reduction: 5_000, issues: "damp in the back bedroom", money });
    expect(m).toContain("from £245,000 to £240,000");
    expect(m).toContain("damp in the back bedroom");
  });
});
