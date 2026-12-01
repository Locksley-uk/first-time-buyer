export interface Step {
  id: string;
  title: string;
  detail: string;
  typical?: string;
}

export interface Stage {
  id: string;
  title: string;
  steps: Step[];
}

export const STAGES: Stage[] = [
  {
    id: "save",
    title: "Save & prepare",
    steps: [
      { id: "electoral", title: "Register on the electoral roll", detail: "Lenders use it to confirm your address." },
      { id: "credit", title: "Check your credit file", detail: "Free reports from Experian, Equifax and TransUnion. Fix errors early." },
      { id: "lisa", title: "Consider a Lifetime ISA", detail: "25% bonus on up to £4,000 a year. Must be open 12 months before use; property cap £450,000." },
      { id: "budget", title: "Work out your budget", detail: "Use the affordability calculator, including tax and fees." },
    ],
  },
  {
    id: "ready",
    title: "Get mortgage-ready",
    steps: [
      { id: "docs", title: "Gather documents", detail: "Photo ID, proof of address, 3 months' payslips, P60, 3–6 months' bank statements. Self-employed: 2–3 years' SA302s or tax year overviews." },
      { id: "broker", title: "Speak to a mortgage broker", detail: "A whole-of-market, FCA-authorised broker can compare lenders for you." },
      { id: "aip", title: "Get an Agreement in Principle", detail: "Shows sellers and agents what you can borrow. Usually valid 30–90 days.", typical: "1–2 days" },
    ],
  },
  {
    id: "search",
    title: "Find a home & offer",
    steps: [
      { id: "view", title: "View properties", detail: "Check for damp, roof condition, windows, boiler age, and for flats the lease and service charge." },
      { id: "offer", title: "Make an offer", detail: "Have your AIP and proof of deposit ready. In Scotland, offers are usually made through a solicitor, often by a closing date." },
      { id: "accepted", title: "Offer accepted", detail: "The agent issues a memorandum of sale to both sides' conveyancers." },
    ],
  },
  {
    id: "buy",
    title: "Conveyancing & mortgage",
    steps: [
      { id: "conveyancer", title: "Instruct a conveyancer or solicitor", detail: "They will run ID and source-of-funds checks.", typical: "Week 1" },
      { id: "application", title: "Submit full mortgage application", detail: "Your broker submits it; the lender orders a valuation.", typical: "Weeks 1–2" },
      { id: "survey", title: "Book a survey", detail: "RICS Level 1 (condition), Level 2 (most homes) or Level 3 (older or unusual). In Scotland the seller provides a Home Report.", typical: "Weeks 2–4" },
      { id: "searches", title: "Searches & enquiries", detail: "Local authority, water/drainage and environmental searches; questions to the seller's side.", typical: "Weeks 2–8" },
      { id: "mortgage-offer", title: "Receive mortgage offer", detail: "Check the expiry date, usually 3–6 months.", typical: "Weeks 2–6" },
      { id: "report", title: "Review report on title & sign contract", detail: "Read it carefully; ask about anything unclear, especially leasehold terms." },
    ],
  },
  {
    id: "complete",
    title: "Exchange & complete",
    steps: [
      { id: "exchange", title: "Exchange contracts", detail: "Now legally binding (England, Wales & NI). Deposit transferred. Arrange buildings insurance from exchange.", typical: "Weeks 8–16" },
      { id: "completion", title: "Completion day", detail: "Money transfers to the seller; you collect the keys. Usually 1–4 weeks after exchange." },
      { id: "tax", title: "Property tax return filed", detail: "Your conveyancer files SDLT within 14 days (LBTT/LTT within 30 days)." },
      { id: "move", title: "Move in & settle", detail: "Update your address, set up council tax, utilities and broadband, and take meter readings." },
    ],
  },
];

export const ALL_STEPS = STAGES.flatMap((s) => s.steps);
