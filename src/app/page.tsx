import Link from "next/link";
import { db } from "@/lib/db";
import { Avatar } from "@/components/Avatar";
import { LegacyHashRedirect } from "@/components/LegacyHashRedirect";

export const dynamic = "force-dynamic";

export default async function Home() {
  const creators = await db.creator.findMany({
    orderBy: { createdAt: "asc" },
    take: 24,
    select: { handle: true, displayName: true, bio: true, avatarUrl: true, accentColor: true },
  });

  return (
    <main className="wrap wide">
      <LegacyHashRedirect />
      <div className="topbar">
        <Link href="/" className="brand">FLAK<span>.it</span></Link>
        <Link href="/login" className="btn ghost sm">Sign in</Link>
      </div>

      <section className="hero">
        <h1>Your post gets the views.<br />Your FLAK.it page gets paid.</h1>
        <p>One link for your Instagram, TikTok or ad. Sell a one-time deal or a monthly membership, and get paid out directly.</p>
        <Link href="/login" className="btn" style={{ display: "inline-block", marginTop: 8 }}>Get your page</Link>
      </section>

      <h2 style={{ marginTop: 24 }}>Creators</h2>
      <div className="grid">
        {creators.map((c) => (
          <Link key={c.handle} href={`/${c.handle}`} className="card" style={{ ["--accent" as string]: c.accentColor }}>
            <Avatar name={c.displayName} url={c.avatarUrl} />
            <strong>{c.displayName}</strong>
            <div className="muted small">flak.it/{c.handle}</div>
            {c.bio && <div className="muted small" style={{ marginTop: 6 }}>{c.bio}</div>}
          </Link>
        ))}
      </div>
    </main>
  );
}
