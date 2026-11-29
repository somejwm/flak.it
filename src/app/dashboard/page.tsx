import Link from "next/link";
import { requireCreator } from "@/lib/auth/session";
import { formatPrice } from "@/lib/money";
import { salesSummary } from "@/lib/sales";
import { payoutProvider } from "@/lib/payouts";

const money = (c: number) => formatPrice(c);

export default async function DashboardHome() {
  const { creator } = await requireCreator();
  const s = await salesSummary(creator);
  const needsPayouts = Boolean(payoutProvider()) && !creator.payoutsEnabled;

  return (
    <>
      <h1>Sales</h1>
      {needsPayouts && (
        <div className="notice">
          Your page can't take payments until payouts are set up. <Link href="/dashboard/payouts">Set up payouts</Link>
        </div>
      )}

      <div className="tiles">
        <div className="tile"><div className="tile-label">Sales, last {s.days} days</div><div className="tile-value">{money(s.period.grossCents)}</div><div className="muted small">{s.period.sales} {s.period.sales === 1 ? "order" : "orders"}</div></div>
        <div className="tile"><div className="tile-label">You keep</div><div className="tile-value">{money(s.period.grossCents - s.period.feeCents)}</div><div className="muted small">after the {money(s.period.feeCents)} FLAK.it fee</div></div>
        <div className="tile"><div className="tile-label">Active subscribers</div><div className="tile-value">{s.activeSubs}</div></div>
        <div className="tile"><div className="tile-label">Owed to you by FLAK.it</div><div className="tile-value">{money(s.balance.owedCents)}</div><div className="muted small">{money(s.balance.availableCents)} ready to pay out</div></div>
      </div>

      <h2>Where buyers come from</h2>
      <p className="muted small">Add <code>?utm_source=tiktok</code> (or instagram, youtube…) to the link in each post or ad to see it here.</p>
      {s.sources.length === 0 ? (
        <p className="muted">No visits yet. Share flak.it/{creator.handle} to get started.</p>
      ) : (
        <div className="table-wrap">
          <table>
            <thead><tr><th>Source</th><th className="num">Visits</th><th className="num">Sales</th><th className="num">Conversion</th><th className="num">Revenue</th></tr></thead>
            <tbody>
              {s.sources.map((r) => (
                <tr key={r.source}>
                  <td>{r.source}</td>
                  <td className="num">{r.views}</td>
                  <td className="num">{r.sales}</td>
                  <td className="num">{r.views ? `${((r.sales / r.views) * 100).toFixed(1)}%` : "–"}</td>
                  <td className="num">{money(r.revenueCents)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <h2>Recent orders</h2>
      {s.recent.length === 0 ? (
        <p className="muted">No orders yet.</p>
      ) : (
        <div className="table-wrap">
          <table>
            <thead><tr><th>Date</th><th>Deal</th><th>Buyer</th><th>Status</th><th className="num">Amount</th></tr></thead>
            <tbody>
              {s.recent.map((o) => (
                <tr key={o.id}>
                  <td>{o.paidAt?.toISOString().slice(0, 10)}</td>
                  <td>{o.offer.title}{o.subscriptionId ? " (sub)" : ""}</td>
                  <td>{o.buyerEmail ?? "–"}</td>
                  <td>{o.status.toLowerCase()}</td>
                  <td className="num">{money(o.amountCents)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}
