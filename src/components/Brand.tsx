// FLAK.it logo and motto, matching the static video site at flak.it/.
// Plain <a>, not next/link: in production "/" is the static site served by Apache, not this app.
export function Brand({ href = "/", motto = true }: { href?: string; motto?: boolean }) {
  return (
    <div className="brand-signature">
      <a className="brand" href={href} aria-label="FLAK.it home">
        <img src="/brand/flak-logo.svg" alt="" width={652} height={300} />
      </a>
      {motto && <a className="brand-motto" href="/#about">Let it air.</a>}
    </div>
  );
}
