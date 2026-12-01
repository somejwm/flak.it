import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { headers } from "next/headers";
import { db } from "@/lib/db";
import { RESERVED_HANDLES, normalizeHandle } from "@/lib/handles";
import { Avatar } from "@/components/Avatar";
import { DealCard, type Utm } from "@/components/DealCard";
import { sellable } from "@/lib/checkout";
import { accentStyle } from "@/lib/color";
import { Brand } from "@/components/Brand";

type Params = Promise<{ handle: string }>;
type Search = Promise<Record<string, string | string[] | undefined>>;

async function loadCreator(rawHandle: string) {
  const handle = normalizeHandle(decodeURIComponent(rawHandle));
  if (RESERVED_HANDLES.has(handle)) return null;
  return db.creator.findUnique({
    where: { handle },
    include: {
      offers: { where: { active: true }, orderBy: [{ featured: "desc" }, { sortOrder: "asc" }] },
      links: { orderBy: { sortOrder: "asc" } },
    },
  });
}

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const creator = await loadCreator((await params).handle);
  if (!creator) return { title: "Not found" };
  const deal = creator.offers[0];
  return {
    title: creator.displayName,
    description: deal ? `${deal.title} from ${creator.displayName}` : creator.bio,
    openGraph: { title: `${creator.displayName} on FLAK.it`, description: creator.bio, type: "profile" },
  };
}

const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);

export default async function CreatorPage({ params, searchParams }: { params: Params; searchParams: Search }) {
  const creator = await loadCreator((await params).handle);
  if (!creator) notFound();
  const sp = await searchParams;

  const utm: Utm = {
    utm_source: one(sp.utm_source)?.slice(0, 100),
    utm_medium: one(sp.utm_medium)?.slice(0, 100),
    utm_campaign: one(sp.utm_campaign)?.slice(0, 100),
  };

  // Record the visit so sales can be compared with traffic per post or ad.
  const referrer = (await headers()).get("referer")?.slice(0, 300) ?? null;
  db.pageView
    .create({ data: { handle: creator.handle, referrer, utmSource: utm.utm_source, utmMedium: utm.utm_medium, utmCampaign: utm.utm_campaign } })
    .catch((err) => console.warn("page view not recorded", err));

  // ?offer=<slug> lets an ad open on the matching deal.
  const wanted = one(sp.offer);
  const featured = creator.offers.find((o) => o.slug === wanted) ?? creator.offers[0];
  const others = creator.offers.filter((o) => o.id !== featured?.id);

  return (
    <main className="wrap" style={accentStyle(creator.accentColor)}>
      <header className="creator-head">
        <Avatar name={creator.displayName} url={creator.avatarUrl} />
        <h1>
          {creator.displayName}
          {creator.verified && <span className="tick" title="Verified">✔</span>}
        </h1>
        {creator.bio && <p>{creator.bio}</p>}
      </header>

      {featured ? <DealCard offer={featured} featured utm={utm} disabled={!sellable(creator, featured)} /> : <p className="muted">No deals yet.</p>}

      {others.length > 0 && (
        <section aria-label="More deals">
          {others.map((o) => <DealCard key={o.id} offer={o} utm={utm} disabled={!sellable(creator, o)} />)}
        </section>
      )}

      {creator.links.length > 0 && (
        <nav className="links" aria-label="Links">
          {creator.links.map((l) => (
            <a key={l.id} href={l.url} target="_blank" rel="noopener noreferrer">{l.label}</a>
          ))}
        </nav>
      )}

      <footer className="footer">
        <Brand motto={false} />
        <div>Secure checkout. Cancel subscriptions any time.</div>
        <div style={{ marginTop: 8 }}>
          <a href="/terms">Terms</a> · <a href="/refunds">Refunds</a> · <a href="/#creators">Make your own <b>FLAK.it</b> page</a>
        </div>
      </footer>
    </main>
  );
}
