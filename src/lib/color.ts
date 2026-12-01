/** Text colour (dark or light) that stays readable on a creator's accent colour. Expects #rrggbb. */
export function accentInk(hex: string): string {
  const m = /^#([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i.exec(hex);
  if (!m) return "#17111f";
  const [r, g, b] = m.slice(1).map((h) => {
    const c = parseInt(h, 16) / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  const lum = 0.2126 * r + 0.7152 * g + 0.0722 * b;
  // Pick whichever of near-black (#17111f) or white gives the higher contrast ratio.
  return (lum + 0.05) / 0.0569 >= 1.05 / (lum + 0.05) ? "#17111f" : "#ffffff";
}

/** Inline style that themes a page with a creator's accent colour. */
export function accentStyle(hex: string): Record<string, string> {
  return { "--accent": hex, "--accent-ink": accentInk(hex) };
}
