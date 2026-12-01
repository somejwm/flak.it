import { NextResponse } from "next/server";
import { startCheckout } from "@/lib/checkout";
import { PaymentConfigError } from "@/lib/payments";
import { appUrl } from "@/lib/url";

export async function POST(req: Request) {
  const form = await req.formData();
  const offerId = String(form.get("offerId") ?? "");
  if (!offerId) return NextResponse.json({ error: "Missing offer." }, { status: 400 });
  try {
    const url = await startCheckout({
      offerId,
      utm: {
        source: form.get("utm_source") as string | null,
        medium: form.get("utm_medium") as string | null,
        campaign: form.get("utm_campaign") as string | null,
      },
    });
    // Relative URLs (mock checkout) resolve against the public site, not the address Next listens on.
    return NextResponse.redirect(new URL(url, `${appUrl()}/`), 303);
  } catch (err) {
    const status = err instanceof PaymentConfigError ? 503 : 400;
    console.error("checkout failed", err);
    return NextResponse.json({ error: err instanceof Error ? err.message : "Checkout failed." }, { status });
  }
}
