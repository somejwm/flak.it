import { NextResponse } from "next/server";
import { currentUser } from "@/lib/auth/session";
import { refreshPayoutStatus } from "@/lib/payouts";

// The payout provider sends the creator back here after onboarding.
export async function GET(req: Request) {
  const user = await currentUser();
  if (!user?.creator) return NextResponse.redirect(new URL("/login", req.url));
  try {
    await refreshPayoutStatus(user.creator);
  } catch (err) {
    console.error("payout status refresh failed", err);
  }
  return NextResponse.redirect(new URL("/dashboard/payouts", req.url));
}
