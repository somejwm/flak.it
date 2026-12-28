import { readFileSync, writeFileSync } from "node:fs";

// Keep the embedded station feed in the same order as THE's HTTP catalog.
const api = new URL("../site/assets/flak-v2/api/v1/", import.meta.url);
const feed = JSON.parse(readFileSync(new URL("catalog.json", api), "utf8"));
const assets = new Set(["art", "src", "poster", "portrait", "torrent", "captions"]);
const station = JSON.stringify(feed, (key, value) =>
  assets.has(key) && value ? "/assets/flak-v2/" + value : value, 1);
writeFileSync(new URL("local.js", api), "window.FLAK_LOCAL = " + station + ";\n");
