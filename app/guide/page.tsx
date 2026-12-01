"use client";

import Link from "next/link";
import { useEffect, useRef } from "react";
import { GUIDE_STEPS, stepFor } from "@/lib/guide";
import { useProfile, useStored } from "@/lib/profile";
import { NATIONS } from "@/lib/rules";

export default function GuidePage() {
  const [p] = useProfile();
  const [pos, setPos, loaded] = useStored("ftb.guide", { index: 0 });
  const [done, setDone] = useStored<Record<string, boolean>>("ftb.tracker", {});
  const headingRef = useRef<HTMLHeadingElement>(null);
  const firstRender = useRef(true);

  const index = Math.min(Math.max(0, pos.index), GUIDE_STEPS.length - 1);
  const step = stepFor(GUIDE_STEPS[index], p.nation);
  const isDone = (i: number) => GUIDE_STEPS[i].trackerIds.every((id) => done[id]);
  const stepDone = isDone(index);
  const nationLabel = NATIONS.find((n) => n.id === p.nation)?.label;

  // Move focus to the new step's heading so keyboard and screen reader users follow along.
  useEffect(() => {
    if (!loaded) return;
    if (firstRender.current) { firstRender.current = false; return; }
    headingRef.current?.focus();
  }, [index, loaded]);

  const go = (i: number) => setPos({ index: Math.min(Math.max(0, i), GUIDE_STEPS.length - 1) });
  const toggleDone = () => {
    const next = { ...done };
    for (const id of step.trackerIds) next[id] = !stepDone;
    setDone(next);
  };

  return (
    <>
      <h1>Step-by-step guide</h1>
      <p className="lede">
        How buying your first home works, one step at a time. Showing the process for {nationLabel}
        {p.nation !== "scotland" ? "" : ", where buying works a little differently"}. You can change this on <Link href="/">My plan</Link>.
      </p>

      <div className="guide">
        <nav className="guide-steps card" aria-label="Guide steps" data-tour="guide-steps">
          <ol>
            {GUIDE_STEPS.map((s, i) => (
              <li key={s.id}>
                <button
                  type="button"
                  className={`guide-step${i === index ? " current" : ""}${isDone(i) ? " done" : ""}`}
                  aria-current={i === index ? "step" : undefined}
                  onClick={() => go(i)}
                >
                  <span className="guide-num" aria-hidden="true">{isDone(i) ? "✓" : i + 1}</span>
                  <span>{s.title}</span>
                  {isDone(i) && <span className="sr-only"> (done)</span>}
                </button>
              </li>
            ))}
          </ol>
        </nav>

        <article className="card guide-body" aria-live="polite">
          <div className="guide-progress">
            <span className="small">Step {index + 1} of {GUIDE_STEPS.length}</span>
            <div className="progress" aria-hidden="true">
              <div style={{ width: `${((index + 1) / GUIDE_STEPS.length) * 100}%` }} />
            </div>
          </div>

          <h2 ref={headingRef} tabIndex={-1} className="guide-title">{step.title}</h2>
          <p>{step.summary}</p>

          <div className="guide-facts">
            <div><span className="stat-label">Typical time</span><strong>{step.time}</strong></div>
            <div><span className="stat-label">Typical cost</span><strong>{step.cost}</strong></div>
          </div>

          <h3>What to do</h3>
          <ul className="guide-todo">
            {step.todo.map((t) => <li key={t}>{t}</li>)}
          </ul>

          <p className="guide-tip"><strong>Tip:</strong> {step.tip}</p>
          {step.scottishVersion && <p className="small">This step is shown as it works in Scotland.</p>}

          <div className="guide-links">
            {step.tool && <Link className="button" href={step.tool.href}>{step.tool.label}</Link>}
            <Link className="button secondary-link" href={`/helper?q=${encodeURIComponent(step.question)}`}>
              Ask the helper: “{step.question}”
            </Link>
          </div>

          <label className="check" style={{ marginTop: 16 }}>
            <input type="checkbox" checked={stepDone} onChange={toggleDone} />
            I&apos;ve done this step (ticks it off in your tracker)
          </label>

          <div className="guide-nav">
            <button type="button" className="secondary" onClick={() => go(index - 1)} disabled={index === 0}>
              ← Previous
            </button>
            {index < GUIDE_STEPS.length - 1 ? (
              <button type="button" onClick={() => go(index + 1)}>Next: {GUIDE_STEPS[index + 1].title} →</button>
            ) : (
              <Link className="button" href="/tracker">See your tracker</Link>
            )}
          </div>
        </article>
      </div>
      <p className="small" style={{ marginTop: 16 }}>
        General guidance only. Your broker, conveyancer or solicitor will advise on your situation. Free, impartial help is available from{" "}
        <a href="https://www.moneyhelper.org.uk/en/homes" target="_blank" rel="noreferrer">MoneyHelper</a>.
      </p>
    </>
  );
}
