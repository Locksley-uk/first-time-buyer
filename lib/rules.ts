// Effective-dated tax and scheme rules. Every figure the app shows comes from
// here, so updating after a Budget is a one-file change. Verify against the
// sources listed before each release.

export type Nation = "england" | "wales" | "scotland" | "northern-ireland";

export const NATIONS: { id: Nation; label: string }[] = [
  { id: "england", label: "England" },
  { id: "northern-ireland", label: "Northern Ireland" },
  { id: "scotland", label: "Scotland" },
  { id: "wales", label: "Wales" },
];

export interface Band {
  /** Upper limit of the band in £ (Infinity for the top band). */
  upTo: number;
  /** Rate as a decimal, e.g. 0.05 for 5%. */
  rate: number;
}

export interface PropertyTaxRule {
  name: string;
  shortName: string;
  effectiveFrom: string;
  standard: Band[];
  /** First-time buyer bands, if relief exists. */
  firstTimeBuyer?: Band[];
  /** Relief is lost entirely above this price (England & NI). */
  firstTimeBuyerPriceCap?: number;
  /** Days after completion to file and pay. */
  dueWithinDays: number;
  source: string;
}

const SDLT: PropertyTaxRule = {
  name: "Stamp Duty Land Tax",
  shortName: "SDLT",
  effectiveFrom: "2025-04-01",
  standard: [
    { upTo: 125_000, rate: 0 },
    { upTo: 250_000, rate: 0.02 },
    { upTo: 925_000, rate: 0.05 },
    { upTo: 1_500_000, rate: 0.1 },
    { upTo: Infinity, rate: 0.12 },
  ],
  firstTimeBuyer: [
    { upTo: 300_000, rate: 0 },
    { upTo: 500_000, rate: 0.05 },
  ],
  firstTimeBuyerPriceCap: 500_000,
  dueWithinDays: 14,
  source: "https://www.gov.uk/stamp-duty-land-tax/residential-property-rates",
};

export const PROPERTY_TAX: Record<Nation, PropertyTaxRule> = {
  england: SDLT,
  "northern-ireland": SDLT,
  scotland: {
    name: "Land and Buildings Transaction Tax",
    shortName: "LBTT",
    effectiveFrom: "2023-12-15",
    standard: [
      { upTo: 145_000, rate: 0 },
      { upTo: 250_000, rate: 0.02 },
      { upTo: 325_000, rate: 0.05 },
      { upTo: 750_000, rate: 0.1 },
      { upTo: Infinity, rate: 0.12 },
    ],
    // Relief raises the nil-rate band to £175,000 (worth up to £600).
    firstTimeBuyer: [
      { upTo: 175_000, rate: 0 },
      { upTo: 250_000, rate: 0.02 },
      { upTo: 325_000, rate: 0.05 },
      { upTo: 750_000, rate: 0.1 },
      { upTo: Infinity, rate: 0.12 },
    ],
    dueWithinDays: 30,
    source: "https://revenue.scot/taxes/land-buildings-transaction-tax/residential-property",
  },
  wales: {
    name: "Land Transaction Tax",
    shortName: "LTT",
    effectiveFrom: "2022-10-10",
    standard: [
      { upTo: 225_000, rate: 0 },
      { upTo: 400_000, rate: 0.06 },
      { upTo: 750_000, rate: 0.075 },
      { upTo: 1_500_000, rate: 0.1 },
      { upTo: Infinity, rate: 0.12 },
    ],
    // No first-time buyer relief in Wales.
    dueWithinDays: 30,
    source: "https://www.gov.wales/land-transaction-tax-rates-and-bands",
  },
};

export const LIFETIME_ISA = {
  annualLimit: 4_000,
  bonusRate: 0.25,
  maxBonusPerYear: 1_000,
  propertyPriceCap: 450_000,
  minAgeToOpen: 18,
  maxAgeToOpen: 39,
  contributionsUntilAge: 50,
  withdrawalCharge: 0.25,
  monthsBeforeUse: 12,
  taxYearEnds: "5 April",
  source: "https://www.gov.uk/lifetime-isa",
};

