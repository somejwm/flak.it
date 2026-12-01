// Free viewer accounts: profile, the video site's synced lists, and purchases made with the account's email.
// One account (User) serves both viewers and creators; a creator page is optional on top.
import { z } from "zod";
import { db } from "./db";
import { httpUrl } from "./offers";

export const LIST_KINDS = ["saved", "history", "following"] as const;
export type ListKind = (typeof LIST_KINDS)[number];
export type Lists = Record<ListKind, string[]>;

/** Longest list kept per kind (the site keeps 100 history entries). */
export const LIST_MAX = 200;

const ref = z.string().regex(/^[\w-]{1,80}$/);
const list = z.array(ref).max(LIST_MAX);
export const listsSchema = z.object({ saved: list, history: list, following: list }).partial();

export const viewerProfileSchema = z.object({
  displayName: z.string().trim().max(60, "Keep the name under 60 characters.").transform((v) => v || null),
  avatarUrl: z.union([httpUrl, z.literal("")]).transform((v) => v || null),
});

/** Keep the first occurrence of each ref, in order, up to LIST_MAX. */
export function dedupe(refs: string[]): string[] {
  return [...new Set(refs)].slice(0, LIST_MAX);
}

/**
 * Combine the browser's lists with the account's on sign-in. Browser entries come first (they're the
 * most recent activity on this device), then anything only the account had.
 */
export function mergeLists(local: Partial<Lists>, remote: Partial<Lists>): Lists {
  const out = {} as Lists;
  for (const k of LIST_KINDS) out[k] = dedupe([...(local[k] ?? []), ...(remote[k] ?? [])]);
  return out;
}

export async function getLists(userId: string): Promise<Lists> {
  const rows = await db.viewerListItem.findMany({ where: { userId }, orderBy: [{ kind: "asc" }, { position: "asc" }] });
  const out: Lists = { saved: [], history: [], following: [] };
  for (const r of rows) if ((LIST_KINDS as readonly string[]).includes(r.kind)) out[r.kind as ListKind].push(r.ref);
  return out;
}

/** Replace the given kinds wholesale (lists are small; the browser always sends the full list). */
export async function saveLists(userId: string, lists: Partial<Lists>): Promise<void> {
  const kinds = LIST_KINDS.filter((k) => lists[k]);
  await db.$transaction([
    db.viewerListItem.deleteMany({ where: { userId, kind: { in: [...kinds] } } }),
    db.viewerListItem.createMany({
      data: kinds.flatMap((kind) => dedupe(lists[kind]!).map((ref, position) => ({ userId, kind, ref, position }))),
    }),
  ]);
}

/** Purchases and memberships bought with this email (checkout doesn't need an account). */
export async function purchasesFor(email: string) {
  const byEmail = { buyerEmail: { equals: email, mode: "insensitive" as const } };
  const [orders, subscriptions] = await Promise.all([
    db.order.findMany({
      where: { ...byEmail, status: { in: ["PAID", "REFUNDED", "DISPUTED"] }, subscriptionId: null },
      orderBy: { createdAt: "desc" },
      take: 50,
      include: { offer: { select: { title: true } }, creator: { select: { handle: true, displayName: true } } },
    }),
    db.subscription.findMany({
      where: byEmail,
      orderBy: { createdAt: "desc" },
      take: 50,
      include: { offer: { select: { title: true, priceCents: true, currency: true, interval: true } }, creator: { select: { handle: true, displayName: true } } },
    }),
  ]);
  return { orders, subscriptions };
}

/** Name to show for an account: its display name, else the part of the email before the @. */
export function nameFor(user: { displayName: string | null; email: string }): string {
  return user.displayName?.trim() || user.email.split("@")[0];
}

/** A same-site path to return to after sign-in, or null. Blocks //host and other open redirects. */
export function safeNext(raw: unknown): string | null {
  if (typeof raw !== "string" || raw.length > 300) return null;
  if (!raw.startsWith("/") || raw.startsWith("//") || raw.startsWith("/\\")) return null;
  if (/[\u0000-\u001f]/.test(raw)) return null;
  return raw;
}
