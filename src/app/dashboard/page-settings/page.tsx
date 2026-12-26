import { CopyLink } from "@/components/CopyLink";
import { db } from "@/lib/db";
import { requireCreator } from "@/lib/auth/session";
import { Flash } from "@/components/Flash";
import { addLinkAction, deleteLinkAction, saveProfileAction } from "../actions";

export default async function PageSettings({ searchParams }: { searchParams: Promise<{ saved?: string; error?: string }> }) {
  const { creator } = await requireCreator();
  const sp = await searchParams;
  const links = await db.link.findMany({ where: { creatorId: creator.id }, orderBy: { sortOrder: "asc" } });

  return (
    <>
      <div className="row-between">
        <h1>Your page</h1>
        <div className="row-actions">
          <a className="page-url" href={`/${creator.handle}`}>flak.it/{creator.handle}</a>
          <CopyLink path={`/${creator.handle}`} />
        </div>
      </div>
      <Flash {...sp} />

      <form action={saveProfileAction} className="panel">
        <h2 style={{ marginTop: 0 }}>Profile</h2>
        <label className="field">
          Name
          <input name="displayName" required maxLength={60} defaultValue={creator.displayName} />
        </label>
        <label className="field">
          Bio (one line)
          <input name="bio" maxLength={160} defaultValue={creator.bio} />
        </label>
        <div className="row">
          <label className="field">
            Photo URL
            <input name="avatarUrl" type="url" placeholder="https://…" defaultValue={creator.avatarUrl ?? ""} />
          </label>
          <label className="field" data-color>
            Colour
            <input name="accentColor" type="color" defaultValue={creator.accentColor} />
          </label>
        </div>
        <button className="btn" type="submit">Save profile</button>
      </form>

      <div className="panel" style={{ marginTop: 16 }}>
        <h2 style={{ marginTop: 0 }}>Links</h2>
        <div className="list">
          {links.map((l) => (
            <div key={l.id} className="list-item">
              <div><strong>{l.label}</strong><div className="muted small">{l.url}</div></div>
              <form action={deleteLinkAction}>
                <input type="hidden" name="id" value={l.id} />
                <button className="btn ghost sm" type="submit">Remove</button>
              </form>
            </div>
          ))}
        </div>
        <form action={addLinkAction} className="row" style={{ alignItems: "end", marginTop: 12 }}>
          <label className="field">Label<input name="label" required maxLength={40} placeholder="Instagram" /></label>
          <label className="field">URL<input name="url" type="url" required placeholder="https://instagram.com/you" /></label>
          <button className="btn" type="submit" style={{ flex: "0 0 auto", marginBottom: 14 }}>Add</button>
        </form>
      </div>
    </>
  );
}
