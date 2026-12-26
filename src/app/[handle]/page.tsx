import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { headers } from "next/headers";
import { db } from "@/lib/db";
import { RESERVED_HANDLES, normalizeHandle } from "@/lib/handles";
import { Avatar } from "@/components/Avatar";
import { DealCard, type Utm } from "@/components/DealCard";
import { sellable } from "@/lib/checkout";
import { accentStyle } from "@/lib/color";
import { SiteFooter, SiteHeader } from "@/components/Brand";
import { cache } from "react";

type Params = Promise<{ handle: string }>;
type Search = Promise<Record<string, string | string[] | undefined>>;

const loadCreator = cache(async (rawHandle: string) => {
  const handle = normalizeHandle(decodeURIComponent(rawHandle));
  if (RESERVED_HANDLES.has(handle)) return null;
  return db.creator.findUnique({
    where: { handle },
    include: {
      offers: { where: { active: true }, orderBy: [{ featured: "desc" }, { sortOrder: "asc" }] },
      links: { orderBy: { sortOrder: "asc" } },
    },
  });
});

const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);
type PageProps = { params: Params; searchParams: Search };

export async function generateMetadata({ params, searchParams }: PageProps): Promise<Metadata> {
  const creator = await loadCreator((await params).handle);
  if (!creator) return { title: "Not found" };
  const wanted = one((await searchParams).offer);
  const deal = creator.offers.find(o => o.slug === wanted);
  const title = deal ? `${deal.title} · ${creator.displayName}` : creator.displayName;
  const description = deal?.description || creator.bio || `Offers from ${creator.displayName} on FLAK.IT`;
  const images = [{ url: "/assets/flak-share.png", width: 1080, height: 1080, alt: "FLAK.IT" }];
  return {
    title,
    description,
    openGraph: { title, description, type: "profile", siteName: "FLAK.IT", images },
    twitter: { card: "summary", title, description, images },
  };
}

export default async function CreatorPage({ params, searchParams }: PageProps) {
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
    <>
      <SiteHeader tools={<a className="btn ghost sm" href="/account">My account</a>} />
      <main className="store" style={accentStyle(creator.accentColor)}>
        <header className="creator-head">
          <Avatar name={creator.displayName} url={creator.avatarUrl} />
          <p className="handle">@{creator.handle}</p>
          <h1>
            {creator.displayName}
            {creator.verified && <span className="tick" title="Verified">✔</span>}
          </h1>
          {creator.bio && <p>{creator.bio}</p>}
        </header>

        <div className="offers">
          {featured ? <DealCard offer={featured} featured utm={utm} disabled={!sellable(creator, featured)} /> : <p className="muted">No deals yet.</p>}

          {others.length > 0 && (
            <section aria-label="More deals">
              <h2 className="more-title">More from {creator.displayName}</h2>
              {others.map((o) => <DealCard key={o.id} offer={o} utm={utm} disabled={!sellable(creator, o)} />)}
            </section>
          )}
        </div>
        {creator.links.length > 0 && (
          <nav className="links" aria-label="Links">
            {creator.links.map((l) => (
              <a key={l.id} href={l.url} target="_blank" rel="noopener noreferrer">{l.label}</a>
            ))}
          </nav>
        )}
      </main>
      <SiteFooter />
    </>
  );
}
