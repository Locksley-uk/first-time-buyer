import { describe, expect, it } from "vitest";
import { monthlyPayment, monthsToTarget, propertyTax, upfrontCosts } from "./calc";

describe("propertyTax", () => {
  it("England FTB: nothing to pay up to £300k", () => {
    expect(propertyTax(300_000, "england").tax).toBe(0);
  });
  it("England FTB: 5% between £300k and £500k", () => {
    expect(propertyTax(400_000, "england").tax).toBe(5_000);
    expect(propertyTax(500_000, "england").tax).toBe(10_000);
  });
  it("England FTB: relief lost above £500k", () => {
    const r = propertyTax(500_001, "england");
    expect(r.reliefApplied).toBe(false);
    expect(r.tax).toBe(15_000); // 2% of 125k + 5% of 250,001
  });
  it("England standard rates for non-FTB", () => {
    expect(propertyTax(250_000, "england", false).tax).toBe(2_500);
  });
  it("Northern Ireland follows SDLT", () => {
    expect(propertyTax(350_000, "northern-ireland").tax).toBe(2_500);
  });
  it("Scotland FTB relief worth up to £600", () => {
    const r = propertyTax(200_000, "scotland");
    expect(r.standardTax).toBe(1_100);
    expect(r.tax).toBe(500);
  });
  it("Wales has no FTB relief", () => {
    const r = propertyTax(300_000, "wales");
    expect(r.tax).toBe(4_500);
    expect(r.reliefApplied).toBe(false);
    expect(r.reliefNote).toBeDefined();
  });
});

describe("monthlyPayment", () => {
  it("matches a standard amortisation figure", () => {
    expect(monthlyPayment(200_000, 0.05, 25)).toBeCloseTo(1169.18, 1);
  });
  it("handles a 0% rate", () => {
    expect(monthlyPayment(120_000, 0, 10)).toBe(1_000);
  });
});

describe("monthsToTarget", () => {
  it("returns 0 when already saved", () => {
    expect(monthsToTarget(10_000, 12_000, 500)).toBe(0);
  });
  it("is faster with the LISA bonus", () => {
    const without = monthsToTarget(20_000, 0, 500)!;
    const withLisa = monthsToTarget(20_000, 0, 500, true)!;
    expect(without).toBe(40);
    expect(withLisa).toBeLessThan(without);
  });
  it("returns null if not saving", () => {
    expect(monthsToTarget(20_000, 0, 0)).toBeNull();
  });
});

describe("upfrontCosts", () => {
  it("adds deposit, tax and fees", () => {
    const c = upfrontCosts(250_000, 0.1, "england");
    expect(c.deposit).toBe(25_000);
    expect(c.tax).toBe(0);
    expect(c.total).toBe(25_000 + 1_800 + 350 + 600 + 1_000 + 600);
  });
});
