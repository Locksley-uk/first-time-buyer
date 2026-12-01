// Answers used when the app runs without a server (e.g. on GitHub Pages),
// where the Claude-powered helper isn't available. Built from the app's own
// guides and the user's figures, so it never invents numbers.

import { gbp, propertyTax, upfrontCosts, monthlyPayment, borrowingRange } from "./calc";
import { GUIDE_STEPS } from "./guide";
import { assessHome, type MortgageSettings, type SavedHome } from "./homes";
import { LIFETIME_ISA, PROPERTY_TAX, NATIONS } from "./rules";
import type { Profile } from "./types";

const GLOSSARY: [string, string][] = [
  ["Agreement in Principle", "A lender's statement of how much it might lend you, based on a quick check. Also called a Decision in Principle (DIP) or Mortgage in Principle. It usually lasts 30–90 days."],
  ["Loan to value (LTV)", "Your mortgage as a percentage of the property's value. A 10% deposit means 90% LTV. Lower LTV usually gets better rates."],
  ["Conveyancing", "The legal work of transferring ownership, done by a licensed conveyancer or solicitor."],
  ["Searches", "Checks your conveyancer orders with the council, water company and others to spot problems like planned roads or flood risk."],
  ["Exchange of contracts", "When the sale becomes legally binding in England, Wales and Northern Ireland. You pay your deposit and fix a completion date."],
  ["Completion", "The day the money reaches the seller and you get the keys."],
  ["Missives", "In Scotland, the letters between solicitors that form the binding contract."],
  ["Home Report", "In Scotland, a survey, energy report and questionnaire the seller must provide before marketing."],
  ["Gazumping", "When a seller accepts a higher offer after already accepting yours (in England and Wales, before exchange)."],
  ["Chain", "A line of linked sales and purchases. First-time buyers are 'chain-free' at the bottom, which sellers like."],
  ["Fixed vs tracker", "A fixed rate stays the same for a set period. A tracker moves with the Bank of England base rate. When a fixed deal ends you move to the lender's standard rate unless you remortgage, so start looking about 6 months before."],
  ["Early repayment charge", "A fee for paying off or leaving your mortgage during a deal period."],
  ["Freehold", "You own the building and the land it stands on, with no end date."],
];

export interface OfflineContext {
  profile: Profile | null;
  homes: SavedHome[];
  mortgage: MortgageSettings;
}

const has = (s: string, re: RegExp) => re.test(s);

