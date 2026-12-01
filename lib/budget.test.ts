import { describe, expect, it } from "vitest";
import {
  emergencyFundTarget, incomeTax, monthlyPicture, monthsCovered, nationalInsurance,
  personalAllowance, scenarios, studentLoanRepayment, takeHome, type Bills,
} from "./budget";
import { monthlyPayment } from "./calc";

const bills: Bills = {
  councilTax: 170, energy: 145, water: 40, broadband: 30, insurance: 30,
  leasehold: 0, otherBills: 40, livingCosts: 900, maintenancePct: 0.01,
};

describe("take-home pay", () => {
  it("income tax in England at £40k", () => {
    expect(incomeTax(40_000, "england")).toBeCloseTo(5_486, 0);
  });
  it("Scottish income tax at £40k", () => {
    expect(incomeTax(40_000, "scotland")).toBeCloseTo(5_582.82, 1);
  });
  it("tapers the personal allowance above £100k", () => {
    expect(personalAllowance(110_000)).toBe(7_570);
    expect(personalAllowance(130_000)).toBe(0);
    expect(incomeTax(110_000, "england")).toBeCloseTo(33_432, 0);
  });
  it("National Insurance at 8% and 2%", () => {
    expect(nationalInsurance(40_000)).toBeCloseTo(2_194.4, 1);
    expect(nationalInsurance(60_000)).toBeCloseTo(3_016 + 194.6, 1);
  });
  it("student loan plan 2", () => {
    expect(studentLoanRepayment(40_000, "plan2")).toBeCloseTo(1_037.7, 1);
    expect(studentLoanRepayment(20_000, "plan2")).toBe(0);
  });
  it("puts it together, with pension before tax", () => {
    expect(takeHome(40_000, "england").yearly).toBeCloseTo(32_319.6, 1);
    expect(takeHome(40_000, "england", 0.05).yearly).toBeCloseTo(30_719.6, 1);
  });
});

describe("monthlyPicture", () => {
  it("adds maintenance at 1% a year and splits housing costs", () => {
    const p = monthlyPicture({ mortgageMonthly: 1_000, price: 240_000, bills, income: 2_700 });
    expect(p.lines.find((l) => l.id === "maintenance")!.amount).toBe(200);
    expect(p.housing).toBe(1_000 + 170 + 145 + 40 + 30 + 200);
    expect(p.outgoings).toBe(p.housing + 30 + 40 + 900);
    expect(p.leftOver).toBe(2_700 - p.outgoings);
    expect(p.verdict).toBe("stretched"); // housing is 59% of take-home
  });
  it("calls a modest budget comfortable", () => {
    const p = monthlyPicture({ mortgageMonthly: 600, price: 150_000, bills, income: 3_500 });
    expect(p.verdict).toBe("comfortable");
  });
});

describe("scenarios", () => {
  const base = (over = {}) => {
    const mortgageMonthly = monthlyPayment(200_000, 0.045, 30);
    const picture = monthlyPicture({ mortgageMonthly, price: 220_000, bills, income: 3_000 });
    return scenarios({
      picture, loan: 200_000, ratePct: 4.5, termYears: 30, mortgageMonthly,
      income1: 3_000, income2: 0, joint: false, emergencyFund: 5_000,
      monthlyPayment, money: (n) => `£${Math.round(n)}`, ...over,
    });
  };
  it("returns all four", () => {
    expect(base().map((s) => s.id)).toEqual(["rates", "jobLoss", "parentalLeave", "repair"]);
  });
  it("job loss: a small fund is a risk; a partner's income helps", () => {
    expect(base().find((s) => s.id === "jobLoss")!.status).toBe("risk");
    const joint = base({ joint: true, income2: 3_500 }).find((s) => s.id === "jobLoss")!;
    expect(joint.status).toBe("ok");
  });
  it("repair: rates the fund against the cost", () => {
    expect(base({ emergencyFund: 8_000 }).find((s) => s.id === "repair")!.status).toBe("ok");
    expect(base({ emergencyFund: 4_000 }).find((s) => s.id === "repair")!.status).toBe("tight");
    expect(base({ emergencyFund: 1_000 }).find((s) => s.id === "repair")!.status).toBe("risk");
  });
  it("months covered", () => {
    expect(monthsCovered(6_000, 2_000)).toBe(3);
    expect(monthsCovered(6_000, 0)).toBe(Infinity);
  });
  it("emergency fund target is 3–6 months of outgoings", () => {
    const p = monthlyPicture({ mortgageMonthly: 1_000, price: 200_000, bills, income: 3_000 });
    expect(emergencyFundTarget(p)).toEqual({ low: p.outgoings * 3, high: p.outgoings * 6 });
  });
});
