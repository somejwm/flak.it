import Stripe from "stripe";
import type { CheckoutInput, PaymentEvent, PaymentProvider, WebhookRequest } from "./types";
import { PaymentConfigError } from "./types";

let client: Stripe | null = null;

function stripe(): Stripe {
  const key = process.env.STRIPE_SECRET_KEY;
  if (!key) throw new PaymentConfigError("STRIPE_SECRET_KEY is not set.");
  client ??= new Stripe(key);
  return client;
}

/** Stripe ids can arrive as a string or an expanded object. */
function idOf(v: unknown): string | null {
  if (!v) return null;
  if (typeof v === "string") return v;
  if (typeof v === "object" && "id" in (v as Record<string, unknown>)) return String((v as { id: unknown }).id);
  return null;
}

/** Newer Stripe API versions moved invoice.subscription under invoice.parent. Handle both. */
function invoiceSubscriptionId(invoice: Record<string, unknown>): string | null {
  const direct = idOf(invoice.subscription);
  if (direct) return direct;
  const parent = invoice.parent as { subscription_details?: { subscription?: unknown } } | undefined;
  return idOf(parent?.subscription_details?.subscription);
}

function invoicePeriodEnd(invoice: Record<string, unknown>): Date | null {
  const lines = (invoice.lines as { data?: Array<{ period?: { end?: number } }> } | undefined)?.data;
  const end = lines?.[0]?.period?.end;
  return end ? new Date(end * 1000) : null;
}

/** Pure translation of a Stripe event into flak.it payment events. Exported for tests. */
export function stripeEventToPaymentEvents(event: Stripe.Event): PaymentEvent[] {
  const obj = event.data.object as unknown as Record<string, unknown>;
  switch (event.type) {
    case "checkout.session.completed": {
      const orderId = (obj.client_reference_id as string | null) ?? (obj.metadata as Record<string, string> | null)?.orderId;
      if (!orderId) return [];
      const email = (obj.customer_details as { email?: string } | null)?.email ?? null;
      const amountCents = (obj.amount_total as number | null) ?? 0;
      if (obj.mode === "subscription") {
        const subscriptionRef = idOf(obj.subscription);
        if (!subscriptionRef) return [];
        return [{
          type: "subscription.started", eventId: event.id, orderId, subscriptionRef,
          paymentRef: idOf(obj.invoice) ?? `${subscriptionRef}:first`, amountCents, buyerEmail: email,
        }];
      }
      if (obj.payment_status !== "paid") return [];
      return [{
        type: "payment.succeeded", eventId: event.id, orderId,
        paymentRef: idOf(obj.payment_intent) ?? String(obj.id), amountCents, buyerEmail: email,
      }];
    }
    case "invoice.paid": {
      // The first invoice is covered by checkout.session.completed.
      if (obj.billing_reason === "subscription_create") return [];
      const subscriptionRef = invoiceSubscriptionId(obj);
      if (!subscriptionRef) return [];
      return [{
        type: "subscription.renewed", eventId: event.id, subscriptionRef, paymentRef: String(obj.id),
        amountCents: (obj.amount_paid as number) ?? 0, currentPeriodEnd: invoicePeriodEnd(obj),
      }];
    }
    case "invoice.payment_failed": {
      const subscriptionRef = invoiceSubscriptionId(obj);
      return subscriptionRef ? [{ type: "payment.failed", eventId: event.id, subscriptionRef }] : [];
    }
    case "customer.subscription.deleted":
      return [{ type: "subscription.canceled", eventId: event.id, subscriptionRef: String(obj.id) }];
    case "charge.refunded": {
      const paymentRef = idOf(obj.payment_intent);
      if (!paymentRef) return [];
      return [{ type: "refund.succeeded", eventId: event.id, paymentRef, amountCents: (obj.amount_refunded as number) ?? 0 }];
    }
    case "charge.dispute.created": {
      const paymentRef = idOf(obj.payment_intent);
      if (!paymentRef) return [];
      return [{ type: "dispute.opened", eventId: event.id, paymentRef, amountCents: (obj.amount as number) ?? 0 }];
    }
    case "account.updated":
      return [{ type: "account.updated", eventId: event.id, accountRef: String(obj.id), payoutsEnabled: Boolean(obj.payouts_enabled) }];
    default:
      return [];
  }
}

