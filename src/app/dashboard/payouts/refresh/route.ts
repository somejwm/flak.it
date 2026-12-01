import { NextResponse } from "next/server";
import { appUrl } from "@/lib/url";
import { currentUser } from "@/lib/auth/session";
import { startPayoutSetup } from "@/lib/payouts";

// The provider sends the creator here when an onboarding link expired: make a fresh one.
export async function GET(req: Request) {
  const user = await currentUser();
  if (!user?.creator) return NextResponse.redirect(new URL("/login", `${appUrl()}/`));
  try {
    return NextResponse.redirect(await startPayoutSetup(user.creator, user.email));
  } catch (err) {
    console.error("payout link refresh failed", err);
    return NextResponse.redirect(new URL("/dashboard/payouts?error=Could+not+restart+payout+setup", `${appUrl()}/`));
  }
}
