import Link from "next/link";
import { accentStyle } from "@/lib/color";
import { db } from "@/lib/db";
import { formatPrice } from "@/lib/money";

export const dynamic = "force-dynamic";
export const metadata = { title: "Thanks", robots: { index: false } };

export default async function Thanks({ searchParams }: { searchParams: Promise<{ order?: string }> }) {
  const { order: orderId } = await searchParams;
  const order = orderId
    ? await db.order.findUnique({ where: { id: orderId }, include: { offer: true, creator: true } })
    : null;

  if (!order) {
    return (
      <main className="wrap"><div className="panel"><h1>Thanks!</h1><p className="muted">We couldn't find that order.</p></div></main>
    );
  }

  const paid = order.status === "PAID";
  const price = formatPrice(order.amountCents, order.currency, order.offer.kind === "SUBSCRIPTION" ? order.offer.interval : null);

  return (
    <main className="wrap" style={accentStyle(order.creator.accentColor)}>
      <div className="panel">
        <h1 style={{ marginTop: 0 }}>{paid ? "You're in." : "Payment processing…"}</h1>
        <p>
          <strong>{order.offer.title}</strong> from {order.creator.displayName}, {price}.
        </p>
        <p className="muted">
          {paid
            ? `Payment confirmed${order.buyerEmail ? ` for ${order.buyerEmail}` : ""}.`
            : "This usually takes a few seconds. Refresh this page to check."}
        </p>
        <Link className="btn ghost" style={{ display: "inline-block", marginTop: 8 }} href={`/${order.creator.handle}`}>Back to {order.creator.displayName}</Link>
      </div>
    </main>
  );
}
