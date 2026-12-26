import { SiteHeader, SiteFooter, StationLabel } from "@/components/Brand";

export const metadata = { title: "Sign in", robots: { index: false } };

// A button, not an automatic sign-in: email scanners open links, which would use up the token.
// Posts to /api/auth/verify (a plain form, full-page redirect), see that route.
export default async function Verify({ searchParams }: { searchParams: Promise<{ token?: string; next?: string }> }) {
  const { token, next } = await searchParams;
  return (
    <>
      <SiteHeader />
      <main className="wrap auth">
        <form action="/api/auth/verify" method="post" className="panel">
          <input type="hidden" name="token" value={token ?? ""} />
          {next && <input type="hidden" name="next" value={next} />}
          <StationLabel>Confirm sign-in</StationLabel>
          <h1>Sign in to FLAK.IT</h1>
          <button className="btn block" type="submit">Continue</button>
        </form>
      </main>
      <SiteFooter />
    </>
  );
}
