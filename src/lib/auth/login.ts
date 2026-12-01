import { db } from "../db";
import { appUrl } from "../url";
import { emailConfigured, sendEmail } from "../email";
import { hashToken, newToken, normalizeEmail } from "./tokens";
import { safeNext } from "../viewer";

const LINK_TTL_MS = 15 * 60 * 1000;
const MAX_LINKS_PER_HOUR = 5;
export const SESSION_TTL_MS = 30 * 24 * 60 * 60 * 1000;

export type RequestLinkResult =
  | { ok: true; devLink?: string }
  | { ok: false; reason: "invalid_email" | "too_many" };

/** Create a single-use sign-in link and email it. Same result whether or not the account exists. */
export async function requestLoginLink(rawEmail: string, next?: string | null): Promise<RequestLinkResult> {
  const email = normalizeEmail(rawEmail);
  if (!email) return { ok: false, reason: "invalid_email" };

  const recent = await db.loginToken.count({
    where: { email, createdAt: { gte: new Date(Date.now() - 60 * 60 * 1000) } },
  });
  if (recent >= MAX_LINKS_PER_HOUR) return { ok: false, reason: "too_many" };

  const token = newToken();
  await db.loginToken.create({
    data: { email, tokenHash: hashToken(token), expiresAt: new Date(Date.now() + LINK_TTL_MS) },
  });
  const q = new URLSearchParams({ token });
  const back = safeNext(next);
  if (back) q.set("next", back);
  const link = `${appUrl()}/auth/verify?${q}`;
  await sendEmail({
    to: email,
    subject: "Your FLAK.it sign-in link",
    text: `Tap to sign in to FLAK.it:\n\n${link}\n\nThe link works once and expires in 15 minutes. If you didn't ask for it, ignore this email.`,
  });
  // Without an email service in development, show the link on screen so sign-in can be tested.
  const devLink = process.env.NODE_ENV !== "production" && !emailConfigured() ? link : undefined;
  return { ok: true, devLink };
}

/** Use a sign-in token: returns a new session token for the cookie, or null if the link is bad. */
export async function consumeLoginToken(token: string): Promise<{ sessionToken: string; userId: string; isNew: boolean } | null> {
  if (!token || token.length > 200) return null;
  const tokenHash = hashToken(token);
  return db.$transaction(async (tx) => {
    // Mark used only if unused and unexpired, so two clicks can't both succeed.
    const claimed = await tx.loginToken.updateMany({
      where: { tokenHash, usedAt: null, expiresAt: { gt: new Date() } },
      data: { usedAt: new Date() },
    });
    if (claimed.count !== 1) return null;
    const row = await tx.loginToken.findUniqueOrThrow({ where: { tokenHash } });
    const existing = await tx.user.findUnique({ where: { email: row.email } });
    const user = existing ?? (await tx.user.create({ data: { email: row.email } }));
    const sessionToken = newToken();
    await tx.session.create({
      data: { userId: user.id, tokenHash: hashToken(sessionToken), expiresAt: new Date(Date.now() + SESSION_TTL_MS) },
    });
    return { sessionToken, userId: user.id, isNew: !existing };
  });
}

export async function userForSessionToken(sessionToken: string | undefined) {
  if (!sessionToken) return null;
  const session = await db.session.findUnique({
    where: { tokenHash: hashToken(sessionToken) },
    include: { user: { include: { creator: true } } },
  });
  if (!session || session.expiresAt < new Date()) return null;
  return session.user;
}

export async function endSession(sessionToken: string | undefined) {
  if (!sessionToken) return;
  await db.session.deleteMany({ where: { tokenHash: hashToken(sessionToken) } });
}
