import { SiteFooter, SiteHeader, StationLabel } from "@/components/Brand";
import { redirect } from "next/navigation";
import { currentUser } from "@/lib/auth/session";
import { sendLinkAction } from "./actions";
import { safeNext } from "@/lib/viewer";

export const metadata = { title: "Sign in", robots: { index: false } };

const ERRORS: Record<string, string> = {
  invalid_email: "That doesn't look like an email address.",
  too_many: "Too many sign-in links. Wait an hour and try again.",
  expired: "That link has expired or was already used. Send a new one.",
};

export default async function Login({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const sp = await searchParams;
  const next = safeNext(sp.next);
  if (await currentUser()) redirect(next ?? "/account");
  return (
    <>
      <SiteHeader />
      <main className="wrap auth">
        <div className="panel">
          {sp.sent ? (
            <>
              <StationLabel>Sign in</StationLabel>
              <h1>Check your email</h1>
              <p className="muted">We sent you a sign-in link. It works once and expires in 15 minutes.</p>
              {sp.dev && (
                <p className="notice">
                  Development mode, no email service set up: <a href={sp.dev}>open the sign-in link</a>.
                </p>
              )}
            </>
          ) : (
            <form action={sendLinkAction}>
              <StationLabel>Free account</StationLabel>
              <h1>Sign in to FLAK.IT</h1>
              <p className="muted">We’ll email you a sign-in link. If you’re new here, it also creates your free account.</p>
              {next && <input type="hidden" name="next" value={next} />}
              {sp.error && <p className="error">{ERRORS[sp.error] ?? "Something went wrong."}</p>}
              <label className="field">
                Email
                <input name="email" type="email" required autoComplete="email" placeholder="you@example.com" />
              </label>
              <button className="btn block" type="submit">Email me a link</button>
            </form>
          )}
        </div>
      </main>
      <SiteFooter />
    </>
  );
}
