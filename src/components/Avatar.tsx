export function Avatar({ name, url }: { name: string; url?: string | null }) {
  return (
    <div className="avatar" aria-hidden="true">
      {url ? <img src={url} alt="" /> : name.slice(0, 1).toUpperCase()}
    </div>
  );
}
