export function Flash({ error, saved }: { error?: string; saved?: string }) {
  if (error) return <p className="error" role="alert">{error}</p>;
  if (saved) return <p className="ok" role="status">Saved.</p>;
  return null;
}
