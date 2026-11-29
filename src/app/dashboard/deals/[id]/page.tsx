import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { requireCreator } from "@/lib/auth/session";
import { Flash } from "@/components/Flash";
import { OfferForm } from "@/components/OfferForm";

export default async function EditDeal({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ error?: string }> }) {
  const { creator } = await requireCreator();
  const { id } = await params;
  const offer = await db.offer.findFirst({ where: { id, creatorId: creator.id } });
  if (!offer) notFound();
  const { error } = await searchParams;
  return (
    <>
      <h1>Edit deal</h1>
      <Flash error={error} />
      <OfferForm offer={offer} />
    </>
  );
}
