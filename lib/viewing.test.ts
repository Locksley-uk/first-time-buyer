import { describe, expect, it } from "vitest";
import { fitWithin, homeReport, repairsEstimate, sanitiseReview, type PhotoMeta } from "./viewing";

const photo = (id: string, room: string, findings: unknown[], extra: Record<string, unknown> = {}): PhotoMeta => ({
  id, homeId: "h1", room, prompt: "", note: "", createdAt: "2026-12-01", width: 100, height: 100,
  review: sanitiseReview({ description: "A photo", findings, ...extra }, "2026-12-01"),
});

describe("fitWithin", () => {
  it("shrinks the long edge and keeps the shape", () => {
    expect(fitWithin(4032, 3024, 1568)).toEqual({ width: 1568, height: 1176 });
    expect(fitWithin(3024, 4032, 1568)).toEqual({ width: 1176, height: 1568 });
  });
  it("leaves small images alone", () => {
    expect(fitWithin(800, 600, 1568)).toEqual({ width: 800, height: 600 });
  });
});

describe("sanitiseReview", () => {
  it("keeps good findings and fixes bad values", () => {
    const r = sanitiseReview({
      description: "Ceiling corner of a bedroom",
      peopleVisible: "yes",
      findings: [
        { issue: "Possible damp staining", box: { x: 0.8, y: 0.1, w: 0.5, h: 0.2 }, level: "ask", confidence: "medium", why: "Brown patch", askAgent: "Any leaks?", survey: "Level 2", costLow: 900, costHigh: 300 },
        { issue: "", level: "ask" },
        { issue: "Odd", level: "panic", confidence: "certain", survey: "Level 9", box: { x: "a" }, costLow: -5 },
        "junk",
      ],
    });
    expect(r.findings).toHaveLength(2);
    expect(r.findings[0].box).toEqual({ x: 0.8, y: 0.1, w: expect.closeTo(0.2, 5), h: 0.2 });
    expect([r.findings[0].costLow, r.findings[0].costHigh]).toEqual([300, 900]);
    expect(r.findings[1]).toMatchObject({ level: "check", confidence: "low", survey: "Level 2", box: null, costLow: null });
    expect(r.peopleVisible).toBe(false);
  });
  it("copes with nothing at all", () => {
    expect(sanitiseReview(null).findings).toEqual([]);
  });
});

describe("homeReport", () => {
  const photos = [
    photo("a", "bedroom", [{ issue: "Mould in corner", level: "check", confidence: "high", askAgent: "Has there been damp?", survey: "Level 2", costLow: 100, costHigh: 300 }]),
    photo("b", "outside", [{ issue: "Stepped crack", level: "specialist", confidence: "medium", askAgent: "Has there been any movement or subsidence?", survey: "Level 3", costLow: 2000, costHigh: 10000 }], { peopleVisible: true }),
    photo("c", "kitchen", [{ issue: "Damp patch", level: "ask", confidence: "low", askAgent: "Has there been damp?", survey: "Level 2" }]),
    { ...photo("d", "loft", []), review: null },
  ];
  const r = homeReport(photos);
  it("puts the most serious first", () => {
    expect(r.concerns.map((c) => c.photoId)).toEqual(["b", "c", "a"]);
  });
  it("de-duplicates questions and picks the strongest survey", () => {
    expect(r.questions).toEqual(["Has there been any movement or subsidence?", "Has there been damp?"]);
    expect(r.survey).toBe("Level 3");
  });
  it("adds up costs and counts photos", () => {
    expect([r.costLow, r.costHigh]).toEqual([2100, 10300]);
    expect([r.photos, r.reviewed, r.peopleInPhotos]).toEqual([4, 3, 1]);
    expect(repairsEstimate(r)).toBe(6200);
  });
});
