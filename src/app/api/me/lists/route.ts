// The video site's Watch later / History / Following lists for the signed-in viewer.
import { NextResponse } from "next/server";
import { currentUser } from "@/lib/auth/session";
import { getLists, listsSchema, saveLists } from "@/lib/viewer";
import { sameOrigin } from "@/lib/origin";

export const dynamic = "force-dynamic";
const noStore = { "Cache-Control": "no-store" };

export async function GET() {
  const user = await currentUser();
  if (!user) return NextResponse.json({ error: "signed_out" }, { status: 401, headers: noStore });
  return NextResponse.json(await getLists(user.id), { headers: noStore });
}

/** Replace any of the lists sent (each must be the full list). */
export async function PUT(req: Request) {
  if (!sameOrigin(req)) return NextResponse.json({ error: "bad_origin" }, { status: 403 });
  const user = await currentUser();
  if (!user) return NextResponse.json({ error: "signed_out" }, { status: 401 });
  const text = await req.text();
  if (text.length > 50_000) return NextResponse.json({ error: "too_large" }, { status: 413 });
  let body: unknown;
  try { body = JSON.parse(text); } catch { return NextResponse.json({ error: "bad_json" }, { status: 400 }); }
  const parsed = listsSchema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: "invalid" }, { status: 400 });
  await saveLists(user.id, parsed.data);
  return NextResponse.json({ ok: true }, { headers: noStore });
}
