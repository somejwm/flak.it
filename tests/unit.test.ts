import { describe, expect, it } from "vitest";
import type Stripe from "stripe";
import { validateHandle } from "@/lib/handles";
import { feeFor, formatPrice } from "@/lib/money";
import { holdDays, providerIdForSlot, slotForCategory } from "@/lib/payments";
import { stripeEventToPaymentEvents } from "@/lib/payments/stripe";

describe("handles", () => {
  it("accepts simple handles and lowercases them", () => {
    expect(validateHandle("TheBench")).toEqual({ ok: true, handle: "thebench" });
    expect(validateHandle("dead-air")).toEqual({ ok: true, handle: "dead-air" });
  });
  it("rejects reserved, short and malformed handles", () => {
    for (const bad of ["login", "api", "dashboard", "ab", "-lead", "trail-", "a--b", "has space", "x".repeat(31)]) {
      expect(validateHandle(bad).ok, bad).toBe(false);
    }
  });
});

describe("money", () => {
  it("rounds fees to the cent", () => {
    expect(feeFor(900, 1000)).toBe(90);
    expect(feeFor(499, 1000)).toBe(50);
    expect(feeFor(1000, 0)).toBe(0);
  });
  it("formats prices", () => {
    expect(formatPrice(900)).toBe("$9");
    expect(formatPrice(499, "usd", "month")).toBe("$4.99 / mo");
  });
});

describe("payment slots", () => {
  it("routes health products to the high-risk slot", () => {
    expect(slotForCategory("HEALTH")).toBe("highRisk");
    expect(slotForCategory("STANDARD")).toBe("mainstream");
  });
  it("never allows Stripe in the high-risk slot", () => {
    expect(() => providerIdForSlot("highRisk", { PAYMENT_PROVIDER_HIGHRISK: "stripe" } as unknown as NodeJS.ProcessEnv)).toThrow();
    expect(providerIdForSlot("highRisk", { PAYMENT_PROVIDER_HIGHRISK: "authorizenet" } as unknown as NodeJS.ProcessEnv)).toBe("authorizenet");
    expect(providerIdForSlot("mainstream", { PAYMENT_PROVIDER_MAINSTREAM: "Stripe" } as unknown as NodeJS.ProcessEnv)).toBe("stripe");
    expect(providerIdForSlot("mainstream", {} as unknown as NodeJS.ProcessEnv)).toBe("mock");
  });
  it("holds high-risk earnings longer by default", () => {
    expect(holdDays("highRisk", {} as unknown as NodeJS.ProcessEnv)).toBe(30);
    expect(holdDays("mainstream", {} as unknown as NodeJS.ProcessEnv)).toBe(0);
  });
});

const evt = (type: string, object: Record<string, unknown>) =>
  ({ id: `evt_${type}`, type, data: { object } }) as unknown as Stripe.Event;

describe("Stripe webhook translation", () => {
  it("maps a paid one-time checkout", () => {
    const out = stripeEventToPaymentEvents(evt("checkout.session.completed", {
      id: "cs_1", mode: "payment", payment_status: "paid", client_reference_id: "ord_1",
      payment_intent: "pi_1", amount_total: 900, customer_details: { email: "a@b.co" },
    }));
    expect(out).toEqual([{ type: "payment.succeeded", eventId: "evt_checkout.session.completed", orderId: "ord_1", paymentRef: "pi_1", amountCents: 900, buyerEmail: "a@b.co" }]);
  });
  it("ignores unpaid one-time checkouts", () => {
    expect(stripeEventToPaymentEvents(evt("checkout.session.completed", { id: "cs", mode: "payment", payment_status: "unpaid", client_reference_id: "o" }))).toEqual([]);
  });
  it("maps a subscription checkout", () => {
    const [e] = stripeEventToPaymentEvents(evt("checkout.session.completed", {
      id: "cs_2", mode: "subscription", client_reference_id: "ord_2", subscription: "sub_1", invoice: "in_1", amount_total: 500,
    }));
    expect(e).toMatchObject({ type: "subscription.started", orderId: "ord_2", subscriptionRef: "sub_1", paymentRef: "in_1", amountCents: 500 });
  });
  it("maps renewals in both old and new invoice shapes, skipping the first invoice", () => {
    expect(stripeEventToPaymentEvents(evt("invoice.paid", { id: "in_0", billing_reason: "subscription_create", subscription: "sub_1" }))).toEqual([]);
    const [oldShape] = stripeEventToPaymentEvents(evt("invoice.paid", { id: "in_2", billing_reason: "subscription_cycle", subscription: "sub_1", amount_paid: 500 }));
    expect(oldShape).toMatchObject({ type: "subscription.renewed", subscriptionRef: "sub_1", paymentRef: "in_2", amountCents: 500 });
    const [newShape] = stripeEventToPaymentEvents(evt("invoice.paid", {
      id: "in_3", billing_reason: "subscription_cycle", amount_paid: 500,
      parent: { subscription_details: { subscription: "sub_9" } }, lines: { data: [{ period: { end: 1_800_000_000 } }] },
    }));
    expect(newShape).toMatchObject({ subscriptionRef: "sub_9", currentPeriodEnd: new Date(1_800_000_000_000) });
  });
  it("maps refunds, disputes, cancels and account updates", () => {
    expect(stripeEventToPaymentEvents(evt("charge.refunded", { payment_intent: "pi_1", amount_refunded: 300 }))[0]).toMatchObject({ type: "refund.succeeded", paymentRef: "pi_1", amountCents: 300 });
    expect(stripeEventToPaymentEvents(evt("charge.dispute.created", { payment_intent: "pi_1", amount: 900 }))[0]).toMatchObject({ type: "dispute.opened", amountCents: 900 });
    expect(stripeEventToPaymentEvents(evt("customer.subscription.deleted", { id: "sub_1" }))[0]).toMatchObject({ type: "subscription.canceled", subscriptionRef: "sub_1" });
    expect(stripeEventToPaymentEvents(evt("account.updated", { id: "acct_1", payouts_enabled: true }))[0]).toMatchObject({ type: "account.updated", accountRef: "acct_1", payoutsEnabled: true });
  });
});
