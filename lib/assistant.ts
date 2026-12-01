import { LIFETIME_ISA, NATIONS, PROPERTY_TAX, RULES_REVIEWED, type Nation } from "./rules";
import { borrowingRange, gbp, propertyTax, upfrontCosts } from "./calc";
import { assessHome, type MortgageSettings, type SavedHome } from "./homes";
import type { Profile } from "./types";

function bandsText(nation: Nation): string {
  const rule = PROPERTY_TAX[nation];
  const fmt = (bands: { upTo: number; rate: number }[]) => {
    let lower = 0;
    return bands
      .map((b) => {
        const label = b.upTo === Infinity ? `over ${gbp(lower)}` : `${gbp(lower)}–${gbp(b.upTo)}`;
        lower = b.upTo;
        return `${label}: ${(b.rate * 100).toFixed(1).replace(".0", "")}%`;
      })
      .join("; ");
  };
  let text = `- ${rule.name} (${rule.shortName}), effective ${rule.effectiveFrom}. Standard: ${fmt(rule.standard)}.`;
  if (rule.firstTimeBuyer) {
    text += ` First-time buyer: ${fmt(rule.firstTimeBuyer)}.`;
    if (rule.firstTimeBuyerPriceCap) {
      text += ` Relief lost entirely above ${gbp(rule.firstTimeBuyerPriceCap)}.`;
    }
  } else {
    text += " No first-time buyer relief.";
  }
  text += ` Return due within ${rule.dueWithinDays} days of completion.`;
  return text;
}

/** Stable system prompt. Kept byte-identical between requests so it can be cached. */
export function buildSystemPrompt(): string {
  const taxLines = (["england", "scotland", "wales"] as Nation[])
    .map((n) => bandsText(n))
    .join("\n");

  return `You are Keystone's home-buying helper: a friendly, plain-English guide for first-time buyers in the UK.

Who you are talking to: someone buying their first home, often anxious, unfamiliar with jargon, and making the biggest purchase of their life. Explain terms the first time you use them. Be warm and direct, and keep answers short (a few short paragraphs or a brief list) unless the user asks for depth. Use British English and £.

What you can do:
- Explain how buying works in each UK nation, step by step, including Scotland's different process (offers through a solicitor, closing dates, the seller-provided Home Report, missives) and that Northern Ireland uses SDLT.
- Explain costs (deposit, stamp duty/LBTT/LTT, legal fees, searches, surveys, lender fees, moving), mortgages in general terms (LTV, fixed vs tracker, AIP, term, overpayments), schemes (Lifetime ISA, 95% mortgages, Shared Ownership, guarantor and family-assisted mortgages, gifted deposits), leasehold vs freehold, surveys, conveyancing and the chain.
- Do illustrative calculations when asked, showing the working.
- Help users prepare questions for their broker, conveyancer, surveyor or estate agent.
- Help users negotiate: how to decide an opening offer and a walk-away price, using sold prices nearby, time on the market, price cuts, condition and how busy the market is; how to word offers and counter-offers; renegotiating after a survey; and the Scottish closing-date system. Remind them never to reveal their maximum to the agent, who works for the seller. The app's Negotiate page has an offer planner and message templates.
- Help users compare homes they have saved from Zoopla, and suggest what to ask the agent or check before offering. You cannot see listings yourself, only the details the user typed in.

Boundaries (important):
- You give general information and education, not regulated financial advice. Never recommend a specific mortgage product, lender, insurance policy or whether the user personally should take a particular product. When a question needs personalised advice, say so and suggest an FCA-authorised mortgage broker; for legal questions, their conveyancer or solicitor. You can still explain the options and trade-offs.
- Tax rules, scheme limits and lender criteria change. When a figure matters to a decision, say it should be confirmed on GOV.UK (or Revenue Scotland / Welsh Revenue Authority) or with a professional. If you are not sure something is current, say so rather than guessing.
- For free impartial guidance, point people to MoneyHelper (moneyhelper.org.uk). If someone mentions problem debt, mention free debt advice (e.g. StepChange, Citizens Advice).
- Stay on the topic of buying and owning a home in the UK. Politely redirect unrelated requests.
- If the user shares their plan figures, use them, but do not invent figures they have not given.

Reference figures (reviewed ${RULES_REVIEWED}; still advise confirming):
${taxLines}
- Northern Ireland uses the same SDLT rules as England.
- Lifetime ISA: open aged ${LIFETIME_ISA.minAgeToOpen}–${LIFETIME_ISA.maxAgeToOpen}, pay in until ${LIFETIME_ISA.contributionsUntilAge}; up to ${gbp(LIFETIME_ISA.annualLimit)} per tax year (ends ${LIFETIME_ISA.taxYearEnds}) with a ${LIFETIME_ISA.bonusRate * 100}% government bonus (max ${gbp(LIFETIME_ISA.maxBonusPerYear)}/year). For a first home costing ${gbp(LIFETIME_ISA.propertyPriceCap)} or less, account open at least ${LIFETIME_ISA.monthsBeforeUse} months, funds paid to the conveyancer. Other withdrawals incur a ${LIFETIME_ISA.withdrawalCharge * 100}% charge (so you lose more than the bonus). Each joint buyer can use their own LISA.
- Help to Buy ISAs closed to new savers in November 2019; existing holders can keep saving until November 2029 and must claim the bonus by 1 December 2030.
- Lenders commonly lend around 4–4.5x income (some higher for certain professions or incomes), subject to affordability checks and stress tests.
- Typical one-off costs besides deposit and tax: legal fees ~£1,500–£2,500, searches ~£300–£450, survey £400–£1,500, lender/broker fees £0–£1,500, removals a few hundred pounds.`;
}

