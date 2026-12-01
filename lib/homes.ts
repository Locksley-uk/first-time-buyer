import { borrowingRange, monthlyPayment, propertyTax, upfrontCosts } from "./calc";
import { LIFETIME_ISA } from "./rules";
import type { Profile } from "./types";

export type Tenure = "freehold" | "leasehold" | "share-of-freehold";
export const EPC_RATINGS = ["A", "B", "C", "D", "E", "F", "G"] as const;
export const COUNCIL_TAX_BANDS = ["A", "B", "C", "D", "E", "F", "G", "H", "I"] as const;

export interface SavedHome {
  id: string;
  name: string;
  url: string | null;
  price: number;
  beds: number;
  tenure: Tenure;
  leaseYears: number;
  serviceChargeYearly: number;
  groundRentYearly: number;
  epc: string;
  councilTaxBand: string;
  notes: string;
  savedAt: string;
  /** Latest offer from the Negotiate page; only sent to the helper, not stored here. */
  lastOffer?: { amount: number; status: string } | null;
}

export interface MortgageSettings {
  ratePct: number;
  termYears: number;
}

export interface Flag {
  level: "warn" | "info";
  text: string;
}

export interface HomeAssessment {
  tax: number;
  taxName: string;
  reliefApplied: boolean;
  deposit: number;
  loan: number;
  upfrontTotal: number;
  mortgageMonthly: number;
  leaseholdMonthly: number;
  monthlyTotal: number;
  shortfall: number;
  flags: Flag[];
}

/** Highest price the user's plan supports, from borrowing and deposit %. */
export function maxAffordablePrice(p: Profile): number {
  const income = p.income1 + (p.jointPurchase ? p.income2 : 0);
  const { high } = borrowingRange(income);
  if (p.depositPct >= 1) return 0;
  // Round down to the nearest £5,000, as portal price filters do.
  return Math.floor(high / (1 - p.depositPct) / 5_000) * 5_000;
}

export function assessHome(home: SavedHome, p: Profile, m: MortgageSettings): HomeAssessment {
  const costs = upfrontCosts(home.price, p.depositPct, p.nation);
  const tax = propertyTax(home.price, p.nation);
  const loan = home.price - costs.deposit;
  const mortgageMonthly = monthlyPayment(loan, m.ratePct / 100, m.termYears);
  const isLeasehold = home.tenure !== "freehold";
  const leaseholdMonthly = isLeasehold ? (home.serviceChargeYearly + home.groundRentYearly) / 12 : 0;
  const income = p.income1 + (p.jointPurchase ? p.income2 : 0);
  const { high } = borrowingRange(income);

  const flags: Flag[] = [];
  if (loan > high) {
    flags.push({ level: "warn", text: `You'd need to borrow about £${Math.round(loan - high).toLocaleString("en-GB")} more than the typical maximum for your income.` });
  }
  if (p.hasLisa && home.price > LIFETIME_ISA.propertyPriceCap) {
    flags.push({ level: "warn", text: "Over the £450,000 Lifetime ISA limit: using your LISA would mean a 25% withdrawal charge." });
  }
  if (tax.reliefNote) flags.push({ level: "info", text: tax.reliefNote });
  if (home.tenure === "leasehold") {
    if (home.leaseYears > 0 && home.leaseYears < 80) {
      flags.push({ level: "warn", text: `Short lease (${home.leaseYears} years). Under 80 years, extending gets much more expensive and many lenders won't lend.` });
    } else if (home.leaseYears > 0 && home.leaseYears < 90) {
      flags.push({ level: "warn", text: `Lease of ${home.leaseYears} years. Some lenders want 85–90+ years left; ask about the cost of extending.` });
    } else if (home.leaseYears === 0) {
      flags.push({ level: "info", text: "Leasehold: find out how many years are left on the lease." });
    }
    if (home.groundRentYearly > 0) {
      flags.push({ level: "info", text: "Ask whether the ground rent increases over time, and how." });
    }
  }
  if (["E", "F", "G"].includes(home.epc)) {
    flags.push({ level: "warn", text: `EPC rating ${home.epc}: energy bills are likely to be high, and improvements may be needed.` });
  }

  const shortfall = Math.max(0, costs.total - p.savings);
  return {
    tax: tax.tax,
    taxName: tax.taxName,
    reliefApplied: tax.reliefApplied,
    deposit: costs.deposit,
    loan,
    upfrontTotal: costs.total,
    mortgageMonthly,
    leaseholdMonthly,
    monthlyTotal: mortgageMonthly + leaseholdMonthly,
    shortfall,
    flags,
  };
}

export function newHomeId(): string {
  return Math.random().toString(36).slice(2, 10) + Date.now().toString(36);
}

const clampNum = (v: unknown, max: number) =>
  typeof v === "number" && Number.isFinite(v) ? Math.min(Math.max(0, v), max) : 0;
const clampStr = (v: unknown, max: number) => (typeof v === "string" ? v.slice(0, max) : "");

const OFFER_STATUS_WORDS = ["waiting", "rejected", "countered", "accepted", "withdrawn"];
function parseLastOffer(v: unknown): { amount: number; status: string } | null {
  if (!v || typeof v !== "object") return null;
  const o = v as Record<string, unknown>;
  const amount = clampNum(o.amount, 100_000_000);
  return amount > 0 && OFFER_STATUS_WORDS.includes(String(o.status)) ? { amount, status: String(o.status) } : null;
}

/** Validates saved homes sent from the browser (untrusted input). */
export function parseSavedHomes(input: unknown, limit = 10): SavedHome[] {
  if (!Array.isArray(input)) return [];
  const tenures: Tenure[] = ["freehold", "leasehold", "share-of-freehold"];
  return input.slice(0, limit).flatMap((raw): SavedHome[] => {
    if (!raw || typeof raw !== "object") return [];
    const h = raw as Record<string, unknown>;
    const price = clampNum(h.price, 100_000_000);
    if (price <= 0) return [];
    const epc = clampStr(h.epc, 1);
    const band = clampStr(h.councilTaxBand, 1);
    return [{
      id: clampStr(h.id, 40),
      name: clampStr(h.name, 120) || "Saved home",
      url: null,
      price,
      beds: clampNum(h.beds, 20),
      tenure: tenures.includes(h.tenure as Tenure) ? (h.tenure as Tenure) : "freehold",
      leaseYears: clampNum(h.leaseYears, 999),
      serviceChargeYearly: clampNum(h.serviceChargeYearly, 100_000),
      groundRentYearly: clampNum(h.groundRentYearly, 100_000),
      epc: (EPC_RATINGS as readonly string[]).includes(epc) ? epc : "",
      councilTaxBand: (COUNCIL_TAX_BANDS as readonly string[]).includes(band) ? band : "",
      notes: clampStr(h.notes, 500),
      savedAt: clampStr(h.savedAt, 10),
      lastOffer: parseLastOffer(h.lastOffer),
    }];
  });
}

export function parseMortgage(input: unknown): MortgageSettings {
  const m = (input && typeof input === "object" ? input : {}) as Record<string, unknown>;
  const rate = clampNum(m.ratePct, 20);
  const term = clampNum(m.termYears, 40);
  return { ratePct: rate || 4.5, termYears: term >= 5 ? term : 30 };
}
