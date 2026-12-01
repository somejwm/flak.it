import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { SESSION_TTL_MS, userForSessionToken } from "./login";

export const SESSION_COOKIE = "flak_session";

export async function setSessionCookie(token: string) {
  (await cookies()).set(SESSION_COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: Math.floor(SESSION_TTL_MS / 1000),
  });
}

export async function sessionToken(): Promise<string | undefined> {
  return (await cookies()).get(SESSION_COOKIE)?.value;
}

export async function currentUser() {
  return userForSessionToken(await sessionToken());
}

/** For signed-in pages: the user, or a redirect to /login that comes back to `next` afterwards. */
export async function requireUser(next = "/dashboard") {
  const user = await currentUser();
  if (!user) redirect(`/login?next=${encodeURIComponent(next)}`);
  return user;
}

/** For dashboard pages that need a creator page: redirects to setup if there is none yet. */
export async function requireCreator() {
  const user = await requireUser();
  if (!user.creator) redirect("/dashboard/setup");
  return { user, creator: user.creator };
}
