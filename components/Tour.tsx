"use client";

import { usePathname, useRouter } from "next/navigation";
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { samePath } from "@/lib/paths";
import { TOUR_DONE_KEY, TOUR_START_EVENT, TOUR_STEPS } from "@/lib/tour";

const PAD = 8; // spotlight padding around the target
const GAP = 12; // gap between target and card
const CARD_WIDTH = 360;

interface Rect { top: number; left: number; width: number; height: number }

function readDone(): boolean {
  try { return localStorage.getItem(TOUR_DONE_KEY) === "1"; } catch { return true; }
}
function writeDone() {
  try { localStorage.setItem(TOUR_DONE_KEY, "1"); } catch { /* ignore */ }
}

/** Button for the header that (re)starts the tour. */
export function TourButton() {
  return (
    <button type="button" className="tour-trigger" onClick={() => window.dispatchEvent(new Event(TOUR_START_EVENT))}>
      Tour
    </button>
  );
}

export function Tour() {
  const router = useRouter();
  const path = usePathname();
  const [index, setIndex] = useState<number | null>(null);
  const [rect, setRect] = useState<Rect | null>(null);
  const [missing, setMissing] = useState(false);
  const [cardPos, setCardPos] = useState<{ top: number; left: number; docked: boolean } | null>(null);
  const cardRef = useRef<HTMLDivElement>(null);
  const returnFocus = useRef<Element | null>(null);

  const step = index === null ? null : TOUR_STEPS[index];

  const start = useCallback(() => {
    returnFocus.current = document.activeElement;
    setIndex(0);
  }, []);

  const finish = useCallback(() => {
    writeDone();
    setIndex(null);
    setRect(null);
    (returnFocus.current as HTMLElement | null)?.focus?.();
  }, []);

  // Auto-start on the first visit; listen for restarts from the Tour button.
  useEffect(() => {
    if (!readDone()) start();
    window.addEventListener(TOUR_START_EVENT, start);
    return () => window.removeEventListener(TOUR_START_EVENT, start);
  }, [start]);

  // Go to the step's page.
  useEffect(() => {
    if (step && !samePath(path, step.path)) router.push(step.path);
  }, [step, path, router]);

  // Find the target once its page has rendered, scroll it into view, and track its position.
  useEffect(() => {
    if (!step) return;
    setRect(null);
    setMissing(false);
    if (!step.target || !samePath(path, step.path)) return;

    let frame = 0;
    let tries = 0;
    let el: HTMLElement | null = null;

    const measure = () => {
      if (!el) return;
      const r = el.getBoundingClientRect();
      setRect({ top: r.top - PAD, left: r.left - PAD, width: r.width + PAD * 2, height: r.height + PAD * 2 });
    };
    const find = () => {
      el = document.querySelector<HTMLElement>(`[data-tour="${step.target}"]`);
      if (el) {
        const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
        const r = el.getBoundingClientRect();
        // Centre short targets; show tall ones from their top so the heading is visible.
        const offset = r.height > window.innerHeight - 160 ? 80 : (window.innerHeight - r.height) / 2;
        window.scrollTo({ top: Math.max(0, window.scrollY + r.top - offset), behavior: reduce ? "auto" : "smooth" });
        measure();
      } else if (tries++ < 120) {
        frame = requestAnimationFrame(find);
      } else {
        setMissing(true); // target not on the page: show the card centred instead
      }
    };
    find();
    window.addEventListener("resize", measure);
    window.addEventListener("scroll", measure, true);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("resize", measure);
      window.removeEventListener("scroll", measure, true);
    };
  }, [step, path]);

  // Place the card next to the target: below, above, right, left, or docked at the bottom.
  useLayoutEffect(() => {
    const card = cardRef.current;
    if (!step || !card) return;
    if (!rect) { setCardPos(null); return; }
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const cw = Math.min(CARD_WIDTH, vw - 32);
    // Measure at the width the card will have when placed, not its current (maybe docked) width.
    const prevClass = card.className;
    const prevWidth = card.style.width;
    card.className = "tour-card";
    card.style.width = `${cw}px`;
    const ch = card.offsetHeight;
    card.className = prevClass;
    card.style.width = prevWidth;

    const clampLeft = (l: number) => Math.min(Math.max(16, l), vw - cw - 16);
    const clampTop = (t: number) => Math.min(Math.max(16, t), vh - ch - 16);
    const right = rect.left + rect.width;
    const bottom = rect.top + rect.height;
    if (bottom + GAP + ch <= vh - 16) setCardPos({ top: bottom + GAP, left: clampLeft(rect.left), docked: false });
    else if (rect.top - GAP - ch >= 16) setCardPos({ top: rect.top - GAP - ch, left: clampLeft(rect.left), docked: false });
    else if (right + GAP + cw <= vw - 16) setCardPos({ top: clampTop(rect.top), left: right + GAP, docked: false });
    else if (rect.left - GAP - cw >= 16) setCardPos({ top: clampTop(rect.top), left: rect.left - GAP - cw, docked: false });
    else setCardPos({ top: 0, left: 0, docked: true });
  }, [rect, step]);

  // While the tour is open, hide the page behind it from keyboard and screen readers.
  useEffect(() => {
    const shell = document.querySelector<HTMLElement>(".shell");
    if (!shell || index === null) return;
    shell.inert = true;
    return () => { shell.inert = false; };
  }, [index]);

  // Move focus into the card once it's visible (after any page change and scroll).
  const ready = index !== null && (!step?.target || missing || rect !== null);
  useEffect(() => {
    if (!ready) return;
    const card = cardRef.current;
    if (card && !card.contains(document.activeElement)) card.focus({ preventScroll: true });
  }, [ready, index]);

  // Keyboard: Esc to close, arrows to move. Move focus into the card on each step.
  useEffect(() => {
    if (index === null) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") finish();
      else if (e.key === "ArrowRight") setIndex((i) => (i === null ? i : Math.min(i + 1, TOUR_STEPS.length - 1)));
      else if (e.key === "ArrowLeft") setIndex((i) => (i === null ? i : Math.max(i - 1, 0)));
      else if (e.key === "Tab" && cardRef.current) {
        // Keep focus inside the card while the tour is open.
        const items = cardRef.current.querySelectorAll<HTMLElement>("button");
        if (!items.length) return;
        const first = items[0];
        const last = items[items.length - 1];
        if (e.shiftKey && (document.activeElement === first || document.activeElement === cardRef.current)) { e.preventDefault(); last.focus(); }
        else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [index, finish]);

  if (index === null || !step) return null;

  const isLast = index === TOUR_STEPS.length - 1;
  const centred = !step.target || missing;
  const waitingForTarget = !centred && !rect;
  const cardStyle: React.CSSProperties = centred
    ? {}
    : cardPos && !cardPos.docked
      ? { top: cardPos.top, left: cardPos.left, width: `min(${CARD_WIDTH}px, calc(100vw - 32px))` }
      : {};
  const cardClass = `tour-card${centred ? " centred" : cardPos?.docked || !cardPos ? " docked" : ""}`;

  return (
    <div className="tour-root">
      {rect ? (
        <div className="tour-spotlight" style={{ top: rect.top, left: rect.left, width: rect.width, height: rect.height }} />
      ) : (
        <div className="tour-backdrop" />
      )}
      {/* Clicks outside the card are absorbed so the page doesn't change under the tour. */}
      <div className="tour-blocker" aria-hidden="true" />
      <div
        ref={cardRef}
        className={cardClass}
        style={{ ...cardStyle, visibility: waitingForTarget ? "hidden" : "visible" }}
        role="dialog"
        aria-modal="true"
        aria-labelledby="tour-title"
        aria-describedby="tour-body"
        tabIndex={-1}
      >
        <div className="tour-meta">
          <span>{index + 1} of {TOUR_STEPS.length}</span>
          <button type="button" className="tour-skip" onClick={finish}>{isLast ? "Close" : "Skip tour"}</button>
        </div>
        <h2 id="tour-title">{step.title}</h2>
        <p id="tour-body">{step.body}</p>
        <div className="tour-dots" aria-hidden="true">
          {TOUR_STEPS.map((_, i) => <span key={i} className={i === index ? "on" : undefined} />)}
        </div>
        <div className="tour-actions">
          {index > 0 && (
            <button type="button" className="secondary" onClick={() => setIndex(index - 1)}>Back</button>
          )}
          <button type="button" onClick={() => (isLast ? finish() : setIndex(index + 1))}>
            {index === 0 ? "Show me around" : isLast ? "Get started" : "Next"}
          </button>
        </div>
      </div>
    </div>
  );
}
