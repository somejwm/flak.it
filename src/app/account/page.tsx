import Link from "next/link";
import { requireUser } from "@/lib/auth/session";
import { logoutAction } from "@/app/login/actions";
import { Brand } from "@/components/Brand";
import { Avatar } from "@/components/Avatar";
import { formatPrice } from "@/lib/money";
import { nameFor, purchasesFor } from "@/lib/viewer";
import { saveAccountProfileAction } from "./actions";

export const dynamic = "force-dynamic";
export const metadata = { title: "Your account", robots: { index: false } };

const date = (d: Date) => d.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
const SUB_STATUS = { ACTIVE: "Active", PAST_DUE: "Payment due", CANCELED: "Canceled" } as const;

export default async function Account({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const user = await requireUser("/account");
  const sp = await searchParams;
  const { orders, subscriptions } = await purchasesFor(user.email);
  const name = nameFor(user);

  return (
    <div className="dash">
      <header className="dash-top">
        <Brand />
        <form action={logoutAction}>
          <button className="btn ghost sm" type="submit">Sign out</button>
        </form>
      </header>

      <main className="dash-main account">
        <section className="account-head">
          <Avatar name={name} url={user.avatarUrl} />
          <div>
            <p className="kicker">Your free account</p>
            <h1>{name}</h1>
            <p className="muted small">{user.email}</p>
          </div>
        </section>

        <div className="account-links">
          <a className="btn ghost" href="/#saved">Watch later</a>
          <a className="btn ghost" href="/#history">History</a>
          <a className="btn ghost" href="/#following">Following</a>
          {user.creator ? (
            <Link className="btn" href="/dashboard">Creator dashboard</Link>
          ) : (
            <Link className="btn" href="/dashboard/setup">Start a creator page</Link>
          )}
        </div>

        <h2>Profile</h2>
        {sp.saved && <p className="ok">Saved.</p>}
        {sp.error && <p className="error">{sp.error}</p>}
        <form action={saveAccountProfileAction} className="panel narrow-left">
          <label className="field">
            Display name
            <input name="displayName" defaultValue={user.displayName ?? ""} maxLength={60} placeholder={user.email.split("@")[0]} />
          </label>
          <label className="field">
            Photo URL <span className="small">(optional)</span>
            <input name="avatarUrl" type="url" defaultValue={user.avatarUrl ?? ""} placeholder="https://…" />
          </label>
          <button className="btn" type="submit">Save profile</button>
          {user.creator && (
            <p className="muted small" style={{ marginBottom: 0 }}>
              Your creator page at flak.it/{user.creator.handle} has its own name and photo, set in the{" "}
              <Link href="/dashboard/page-settings">creator dashboard</Link>.
            </p>
          )}
        </form>

        <h2>Memberships</h2>
        {subscriptions.length === 0 ? (
          <p className="muted">No memberships yet. Memberships bought with {user.email} show up here.</p>
        ) : (
          <div className="list">
            {subscriptions.map((s) => (
              <div key={s.id} className={s.status === "CANCELED" ? "list-item off" : "list-item"}>
                <div>
                  <strong>{s.offer.title}</strong>
                  <div className="muted small">
                    <a href={`/${s.creator.handle}`}>{s.creator.displayName}</a> ·{" "}
                    {formatPrice(s.offer.priceCents, s.offer.currency, s.offer.interval ?? "month")}
                    {s.currentPeriodEnd && s.status !== "CANCELED" && <> · renews {date(s.currentPeriodEnd)}</>}
                  </div>
                </div>
                <span className={s.status === "ACTIVE" ? "pill ok" : "pill warn"}>{SUB_STATUS[s.status]}</span>
              </div>
            ))}
          </div>
        )}

        <h2>Purchases</h2>
        {orders.length === 0 ? (
          <p className="muted">No purchases yet. Anything bought with {user.email} shows up here.</p>
        ) : (
          <div className="table-wrap">
            <table>
              <thead><tr><th>Date</th><th>Deal</th><th>From</th><th className="num">Amount</th></tr></thead>
              <tbody>
                {orders.map((o) => (
                  <tr key={o.id}>
                    <td>{date(o.paidAt ?? o.createdAt)}</td>
                    <td>{o.offer.title}{o.status !== "PAID" && <span className="pill warn">{o.status === "REFUNDED" ? "Refunded" : "Disputed"}</span>}</td>
                    <td><a href={`/${o.creator.handle}`}>{o.creator.displayName}</a></td>
                    <td className="num">{formatPrice(o.amountCents, o.currency)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </main>
    </div>
  );
}
