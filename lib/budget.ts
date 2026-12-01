import {
  INCOME_TAX,
  NATIONAL_INSURANCE,
  PERSONAL_ALLOWANCE,
  SCENARIOS,
  STUDENT_LOANS,
  type Band,
  type Nation,
  type StudentLoanPlan,
} from "./rules";

// ---- Take-home pay ----

function onBands(amount: number, bands: Band[]): number {
  let total = 0;
  let lower = 0;
  for (const b of bands) {
    if (amount <= lower) break;
    total += (Math.min(amount, b.upTo) - lower) * b.rate;
    lower = b.upTo;
  }
  return total;
}

export function personalAllowance(income: number): number {
  const over = Math.max(0, income - PERSONAL_ALLOWANCE.taperFrom);
  return Math.max(0, PERSONAL_ALLOWANCE.amount - over / 2);
}

export function incomeTax(income: number, nation: Nation): number {
  const taxable = Math.max(0, income - personalAllowance(income));
  return onBands(taxable, INCOME_TAX[nation].bands);
}

export function nationalInsurance(gross: number): number {
  const ni = NATIONAL_INSURANCE;
  const main = Math.max(0, Math.min(gross, ni.upperEarningsLimit) - ni.primaryThreshold) * ni.mainRate;
  const upper = Math.max(0, gross - ni.upperEarningsLimit) * ni.upperRate;
  return main + upper;
}

export function studentLoanRepayment(gross: number, plan: StudentLoanPlan): number {
  if (plan === "none") return 0;
  const p = STUDENT_LOANS[plan];
  return Math.max(0, gross - p.threshold) * p.rate;
}

export interface TakeHome {
  gross: number;
  pension: number;
  tax: number;
  ni: number;
  studentLoan: number;
  yearly: number;
  monthly: number;
}

/** Estimated take-home pay for one employee. Pension is treated as a net-pay
 * arrangement (taken before income tax, not before NI). */
export function takeHome(gross: number, nation: Nation, pensionPct = 0, plan: StudentLoanPlan = "none"): TakeHome {
  const pension = Math.max(0, gross * pensionPct);
  const tax = incomeTax(gross - pension, nation);
  const ni = nationalInsurance(gross);
  const studentLoan = studentLoanRepayment(gross, plan);
  const yearly = Math.max(0, gross - pension - tax - ni - studentLoan);
  return { gross, pension, tax, ni, studentLoan, yearly, monthly: yearly / 12 };
}

// ---- Monthly cost of owning ----

export interface Bills {
  councilTax: number;
  energy: number;
  water: number;
  broadband: number;
  insurance: number;
  leasehold: number;
  otherBills: number;
  livingCosts: number;
  maintenancePct: number;
}

export interface CostLine {
  id: string;
  label: string;
  amount: number;
  housing: boolean;
}

export interface MonthlyPicture {
  lines: CostLine[];
  housing: number;
  outgoings: number;
  income: number;
  leftOver: number;
  housingShare: number;
  verdict: "comfortable" | "tight" | "stretched";
}

export function monthlyPicture(opts: {
  mortgageMonthly: number;
  price: number;
  bills: Bills;
  income: number;
}): MonthlyPicture {
  const b = opts.bills;
  const lines: CostLine[] = [
    { id: "mortgage", label: "Mortgage", amount: opts.mortgageMonthly, housing: true },
    { id: "councilTax", label: "Council tax", amount: b.councilTax, housing: true },
    { id: "energy", label: "Energy", amount: b.energy, housing: true },
    { id: "water", label: "Water", amount: b.water, housing: true },
    { id: "insurance", label: "Home insurance", amount: b.insurance, housing: true },
    { id: "maintenance", label: "Repairs & maintenance", amount: (opts.price * b.maintenancePct) / 12, housing: true },
    { id: "leasehold", label: "Service charge & ground rent", amount: b.leasehold, housing: true },
    { id: "broadband", label: "Broadband", amount: b.broadband, housing: false },
    { id: "otherBills", label: "Phone, TV licence & other bills", amount: b.otherBills, housing: false },
    { id: "livingCosts", label: "Food, travel & other spending", amount: b.livingCosts, housing: false },
  ].filter((l) => l.amount > 0 || l.id === "mortgage");

  const housing = lines.filter((l) => l.housing).reduce((s, l) => s + l.amount, 0);
  const outgoings = lines.reduce((s, l) => s + l.amount, 0);
  const leftOver = opts.income - outgoings;
  const housingShare = opts.income > 0 ? housing / opts.income : Infinity;
  const verdict =
    leftOver < 0 || housingShare > 0.5
      ? "stretched"
      : leftOver < opts.income * 0.1 || housingShare > 0.4
        ? "tight"
        : "comfortable";
  return { lines, housing, outgoings, income: opts.income, leftOver, housingShare, verdict };
}

// ---- What-if scenarios ----

export type Status = "ok" | "tight" | "risk";

export interface Scenario {
  id: "rates" | "jobLoss" | "parentalLeave" | "repair";
  title: string;
  status: Status;
  headline: string;
  detail: string;
  action: string;
}

