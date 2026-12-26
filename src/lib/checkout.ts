import { db } from "./db";
import { feeFor, platformFeeBps } from "./money";
import { checkoutAvailable, providerForSlot, slotForCategory } from "./payments";
import { appUrl } from "./url";

export interface StartCheckoutInput {
  offerId: string;
  utm?: { source?: string | null; medium?: string | null; campaign?: string | null };
}

/**
 * Whether an offer can take payments right now. On Stripe, a creator must finish payout
 * setup first so their share goes straight to them instead of piling up in flak.it's account.
 */
export function sellable(creator: { payoutsEnabled: boolean }, offer: { category: "STANDARD" | "HEALTH" }): boolean {
  const slot = slotForCategory(offer.category);
  if (!checkoutAvailable(slot)) return false;
  const provider = providerForSlot(slot);
  return !provider.splitsPayouts || creator.payoutsEnabled;
}

/** Create a pending order and hand the buyer to the right provider's checkout. */
export async function startCheckout({ offerId, utm }: StartCheckoutInput): Promise<string> {
  const offer = await db.offer.findUnique({ where: { id: offerId }, include: { creator: true } });
  if (!offer || !offer.active) throw new Error("This deal is not available.");

  if (!sellable(offer.creator, offer)) throw new Error("Checkout is not available for this deal yet.");
  const slot = slotForCategory(offer.category);
  const provider = providerForSlot(slot);
  const bps = platformFeeBps();
  const feeCents = feeFor(offer.priceCents, bps);
  const clip = (v?: string | null) => (v ? v.slice(0, 100) : null);

  const order = await db.order.create({
    data: {
      offerId: offer.id, creatorId: offer.creatorId, amountCents: offer.priceCents, feeCents,
      currency: offer.currency, slot, provider: provider.id,
      utmSource: clip(utm?.source), utmMedium: clip(utm?.medium), utmCampaign: clip(utm?.campaign),
    },
  });

  const { url, checkoutRef } = await provider.createCheckout({
    orderId: order.id,
    kind: offer.kind,
    title: `${offer.title} · ${offer.creator.displayName}`,
    description: offer.description || undefined,
    amountCents: offer.priceCents,
    currency: offer.currency,
    interval: (offer.interval as "month" | "year" | null) ?? null,
    feeCents,
    feeBps: bps,
    creator: { id: offer.creator.id, handle: offer.creator.handle, payoutAccountRef: offer.creator.payoutProvider === "stripe" ? offer.creator.payoutAccountRef : null },
    successUrl: `${appUrl()}/thanks?order=${order.id}`,
    cancelUrl: `${appUrl()}/${offer.creator.handle}?offer=${offer.slug}`,
  });

  await db.order.update({ where: { id: order.id }, data: { checkoutRef } });
  return url;
}
