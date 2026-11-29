import Link from "next/link";
import { currentUser } from "@/lib/auth/session";
import { logoutAction } from "@/app/login/actions";

export const dynamic = "force-dynamic";
export const metadata = { title: "Dashboard", robots: { index: false } };

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  const user = await currentUser();
  const creator = user?.creator;
  return (
    <div className="dash">
      <header className="dash-top">
        <Link href="/dashboard" className="brand">FLAK<span>.it</span></Link>
        {user && (
          <form action={logoutAction}>
            <button className="linkish" type="submit">Sign out</button>
          </form>
        )}
      </header>
      {creator && (
        <nav className="dash-nav" aria-label="Dashboard">
          <Link href="/dashboard">Sales</Link>
          <Link href="/dashboard/deals">Deals</Link>
          <Link href="/dashboard/page-settings">Page</Link>
          <Link href="/dashboard/payouts">Payouts</Link>
          <a href={`/${creator.handle}`} target="_blank" rel="noopener">View page ↗</a>
        </nav>
      )}
      <main className="dash-main">{children}</main>
    </div>
  );
}
