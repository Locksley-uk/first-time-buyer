import { describe, expect, it } from "vitest";
import { parseMoney } from "../components/Fields";

describe("parseMoney", () => {
  it("accepts pounds, commas and spaces", () => {
    expect(parseMoney("£1,250")).toBe(1250);
    expect(parseMoney(" 1 250.50 ")).toBe(1250.5);
    expect(parseMoney("")).toBe(0);
  });
  it("rejects text and negatives", () => {
    expect(parseMoney("abc")).toBeNaN();
    expect(parseMoney("-5")).toBeNaN();
  });
});
