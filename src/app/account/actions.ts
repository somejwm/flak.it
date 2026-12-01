"use server";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/auth/session";
import { viewerProfileSchema } from "@/lib/viewer";

export async function saveAccountProfileAction(form: FormData) {
  const user = await requireUser("/account");
  const parsed = viewerProfileSchema.safeParse({
    displayName: form.get("displayName") ?? "",
    avatarUrl: form.get("avatarUrl") ?? "",
  });
  if (!parsed.success) redirect(`/account?${new URLSearchParams({ error: parsed.error.issues[0].message })}`);
  await db.user.update({ where: { id: user.id }, data: parsed.data });
  redirect("/account?saved=1");
}
