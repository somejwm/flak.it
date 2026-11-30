import type { PaymentProvider, ProviderId, Slot } from "./types";
import { PaymentConfigError } from "./types";
import { stripeProvider } from "./stripe";
import { mockProvider } from "./mock";
import { authorizeNetProvider } from "./authorizenet";

export * from "./types";

const PROVIDERS: Record<ProviderId, PaymentProvider> = {
  stripe: stripeProvider,
  mock: mockProvider,
  authorizenet: authorizeNetProvider,
};

/** Which slot an offer's category uses. Health products never go through Stripe. */
export function slotForCategory(category: "STANDARD" | "HEALTH"): Slot {
  return category === "HEALTH" ? "highRisk" : "mainstream";
}

const SLOT_ALLOWED: Record<Slot, ProviderId[]> = {
  mainstream: ["stripe", "mock"],
  // Stripe is deliberately not allowed here: restricted products through Stripe risk a ban.
  highRisk: ["authorizenet", "mock"],
};

export function providerIdForSlot(slot: Slot, env: NodeJS.ProcessEnv = process.env): ProviderId {
  const raw = (slot === "mainstream" ? env.PAYMENT_PROVIDER_MAINSTREAM : env.PAYMENT_PROVIDER_HIGHRISK) ?? "mock";
  const id = raw.trim().toLowerCase() as ProviderId;
  if (!SLOT_ALLOWED[slot].includes(id)) {
    throw new PaymentConfigError(`Provider "${raw}" is not allowed in the ${slot} slot.`);
  }
  return id;
}

export function providerForSlot(slot: Slot): PaymentProvider {
  return PROVIDERS[providerIdForSlot(slot)];
}

export function providerById(id: string): PaymentProvider | null {
  return (PROVIDERS as Record<string, PaymentProvider | undefined>)[id] ?? null;
}

export function holdDays(slot: Slot, env: NodeJS.ProcessEnv = process.env): number {
  const raw = Number(slot === "mainstream" ? env.HOLD_DAYS_MAINSTREAM ?? 0 : env.HOLD_DAYS_HIGHRISK ?? 30);
  return Number.isFinite(raw) && raw >= 0 ? raw : 0;
}
