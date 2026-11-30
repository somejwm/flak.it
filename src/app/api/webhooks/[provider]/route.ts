import { NextResponse } from "next/server";
import { applyPaymentEvents } from "@/lib/ledger";
import { providerById } from "@/lib/payments";

// One webhook URL per provider: /api/webhooks/stripe, /api/webhooks/authorizenet, /api/webhooks/mock
export async function POST(req: Request, { params }: { params: Promise<{ provider: string }> }) {
  const { provider: id } = await params;
  const provider = providerById(id);
  if (!provider) return NextResponse.json({ error: "Unknown provider." }, { status: 404 });

  let events;
  try {
    events = await provider.parseWebhook({ rawBody: await req.text(), headers: req.headers });
  } catch (err) {
    console.warn(`webhook rejected (${id})`, err instanceof Error ? err.message : err);
    return NextResponse.json({ error: "Invalid webhook." }, { status: 400 });
  }

  try {
    const applied = await applyPaymentEvents(provider.id, events);
    return NextResponse.json({ received: events.length, applied });
  } catch (err) {
    // 500 makes the provider retry later; events already applied are skipped on retry.
    console.error(`webhook failed (${id})`, err);
    return NextResponse.json({ error: "Could not apply event." }, { status: 500 });
  }
}
