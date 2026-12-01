"use server";
import { redirect } from "next/navigation";
import { requestLoginLink } from "@/lib/auth/login";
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
