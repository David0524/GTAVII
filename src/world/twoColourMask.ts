/**
 * A two-colour picture (drawn on a canvas, so anti-aliased edges sit between the two) as one channel: 0 = the dark
 * colour, 255 = the light one, in linear light, judged by the red channel (dark and light: its two sRGB values).
 * Rows come out bottom-up, so uv match a CanvasTexture with flipY.
 */
export function twoColourMask(rgba: Uint8ClampedArray, w: number, h: number, dark: number, light: number): Uint8Array<ArrayBuffer> {
  const lin = (c: number) => { const v = c / 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; };
  const lo = lin(dark), hi = lin(light), lut = new Uint8Array(256), out = new Uint8Array(w * h);
  for (let i = 0; i < 256; i++) lut[i] = Math.round(255 * Math.min(1, Math.max(0, (lin(i) - lo) / (hi - lo))));
  for (let y = 0; y < h; y++) for (let x = 0, s = (h - 1 - y) * w * 4, d = y * w; x < w; x++) out[d + x] = lut[rgba[s + x * 4]];
  return out;
}
