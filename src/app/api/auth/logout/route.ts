// Sign out from the static video site (a plain form POST), then go back to the site.
import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { endSession } from "@/lib/auth/login";
import { SESSION_COOKIE, sessionToken } from "@/lib/auth/session";
import { sameOrigin } from "@/lib/origin";
import { appUrl } from "@/lib/url";

export async function POST(req: Request) {
  if (!sameOrigin(req)) return NextResponse.json({ error: "bad_origin" }, { status: 403 });
  await endSession(await sessionToken());
  (await cookies()).delete(SESSION_COOKIE);
  return NextResponse.redirect(`${appUrl()}/`, 303);
}
