// Viewing photos: room prompts, AI review results and the home report.
// Pure functions only; storage is in lib/photo-store.ts.

export interface RoomPrompt {
  id: string;
  label: string;
  prompts: string[];
}

export const ROOMS: RoomPrompt[] = [
  { id: "outside", label: "Outside", prompts: ["Roof and chimney from the street", "Gutters and downpipes", "Walls: cracks around windows and doors", "Garden boundary and plants by the fence (Japanese knotweed)"] },
  { id: "kitchen", label: "Kitchen", prompts: ["Under the sink (leaks, water marks)", "Ceiling corners", "Boiler and its label, if it's here", "Window frames"] },
  { id: "living", label: "Living room", prompts: ["Ceiling corners and behind furniture (damp, mould)", "Walls: cracks around doors and windows", "Window frames and glazing"] },
  { id: "bathroom", label: "Bathroom", prompts: ["Around the bath and shower (seals, mould)", "Ceiling (condensation, mould)", "Under the basin", "Extractor fan"] },
  { id: "bedroom", label: "Bedroom", prompts: ["Ceiling corners", "Window frames and condensation between panes", "Walls behind wardrobes"] },
  { id: "utilities", label: "Boiler & fuse box", prompts: ["Boiler label (make, model, age)", "Fuse box / consumer unit", "Water stopcock"] },
  { id: "loft", label: "Loft", prompts: ["Underside of the roof (daylight, damp)", "Insulation", "Water tank"] },
  { id: "other", label: "Other", prompts: [] },
];

export type Level = "check" | "ask" | "specialist";
export type Confidence = "low" | "medium" | "high";
export type Survey = "Level 2" | "Level 3" | "Specialist";

export const LEVELS: Record<Level, { label: string; rank: number }> = {
  check: { label: "Worth checking", rank: 1 },
  ask: { label: "Ask before you offer", rank: 2 },
  specialist: { label: "Get a specialist to look", rank: 3 },
};

export interface Box { x: number; y: number; w: number; h: number }

export interface Finding {
  issue: string;
  box: Box | null;
  level: Level;
  confidence: Confidence;
  why: string;
  askAgent: string;
  survey: Survey;
  costLow: number | null;
  costHigh: number | null;
}

export interface PhotoReview {
  description: string;
  findings: Finding[];
  cantTell: string | null;
  peopleVisible: boolean;
  reviewedAt: string;
}

export interface PhotoMeta {
  id: string;
  homeId: string;
  room: string;
  prompt: string;
  note: string;
  createdAt: string;
  width: number;
  height: number;
  review: PhotoReview | null;
}

// ---- Image size ----

export const MAX_EDGE = 1568;
export const THUMB_EDGE = 400;

/** Scale down so the long edge is at most `max`, keeping the shape. */
export function fitWithin(width: number, height: number, max: number): { width: number; height: number } {
  const long = Math.max(width, height);
  if (long <= max || long === 0) return { width, height };
  const k = max / long;
  return { width: Math.round(width * k), height: Math.round(height * k) };
}

// ---- Checking AI results (untrusted) ----

const str = (v: unknown, max: number) => (typeof v === "string" ? v.trim().slice(0, max) : "");
const unit = (v: unknown) => (typeof v === "number" && Number.isFinite(v) ? Math.min(1, Math.max(0, v)) : null);
const money = (v: unknown) => (typeof v === "number" && Number.isFinite(v) && v >= 0 && v <= 500_000 ? Math.round(v) : null);

function box(v: unknown): Box | null {
  if (!v || typeof v !== "object") return null;
  const b = v as Record<string, unknown>;
  const x = unit(b.x), y = unit(b.y), w = unit(b.w), h = unit(b.h);
  if (x === null || y === null || w === null || h === null || w < 0.01 || h < 0.01) return null;
  return { x, y, w: Math.min(w, 1 - x), h: Math.min(h, 1 - y) };
}

export function sanitiseReview(raw: unknown, now = new Date().toISOString()): PhotoReview {
  const r = (raw && typeof raw === "object" ? raw : {}) as Record<string, unknown>;
  const findings = (Array.isArray(r.findings) ? r.findings : []).slice(0, 8).flatMap((f): Finding[] => {
    if (!f || typeof f !== "object") return [];
    const o = f as Record<string, unknown>;
    const issue = str(o.issue, 160);
    if (!issue) return [];
    const level = (["check", "ask", "specialist"] as const).includes(o.level as Level) ? (o.level as Level) : "check";
    const confidence = (["low", "medium", "high"] as const).includes(o.confidence as Confidence) ? (o.confidence as Confidence) : "low";
    const survey = (["Level 2", "Level 3", "Specialist"] as const).includes(o.survey as Survey) ? (o.survey as Survey) : "Level 2";
    let costLow = money(o.costLow), costHigh = money(o.costHigh);
    if (costLow !== null && costHigh !== null && costLow > costHigh) [costLow, costHigh] = [costHigh, costLow];
    return [{ issue, box: box(o.box), level, confidence, why: str(o.why, 400), askAgent: str(o.askAgent, 240), survey, costLow, costHigh }];
  });
  return {
    description: str(r.description, 300),
    findings,
    cantTell: str(r.cantTell, 300) || null,
    peopleVisible: r.peopleVisible === true,
    reviewedAt: now,
  };
}

// ---- Home report ----

export interface ReportItem extends Finding {
  photoId: string;
  room: string;
}

export interface HomeReport {
  photos: number;
  reviewed: number;
  concerns: ReportItem[];
  questions: string[];
  survey: Survey | null;
  costLow: number;
  costHigh: number;
  peopleInPhotos: number;
}

const SURVEY_RANK: Record<Survey, number> = { "Level 2": 1, "Level 3": 2, Specialist: 3 };

export function homeReport(photos: PhotoMeta[], roomLabel: (id: string) => string = (id) => id): HomeReport {
  const reviewed = photos.filter((p) => p.review);
  const concerns: ReportItem[] = reviewed
    .flatMap((p) => p.review!.findings.map((f) => ({ ...f, photoId: p.id, room: roomLabel(p.room) })))
    .sort((a, b) => LEVELS[b.level].rank - LEVELS[a.level].rank || (b.confidence === "high" ? 1 : 0) - (a.confidence === "high" ? 1 : 0));
  const seen = new Set<string>();
  const questions: string[] = [];
  for (const c of concerns) {
    const q = c.askAgent.trim();
    const key = q.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
    if (q && !seen.has(key)) { seen.add(key); questions.push(q); }
  }
  let survey: Survey | null = null;
  for (const c of concerns) if (!survey || SURVEY_RANK[c.survey] > SURVEY_RANK[survey]) survey = c.survey;
  const costLow = concerns.reduce((s, c) => s + (c.costLow ?? 0), 0);
  const costHigh = concerns.reduce((s, c) => s + (c.costHigh ?? c.costLow ?? 0), 0);
  return {
    photos: photos.length,
    reviewed: reviewed.length,
    concerns,
    questions,
    survey,
    costLow,
    costHigh,
    peopleInPhotos: reviewed.filter((p) => p.review!.peopleVisible).length,
  };
}

/** A single figure for the Negotiate page's "known repairs": the middle of the range. */
export function repairsEstimate(r: HomeReport): number {
  return Math.round((r.costLow + r.costHigh) / 2 / 100) * 100;
}
