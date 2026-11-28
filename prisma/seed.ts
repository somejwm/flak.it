// Demo data based on the placeholder channels of the current flak.it site.
import { PrismaClient } from "@prisma/client";

const db = new PrismaClient();

async function main() {
  const bench = await db.creator.upsert({
    where: { handle: "thebench" },
    update: {},
    create: {
      handle: "thebench",
      displayName: "The Bench",
      bio: "Lab talk without the gatekeeping.",
      accentColor: "#ff4d2e",
      verified: true,
      links: { create: [
        { label: "Instagram", url: "https://instagram.com/", sortOrder: 0 },
        { label: "TikTok", url: "https://tiktok.com/", sortOrder: 1 },
      ] },
      offers: { create: [
        {
          slug: "insider", title: "Bench Insider", kind: "SUBSCRIPTION", priceCents: 500, interval: "month", featured: true,
          description: "Every episode early, plus the uncut versions.",
          bullets: ["New episodes 48 hours early", "Uncut interviews", "Monthly live Q&A"], sortOrder: 0,
        },
        {
          slug: "archive", title: "The full archive", kind: "ONE_TIME", priceCents: 900,
          description: "Download every episode so far.", bullets: [], sortOrder: 1,
        },
        {
          slug: "notes", title: "Research notes pack", kind: "ONE_TIME", priceCents: 1900, category: "HEALTH",
          description: "The source notes behind the peptide episode.", bullets: [], sortOrder: 2,
        },
      ] },
    },
  });

  const signal = await db.creator.upsert({
    where: { handle: "signalloss" },
    update: {},
    create: {
      handle: "signalloss",
      displayName: "Signal Loss",
      bio: "Who pulled the plug on public access?",
      accentColor: "#38bdf8",
      links: { create: [{ label: "YouTube", url: "https://youtube.com/", sortOrder: 0 }] },
      offers: { create: [
        {
          slug: "directors-cut", title: "Director's cut", kind: "ONE_TIME", priceCents: 600, featured: true,
          description: "The 52-minute version, with the interviews we had to cut.",
          bullets: ["52-minute cut", "Download and keep", "Credits name you as a supporter"], sortOrder: 0,
        },
        {
          slug: "support", title: "Keep the signal on", kind: "SUBSCRIPTION", priceCents: 300, interval: "month",
          description: "Fund the next broadcast.", bullets: [], sortOrder: 1,
        },
      ] },
    },
  });

  console.log(`Seeded ${bench.handle}, ${signal.handle}`);
}

main().finally(() => db.$disconnect());