/** Typical lender income multiples used for illustration only. */
export const LENDING = {
  lowMultiple: 4,
  highMultiple: 4.5,
  stressAddOn: 0.03,
  defaultTermYears: 30,
  defaultRate: 0.045,
};

/** Indicative one-off costs (£) for a typical purchase. */
export const TYPICAL_COSTS = {
  legal: 1_800,
  searches: 350,
  survey: 600,
  lenderAndBrokerFees: 1_000,
  moving: 600,
};

export const RULES_REVIEWED = "2026-12-01";

// ---- Take-home pay (estimates only; the user can override) ----
// Bands are on taxable income, i.e. after the personal allowance.

export interface IncomeTaxRule {
  label: string;
  bands: Band[];
  source: string;
}

export const PERSONAL_ALLOWANCE = {
  amount: 12_570,
  /** Allowance falls by £1 for every £2 of income above this. */
  taperFrom: 100_000,
};

const RUK_INCOME_TAX: IncomeTaxRule = {
  label: "2025/26 rates (England, Wales & NI)",
  bands: [
    { upTo: 37_700, rate: 0.2 },
    { upTo: 125_140, rate: 0.4 },
    { upTo: Infinity, rate: 0.45 },
  ],
  source: "https://www.gov.uk/income-tax-rates",
};

export const INCOME_TAX: Record<Nation, IncomeTaxRule> = {
  england: RUK_INCOME_TAX,
  wales: RUK_INCOME_TAX,
  "northern-ireland": RUK_INCOME_TAX,
  scotland: {
    label: "2025/26 Scottish rates",
    bands: [
      { upTo: 2_827, rate: 0.19 },
      { upTo: 14_921, rate: 0.2 },
      { upTo: 31_092, rate: 0.21 },
      { upTo: 62_430, rate: 0.42 },
      { upTo: 125_140, rate: 0.45 },
      { upTo: Infinity, rate: 0.48 },
    ],
    source: "https://www.gov.scot/publications/scottish-income-tax-2025-2026-factsheet/",
  },
};

/** Employee Class 1 National Insurance (annual thresholds). */
export const NATIONAL_INSURANCE = {
  primaryThreshold: 12_570,
  upperEarningsLimit: 50_270,
  mainRate: 0.08,
  upperRate: 0.02,
};

export type StudentLoanPlan = "none" | "plan1" | "plan2" | "plan4" | "plan5" | "postgrad";

export const STUDENT_LOANS: Record<Exclude<StudentLoanPlan, "none">, { label: string; threshold: number; rate: number }> = {
  plan1: { label: "Plan 1", threshold: 26_065, rate: 0.09 },
  plan2: { label: "Plan 2", threshold: 28_470, rate: 0.09 },
  plan4: { label: "Plan 4 (Scotland)", threshold: 32_745, rate: 0.09 },
  plan5: { label: "Plan 5", threshold: 25_000, rate: 0.09 },
  postgrad: { label: "Postgraduate loan", threshold: 21_000, rate: 0.06 },
};
export const STUDENT_LOAN_SOURCE = "https://www.gov.uk/repaying-your-student-loan/what-you-pay";

/** Starting values for monthly bills (£/month), all editable. */
export const BILL_DEFAULTS = {
  councilTax: 170,
  energy: 145,
  water: 40,
  broadband: 30,
  insurance: 30,
  otherBills: 40,
  livingCosts: 900,
  maintenancePctOfPrice: 0.01,
};

/** Assumptions used by the "what if?" scenarios. */
export const SCENARIOS = {
  rateRise: 0.03,
  parentalLeaveMonths: 9,
  /** Roughly statutory maternity/paternity pay per month after the first 6 weeks (2025/26: £187.18 a week). */
  statutoryPayMonthly: 811,
  babyCostsMonthly: 250,
  bigRepair: 3_500,
  emergencyFundMonthsLow: 3,
  emergencyFundMonthsHigh: 6,
};
