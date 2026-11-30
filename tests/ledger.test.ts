// Runs against the database in DATABASE_URL. Creates its own creator and removes it afterwards.
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { db } from "@/lib/db";
import { applyPaymentEvents, creatorBalance } from "@/lib/ledger";

const handle = `ledgertest${Date.now()}`;
let creatorId = "";
let oneTimeOfferId = "";
let subOfferId = "";
let healthOfferId = "";

async function pendingOrder(offerId: string, amountCents: number, provider: string, slot = "mainstream") {
  return db.order.create({ data: { offerId, creatorId, amountCents, feeCents: Math.round(amountCents / 10), currency: "usd", slot, provider } });
}

beforeAll(async () => {
  const c = await db.creator.create({
    data: {
      handle, displayName: "Ledger Test",
      offers: { create: [
        { slug: "once", title: "Once", kind: "ONE_TIME", priceCents: 1000 },
        { slug: "monthly", title: "Monthly", kind: "SUBSCRIPTION", priceCents: 500, interval: "month" },
        { slug: "health", title: "Health", kind: "ONE_TIME", priceCents: 2000, category: "HEALTH" },
      ] },
    },
    include: { offers: true },
  });
  creatorId = c.id;
  oneTimeOfferId = c.offers.find((o) => o.slug === "once")!.id;
  subOfferId = c.offers.find((o) => o.slug === "monthly")!.id;
  healthOfferId = c.offers.find((o) => o.slug === "health")!.id;
});

afterAll(async () => {
  await db.ledgerEntry.deleteMany({ where: { creatorId } });
  await db.order.deleteMany({ where: { creatorId } });
  await db.subscription.deleteMany({ where: { creatorId } });
  await db.creator.delete({ where: { id: creatorId } });
  await db.webhookEvent.deleteMany({ where: { eventId: { startsWith: handle } } });
  await db.$disconnect();
});

describe("ledger", () => {
  it("on Stripe, a sale leaves nothing owed because Connect pays the creator", async () => {
    const order = await pendingOrder(oneTimeOfferId, 1000, "stripe");
    await applyPaymentEvents("stripe", [{ type: "payment.succeeded", eventId: `${handle}-1`, orderId: order.id, paymentRef: `${handle}-pi1`, amountCents: 1000, buyerEmail: "x@y.co" }]);
    const paid = await db.order.findUniqueOrThrow({ where: { id: order.id } });
    expect(paid.status).toBe("PAID");
    expect((await creatorBalance(creatorId)).owedCents).toBe(0);
  });

  it("applies each webhook event only once", async () => {
    const order = await pendingOrder(oneTimeOfferId, 1000, "mock");
    const e = { type: "payment.succeeded" as const, eventId: `${handle}-dup`, orderId: order.id, paymentRef: `${handle}-pidup`, amountCents: 1000 };
    expect(await applyPaymentEvents("mock", [e])).toBe(1);
    expect(await applyPaymentEvents("mock", [e])).toBe(0);
    // mock does not split payouts: flak.it owes the creator 1000 - 100 fee
    expect((await creatorBalance(creatorId)).owedCents).toBe(900);
  });

  it("holds high-risk earnings until the hold date", async () => {
    const order = await pendingOrder(healthOfferId, 2000, "mock", "highRisk");
    await applyPaymentEvents("mock", [{ type: "payment.succeeded", eventId: `${handle}-hr`, orderId: order.id, paymentRef: `${handle}-pihr`, amountCents: 2000 }]);
    const now = await creatorBalance(creatorId);
    expect(now.owedCents).toBe(900 + 1800);
    expect(now.availableCents).toBe(900); // the 1800 is held 30 days
    const later = await creatorBalance(creatorId, new Date(Date.now() + 31 * 86_400_000));
    expect(later.availableCents).toBe(2700);
  });

  it("tracks a subscription through start, renewal, failure and cancel", async () => {
    const order = await pendingOrder(subOfferId, 500, "mock");
    const subRef = `${handle}-sub`;
    await applyPaymentEvents("mock", [
      { type: "subscription.started", eventId: `${handle}-s1`, orderId: order.id, subscriptionRef: subRef, paymentRef: `${handle}-in1`, amountCents: 500 },
      { type: "subscription.renewed", eventId: `${handle}-s2`, subscriptionRef: subRef, paymentRef: `${handle}-in2`, amountCents: 500 },
    ]);
    const sub = await db.subscription.findUniqueOrThrow({ where: { providerRef: subRef }, include: { orders: true } });
    expect(sub.status).toBe("ACTIVE");
    expect(sub.orders).toHaveLength(2);

    await applyPaymentEvents("mock", [{ type: "payment.failed", eventId: `${handle}-s3`, subscriptionRef: subRef }]);
    expect((await db.subscription.findUniqueOrThrow({ where: { providerRef: subRef } })).status).toBe("PAST_DUE");
    await applyPaymentEvents("mock", [{ type: "subscription.canceled", eventId: `${handle}-s4`, subscriptionRef: subRef }]);
    expect((await db.subscription.findUniqueOrThrow({ where: { providerRef: subRef } })).status).toBe("CANCELED");
  });

  it("a refund takes the creator's share back and returns the fee", async () => {
    const before = (await creatorBalance(creatorId)).owedCents;
    await applyPaymentEvents("mock", [{ type: "refund.succeeded", eventId: `${handle}-r1`, paymentRef: `${handle}-pidup`, amountCents: 1000 }]);
    const after = (await creatorBalance(creatorId)).owedCents;
    expect(before - after).toBe(900);
    const order = await db.order.findUniqueOrThrow({ where: { paymentRef: `${handle}-pidup` } });
    expect(order.status).toBe("REFUNDED");
  });
});
