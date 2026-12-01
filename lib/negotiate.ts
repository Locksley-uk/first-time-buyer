// Offer planning. These are rules of thumb to help a buyer think, not a
// valuation: every figure is explained so the buyer can judge it.

import type { Nation } from "./rules";

export type Market = "slow" | "normal" | "busy";
export type Listing = "asking" | "offers-over" | "guide" | "fixed";

export const MARKETS: { id: Market; label: string; hint: string }[] = [
  { id: "slow", label: "Slow", hint: "Homes sit for months, prices are being cut" },
  { id: "normal", label: "Normal", hint: "Homes sell in a few weeks, near the asking price" },
  { id: "busy", label: "Busy", hint: "Homes go quickly, often with several offers" },
];

export const LISTINGS: { id: Listing; label: string }[] = [
  { id: "asking", label: "Asking price" },
  { id: "guide", label: "Guide price" },
  { id: "offers-over", label: "Offers over" },
  { id: "fixed", label: "Fixed price" },
];

export interface OfferInputs {
  asking: number;
  listing: Listing;
  weeksOnMarket: number;
  reduced: boolean;
  /** Sold prices of similar homes nearby. Zeros are ignored. */
  comparables: number[];
  /** Cost of repairs the buyer already knows about. */
  repairs: number;
  market: Market;
  /** Scotland: the Home Report valuation. */
  homeReportValue: number;
}

export interface OfferPlan {
  scotland: boolean;
  fairValue: number;
  opening: number;
  target: number;
  walkAway: number;
  budgetMax: number;
  /** Even the opening offer is above the buyer's budget. Figures are shown uncapped. */
  outOfReach: boolean;
  reasons: string[];
  warnings: string[];
}

const pct = (n: number) => `${Math.round(n * 1000) / 10}%`;

export function roundOffer(n: number): number {
  const step = n >= 100_000 ? 1_000 : 500;
  return Math.max(0, Math.round(n / step) * step);
}

export function median(values: number[]): number | null {
  const v = values.filter((x) => x > 0).sort((a, b) => a - b);
  if (!v.length) return null;
  const mid = Math.floor(v.length / 2);
  return v.length % 2 ? v[mid] : (v[mid - 1] + v[mid]) / 2;
}

