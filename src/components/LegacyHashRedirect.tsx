"use client";
import { useEffect } from "react";

// Old static-site links used hashes like flak.it/#channel/lab. Send them to the new paths.
const CHANNEL_TO_HANDLE: Record<string, string> = {
  lab: "thebench",
  signal: "signalloss",
};

export function LegacyHashRedirect() {
  useEffect(() => {
    const m = window.location.hash.match(/^#channel\/([\w-]+)/);
    const handle = m && CHANNEL_TO_HANDLE[m[1]];
    if (handle) window.location.replace(`/${handle}`);
  }, []);
  return null;
}
