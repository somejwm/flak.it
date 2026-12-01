// Who is signed in, for the static video site's profile menu. Same-origin only (no CORS headers).
import { NextResponse } from "next/server";
import { currentUser } from "@/lib/auth/session";
import { nameFor } from "@/lib/viewer";

export const dynamic = "force-dynamic";

export async function GET() {
  const user = await currentUser();
  const headers = { "Cache-Control": "no-store" };
  if (!user) return NextResponse.json({ signedIn: false }, { headers });
  return NextResponse.json(
    {
      signedIn: true,
      user: { name: nameFor(user), email: user.email, avatarUrl: user.avatarUrl },
      creator: user.creator ? { handle: user.creator.handle, displayName: user.creator.displayName } : null,
    },
    { headers },
  );
}
