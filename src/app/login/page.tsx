import { Brand } from "@/components/Brand";
import { redirect } from "next/navigation";
import { currentUser } from "@/lib/auth/session";
import { sendLinkAction } from "./actions";

export const metadata = { title: "Sign in", robots: { index: false } };

const ERRORS: Record<string, string> = {
  invalid_email: "That doesn't look like an email address.",
  too_many: "Too many sign-in links. Wait an hour and try again.",
  expired: "That link has expired or was already used. Send a new one.",
};

export default async function Login({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  if (await currentUser()) redirect("/dashboard");
  const sp = await searchParams;
  return (
    <main className="wrap">
      <header className="site-top"><Brand /></header>
      <div className="panel">
        {sp.sent ? (
          <>
            <p className="kicker">Creator sign in</p>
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
            <p className="kicker">For creators</p>
            <h1>Sign in or create your page</h1>
            <p className="muted">No password. We'll email you a link.</p>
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
  );
}
