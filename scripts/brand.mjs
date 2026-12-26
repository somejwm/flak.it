// The station's SVGs are the originals from FLAK-IT-Brand-Kit.zip.
import { copyFile, writeFile } from "node:fs/promises";
import sharp from "sharp";

const art = "site/assets/flak-v2/art";
const wordmark = `${art}/flak.svg`;
const icon = `${art}/favicon.svg`;
const background = "#110d19";

await copyFile(wordmark, "site/assets/flak-logo.svg");
await copyFile(wordmark, "public/brand/flak-logo.svg");
await copyFile(icon, "site/assets/flak-favicon.svg");
await copyFile(icon, "src/app/icon.svg");

// Apple applies its own mask. Fill the rounded corners with the kit's ink.
await sharp(icon).resize(180).flatten({ background }).png().toFile("site/assets/apple-touch-icon.png");
await copyFile("site/assets/apple-touch-icon.png", "src/app/apple-icon.png");
await sharp(icon, { density: 144 }).resize(512).png().toFile("site/assets/flak-icon.png");

// Keep the wordmark inside both the square card and a centered landscape crop.
const logo = await sharp(wordmark).resize(900).png().toBuffer();
await sharp({ create: { width: 1080, height: 1080, channels: 3, background } })
  .composite([{ input: logo, gravity: "center" }])
  .removeAlpha().png().toFile("site/assets/flak-share.png");

// ICO directory followed by a PNG for each browser size, preserving transparency.
const sizes = [16, 32, 48];
const directory = Buffer.alloc(6 + 16 * sizes.length);
directory.writeUInt16LE(1, 2);
directory.writeUInt16LE(sizes.length, 4);
const frames = [];
let offset = directory.length;
for (const [i, size] of sizes.entries()) {
  const frame = await sharp(icon).resize(size).png().toBuffer();
  const entry = 6 + 16 * i;
  directory[entry] = directory[entry + 1] = size;
  directory.writeUInt16LE(1, entry + 4);
  directory.writeUInt16LE(32, entry + 6);
  directory.writeUInt32LE(frame.length, entry + 8);
  directory.writeUInt32LE(offset, entry + 12);
  frames.push(frame);
  offset += frame.length;
}
await writeFile("site/favicon.ico", Buffer.concat([directory, ...frames]));
