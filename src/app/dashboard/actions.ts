"use server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { Prisma } from "@prisma/client";
import { db } from "@/lib/db";
import { requireCreator, requireUser } from "@/lib/auth/session";
import { validateHandle } from "@/lib/handles";
import { linkSchema, parseOfferForm, profileSchema, slugify } from "@/lib/offers";
import { startPayoutSetup } from "@/lib/payouts";

const back = (path: string, params: Record<string, string>) => redirect(`${path}?${new URLSearchParams(params)}`);

export async function createCreatorAction(form: FormData) {
  const user = await requireUser();
  if (user.creator) redirect("/dashboard");
  const handle = validateHandle(String(form.get("handle") ?? ""));
  if (!handle.ok) back("/dashboard/setup", { error: handle.reason });
  const displayName = String(form.get("displayName") ?? "").trim().slice(0, 60);
  if (!displayName) back("/dashboard/setup", { error: "Add your name." });
  try {
    await db.creator.create({ data: { userId: user.id, handle: (handle as { handle: string }).handle, displayName } });
  } catch (err) {
    if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === "P2002") {
      back("/dashboard/setup", { error: "That name is taken." });
    }
    throw err;
  }
  redirect("/dashboard/deals/new?first=1");
}

export async function saveProfileAction(form: FormData) {
  const { creator } = await requireCreator();
  const parsed = profileSchema.safeParse({
    displayName: form.get("displayName"),
    bio: form.get("bio") ?? "",
    accentColor: form.get("accentColor"),
    avatarUrl: form.get("avatarUrl") ?? "",
  });
  if (!parsed.success) back("/dashboard/page-settings", { error: parsed.error!.issues[0].message });
  await db.creator.update({ where: { id: creator.id }, data: parsed.data! });
  revalidatePath(`/${creator.handle}`);
  back("/dashboard/page-settings", { saved: "1" });
}

export async function addLinkAction(form: FormData) {
  const { creator } = await requireCreator();
  const parsed = linkSchema.safeParse({ label: form.get("label"), url: form.get("url") });
  if (!parsed.success) back("/dashboard/page-settings", { error: parsed.error!.issues[0].message });
  const count = await db.link.count({ where: { creatorId: creator.id } });
  if (count >= 12) back("/dashboard/page-settings", { error: "Up to 12 links." });
  await db.link.create({ data: { ...parsed.data!, creatorId: creator.id, sortOrder: count } });
  revalidatePath(`/${creator.handle}`);
  back("/dashboard/page-settings", { saved: "1" });
}

export async function deleteLinkAction(form: FormData) {
  const { creator } = await requireCreator();
  // creatorId in the filter means nobody can delete another creator's link.
  await db.link.deleteMany({ where: { id: String(form.get("id")), creatorId: creator.id } });
  revalidatePath(`/${creator.handle}`);
  back("/dashboard/page-settings", { saved: "1" });
}

async function uniqueSlug(creatorId: string, title: string, exceptId?: string) {
  const base = slugify(title);
  for (let i = 0; i < 50; i++) {
    const slug = i === 0 ? base : `${base}-${i + 1}`;
    const clash = await db.offer.findFirst({ where: { creatorId, slug, ...(exceptId ? { NOT: { id: exceptId } } : {}) } });
    if (!clash) return slug;
  }
  return `${base}-${Date.now()}`;
}

export async function saveOfferAction(form: FormData) {
  const { creator } = await requireCreator();
  const id = String(form.get("id") ?? "");
  const formPath = id ? `/dashboard/deals/${id}` : "/dashboard/deals/new";
  const parsed = parseOfferForm(form);
  if (!parsed.ok) back(formPath, { error: parsed.error });
  const data = (parsed as { ok: true; value: import("@/lib/offers").OfferInput }).value;
  const featured = form.get("featured") === "on";

  if (id) {
    const existing = await db.offer.findFirst({ where: { id, creatorId: creator.id } });
    if (!existing) redirect("/dashboard/deals");
    // Price and type changes apply to new buyers; existing subscriptions keep their price at the provider.
    await db.offer.update({ where: { id }, data: { ...data, featured } });
  } else {
    const count = await db.offer.count({ where: { creatorId: creator.id } });
    if (count >= 20) back(formPath, { error: "Up to 20 deals." });
    await db.offer.create({
      data: { ...data, featured: featured || count === 0, creatorId: creator.id, slug: await uniqueSlug(creator.id, data.title), sortOrder: count },
    });
  }
  if (featured) {
    // Only one featured deal per page.
    const keep = id || (await db.offer.findFirst({ where: { creatorId: creator.id }, orderBy: { createdAt: "desc" } }))!.id;
    await db.offer.updateMany({ where: { creatorId: creator.id, NOT: { id: keep } }, data: { featured: false } });
  }
  revalidatePath(`/${creator.handle}`);
  back("/dashboard/deals", { saved: "1" });
}

export async function toggleOfferAction(form: FormData) {
  const { creator } = await requireCreator();
  const offer = await db.offer.findFirst({ where: { id: String(form.get("id")), creatorId: creator.id } });
  if (offer) await db.offer.update({ where: { id: offer.id }, data: { active: !offer.active } });
  revalidatePath(`/${creator.handle}`);
  back("/dashboard/deals", { saved: "1" });
}

export async function startPayoutsAction() {
  const { user, creator } = await requireCreator();
  let url: string;
  try {
    url = await startPayoutSetup(creator, user.email);
  } catch (err) {
    console.error("payout setup failed", err);
    back("/dashboard/payouts", { error: err instanceof Error ? err.message : "Payout setup failed." });
  }
  redirect(url!);
}
