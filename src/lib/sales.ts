import { db } from "./db";
import { creatorBalance } from "./ledger";

export interface SourceRow {
  source: string;
  views: number;
  sales: number;
  revenueCents: number;
}

/** Merge page views and paid orders by UTM source. Exported for tests. */
export function mergeSources(
  views: Array<{ utmSource: string | null; _count: { _all: number } }>,
  orders: Array<{ utmSource: string | null; _count: { _all: number }; _sum: { amountCents: number | null } }>,
): SourceRow[] {
  const rows = new Map<string, SourceRow>();
  const row = (s: string | null) => {
    const key = s?.trim().toLowerCase() || "direct";
    if (!rows.has(key)) rows.set(key, { source: key, views: 0, sales: 0, revenueCents: 0 });
    return rows.get(key)!;
  };
  for (const v of views) row(v.utmSource).views += v._count._all;
  for (const o of orders) {
    const r = row(o.utmSource);
    r.sales += o._count._all;
    r.revenueCents += o._sum.amountCents ?? 0;
  }
  return [...rows.values()].sort((a, b) => b.revenueCents - a.revenueCents || b.views - a.views);
}

export async function salesSummary(creator: { id: string; handle: string }, days = 30) {
  const since = new Date(Date.now() - days * 86_400_000);
  const paid = { creatorId: creator.id, status: { in: ["PAID", "REFUNDED", "DISPUTED"] as ("PAID" | "REFUNDED" | "DISPUTED")[] } };

  const [period, allTime, activeSubs, recent, views, orderSources, balance] = await Promise.all([
    db.order.aggregate({ where: { ...paid, paidAt: { gte: since } }, _sum: { amountCents: true, feeCents: true }, _count: { _all: true } }),
    db.order.aggregate({ where: paid, _sum: { amountCents: true, feeCents: true }, _count: { _all: true } }),
    db.subscription.count({ where: { creatorId: creator.id, status: "ACTIVE" } }),
    db.order.findMany({
      where: paid,
      orderBy: { paidAt: "desc" },
      take: 10,
      include: { offer: { select: { title: true, kind: true } } },
    }),
    db.pageView.groupBy({ by: ["utmSource"], where: { handle: creator.handle, createdAt: { gte: since } }, _count: { _all: true } }),
    db.order.groupBy({ by: ["utmSource"], where: { ...paid, paidAt: { gte: since } }, _count: { _all: true }, _sum: { amountCents: true } }),
    creatorBalance(creator.id),
  ]);

  return {
    days,
    period: {
      sales: period._count._all,
      grossCents: period._sum.amountCents ?? 0,
      feeCents: period._sum.feeCents ?? 0,
    },
    allTime: { sales: allTime._count._all, grossCents: allTime._sum.amountCents ?? 0 },
    activeSubs,
    recent,
    sources: mergeSources(views, orderSources),
    balance,
  };
}
