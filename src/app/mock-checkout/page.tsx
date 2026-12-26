import { SiteHeader, StationLabel } from "@/components/Brand";
import { accentStyle } from "@/lib/color";
import { notFound, redirect } from "next/navigation";
import { db } from "@/lib/db";
import { formatPrice } from "@/lib/money";
import { applyPaymentEvents } from "@/lib/ledger";
import { mockAllowed } from "@/lib/payments/mock";
import type { PaymentEvent } from "@/lib/payments";

export const dynamic = "force-dynamic";
export const metadata = { title: "Test checkout", robots: { index: false } };

async function pay(formData: FormData) {
  "use server";
  if (!mockAllowed()) throw new Error("Mock payments are disabled.");
  const orderId = String(formData.get("orderId"));
  const email = String(formData.get("email") || "buyer@example.com");
  const order = await db.order.findUniqueOrThrow({ where: { id: orderId }, include: { offer: true } });
  const stamp = Date.now();
  const events: PaymentEvent[] =
    order.offer.kind === "SUBSCRIPTION"
      ? [{
          type: "subscription.started", eventId: `mock_evt_${stamp}`, orderId, subscriptionRef: `mock_sub_${orderId}`,
          paymentRef: `mock_pay_${orderId}`, amountCents: order.amountCents, buyerEmail: email,
          currentPeriodEnd: new Date(stamp + 30 * 86_400_000),
        }]
      : [{ type: "payment.succeeded", eventId: `mock_evt_${stamp}`, orderId, paymentRef: `mock_pay_${orderId}`, amountCents: order.amountCents, buyerEmail: email }];
  await applyPaymentEvents("mock", events);
  redirect(`/thanks?order=${orderId}`);
}

export default async function MockCheckout({ searchParams }: { searchParams: Promise<{ order?: string }> }) {
  if (!mockAllowed()) notFound();
  const { order: orderId } = await searchParams;
  const order = orderId ? await db.order.findUnique({ where: { id: orderId }, include: { offer: true, creator: true } }) : null;
  if (!order) notFound();
  const price = formatPrice(order.amountCents, order.currency, order.offer.kind === "SUBSCRIPTION" ? order.offer.interval : null);

  return (
    <>
      <SiteHeader />
      <main className="wrap" style={accentStyle(order.creator.accentColor)}>
        <div className="notice">Test checkout. No real money moves. Slot: {order.slot}, provider: {order.provider}.</div>
        <form action={pay} className="panel">
          <input type="hidden" name="orderId" value={order.id} />
          <StationLabel>Checkout</StationLabel>
          <div className="muted">{order.creator.displayName}</div>
          <h1 style={{ margin: "4px 0 8px" }}>{order.offer.title}</h1>
          <div className="price">{price}</div>
          <label className="field">
            Email
            <input name="email" type="email" defaultValue="buyer@example.com" />
          </label>
          <div className="row" style={{ marginTop: 18 }}>
            <a className="btn ghost" href={`/${order.creator.handle}?offer=${order.offer.slug}`}>Cancel</a>
            <button className="btn" type="submit">Pay {price}</button>
          </div>
        </form>
      </main>
    </>
  );
}
