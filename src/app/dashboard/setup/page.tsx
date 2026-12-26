import { StationLabel } from "@/components/Brand";
import { redirect } from "next/navigation";
import { requireUser } from "@/lib/auth/session";
import { Flash } from "@/components/Flash";
import { createCreatorAction } from "../actions";

export default async function Setup({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const user = await requireUser("/dashboard/setup");
  if (user.creator) redirect("/dashboard");
  const { error } = await searchParams;
  return (
    <form action={createCreatorAction} className="panel narrow">
      <StationLabel>FLAK for creators</StationLabel>
      <h1>Claim your page</h1>
      <Flash error={error} />
      <label className="field">
        Your page address
        <div className="prefix-input">
          <span>flak.it/</span>
          <input name="handle" required minLength={3} maxLength={30} pattern="[a-zA-Z0-9-]+" placeholder="yourname" autoCapitalize="none" />
        </div>
        <small className="muted">3 to 30 letters, numbers or hyphens.</small>
      </label>
      <label className="field">
        Name shown on your page
        <input name="displayName" required maxLength={60} placeholder="Your name or channel" />
      </label>
      <button className="btn block" type="submit">Create my page</button>
    </form>
  );
}
