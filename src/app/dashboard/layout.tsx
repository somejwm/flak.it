import { currentUser } from "@/lib/auth/session";
import { SignOut, SiteFooter, SiteHeader, StationLabel } from "@/components/Brand";
import { DashNav } from "@/components/DashNav";

export const dynamic = "force-dynamic";
export const metadata = { title: "Dashboard", robots: { index: false } };

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  const user = await currentUser();
  const creator = user?.creator;
  return (
    <>
      <SiteHeader tools={user && <>
        <a className="btn sm" href="/account">Account</a>
        <SignOut />
      </>}>
        {creator && <DashNav handle={creator.handle} />}
      </SiteHeader>
      <main className={creator ? "dash-main" : "wrap auth"}>
        {creator && <StationLabel>Creator dashboard</StationLabel>}
        {children}
      </main>
      <SiteFooter />
    </>
  );
}
