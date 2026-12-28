// Cached pages from the original station used a separate demo catalog.
// Reopen the current station once, preserving account and watch links.
(() => {
  const url = new URL(location.href);
  if (url.searchParams.has("station")) return;
  url.searchParams.set("station", "releases");
  location.replace(url.href);
})();