export const stripeProvider: PaymentProvider = {
  id: "stripe",
  splitsPayouts: true,

  async createCheckout(input: CheckoutInput) {
    const destination = input.creator.payoutAccountRef;
    const recurring = input.kind === "SUBSCRIPTION";
    const lineItem: Stripe.Checkout.SessionCreateParams.LineItem = {
      quantity: 1,
      price_data: {
        currency: input.currency,
        unit_amount: input.amountCents,
        product_data: { name: input.title, ...(input.description ? { description: input.description } : {}) },
        ...(recurring ? { recurring: { interval: input.interval ?? "month" } } : {}),
      },
    };
    const metadata = { orderId: input.orderId, creatorId: input.creator.id };

    const params: Stripe.Checkout.SessionCreateParams = {
      mode: recurring ? "subscription" : "payment",
      branding_settings: {
        background_color: "#0c0a11",
        button_color: "#b899ff",
        border_style: "pill",
        icon: { type: "url", url: "https://flak.it/assets/flak-share.png" },
      },
      line_items: [lineItem],
      client_reference_id: input.orderId,
      metadata,
      success_url: input.successUrl,
      cancel_url: input.cancelUrl,
    };

    // Destination charges: the creator's share goes to their Connect account, flak.it keeps the fee.
    if (recurring) {
      params.subscription_data = {
        metadata,
        ...(destination ? { application_fee_percent: input.feeBps / 100, transfer_data: { destination } } : {}),
      };
    } else {
      params.payment_intent_data = {
        metadata,
        ...(destination ? { application_fee_amount: input.feeCents, transfer_data: { destination } } : {}),
      };
    }

    const session = await stripe().checkout.sessions.create(params);
    if (!session.url) throw new Error("Stripe did not return a Checkout URL.");
    return { url: session.url, checkoutRef: session.id };
  },

  payouts: {
    async startOnboarding({ creatorId, email, existingAccountRef, returnUrl, refreshUrl }) {
      const s = stripe();
      const accountRef =
        existingAccountRef ??
        (
          await s.accounts.create({
            type: "express",
            email,
            capabilities: { card_payments: { requested: true }, transfers: { requested: true } },
            metadata: { creatorId },
          })
        ).id;
      const link = await s.accountLinks.create({
        account: accountRef,
        type: "account_onboarding",
        return_url: returnUrl,
        refresh_url: refreshUrl,
      });
      return { url: link.url, accountRef };
    },
    async accountStatus(accountRef) {
      const account = await stripe().accounts.retrieve(accountRef);
      return { payoutsEnabled: Boolean(account.payouts_enabled), detailsSubmitted: Boolean(account.details_submitted) };
    },
    async dashboardUrl(accountRef) {
      try {
        return (await stripe().accounts.createLoginLink(accountRef)).url;
      } catch {
        return null; // not available until onboarding is complete
      }
    },
  },

  async cancelSubscription(subscriptionRef: string) {
    await stripe().subscriptions.cancel(subscriptionRef);
  },

  async refund(paymentRef: string, amountCents?: number) {
    // reverse_transfer pulls the creator's share back from their Connect account.
    await stripe().refunds.create({
      payment_intent: paymentRef,
      ...(amountCents ? { amount: amountCents } : {}),
      reverse_transfer: true,
      refund_application_fee: true,
    });
  },

  async parseWebhook(req: WebhookRequest) {
    const secret = process.env.STRIPE_WEBHOOK_SECRET;
    if (!secret) throw new PaymentConfigError("STRIPE_WEBHOOK_SECRET is not set.");
    const signature = req.headers.get("stripe-signature");
    if (!signature) throw new Error("Missing Stripe signature.");
    const event = stripe().webhooks.constructEvent(req.rawBody, signature, secret);
    return stripeEventToPaymentEvents(event);
  },
};
