export interface TourStep {
  /** Page the step lives on. */
  path: string;
  /** Value of the data-tour attribute to spotlight. Omit for a centred card. */
  target?: string;
  title: string;
  body: string;
}

export const TOUR_STEPS: TourStep[] = [
  {
    path: "/",
    title: "Welcome to Keystone",
    body: "Buying your first home is a big step. Keystone helps you work out what you can afford, save your deposit, find homes and keep track of the buying process. This quick tour takes about a minute.",
  },
  {
    path: "/guide",
    target: "guide-steps",
    title: "Follow the step-by-step guide",
    body: "New to all this? The guide walks you through buying a home from start to finish, with what to do, typical costs and times at each step.",
  },
  {
    path: "/",
    target: "plan-form",
    title: "Start with your plan",
    body: "Add your income, savings and the price you're aiming for. Rough numbers are fine, and everything stays on this device.",
  },
  {
    path: "/",
    target: "plan-summary",
    title: "See where you stand",
    body: "Your plan updates as you type: roughly how much you could borrow, the cash you'll need, and when you could be ready.",
  },
  {
    path: "/afford",
    target: "afford-costs",
    title: "Know the full cost",
    body: "There's more to pay than the deposit. See stamp duty (with first-time buyer relief), legal fees, surveys and more, plus your monthly repayments.",
  },
  {
    path: "/afford",
    target: "afford-monthly",
    title: "Check you can really afford it",
    body: "See your true monthly cost, including bills and repairs, against your take-home pay. Then test what happens if rates rise, you lose your job or the boiler breaks.",
  },
  {
    path: "/save",
    target: "save-timeline",
    title: "Plan your saving",
    body: "Slide your monthly saving to see your ready-by date, and how much faster a Lifetime ISA could get you there.",
  },
  {
    path: "/homes",
    target: "homes-search",
    title: "Search Zoopla within budget",
    body: "We fill in a Zoopla search with your area, bedrooms and the price your plan supports. It opens in a new tab.",
  },
  {
    path: "/homes",
    target: "homes-save",
    title: "Save and compare homes",
    body: "Found one you like? Copy the Zoopla listing and paste it in. We'll fill in the details and show what it would really cost, with warnings like short leases.",
  },
  {
    path: "/tracker",
    target: "tracker-progress",
    title: "Track every step",
    body: "From getting a mortgage in principle to collecting the keys, tick off each step and always know what's next.",
  },
  {
    path: "/helper",
    target: "helper-input",
    title: "Ask the helper anything",
    body: "Stuck on jargon or not sure what happens next? Ask our AI helper in plain English. It can use your plan and saved homes if you let it.",
  },
  {
    path: "/",
    title: "You're all set",
    body: "Start by filling in your plan. Open the Guide any time for the full process, or take this tour again from the Tour button at the top.",
  },
];

export const TOUR_DONE_KEY = "ftb.tourDone";
export const TOUR_START_EVENT = "ftb:start-tour";