export function planOffer(i: OfferInputs, opts: { nation: Nation; budgetMax: number; money: (n: number) => string }): OfferPlan {
  const fmt = opts.money;
  const reasons: string[] = [];
  const warnings: string[] = [];
  const scotland = opts.nation === "scotland";

  // 1. What is it probably worth?
  const comps = i.comparables.filter((x) => x > 0);
  const med = median(comps);
  let fairValue: number;
  if (scotland && i.homeReportValue > 0) {
    fairValue = i.homeReportValue;
    reasons.push(`The Home Report values it at ${fmt(i.homeReportValue)}. Lenders base their lending on this figure.`);
  } else if (med && comps.length >= 2) {
    fairValue = med;
    reasons.push(`Similar homes nearby sold for a middle price of ${fmt(med)} (${comps.length} sales).`);
  } else if (med) {
    fairValue = (med + i.asking) / 2;
    reasons.push(`With only one sold price to compare, we've used the halfway point between it and the asking price: ${fmt(fairValue)}. Add more sold prices for a better estimate.`);
  } else {
    fairValue = i.asking;
    reasons.push("No sold prices added, so we've started from the asking price. Add a few sold prices of similar homes nearby for a better estimate.");
  }
  if (!scotland && fairValue > 0 && i.asking > fairValue * 1.05) {
    warnings.push(`The asking price is ${pct(i.asking / fairValue - 1)} above what similar homes sold for. That's room to offer less.`);
  }
  if (i.repairs > 0) {
    fairValue -= i.repairs;
    reasons.push(`Known repairs of ${fmt(i.repairs)} are taken off.`);
  }

  if (scotland) {
    // Offers over with a closing date: usually one sealed best offer.
    const over = { slow: [0, 0.02], normal: [0.02, 0.05], busy: [0.05, 0.1] }[i.market];
    const base = Math.max(i.asking, 0);
    const opening = roundOffer(base * (1 + over[0]));
    const target = roundOffer(base * (1 + over[1]));
    reasons.push(
      i.market === "slow"
        ? "In a slow market, offers at or just above the offers-over price are common."
        : `In a ${i.market} market, winning offers are often ${pct(over[0])}–${pct(over[1])} above the offers-over price.`,
    );
    const lendLimit = i.homeReportValue > 0 ? i.homeReportValue : Infinity;
    const uncappedMax = Math.max(target, roundOffer(base * (1 + over[1] + 0.03)));
    if (opening > opts.budgetMax) {
      warnings.unshift(`This home looks out of reach: even a ${fmt(opening)} offer is above your budget of about ${fmt(opts.budgetMax)}. Look at cheaper homes, or check your budget with a broker.`);
      return { scotland, fairValue: roundOffer(fairValue), opening, target, walkAway: uncappedMax, budgetMax: opts.budgetMax, outOfReach: true, reasons, warnings };
    }
    let walkAway = Math.min(opts.budgetMax, uncappedMax);
    if (walkAway > lendLimit) {
      warnings.push(`Anything above the Home Report valuation (${fmt(lendLimit)}) has to be paid in cash on top of your deposit, because lenders won't lend on it.`);
    }
    if (opts.budgetMax < walkAway || opts.budgetMax < target) {
      warnings.push(`Your budget tops out around ${fmt(opts.budgetMax)}, so don't go higher than that.`);
      walkAway = Math.min(walkAway, opts.budgetMax);
    }
    return { scotland, fairValue: roundOffer(fairValue), opening: Math.min(opening, walkAway), target: Math.min(target, walkAway), walkAway: roundOffer(walkAway), budgetMax: opts.budgetMax, outOfReach: false, reasons, warnings };
  }

  // 2. How much room is there? (England, Wales, Northern Ireland)
  let discount = { slow: 0.06, normal: 0.04, busy: 0.01 }[i.market];
  reasons.push(`In a ${i.market} market, buyers often start about ${pct(discount)} below value.`);
  if (i.weeksOnMarket >= 12) { discount += 0.02; reasons.push(`It's been for sale for ${i.weeksOnMarket} weeks, so the seller may be keen to move.`); }
  else if (i.weeksOnMarket >= 6) { discount += 0.01; reasons.push(`It's been for sale for ${i.weeksOnMarket} weeks.`); }
  if (i.reduced) { discount += 0.01; reasons.push("The price has already been cut, which suggests the seller will negotiate."); }
  if (i.listing === "offers-over") { discount = Math.max(0, discount - 0.03); reasons.push("'Offers over' means the seller expects at least that, so there's less room below it."); }
  if (i.listing === "fixed") { discount = 0; reasons.push("It's listed at a fixed price, so the seller isn't expecting to negotiate."); }

  const ceiling = i.listing === "fixed" ? i.asking : Infinity;
  let opening = roundOffer(Math.min(i.asking, fairValue * (1 - discount)));
  let target = roundOffer(Math.min(i.asking, fairValue * (1 - discount / 2)));
  const stretch = i.market === "busy" ? 0.03 : 0.01;
  let walkAway = roundOffer(Math.min(ceiling, Math.max(target, fairValue * (1 + stretch))));
  if (i.market === "busy") reasons.push("In a busy market you may need to go a little above value to win, so your walk-away price allows for that.");

  if (opening > opts.budgetMax) {
    warnings.unshift(`This home looks out of reach: even an opening offer of ${fmt(opening)} is above your budget of about ${fmt(opts.budgetMax)}. Look at cheaper homes, or check your budget with a broker.`);
    return { scotland, fairValue: roundOffer(fairValue), opening, target, walkAway, budgetMax: opts.budgetMax, outOfReach: true, reasons, warnings };
  }
  if (walkAway > opts.budgetMax) {
    warnings.push(`Your budget tops out around ${fmt(opts.budgetMax)}. Your walk-away price is capped there.`);
    walkAway = roundOffer(Math.min(walkAway, opts.budgetMax));
  }
  target = Math.min(target, walkAway);
  opening = Math.min(opening, target);
  if (opening < walkAway && opening < fairValue * 0.85) {
    warnings.push("A very low opening offer can put sellers off. Explain your reasons (sold prices, repairs) when you make it.");
  }
  if (walkAway > fairValue * 1.015) {
    warnings.push("If you pay more than the lender's valuation, you'll need to cover the difference in cash.");
  }
  return { scotland, fairValue: roundOffer(fairValue), opening, target, walkAway, budgetMax: opts.budgetMax, outOfReach: false, reasons, warnings };
}

// ---- After the survey ----

export interface SurveyAsk {
  reduction: number;
  newPrice: number;
  sharePct: number;
}

