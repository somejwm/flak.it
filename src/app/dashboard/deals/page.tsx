import Link from "next/link";
import { CopyLink } from "@/components/CopyLink";
import { db } from "@/lib/db";
import { requireCreator } from "@/lib/auth/session";
import { sellable } from "@/lib/checkout";
import { formatPrice } from "@/lib/money";
import { Flash } from "@/components/Flash";
import { toggleOfferAction } from "../actions";

export default async function Deals({ searchParams }: { searchParams: Promise<{ saved?: string; error?: string }> }) {
  const { creator } = await requireCreator();
  const sp = await searchParams;
  const offers = await db.offer.findMany({ where: { creatorId: creator.id }, orderBy: [{ featured: "desc" }, { sortOrder: "asc" }] });

  return (
    <>
      <div className="row-between">
        <h1>Deals</h1>
        <Link className="btn" href="/dashboard/deals/new">New deal</Link>
      </div>
      <Flash {...sp} />
      {offers.length === 0 && <p className="empty">Add a deal to get a payment link you can share.</p>}
      <div className="list">
        {offers.map((o) => (
          <div key={o.id} className={`list-item${o.active ? "" : " off"}`}>
            <div>
              <strong>{o.title}</strong>
              {o.featured && <span className="pill">Featured</span>}
              {o.category === "HEALTH" && <span className="pill warn">Health product</span>}
              {!o.active && <span className="pill">Hidden</span>}
              {o.active && !sellable(creator, o) && <span className="pill warn">Coming soon</span>}
              <div className="muted small">
                {formatPrice(o.priceCents, o.currency, o.kind === "SUBSCRIPTION" ? o.interval : null)}
                {o.kind === "ONE_TIME" ? " one time" : ""}
                {o.active && (
                  <a className="page-url" href={`/${creator.handle}?offer=${o.slug}`} target="_blank" rel="noopener">
                    flak.it/{creator.handle}?offer={o.slug} ↗
                  </a>
                )}
              </div>
            </div>
            <div className="row-actions">
              {o.active && <CopyLink path={`/${creator.handle}?offer=${o.slug}`} />}
              <Link className="btn ghost sm" href={`/dashboard/deals/${o.id}`}>Edit</Link>
              <form action={toggleOfferAction}>
                <input type="hidden" name="id" value={o.id} />
                <button className="btn ghost sm" type="submit">{o.active ? "Hide" : "Show"}</button>
              </form>
            </div>
          </div>
        ))}
      </div>
    </>
  );
}
