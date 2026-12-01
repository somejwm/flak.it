import { currentUser } from "@/lib/auth/session";
import { logoutAction } from "@/app/login/actions";
import { Brand } from "@/components/Brand";
import { DashNav } from "@/components/DashNav";

export const dynamic = "force-dynamic";
export const metadata = { title: "Dashboard", robots: { index: false } };

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  const user = await currentUser();
  const creator = user?.creator;
  return (
    <div className="dash">
      <header className="dash-top">
        <Brand />
        {user && (
          <div className="dash-top-links">
            <a className="btn ghost sm" href="/account">Account</a>
            <form action={logoutAction}>
              <button className="btn ghost sm" type="submit">Sign out</button>
            </form>
          </div>
        )}
      </header>
      {creator && (
        <DashNav handle={creator.handle} />
      )}
      <main className="dash-main">{children}</main>
    </div>
  );
}
