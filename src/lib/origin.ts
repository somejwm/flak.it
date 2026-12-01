import { appUrl } from "./url";

/**
 * True when a state-changing request comes from flak.it itself. Browsers always send Origin on
 * cross-site POST/PUT, so this blocks other sites from acting with a viewer's session cookie.
 */
export function sameOrigin(req: Request): boolean {
  const origin = req.headers.get("origin");
  return origin !== null && origin === new URL(appUrl()).origin;
}
