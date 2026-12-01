import { z } from "zod";

/** Turn "9", "9.5", "$9.99" into cents. Returns null when not a sensible price. */
export function parsePriceToCents(raw: string): number | null {
  const cleaned = raw.trim().replace(/^\$/, "").replace(/,/g, "");
  if (!/^\d{1,5}(\.\d{1,2})?$/.test(cleaned)) return null;
  const cents = Math.round(Number(cleaned) * 100);
  return cents >= 100 && cents <= 1_000_000 ? cents : null; // $1 to $10,000
}

export function slugify(raw: string): string {
  return raw
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 40) || "deal";
}

export const httpUrl = z
  .string()
  .trim()
  .url()
  .refine((u) => /^https?:\/\//i.test(u), "Must start with http:// or https://");

export const offerSchema = z
  .object({
    title: z.string().trim().min(2, "Give the deal a title.").max(80),
    description: z.string().trim().max(300).default(""),
    bullets: z.array(z.string().trim().min(1).max(100)).max(6),
    kind: z.enum(["ONE_TIME", "SUBSCRIPTION"]),
    interval: z.enum(["month", "year"]).nullable(),
    category: z.enum(["STANDARD", "HEALTH"]),
    priceCents: z.number().int(),
  })
  .transform((o) => ({ ...o, interval: o.kind === "SUBSCRIPTION" ? o.interval ?? "month" : null }));

export type OfferInput = z.output<typeof offerSchema>;

export type ParseResult<T> = { ok: true; value: T } | { ok: false; error: string };

export function parseOfferForm(form: FormData): ParseResult<OfferInput> {
  const priceCents = parsePriceToCents(String(form.get("price") ?? ""));
  if (priceCents === null) return { ok: false, error: "Enter a price between $1 and $10,000, like 9 or 4.99." };
  const bullets = String(form.get("bullets") ?? "")
    .split("\n")
    .map((b) => b.trim())
    .filter(Boolean);
  const parsed = offerSchema.safeParse({
    title: String(form.get("title") ?? ""),
    description: String(form.get("description") ?? ""),
    bullets,
    kind: form.get("kind") === "SUBSCRIPTION" ? "SUBSCRIPTION" : "ONE_TIME",
    interval: form.get("interval") === "year" ? "year" : form.get("interval") === "month" ? "month" : null,
    category: form.get("category") === "HEALTH" ? "HEALTH" : "STANDARD",
    priceCents,
  });
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Check the form." };
  return { ok: true, value: parsed.data };
}

export const profileSchema = z.object({
  displayName: z.string().trim().min(1, "Add your name.").max(60),
  bio: z.string().trim().max(160, "Keep the bio under 160 characters."),
  accentColor: z.string().regex(/^#[0-9a-fA-F]{6}$/, "Pick a colour."),
  avatarUrl: z.union([httpUrl, z.literal("")]).transform((v) => v || null),
});

export const linkSchema = z.object({
  label: z.string().trim().min(1, "Add a label.").max(40),
  url: httpUrl,
});
