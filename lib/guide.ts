import type { Nation } from "./rules";

export interface GuideStep {
  id: string;
  title: string;
  summary: string;
  todo: string[];
  time: string;
  cost: string;
  tip: string;
  /** Replaces the summary/todo for buyers in Scotland, where the process differs. */
  scotland?: { summary?: string; todo?: string[]; tip?: string };
  tool?: { href: string; label: string };
  /** Tracker step ids this guide step covers (lib/tracker.ts). */
  trackerIds: string[];
  question: string;
}

export const GUIDE_STEPS: GuideStep[] = [
  {
    id: "ready",
    title: "Check you're ready to buy",
    summary: "Before you start looking, make sure lenders will see you as a good bet. Small fixes now can mean a better mortgage later.",
    todo: [
      "Register on the electoral roll at your current address.",
      "Check your credit file with Experian, Equifax and TransUnion, and fix any errors.",
      "Pay bills and cards on time, and avoid new credit for a few months.",
      "Think about how long you plan to stay: buying usually makes sense if you'll stay at least a few years.",
    ],
    time: "1–3 months",
    cost: "Free",
    tip: "Lenders read your bank statements. Keep spending steady and avoid gambling transactions in the months before you apply.",
    tool: { href: "/", label: "Fill in your plan" },
    trackerIds: ["electoral", "credit"],
    question: "How can I improve my chances of getting a mortgage?",
  },
  {
    id: "budget",
    title: "Work out your budget",
    summary: "Your budget is more than the deposit. Add up what you can borrow, what you've saved, and all the costs of buying.",
    todo: [
      "Estimate what you could borrow (often around 4–4.5× income).",
      "Add up the cash you'll need: deposit, stamp duty, legal fees, survey, searches and moving.",
      "Compare the monthly mortgage with your rent, and check you could cope if rates rose.",
      "Remember ongoing costs: council tax, insurance, bills, maintenance, and service charges for flats.",
    ],
    time: "An evening",
    cost: "Free",
    tip: "Leave a buffer. Many buyers find surprise costs of a few hundred to a few thousand pounds along the way.",
    tool: { href: "/afford", label: "Open the cost calculator" },
    trackerIds: ["budget"],
    question: "What costs do first-time buyers usually forget about?",
  },
  {
    id: "save",
    title: "Save your deposit",
    summary: "Most lenders want at least 5% of the price as a deposit, and a bigger deposit usually gets you a better rate.",
    todo: [
      "Set a monthly saving target and a ready-by date.",
      "Consider a Lifetime ISA: a 25% bonus on up to £4,000 a year, for homes up to £450,000. It must be open 12 months before you use it.",
      "If family are helping, they'll need to sign a gift letter saying it isn't a loan.",
      "Look at schemes such as Shared Ownership if a full purchase is out of reach.",
    ],
    time: "Months to years",
    cost: "5–15% of the price, plus fees",
    tip: "Keep your deposit somewhere easy to access and trace. Lenders and conveyancers will ask where every pound came from.",
    tool: { href: "/save", label: "Plan your saving" },
    trackerIds: ["lisa"],
    question: "Is a Lifetime ISA worth it for me?",
  },
  {
    id: "aip",
    title: "Get an Agreement in Principle",
    summary: "An Agreement in Principle (AIP) is a lender's statement of roughly how much it would lend you. Agents and sellers will want to see one before taking your offer seriously.",
    todo: [
      "Gather documents: photo ID, proof of address, 3 months' payslips, your P60 and recent bank statements.",
      "Self-employed? You'll usually need 2–3 years' SA302s or tax year overviews.",
      "Speak to a whole-of-market, FCA-authorised mortgage broker, or go to a lender directly.",
      "Get your AIP. It usually lasts 30–90 days.",
    ],
    time: "1–2 days",
    cost: "Usually free; some brokers charge a fee",
    tip: "Ask whether the AIP uses a 'soft' or 'hard' credit search. Soft searches don't show to other lenders.",
    trackerIds: ["docs", "broker", "aip"],
    question: "What documents will a lender ask for?",
  },
  {
    id: "find",
    title: "Find a home",
    summary: "Search within your budget, view properties in person, and look past the decor to the things that are expensive to fix.",
    todo: [
      "Search portals like Zoopla within your price range.",
      "On viewings, check for damp, the roof, windows, the boiler and the electrics. Take photos room by room so you can look again later.",
      "For flats, ask about the lease length, service charge, ground rent and any planned major works.",
      "Visit the area at different times of day and check the commute.",
    ],
    time: "Weeks to months",
    cost: "Free",
    tip: "Save each home you like and compare the full cost, not just the asking price. A cheaper flat with high service charges can cost more each month.",
    tool: { href: "/homes", label: "Search and compare homes" },
    trackerIds: ["view"],
    question: "What should I look for when viewing a property?",
  },
  {
    id: "offer",
    title: "Make an offer",
    summary: "In England, Wales and Northern Ireland you make an offer through the estate agent. It isn't legally binding until contracts are exchanged.",
    todo: [
      "Decide your offer based on similar sales nearby and how long the home has been on the market.",
      "Tell the agent you're a chain-free first-time buyer with an AIP and your deposit ready.",
      "Make your offer subject to survey and contract.",
      "Once accepted, the agent sends a memorandum of sale to both sides.",
    ],
    scotland: {
      summary: "In Scotland, offers are usually made through a solicitor. Homes are often marketed at 'offers over' a price, sometimes with a closing date for sealed bids.",
      todo: [
        "Read the Home Report, which the seller must provide. It includes a survey and valuation.",
        "Instruct a solicitor before you offer: they note your interest and submit the offer.",
        "Have your mortgage arranged before a closing date, as offers are compared in one go.",
        "Once your offer is accepted, the solicitors exchange letters called missives.",
      ],
      tip: "Because the Home Report includes a valuation, use it to judge what to offer and check your lender is happy with the figure.",
    },
    time: "Days",
    cost: "Free",
    tip: "Being chain-free is a real advantage. Sellers may accept a slightly lower offer from a buyer who can move quickly.",
    tool: { href: "/offer", label: "Plan your offer" },
    trackerIds: ["offer", "accepted"],
    question: "How much should I offer on a house?",
  },
  {
    id: "conveyancing",
    title: "Instruct a conveyancer and apply for your mortgage",
    summary: "A conveyancer or solicitor handles the legal side. At the same time, your broker submits your full mortgage application.",
    todo: [
      "Get quotes from a few conveyancers and check what's included.",
      "Complete their ID and source-of-funds checks.",
      "Submit your full mortgage application; the lender will arrange a valuation.",
      "Reply to your conveyancer's questions quickly to keep things moving.",
    ],
    time: "Weeks 1–2",
    cost: "Legal fees around £1,500–£2,500; lender fees £0–£1,500",
    tip: "Ask your conveyancer for regular updates by email. Most delays come from the chain or slow replies to enquiries.",
    trackerIds: ["conveyancer", "application"],
    question: "How do I choose a conveyancer?",
  },
  {
    id: "checks",
    title: "Survey, searches and mortgage offer",
    summary: "While the lawyers check the legal paperwork, you check the home itself and the lender finalises your mortgage.",
    todo: [
      "Book a survey: RICS Level 2 suits most homes, Level 3 is better for older or unusual properties.",
      "Your conveyancer orders searches (local authority, water and drainage, environmental) and raises enquiries.",
      "Receive your mortgage offer and note its expiry date.",
      "If the survey finds problems, get quotes and consider renegotiating the price.",
    ],
    scotland: {
      todo: [
        "The Home Report already includes a survey; you can still commission your own if you want more detail.",
        "Your solicitor checks the title and searches.",
        "Receive your mortgage offer and note its expiry date.",
        "Your solicitor negotiates the missives with the seller's solicitor.",
      ],
    },
    time: "Weeks 2–8",
    cost: "Survey £400–£1,500; searches around £300–£450",
    tip: "Read the survey yourself and call the surveyor with questions. It's the best chance to spot expensive problems before you're committed.",
    trackerIds: ["survey", "searches", "mortgage-offer", "report"],
    question: "What's the difference between a survey and a valuation?",
  },
  {
    id: "exchange",
    title: "Exchange contracts",
    summary: "Exchanging contracts makes the purchase legally binding. You pay your deposit and agree a completion date.",
    todo: [
      "Read your conveyancer's report on title and sign the contract.",
      "Transfer your deposit to your conveyancer (and your Lifetime ISA funds, if using one).",
      "Arrange buildings insurance from the day of exchange.",
      "Agree the completion date and book removals.",
    ],
    scotland: {
      summary: "In Scotland there's no 'exchange'. The deal becomes binding when the missives are concluded, which can happen soon after your offer is accepted.",
      todo: [
        "Your solicitor concludes the missives, making the deal binding.",
        "Arrange buildings insurance from the date of entry, or earlier if your lender asks.",
        "Send your deposit and any Lifetime ISA funds to your solicitor.",
        "Confirm the date of entry and book removals.",
      ],
      tip: "Don't commit to anything you can't back out of until your solicitor confirms the missives are concluded.",
    },
    time: "Usually 8–16 weeks after your offer",
    cost: "Your deposit",
    tip: "Pulling out after exchange usually means losing your deposit, so raise any doubts before you sign.",
    trackerIds: ["exchange"],
    question: "What happens if something goes wrong after exchange?",
  },
  {
    id: "complete",
    title: "Complete and move in",
    summary: "On completion day the money is sent to the seller and you get the keys. The home is yours.",
    todo: [
      "Collect the keys from the estate agent once your conveyancer confirms completion.",
      "Take meter readings and set up council tax, energy, water and broadband.",
      "Update your address with your bank, employer, GP and the DVLA.",
      "Your conveyancer files the property tax return and registers you as the owner.",
    ],
    time: "Usually 1–4 weeks after exchange",
    cost: "Stamp duty and removals",
    tip: "Keep a small fund for the first few months. Boilers and appliances have a habit of breaking just after you move in.",
    trackerIds: ["completion", "tax", "move"],
    question: "What should I do in my first week as a homeowner?",
  },
];

/** Step content adjusted for the buyer's nation. */
export function stepFor(step: GuideStep, nation: Nation) {
  const sc = nation === "scotland" ? step.scotland : undefined;
  return {
    ...step,
    summary: sc?.summary ?? step.summary,
    todo: sc?.todo ?? step.todo,
    tip: sc?.tip ?? step.tip,
    scottishVersion: !!sc,
  };
}
