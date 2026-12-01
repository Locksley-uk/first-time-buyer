"use client";

import { useStored } from "@/lib/profile";
import { ALL_STEPS, STAGES } from "@/lib/tracker";

export default function TrackerPage() {
  const [done, setDone] = useStored<Record<string, boolean>>("ftb.tracker", {});
  const count = ALL_STEPS.filter((s) => done[s.id]).length;
  const pct = Math.round((count / ALL_STEPS.length) * 100);
  const next = ALL_STEPS.find((s) => !done[s.id]);

  return (
    <>
      <h1>Your buying journey</h1>
      <p className="lede">
        Tick things off as you go. Most purchases take 3–6 months from offer accepted to completion.
      </p>

      <section className="card" style={{ marginBottom: 16 }} data-tour="tracker-progress">
        <div className="stat-label">{count} of {ALL_STEPS.length} steps done</div>
        <div className="progress" role="progressbar" aria-label="Buying journey" aria-valuemin={0} aria-valuemax={100} aria-valuenow={pct} aria-valuetext={`${count} of ${ALL_STEPS.length} steps done`}><div style={{ width: `${pct}%` }} /></div>
        {next && <p className="small" style={{ marginBottom: 0 }}>Next up: <strong>{next.title}</strong></p>}
      </section>

      <div className="stack">
        {STAGES.map((stage, i) => (
          <section key={stage.id} className="card" aria-labelledby={`st-${stage.id}`}>
            <h2 id={`st-${stage.id}`}>{i + 1}. {stage.title}</h2>
            <ul className="steps">
              {stage.steps.map((step) => (
                <li key={step.id} className={done[step.id] ? "done" : undefined}>
                  <input
                    type="checkbox"
                    id={step.id}
                    checked={!!done[step.id]}
                    onChange={(e) => setDone({ ...done, [step.id]: e.target.checked })}
                  />
                  <label htmlFor={step.id}>
                    <h3>
                      {step.title}
                      {step.typical && <span className="pill">{step.typical}</span>}
                    </h3>
                    <span className="small">{step.detail}</span>
                  </label>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>
    </>
  );
}
