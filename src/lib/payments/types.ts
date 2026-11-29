// Provider-agnostic payment layer. The rest of the app only sees these types,
// so a provider can be swapped by writing one adapter and changing env settings.

export type Slot = "mainstream" | "highRisk";
export type ProviderId = "stripe" | "mock" | "authorizenet";

export interface CheckoutInput {
  orderId: string;
  kind: "ONE_TIME" | "SUBSCRIPTION";
  title: string;
  description?: string;
  amountCents: number;
  currency: string;
  interval?: "month" | "year" | null;
  feeCents: number;
  feeBps: number;
  creator: { id: string; handle: string; payoutAccountRef: string | null };
  successUrl: string;
  cancelUrl: string;
}

export interface CheckoutResult {
  url: string;
  checkoutRef: string;
}

/** Events every provider's webhooks are translated into. */
export type PaymentEvent =
  | { type: "payment.succeeded"; eventId: string; orderId: string; paymentRef: string; amountCents: number; buyerEmail?: string | null }
  | { type: "subscription.started"; eventId: string; orderId: string; subscriptionRef: string; paymentRef: string; amountCents: number; buyerEmail?: string | null; currentPeriodEnd?: Date | null }
  | { type: "subscription.renewed"; eventId: string; subscriptionRef: string; paymentRef: string; amountCents: number; currentPeriodEnd?: Date | null }
  | { type: "payment.failed"; eventId: string; orderId?: string; subscriptionRef?: string }
  | { type: "subscription.canceled"; eventId: string; subscriptionRef: string }
  | { type: "refund.succeeded"; eventId: string; paymentRef: string; amountCents: number }
  | { type: "dispute.opened"; eventId: string; paymentRef: string; amountCents: number }
  | { type: "account.updated"; eventId: string; accountRef: string; payoutsEnabled: boolean };

export interface WebhookRequest {
  rawBody: string;
  headers: Headers;
}

export interface PayoutAccountStatus {
  payoutsEnabled: boolean;
  detailsSubmitted: boolean;
}

/** Providers that pay creators directly (Stripe Connect) let creators set up a payout account. */
export interface PayoutOnboarding {
  /** Create the creator's account if needed and return the provider's hosted onboarding URL. */
  startOnboarding(input: {
    creatorId: string;
    email: string;
    existingAccountRef: string | null;
    returnUrl: string;
    refreshUrl: string;
  }): Promise<{ url: string; accountRef: string }>;
  accountStatus(accountRef: string): Promise<PayoutAccountStatus>;
  /** A link to the provider's own dashboard for the creator, if it has one. */
  dashboardUrl(accountRef: string): Promise<string | null>;
}

export interface PaymentProvider {
  id: ProviderId;
  /** True when the provider pays creators itself (Stripe Connect). False = flak.it pays out from its ledger. */
  splitsPayouts: boolean;
  /** Present when creators set up their own payout account with this provider (Stripe Connect; mock simulates it). */
  payouts?: PayoutOnboarding;
  createCheckout(input: CheckoutInput): Promise<CheckoutResult>;
  cancelSubscription(subscriptionRef: string): Promise<void>;
  refund(paymentRef: string, amountCents?: number): Promise<void>;
  /** Verify and translate a webhook. Throws if the signature is invalid. */
  parseWebhook(req: WebhookRequest): Promise<PaymentEvent[]>;
}

export class PaymentConfigError extends Error {}
