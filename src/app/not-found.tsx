import Link from "next/link";

export default function NotFound() {
  return (
    <main className="wrap" style={{ textAlign: "center", paddingTop: 80 }}>
      <h1>Nothing on this frequency.</h1>
      <p className="muted">That page doesn't exist.</p>
      <Link className="btn" href="/">Go to FLAK.it</Link>
    </main>
  );
}
