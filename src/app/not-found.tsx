import { SiteHeader, SiteFooter } from "@/components/Brand";

export default function NotFound() {
  return (
    <>
      <SiteHeader />
      <main className="wrap auth">
        <h1 className="display">Nothing on this <em>frequency.</em></h1>
        <p className="muted">That page doesn't exist.</p>
        <a className="btn" href="/">Back to FLAK.IT</a>
      </main>
      <SiteFooter />
    </>
  );
}
