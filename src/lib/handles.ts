// Words the site needs for its own pages, so no creator can take them.
export const RESERVED_HANDLES = new Set([
  "about", "admin", "api", "app", "assets", "auth", "blog", "checkout", "creators",
  "dashboard", "explore", "faq", "help", "home", "legal", "login", "logout",
  "mock-checkout", "pricing", "privacy", "refunds", "settings", "signup",
  "static", "support", "terms", "thanks", "watch", "webhooks", "www", "_next",
  "favicon.ico", "robots.txt", "sitemap.xml", "flak", "flakit",
]);

const HANDLE_RE = /^[a-z0-9](?:[a-z0-9-]{1,28}[a-z0-9])$/;

export function normalizeHandle(raw: string): string {
  return raw.trim().toLowerCase();
}

export type HandleCheck = { ok: true; handle: string } | { ok: false; reason: string };

export function validateHandle(raw: string): HandleCheck {
  const handle = normalizeHandle(raw);
  if (!HANDLE_RE.test(handle)) {
    return { ok: false, reason: "Use 3 to 30 lowercase letters, numbers or hyphens, not starting or ending with a hyphen." };
  }
  if (handle.includes("--")) return { ok: false, reason: "No double hyphens." };
  if (RESERVED_HANDLES.has(handle)) return { ok: false, reason: "That name is reserved." };
  return { ok: true, handle };
}
