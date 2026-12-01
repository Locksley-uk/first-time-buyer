# PRD: First-Time Buyer Companion (UK)

| | |
|---|---|
| **Status** | Draft v0.1 |
| **Date** | 1 December 2026 |
| **Owner** | Product (TBC) |
| **Working name** | *Keystone* (placeholder) |

---

## 1. Summary

Buying a first home in the UK is a long, opaque, high-stakes process that most people do once, with little guidance, while juggling a dozen parties (agents, lenders, brokers, conveyancers, surveyors, sellers). Keystone is a mobile-first app that takes a first-time buyer from "Can I afford to buy?" to "I've got the keys" — helping them **save**, **understand what they can afford**, **find and assess homes**, and **manage the buying process** through to completion.

Keystone is a guide and organiser, not a lender. Regulated activities (mortgage advice, insurance) are handled via FCA-authorised partners.

## 2. Problem

- **Affordability is unclear.** Buyers don't know their realistic budget once deposit, stamp duty, fees, and lender income multiples are combined.
- **Saving is slow and scheme rules are confusing.** Lifetime ISA limits and penalties, legacy Help to Buy ISAs, 95% LTV mortgages, Shared Ownership, and regional differences are hard to navigate.
- **The process is a black box.** After an offer is accepted, buyers typically wait 4–6 months with poor visibility; around a third of agreed sales fall through.
- **Hidden costs surprise people.** Surveys, legal fees, searches, lender fees, moving costs and leasehold charges are often discovered late.
- **Information is fragmented** across portals, lender sites, government pages and email chains.

## 3. Goals & non-goals

### Goals
1. Give every user a clear, personalised **"ready to buy" plan** (budget, deposit target, timeline).
2. Increase the share of users who reach **mortgage agreement in principle (AIP/DIP)** and then **completion**.
3. Reduce stress and surprises after offer acceptance through a **shared, tracked timeline** and **cost tracker**.
4. Be the most **trustworthy, plain-English** source of UK first-time-buyer guidance, correct for each nation.

### Non-goals (v1)
- Being a lender, estate agent, or conveyancer.
- Providing regulated mortgage advice in-app (we refer to authorised brokers).
- Property listings of our own (we link to / import from portals).
- Buy-to-let, remortgaging, or home movers (possible later).

## 4. Target users

| Persona | Description | Key needs |
|---|---|---|
| **Saver Sam** (24–30) | Renting, 1–3 years from buying, saving in a LISA or easy-access account | Savings target, scheme guidance, "how long until I can buy?" |
| **Ready Riya** (28–35) | Has deposit or close; getting serious about viewings | Accurate budget, AIP, broker match, property assessment |
| **Joint buyers Alex & Jo** | Couple or friends buying together | Shared plan, split contributions, ownership type (joint tenants vs tenants in common) |
| **Supported buyer Chris** | Relies on family gift, guarantor, or Shared Ownership | Gifted deposit rules, Shared Ownership costs and staircasing |
| **In-progress Priya** | Offer accepted, in conveyancing | Timeline visibility, document checklist, chasing the chain |

Geography: England, Wales, Scotland and Northern Ireland, with nation-specific tax and process rules (e.g. Scottish "offers over" and Home Report; LBTT in Scotland; LTT in Wales).

## 5. User journey & stages

1. **Explore** – Can I buy? What's involved?
2. **Save** – Build the deposit and credit profile.
3. **Get ready** – Budget, AIP, choose broker/conveyancer.
4. **Search & offer** – Viewings, assessment, making an offer.
5. **Buy** – Mortgage application, survey, conveyancing, exchange.
6. **Complete & move** – Completion day, moving, first-year homeowner basics.

The app's home screen adapts to the user's current stage.

## 6. Features & requirements

Priority: **P0** = MVP, **P1** = fast follow, **P2** = later.

### 6.1 Onboarding & profile (P0)
- Capture: nation, location of interest, solo/joint, income(s), employment type (employed / self-employed / contractor), savings, monthly outgoings, existing debts, target timeline.
- Minimal friction: usable with estimates; refine later.
- Optional joint-buyer invite to a shared plan.

### 6.2 Affordability & cost calculator (P0)
- Estimated borrowing range using typical lender income multiples (e.g. 4–4.5×, showing a range rather than one number) and an affordability check on outgoings.
- **Stamp duty / LBTT / LTT** calculator with first-time buyer relief per nation, kept current by a rules config (see §9). E.g. England & NI from April 2025: 0% up to £300k, 5% on £300,001–£500k, no relief above £500k.
- **Total upfront cost** estimate: deposit, tax, legal fees, searches, survey, lender/broker fees, moving costs, initial furnishing buffer.
- Monthly cost of ownership vs current rent: mortgage payment at several rates, council tax band, service charge / ground rent (leasehold), insurance, utilities.
- Stress test: payment at +2–3% rate.
- Clear "illustration only, not advice" labelling.

