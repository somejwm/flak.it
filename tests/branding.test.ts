import { existsSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { runInNewContext } from "node:vm";
import { describe, expect, it, vi } from "vitest";
import { shareImage } from "@/lib/brand";
import { sellable } from "@/lib/checkout";
import { stripeProvider } from "@/lib/payments/stripe";

const createSession = vi.hoisted(() => vi.fn().mockResolvedValue({ id: "test", url: "https://checkout.example.com/" }));
vi.mock("stripe", () => ({
  default: class {
    checkout = { sessions: { create: createSession } };
  },
}));

describe("FLAK.IT site and checkout", () => {
  it("keeps the station, app and legacy logos in sync", () => {
    const home = readFileSync("site/index.html", "utf8");
    const logo = readFileSync("site/assets/flak-v2/art/flak.svg", "utf8");
    expect(logo).toContain('viewBox="176 108 1216 280"');
    expect(readFileSync("public/brand/flak-logo.svg", "utf8")).toBe(logo);
    expect(readFileSync("site/assets/flak-logo.svg", "utf8")).toBe(logo);
    expect(home.match(/art\/flak\.svg\?v=uplay/g)).toHaveLength(2);
    const player = readFileSync("site/assets/flak-v2/the/index.html", "utf8");
    expect(player).toContain('src="../art/u-play.svg"');
    expect(readFileSync("site/assets/flak-v2/art/u-play.svg", "utf8")).toContain("FLAK.IT U-Play");
    for (const page of [home, player]) {
      expect(page).toContain('art/favicon.svg?v=uplay');
      expect(page).toContain('apple-touch-icon.png?v=uplay');
      expect(page).toContain(`property="og:image" content="https://flak.it${shareImage.url}"`);
      expect(page).toContain(`name="twitter:image" content="https://flak.it${shareImage.url}"`);
    }
  });

  it("ships the square U-Play icons, full social card and multi-size favicon", () => {
    const svg = readFileSync("site/assets/flak-v2/art/favicon.svg", "utf8");
    expect(readFileSync("src/app/icon.svg", "utf8")).toBe(svg);
    expect(readFileSync("site/assets/flak-favicon.svg", "utf8")).toBe(svg);
    expect(readFileSync("site/assets/apple-touch-icon.png")).toEqual(readFileSync("src/app/apple-icon.png"));
    for (const [name, size] of [["apple-touch-icon", 180], ["flak-icon", 512], ["flak-share", 1080]] as const) {
      const png = readFileSync(`site/assets/${name}.png`);
      expect([png.readUInt32BE(16), png.readUInt32BE(20)]).toEqual([size, size]);
    }
    const ico = readFileSync("site/favicon.ico");
    expect(ico.readUInt16LE(4)).toBe(3);
    [16, 32, 48].forEach((size, index) => {
      const entry = 6 + index * 16;
      const offset = ico.readUInt32LE(entry + 12);
      expect([ico[entry], ico[entry + 1]]).toEqual([size, size]);
      expect([ico.readUInt32BE(offset + 16), ico.readUInt32BE(offset + 20)]).toEqual([size, size]);
    });
  });

  it("includes all media referenced by the station and THE catalog", () => {
    const root = "site/assets/flak-v2";
    const catalog = JSON.parse(readFileSync(join(root, "api/v1/catalog.json"), "utf8"));
    const station = readFileSync(join(root, "api/v1/local.js"), "utf8")
      .replace(/^window\.FLAK_LOCAL\s*=\s*/, "").replace(/;\s*$/, "")
      .replaceAll("/assets/flak-v2/", "");
    expect(JSON.parse(station)).toEqual(catalog);
    for (const item of [...catalog.channels, ...catalog.items]) {
      for (const media of [item.art, item.src, item.poster, item.portrait, item.torrent, item.captions].filter(Boolean)) {
        expect(statSync(join(root, media)).isFile(), media).toBe(true);
      }
      if (item.src) expect(statSync(join(root, item.src)).size, item.id).toBe(item.bytes);
    }
  });

  it("publishes real titles and active channels, keeping the retired intros out", () => {
    const root = "site/assets/flak-v2";
    const { items, channels } = JSON.parse(readFileSync(join(root, "api/v1/catalog.json"), "utf8"));
    const active = new Set(channels.map((c: { id: string }) => c.id));
    expect(active).toEqual(new Set(["uglymedia", "dist", "violetly"]));
    const titles = Object.fromEntries(items.map((v: { id: string }) => [v.id, v]));
    expect(Object.keys(titles)).toHaveLength(items.length);
    for (const item of items) {
      expect(["release", "campaign"]).toContain(item.kind);
      expect(active.has(item.channel)).toBe(true);
      expect(item.href).toBe("#watch/" + item.id);
      expect(item.src).toBe("shows/" + item.id + ".mp4");
      expect(item.seconds).toBeGreaterThan(0);
    }
    expect(titles["central-state"]).toMatchObject({ torrent: "torrents/central-state.torrent", seconds: 30 });
    expect(titles.peppering).toMatchObject({ captions: "shows/peppering.vtt", seconds: 36 });
    expect(titles["the-broods-leg-day"]).toMatchObject({ channel: "uglymedia", seconds: 42 });
    expect(titles["change-your-mind"]).toMatchObject({ captions: "shows/change-your-mind.vtt" });
    expect(titles["living-canvas"]).toMatchObject({ href: "#watch/living-canvas", seconds: 36 });
    expect(titles["bro-ross-gestures"]).toMatchObject({
      width: 1920, height: 1080, portrait: "art/bro-ross-gestures.jpg", poster: "art/bro-ross-gestures-wide.jpg",
    });
    for (const name of ["the", "meet-the"]) {
      for (const asset of [`shows/${name}.mp4`, `art/${name}.jpg`, `torrents/${name}.torrent`]) {
        expect(existsSync(join(root, asset)), asset).toBe(false);
      }
    }
  });

  it("gives THE the same video and caption URLs online and from the embedded catalog", async () => {
    const root = "site/assets/flak-v2";
    const catalog = JSON.parse(readFileSync(join(root, "api/v1/catalog.json"), "utf8"));
    const window = {} as {
      FLAK_LOCAL: unknown;
      FlakProvider: { connect: (opts?: { embedded: unknown }) => Promise<{ items: unknown[] }> };
    };
    const context = {
      URL, window, location: { href: "https://flak.it/assets/flak-v2/the/index.html" },
      fetch: async () => ({ ok: true, json: async () => catalog }),
    };
    runInNewContext(readFileSync(join(root, "api/v1/local.js"), "utf8"), context);
    runInNewContext(readFileSync(join(root, "the/flak-provider.js"), "utf8"), context);
    const online = await window.FlakProvider.connect();
    const local = await window.FlakProvider.connect({ embedded: window.FLAK_LOCAL });
    expect(local.items).toEqual(online.items);
    expect(online.items).toHaveLength(catalog.items.length);
    expect(online.items).toContainEqual(expect.objectContaining({
      id: "peppering", captions: "https://flak.it/assets/flak-v2/shows/peppering.vtt",
    }));
  });

  it("keeps unavailable payment links in preview mode even if the creator has payouts", () => {
    vi.stubEnv("NODE_ENV", "production");
    vi.stubEnv("PAYMENT_PROVIDER_MAINSTREAM", "mock");
    vi.stubEnv("PAYMENT_PROVIDER_HIGHRISK", "authorizenet");
    vi.stubEnv("ALLOW_MOCK_PAYMENTS", "0");
    try {
      const creator = { payoutsEnabled: true };
      expect(sellable(creator, { category: "STANDARD" })).toBe(false);
      expect(sellable(creator, { category: "HEALTH" })).toBe(false);
      vi.stubEnv("ALLOW_MOCK_PAYMENTS", "1");
      expect(sellable(creator, { category: "STANDARD" })).toBe(true);
    } finally {
      vi.unstubAllEnvs();
    }
  });

  it.each(["ONE_TIME", "SUBSCRIPTION"] as const)("applies the icon without changing %s checkout routing", async kind => {
    vi.stubEnv("STRIPE_SECRET_KEY", "test-only");
    try {
      await stripeProvider.createCheckout({
        orderId: "order", kind, title: "Archive", amountCents: 900, currency: "usd",
        interval: kind === "SUBSCRIPTION" ? "month" : null, feeCents: 90, feeBps: 1000,
        creator: { id: "creator", handle: "thebench", payoutAccountRef: "acct_test" },
        successUrl: "https://flak.it/thanks?order=order", cancelUrl: "https://flak.it/thebench?offer=archive",
      });
      const params = createSession.mock.lastCall![0];
      expect(params.branding_settings.icon).toEqual({ type: "url", url: "https://flak.it/assets/flak-icon.png" });
      expect(params.mode).toBe(kind === "SUBSCRIPTION" ? "subscription" : "payment");
      expect(params.line_items[0].price_data.unit_amount).toBe(900);
      const payment = kind === "SUBSCRIPTION" ? params.subscription_data : params.payment_intent_data;
      expect(payment.transfer_data.destination).toBe("acct_test");
      expect(kind === "SUBSCRIPTION" ? payment.application_fee_percent : payment.application_fee_amount).toBe(kind === "SUBSCRIPTION" ? 10 : 90);
    } finally {
      vi.unstubAllEnvs();
    }
  });
});