export function offlineAnswer(question: string, ctx: OfflineContext): string {
  const s = question.toLowerCase();
  const p = ctx.profile;
  const nation = p ? NATIONS.find((n) => n.id === p.nation)?.label ?? "the UK" : "the UK";

  if (has(s, /stamp|sdlt|lbtt|\bltt\b|land tax|transaction tax/)) {
    if (!p) return "Turn on **Use my plan & saved homes** and I can work out stamp duty for your target price. You can also see it on the **Afford** page.";
    const rule = PROPERTY_TAX[p.nation];
    const tx = propertyTax(p.targetPrice, p.nation);
    const out = [`For your ${gbp(p.targetPrice)} target home in ${nation}, ${rule.name} would be about **${gbp(tx.tax)}**.`];
    if (tx.reliefApplied) out.push(`That includes first-time buyer relief, saving you **${gbp(tx.standardTax - tx.tax)}** compared with standard rates.`);
    if (tx.reliefNote) out.push(tx.reliefNote);
    out.push(`Your conveyancer normally files and pays it within ${rule.dueWithinDays} days of completion. Rates can change, so check [the official rates](${rule.source}).`);
    return out.join("\n\n");
  }

  if (has(s, /negotiat|haggle|how much (should|to) (i )?offer|what (should|to) (i )?offer|counter|walk.?away|offer (was )?(rejected|accepted)|lower offer|offer below/)) {
    const lines = [
      "**Negotiating on price**",
      "- Decide your **walk-away price** before you start, and never tell the agent. They work for the seller.",
      "- Base your offer on **sold prices** of similar homes nearby, how long it's been for sale, any price cuts and its condition.",
      "- Start below your target, then go up in small steps, giving a reason each time.",
      "- Your position counts: being chain-free with your mortgage and deposit ready can matter as much as price.",
      "- Make offers in writing, and if accepted, ask for the home to come off the market.",
      "- If the survey finds problems, get quotes and ask for that amount off, or for the seller to fix them.",
    ];
    if (p?.nation === "scotland") lines.push("- In Scotland, homes are often sold by sealed offers on a closing date, so decide your single best offer in advance. Anything above the Home Report valuation usually has to be paid in cash.");
    const withOffer = ctx.homes.filter((h) => h.lastOffer);
    if (withOffer.length) lines.push("", ...withOffer.map((h) => `Your latest offer on **${h.name}**: ${gbp(h.lastOffer!.amount)} (${h.lastOffer!.status}).`));
    lines.push("", "The **Negotiate** page (from **Plan an offer** on a saved home) suggests an opening offer and walk-away price, and writes the email to the agent.");
    return lines.join("\n");
  }

  if (has(s, /saved|compare|these homes|my homes/)) {
    if (!p || !ctx.homes.length) return "You haven't saved any homes yet (or plan sharing is off). Use the **Homes** page to search Zoopla and save the ones you like, then ask me to compare them.";
    const lines = ctx.homes.slice(0, 10).map((h) => {
      const a = assessHome(h, p, ctx.mortgage);
      const warn = a.flags.some((f) => f.level === "warn") ? " (has warnings on the Homes page)" : "";
      return `- **${h.name}**: cash needed ${gbp(a.upfrontTotal)}, about ${gbp(a.monthlyTotal)}/month${warn}`;
    });
    return `Here's how your saved homes compare on cost:\n\n${lines.join("\n")}\n\nCost isn't everything: think about the commute, condition, lease terms and how long you'll stay.`;
  }

  if (has(s, /lisa|lifetime isa|\bisa\b/)) {
    const out = [
      `A **Lifetime ISA** adds a 25% government bonus to what you save, up to ${gbp(LIFETIME_ISA.maxBonusPerYear)} a year on ${gbp(LIFETIME_ISA.annualLimit)}.`,
      `- You must open it aged ${LIFETIME_ISA.minAgeToOpen}–${LIFETIME_ISA.maxAgeToOpen}\n- It must be open at least ${LIFETIME_ISA.monthsBeforeUse} months before you buy\n- The home must cost **${gbp(LIFETIME_ISA.propertyPriceCap)} or less**\n- Taking money out for anything else costs 25%, so you'd lose more than the bonus`,
    ];
    if (p) {
      const bonus = Math.min(p.monthlySaving * 12, LIFETIME_ISA.annualLimit) * LIFETIME_ISA.bonusRate;
      out.push(p.targetPrice > LIFETIME_ISA.propertyPriceCap
        ? `Your target price of ${gbp(p.targetPrice)} is over the limit, so it wouldn't help for that home.`
        : `At ${gbp(p.monthlySaving)} a month it could add about **${gbp(bonus)} a year**${p.jointPurchase ? " each, if you both have one" : ""}.`);
    }
    out.push("Whether it suits you depends on your plans. MoneyHelper has a good guide.");
    return out.join("\n\n");
  }

  if (has(s, /afford|borrow|how much.*(mortgage|lend)|income/)) {
    if (!p) return "Many lenders lend around **4–4.5× income**. Fill in **My plan** and turn on plan sharing, and I'll use your figures. The **Afford** page shows your full monthly cost too.";
    const inc = p.income1 + (p.jointPurchase ? p.income2 : 0);
    const r = borrowingRange(inc);
    const c = upfrontCosts(p.targetPrice, p.depositPct, p.nation);
    const loan = p.targetPrice - c.deposit;
    const mm = monthlyPayment(loan, ctx.mortgage.ratePct / 100, ctx.mortgage.termYears);
    return `Many lenders lend around **4–4.5× income**. On ${gbp(inc)} that's roughly **${gbp(r.low)}–${gbp(r.high)}**.\n\nFor a ${gbp(p.targetPrice)} home with a ${Math.round(p.depositPct * 100)}% deposit you'd borrow ${gbp(loan)} (about ${gbp(mm)}/month) and need around **${gbp(c.total)}** in cash.\n\nThe **Afford** page shows your true monthly cost with bills, and what happens if rates rise. A broker can tell you what you'd really get.`;
  }

  if (has(s, /document|paperwork|payslip|proof/)) {
    return "Lenders usually ask for:\n\n- Photo ID and proof of address\n- Your last 3 months' payslips and latest P60\n- 3–6 months' bank statements\n- Proof of your deposit, and a gift letter if family are helping\n\nSelf-employed? Expect 2–3 years' SA302s or tax year overviews, or accounts from an accountant.";
  }

  if (has(s, /leasehold|lease|ground rent|service charge/)) {
    return "Most flats in England and Wales are **leasehold**: you own the right to live there for a set number of years.\n\n- **Lease length:** under about 90 years can make mortgages harder and extending expensive\n- **Ground rent:** check whether it rises over time\n- **Service charge:** what it covers, and any big works planned\n- **Rules:** pets, subletting, alterations\n\nYour conveyancer will review the lease. Ask them to explain anything unusual before you exchange.";
  }

  if (has(s, /rate|fixed|tracker|variable|deal ends/)) {
    return GLOSSARY.find(([t]) => t === "Fixed vs tracker")![1] + "\n\nThe **Afford** page shows what a 3% rise would do to your payments.";
  }

  // Match a guide step by its title or suggested question.
  for (const step of GUIDE_STEPS) {
    const words = step.title.toLowerCase().split(/\W+/).filter((w) => w.length > 4);
    if (s.includes(step.question.toLowerCase().slice(0, 25)) || words.filter((w) => s.includes(w)).length >= 2) {
      return `**${step.title}**\n\n${step.summary}\n\n${step.todo.map((t) => `- ${t}`).join("\n")}\n\n**Tip:** ${step.tip}\n\nSee the **Guide** page for every step.`;
    }
  }

  for (const [term, def] of GLOSSARY) {
    const key = term.toLowerCase().replace(/\(.*?\)/g, "").trim();
    const words = key.split(/\W+/).filter((w) => w.length > 3);
    if (s.includes(key) || (words.length && words.filter((w) => s.includes(w)).length >= Math.min(2, words.length))) {
      return `**${term}**\n\n${def}`;
    }
  }

  if (has(s, /survey|valuation/)) {
    return "A **valuation** is for the lender, to check the home is worth the loan. A **survey** is for you, to check its condition.\n\n- RICS Level 1: basic condition report\n- Level 2: suits most conventional homes\n- Level 3: detailed building survey for older or unusual properties";
  }

  if (has(s, /offer/)) {
    const step = GUIDE_STEPS.find((g) => g.id === "offer")!;
    return `**${step.title}**\n\n${step.summary}\n\n**Tip:** ${step.tip}`;
  }

  return "In this version of Keystone the helper answers from the app's own guides, so I can't answer that one.\n\nTry asking about stamp duty, Lifetime ISAs, what you can borrow, documents, leasehold, surveys, interest rates, your saved homes, or any step of buying. The **Guide** and **Learn** pages cover the whole process.";
}
