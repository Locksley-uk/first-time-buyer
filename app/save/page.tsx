"use client";

import { gbp, monthsToTarget, upfrontCosts } from "@/lib/calc";
import { useProfile } from "@/lib/profile";
import { LIFETIME_ISA } from "@/lib/rules";

function readyDate(months: number | null) {
  if (months === null) return "—";
  if (months === 0) return "Now";
  const d = new Date();
  d.setMonth(d.getMonth() + months);
  return d.toLocaleDateString("en-GB", { month: "long", year: "numeric" });
}

const SCHEMES = [
  {
    name: "Lifetime ISA",
    body: `Save up to ${gbp(LIFETIME_ISA.annualLimit)} a tax year and the government adds 25% (up to ${gbp(LIFETIME_ISA.maxBonusPerYear)}). Open it aged 18–39. For a first home up to ${gbp(LIFETIME_ISA.propertyPriceCap)}, with the account open at least 12 months. Withdrawing for anything else costs 25%.`,
  },
  {
    name: "95% mortgages",
    body: "Some lenders offer mortgages with a 5% deposit, supported by a government guarantee. Rates are usually higher than with a bigger deposit and you'll have less equity if prices fall.",
  },
  {
    name: "Shared Ownership",
    body: "Buy a share of a home (often 10–75%) from a housing association and pay rent on the rest. You can usually buy more shares later (staircasing). Homes are leasehold, with service charges.",
  },
  {
    name: "Family help",
    body: "A gifted deposit needs a signed gift letter confirming it's not a loan. Guarantor and family-assisted mortgages let relatives support your application with their income or savings.",
  },
  {
    name: "Help to Buy ISA (existing savers only)",
    body: "Closed to new savers since 2019. If you have one you can pay in until November 2029 and must claim the bonus by 1 December 2030.",
  },
];

export default function SavePage() {
  const [p, setP] = useProfile();
  const target = upfrontCosts(p.targetPrice, p.depositPct, p.nation).total;
  const without = monthsToTarget(target, p.savings, p.monthlySaving, false);
  const withLisa = monthsToTarget(target, p.savings, p.monthlySaving, true);
  const yearlyBonus = Math.min(p.monthlySaving * 12, LIFETIME_ISA.annualLimit) * LIFETIME_ISA.bonusRate;
  const overCap = p.targetPrice > LIFETIME_ISA.propertyPriceCap;

  return (
    <>
      <h1>Saving for your deposit</h1>
      <p className="lede">You need about {gbp(target)} for a {gbp(p.targetPrice)} home with a {Math.round(p.depositPct * 100)}% deposit, including tax and fees.</p>

      <div className="grid">
        <section className="card" data-tour="save-timeline">
          <h2>Your timeline</h2>
          <div className="field">
            <label htmlFor="ms">Saving each month: {gbp(p.monthlySaving)}</label>
            <input id="ms" type="range" min={0} max={3000} step={50} value={p.monthlySaving}
              onChange={(e) => setP({ ...p, monthlySaving: Number(e.target.value) })} />
          </div>
          <table className="costs">
            <tbody>
              <tr><td>Saved so far</td><td>{gbp(p.savings)}</td></tr>
              <tr><td>Still to save</td><td>{gbp(Math.max(0, target - p.savings))}</td></tr>
              <tr><td>Ready by (regular savings)</td><td>{readyDate(without)}</td></tr>
              <tr><td>Ready by (with a Lifetime ISA)</td><td>{overCap ? "Not eligible" : readyDate(withLisa)}</td></tr>
            </tbody>
          </table>
          {!overCap && yearlyBonus > 0 && (
            <p className="small">A Lifetime ISA could add up to {gbp(yearlyBonus)} a year to your savings{p.jointPurchase ? " each, if you both have one" : ""}.</p>
          )}
          {overCap && (
            <p className="note">Your target price is over the {gbp(LIFETIME_ISA.propertyPriceCap)} Lifetime ISA limit, so the bonus wouldn&apos;t apply.</p>
          )}
          <p className="small">Projections ignore interest and assume the LISA is open 12 months before you buy.</p>
        </section>

        <section className="card">
          <h2>Schemes that can help</h2>
          {SCHEMES.map((s) => (
            <details key={s.name} className="faq">
              <summary>{s.name}</summary>
              <p>{s.body}</p>
            </details>
          ))}
          <p className="small" style={{ marginTop: 12 }}>
            Schemes change. Check <a href="https://www.gov.uk/affordable-home-ownership-schemes" target="_blank" rel="noreferrer">GOV.UK</a> and <a href="https://www.moneyhelper.org.uk/en/homes" target="_blank" rel="noreferrer">MoneyHelper</a>.
          </p>
        </section>

        <section className="card">
          <h2>Get credit-ready</h2>
          <ul className="small">
            <li>Register on the electoral roll at your current address.</li>
            <li>Check your credit file with all three agencies and fix errors.</li>
            <li>Keep credit card balances low and pay everything on time.</li>
            <li>Avoid new credit applications in the months before you apply.</li>
            <li>Lenders review bank statements, so keep spending steady.</li>
          </ul>
        </section>
      </div>
    </>
  );
}
