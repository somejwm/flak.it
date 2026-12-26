import { SiteHeader, StationLabel } from "@/components/Brand";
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
      <>
        <SiteHeader />
        <main className="wrap">
          <div className="panel">
            <h1>Order unavailable</h1>
            <p className="muted">We couldn't find that order.</p>
            <Link className="btn" href="/account">Your purchases</Link>
          </div>
        </main>
      </>
    );
  }

  const paid = order.status === "PAID";
  const price = formatPrice(order.amountCents, order.currency, order.offer.kind === "SUBSCRIPTION" ? order.offer.interval : null);

  return (
    <>
      <SiteHeader />
      <main className="wrap" style={accentStyle(order.creator.accentColor)}>
        <div className="panel">
          <StationLabel>Order status</StationLabel>
          <h1>{paid ? "You're in." : "Payment processing…"}</h1>
          <p>
            <strong>{order.offer.title}</strong> from {order.creator.displayName}, {price}.
          </p>
          <p className="muted">
            {paid
              ? `Payment confirmed${order.buyerEmail ? ` for ${order.buyerEmail}` : ""}.`
              : "This usually takes a few seconds. Refresh this page to check."}
          </p>
          <Link className="btn" href={`/${order.creator.handle}`}>Back to {order.creator.displayName}</Link>
        </div>
      </main>
    </>
  );
}
