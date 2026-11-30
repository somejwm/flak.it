import { db } from "./db";
import { providerForSlot, PaymentConfigError } from "./payments";
import { appUrl } from "./url";

/** The provider creators connect to for mainstream-slot payouts, if it supports that. */
export function payoutProvider() {
  const provider = providerForSlot("mainstream");
  return provider.payouts ? provider : null;
}

export async function startPayoutSetup(creator: { id: string; payoutProvider: string | null; payoutAccountRef: string | null }, email: string): Promise<string> {
  const provider = payoutProvider();
  if (!provider?.payouts) throw new PaymentConfigError("Payout setup is not available with the current payment provider.");
  // An account made with another provider can't be reused after a switch.
  const existing = creator.payoutProvider === provider.id ? creator.payoutAccountRef : null;
  const { url, accountRef } = await provider.payouts.startOnboarding({
    creatorId: creator.id,
    email,
    existingAccountRef: existing,
    returnUrl: `${appUrl()}/dashboard/payouts/return`,
    refreshUrl: `${appUrl()}/dashboard/payouts/refresh`,
  });
  if (accountRef !== existing) {
    await db.creator.update({
      where: { id: creator.id },
      data: { payoutProvider: provider.id, payoutAccountRef: accountRef, payoutsEnabled: false },
    });
  }
  return url;
}

/** Ask the provider for the latest account status and store it. */
export async function refreshPayoutStatus(creator: { id: string; payoutProvider: string | null; payoutAccountRef: string | null }) {
  const provider = payoutProvider();
  if (!provider?.payouts || !creator.payoutAccountRef || creator.payoutProvider !== provider.id) {
    return { payoutsEnabled: false, detailsSubmitted: false };
  }
  const status = await provider.payouts.accountStatus(creator.payoutAccountRef);
  await db.creator.update({ where: { id: creator.id }, data: { payoutsEnabled: status.payoutsEnabled } });
  return status;
}

export async function payoutDashboardUrl(creator: { payoutProvider: string | null; payoutAccountRef: string | null }) {
  const provider = payoutProvider();
  if (!provider?.payouts || !creator.payoutAccountRef || creator.payoutProvider !== provider.id) return null;
  return provider.payouts.dashboardUrl(creator.payoutAccountRef);
}
