import type { PaymentProvider } from "./types";
import { PaymentConfigError } from "./types";

/**
 * High-risk slot adapter, NOT IMPLEMENTED YET.
 *
 * Plan (to build once a high-risk merchant account is approved):
 * - createCheckout: Authorize.net "Accept Hosted" (getHostedPaymentPageRequest) for one-time sales;
 *   for subscriptions, charge once then create an ARB subscription (or run our own renewal scheduler).
 * - parseWebhook: verify X-ANET-Signature (HMAC-SHA512 with the signature key) and map
 *   net.authorize.payment.authcapture.created, net.authorize.customer.subscription.*,
 *   net.authorize.payment.refund.created to PaymentEvent.
 * - splitsPayouts = false: creator payouts go through flak.it's ledger and a payout service.
 */
function notReady(): never {
  throw new PaymentConfigError(
    "The high-risk processor is not connected yet. Set PAYMENT_PROVIDER_HIGHRISK=mock for testing.",
  );
}

export const authorizeNetProvider: PaymentProvider = {
  id: "authorizenet",
  splitsPayouts: false,
  createCheckout: async () => notReady(),
  cancelSubscription: async () => notReady(),
  refund: async () => notReady(),
  parseWebhook: async () => notReady(),
};
