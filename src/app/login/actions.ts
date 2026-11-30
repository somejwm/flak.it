"use server";
import { redirect } from "next/navigation";
import { requestLoginLink, consumeLoginToken, endSession } from "@/lib/auth/login";
import { sessionToken, setSessionCookie, SESSION_COOKIE } from "@/lib/auth/session";
import { cookies } from "next/headers";

export async function sendLinkAction(form: FormData) {
  const result = await requestLoginLink(String(form.get("email") ?? ""));
  if (!result.ok) redirect(`/login?error=${result.reason}`);
  const q = new URLSearchParams({ sent: "1" });
  if (result.devLink) q.set("dev", result.devLink);
  redirect(`/login?${q}`);
}

export async function verifyAction(form: FormData) {
  const session = await consumeLoginToken(String(form.get("token") ?? ""));
  if (!session) redirect("/login?error=expired");
  await setSessionCookie(session.sessionToken);
  redirect("/dashboard");
}

export async function logoutAction() {
  await endSession(await sessionToken());
  (await cookies()).delete(SESSION_COOKIE);
  redirect("/login");
}