### 6.3 Savings plan & scheme guide (P0)
- Deposit target (5%, 10%, 15%+ LTV scenarios) and projected date based on monthly saving.
- **Lifetime ISA** guidance: £4,000/year limit, 25% government bonus, £450,000 property price cap, account open 12 months before use, 25% withdrawal charge for non-qualifying withdrawals, eligible to open aged 18–39. Warn when target homes exceed the cap.
- Legacy **Help to Buy ISA** guidance (closed to new savers; deadlines to claim).
- Scheme explainer & eligibility checker: 95% LTV mortgages (government-backed guarantee), Shared Ownership, family-assisted / guarantor mortgages, gifted deposits (gift letter), local/regional schemes. Scheme list is content-managed and date-stamped.
- P1: Open Banking connection (read-only) to track deposit savings automatically.

### 6.4 Credit readiness (P1)
- Checklist: electoral roll registration, credit file checks, reduce utilisation, avoid new credit before application, rent reporting options.
- P2: Credit score integration via a credit reference agency partner.

### 6.5 Mortgage readiness & broker referral (P0)
- Document checklist: ID, proof of address, 3 months payslips, P60, 2–3 years SA302s/tax year overviews for self-employed, bank statements, deposit source evidence.
- Secure document vault to collect these once and share with broker/conveyancer (with user consent).
- Referral to a panel of FCA-authorised whole-of-market brokers; user chooses. Disclose any commission received.
- Track AIP/DIP status and expiry date.

### 6.6 Property search companion (P1)
- Save listings via share-sheet / URL from major portals.
- Per-property scorecard: price vs budget, total upfront cost, monthly cost, tenure (freehold/leasehold, lease length, ground rent, service charge), EPC rating, council tax band, flood risk, commute time, broadband.
- Viewing checklist (structured notes, photos, red flags: damp, roof, electrics, cladding/EWS1 for flats).
- Leasehold warnings, e.g. short leases (< 90 years) and escalating ground rent.

### 6.7 Offer helper (P1)
- Guidance on making an offer, what agents will ask (AIP, proof of deposit, chain status), and how to strengthen a first-time buyer's position (chain-free).
- Scotland: "offers over" / closing date guidance and Home Report explainer.
- Record offers, counter-offers and acceptance.

### 6.8 Purchase tracker (P0)
- Stage-by-stage timeline from offer accepted → completion, with typical durations:
  memorandum of sale → conveyancer instructed → ID/AML & funds checks → mortgage application → valuation → survey → searches → enquiries → mortgage offer → report on title → exchange → completion.
- Task list per stage with due dates and reminders.
- Contacts hub (agent, broker, conveyancer, lender, surveyor) with one-tap email/call and chase templates.
- Survey guidance: RICS Home Survey Level 1/2/3 and when each is appropriate.
- P1: Invite conveyancer/broker as read-only/update collaborators; P2: API integrations with conveyancing case-management systems for live status.

### 6.9 Cost & budget tracker (P0)
- Planned vs actual costs, reconciled against the estimate in §6.2.
- Reminder of payment timing (e.g. survey upfront, deposit at exchange, tax due within 14 days of completion in England/NI).

### 6.10 Learn hub (P0)
- Short, plain-English articles and a glossary (AIP, LTV, exchange, completion, gazumping, leasehold, chain, searches, SDLT…).
- Content tagged by stage and nation; every page shows a "last reviewed" date and sources (GOV.UK, MoneyHelper, FCA).

### 6.11 Notifications (P0)
- Stage-based nudges, task due dates, AIP expiry, mortgage offer expiry, LISA annual deadline (5 April), rules changes affecting the user.

### 6.12 AI assistant (P2)
- Conversational Q&A grounded only in Keystone's reviewed content and the user's own plan; refuses to give personalised regulated advice and hands off to a broker.

## 7. Key user stories (MVP)

- As a saver, I want to know how much deposit I need and when I'll reach it, so I can plan.
- As a buyer, I want to see the *total* upfront cost of a £280k flat in Manchester, so I'm not surprised.
- As a joint buyer, I want a shared plan with my partner so we both see the same numbers.
- As a buyer with a LISA, I want to be warned if a property is over £450k, so I don't lose 25%.
- As a buyer in conveyancing, I want to see what stage I'm at and what's blocking progress, so I can chase the right person.
- As a self-employed buyer, I want to know exactly which documents a lender will need.

