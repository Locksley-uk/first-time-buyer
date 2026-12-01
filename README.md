# Keystone – first-time buyer helper (UK)

A web app that helps first-time buyers in the UK plan, save for and buy their first home, with an AI helper they can ask questions. Built from the MVP scope in [docs/PRD.md](docs/PRD.md).

## Features

- **Onboarding tour** – a 10-step guided tour on the first visit. It moves between pages, spotlights each feature and explains it in a sentence or two. Skip any time (Esc), use arrow keys to move, and restart from the Tour button in the header.
- **Guide** – a 10-step walkthrough of buying a home, from getting credit-ready to moving in. Each step has what to do, typical time and cost, a tip, a link to the right tool, a suggested question for the AI helper, and a checkbox that ticks off the matching tracker steps. Buyers in Scotland see the Scottish process (solicitor offers, Home Report, missives).
- **My plan** – income, savings, target price and deposit, with borrowing range, cash needed and time to be ready.
- **Afford** – full upfront-cost breakdown including Stamp Duty / LBTT / LTT with first-time buyer relief for each UK nation, monthly repayments and a rate-rise stress test.
- **True monthly cost & what-ifs** (on Afford) – estimated take-home pay (income tax for each UK nation, National Insurance, pension, student loan; or enter your own), the full monthly cost of owning (mortgage, council tax, energy, water, insurance, maintenance, service charge, other bills and spending), what's left over and a Comfortable / Tight / Stretched verdict. Four stress tests use the savings left after buying: rates rise by 3%, losing your job, 9 months' parental leave on statutory pay, and a £3,500 boiler replacement.
- **Save** – deposit timeline with and without a Lifetime ISA, scheme explainers, credit-readiness tips.
- **Homes** – opens a Zoopla search pre-filled with the buyer's area, bedrooms and budget, and lets them save homes they find. The buyer copies the Zoopla listing and pastes it in, and the app fills in the price, bedrooms, tenure, lease length, service charge, ground rent, EPC rating, council tax band, address and link (Claude reads it when the server is running; otherwise a built-in reader in the browser does). Nothing is fetched from Zoopla. Buyers then see the full cost of each: stamp duty, cash needed, monthly cost including leasehold charges, and warnings such as short leases, poor EPC ratings or the Lifetime ISA price cap.
- **Viewing photos** – opened from **Viewing photos** on a saved home. Buyers take photos room by room with prompts for what surveyors look at (ceiling corners, window frames, the boiler label, the fuse box, cracks, the roof). Photos are shrunk to 1568px and re-encoded, which removes location data, and stored only on the device (IndexedDB). When the server is running, the buyer can ask Claude to review photos: it returns possible issues with boxes marking them, how serious each is, why it matters, a question for the agent, the survey level that would cover it and a rough cost, plus alt text. A report collects the issues, de-duplicates the questions, suggests a survey level and sends a repair estimate to the Negotiate page. On GitHub Pages photos can be taken and kept, but AI review needs the server. Sharing with friends and family (phase 2) needs cloud storage and sign-in and isn't built yet.
- **Negotiate a price** – opened from **Plan an offer** on any saved home (or the guide's offer step). Suggests an opening offer, a price to aim for and a walk-away price from sold prices nearby, time on the market, price cuts, how busy the market is, known repairs and the buyer's budget, with the reasoning shown. Scotland gets sealed-offer guidance with the Home Report valuation. Writes the offer email to the agent from the buyer's strengths (copy button), logs offers and responses (and ticks off the tracker), and helps renegotiate after a survey with a second message. The AI helper knows the latest offer on each home.
- **Tracker** – 20-step checklist from saving to moving in.
- **Learn** – FAQ and jargon buster.
- **Ask AI** – a streaming chat helper powered by Claude. It gives plain-English general information (not regulated advice), knows the app's current tax and scheme figures, and can optionally use the user's plan figures and saved homes.

Plan data is stored only in the browser (localStorage). It is sent to the server only with an AI question, and only when "Use my plan & saved homes" is ticked.

## Run it

### On the web (GitHub Pages)

https://locksley-uk.github.io/first-time-buyer/

Every push to `main` rebuilds this site (`.github/workflows/pages.yml`, using `npm run build:pages`). GitHub Pages only serves static files, so there's no server for the Claude-powered helper: on this site the helper answers from the app's built-in guides and the buyer's own figures (`lib/offline-helper.ts`). Everything else works the same.

### In your browser (GitHub Codespaces)

[![Open in GitHub Codespaces](https://github.com/codespaces/badge.svg)](https://codespaces.new/Locksley-uk/first-time-buyer?quickstart=1)

Click the button and sign in to GitHub. The Codespace installs everything and starts the app, which opens in a new tab. You'll be asked for an `ANTHROPIC_API_KEY`: add one for the AI helper, or skip it and everything else still works.

### On your computer

```bash
npm install
cp .env.example .env.local   # then add your ANTHROPIC_API_KEY
npm run dev
```

Open http://localhost:3000. Everything except the AI helper works without an API key.

```bash
npm test          # calculator and tax-rule tests
npm run typecheck
npm run build
```

## How it fits together

| Path | What it is |
|---|---|
| `lib/rules.ts` | Every tax band, scheme limit and default figure, effective-dated. Update this after a Budget. |
| `lib/calc.ts` | Pure calculators (property tax, repayments, borrowing, upfront costs, savings timeline), tested in `lib/calc.test.ts`. |
| `lib/assistant.ts` | The AI helper's system prompt (built from `rules.ts` so the helper and calculators agree) and the optional plan context. |
| `lib/budget.ts`, `components/MonthlyCost.tsx` | Take-home pay, monthly cost of owning and the what-if scenarios. Tax, student loan and bill assumptions live in `lib/rules.ts`. |
| `lib/listing.ts`, `app/api/extract-listing/route.ts` | Reading pasted listing text: the built-in reader, and the Claude version used when the server is running (structured output, falls back to the built-in reader). |
| `lib/viewing.ts`, `lib/photo-store.ts`, `app/viewing/page.tsx`, `app/api/review-photo/route.ts` | Viewing photos: room prompts, on-device storage, the Claude photo review (image input, JSON schema, refusal fallback) and the home report. |
| `lib/negotiate.ts`, `app/offer/page.tsx` | Offer planning rules, survey renegotiation, offer history and the messages to the agent. |
| `lib/zoopla.ts`, `lib/homes.ts` | Zoopla search links and link validation; saved-home cost assessment. |
| `lib/guide.ts` | Guide content, including the Scottish versions of steps that differ. |
| `lib/tour.ts`, `components/Tour.tsx` | Tour steps (page, `data-tour` target, copy) and the tour overlay. Add a step by tagging an element with `data-tour` and adding an entry. |
| `app/api/chat/route.ts` | Server route that validates the conversation and streams Claude's reply as plain text. The API key never reaches the browser. |
| `app/*/page.tsx` | The pages. |

### AI helper details

- Model `claude-opus-5-5` with `effort: "medium"`, streamed.
- Server-side refusal fallback is on (`fallbacks: "default"`, beta `server-side-fallback-2026-07-01`). If a request is still declined, the user sees a polite message.
- The stable system prompt is marked for prompt caching; the user's plan figures go in a separate system block after it.
- Input limits: 40 messages per conversation, 4,000 characters per message.

## Zoopla

Zoopla has no public listings API, so the app links out to Zoopla's search pages instead of showing listings itself. The `price_max` and `beds_min` parameters are taken from Zoopla's public search URLs, not a documented API, so check them now and then. Saved homes only store details the buyer types in. Live listings inside the app would need a data agreement with Zoopla or a licensed provider.

## Before launch

- Check the figures in `lib/rules.ts` against GOV.UK, Revenue Scotland and the Welsh Revenue Authority.
- Have the copy and helper prompt reviewed for FCA financial-promotion and Consumer Duty compliance (see PRD §9).
- Add rate limiting and abuse protection to `/api/chat` before exposing it publicly.
