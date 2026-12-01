"use server";
import { redirect } from "next/navigation";
import { requestLoginLink, consumeLoginToken, endSession } from "@/lib/auth/login";
import { sessionToken, setSessionCookie, SESSION_COOKIE } from "@/lib/auth/session";
import { cookies } from "next/headers";
import { db } from "@/lib/db";
import { safeNext } from "@/lib/viewer";

export async function sendLinkAction(form: FormData) {
  const next = safeNext(form.get("next"));
  const result = await requestLoginLink(String(form.get("email") ?? ""), next);
  const keep = next ? `&next=${encodeURIComponent(next)}` : "";
  if (!result.ok) redirect(`/login?error=${result.reason}${keep}`);
  const q = new URLSearchParams({ sent: "1" });
  if (result.devLink) q.set("dev", result.devLink);
  redirect(`/login?${q}`);
}

export async function verifyAction(form: FormData) {
  const session = await consumeLoginToken(String(form.get("token") ?? ""));
  if (!session) redirect("/login?error=expired");
  await setSessionCookie(session.sessionToken);
  const next = safeNext(form.get("next"));
  if (next) redirect(next);
  // No return path: creators go to their dashboard, everyone else to their account.
  const creator = await db.creator.findUnique({ where: { userId: session.userId }, select: { id: true } });
  redirect(creator ? "/dashboard" : "/account");
}

export async function logoutAction() {
  await endSession(await sessionToken());
  (await cookies()).delete(SESSION_COOKIE);
  redirect("/");
}
