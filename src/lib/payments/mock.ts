import type { CheckoutInput, PaymentEvent, PaymentProvider, WebhookRequest } from "./types";
import { PaymentConfigError } from "./types";

/**
 * Test provider: a local fake checkout page that posts fake webhooks.
 * Lets the whole flow run with no Stripe keys. Refused in production
 * unless ALLOW_MOCK_PAYMENTS=1.
 */
export function mockAllowed(): boolean {
  return process.env.NODE_ENV !== "production" || process.env.ALLOW_MOCK_PAYMENTS === "1";
}

export const mockProvider: PaymentProvider = {
  id: "mock",
  splitsPayouts: false,

  async createCheckout(input: CheckoutInput) {
    if (!mockAllowed()) throw new PaymentConfigError("Mock payments are disabled in production.");
    const checkoutRef = `mock_cs_${input.orderId}`;
    return { url: `/mock-checkout?order=${encodeURIComponent(input.orderId)}`, checkoutRef };
  },

  async cancelSubscription() {},
  async refund() {},

  async parseWebhook(req: WebhookRequest): Promise<PaymentEvent[]> {
    if (!mockAllowed()) throw new PaymentConfigError("Mock payments are disabled in production.");
    const body = JSON.parse(req.rawBody) as { events: PaymentEvent[] };
    return body.events.map((e) => {
      const withDate = e as PaymentEvent & { currentPeriodEnd?: string | Date | null };
      if (typeof withDate.currentPeriodEnd === "string") {
        return { ...e, currentPeriodEnd: new Date(withDate.currentPeriodEnd) } as PaymentEvent;
      }
      return e;
    });
  },
};
