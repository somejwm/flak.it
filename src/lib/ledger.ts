import { Prisma } from "@prisma/client";
import { db } from "./db";
import { feeFor, platformFeeBps } from "./money";
import { holdDays, providerById, type PaymentEvent, type Slot } from "./payments";

type Tx = Prisma.TransactionClient;

const DAY_MS = 86_400_000;

function availableAt(slot: string, from = new Date()): Date {
  return new Date(from.getTime() + holdDays(slot as Slot) * DAY_MS);
}

/** Ledger lines for a paid sale: creator gets the sale, pays the fee, and (on Stripe) is paid out at once. */
async function recordSale(tx: Tx, order: { id: string; creatorId: string; amountCents: number; feeCents: number; currency: string; slot: string; provider: string }) {
  const when = availableAt(order.slot);
  const base = { creatorId: order.creatorId, orderId: order.id, currency: order.currency, provider: order.provider, availableAt: when };
  const lines: Prisma.LedgerEntryCreateManyInput[] = [
    { ...base, type: "SALE", amountCents: order.amountCents },
    { ...base, type: "FEE", amountCents: -order.feeCents },
  ];
  if (providerById(order.provider)?.splitsPayouts) {
    lines.push({ ...base, type: "PROVIDER_PAYOUT", amountCents: -(order.amountCents - order.feeCents), note: "Paid by provider (Connect)" });
  }
  await tx.ledgerEntry.createMany({ data: lines });
}

async function markOrderPaid(tx: Tx, orderId: string, paymentRef: string, amountCents: number, buyerEmail?: string | null, subscriptionId?: string) {
  const order = await tx.order.findUnique({ where: { id: orderId } });
  if (!order) throw new Error(`Unknown order ${orderId}`);
  if (order.status === "PAID") return order;
  // Trust the provider's charged amount; recompute the fee if it differs from what we quoted.
  const feeCents = amountCents === order.amountCents ? order.feeCents : feeFor(amountCents);
  const paid = await tx.order.update({
    where: { id: orderId },
    data: { status: "PAID", paymentRef, amountCents, feeCents, buyerEmail: buyerEmail ?? order.buyerEmail, paidAt: new Date(), subscriptionId },
  });
  await recordSale(tx, paid);
  return paid;
}

