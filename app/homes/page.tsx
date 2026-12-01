"use client";

import { useState, type FormEvent } from "react";
import { MoneyField } from "@/components/Fields";
import { gbp } from "@/lib/calc";
import {
  assessHome,
  COUNCIL_TAX_BANDS,
  EPC_RATINGS,
  maxAffordablePrice,
  newHomeId,
  type SavedHome,
  type Tenure,
} from "@/lib/homes";
import { useProfile, useStored } from "@/lib/profile";
import { LENDING } from "@/lib/rules";
import { normaliseZooplaUrl, PROPERTY_TYPES, zooplaSearchUrl, type PropertyType } from "@/lib/zoopla";

const BLANK = {
  url: "", name: "", price: 0, beds: 2, tenure: "freehold" as Tenure, leaseYears: 0,
  serviceChargeYearly: 0, groundRentYearly: 0, epc: "", councilTaxBand: "", notes: "",
};

export default function HomesPage() {
  const [p] = useProfile();
  const [m] = useStored("ftb.mortgage", { ratePct: LENDING.defaultRate * 100, termYears: LENDING.defaultTermYears });
  const [search, setSearch] = useStored("ftb.search", {
    location: "", minBeds: 2, propertyType: "property" as PropertyType, maxPrice: 0,
  });
  const [saved, setSaved] = useStored<{ items: SavedHome[] }>("ftb.homes", { items: [] });
  const [form, setForm] = useState(BLANK);
  const [formError, setFormError] = useState<{ field: "h-url" | "h-price"; message: string } | null>(null);
  const [showForm, setShowForm] = useState(false);

  const suggestedMax = maxAffordablePrice(p);
  const maxPrice = search.maxPrice > 0 ? search.maxPrice : suggestedMax;
  const searchUrl = zooplaSearchUrl({ ...search, maxPrice });

  // Show the error next to its field, announce it, and move focus there.
  function fail(field: "h-url" | "h-price", message: string) {
    setFormError({ field, message });
    setTimeout(() => document.getElementById(field)?.focus(), 0);
  }

  function addHome(e: FormEvent) {
    e.preventDefault();
    let url: string | null = null;
    if (form.url.trim()) {
      url = normaliseZooplaUrl(form.url);
      if (!url) return fail("h-url", "That doesn't look like a Zoopla link. Copy it from the address bar of the listing.");
    }
    if (form.price <= 0) return fail("h-price", "Enter the asking price.");
    const home: SavedHome = {
      ...form,
      id: newHomeId(),
      url,
      name: form.name.trim() || `${form.beds}-bed home, ${gbp(form.price)}`,
      notes: form.notes.trim(),
      savedAt: new Date().toISOString().slice(0, 10),
    };
    setSaved({ items: [home, ...saved.items] });
    setForm(BLANK);
    setFormError(null);
    setShowForm(false);
  }

  const remove = (id: string) => setSaved({ items: saved.items.filter((h) => h.id !== id) });
  const setF = <K extends keyof typeof BLANK>(k: K, v: (typeof BLANK)[K]) => setForm({ ...form, [k]: v });

  return (
    <>
      <h1>Find &amp; compare homes</h1>
      <p className="lede">
        Search Zoopla within your budget, then save homes you like to see what each would really cost you.
      </p>

      <div className="grid">
        <section className="card" aria-labelledby="search-h" data-tour="homes-search">
          <h2 id="search-h">Search on Zoopla</h2>
          <div className="field">
            <label htmlFor="loc">Area, town or postcode</label>
            <input id="loc" type="text" placeholder="e.g. Leeds" value={search.location}
              onChange={(e) => setSearch({ ...search, location: e.target.value })} />
          </div>
          <div className="field">
            <label htmlFor="ptype">Type</label>
            <select id="ptype" value={search.propertyType}
              onChange={(e) => setSearch({ ...search, propertyType: e.target.value as PropertyType })}>
              {PROPERTY_TYPES.map((t) => <option key={t.id} value={t.id}>{t.label}</option>)}
            </select>
          </div>
          <div className="field">
            <label htmlFor="beds">Bedrooms (minimum)</label>
            <select id="beds" value={search.minBeds} onChange={(e) => setSearch({ ...search, minBeds: Number(e.target.value) })}>
              {[0, 1, 2, 3, 4, 5].map((b) => <option key={b} value={b}>{b === 0 ? "Any" : `${b}+`}</option>)}
            </select>
          </div>
          <MoneyField id="maxp" label="Maximum price" value={maxPrice} step={5000}
            onChange={(v) => setSearch({ ...search, maxPrice: v })}
            hint={`Your plan suggests up to ${gbp(suggestedMax)} (4.5× income with a ${Math.round(p.depositPct * 100)}% deposit).`} />
          {search.maxPrice > 0 && search.maxPrice !== suggestedMax && (
            <button type="button" className="secondary" style={{ marginBottom: 14 }}
              onClick={() => setSearch({ ...search, maxPrice: 0 })}>Use my plan&apos;s budget</button>
          )}
          <div>
            <a className="button" href={searchUrl} target="_blank" rel="noopener noreferrer">Search Zoopla ↗</a>
          </div>
          <p className="small">Opens Zoopla in a new tab. Found something? Save it below.</p>
        </section>

        <section className="card" aria-labelledby="save-h" data-tour="homes-save">
          <h2 id="save-h">Save a home</h2>
          {!showForm ? (
            <>
              <p className="small">Paste the Zoopla link and copy a few details from the listing. We&apos;ll work out the full cost for you.</p>
              <button type="button" onClick={() => setShowForm(true)}>Add a home</button>
            </>
          ) : (
            <form onSubmit={addHome}>
              <div className="field">
                <label htmlFor="h-url">Zoopla link (optional)</label>
                {formError?.field === "h-url" && <span className="field-error" id="h-url-error">{formError.message}</span>}
                <input id="h-url" type="text" inputMode="url"
                  aria-invalid={formError?.field === "h-url" || undefined}
                  aria-describedby={formError?.field === "h-url" ? "h-url-error" : undefined} placeholder="https://www.zoopla.co.uk/for-sale/details/…"
                  value={form.url} onChange={(e) => setF("url", e.target.value)} />
              </div>
              <div className="field">
                <label htmlFor="h-name">Name or address</label>
                <input id="h-name" type="text" maxLength={120} placeholder="e.g. 2-bed flat, Chapel Street"
                  value={form.name} onChange={(e) => setF("name", e.target.value)} />
              </div>
              <MoneyField id="h-price" label="Asking price" value={form.price} step={1000} onChange={(v) => setF("price", v)} error={formError?.field === "h-price" ? formError.message : null} />
              <div className="field">
                <label htmlFor="h-beds">Bedrooms</label>
                <input id="h-beds" type="number" min={0} max={10} value={form.beds}
                  onChange={(e) => setF("beds", Math.max(0, Number(e.target.value) || 0))} />
              </div>
              <div className="field">
                <label htmlFor="h-ten">Tenure</label>
                <select id="h-ten" value={form.tenure} onChange={(e) => setF("tenure", e.target.value as Tenure)}>
                  <option value="freehold">Freehold</option>
                  <option value="leasehold">Leasehold</option>
                  <option value="share-of-freehold">Share of freehold</option>
                </select>
              </div>
              {form.tenure !== "freehold" && (
                <>
                  {form.tenure === "leasehold" && (
                    <div className="field">
                      <label htmlFor="h-lease">Years left on lease</label>
                      <input id="h-lease" type="number" min={0} max={999} value={form.leaseYears} aria-describedby="h-lease-hint"
                        onChange={(e) => setF("leaseYears", Math.max(0, Number(e.target.value) || 0))} />
                      <span className="hint" id="h-lease-hint">Leave at 0 if the listing doesn&apos;t say.</span>
                    </div>
                  )}
                  <MoneyField id="h-sc" label="Service charge (per year)" value={form.serviceChargeYearly} step={50} onChange={(v) => setF("serviceChargeYearly", v)} />
                  <MoneyField id="h-gr" label="Ground rent (per year)" value={form.groundRentYearly} step={10} onChange={(v) => setF("groundRentYearly", v)} />
                </>
              )}
              <div className="field">
                <label htmlFor="h-epc">EPC rating</label>
                <select id="h-epc" value={form.epc} onChange={(e) => setF("epc", e.target.value)}>
                  <option value="">Not known</option>
                  {EPC_RATINGS.map((r) => <option key={r} value={r}>{r}</option>)}
                </select>
              </div>
              <div className="field">
                <label htmlFor="h-ctb">Council tax band</label>
                <select id="h-ctb" value={form.councilTaxBand} onChange={(e) => setF("councilTaxBand", e.target.value)}>
                  <option value="">Not known</option>
                  {COUNCIL_TAX_BANDS.map((b) => <option key={b} value={b}>{b}</option>)}
                </select>
              </div>
              <div className="field">
                <label htmlFor="h-notes">Notes</label>
                <textarea id="h-notes" rows={2} maxLength={500} value={form.notes} onChange={(e) => setF("notes", e.target.value)} />
              </div>
              {formError && <p className="note" role="alert">{formError.message}</p>}
              <div style={{ display: "flex", gap: 8 }}>
                <button type="submit">Save home</button>
                <button type="button" className="secondary" onClick={() => { setShowForm(false); setFormError(null); }}>Cancel</button>
              </div>
            </form>
          )}
        </section>
      </div>

      <h2 style={{ marginTop: 32 }}>Saved homes {saved.items.length > 0 && <span className="pill">{saved.items.length}</span>}</h2>
      {saved.items.length === 0 ? (
        <p className="small">No saved homes yet.</p>
      ) : (
        <div className="grid">
          {saved.items.map((h) => {
            const a = assessHome(h, p, m);
            return (
              <article key={h.id} className="card">
                <h3>{h.name}</h3>
                <p className="small" style={{ marginTop: 0 }}>
                  {gbp(h.price)} · {h.beds} bed · {h.tenure.replace(/-/g, " ")}
                  {h.epc && ` · EPC ${h.epc}`}{h.councilTaxBand && ` · Council tax ${h.councilTaxBand}`}
                </p>
                <table className="costs">
                  <tbody>
                    <tr><td>Deposit ({Math.round(p.depositPct * 100)}%)</td><td>{gbp(a.deposit)}</td></tr>
                    <tr><td>{a.taxName}{a.reliefApplied ? " (with relief)" : ""}</td><td>{gbp(a.tax)}</td></tr>
                    <tr><td>Cash needed in total</td><td>{gbp(a.upfrontTotal)}</td></tr>
                    <tr><td>Mortgage ({m.ratePct}%, {m.termYears} yrs)</td><td>{gbp(a.mortgageMonthly)}/mo</td></tr>
                    {a.leaseholdMonthly > 0 && <tr><td>Service charge &amp; ground rent</td><td>{gbp(a.leaseholdMonthly)}/mo</td></tr>}
                    <tr className="total"><td>Monthly housing cost</td><td>{gbp(a.monthlyTotal)}/mo</td></tr>
                  </tbody>
                </table>
                <p className="small">
                  {a.shortfall > 0 ? `You need ${gbp(a.shortfall)} more saved.` : "You have enough saved for this one."}
                  {" "}Rent now: {gbp(p.currentRent)}/mo.
                </p>
                {a.flags.map((f, i) => (
                  <p key={i} className={f.level === "warn" ? "note" : "small"}>{f.text}</p>
                ))}
                {h.notes && <p className="small"><strong>Notes:</strong> {h.notes}</p>}
                <div style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center" }}>
                  {h.url && <a className="button" href={h.url} target="_blank" rel="noopener noreferrer">View on Zoopla ↗</a>}
                  <button type="button" className="secondary" onClick={() => remove(h.id)}>Remove</button>
                </div>
              </article>
            );
          })}
        </div>
      )}
      <p className="small" style={{ marginTop: 16 }}>
        Keystone isn&apos;t affiliated with Zoopla. Check details with the agent and your conveyancer; figures are estimates.
      </p>
    </>
  );
}