/** What to ask for when the survey finds problems: the quoted cost of repairs
 * the buyer didn't know about when they offered. */
export function surveyReduction(agreedPrice: number, repairQuotes: number): SurveyAsk {
  const reduction = Math.max(0, Math.min(repairQuotes, agreedPrice));
  return { reduction, newPrice: agreedPrice - reduction, sharePct: agreedPrice > 0 ? reduction / agreedPrice : 0 };
}

// ---- Offer history ----

export type OfferStatus = "waiting" | "rejected" | "countered" | "accepted" | "withdrawn";

export const OFFER_STATUSES: { id: OfferStatus; label: string }[] = [
  { id: "waiting", label: "Waiting to hear" },
  { id: "countered", label: "Seller countered" },
  { id: "rejected", label: "Rejected" },
  { id: "accepted", label: "Accepted" },
  { id: "withdrawn", label: "I withdrew it" },
];

export interface OfferRecord {
  id: string;
  date: string;
  amount: number;
  status: OfferStatus;
  counter: number;
  note: string;
}

export function latestOffer(log: OfferRecord[]): OfferRecord | null {
  return log.length ? [...log].sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : 0))[0] : null;
}

// ---- Messages to the agent ----

export interface Strengths {
  firstTimeBuyer: boolean;
  aip: boolean;
  depositReady: boolean;
  flexible: boolean;
  offMarket: boolean;
}

export function offerMessage(o: {
  homeName: string;
  amount: number;
  strengths: Strengths;
  aipAmount: number;
  reasons: string[];
  buyerName: string;
  scotland: boolean;
  money: (n: number) => string;
}): string {
  const fmt = o.money;
  const s = o.strengths;
  const lines: string[] = [];
  lines.push(`Dear [agent's name],`, "");
  if (o.scotland) {
    lines.push(`I'd like to note interest in ${o.homeName}. My solicitor will submit a formal offer of ${fmt(o.amount)} by the closing date.`);
  } else {
    lines.push(`I'd like to offer ${fmt(o.amount)} for ${o.homeName}, subject to survey and contract.`);
  }
  const pos: string[] = [];
  if (s.firstTimeBuyer) pos.push("I'm a first-time buyer with no chain");
  if (s.aip) pos.push(o.aipAmount > 0 ? `I have a mortgage Agreement in Principle for up to ${fmt(o.aipAmount)}` : "I have a mortgage Agreement in Principle");
  if (s.depositReady) pos.push("my deposit is ready");
  if (s.flexible) pos.push("I'm flexible on moving dates to suit the seller");
  if (pos.length) {
    lines.push("", `About my position: ${pos.join(", ")}. I can send proof of any of this.`);
  }
  if (o.reasons.length) {
    lines.push("", `In reaching this offer I've taken into account ${o.reasons.join(" and ")}.`);
  }
  if (s.offMarket && !o.scotland) {
    lines.push("", "If my offer is accepted, I'd ask that the property is taken off the market and further viewings stop.");
  }
  lines.push("", "Please pass this offer to the seller, and let me know their response in writing.", "", "Kind regards,", o.buyerName || "[your name]", "[your phone number]");
  return lines.join("\n");
}

export function surveyMessage(o: { homeName: string; agreedPrice: number; reduction: number; issues: string; money: (n: number) => string }): string {
  const fmt = o.money;
  return [
    "Dear [agent's name],",
    "",
    `My survey on ${o.homeName} has found issues I didn't know about when I made my offer${o.issues.trim() ? `: ${o.issues.trim()}` : ""}.`,
    "",
    `I've had quotes for the work totalling ${fmt(o.reduction)}. I'd still like to go ahead, and would like to revise my offer from ${fmt(o.agreedPrice)} to ${fmt(o.agreedPrice - o.reduction)} to reflect this. Alternatively, I'd be happy for the seller to have the work done before completion.`,
    "",
    "I can share the survey extract and quotes. Please pass this to the seller.",
    "",
    "Kind regards,",
    "[your name]",
  ].join("\n");
}

// ---- Stored negotiation for one home (localStorage "ftb.offers") ----

export interface Negotiation {
  inputs: OfferInputs;
  strengths: Strengths;
  aipAmount: number;
  log: OfferRecord[];
  survey: { agreed: number; quotes: number; issues: string };
}


/** Starting state for a home's negotiation (prices taken from the saved home). */
export function newNegotiation(home: { price: number; notes: string } | null): Negotiation {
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

