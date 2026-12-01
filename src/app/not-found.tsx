import { Brand } from "@/components/Brand";

export default function NotFound() {
  return (
    <main className="wrap center">
      <header className="site-top"><Brand /></header>
      <h1 className="display">Nothing on this <em>frequency.</em></h1>
      <p className="muted">That page doesn't exist.</p>
      <a className="btn" href="/">Back to FLAK.it</a>
    </main>
  );
}