## 8. Success metrics

| Type | Metric | Target (12 months post-launch) |
|---|---|---|
| North star | Users reaching completion via the app | Tracked; baseline in first 6 months |
| Activation | Onboarding complete + budget generated | ≥ 60% of sign-ups |
| Engagement | Weekly active users in "Buy" stage | ≥ 70% |
| Conversion | Ready-stage users submitting broker referral | ≥ 25% |
| Outcome | Fall-through rate of tracked purchases vs industry average | Lower than industry baseline |
| Trust | App store rating / NPS | ≥ 4.6 / ≥ 50 |
| Quality | Calculator accuracy vs rules (automated tests) | 100% of test cases |

## 9. Non-functional requirements

- **Accuracy & rules engine:** all tax bands, scheme limits and dates live in a versioned, effective-dated rules config per nation, reviewed on each fiscal event (Budget, Spring Statement) and with a named content owner. Calculations show which rule version was used.
- **Regulatory:** no regulated mortgage advice in-app; financial promotions reviewed for FCA compliance (Consumer Duty, clear/fair/not misleading); broker partners FCA-authorised; commission disclosed. Seek legal advice on whether an appointed-representative arrangement is needed.
- **Privacy & security:** UK GDPR compliant; data stored in UK/EU; encryption at rest and in transit; documents vault with explicit, revocable sharing; MFA; DPIA before launch. Open Banking via an FCA-authorised AISP.
- **Accessibility:** WCAG 2.2 AA; plain English (reading age ~11–12); supports dynamic text sizes and screen readers.
- **Platforms:** iOS and Android (native or cross-platform), plus responsive web for joint buyers and desktop document upload.
- **Performance:** calculators respond < 200 ms; app usable offline for checklists and notes.

## 10. Business model (options to validate)

1. **Referral fees** from brokers, conveyancers, surveyors and removals (disclosed, panel chosen on quality, not just fee).
2. **Freemium**: core free; premium for document vault sharing, advanced tracker, collaborator access.
3. **B2B2C**: white-label for housing associations, employers, or developers.

Guardrail: monetisation must never bias recommendations; Consumer Duty fair-value assessment required.

## 11. Dependencies & partners

- FCA-authorised mortgage broker panel
- Conveyancer panel (CQS-accredited / SRA-regulated)
- RICS surveyor partners
- Open Banking AISP
- Property data: EPC register, HM Land Registry, flood risk (Environment Agency / SEPA / NRW), council tax (VOA), postcode & commute APIs
- Property portals (share-sheet / URL import; partnerships where possible)

## 12. Risks & mitigations

| Risk | Mitigation |
|---|---|
| Rules change (stamp duty, LISA, schemes) makes content wrong | Effective-dated rules engine, fiscal-event review process, "last reviewed" dates |
| Straying into regulated advice | Legal review of copy & flows, clear disclaimers, broker handoff, AI guardrails |
| Low trust with sensitive financial data | Transparent privacy, minimal data collection, UK hosting, security certification |
| Partner incentives bias users | Disclosed commissions, quality-based panel, user choice |
| Process differs by nation | Nation-aware content and calculators from day one; Scotland flows tested separately |
| Long user lifecycle (years) → churn | Savings tracking and milestone nudges keep savers engaged |

## 13. Release plan

| Phase | Scope |
|---|---|
| **Alpha** (internal) | Onboarding, affordability & tax calculators (England first), learn hub |
| **MVP / Beta** | All P0 features, all four nations, broker referral with one partner, purchase tracker, cost tracker |
| **v1.1** | Property companion, offer helper, Open Banking savings tracking, credit readiness, collaborator invites |
| **v2** | Conveyancing integrations, credit score, AI assistant, B2B white-label |

## 14. Open questions

1. Native vs cross-platform (React Native / Flutter)?
2. Do we pursue an appointed-representative arrangement or stay purely referral?
3. Which broker and conveyancer partners for launch, and on what terms?
4. How far to support Shared Ownership (resales, staircasing calculators) in MVP?
5. Should the purchase tracker serve home movers later (chain management)?
6. Launch region: UK-wide from day one, or England first with nations following quickly?

---

*Figures and scheme rules referenced here reflect our understanding as of December 2026 and must be verified against GOV.UK and HMRC/Revenue Scotland/Welsh Revenue Authority guidance before build.*
