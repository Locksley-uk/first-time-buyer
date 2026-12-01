"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { CopyBox } from "@/components/CopyBox";
import { MoneyField } from "@/components/Fields";
import { gbp } from "@/lib/calc";
import { maxAffordablePrice, type SavedHome } from "@/lib/homes";
import {
  latestOffer, LISTINGS, MARKETS, OFFER_STATUSES, offerMessage, planOffer, surveyMessage, surveyReduction,
  type Listing, type Market, type OfferInputs, type OfferRecord, type OfferStatus, type Strengths,
} from "@/lib/negotiate";
import { useProfile, useStored } from "@/lib/profile";

interface Negotiation {
  inputs: OfferInputs;
  strengths: Strengths;
  aipAmount: number;
  log: OfferRecord[];
  survey: { agreed: number; quotes: number; issues: string };
}

const MANUAL = "manual";

function freshNegotiation(home: SavedHome | null): Negotiation {
  const notes = home?.notes.toLowerCase() ?? "";
  const listing: Listing = /offers (over|in excess)/.test(notes) ? "offers-over" : /guide/.test(notes) ? "guide" : /fixed/.test(notes) ? "fixed" : "asking";
  return {
    inputs: { asking: home?.price ?? 250_000, listing, weeksOnMarket: 0, reduced: false, comparables: [0, 0, 0], repairs: 0, market: "normal", homeReportValue: 0 },
    strengths: { firstTimeBuyer: true, aip: false, depositReady: true, flexible: false, offMarket: true },
    aipAmount: 0,
    log: [],
    survey: { agreed: 0, quotes: 0, issues: "" },
  };
}

const today = () => new Date().toISOString().slice(0, 10);