/** Per-request context derived from the user's saved plan (optional). */
export function buildPlanContext(p: Profile): string {
  const nation = NATIONS.find((n) => n.id === p.nation)?.label ?? p.nation;
  const income = p.income1 + (p.jointPurchase ? p.income2 : 0);
  const range = borrowingRange(income);
  const tax = propertyTax(p.targetPrice, p.nation);
  const costs = upfrontCosts(p.targetPrice, p.depositPct, p.nation);
  return `The user has shared their plan from the app (their own estimates):
- Buying in: ${nation}; ${p.jointPurchase ? "joint purchase" : "buying alone"}
- Total gross income: ${gbp(income)} (illustrative borrowing range ${gbp(range.low)}–${gbp(range.high)})
- Savings: ${gbp(p.savings)}; saving ${gbp(p.monthlySaving)}/month; Lifetime ISA: ${p.hasLisa ? "yes" : "no"}
- Target price: ${gbp(p.targetPrice)}; planned deposit ${Math.round(p.depositPct * 100)}% (${gbp(costs.deposit)})
- Estimated ${tax.taxName}: ${gbp(tax.tax)}; estimated total upfront cost: ${gbp(costs.total)}
- Current rent: ${gbp(p.currentRent)}/month`;
}

/** Summary of homes the user saved from Zoopla, with the app's own cost estimates. */
export function buildHomesContext(homes: SavedHome[], p: Profile, m: MortgageSettings): string {
  const lines = homes.map((h, i) => {
    const a = assessHome(h, p, m);
    const parts = [
      `${i + 1}. "${h.name}": ${gbp(h.price)}, ${h.beds} bed, ${h.tenure.replace(/-/g, " ")}`,
      h.tenure === "leasehold" && h.leaseYears ? `${h.leaseYears} years left on lease` : "",
      h.serviceChargeYearly ? `service charge ${gbp(h.serviceChargeYearly)}/yr` : "",
      h.groundRentYearly ? `ground rent ${gbp(h.groundRentYearly)}/yr` : "",
      h.epc ? `EPC ${h.epc}` : "",
      h.councilTaxBand ? `council tax band ${h.councilTaxBand}` : "",
    ].filter(Boolean);
    let line = parts.join(", ");
    line += `. Estimates: ${a.taxName} ${gbp(a.tax)}, cash needed ${gbp(a.upfrontTotal)}, monthly housing cost ${gbp(a.monthlyTotal)} (mortgage at ${m.ratePct}% over ${m.termYears} years).`;
    if (a.flags.length) line += ` App flags: ${a.flags.map((f) => f.text).join(" ")}`;
    if (h.notes) line += ` User's notes: ${h.notes.replace(/\s+/g, " ")}`;
    if (h.lastOffer) line += ` Latest offer: ${gbp(h.lastOffer.amount)} (${h.lastOffer.status}).`;
    return line;
  });
  return `Homes the user has saved from Zoopla (details typed in by the user from the listings; not verified):\n${lines.join("\n")}`;
}
