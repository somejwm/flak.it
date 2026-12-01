// Finish sign-in from the emailed link's confirm page. A plain form POST with a real 303 redirect
// (not a server action), so returning to "/" reaches the static video site that Apache serves there.
import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { consumeLoginToken } from "@/lib/auth/login";
import { setSessionCookie } from "@/lib/auth/session";
import { sameOrigin } from "@/lib/origin";
import { appUrl } from "@/lib/url";
import { safeNext } from "@/lib/viewer";

export async function POST(req: Request) {
  // Origin check also stops other sites from signing a visitor into someone else's account.
  if (!sameOrigin(req)) return NextResponse.json({ error: "bad_origin" }, { status: 403 });
  const form = await req.formData();
  const session = await consumeLoginToken(String(form.get("token") ?? ""));
  if (!session) return NextResponse.redirect(`${appUrl()}/login?error=expired`, 303);
  await setSessionCookie(session.sessionToken);
  let next = safeNext(form.get("next"));
  if (!next) {
    // No return path: creators go to their dashboard, everyone else to their account.
    const creator = await db.creator.findUnique({ where: { userId: session.userId }, select: { id: true } });
    next = creator ? "/dashboard" : "/account";
  }
  return NextResponse.redirect(`${appUrl()}${next}`, 303);
}
