import { db } from "@/lib/db";
import { requireCreator } from "@/lib/auth/session";
import { formatPrice } from "@/lib/money";
import { checkoutAvailable } from "@/lib/payments";
import { creatorBalance } from "@/lib/ledger";
import { payoutDashboardUrl, payoutProvider } from "@/lib/payouts";
import { Flash } from "@/components/Flash";
import { startPayoutsAction } from "../actions";

export default async function Payouts({ searchParams }: { searchParams: Promise<{ error?: string; done?: string }> }) {
  const { creator } = await requireCreator();
  const sp = await searchParams;
  const provider = payoutProvider();
  const connected = Boolean(provider && creator.payoutProvider === provider.id && creator.payoutAccountRef);
  const dashboardUrl = connected && creator.payoutsEnabled ? await payoutDashboardUrl(creator) : null;
  const [balance, healthDeals] = await Promise.all([
    creatorBalance(creator.id),
    db.offer.count({ where: { creatorId: creator.id, category: "HEALTH" } }),
  ]);

  return (
    <>
      <h1>Payouts</h1>
      <Flash error={sp.error} />

      <div className="panel">
        <h2 style={{ marginTop: 0 }}>Standard deals</h2>
        {!checkoutAvailable("mainstream") ? (
          <p className="muted">FLAK.IT hasn’t enabled standard payments yet. Payout setup will be available here when payments go live.</p>
        ) : !provider ? (
          <p className="muted">Payouts for standard deals are handled by FLAK.it from its ledger with the current payment setup.</p>
        ) : creator.payoutsEnabled ? (
          <>
            <p><span className="pill ok">Payouts on</span> Buyers' payments go straight to your account, minus the FLAK.it fee.</p>
            {dashboardUrl && <a className="btn ghost" href={dashboardUrl} target="_blank" rel="noopener">Open payout dashboard ↗</a>}
            {provider.id === "mock" && <p className="muted small">Test mode: payout account is simulated.</p>}
          </>
        ) : (
          <>
            <p>
              {connected
                ? "You started setting up payouts but haven't finished. Pick up where you left off."
                : "Connect a payout account so buyers can pay you. It takes about 5 minutes: your name, a bank account and tax details, collected by our payment partner."}
            </p>
            <form action={startPayoutsAction}>
              <button className="btn" type="submit">{connected ? "Finish payout setup" : "Set up payouts"}</button>
            </form>
          </>
        )}
      </div>

      {(healthDeals > 0 || balance.owedCents !== 0) && (
        <div className="panel" style={{ marginTop: 16 }}>
          <h2 style={{ marginTop: 0 }}>Paid by FLAK.it</h2>
          <p className="muted">{checkoutAvailable("highRisk")
            ? "Health-product sales go through a separate processor. FLAK.IT holds your share for a set period, then pays you out."
            : "Health-product checkout is currently unavailable. Buyers will see “Coming soon”."}</p>
          <div className="tiles">
            <div className="tile"><div className="tile-label">Owed to you</div><div className="tile-value">{formatPrice(balance.owedCents)}</div></div>
            <div className="tile"><div className="tile-label">Ready to pay out</div><div className="tile-value">{formatPrice(balance.availableCents)}</div></div>
          </div>
        </div>
      )}
    </>
  );
}
