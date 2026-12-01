import { describe, expect, it } from "vitest";
import { samePath } from "./paths";

describe("samePath", () => {
  it("ignores trailing slashes", () => {
    expect(samePath("/guide/", "/guide")).toBe(true);
    expect(samePath("/guide", "/guide")).toBe(true);
    expect(samePath("/", "/")).toBe(true);
    expect(samePath("", "/")).toBe(true);
    expect(samePath("/guide/", "/")).toBe(false);
    expect(samePath(null, "/")).toBe(true);
  });
});
