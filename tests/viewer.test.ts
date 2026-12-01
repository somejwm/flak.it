import { afterAll, describe, expect, it } from "vitest";
import { db } from "@/lib/db";
import { requestLoginLink } from "@/lib/auth/login";
import { sameOrigin } from "@/lib/origin";
import { dedupe, getLists, listsSchema, mergeLists, nameFor, purchasesFor, safeNext, saveLists, viewerProfileSchema } from "@/lib/viewer";

describe("safeNext", () => {
  it("allows same-site paths", () => {
    expect(safeNext("/")).toBe("/");
    expect(safeNext("/account")).toBe("/account");
    expect(safeNext("/dashboard/setup?x=1")).toBe("/dashboard/setup?x=1");
  });
  it("blocks open redirects and junk", () => {
    for (const bad of ["//evil.com", "/\\evil.com", "https://evil.com", "evil", "", "/a\nb", null, 5, "/" + "a".repeat(400)]) {
      expect(safeNext(bad)).toBeNull();
    }
  });
});

describe("lists", () => {
  it("dedupes keeping first occurrence and caps length", () => {
    expect(dedupe(["a", "b", "a", "c"])).toEqual(["a", "b", "c"]);
    expect(dedupe(Array.from({ length: 300 }, (_, i) => `v${i}`))).toHaveLength(200);
  });
  it("merges browser lists ahead of account lists", () => {
    expect(mergeLists({ saved: ["x", "y"] }, { saved: ["y", "z"], following: ["lab"] })).toEqual({
      saved: ["x", "y", "z"], history: [], following: ["lab"],
    });
  });
  it("validates refs", () => {
    expect(listsSchema.safeParse({ saved: ["peptide", "local-3f2a"] }).success).toBe(true);
    expect(listsSchema.safeParse({ saved: ["<script>"] }).success).toBe(false);
    expect(listsSchema.safeParse({ saved: "x" }).success).toBe(false);
  });
});

describe("profile", () => {
  it("falls back to the email name", () => {
    expect(nameFor({ displayName: null, email: "ree@example.com" })).toBe("ree");
    expect(nameFor({ displayName: "  ", email: "ree@example.com" })).toBe("ree");
    expect(nameFor({ displayName: "Ree", email: "ree@example.com" })).toBe("Ree");
  });
  it("clears empty fields and rejects non-http photos", () => {
    expect(viewerProfileSchema.parse({ displayName: " ", avatarUrl: "" })).toEqual({ displayName: null, avatarUrl: null });
    expect(viewerProfileSchema.safeParse({ displayName: "A", avatarUrl: "javascript:alert(1)" }).success).toBe(false);
  });
});

describe("sameOrigin", () => {
  const origin = new URL(process.env.APP_URL ?? "http://localhost:3000").origin;
  it("needs a matching Origin header", () => {
    expect(sameOrigin(new Request("http://x/api", { method: "PUT", headers: { origin } }))).toBe(true);
    expect(sameOrigin(new Request("http://x/api", { method: "PUT", headers: { origin: "https://evil.com" } }))).toBe(false);
    expect(sameOrigin(new Request("http://x/api", { method: "PUT" }))).toBe(false);
  });
});

// The rest runs against the database in DATABASE_URL.
const email = `viewertest${Date.now()}@example.com`;
afterAll(async () => {
  await db.order.deleteMany({ where: { buyerEmail: { equals: email, mode: "insensitive" } } });
  await db.creator.deleteMany({ where: { handle: { startsWith: "viewertest" } } });
  await db.user.deleteMany({ where: { email } });
  await db.loginToken.deleteMany({ where: { email } });
  await db.$disconnect();
});

describe("viewer data", () => {
  it("stores and replaces lists per kind, in order", async () => {
    const user = await db.user.create({ data: { email } });
    await saveLists(user.id, { saved: ["b", "a", "b"], following: ["lab"] });
    expect(await getLists(user.id)).toEqual({ saved: ["b", "a"], history: [], following: ["lab"] });
    await saveLists(user.id, { saved: ["c"] }); // following untouched
    expect(await getLists(user.id)).toEqual({ saved: ["c"], history: [], following: ["lab"] });
  });

  it("finds purchases by email regardless of case, skipping unpaid ones", async () => {
    const creator = await db.creator.create({ data: { handle: `viewertest${Date.now()}`, displayName: "VT" } });
    const offer = await db.offer.create({
      data: { creatorId: creator.id, slug: "vt", title: "VT deal", kind: "ONE_TIME", priceCents: 500, currency: "usd" },
    });
    const base = { offerId: offer.id, creatorId: creator.id, amountCents: 500, feeCents: 50, currency: "usd", slot: "mainstream", provider: "mock" };
    await db.order.create({ data: { ...base, buyerEmail: email.toUpperCase(), status: "PAID", paidAt: new Date() } });
    await db.order.create({ data: { ...base, buyerEmail: email, status: "PENDING" } });
    const { orders } = await purchasesFor(email);
    expect(orders).toHaveLength(1);
    expect(orders[0].offer.title).toBe("VT deal");
    await db.order.deleteMany({ where: { offerId: offer.id } });
    await db.offer.delete({ where: { id: offer.id } });
  });

  it("puts a safe return path in the sign-in link and drops an unsafe one", async () => {
    const good = await requestLoginLink(email, "/account");
    expect(new URL(good.ok ? good.devLink! : "http://x").searchParams.get("next")).toBe("/account");
    const bad = await requestLoginLink(email, "//evil.com");
    expect(new URL(bad.ok ? bad.devLink! : "http://x").searchParams.has("next")).toBe(false);
  });
});
