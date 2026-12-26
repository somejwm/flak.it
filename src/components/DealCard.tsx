import { formatPrice } from "@/lib/money";

export interface DealCardOffer {
  id: string;
  title: string;
  description: string;
  bullets: string[];
  kind: "ONE_TIME" | "SUBSCRIPTION";
  priceCents: number;
  currency: string;
  interval: string | null;
}

export interface Utm { utm_source?: string; utm_medium?: string; utm_campaign?: string }

export function DealCard({ offer, featured, utm, disabled }: { offer: DealCardOffer; featured?: boolean; utm: Utm; disabled?: boolean }) {
  const price = formatPrice(offer.priceCents, offer.currency, offer.kind === "SUBSCRIPTION" ? offer.interval ?? "month" : null);
  const cta = offer.kind === "SUBSCRIPTION" ? "Subscribe" : featured ? "Get it now" : "Get it";
  return (
    <form action="/api/checkout" method="post" className={featured ? "deal featured" : "deal"}>
      <input type="hidden" name="offerId" value={offer.id} />
      {utm.utm_source && <input type="hidden" name="utm_source" value={utm.utm_source} />}
      {utm.utm_medium && <input type="hidden" name="utm_medium" value={utm.utm_medium} />}
      {utm.utm_campaign && <input type="hidden" name="utm_campaign" value={utm.utm_campaign} />}
      {featured && <div className="tag">{offer.kind === "SUBSCRIPTION" ? "Membership" : "Featured deal"}</div>}
      {featured ? <h2>{offer.title}</h2> : <h3>{offer.title}</h3>}
      {offer.description && <div className="muted">{offer.description}</div>}
      {featured && offer.bullets.length > 0 && (
        <ul>{offer.bullets.map((b) => <li key={b}>{b}</li>)}</ul>
      )}
      {featured ? (
        <>
          <div className="price">{price}{offer.kind === "ONE_TIME" && <span className="muted small"> one time</span>}</div>
          <button className="btn block" type="submit" disabled={disabled}>{disabled ? "Coming soon" : <>{cta} <span aria-hidden="true">→</span></>}</button>
        </>
      ) : (
        <div className="deal-row">
          <div className="price">{price}</div>
          <button className="btn" type="submit" disabled={disabled}>{disabled ? "Coming soon" : cta}</button>
        </div>
      )}
    </form>
  );
}
