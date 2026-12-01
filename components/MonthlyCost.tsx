"use client";

import { MoneyField } from "@/components/Fields";
import {
  emergencyFundTarget,
  monthlyPicture,
  scenarios,
  takeHome,
  type Bills,
  type Status,
} from "@/lib/budget";
import { gbp, monthlyPayment, upfrontCosts } from "@/lib/calc";
import { useStored } from "@/lib/profile";
import {
  BILL_DEFAULTS,
  INCOME_TAX,
  STUDENT_LOANS,
  STUDENT_LOAN_SOURCE,
  type StudentLoanPlan,
} from "@/lib/rules";
import type { Profile } from "@/lib/types";

interface BudgetSettings extends Bills {
  pensionPct1: number;
  pensionPct2: number;
  loan1: StudentLoanPlan;
  loan2: StudentLoanPlan;
  /** Monthly take-home override (0 = use the estimate). */
  takeHomeOverride: number;
  /** Savings left after buying (-1 = work it out from the plan). */
  emergencyFund: number;
}

const DEFAULTS: BudgetSettings = {
  pensionPct1: 5,
  pensionPct2: 5,
  loan1: "none",
  loan2: "none",
  takeHomeOverride: 0,
  emergencyFund: -1,
  councilTax: BILL_DEFAULTS.councilTax,
  energy: BILL_DEFAULTS.energy,
  water: BILL_DEFAULTS.water,
  broadband: BILL_DEFAULTS.broadband,
  insurance: BILL_DEFAULTS.insurance,
  leasehold: 0,
  otherBills: BILL_DEFAULTS.otherBills,
  livingCosts: BILL_DEFAULTS.livingCosts,
  maintenancePct: BILL_DEFAULTS.maintenancePctOfPrice,
};

const VERDICT = {
  comfortable: { label: "Comfortable", text: "Your housing costs leave room in your budget." },
  tight: { label: "Tight", text: "It works, but there's not much slack. A surprise bill could hurt." },
  stretched: { label: "Stretched", text: "This would stretch you. Think about a cheaper home, a bigger deposit or cutting other costs." },
} as const;

const STATUS_LABEL: Record<Status, string> = { ok: "You'd cope", tight: "Tight", risk: "At risk" };

const PLANS: { id: StudentLoanPlan; label: string }[] = [
  { id: "none", label: "No student loan" },
  ...Object.entries(STUDENT_LOANS).map(([id, v]) => ({ id: id as StudentLoanPlan, label: v.label })),
];

function LoanSelect({ id, value, onChange }: { id: string; value: StudentLoanPlan; onChange: (v: StudentLoanPlan) => void }) {
  return (
    <select id={id} value={value} onChange={(e) => onChange(e.target.value as StudentLoanPlan)}>
      {PLANS.map((p) => <option key={p.id} value={p.id}>{p.label}</option>)}
    </select>
  );
}

