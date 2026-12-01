"use client";

import { useEffect, useRef, useState, type FormEvent, type KeyboardEvent } from "react";
import { Markdown } from "@/components/Markdown";
import { offlineAnswer } from "@/lib/offline-helper";
import type { SavedHome } from "@/lib/homes";
import { latestOffer, type OfferRecord } from "@/lib/negotiate";
import { useProfile, useStored } from "@/lib/profile";
import { LENDING } from "@/lib/rules";

/** Set for the GitHub Pages build, which has no server for the Claude-powered helper. */
const STATIC_SITE = process.env.NEXT_PUBLIC_STATIC_SITE === "1";

/** Formatting marks removed, so screen readers don't read out asterisks or link addresses. */
function spoken(text: string): string {
  return text
    .replace(/\*\*(.+?)\*\*/g, "$1")
    .replace(/\[([^\]]+)\]\((https?:[^)]+)\)/g, "$1")
    .replace(/^#{1,6}\s+/gm, "")
    .replace(/^\s*([-*•]|\d+[.)])\s+/gm, "")
    .replace(/\n{2,}/g, "\n");
}

interface Turn {
  role: "user" | "assistant";
  content: string;
}

const SUGGESTIONS = [
  "How much stamp duty will I pay as a first-time buyer?",
  "What's the difference between a survey and a valuation?",
  "Is a Lifetime ISA worth it for me?",
  "What happens between offer accepted and getting the keys?",
  "Should I worry about buying a leasehold flat?",
  "What documents will a lender ask for?",
  "Compare the homes I've saved",
  "How do I negotiate on price?",
];

