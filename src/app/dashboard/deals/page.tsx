import Link from "next/link";
import { db } from "@/lib/db";
import { requireCreator } from "@/lib/auth/session";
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
      {offers.length === 0 && <p className="muted">No deals yet. Add one to start selling.</p>}
      <div className="list">
        {offers.map((o) => (
          <div key={o.id} className={`list-item${o.active ? "" : " off"}`}>
            <div>
              <strong>{o.title}</strong>
              {o.featured && <span className="pill">Featured</span>}
              {o.category === "HEALTH" && <span className="pill warn">Health product</span>}
              {!o.active && <span className="pill">Hidden</span>}
              <div className="muted small">
                {formatPrice(o.priceCents, o.currency, o.kind === "SUBSCRIPTION" ? o.interval : null)}
                {o.kind === "ONE_TIME" ? " one time" : ""} · flak.it/{creator.handle}?offer={o.slug}
              </div>
            </div>
            <div className="row-actions">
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
