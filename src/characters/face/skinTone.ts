/**
 * The cast sheets give a person's skin as it looks in a well-lit picture; the renderer wants what skin reflects. Used as they were,
 * the fairest (L* 84) came out as plaster and the deepest (L* 23) as near-black: skin reflects less light than the one and more than
 * the other. The colour chart's two skin patches, made to match real skin, are the anchors: light skin L* 66 a* 18 b* 18, dark skin
 * L* 38 a* 14 b* 14. Lightness is drawn in about them (84 -> 72, 23 -> 33), and the hue is moved half way to skin's own, where all tones
 * share much the same red and yellow; the sheet still orders and tells people apart. No light or display change. ?sheettone: as before.
 */
export const SHEET_TONE = typeof location !== 'undefined' && location.search.includes('sheettone');
const f = (t: number) => (t > 0.008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116), g = (t: number) => (t > 0.206893 ? t ** 3 : (t - 16 / 116) / 7.787);
const lin = (c: number) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4), enc = (c: number) => (c <= 0.0031308 ? 12.92 * c : 1.055 * c ** (1 / 2.4) - 0.055);
export function hexToLab(hex: string): [number, number, number] {
  const [r, q, b] = [1, 3, 5].map((i) => lin(parseInt(hex.slice(i, i + 2), 16) / 255));
  const x = f((0.4124 * r + 0.3576 * q + 0.1805 * b) / 0.95047), y = f(0.2126 * r + 0.7152 * q + 0.0722 * b), z = f((0.0193 * r + 0.1192 * q + 0.9505 * b) / 1.08883);
  return [116 * y - 16, 500 * (x - y), 200 * (y - z)];
}
export function labToHex(L: number, a: number, b: number): string {
  const y = (L + 16) / 116, X = g(y + a / 500) * 0.95047, Y = g(y), Z = g(y - b / 200) * 1.08883;
  return `#${[3.2406 * X - 1.5372 * Y - 0.4986 * Z, -0.9689 * X + 1.8758 * Y + 0.0415 * Z, 0.0557 * X - 0.204 * Y + 1.057 * Z].map((c) => Math.round(255 * Math.min(1, Math.max(0, enc(Math.max(0, c))))).toString(16).padStart(2, '0')).join('')}`;
}
/** what a sheet's skin colour reflects; flush 0..1 adds red (a ruddy face) */
export function skinAlbedo(sheet: string, flush = 0): string {
  if (SHEET_TONE) return sheet; const [L, a, b] = hexToLab(sheet);
  // deep skin holds less red and yellow than the chart's dark patch, or it reads as terracotta in daylight (NIST's darkest measured arms,
  // docs/refs/faces.md 2.2: about a* 12, b* 13 at L* 43, and falling below that). ?terracotta: as before
  const L2 = 17.5 + 0.655 * L, k = typeof location !== 'undefined' && location.search.includes('terracotta') ? 1 : 1 - 0.2 * Math.min(1, Math.max(0, (50 - L2) / 15));
  return labToHex(L2, (a * 0.5 + 6.5) * k + 4 * flush, (b * 0.5 + 8.5) * (1 - (1 - k) * 0.7));
}
