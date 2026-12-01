"use client";

import { useEffect, useState } from "react";

/** Parse what someone typed into a money box: "£1,250.50" -> 1250.5. Empty -> 0. */
export function parseMoney(text: string): number {
  const n = Number(text.replace(/[£,\s]/g, ""));
  return Number.isFinite(n) && n >= 0 ? n : NaN;
}

/**
 * Money input. A plain text box with a numeric keypad (as GOV.UK recommends)
 * rather than type="number", which changes value on scroll, is read out as a
 * "spin button" and won't let people type £ or commas.
 */
export function MoneyField({
  id,
  label,
  value,
  onChange,
  hint,
  error,
}: {
  id: string;
  label: string;
  value: number;
  onChange: (n: number) => void;
  hint?: string;
  /** Error message shown under the field and linked to it. */
  error?: string | null;
  /** Kept for callers; text boxes don't step. */
  step?: number;
}) {
  const [text, setText] = useState(() => String(value));

  // Follow changes made elsewhere (e.g. another page or a reset) without
  // overwriting what the person is in the middle of typing.
  useEffect(() => {
    if (parseMoney(text) !== value) setText(String(value));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value]);

  const hintId = hint ? `${id}-hint` : undefined;
  const errorId = error ? `${id}-error` : undefined;
  const describedBy = [hintId, errorId].filter(Boolean).join(" ") || undefined;
  const invalid = !!error || Number.isNaN(parseMoney(text));

  return (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      {hint && <span className="hint" id={hintId}>{hint}</span>}
      {error && <span className="field-error" id={errorId}>{error}</span>}
      <div className="money-input">
        <span aria-hidden="true">£</span>
        <input
          id={id}
          type="text"
          inputMode="decimal"
          autoComplete="off"
          spellCheck={false}
          value={text}
          aria-describedby={describedBy}
          aria-invalid={invalid || undefined}
          onChange={(e) => {
            setText(e.target.value);
            const n = parseMoney(e.target.value);
            if (!Number.isNaN(n)) onChange(n);
          }}
          onBlur={() => {
            const n = parseMoney(text);
            setText(String(Number.isNaN(n) ? value : n));
          }}
        />
      </div>
      {Number.isNaN(parseMoney(text)) && !error && (
        <span className="field-error" role="alert">Enter an amount in pounds, like 1500.</span>
      )}
    </div>
  );
}
