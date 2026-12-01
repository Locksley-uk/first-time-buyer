import {
  Band,
  LENDING,
  LIFETIME_ISA,
  Nation,
  PROPERTY_TAX,
  TYPICAL_COSTS,
} from "./rules";

export function taxOnBands(price: number, bands: Band[]): number {
  let tax = 0;
  let lower = 0;
  for (const band of bands) {
    if (price <= lower) break;
    const taxable = Math.min(price, band.upTo) - lower;
    tax += taxable * band.rate;
    lower = band.upTo;
  }
  return Math.round(tax);
}

export interface PropertyTaxResult {
  tax: number;
  standardTax: number;
  reliefApplied: boolean;
  reliefNote?: string;
  taxName: string;
}

export function propertyTax(
  price: number,
  nation: Nation,
  firstTimeBuyer = true,
): PropertyTaxResult {
  const rule = PROPERTY_TAX[nation];
  const standardTax = taxOnBands(price, rule.standard);
  const base = { standardTax, taxName: rule.shortName };

  if (!firstTimeBuyer) return { ...base, tax: standardTax, reliefApplied: false };
  if (!rule.firstTimeBuyer) {
    return {
      ...base,
      tax: standardTax,
      reliefApplied: false,
      reliefNote: `${rule.name} has no first-time buyer relief.`,
    };
  }
  if (rule.firstTimeBuyerPriceCap && price > rule.firstTimeBuyerPriceCap) {
    return {
      ...base,
      tax: standardTax,
      reliefApplied: false,
      reliefNote: `First-time buyer relief is not available above £${rule.firstTimeBuyerPriceCap.toLocaleString("en-GB")}.`,
    };
  }
  const tax = taxOnBands(price, rule.firstTimeBuyer);
  return { ...base, tax, reliefApplied: tax < standardTax };
}

/** Monthly repayment on a capital-and-interest mortgage. */
export function monthlyPayment(loan: number, annualRate: number, years: number): number {
  if (loan <= 0) return 0;
  const n = years * 12;
  const r = annualRate / 12;
  if (r === 0) return loan / n;
  return (loan * r) / (1 - Math.pow(1 + r, -n));
}

export function borrowingRange(totalIncome: number) {
  return {
    low: Math.round(totalIncome * LENDING.lowMultiple),
    high: Math.round(totalIncome * LENDING.highMultiple),
  };
}

export interface UpfrontCosts {
  deposit: number;
  tax: number;
  legal: number;
  searches: number;
  survey: number;
  lenderAndBrokerFees: number;
  moving: number;
  total: number;
}

export function upfrontCosts(price: number, depositPct: number, nation: Nation): UpfrontCosts {
  const deposit = Math.round(price * depositPct);
  const tax = propertyTax(price, nation).tax;
  const fees = TYPICAL_COSTS;
  const total =
    deposit + tax + fees.legal + fees.searches + fees.survey + fees.lenderAndBrokerFees + fees.moving;
  return { deposit, tax, ...fees, total };
}

/** Months to reach a target, optionally with a Lifetime ISA bonus. */
export function monthsToTarget(
  target: number,
  saved: number,
  monthlySaving: number,
  useLisa = false,
): number | null {
  if (saved >= target) return 0;
  if (monthlySaving <= 0) return null;
  let balance = saved;
  const lisaMonthly = useLisa ? Math.min(monthlySaving, LIFETIME_ISA.annualLimit / 12) : 0;
  for (let m = 1; m <= 600; m++) {
    balance += monthlySaving + lisaMonthly * LIFETIME_ISA.bonusRate;
    if (balance >= target) return m;
  }
  return null;
}

export const gbp = (n: number) =>
  n.toLocaleString("en-GB", { style: "currency", currency: "GBP", maximumFractionDigits: 0 });