export default function HelperPage() {
  const [profile] = useProfile();
  const [settings, setSettings] = useStored("ftb.helper", { sharePlan: true });
  const [saved] = useStored<{ items: SavedHome[] }>("ftb.homes", { items: [] });
  const [offers] = useStored<Record<string, { log?: OfferRecord[] }>>("ftb.offers", {});
  const withOffers = (homes: SavedHome[]) =>
    homes.map((h) => {
      const last = latestOffer(offers[h.id]?.log ?? []);
      return last ? { ...h, lastOffer: { amount: last.amount, status: last.status } } : h;
    });
  const [mortgage] = useStored("ftb.mortgage", { ratePct: LENDING.defaultRate * 100, termYears: LENDING.defaultTermYears });
  const [turns, setTurns] = useState<Turn[]>([]);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  // Screen readers hear each reply once, when it has finished arriving.
  const [announcement, setAnnouncement] = useState("");
  const logRef = useRef<HTMLDivElement>(null);
  const abortRef = useRef<AbortController | null>(null);

  useEffect(() => {
    logRef.current?.scrollTo({ top: logRef.current.scrollHeight });
  }, [turns]);

  // Questions linked from the guide arrive as ?q=… and are put in the box, ready to send.
  useEffect(() => {
    const q = new URLSearchParams(window.location.search).get("q");
    if (q) {
      setInput(q.slice(0, 4000));
      document.getElementById("q")?.focus();
    }
  }, []);

  async function send(question: string) {
    const text = question.trim();
    if (!text || busy) return;
    setError(null);
    setInput("");
    const history: Turn[] = [...turns, { role: "user", content: text }];
    setTurns([...history, { role: "assistant", content: "" }]);
    setBusy(true);
    setAnnouncement("The helper is writing a reply.");

    const controller = new AbortController();
    abortRef.current = controller;
    try {
      if (STATIC_SITE) {
        // No server here: answer from the app's own guides, typed out like a reply.
        const full = offlineAnswer(text, {
          profile: settings.sharePlan ? profile : null,
          homes: settings.sharePlan ? withOffers(saved.items) : [],
          mortgage,
        });
        await new Promise((r) => setTimeout(r, 300));
        for (let i = 0; i < full.length; i += 8) {
          if (controller.signal.aborted) throw new DOMException("Aborted", "AbortError");
          setTurns([...history, { role: "assistant", content: full.slice(0, i + 8) }]);
          await new Promise((r) => setTimeout(r, 12));
        }
        setAnnouncement(`The helper replied: ${spoken(full)}`);
        return;
      }
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          messages: history,
          profile: settings.sharePlan ? profile : null,
          homes: settings.sharePlan ? withOffers(saved.items).slice(0, 10) : [],
          mortgage,
        }),
        signal: controller.signal,
      });
      if (!res.ok || !res.body) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.error ?? `Request failed (${res.status})`);
      }
      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let answer = "";
      for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        answer += decoder.decode(value, { stream: true });
        setTurns([...history, { role: "assistant", content: answer }]);
      }
      if (!answer.trim()) throw new Error("The helper didn't reply. Please try again.");
      setAnnouncement(`The helper replied: ${spoken(answer)}`);
    } catch (e) {
      if ((e as Error).name === "AbortError") {
        // Keep a partial answer; drop the unanswered question if nothing arrived.
        setTurns((t) => (t.length === 0 || t[t.length - 1]?.content ? t : t.slice(0, -2)));
        setAnnouncement("Stopped.");
      } else {
        setError((e as Error).message);
        setTurns(history.slice(0, -1));
        setInput(text);
      }
    } finally {
      setBusy(false);
      abortRef.current = null;
    }
  }

  function onSubmit(e: FormEvent) {
    e.preventDefault();
    send(input);
  }

  function onKeyDown(e: KeyboardEvent<HTMLTextAreaElement>) {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      send(input);
    }
  }

  return (
    <div className="chat">
      <div className="chat-tools">
        <h1 style={{ margin: 0 }}>Ask the helper</h1>
        <div style={{ display: "flex", gap: 12, alignItems: "center", flexWrap: "wrap" }}>
          <label className="check" style={{ margin: 0 }}>
            <input
              type="checkbox"
              checked={settings.sharePlan}
              onChange={(e) => setSettings({ ...settings, sharePlan: e.target.checked })}
            />
            Use my plan &amp; saved homes
          </label>
          {turns.length > 0 && (
            <button className="secondary" onClick={() => { abortRef.current?.abort(); setTurns([]); setError(null); }}>
              New chat
            </button>
          )}
        </div>
      </div>

      {STATIC_SITE && (
        <p className="preview-banner">
          On this website the helper answers from Keystone&apos;s built-in guides and your plan. When the app runs with its server, Claude answers any question.
        </p>
      )}
      <div className="sr-only" aria-live="polite" aria-atomic="true">{announcement}</div>
      <div className="chat-log" ref={logRef} aria-busy={busy} aria-label="Conversation" role="region">
        {turns.length === 0 && (
          <div className="stack">
            <p className="lede" style={{ margin: 0 }}>
              Ask anything about buying your first home in the UK. The helper explains things in plain English. It gives general information, not financial or legal advice.
            </p>
            <div className="suggestions">
              {SUGGESTIONS.map((s) => (
                <button key={s} onClick={() => send(s)}>{s}</button>
              ))}
            </div>
          </div>
        )}
        {turns.map((t, i) =>
          t.role === "user" ? (
            <div key={i} className="msg user">{t.content}</div>
          ) : (
            <div key={i} className="msg assistant">
              {t.content ? <Markdown text={t.content} /> : <span className="typing">Thinking…</span>}
            </div>
          ),
        )}
        {error && <p className="note" role="alert">{error}</p>}
      </div>

      <form className="chat-form" onSubmit={onSubmit} data-tour="helper-input">
        <label htmlFor="q" className="sr-only" style={{ position: "absolute", left: -9999 }}>Your question</label>
        <textarea
          id="q"
          rows={1}
          maxLength={4000}
          placeholder="Ask a question…"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={onKeyDown}
        />
        {busy ? (
          <button type="button" className="secondary" onClick={() => abortRef.current?.abort()}>Stop</button>
        ) : (
          <button type="submit" disabled={!input.trim()}>Send</button>
        )}
      </form>
      <p className="small" style={{ margin: "6px 0 0" }}>
        Answers are AI-generated and can be wrong. Check important figures on GOV.UK or with an FCA-authorised broker or your conveyancer.
      </p>
    </div>
  );
}
