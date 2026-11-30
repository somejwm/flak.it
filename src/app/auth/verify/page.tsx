import { verifyAction } from "@/app/login/actions";

export const metadata = { title: "Sign in", robots: { index: false } };

// A button, not an automatic sign-in: email scanners open links, which would use up the token.
export default async function Verify({ searchParams }: { searchParams: Promise<{ token?: string }> }) {
  const { token } = await searchParams;
  return (
    <main className="wrap">
      <form action={verifyAction} className="panel" style={{ marginTop: 40, textAlign: "center" }}>
        <input type="hidden" name="token" value={token ?? ""} />
        <h1 style={{ marginTop: 0 }}>Sign in to FLAK.it</h1>
        <button className="btn block" type="submit">Continue</button>
      </form>
    </main>
  );
}
