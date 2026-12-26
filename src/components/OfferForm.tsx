import { saveOfferAction } from "@/app/dashboard/actions";

export interface OfferFormValues {
  id?: string;
  title: string;
  description: string;
  bullets: string[];
  kind: "ONE_TIME" | "SUBSCRIPTION";
  interval: string | null;
  category: "STANDARD" | "HEALTH";
  priceCents: number;
  featured: boolean;
}

export const EMPTY_OFFER: OfferFormValues = {
  title: "", description: "", bullets: [], kind: "ONE_TIME", interval: "month", category: "STANDARD", priceCents: 0, featured: false,
};

export function OfferForm({ offer }: { offer: OfferFormValues }) {
  return (
    <form action={saveOfferAction} className="panel offer-editor">
      {offer.id && <input type="hidden" name="id" value={offer.id} />}
      <label className="field">
        Title
        <input name="title" required maxLength={80} defaultValue={offer.title} placeholder="e.g. The full archive" />
      </label>
      <label className="field">
        One-line description
        <input name="description" maxLength={300} defaultValue={offer.description} placeholder="What buyers get, in a sentence" />
      </label>
      <label className="field">
        What's included (one per line, up to 6)
        <textarea name="bullets" rows={3} defaultValue={offer.bullets.join("\n")} />
      </label>

      <fieldset className="field">
        <legend>Payment type</legend>
        <label className="choice"><input type="radio" name="kind" value="ONE_TIME" defaultChecked={offer.kind === "ONE_TIME"} /> One-time payment</label>
        <label className="choice"><input type="radio" name="kind" value="SUBSCRIPTION" defaultChecked={offer.kind === "SUBSCRIPTION"} /> Subscription</label>
      </fieldset>

      <div className="row">
        <label className="field">
          Price (USD)
          <input name="price" inputMode="decimal" required placeholder="9" defaultValue={offer.priceCents ? (offer.priceCents / 100).toString() : ""} />
        </label>
        <label className="field">
          Billed (subscriptions)
          <select name="interval" defaultValue={offer.interval ?? "month"}>
            <option value="month">Monthly</option>
            <option value="year">Yearly</option>
          </select>
        </label>
      </div>

      <fieldset className="field">
        <legend>Category</legend>
        <label className="choice"><input type="radio" name="category" value="STANDARD" defaultChecked={offer.category === "STANDARD"} /> Standard (videos, downloads, memberships)</label>
        <label className="choice"><input type="radio" name="category" value="HEALTH" defaultChecked={offer.category === "HEALTH"} /> Health product (supplements, peptides)</label>
        <small className="muted">Health products use a separate payment processor and pay out after a hold period.</small>
      </fieldset>

      <label className="choice"><input type="checkbox" name="featured" defaultChecked={offer.featured} /> Feature this deal at the top of my page</label>

      <button className="btn block" type="submit">{offer.id ? "Save deal" : "Add deal"}</button>
      {offer.id && <p className="muted small">Price changes apply to new buyers. Current subscribers keep their price.</p>}
    </form>
  );
}
