"use client";

import Link from "next/link";
import { MoneyField } from "@/components/Fields";
import { borrowingRange, gbp, monthsToTarget, upfrontCosts } from "@/lib/calc";
import { useProfile, useStored } from "@/lib/profile";
import { LIFETIME_ISA, NATIONS, type Nation } from "@/lib/rules";
import { ALL_STEPS } from "@/lib/tracker";

export default function PlanPage() {
  const [p, setP] = useProfile();
  const [done] = useStored<Record<string, boolean>>("ftb.tracker", {});
  const set = <K extends keyof typeof p>(k: K, v: (typeof p)[K]) => setP({ ...p, [k]: v });

  const income = p.income1 + (p.jointPurchase ? p.income2 : 0);
  const range = borrowingRange(income);
  const costs = upfrontCosts(p.targetPrice, p.depositPct, p.nation);
  const loan = p.targetPrice - costs.deposit;
  const lisaUsable = p.hasLisa && p.targetPrice <= LIFETIME_ISA.propertyPriceCap;
  const months = monthsToTarget(costs.total, p.savings, p.monthlySaving, lisaUsable);
  const progress = Math.min(100, Math.round((p.savings / costs.total) * 100));
  const doneCount = ALL_STEPS.filter((s) => done[s.id]).length;

  return (
    <>
      <h1>Your plan to buy</h1>
      <p className="lede">
        Tell us a little about you. Everything stays on this device. Rough numbers are fine; you can change them any time.
      </p>

      <div className="grid">
        <section className="card" aria-labelledby="about" data-tour="plan-form">
          <h2 id="about">About you</h2>
          <div className="field">
            <label htmlFor="nation">Where are you buying?</label>
            <select id="nation" value={p.nation} onChange={(e) => set("nation", e.target.value as Nation)}>
              {NATIONS.map((n) => (
                <option key={n.id} value={n.id}>{n.label}</option>
              ))}
            </select>
          </div>
          <label className="check">
            <input type="checkbox" checked={p.jointPurchase} onChange={(e) => set("jointPurchase", e.target.checked)} />
            Buying with someone else
          </label>
          <MoneyField id="inc1" label="Your yearly income (before tax)" value={p.income1} onChange={(v) => set("income1", v)} step={1000} />
          {p.jointPurchase && (
            <MoneyField id="inc2" label="Their yearly income (before tax)" value={p.income2} onChange={(v) => set("income2", v)} step={1000} />
          )}
          <MoneyField id="sav" label="Savings so far" value={p.savings} onChange={(v) => set("savings", v)} />
          <MoneyField id="msav" label="Saving each month" value={p.monthlySaving} onChange={(v) => set("monthlySaving", v)} step={50} />
          <MoneyField id="price" label="Price of home you're aiming for" value={p.targetPrice} onChange={(v) => set("targetPrice", v)} step={5000} />
          <div className="field">
            <label htmlFor="dep">Deposit</label>
            <select id="dep" value={p.depositPct} onChange={(e) => set("depositPct", Number(e.target.value))}>
              {[0.05, 0.1, 0.15, 0.2, 0.25].map((d) => (
                <option key={d} value={d}>{Math.round(d * 100)}%</option>
              ))}
            </select>
          </div>
          <MoneyField id="rent" label="Rent you pay now (monthly)" value={p.currentRent} onChange={(v) => set("currentRent", v)} step={50} />
          <label className="check">
            <input type="checkbox" checked={p.hasLisa} onChange={(e) => set("hasLisa", e.target.checked)} />
            I&apos;m saving in a Lifetime ISA
          </label>
        </section>

        <div className="stack" data-tour="plan-summary">
          <section className="card">
            <div className="stat-label">You may be able to borrow around</div>
            <div className="stat">{gbp(range.low)} – {gbp(range.high)}</div>
            <p className="small">
              Based on 4–4.5× income. You need to borrow {gbp(loan)} for this home.
              {loan > range.high && <strong> That&apos;s above the typical range.</strong>}
            </p>
          </section>

          <section className="card">
            <div className="stat-label">Cash needed upfront</div>
            <div className="stat">{gbp(costs.total)}</div>
            <div className="progress" role="progressbar" aria-label="Saved towards cash needed" aria-valuemin={0} aria-valuemax={100} aria-valuenow={progress} aria-valuetext={`${progress}% saved`}><div style={{ width: `${progress}%` }} /></div>
            <p className="small">
              {months === 0
                ? "You have enough saved for the deposit and costs."
                : months === null
                  ? "Add a monthly saving amount to see when you'll be ready."
                  : `At this rate you'll be ready in about ${months} month${months === 1 ? "" : "s"}${lisaUsable ? " (including LISA bonus)" : ""}.`}
            </p>
            <Link href="/afford" className="small">See the full cost breakdown →</Link>
          </section>

          <section className="card">
            <div className="stat-label">Buying journey</div>
            <div className="stat">{doneCount} / {ALL_STEPS.length} steps</div>
            <Link href="/tracker" className="small">Open the tracker →</Link>
          </section>

          <section className="card">
            <h2>Got a question?</h2>
            <p className="small">Ask our AI helper anything about buying your first home, from stamp duty to surveys.</p>
            <Link href="/helper" className="button">Ask the helper</Link>
          </section>
        </div>
      </div>
    </>
  );
}