export function MonthlyCost({ p, ratePct, termYears }: { p: Profile; ratePct: number; termYears: number }) {
  const [b, setB] = useStored<BudgetSettings>("ftb.budget", DEFAULTS);
  const set = <K extends keyof BudgetSettings>(k: K, v: BudgetSettings[K]) => setB({ ...b, [k]: v });

  const th1 = takeHome(p.income1, p.nation, b.pensionPct1 / 100, b.loan1);
  const th2 = p.jointPurchase ? takeHome(p.income2, p.nation, b.pensionPct2 / 100, b.loan2) : null;
  const estimate = th1.monthly + (th2?.monthly ?? 0);
  const income = b.takeHomeOverride > 0 ? b.takeHomeOverride : estimate;
  // If the user overrides the total, split it in the same proportion as the estimate.
  const share1 = estimate > 0 ? th1.monthly / estimate : 1;
  const income1 = income * share1;
  const income2 = income - income1;

  const costs = upfrontCosts(p.targetPrice, p.depositPct, p.nation);
  const loan = p.targetPrice - costs.deposit;
  const mortgageMonthly = monthlyPayment(loan, ratePct / 100, termYears);
  const picture = monthlyPicture({ mortgageMonthly, price: p.targetPrice, bills: b, income });

  const autoFund = Math.max(0, p.savings - costs.total);
  const fund = b.emergencyFund >= 0 ? b.emergencyFund : autoFund;
  const target = emergencyFundTarget(picture);
  const results = scenarios({
    picture, loan, ratePct, termYears, mortgageMonthly,
    income1, income2, joint: p.jointPurchase, emergencyFund: fund,
    monthlyPayment, money: gbp,
  });

  const verdict = VERDICT[picture.verdict];
  const sharePct = Math.round(picture.housingShare * 100);
  const maxBar = Math.max(picture.income, picture.outgoings, 1);

  return (
    <section className="monthly" aria-labelledby="monthly-h">
      <h2 id="monthly-h" className="section-title">Your true monthly cost</h2>
      <p className="lede">
        The mortgage is only part of it. Here&apos;s what owning this home would cost each month, against what you&apos;d take home.
      </p>

      <div className="grid">
        <section className="card" aria-labelledby="pay-h">
          <h3 id="pay-h">Your take-home pay</h3>
          <div className="field">
            <label htmlFor="pen1">Pension contribution (% of salary)</label>
            <input id="pen1" type="number" min={0} max={60} step={1} value={b.pensionPct1}
              onChange={(e) => set("pensionPct1", Math.min(60, Math.max(0, Number(e.target.value) || 0)))} />
          </div>
          <div className="field">
            <label htmlFor="sl1">Student loan</label>
            <LoanSelect id="sl1" value={b.loan1} onChange={(v) => set("loan1", v)} />
          </div>
          {p.jointPurchase && (
            <>
              <div className="field">
                <label htmlFor="pen2">Their pension contribution (%)</label>
                <input id="pen2" type="number" min={0} max={60} step={1} value={b.pensionPct2}
                  onChange={(e) => set("pensionPct2", Math.min(60, Math.max(0, Number(e.target.value) || 0)))} />
              </div>
              <div className="field">
                <label htmlFor="sl2">Their student loan</label>
                <LoanSelect id="sl2" value={b.loan2} onChange={(v) => set("loan2", v)} />
              </div>
            </>
          )}
          <table className="costs">
            <tbody>
              <tr><td>Gross pay{th2 ? " (both)" : ""}</td><td>{gbp((th1.gross + (th2?.gross ?? 0)) / 12)}/mo</td></tr>
              <tr><td>Income tax</td><td>−{gbp((th1.tax + (th2?.tax ?? 0)) / 12)}</td></tr>
              <tr><td>National Insurance</td><td>−{gbp((th1.ni + (th2?.ni ?? 0)) / 12)}</td></tr>
              {th1.pension + (th2?.pension ?? 0) > 0 && <tr><td>Pension</td><td>−{gbp((th1.pension + (th2?.pension ?? 0)) / 12)}</td></tr>}
              {th1.studentLoan + (th2?.studentLoan ?? 0) > 0 && <tr><td>Student loan</td><td>−{gbp((th1.studentLoan + (th2?.studentLoan ?? 0)) / 12)}</td></tr>}
              <tr className="total"><td>Estimated take-home</td><td>{gbp(estimate)}/mo</td></tr>
            </tbody>
          </table>
          <MoneyField id="thov" label="Your actual take-home (optional)" value={b.takeHomeOverride} step={50}
            onChange={(v) => set("takeHomeOverride", v)}
            hint="Check a payslip and enter the real figure if it's different. Leave at 0 to use the estimate." />
          <p className="small">
            Estimate using {INCOME_TAX[p.nation].label}. A student loan counts as an outgoing for lenders, not as debt.{" "}
            <a href={INCOME_TAX[p.nation].source} target="_blank" rel="noreferrer">Tax rates</a> ·{" "}
            <a href={STUDENT_LOAN_SOURCE} target="_blank" rel="noreferrer">Student loans</a>
          </p>
        </section>

        <section className="card" aria-labelledby="out-h" data-tour="afford-monthly">
          <h3 id="out-h">Each month</h3>
          <div className={`verdict verdict-${picture.verdict}`}>
            <span className="verdict-pill">{verdict.label}</span>
            <span>{verdict.text}</span>
          </div>
          <table className="costs">
            <tbody>
              {picture.lines.map((l) => (
                <tr key={l.id}><td>{l.label}</td><td>{gbp(l.amount)}</td></tr>
              ))}
              <tr className="total"><td>Total outgoings</td><td>{gbp(picture.outgoings)}</td></tr>
              <tr><td>Take-home pay</td><td>{gbp(picture.income)}</td></tr>
              <tr className="total"><td>{picture.leftOver >= 0 ? "Left over" : "Short by"}</td><td className={picture.leftOver < 0 ? "neg" : undefined}>{gbp(Math.abs(picture.leftOver))}</td></tr>
            </tbody>
          </table>
          <div className="budget-bars" aria-hidden="true">
            <div className="budget-bar"><span>Take-home</span><div><i className="bar-income" style={{ width: `${(picture.income / maxBar) * 100}%` }} /></div></div>
            <div className="budget-bar"><span>Housing</span><div><i className="bar-housing" style={{ width: `${(picture.housing / maxBar) * 100}%` }} /></div></div>
            <div className="budget-bar"><span>Everything</span><div><i className="bar-out" style={{ width: `${(picture.outgoings / maxBar) * 100}%` }} /></div></div>
          </div>
          <p className="small">
            Housing costs are {Number.isFinite(sharePct) ? `${sharePct}%` : "all"} of your take-home pay. Many people aim to keep this under 35–40%.
            You pay {gbp(p.currentRent)} rent now.
          </p>
          <details className="faq">
            <summary>Edit bills and spending</summary>
            <div className="bill-grid">
              <MoneyField id="b-ct" label="Council tax" value={b.councilTax} step={5} onChange={(v) => set("councilTax", v)} hint="Check the home's band on your council's website." />
              <MoneyField id="b-en" label="Energy" value={b.energy} step={5} onChange={(v) => set("energy", v)} hint="Higher for homes with a poor EPC rating." />
              <MoneyField id="b-wa" label="Water" value={b.water} step={5} onChange={(v) => set("water", v)} />
              <MoneyField id="b-in" label="Home insurance" value={b.insurance} step={5} onChange={(v) => set("insurance", v)} hint="Buildings cover is usually a condition of your mortgage." />
              <div className="field">
                <label htmlFor="b-mt">Repairs &amp; maintenance (% of price a year)</label>
                <input id="b-mt" type="number" aria-describedby="b-mt-hint" min={0} max={5} step={0.5} value={Math.round(b.maintenancePct * 1000) / 10}
                  onChange={(e) => set("maintenancePct", Math.min(5, Math.max(0, Number(e.target.value) || 0)) / 100)} />
                <span className="hint" id="b-mt-hint">1% a year is a common rule of thumb; older homes may need more.</span>
              </div>
              <MoneyField id="b-lh" label="Service charge & ground rent" value={b.leasehold} step={10} onChange={(v) => set("leasehold", v)} hint="For leasehold flats. Monthly." />
              <MoneyField id="b-bb" label="Broadband" value={b.broadband} step={5} onChange={(v) => set("broadband", v)} />
              <MoneyField id="b-ob" label="Phone, TV licence & other bills" value={b.otherBills} step={5} onChange={(v) => set("otherBills", v)} />
              <MoneyField id="b-lc" label="Food, travel & other spending" value={b.livingCosts} step={25} onChange={(v) => set("livingCosts", v)} hint="Include childcare, car costs and any debt repayments." />
            </div>
            <button type="button" className="secondary" onClick={() => setB({ ...DEFAULTS, pensionPct1: b.pensionPct1, pensionPct2: b.pensionPct2, loan1: b.loan1, loan2: b.loan2, takeHomeOverride: b.takeHomeOverride })}>
              Reset bills to typical amounts
            </button>
          </details>
        </section>
      </div>

      <h2 className="section-title">What if…?</h2>
      <p className="lede">
        Life doesn&apos;t always go to plan. See how you&apos;d cope, using the savings you&apos;d have left after buying.
      </p>
      <div className="card fund-card">
        <MoneyField id="fund" label="Savings left after buying" value={fund} step={100}
          onChange={(v) => set("emergencyFund", v)}
          hint={b.emergencyFund >= 0 ? "Your own figure." : `Worked out from your plan: ${gbp(p.savings)} saved minus ${gbp(costs.total)} upfront costs.`} />
        {b.emergencyFund >= 0 && (
          <button type="button" className="secondary" onClick={() => set("emergencyFund", -1)}>Work it out from my plan</button>
        )}
        <p className="small" style={{ marginBottom: 0 }}>
          A safety net of 3–6 months of outgoings would be {gbp(target.low)}–{gbp(target.high)}.
          {fund >= target.low ? " You're there." : ` You're ${gbp(target.low - fund)} short of 3 months.`}
        </p>
      </div>
      <div className="grid scenarios">
        {results.map((s) => (
          <article key={s.id} className={`card scenario scenario-${s.status}`}>
            <div className="scenario-head">
              <h3>{s.title}</h3>
              <span className={`status status-${s.status}`}>{STATUS_LABEL[s.status]}</span>
            </div>
            <p className="scenario-headline">{s.headline}</p>
            <p className="small">{s.detail}</p>
            <p className="small scenario-action">{s.action}</p>
          </article>
        ))}
      </div>
      <p className="small">
        Illustrations only, based on your figures and typical costs. They aren&apos;t financial advice. MoneyHelper has a free{" "}
        <a href="https://www.moneyhelper.org.uk/en/everyday-money/budgeting/budget-planner" target="_blank" rel="noreferrer">budget planner</a>.
      </p>
    </section>
  );
}