export interface ScenarioInput {
  picture: MonthlyPicture;
  loan: number;
  ratePct: number;
  termYears: number;
  mortgageMonthly: number;
  /** Take-home of the main applicant and (if joint) the second buyer. */
  income1: number;
  income2: number;
  joint: boolean;
  emergencyFund: number;
  monthlyPayment: (loan: number, rate: number, years: number) => number;
  money: (n: number) => string;
}

export function emergencyFundTarget(p: MonthlyPicture) {
  return {
    low: p.outgoings * SCENARIOS.emergencyFundMonthsLow,
    high: p.outgoings * SCENARIOS.emergencyFundMonthsHigh,
  };
}

/** How many months a fund lasts against a monthly shortfall (Infinity when there's no shortfall). */
export function monthsCovered(fund: number, shortfall: number): number {
  if (shortfall <= 0) return Infinity;
  return Math.max(0, fund) / shortfall;
}

const months = (n: number) => (n === Infinity ? "indefinitely" : `${n < 1 ? "under 1" : Math.floor(n)} month${Math.floor(n) === 1 ? "" : "s"}`);

export function scenarios(i: ScenarioInput): Scenario[] {
  const fmt = i.money;
  const out: Scenario[] = [];
  const { picture } = i;

  // 1. Interest rates rise when the fixed deal ends.
  const rise = SCENARIOS.rateRise;
  const higher = i.monthlyPayment(i.loan, i.ratePct / 100 + rise, i.termYears);
  const extra = higher - i.mortgageMonthly;
  const leftAfterRise = picture.leftOver - extra;
  out.push({
    id: "rates",
    title: `Rates rise by ${rise * 100}%`,
    status: leftAfterRise < 0 ? "risk" : leftAfterRise < picture.income * 0.05 ? "tight" : "ok",
    headline: `Mortgage goes up ${fmt(extra)} a month to ${fmt(higher)}.`,
    detail:
      leftAfterRise >= 0
        ? `You'd still have about ${fmt(leftAfterRise)} left each month.`
        : `You'd be ${fmt(-leftAfterRise)} short each month.`,
    action:
      leftAfterRise < picture.income * 0.05
        ? "A longer fixed rate, a bigger deposit or a cheaper home would protect you. Lenders run a similar test."
        : "You have some room if rates rise. Start looking for a new deal about 6 months before yours ends.",
  });

  // 2. Losing your job.
  const remaining = i.joint ? i.income2 : 0;
  const shortfall = picture.outgoings - remaining;
  const covered = monthsCovered(i.emergencyFund, shortfall);
  out.push({
    id: "jobLoss",
    title: "You lose your job",
    status: covered >= 6 ? "ok" : covered >= 3 ? "tight" : "risk",
    headline:
      shortfall <= 0
        ? "Your partner's income would cover your outgoings."
        : `You'd be ${fmt(shortfall)} short each month.`,
    detail:
      shortfall <= 0
        ? "That's a strong position."
        : `Your emergency fund of ${fmt(i.emergencyFund)} would last ${months(covered)}.`,
    action:
      covered >= 6
        ? "Good cushion. Keep it topped up after you move in."
        : "Aim for 3–6 months of outgoings in savings. Income protection insurance can also help; benefits rarely cover mortgage payments quickly.",
  });

  // 3. Parental leave on statutory pay.
  const leave = SCENARIOS.parentalLeaveMonths;
  const leaveIncome = Math.min(i.income1, SCENARIOS.statutoryPayMonthly) + (i.joint ? i.income2 : 0);
  const leaveShortfall = picture.outgoings + SCENARIOS.babyCostsMonthly - leaveIncome;
  const leaveCovered = monthsCovered(i.emergencyFund, leaveShortfall);
  out.push({
    id: "parentalLeave",
    title: `${leave} months' parental leave`,
    status: leaveCovered >= leave ? "ok" : leaveCovered >= leave / 2 ? "tight" : "risk",
    headline:
      leaveShortfall <= 0
        ? "Your income would still cover costs, including a baby."
        : `On statutory pay you'd be about ${fmt(leaveShortfall)} short each month.`,
    detail:
      leaveShortfall <= 0
        ? `Assumes statutory pay of about ${fmt(SCENARIOS.statutoryPayMonthly)} a month and ${fmt(SCENARIOS.babyCostsMonthly)} a month of baby costs.`
        : `Over ${leave} months that's ${fmt(leaveShortfall * leave)}; your fund covers ${months(leaveCovered)}.`,
    action:
      leaveCovered >= leave
        ? "You could manage on statutory pay. Check whether your employer pays more."
        : "Check your employer's parental pay, and save towards the gap before you need it.",
  });

  // 4. A big repair (no landlord to call).
  const repair = SCENARIOS.bigRepair;
  out.push({
    id: "repair",
    title: "The boiler breaks",
    status: i.emergencyFund >= repair * 2 ? "ok" : i.emergencyFund >= repair ? "tight" : "risk",
    headline: `A new boiler costs around ${fmt(repair)}.`,
    detail:
      i.emergencyFund >= repair
        ? `You could pay from savings and have ${fmt(i.emergencyFund - repair)} left.`
        : `Your fund of ${fmt(i.emergencyFund)} wouldn't cover it.`,
    action:
      i.emergencyFund >= repair * 2
        ? "Covered. Ask for the boiler's age and service history before you buy."
        : "Keep a repair fund, and ask the seller about the boiler's age and service history.",
  });

  return out;
}
