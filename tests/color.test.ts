import { describe, expect, it } from "vitest";
import { accentInk } from "@/lib/color";

describe("accentInk", () => {
  it("uses dark text on light accents", () => {
    expect(accentInk("#a481ff")).toBe("#17111f");
    expect(accentInk("#38bdf8")).toBe("#17111f");
    expect(accentInk("#ffffff")).toBe("#17111f");
  });
  it("uses white text on dark accents", () => {
    expect(accentInk("#000000")).toBe("#ffffff");
    expect(accentInk("#4b1d8f")).toBe("#ffffff");
  });
  it("falls back to dark text for bad input", () => {
    expect(accentInk("purple")).toBe("#17111f");
  });
});
