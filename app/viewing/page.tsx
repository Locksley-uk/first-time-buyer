"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { CopyBox } from "@/components/CopyBox";
import { gbp } from "@/lib/calc";
import type { SavedHome } from "@/lib/homes";
import { newNegotiation, type Negotiation } from "@/lib/negotiate";
import { blobToBase64, deleteAlbum, deletePhoto, listPhotos, preparePhoto, putPhoto, type StoredPhoto } from "@/lib/photo-store";
import { useStored } from "@/lib/profile";
import { homeReport, LEVELS, repairsEstimate, ROOMS, type PhotoReview } from "@/lib/viewing";

/** Set for the GitHub Pages build, which has no server for AI reviews. */
const STATIC_SITE = process.env.NEXT_PUBLIC_STATIC_SITE === "1";
const roomLabel = (id: string) => ROOMS.find((r) => r.id === id)?.label ?? "Other";

function topLevel(review: PhotoReview | null) {
  if (!review || !review.findings.length) return null;
  return review.findings.reduce((a, f) => (LEVELS[f.level].rank > LEVELS[a].rank ? f.level : a), review.findings[0].level);
}

export default function ViewingPage() {
  const [saved] = useStored<{ items: SavedHome[] }>("ftb.homes", { items: [] });
  const [offers, setOffers] = useStored<Record<string, Negotiation>>("ftb.offers", {});
  const [consent, setConsent] = useStored("ftb.viewingConsent", { seen: false });
  const [homeId, setHomeId] = useState<string | null>(null);
  const [room, setRoom] = useState("outside");
  const [photos, setPhotos] = useState<StoredPhoto[]>([]);
  const [urls, setUrls] = useState<Record<string, { thumb: string; image: string }>>({});
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [openId, setOpenId] = useState<string | null>(null);
  const [showBoxes, setShowBoxes] = useState(true);
  const [confirmDelete, setConfirmDelete] = useState<"photo" | "album" | null>(null);
  const [repairsSent, setRepairsSent] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  const pendingPrompt = useRef("");
  const dialogRef = useRef<HTMLDialogElement>(null);

  // ?home=<id> from a saved home's "Viewing photos" link; otherwise the first saved home.
  useEffect(() => {
    const id = new URLSearchParams(window.location.search).get("home");
    setHomeId((cur) => cur ?? id ?? null);
  }, []);
  useEffect(() => {
    if (!homeId && saved.items.length) setHomeId(saved.items[0].id);
  }, [homeId, saved.items]);

  const home = saved.items.find((h) => h.id === homeId) ?? null;

  const reload = useCallback(async () => {
    if (!home) { setPhotos([]); return; }
    try {
      setPhotos(await listPhotos(home.id));
    } catch (e) {
      setError((e as Error).message);
    }
  }, [home]);
  useEffect(() => { reload(); }, [reload]);

  // Object URLs for display, released when photos change.
  useEffect(() => {
    const next: Record<string, { thumb: string; image: string }> = {};
    for (const p of photos) next[p.id] = { thumb: URL.createObjectURL(p.thumb), image: URL.createObjectURL(p.image) };
    setUrls(next);
    return () => Object.values(next).forEach((u) => { URL.revokeObjectURL(u.thumb); URL.revokeObjectURL(u.image); });
  }, [photos]);

  const open = photos.find((p) => p.id === openId) ?? null;
  useEffect(() => {
    const d = dialogRef.current;
    if (!d) return;
    if (open && !d.open) d.showModal();
    if (!open && d.open) d.close();
  }, [open]);

  const report = useMemo(() => homeReport(photos, roomLabel), [photos]);
  const unreviewed = photos.filter((p) => !p.review);
  const currentRoom = ROOMS.find((r) => r.id === room)!;

  function takePhoto(prompt: string) {
    pendingPrompt.current = prompt;
    fileRef.current?.click();
  }

  async function onFiles(files: FileList | null) {
    if (!home || !files?.length) return;
    setError(null);
    const list = Array.from(files).slice(0, 20);
    for (const [i, file] of list.entries()) {
      setBusy(`Saving photo ${i + 1} of ${list.length}…`);
      try {
        const prepared = await preparePhoto(file);
        await putPhoto({
          id: `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 7)}`,
          homeId: home.id,
          room,
          prompt: pendingPrompt.current,
          note: "",
          createdAt: new Date().toISOString(),
          review: null,
          ...prepared,
        });
      } catch (e) {
        setError((e as Error).message);
      }
    }
    pendingPrompt.current = "";
    if (fileRef.current) fileRef.current.value = "";
    setBusy(null);
    await reload();
  }

  async function save(p: StoredPhoto) {
    await putPhoto(p);
    setPhotos((list) => list.map((x) => (x.id === p.id ? p : x)));
  }

  async function review(p: StoredPhoto): Promise<boolean> {
    const homeText = home ? `${home.name}; ${home.tenure.replace(/-/g, " ")}${home.epc ? `; EPC ${home.epc}` : ""}` : "";
    const res = await fetch("/api/review-photo", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ image: await blobToBase64(p.image), room: p.room, prompt: p.prompt, note: p.note, home: homeText }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok || !data.review) throw new Error(data.error ?? "The photo review didn't work. Please try again.");
    await save({ ...p, review: data.review as PhotoReview });
    return true;
  }

  async function reviewMany(list: StoredPhoto[]) {
    setError(null);
    for (const [i, p] of list.entries()) {
      setBusy(list.length > 1 ? `Reviewing photo ${i + 1} of ${list.length}…` : "Reviewing photo…");
      try {
        await review(p);
      } catch (e) {
        setError((e as Error).message);
        break;
      }
    }
    setBusy(null);
  }

  function sendRepairs() {
    if (!home) return;
    const n = offers[home.id] ?? newNegotiation(home);
    setOffers({ ...offers, [home.id]: { ...n, inputs: { ...n.inputs, repairs: repairsEstimate(report) } } });
    setRepairsSent(true);
  }

  async function doDelete() {
    if (confirmDelete === "photo" && open) {
      await deletePhoto(open.id);
      setOpenId(null);
    } else if (confirmDelete === "album" && home) {
      await deleteAlbum(home.id);
    }
    setConfirmDelete(null);
    await reload();
  }

  if (!saved.items.length) {
    return (
      <>
        <h1>Viewing photos</h1>
        <p className="lede">Save a home first, then come back here to take photos at the viewing.</p>
        <Link className="button" href="/homes">Go to Homes</Link>
      </>
    );
  }

  const byRoom = ROOMS.map((r) => ({ room: r, photos: photos.filter((p) => p.room === r.id) })).filter((g) => g.photos.length);

  return (
    <>
      <h1>Viewing photos</h1>
      <p className="lede">
        Take photos room by room at the viewing, then let the AI helper point out possible problems to ask about. Photos stay on this device.
      </p>

      <div className="card offer-pick">
        <div className="field">
          <label htmlFor="v-home">Which home?</label>
          <select id="v-home" value={homeId ?? ""} onChange={(e) => { setHomeId(e.target.value); setRepairsSent(false); }}>
            {saved.items.map((h) => <option key={h.id} value={h.id}>{h.name}</option>)}
          </select>
        </div>
      </div>

      {!consent.seen && (
        <div className="note consent" role="region" aria-label="Before you take photos">
          <p><strong>Before you take photos:</strong> ask the agent or seller if that&apos;s OK. It&apos;s someone&apos;s home. Avoid photographing people, family photos and letters.</p>
          <button type="button" className="secondary" onClick={() => setConsent({ seen: true })}>Got it</button>
        </div>
      )}

      <section className="card" aria-labelledby="v-take-h" data-tour="viewing-take">
        <h2 id="v-take-h">Take photos</h2>
        <fieldset className="field">
          <legend>Room</legend>
          <div className="chips">
            {ROOMS.map((r) => (
              <label key={r.id} className={`chip${room === r.id ? " on" : ""}`}>
                <input type="radio" name="v-room" value={r.id} checked={room === r.id} onChange={() => setRoom(r.id)} />
                {r.label}
              </label>
            ))}
          </div>
        </fieldset>
        {currentRoom.prompts.length > 0 && (
          <>
            <p className="small">What to photograph in the {currentRoom.label.toLowerCase()}:</p>
            <ul className="prompts">
              {currentRoom.prompts.map((pr) => {
                const done = photos.some((p) => p.room === room && p.prompt === pr);
                return (
                  <li key={pr}>
                    <button type="button" className={`prompt${done ? " done" : ""}`} onClick={() => takePhoto(pr)} disabled={!!busy}>
                      <span aria-hidden="true">{done ? "✓" : "📷"}</span> {pr}
                      {done && <span className="sr-only"> (photo taken)</span>}
                    </button>
                  </li>
                );
              })}
            </ul>
          </>
        )}
        <div className="copy-row">
          <button type="button" onClick={() => takePhoto("")} disabled={!!busy}>Add photos</button>
          <span className="small">Opens your camera on a phone, or lets you choose photos.</span>
        </div>
        <input ref={fileRef} type="file" accept="image/*" capture="environment" multiple hidden onChange={(e) => onFiles(e.target.files)} aria-hidden="true" tabIndex={-1} />
        <p className="small" style={{ marginBottom: 0 }}>Photos are made smaller and their location data is removed before they&apos;re saved on this device.</p>
      </section>

      <div role="status" aria-live="polite" className="small v-status">{busy}</div>
      {error && <p className="note" role="alert">{error}</p>}

      <h2 className="section-title">Your photos {photos.length > 0 && <span className="pill">{photos.length}</span>}</h2>
      {photos.length === 0 ? (
        <p className="small">No photos yet for this home.</p>
      ) : (
        <>
          <div className="copy-row" style={{ marginBottom: 12 }}>
            {STATIC_SITE ? (
              <p className="small" style={{ margin: 0 }}>AI photo review needs the app running with its server, so it isn&apos;t available on this website.</p>
            ) : (
              <button type="button" onClick={() => reviewMany(unreviewed)} disabled={!!busy || unreviewed.length === 0}>
                {unreviewed.length ? `Review ${unreviewed.length} photo${unreviewed.length === 1 ? "" : "s"} with AI` : "All photos reviewed"}
              </button>
            )}
          </div>
          {byRoom.map((g) => (
            <section key={g.room.id} aria-labelledby={`v-r-${g.room.id}`} className="v-room">
              <h3 id={`v-r-${g.room.id}`}>{g.room.label}</h3>
              <ul className="v-grid">
                {g.photos.map((p) => {
                  const lvl = topLevel(p.review);
                  const alt = p.review?.description || `${roomLabel(p.room)} photo${p.prompt ? `: ${p.prompt}` : ""}`;
                  return (
                    <li key={p.id}>
                      <button type="button" className="v-thumb" onClick={() => setOpenId(p.id)} aria-label={`Open photo. ${alt}${!p.review ? ". Not reviewed yet" : p.review.findings.length ? `. ${p.review.findings.length} possible issue${p.review.findings.length === 1 ? "" : "s"}` : p.review.cantTell ? ". The AI couldn't tell from this photo" : ". No obvious problems"}`}>
                        {urls[p.id] && <img src={urls[p.id].thumb} alt="" />}
                        {p.review && (
                          <span className={`v-badge ${lvl ? `lvl-${lvl}` : p.review.cantTell ? "lvl-ask" : "lvl-none"}`} aria-hidden="true">
                            {lvl ? `${p.review.findings.length} to check` : p.review.cantTell ? "Couldn't tell" : "Looks OK"}
                          </span>
                        )}
                      </button>
                      {p.note && <span className="small v-note">{p.note}</span>}
                    </li>
                  );
                })}
              </ul>
            </section>
          ))}
        </>
      )}

      {report.reviewed > 0 && (
        <>
          <h2 className="section-title">What the photos suggest</h2>
          <div className="grid">
            <section className="card" aria-labelledby="v-rep-h">
              <h3 id="v-rep-h">Possible issues</h3>
              <p className="small">From {report.reviewed} of {report.photos} photos reviewed. These are possibilities to ask about, not a survey.</p>
              {report.concerns.length === 0 ? (
                <p>Nothing stood out in the photos reviewed so far. A survey is still worth getting.</p>
              ) : (
                <ul className="v-concerns">
                  {report.concerns.map((c, i) => (
                    <li key={`${c.photoId}-${i}`} className={`lvl-${c.level}`}>
                      <div className="scenario-head">
                        <strong>{c.issue}</strong>
                        <span className={`status status-${c.level === "specialist" ? "risk" : c.level === "ask" ? "tight" : "ok"}`}>{LEVELS[c.level].label}</span>
                      </div>
                      <span className="small">{c.room} · {c.confidence} confidence{c.costLow !== null ? ` · about ${gbp(c.costLow)}–${gbp(c.costHigh ?? c.costLow)}` : ""}</span>
                      {c.why && <p className="small" style={{ margin: "4px 0" }}>{c.why}</p>}
                      <button type="button" className="link-button" onClick={() => setOpenId(c.photoId)}>See the photo</button>
                    </li>
                  ))}
                </ul>
              )}
              {report.peopleInPhotos > 0 && (
                <p className="note">{report.peopleInPhotos} photo{report.peopleInPhotos === 1 ? " shows" : "s show"} a person. Consider deleting {report.peopleInPhotos === 1 ? "it" : "them"}.</p>
              )}
            </section>
            <section className="card" aria-labelledby="v-next-h">
              <h3 id="v-next-h">What to do next</h3>
              {report.survey && (
                <p>Suggested survey: <strong>{report.survey === "Specialist" ? "RICS Level 3, plus a specialist" : `RICS ${report.survey}`}</strong>.{" "}
                  <span className="small">{report.survey === "Level 2" ? "Suits most conventional homes in reasonable condition." : "Recommended when there are signs of structural or serious problems."}</span>
                </p>
              )}
              {report.costHigh > 0 && (
                <>
                  <p>Rough repair costs: <strong>{gbp(report.costLow)}–{gbp(report.costHigh)}</strong>. <span className="small">Get quotes before relying on these.</span></p>
                  <div className="copy-row">
                    <button type="button" className="secondary" onClick={sendRepairs}>Use {gbp(repairsEstimate(report))} as known repairs when planning an offer</button>
                    {repairsSent && home && <span className="small" role="status">Added. <Link href={`/offer?home=${encodeURIComponent(home.id)}`}>Plan an offer</Link></span>}
                  </div>
                </>
              )}
              {report.questions.length > 0 && (
                <div style={{ marginTop: 16 }}><CopyBox label="Questions to ask the agent" text={report.questions.map((q) => `- ${q}`).join("\n")} rows={Math.min(10, report.questions.length + 1)} /></div>
              )}
            </section>
          </div>
        </>
      )}

      {photos.length > 0 && (
        <div className="v-danger">
          {confirmDelete === "album" ? (
            <div className="note" role="alert">
              <p>Delete all {photos.length} photos for this home? This can&apos;t be undone.</p>
              <div className="copy-row">
                <button type="button" onClick={doDelete}>Delete all photos</button>
                <button type="button" className="secondary" onClick={() => setConfirmDelete(null)}>Keep them</button>
              </div>
            </div>
          ) : (
            <button type="button" className="secondary" onClick={() => setConfirmDelete("album")}>Delete all photos for this home</button>
          )}
        </div>
      )}

      <p className="small" style={{ marginTop: 16 }}>
        The AI looks only at the photos you take, so it can miss things or get things wrong. It doesn&apos;t replace a survey. When you ask for a review, that photo is sent to Anthropic&apos;s AI to be checked.
      </p>

      <dialog ref={dialogRef} className="v-dialog" aria-labelledby="v-d-title" onClose={() => { setOpenId(null); setConfirmDelete(null); }}>
        {open && (
          <div className="v-dialog-body">
            <div className="scenario-head">
              <h2 id="v-d-title">{roomLabel(open.room)}{open.prompt ? `: ${open.prompt}` : ""}</h2>
              <button type="button" className="secondary" onClick={() => setOpenId(null)}>Close</button>
            </div>
            <div className="v-photo">
              {urls[open.id] && <img src={urls[open.id].image} alt={open.review?.description || `${roomLabel(open.room)} photo`} />}
              {showBoxes && open.review?.findings.map((f, i) =>
                f.box ? (
                  <span key={i} className={`v-box lvl-${f.level}`} aria-hidden="true"
                    style={{ left: `${f.box.x * 100}%`, top: `${f.box.y * 100}%`, width: `${f.box.w * 100}%`, height: `${f.box.h * 100}%` }}>
                    <b>{i + 1}</b>
                  </span>
                ) : null,
              )}
            </div>
            {open.review && open.review.findings.some((f) => f.box) && (
              <label className="check"><input type="checkbox" checked={showBoxes} onChange={(e) => setShowBoxes(e.target.checked)} /> Show the AI&apos;s markings on the photo</label>
            )}
            <div className="field">
              <label htmlFor="v-d-note">Your note</label>
              <textarea id="v-d-note" rows={2} maxLength={300} defaultValue={open.note} key={open.id}
                onBlur={(e) => e.target.value !== open.note && save({ ...open, note: e.target.value.trim() })} placeholder="e.g. Smells musty in here" />
            </div>
            <div className="field">
              <label htmlFor="v-d-room">Room</label>
              <select id="v-d-room" value={open.room} onChange={(e) => save({ ...open, room: e.target.value })}>
                {ROOMS.map((r) => <option key={r.id} value={r.id}>{r.label}</option>)}
              </select>
            </div>

            {open.review ? (
              <div className="v-findings">
                <h3>What the AI noticed</h3>
                {open.review.cantTell && <p className="note">{open.review.cantTell}</p>}
                {open.review.findings.length === 0 ? (
                  <p className="small">No obvious problems in this photo.</p>
                ) : (
                  <ol>
                    {open.review.findings.map((f, i) => (
                      <li key={i}>
                        <div className="scenario-head">
                          <strong>{f.issue}</strong>
                          <span className={`status status-${f.level === "specialist" ? "risk" : f.level === "ask" ? "tight" : "ok"}`}>{LEVELS[f.level].label}</span>
                        </div>
                        <p className="small">{f.why}</p>
                        <p className="small"><strong>Ask:</strong> {f.askAgent}</p>
                        <p className="small">{f.confidence[0].toUpperCase() + f.confidence.slice(1)} confidence · {f.survey === "Specialist" ? "Needs a specialist" : `A RICS ${f.survey} survey would cover this`}{f.costLow !== null ? ` · about ${gbp(f.costLow)}–${gbp(f.costHigh ?? f.costLow)}` : ""}</p>
                      </li>
                    ))}
                  </ol>
                )}
                {open.review.peopleVisible && <p className="note">This photo shows a person. Consider deleting it.</p>}
              </div>
            ) : STATIC_SITE ? (
              <p className="small">AI review needs the app running with its server.</p>
            ) : (
              <button type="button" onClick={() => reviewMany([open])} disabled={!!busy}>{busy ?? "Review this photo with AI"}</button>
            )}

            <div className="copy-row" style={{ marginTop: 16 }}>
              {open.review && !STATIC_SITE && <button type="button" className="secondary" onClick={() => reviewMany([open])} disabled={!!busy}>Review again</button>}
              {confirmDelete === "photo" ? (
                <>
                  <span className="small">Delete this photo?</span>
                  <button type="button" onClick={doDelete}>Delete</button>
                  <button type="button" className="secondary" onClick={() => setConfirmDelete(null)}>Keep</button>
                </>
              ) : (
                <button type="button" className="secondary" onClick={() => setConfirmDelete("photo")}>Delete photo</button>
              )}
            </div>
            {error && <p className="note" role="alert">{error}</p>}
          </div>
        )}
      </dialog>
    </>
  );
}