export default function OfferPage() {
  const [p] = useProfile();
  const [saved] = useStored<{ items: SavedHome[] }>("ftb.homes", { items: [] });
  const [all, setAll] = useStored<Record<string, Negotiation>>("ftb.offers", {});
  const [done, setDone] = useStored<Record<string, boolean>>("ftb.tracker", {});
  const [homeId, setHomeId] = useState<string>(MANUAL);
  const [draft, setDraft] = useState<{ amount: number; date: string; note: string }>({ amount: 0, date: today(), note: "" });
  const [message, setMessage] = useState<string | null>(null);

  // A saved home's "Plan an offer" link arrives as ?home=<id>.
  useEffect(() => {
    const id = new URLSearchParams(window.location.search).get("home");
    if (id) setHomeId(id);
  }, []);

  const home = saved.items.find((h) => h.id === homeId) ?? null;
  const key = home ? home.id : MANUAL;
  const n: Negotiation = all[key] ?? freshNegotiation(home);
  const update = (next: Partial<Negotiation>) => setAll({ ...all, [key]: { ...n, ...next } });
  const setInput = <K extends keyof OfferInputs>(k: K, v: OfferInputs[K]) => update({ inputs: { ...n.inputs, [k]: v } });

  const scotland = p.nation === "scotland";
  const budgetMax = maxAffordablePrice(p);
  const plan = planOffer(n.inputs, { nation: p.nation, budgetMax, money: gbp });
  // "2-bed flat, Chapel Street, Leeds" -> "Chapel Street, Leeds" for messages to the agent.
  const homeName = home ? home.name.replace(/^\d+-bed [^,]+,\s*/i, "") || home.name : "the property";
  const last = latestOffer(n.log);
  const accepted = n.log.find((o) => o.status === "accepted") ?? null;

  const reasonsForAgent = [
    n.inputs.comparables.some((c) => c > 0) ? "recent sold prices of similar homes nearby" : null,
    n.inputs.repairs > 0 ? `work the property needs (about ${gbp(n.inputs.repairs)})` : null,
  ].filter((x): x is string => !!x);
  const offerAmount = draft.amount > 0 ? draft.amount : plan.opening;
  const generated = offerMessage({
    homeName, amount: offerAmount, strengths: n.strengths, aipAmount: n.aipAmount,
    reasons: reasonsForAgent, buyerName: "", scotland, money: gbp,
  });
  const agreedPrice = n.survey.agreed || accepted?.amount || home?.price || 0;
  const surveyAsk = surveyReduction(agreedPrice, n.survey.quotes);

  function logOffer() {
    const amount = draft.amount > 0 ? draft.amount : plan.opening;
    const rec: OfferRecord = { id: Math.random().toString(36).slice(2, 10), date: draft.date || today(), amount, status: "waiting", counter: 0, note: draft.note.trim().slice(0, 300) };
    update({ log: [...n.log, rec] });
    setDone({ ...done, offer: true });
    setDraft({ amount: 0, date: today(), note: "" });
  }

  function setStatus(id: string, status: OfferStatus) {
    update({ log: n.log.map((o) => (o.id === id ? { ...o, status } : o)) });
    if (status === "accepted") setDone({ ...done, offer: true, accepted: true });
  }

  const sortedLog = [...n.log].sort((a, b) => (a.date < b.date ? 1 : -1));
  const max = Math.max(plan.walkAway, n.inputs.asking, 1);
  const bar = (v: number) => `${Math.max(2, Math.min(100, (v / max) * 100))}%`;

  return (
    <>
      <h1>Negotiate a price</h1>
      <p className="lede">
        Work out what to offer, write to the agent, and keep track of every offer. These figures are a starting point to help you think, not a valuation.
      </p>

      <div className="card offer-pick">
        <div className="field">
          <label htmlFor="o-home">Which home?</label>
          <select id="o-home" value={key} onChange={(e) => setHomeId(e.target.value)}>
            {saved.items.map((h) => <option key={h.id} value={h.id}>{h.name}</option>)}
            <option value={MANUAL}>Another home (enter the price below)</option>
          </select>
          {saved.items.length === 0 && (
            <span className="hint">Save homes on the <Link href="/homes">Homes</Link> page to plan an offer for each one.</span>
          )}
        </div>
        {last && (
          <p className="small" style={{ margin: 0 }}>
            Latest offer: <strong>{gbp(last.amount)}</strong> on {new Date(last.date).toLocaleDateString("en-GB")} · {OFFER_STATUSES.find((s) => s.id === last.status)?.label}
          </p>
        )}
      </div>

      <div className="grid">
        <section className="card" aria-labelledby="o-facts-h">
          <h2 id="o-facts-h">About the home</h2>
          <MoneyField id="o-asking" label={scotland ? "Offers-over price" : "Asking price"} value={n.inputs.asking} onChange={(v) => setInput("asking", v)} />
          {!scotland && (
            <div className="field">
              <label htmlFor="o-listing">How is it priced?</label>
              <select id="o-listing" value={n.inputs.listing} onChange={(e) => setInput("listing", e.target.value as Listing)}>
                {LISTINGS.map((l) => <option key={l.id} value={l.id}>{l.label}</option>)}
              </select>
            </div>
          )}
          {scotland && (
            <MoneyField id="o-hr" label="Home Report valuation" value={n.inputs.homeReportValue} onChange={(v) => setInput("homeReportValue", v)}
              hint="It's in the Home Report the seller provides. Lenders lend based on this figure." />
          )}
          <fieldset className="field">
            <legend>How busy is the local market?</legend>
            {MARKETS.map((m) => (
              <label key={m.id} className="check" style={{ marginBottom: 4 }}>
                <input type="radio" name="o-market" value={m.id} checked={n.inputs.market === m.id} onChange={() => setInput("market", m.id as Market)} />
                <span><strong>{m.label}</strong> <span className="small">– {m.hint}</span></span>
              </label>
            ))}
          </fieldset>
          {!scotland && (
            <>
              <div className="field">
                <label htmlFor="o-weeks">Weeks it's been for sale</label>
                <span className="hint" id="o-weeks-hint">Zoopla shows when it was first listed.</span>
                <input id="o-weeks" type="text" inputMode="numeric" aria-describedby="o-weeks-hint" value={n.inputs.weeksOnMarket}
                  onChange={(e) => setInput("weeksOnMarket", Math.min(520, Math.max(0, Number(e.target.value.replace(/\D/g, "")) || 0)))} />
              </div>
              <label className="check">
                <input type="checkbox" checked={n.inputs.reduced} onChange={(e) => setInput("reduced", e.target.checked)} />
                The price has been reduced
              </label>
            </>
          )}
          <fieldset className="field">
            <legend>Sold prices of similar homes nearby</legend>
            <span className="hint" id="o-comps-hint">
              Look up recent sales on Zoopla&apos;s house prices pages or the{" "}
              <a href="https://www.gov.uk/search-house-prices" target="_blank" rel="noreferrer">GOV.UK house price search (opens in a new tab)</a>. Pick homes of a similar size and type on the same or nearby streets.
            </span>
            {n.inputs.comparables.map((c, idx) => (
              <MoneyField key={idx} id={`o-comp-${idx}`} label={`Sold price ${idx + 1}`} value={c}
                onChange={(v) => setInput("comparables", n.inputs.comparables.map((x, j) => (j === idx ? v : x)))} />
            ))}
            {n.inputs.comparables.length < 6 && (
              <button type="button" className="secondary" onClick={() => setInput("comparables", [...n.inputs.comparables, 0])}>Add another sold price</button>
            )}
          </fieldset>
          <MoneyField id="o-repairs" label="Repairs you already know about" value={n.inputs.repairs} onChange={(v) => setInput("repairs", v)}
            hint="For example a new boiler or roof work you spotted on the viewing. Use quotes if you have them." />
        </section>

        <section className="card offer-plan" aria-labelledby="o-plan-h">
          <h2 id="o-plan-h">{scotland ? "Your sealed offer" : "Your offer plan"}</h2>
          <dl className={`offer-figures${plan.outOfReach ? " out-of-reach" : ""}`}>
            <div className="fig-open"><dt>{scotland ? "Lower offer" : "Opening offer"}</dt><dd>{gbp(plan.opening)}</dd><span className="fig-bar" aria-hidden="true"><i style={{ width: bar(plan.opening) }} /></span></div>
            <div className="fig-target"><dt>{scotland ? "Stronger offer" : "Aim to agree"}</dt><dd>{gbp(plan.target)}</dd><span className="fig-bar" aria-hidden="true"><i style={{ width: bar(plan.target) }} /></span></div>
            <div className="fig-max"><dt>Walk-away price</dt><dd>{gbp(plan.walkAway)}</dd><span className="fig-bar" aria-hidden="true"><i style={{ width: bar(plan.walkAway) }} /></span></div>
          </dl>
          <p className="small">
            {scotland
              ? "In Scotland you usually get one chance: a sealed offer by the closing date. Decide your best figure in advance."
              : "Start at your opening offer, move up in small steps, and stop at your walk-away price. Decide that number now, before emotions take over."}
            {" "}{n.inputs.asking > 0 && <>Asking: {gbp(n.inputs.asking)}. Your budget: up to about {gbp(budgetMax)}.</>}
          </p>
          <h3>Why these figures</h3>
          <ul className="small reasons">{plan.reasons.map((r) => <li key={r}>{r}</li>)}</ul>
          {plan.warnings.map((w) => <p key={w} className="note">{w}</p>)}
          <p className="small">Never tell the agent your walk-away price or your full budget. The agent works for the seller.</p>
        </section>
      </div>

      <h2 className="section-title">Make your offer</h2>
      <div className="grid">
        <section className="card" aria-labelledby="o-msg-h">
          <h3 id="o-msg-h">Your position</h3>
          <p className="small">Sellers care about how likely you are to complete, not just the price. Tick what&apos;s true for you.</p>
          {([
            ["firstTimeBuyer", "I'm a first-time buyer with no chain"],
            ["aip", "I have a mortgage Agreement in Principle"],
            ["depositReady", "My deposit is ready"],
            ["flexible", "I'm flexible on moving dates"],
            ...(!scotland ? [["offMarket", "Ask for it to be taken off the market if accepted"]] : []),
          ] as [keyof Strengths, string][]).map(([k, label]) => (
            <label key={k} className="check">
              <input type="checkbox" checked={n.strengths[k]} onChange={(e) => update({ strengths: { ...n.strengths, [k]: e.target.checked } })} />
              {label}
            </label>
          ))}
          {n.strengths.aip && (
            <MoneyField id="o-aip" label="Amount on your Agreement in Principle" value={n.aipAmount} onChange={(v) => update({ aipAmount: v })} hint="Optional. Leave at 0 to leave it out of the message." />
          )}
          <MoneyField id="o-amount" label="Offer amount" value={offerAmount} onChange={(v) => setDraft({ ...draft, amount: v })}
            hint={draft.amount > 0 ? "Your own figure." : "Starts at your opening offer. Change it if you like."} />
        </section>
        <section className="card" aria-labelledby="o-email-h">
          <h3 id="o-email-h">Message to the agent</h3>
          {scotland && <p className="small">In Scotland your solicitor submits the formal offer. Use this to note interest with the agent.</p>}
          <CopyBox label="Edit the message, then copy it into an email" text={message ?? generated} onChange={setMessage} rows={14} />
          {message !== null && (
            <button type="button" className="secondary" onClick={() => setMessage(null)}>Start the message again</button>
          )}
          <p className="small">Make offers in writing so there&apos;s a record. In England and Wales, agents must pass every offer to the seller.</p>
        </section>
      </div>

      <h2 className="section-title">Offer history</h2>
      <section className="card" aria-labelledby="o-log-h">
        <h3 id="o-log-h" className="sr-only">Offer history</h3>
        {sortedLog.length === 0 ? (
          <p className="small">No offers recorded yet.</p>
        ) : (
          <ul className="offer-log">
            {sortedLog.map((o) => (
              <li key={o.id} className={`offer-${o.status}`}>
                <div>
                  <strong>{gbp(o.amount)}</strong> <span className="small">· {new Date(o.date).toLocaleDateString("en-GB")}</span>
                  {o.note && <div className="small">{o.note}</div>}
                </div>
                <div className="field" style={{ margin: 0 }}>
                  <label htmlFor={`o-st-${o.id}`} className="sr-only">Response to {gbp(o.amount)} offer</label>
                  <select id={`o-st-${o.id}`} value={o.status} onChange={(e) => setStatus(o.id, e.target.value as OfferStatus)}>
                    {OFFER_STATUSES.map((s) => <option key={s.id} value={s.id}>{s.label}</option>)}
                  </select>
                </div>
              </li>
            ))}
          </ul>
        )}
        <div className="offer-add">
          <MoneyField id="o-log-amount" label="Offer amount" value={offerAmount} onChange={(v) => setDraft({ ...draft, amount: v })} />
          <div className="field">
            <label htmlFor="o-log-date">Date</label>
            <input id="o-log-date" type="date" value={draft.date} onChange={(e) => setDraft({ ...draft, date: e.target.value })} />
          </div>
          <div className="field">
            <label htmlFor="o-log-note">Note (optional)</label>
            <input id="o-log-note" type="text" maxLength={300} value={draft.note} placeholder="e.g. Seller wants £250k, agent says another offer is in" onChange={(e) => setDraft({ ...draft, note: e.target.value })} />
          </div>
          <div><button type="button" onClick={logOffer}>Record this offer</button></div>
        </div>
        {last?.status === "countered" && (
          <p className="note">
            The seller has countered. If their figure is under your walk-away price ({gbp(plan.walkAway)}), you could meet in the middle or ask for something else, like leaving the curtains or a faster completion. If it&apos;s over, it&apos;s fine to say no.
          </p>
        )}
        {last?.status === "rejected" && (
          <p className="note">
            Rejected offers are normal. Ask the agent what the seller would accept, then decide whether to go up a step, up to your walk-away price of {gbp(plan.walkAway)}.
          </p>
        )}
        {accepted && (
          <p className="note note-good">
            Offer accepted at {gbp(accepted.amount)}. Ask the agent to confirm in writing{!scotland && " and take the property off the market"}, then instruct your conveyancer. See the <Link href="/guide">step-by-step guide</Link> for what happens next.
          </p>
        )}
      </section>

      <h2 className="section-title">If the survey finds problems</h2>
      <div className="grid">
        <section className="card" aria-labelledby="o-sv-h">
          <h3 id="o-sv-h">Renegotiate after the survey</h3>
          <p className="small">If the survey finds problems you didn&apos;t know about, you can ask for a lower price or for the seller to fix them. Get quotes first, so your figures are hard to argue with.</p>
          <MoneyField id="o-sv-agreed" label="Agreed price" value={agreedPrice} onChange={(v) => update({ survey: { ...n.survey, agreed: v } })} />
          <MoneyField id="o-sv-quotes" label="Total of repair quotes" value={n.survey.quotes} onChange={(v) => update({ survey: { ...n.survey, quotes: v } })} />
          <div className="field">
            <label htmlFor="o-sv-issues">What the survey found</label>
            <input id="o-sv-issues" type="text" maxLength={200} value={n.survey.issues} placeholder="e.g. damp in the back bedroom and a failing boiler" onChange={(e) => update({ survey: { ...n.survey, issues: e.target.value } })} />
          </div>
          {surveyAsk.reduction > 0 && (
            <p className="small">Ask for <strong>{gbp(surveyAsk.reduction)}</strong> off ({Math.round(surveyAsk.sharePct * 1000) / 10}%), making it {gbp(surveyAsk.newPrice)}. If the seller says no, decide whether you&apos;d still buy at the agreed price, or walk away.</p>
          )}
        </section>
        {surveyAsk.reduction > 0 && (
          <section className="card" aria-labelledby="o-svm-h">
            <h3 id="o-svm-h">Message to the agent</h3>
            <CopyBox label="Survey renegotiation message" text={surveyMessage({ homeName, agreedPrice, reduction: surveyAsk.reduction, issues: n.survey.issues, money: gbp })} rows={12} />
          </section>
        )}
      </div>

      <details className="faq card tips">
        <summary>Tips for negotiating</summary>
        <ul>
          <li>Decide your walk-away price before you start, and stick to it.</li>
          <li>Don&apos;t reveal your budget or walk-away price. The agent works for the seller.</li>
          <li>Back up a lower offer with evidence: sold prices, how long it&apos;s been for sale, repair quotes.</li>
          <li>Being chain-free with your mortgage and deposit ready can matter as much as price.</li>
          <li>Go up in small steps, and give a reason each time.</li>
          <li>Price isn&apos;t the only thing to negotiate: fixtures, furniture and completion dates count too.</li>
          <li>In England and Wales an accepted offer isn&apos;t binding until exchange. Ask for the home to come off the market to reduce the risk of gazumping.</li>
          {scotland && <li>In Scotland, ask the agent to tell you if a closing date is set, and make your best offer through your solicitor.</li>}
        </ul>
      </details>
      <p className="small" style={{ marginTop: 16 }}>
        Rules of thumb only, based on what you&apos;ve entered. For a view on value, ask the agent for evidence, or a RICS surveyor.
      </p>
    </>
  );
}
