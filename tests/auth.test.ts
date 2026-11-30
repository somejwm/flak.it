// Runs against the database in DATABASE_URL.
import { afterAll, describe, expect, it } from "vitest";
import { db } from "@/lib/db";
import { consumeLoginToken, requestLoginLink, userForSessionToken, endSession } from "@/lib/auth/login";
import { hashToken } from "@/lib/auth/tokens";
import { startPayoutSetup, refreshPayoutStatus } from "@/lib/payouts";
import { sellable } from "@/lib/checkout";

const email = `authtest${Date.now()}@example.com`;

afterAll(async () => {
  await db.creator.deleteMany({ where: { user: { email } } });
  await db.user.deleteMany({ where: { email } });
  await db.loginToken.deleteMany({ where: { email } });
  await db.$disconnect();
});

const tokenFrom = (link?: string) => new URL(link!).searchParams.get("token")!;

describe("email sign-in", () => {
  it("signs in once per link and creates the user on first sign-in", async () => {
    const r = await requestLoginLink(email.toUpperCase());
    expect(r.ok).toBe(true);
    const token = tokenFrom(r.ok ? r.devLink : undefined);
    // only the hash is stored
    expect(await db.loginToken.findUnique({ where: { tokenHash: token } })).toBeNull();
    expect(await db.loginToken.findUnique({ where: { tokenHash: hashToken(token) } })).not.toBeNull();

    const first = await consumeLoginToken(token);
    expect(first?.isNew).toBe(true);
    expect(await consumeLoginToken(token)).toBeNull(); // reused link fails

    const user = await userForSessionToken(first!.sessionToken);
    expect(user?.email).toBe(email);
    await endSession(first!.sessionToken);
    expect(await userForSessionToken(first!.sessionToken)).toBeNull();
  });

  it("rejects expired links and junk tokens", async () => {
    const r = await requestLoginLink(email);
    const token = tokenFrom(r.ok ? r.devLink : undefined);
    await db.loginToken.update({ where: { tokenHash: hashToken(token) }, data: { expiresAt: new Date(Date.now() - 1000) } });
    expect(await consumeLoginToken(token)).toBeNull();
    expect(await consumeLoginToken("not-a-token")).toBeNull();
  });

  it("limits how many links one address can request", async () => {
    // two links already requested above; three more allowed, then refused
    for (let i = 0; i < 3; i++) expect((await requestLoginLink(email)).ok).toBe(true);
    expect(await requestLoginLink(email)).toEqual({ ok: false, reason: "too_many" });
  });
});

describe("payout setup (mock provider)", () => {
  it("stores the payout account and marks payouts on after return", async () => {
    const user = await db.user.findUniqueOrThrow({ where: { email } });
    const creator = await db.creator.create({ data: { userId: user.id, handle: `payout${Date.now()}`, displayName: "P" } });
    const url = await startPayoutSetup(creator, email);
    expect(url).toContain("/dashboard/payouts/return");
    const withAccount = await db.creator.findUniqueOrThrow({ where: { id: creator.id } });
    expect(withAccount).toMatchObject({ payoutProvider: "mock", payoutAccountRef: `mock_acct_${creator.id}`, payoutsEnabled: false });
    await refreshPayoutStatus(withAccount);
    expect((await db.creator.findUniqueOrThrow({ where: { id: creator.id } })).payoutsEnabled).toBe(true);
  });

  it("blocks Stripe sales until payouts are on, but not mock or high-risk sales", () => {
    const prev = process.env.PAYMENT_PROVIDER_MAINSTREAM;
    process.env.PAYMENT_PROVIDER_MAINSTREAM = "stripe";
    try {
      expect(sellable({ payoutsEnabled: false }, { category: "STANDARD" })).toBe(false);
      expect(sellable({ payoutsEnabled: true }, { category: "STANDARD" })).toBe(true);
      expect(sellable({ payoutsEnabled: false }, { category: "HEALTH" })).toBe(true);
    } finally {
      process.env.PAYMENT_PROVIDER_MAINSTREAM = prev;
    }
    expect(sellable({ payoutsEnabled: false }, { category: "STANDARD" })).toBe(true);
  });
});
