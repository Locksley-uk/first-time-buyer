import { describe, expect, it } from "vitest";
import { GUIDE_STEPS, stepFor } from "./guide";
import { ALL_STEPS } from "./tracker";

describe("guide", () => {
  it("covers every tracker step exactly once", () => {
    const ids = GUIDE_STEPS.flatMap((s) => s.trackerIds);
    expect(new Set(ids).size).toBe(ids.length);
    expect([...ids].sort()).toEqual(ALL_STEPS.map((s) => s.id).sort());
  });
  it("shows the Scottish process for buyers in Scotland", () => {
    const offer = GUIDE_STEPS.find((s) => s.id === "offer")!;
    expect(stepFor(offer, "scotland").summary).toMatch(/solicitor/);
    expect(stepFor(offer, "england").summary).toMatch(/estate agent/);
    expect(stepFor(offer, "wales").scottishVersion).toBe(false);
  });
});
