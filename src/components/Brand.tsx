// Plain anchors cross from Next.js to the Apache-served video site.
export function Brand() {
  return (
    <a className="brand" href="/" aria-label="FLAK.IT home">
      <img src="/brand/flak-logo.svg?v=uplay" alt="FLAK.IT" width={1216} height={280} />
    </a>
  );
}

export function StationLabel({ children }: { children: React.ReactNode }) {
  return (
    <p className="kicker">
      <svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.85" strokeLinecap="round" aria-hidden="true">
        <circle cx="12" cy="12" r="2" fill="currentColor" />
        <path d="M7.8 7.7a6 6 0 0 0 0 8.6m8.4 0a6 6 0 0 0 0-8.6M5 5a10 10 0 0 0 0 14m14 0a10 10 0 0 0 0-14" />
      </svg>
      {children}
    </p>
  );
}

export function SiteHeader({ children, tools }: { children?: React.ReactNode; tools?: React.ReactNode }) {
  return (
    <header className="site-top">
      <Brand />
      {children}
      <div className="tools">{tools ?? <a className="btn ghost sm" href="/">Discover ↗</a>}</div>
    </header>
  );
}

export function SignOut() {
  return <form action="/api/auth/logout" method="post"><button className="btn ghost sm" type="submit">Sign out</button></form>;
}

export function SiteFooter() {
  return (
    <footer className="site-foot">
      <Brand /><em>Let it air.</em>
      <nav aria-label="Footer">
        <a href="/#about">About FLAK</a>
        <a href="/#creators">For creators</a>
        <a href="/#saved">Library</a>
      </nav>
    </footer>
  );
}
