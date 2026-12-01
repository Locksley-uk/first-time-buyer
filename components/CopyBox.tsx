"use client";

import { useId, useRef, useState } from "react";

/** A message the buyer can edit, with a copy button that falls back to selecting the text. */
export function CopyBox({ label, text, onChange, rows = 10 }: { label: string; text: string; onChange?: (t: string) => void; rows?: number }) {
  const id = useId();
  const ref = useRef<HTMLTextAreaElement>(null);
  const [status, setStatus] = useState("");

  async function copy() {
    try {
      await navigator.clipboard.writeText(ref.current?.value ?? text);
      setStatus("Copied. Paste it into an email to the agent.");
    } catch {
      ref.current?.focus();
      ref.current?.select();
      setStatus("Text selected. Press Ctrl+C (or Cmd+C) to copy it.");
    }
  }

  return (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      <textarea id={id} ref={ref} rows={rows} value={text} onChange={(e) => onChange?.(e.target.value)} readOnly={!onChange} />
      <div className="copy-row">
        <button type="button" className="secondary" onClick={copy}>Copy message</button>
        <span className="small" role="status" aria-live="polite">{status}</span>
      </div>
    </div>
  );
}
