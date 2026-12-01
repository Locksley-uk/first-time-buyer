import Link from "next/link";

const GLOSSARY: [string, string][] = [
  ["Agreement in Principle (AIP)", "A lender's statement of how much it might lend you, based on a quick check. Also called a Decision in Principle (DIP) or Mortgage in Principle."],
  ["Loan to value (LTV)", "Your mortgage as a percentage of the property's value. A 10% deposit means 90% LTV. Lower LTV usually gets better rates."],
  ["Conveyancing", "The legal work of transferring ownership, done by a licensed conveyancer or solicitor."],
  ["Searches", "Checks your conveyancer orders with the council, water company and others to spot problems like planned roads or flood risk."],
  ["Exchange of contracts", "When the sale becomes legally binding in England, Wales and Northern Ireland. You pay your deposit and fix a completion date."],
  ["Completion", "The day the money reaches the seller and you get the keys."],
  ["Missives", "In Scotland, the letters between solicitors that form the binding contract."],
  ["Home Report", "In Scotland, a survey, energy report and questionnaire the seller must provide before marketing."],
  ["Freehold", "You own the building and the land it stands on, with no end date."],
  ["Leasehold", "You own the right to live in the property for a set number of years. Common for flats. Watch for short leases, ground rent and service charges."],
  ["Chain", "A line of linked sales and purchases. First-time buyers are 'chain-free' at the bottom, which sellers like."],
  ["Gazumping", "When a seller accepts a higher offer after already accepting yours (in England and Wales, before exchange)."],
  ["Fixed vs tracker", "A fixed rate stays the same for a set period. A tracker moves with the Bank of England base rate."],
  ["Early repayment charge (ERC)", "A fee for paying off or leaving your mortgage during a deal period."],
  ["RICS survey levels", "Level 1 is a basic condition report, Level 2 suits most conventional homes, Level 3 is a detailed building survey for older or unusual properties."],
];

const FAQ: [string, string][] = [
  ["How long does buying take?", "Usually 3–6 months from offer accepted to completion. Chains, leasehold enquiries and mortgage delays are the most common reasons it takes longer."],
  ["Do I need a mortgage broker?", "No, but a whole-of-market broker can compare many lenders and help with complex situations like self-employment. Check they're FCA-authorised and ask how they're paid."],
  ["What's the difference between a valuation and a survey?", "A valuation is for the lender, to check the home is worth the loan. A survey is for you, to check its condition. Always consider getting a survey."],
  ["Can I use gifted money for my deposit?", "Yes, most lenders accept gifts from family. They'll need a signed gift letter and proof of where the money came from."],
  ["When do I pay stamp duty?", "Your conveyancer usually files and pays it for you. In England and NI it's due within 14 days of completion; in Scotland and Wales, within 30 days."],
];

export default function LearnPage() {
  return (
    <>
      <h1>Learn the basics</h1>
      <p className="lede">
        Plain-English answers to the things first-time buyers ask most. Can&apos;t find yours? <Link href="/helper">Ask the AI helper</Link>.
      </p>
      <div className="grid">
        <section className="card">
          <h2>Common questions</h2>
          {FAQ.map(([q, a]) => (
            <details key={q} className="faq">
              <summary>{q}</summary>
              <p>{a}</p>
            </details>
          ))}
        </section>
        <section className="card">
          <h2>Jargon buster</h2>
          {GLOSSARY.map(([term, def]) => (
            <details key={term} className="faq">
              <summary>{term}</summary>
              <p>{def}</p>
            </details>
          ))}
        </section>
      </div>
      <p className="small" style={{ marginTop: 16 }}>
        For free, impartial guidance see <a href="https://www.moneyhelper.org.uk/en/homes" target="_blank" rel="noreferrer">MoneyHelper</a>. This app gives general information, not financial advice.
      </p>
    </>
  );
}
