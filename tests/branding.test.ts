import { readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it, vi } from "vitest";
import { sellable } from "@/lib/checkout";
import { stripeProvider } from "@/lib/payments/stripe";

const createSession = vi.hoisted(() => vi.fn().mockResolvedValue({ id: "test", url: "https://checkout.example.com/" }));
vi.mock("stripe", () => ({
  default: class {
    checkout = { sessions: { create: createSession } };
  },
}));

describe("FLAK.IT site and checkout", () => {
  it("ships the same icon and share image on both sides of the site", () => {
    const home = readFileSync("site/index.html", "utf8");
    const svg = readFileSync("site/assets/flak-v2/art/favicon.svg", "utf8").trim();
    expect(readFileSync("src/app/icon.svg", "utf8").trim()).toEqual(svg);
    expect(readFileSync("site/assets/apple-touch-icon.png")).toEqual(readFileSync("src/app/apple-icon.png"));
    expect(home).toContain('content="https://flak.it/assets/flak-share.png"');
    const png = readFileSync("site/assets/flak-share.png");
    expect([png.readUInt32BE(16), png.readUInt32BE(20)]).toEqual([1080, 1080]);
    const ico = readFileSync("site/favicon.ico");
    expect(ico.readUInt16LE(4)).toBe(3);
    expect([ico[6], ico[22], ico[38]]).toEqual([16, 32, 48]);
  });

  it("includes all media referenced by the station and THE catalog", () => {
    const root = "site/assets/flak-v2";
    const catalog = JSON.parse(readFileSync(join(root, "api/v1/catalog.json"), "utf8"));
    for (const item of [...catalog.channels, ...catalog.items]) {
      for (const media of [item.art, item.src, item.poster, item.portrait, item.torrent].filter(Boolean)) {
        expect(statSync(join(root, media)).isFile(), media).toBe(true);
      }
    }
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
      expect(params.branding_settings.icon).toEqual({ type: "url", url: "https://flak.it/assets/flak-share.png" });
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
