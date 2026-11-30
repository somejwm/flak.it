export function platformFeeBps(): number {
  const raw = Number(process.env.PLATFORM_FEE_BPS ?? 1000);
  if (!Number.isFinite(raw) || raw < 0 || raw > 5000) return 1000;
  return Math.round(raw);
}

/** Platform fee for a sale, rounded to the nearest cent. */
export function feeFor(amountCents: number, bps = platformFeeBps()): number {
  return Math.round((amountCents * bps) / 10_000);
}

export function formatPrice(cents: number, currency = "usd", interval?: string | null): string {
  const value = new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: currency.toUpperCase(),
    minimumFractionDigits: cents % 100 === 0 ? 0 : 2,
  }).format(cents / 100);
  if (!interval) return value;
  return `${value} / ${interval === "year" ? "yr" : "mo"}`;
}