async function applyOne(tx: Tx, provider: string, event: PaymentEvent): Promise<void> {
  switch (event.type) {
    case "payment.succeeded":
      await markOrderPaid(tx, event.orderId, event.paymentRef, event.amountCents, event.buyerEmail);
      return;

    case "subscription.started": {
      const order = await tx.order.findUnique({ where: { id: event.orderId } });
      if (!order) throw new Error(`Unknown order ${event.orderId}`);
      const sub = await tx.subscription.upsert({
        where: { providerRef: event.subscriptionRef },
        update: {},
        create: {
          offerId: order.offerId, creatorId: order.creatorId, buyerEmail: event.buyerEmail ?? order.buyerEmail,
          slot: order.slot, provider, providerRef: event.subscriptionRef, currentPeriodEnd: event.currentPeriodEnd ?? null,
        },
      });
      await markOrderPaid(tx, order.id, event.paymentRef, event.amountCents, event.buyerEmail, sub.id);
      return;
    }

    case "subscription.renewed": {
      const sub = await tx.subscription.findUnique({ where: { providerRef: event.subscriptionRef } });
      if (!sub) throw new Error(`Unknown subscription ${event.subscriptionRef}`);
      const existing = await tx.order.findUnique({ where: { paymentRef: event.paymentRef } });
      if (existing) return;
      const offer = await tx.offer.findUniqueOrThrow({ where: { id: sub.offerId } });
      const order = await tx.order.create({
        data: {
          offerId: sub.offerId, creatorId: sub.creatorId, subscriptionId: sub.id, buyerEmail: sub.buyerEmail,
          amountCents: event.amountCents, feeCents: feeFor(event.amountCents, platformFeeBps()), currency: offer.currency,
          status: "PAID", slot: sub.slot, provider: sub.provider, paymentRef: event.paymentRef, paidAt: new Date(),
        },
      });
      await recordSale(tx, order);
      await tx.subscription.update({
        where: { id: sub.id },
        data: { status: "ACTIVE", ...(event.currentPeriodEnd ? { currentPeriodEnd: event.currentPeriodEnd } : {}) },
      });
      return;
    }

    case "payment.failed":
      if (event.subscriptionRef) {
        await tx.subscription.updateMany({ where: { providerRef: event.subscriptionRef, status: "ACTIVE" }, data: { status: "PAST_DUE" } });
      }
      if (event.orderId) {
        await tx.order.updateMany({ where: { id: event.orderId, status: "PENDING" }, data: { status: "FAILED" } });
      }
      return;

    case "subscription.canceled":
      await tx.subscription.updateMany({ where: { providerRef: event.subscriptionRef }, data: { status: "CANCELED", canceledAt: new Date() } });
      return;

    case "refund.succeeded":
    case "dispute.opened": {
      const order = await tx.order.findUnique({ where: { paymentRef: event.paymentRef } });
      if (!order) throw new Error(`Unknown payment ${event.paymentRef}`);
      const amount = Math.min(event.amountCents, order.amountCents);
      const feeBack = Math.round((order.feeCents * amount) / Math.max(order.amountCents, 1));
      const base = { creatorId: order.creatorId, orderId: order.id, currency: order.currency, provider: order.provider };
      const isRefund = event.type === "refund.succeeded";
      const lines: Prisma.LedgerEntryCreateManyInput[] = [
        { ...base, type: isRefund ? "REFUND" : "DISPUTE", amountCents: -amount },
        { ...base, type: "FEE", amountCents: feeBack, note: "Fee returned" },
      ];
      // On Stripe, a refund with reverse_transfer pulls the creator's share back automatically.
      if (isRefund && providerById(order.provider)?.splitsPayouts) {
        lines.push({ ...base, type: "PROVIDER_PAYOUT", amountCents: amount - feeBack, note: "Transfer reversed by provider" });
      }
      await tx.ledgerEntry.createMany({ data: lines });
      await tx.order.update({ where: { id: order.id }, data: { status: isRefund ? "REFUNDED" : "DISPUTED" } });
      return;
    }

    case "account.updated":
      await tx.creator.updateMany({ where: { payoutAccountRef: event.accountRef }, data: { payoutsEnabled: event.payoutsEnabled } });
      return;
  }
}

function isDuplicateEvent(err: unknown): boolean {
  if (!(err instanceof Prisma.PrismaClientKnownRequestError) || err.code !== "P2002") return false;
  const meta = err.meta as { modelName?: string; target?: unknown } | undefined;
  return meta?.modelName === "WebhookEvent" || String(meta?.target ?? "").includes("eventId");
}

/**
 * Apply provider events to flak.it's own records. Each event is applied once;
 * repeats (providers retry webhooks) are skipped. Returns how many were applied.
 */
export async function applyPaymentEvents(provider: string, events: PaymentEvent[]): Promise<number> {
  let applied = 0;
  for (const event of events) {
    try {
      await db.$transaction(async (tx) => {
        await tx.webhookEvent.create({ data: { provider, eventId: event.eventId, type: event.type } });
        await applyOne(tx, provider, event);
      });
      applied++;
    } catch (err) {
      if (isDuplicateEvent(err)) continue; // already applied
      throw err;
    }
  }
  return applied;
}

/** What flak.it owes a creator: total, and the part past its hold date. */
export async function creatorBalance(creatorId: string, now = new Date()) {
  const [total, available] = await Promise.all([
    db.ledgerEntry.aggregate({ where: { creatorId }, _sum: { amountCents: true } }),
    db.ledgerEntry.aggregate({ where: { creatorId, availableAt: { lte: now } }, _sum: { amountCents: true } }),
  ]);
  return { owedCents: total._sum.amountCents ?? 0, availableCents: available._sum.amountCents ?? 0 };
}
