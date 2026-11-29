import { requireCreator } from "@/lib/auth/session";
import { Flash } from "@/components/Flash";
import { EMPTY_OFFER, OfferForm } from "@/components/OfferForm";

export default async function NewDeal({ searchParams }: { searchParams: Promise<{ error?: string; first?: string }> }) {
  await requireCreator();
  const sp = await searchParams;
  return (
    <>
      <h1>{sp.first ? "Add your first deal" : "New deal"}</h1>
      <Flash error={sp.error} />
      <OfferForm offer={EMPTY_OFFER} />
    </>
  );
}
