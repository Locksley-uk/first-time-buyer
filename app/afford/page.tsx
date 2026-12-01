"use client";

import { MoneyField } from "@/components/Fields";
import { MonthlyCost } from "@/components/MonthlyCost";
import { borrowingRange, gbp, monthlyPayment, propertyTax, upfrontCosts } from "@/lib/calc";
import { useProfile, useStored } from "@/lib/profile";
import { LENDING, LIFETIME_ISA, NATIONS, PROPERTY_TAX } from "@/lib/rules";

export default function AffordPage() {
  const [p, setP] = useProfile();
  const [m, setM] = useStored("ftb.mortgage", { ratePct: LENDING.defaultRate * 100, termYears: LENDING.defaultTermYears });

  const income = p.income1 + (p.jointPurchase ? p.income2 : 0);
  const range = borrowingRange(income);
  const tax = propertyTax(p.targetPrice, p.nation);
  const costs = upfrontCosts(p.targetPrice, p.depositPct, p.nation);
  const loan = p.targetPrice - costs.deposit;
  const rate = m.ratePct / 100;
  const monthly = monthlyPayment(loan, rate, m.termYears);
  const stressed = monthlyPayment(loan, rate + LENDING.stressAddOn, m.termYears);
  const rule = PROPERTY_TAX[p.nation];
  const nationLabel = NATIONS.find((n) => n.id === p.nation)?.label;

  return (
    <>
      <h1>What can I afford?</h1>
      <p className="lede">
        An illustration for a home in {nationLabel}. Lenders make their own decisions, so speak to an FCA-authorised mortgage broker before you rely on these numbers.
      </p>

      <div className="grid">
        <section className="card">
          <h2>The home</h2>
          <MoneyField id="price" label="Property price" value={p.targetPrice} onChange={(v) => setP({ ...p, targetPrice: v })} step={5000} />
          <div className="field">
            <label htmlFor="dep">Deposit</label>
            <select id="dep" value={p.depositPct} onChange={(e) => setP({ ...p, depositPct: Number(e.target.value) })}>
              {[0.05, 0.1, 0.15, 0.2, 0.25].map((d) => (
                <option key={d} value={d}>{Math.round(d * 100)}% ({gbp(p.targetPrice * d)})</option>
              ))}
            </select>
          </div>
          <div className="field">
            <label htmlFor="rate">Mortgage interest rate (%)</label>
            <input id="rate" type="number" min={0} max={15} step={0.1} value={m.ratePct}
              onChange={(e) => setM({ ...m, ratePct: Math.max(0, Number(e.target.value) || 0) })} />
          </div>
          <div className="field">
            <label htmlFor="term">Mortgage term (years)</label>
            <input id="term" type="number" min={5} max={40} step={1} value={m.termYears}
              onChange={(e) => setM({ ...m, termYears: Math.min(40, Math.max(5, Number(e.target.value) || 25)) })} />
          </div>
          {p.targetPrice > LIFETIME_ISA.propertyPriceCap && p.hasLisa && (
            <p className="note">
              This price is over the Lifetime ISA limit of {gbp(LIFETIME_ISA.propertyPriceCap)}. Using your LISA for it would mean a 25% withdrawal charge.
            </p>
          )}
        </section>

        <section className="card" data-tour="afford-costs">
          <h2>Upfront costs</h2>
          <table className="costs">
            <tbody>
              <tr><td>Deposit</td><td>{gbp(costs.deposit)}</td></tr>
              <tr><td>{rule.name}{tax.reliefApplied ? " (first-time buyer relief)" : ""}</td><td>{gbp(costs.tax)}</td></tr>
              <tr><td>Legal fees (estimate)</td><td>{gbp(costs.legal)}</td></tr>
              <tr><td>Searches</td><td>{gbp(costs.searches)}</td></tr>
              <tr><td>Survey (Level 2)</td><td>{gbp(costs.survey)}</td></tr>
              <tr><td>Lender &amp; broker fees</td><td>{gbp(costs.lenderAndBrokerFees)}</td></tr>
              <tr><td>Moving</td><td>{gbp(costs.moving)}</td></tr>
              <tr className="total"><td>Total</td><td>{gbp(costs.total)}</td></tr>
            </tbody>
          </table>
          {tax.reliefApplied && (
            <p className="small">Relief saves you {gbp(tax.standardTax - tax.tax)} compared with standard rates.</p>
          )}
          {tax.reliefNote && <p className="note">{tax.reliefNote}</p>}
          <p className="small">
            Tax rules from {rule.effectiveFrom}. <a href={rule.source} target="_blank" rel="noreferrer">Check the official rates</a>.
          </p>
        </section>

        <section className="card">
          <h2>Monthly costs</h2>
          <div className="stat-label">Mortgage of {gbp(loan)} at {m.ratePct}% over {m.termYears} years</div>
          <div className="stat">{gbp(monthly)}/month</div>
          <p className="small">
            If rates rose by {LENDING.stressAddOn * 100}%: <strong>{gbp(stressed)}/month</strong>. Lenders check you could cope with this.
          </p>
          <p className="small">
            Your rent now: {gbp(p.currentRent)}/month. Also budget for council tax, buildings insurance, utilities, maintenance (around 1% of the home&apos;s value a year), and for leasehold flats, service charge and ground rent.
          </p>
          <hr style={{ border: 0, borderTop: "1px solid var(--border)" }} />
          <div className="stat-label">Typical borrowing on {gbp(income)} income</div>
          <div className="stat">{gbp(range.low)} – {gbp(range.high)}</div>
          {loan > range.high ? (
            <p className="note">You&apos;d need to borrow {gbp(loan - range.high)} more than the typical maximum. A bigger deposit, a joint purchase or a lower price would close the gap.</p>
          ) : (
            <p className="small">Your loan is within the typical range.</p>
          )}
        </section>
      </div>

      <MonthlyCost p={p} ratePct={m.ratePct} termYears={m.termYears} />
    </>
  );
}
