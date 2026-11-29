import { describe, expect, it } from "vitest";
import { parseOfferForm, parsePriceToCents, profileSchema, linkSchema, slugify } from "@/lib/offers";
import { mergeSources } from "@/lib/sales";
import { hashToken, normalizeEmail } from "@/lib/auth/tokens";

const form = (fields: Record<string, string>) => {
  const f = new FormData();
  for (const [k, v] of Object.entries(fields)) f.set(k, v);
  return f;
};

describe("prices", () => {
  it("parses dollars into cents", () => {
    expect(parsePriceToCents("9")).toBe(900);
    expect(parsePriceToCents("$4.99")).toBe(499);
    expect(parsePriceToCents("1,000")).toBe(100000);
  });
  it("rejects nonsense and out-of-range prices", () => {
    for (const bad of ["", "abc", "0.50", "-5", "4.999", "20000"]) expect(parsePriceToCents(bad), bad).toBeNull();
  });
});

describe("offer form", () => {
  it("builds a subscription deal", () => {
    const r = parseOfferForm(form({ title: "Insider", price: "5", kind: "SUBSCRIPTION", interval: "year", bullets: "Early access\n\n Q&A ", category: "STANDARD" }));
    expect(r).toEqual({ ok: true, value: { title: "Insider", description: "", bullets: ["Early access", "Q&A"], kind: "SUBSCRIPTION", interval: "year", category: "STANDARD", priceCents: 500 } });
  });
  it("drops the interval on one-time deals and keeps the health category", () => {
    const r = parseOfferForm(form({ title: "Notes", price: "19", kind: "ONE_TIME", interval: "month", category: "HEALTH" }));
    expect(r.ok && r.value).toMatchObject({ kind: "ONE_TIME", interval: null, category: "HEALTH" });
  });
  it("explains what's wrong", () => {
    expect(parseOfferForm(form({ title: "X", price: "9" }))).toEqual({ ok: false, error: "Give the deal a title." });
    expect(parseOfferForm(form({ title: "Fine", price: "free" })).ok).toBe(false);
  });
  it("slugifies titles", () => {
    expect(slugify("The Full Archive!")).toBe("the-full-archive");
    expect(slugify("***")).toBe("deal");
  });
});

describe("profile and links", () => {
  it("accepts a valid profile and blanks out an empty photo", () => {
    expect(profileSchema.parse({ displayName: "Bench", bio: "", accentColor: "#ff4d2e", avatarUrl: "" }).avatarUrl).toBeNull();
  });
  it("refuses non-http links", () => {
    expect(linkSchema.safeParse({ label: "x", url: "javascript:alert(1)" }).success).toBe(false);
    expect(linkSchema.safeParse({ label: "IG", url: "https://instagram.com/x" }).success).toBe(true);
  });
});

describe("sales by source", () => {
  it("merges visits and sales, treating no source as direct", () => {
    const rows = mergeSources(
      [{ utmSource: "TikTok", _count: { _all: 100 } }, { utmSource: null, _count: { _all: 10 } }],
      [{ utmSource: "tiktok", _count: { _all: 4 }, _sum: { amountCents: 2000 } }, { utmSource: "instagram", _count: { _all: 1 }, _sum: { amountCents: 900 } }],
    );
    expect(rows).toEqual([
      { source: "tiktok", views: 100, sales: 4, revenueCents: 2000 },
      { source: "instagram", views: 0, sales: 1, revenueCents: 900 },
      { source: "direct", views: 10, sales: 0, revenueCents: 0 },
    ]);
  });
});

describe("auth helpers", () => {
  it("normalizes emails and hashes tokens", () => {
    expect(normalizeEmail("  Joe@Example.COM ")).toBe("joe@example.com");
    expect(normalizeEmail("nope")).toBeNull();
    expect(hashToken("a")).toHaveLength(64);
    expect(hashToken("a")).not.toBe("a");
  });
});
