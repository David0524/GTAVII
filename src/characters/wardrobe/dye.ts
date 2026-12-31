/**
 * The same person in clothes of another colour. The crowd has a limited number of baked people, so copies of one person walk the same
 * streets; each copy wears one of the person's dyes. A dye multiplies the cloth's own colour (folds, weave and print stay), by the same
 * factors in the baked body's picture (crowdMaterial.ts), the full-detail body and the far body, so nobody changes colour coming closer.
 * Two garments at most: the outermost on top (coat, jacket, else shirt or dress) and the trousers or skirt; a suit is one cloth.
 * No three.js here (tests, tools and the build worker use it).
 */
import type { Fabric, Outfit } from './outfit';

export type RGB = [number, number, number];
/** factors on linear colour; null: as it is */
export interface Dye { upper: RGB | null; lower: RGB | null }
export const DYES_MAX = 3;
/** a cloth more than this much lighter than it was photographed shows the picture's grain; a black coat stays among the dark ones */
export const GAIN_MAX = 3;

const lin = (v: number) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4), srgb = (v: number) => (v <= 0.0031308 ? v * 12.92 : 1.055 * v ** (1 / 2.4) - 0.055);
export const linOf = (hex: string): RGB => { const n = parseInt(hex.slice(1, 7), 16); return [lin((n >> 16 & 255) / 255), lin((n >> 8 & 255) / 255), lin((n & 255) / 255)]; };
export const hexOf = (c: RGB) => '#' + c.map((v) => Math.round(255 * Math.min(1, Math.max(0, srgb(v)))).toString(16).padStart(2, '0')).join('');
const lab = (c: RGB): RGB => { const f = (t: number) => (t > 0.008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116), x = f((0.4124 * c[0] + 0.3576 * c[1] + 0.1805 * c[2]) / 0.9505), y = f(0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]), z = f((0.0193 * c[0] + 0.1192 * c[1] + 0.9505 * c[2]) / 1.089); return [116 * y - 16, 500 * (x - y), 200 * (y - z)]; };
export const apart = (a: RGB, b: RGB) => { const p = lab(a), q = lab(b); return Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]); };

// 1974 cloth, as worn on Manhattan sidewalks: muted; no bright head-to-toe colours
const NAVY = '#283148', CHARCOAL = '#3b3b3e', BROWN = '#4d392b', TAN = '#a8916a', GREY = '#75746f', OLIVE = '#55563a', SKY = '#a9bccd', CREAM = '#d2c6a6', WHITE = '#dedad0', DENIM = '#44597a', RUST = '#74412d', WINE = '#5e2c33', MUSTARD = '#a0875a', SAGE = '#7c8f78', TEAL = '#45635f', ROSE = '#ac7a74', SLATE = '#5d6a75', BLACK = '#222224', CORAL = '#98524a', BLUE = '#4a6186', LEAF = '#5a7558';
const COAT = [NAVY, CHARCOAL, BROWN, TAN, GREY, OLIVE, SLATE, TAN, GREY, BLACK], SHIRT = [WHITE, SKY, CREAM, TAN, GREY, SLATE, BROWN, WHITE], LEGS = [NAVY, CHARCOAL, BROWN, TAN, GREY, OLIVE, DENIM, CREAM, SLATE, BLACK];
/** the strong colours, and how many wear one above the waist: counted from film on midtown's office plazas (docs/research/people/STREET_CLOTHES_1974.md:
 *  12% of the men, 29% of the women, prints aside). Men otherwise in dark, grey, tan, white and light blue */
const STRONG_M = [RUST, WINE, MUSTARD, TEAL, OLIVE, SAGE, BLUE], STRONG_W = [CORAL, RUST, WINE, MUSTARD, TEAL, SAGE, ROSE, BLUE, LEAF], STRONG = { m: 0.17, w: 0.45 };

/** a colour that is seen from across the street, by its name; '' for all the quiet ones. Two of a kind side by side look like a uniform (look critic, 30 Dec) */
export function loud(c: RGB): '' | 'red' | 'yellow' | 'green' | 'blue' | 'pink' {
  const v = c.map((x) => srgb(Math.min(1, x))), M = Math.max(...v), d = M - Math.min(...v); if (M < 0.36 || d / M < 0.42) return '';
  const h = 60 * (M === v[0] ? ((v[1] - v[2]) / d + 6) % 6 : M === v[1] ? (v[2] - v[0]) / d + 2 : (v[0] - v[1]) / d + 4); return h < 16 || h > 345 ? 'red' : h < 70 ? 'yellow' : h < 170 ? 'green' : h < 265 ? 'blue' : 'pink';
}
/** what of an outfit is loud: the upper garment, else the lower */
export const loudOf = (o: Outfit) => loud(linOf((o.outer ?? o.top).fabric.color)) || (o.dress ? '' : loud(linOf(o.bottom.fabric.color)));

const factor = (from: RGB, to: RGB): RGB => from.map((v, k) => to[k] / Math.max(v, 0.0015)) as RGB;
const same = (a: Fabric, b: Fabric) => apart(linOf(a.color), linOf(b.color)) < 6;
const suited = (o: Outfit) => !!o.outer && same(o.outer.fabric, o.bottom.fabric);

/** the other colours this person's clothes come in: up to DYES_MAX, each plainly another colour than their own and than each other */
export function dyesOf(o: Outfit, seed: number, woman = false, skin?: string): Dye[] {
  if (o.uniform) return [];
  const one = o.dress && !o.outer, suit = suited(o), upper = linOf((o.outer ?? o.top).fabric.color), lower = linOf(o.bottom.fabric.color), out: Dye[] = [], had: [RGB, RGB][] = [[upper, lower]];
  const tone = skin ? linOf(skin) : null; // (outfit.ts UPPER_OFF_SKIN: no cloth the colour of the wearer's skin)
  const reach = (from: RGB, l: string[]) => l.map((h) => linOf(h)).filter((t) => factor(from, t).every((g) => g <= GAIN_MAX) && apart(from, t) > 14 && (!tone || apart(tone, t) >= (from === upper ? 17.5 : 15)));
  const plain = reach(upper, o.outer ? COAT : SHIRT), strong = o.outer && !woman ? [] : reach(upper, woman ? STRONG_W : STRONG_M), ups = [...plain, ...strong], lows = one || suit ? [] : reach(lower, LEGS); if (!ups.length && !lows.length) return [];
  const N = (ups.length || 1) * (lows.length + 1); let k = Math.imul(seed ^ 0x2545f491, 0x9e3779b1) >>> 0;
  for (let i = 0; i < N * 6 && out.length < DYES_MAX; i++) {
    k = (Math.imul(k, 1664525) + 1013904223) >>> 0; const r = k >>> 8, /* (whoever finds no third colour so takes any) */ from = i > N * 3 ? (ups.length ? ups : undefined) : (((r >> 3) & 1023) / 1024 < STRONG[woman ? 'w' : 'm'] ? [strong, plain] : [plain, strong]).find((q) => q.length), u = from ? from[(r >> 13) % from.length] : null, l = lows.length && (r >> 5) % 3 ? lows[(r >> 7) % lows.length] : null, U = u ?? upper, L = suit || one ? U : l ?? lower;
    // the shirt and the trousers of one colour are a uniform or pyjamas; two dyes of one person differ in the larger garment
    if (!suit && !one && apart(U, L) < 16) continue; if (had.some(([a, b]) => apart(a, U) < 11 && apart(b, L) < 22)) continue;
    had.push([U, L]); out.push({ upper: u && factor(upper, u), lower: suit || one ? u && factor(upper, u) : l && factor(lower, l) });
  }
  return out;
}

const dyed = (f: Fabric, g: RGB): Fabric => ({ ...f, color: hexOf(linOf(f.color).map((v, k) => Math.max(v, 0.0015) * g[k]) as RGB), color2: /^#/.test(f.color2 ?? '') ? hexOf(linOf(f.color2).map((v, k) => v * g[k]) as RGB) : f.color2 });
/** the outfit with a dye on it, in place */
export function wearDye(o: Outfit, d: Dye | null | undefined): Outfit {
  if (!d) return o;
  if (d.upper) { if (o.outer) o.outer = { ...o.outer, fabric: dyed(o.outer.fabric, d.upper) }; else o.top = { ...o.top, fabric: dyed(o.top.fabric, d.upper) }; }
  if (d.lower) o.bottom = { ...o.bottom, fabric: dyed(o.bottom.fabric, d.lower) };
  return o;
}

/** the factors that put one person's colours on another's body: until their own body is in, people of the crowd borrow one, and a dye mixed for their own
 *  shirt made the borrowed one another colour (in the opening film, with 24 bodies in, half the street wore red). A cloth too dark for the colour asked
 *  goes as far as it can without changing the hue */
export function lendDye(body: Outfit, theirs: Outfit, skin?: string): Dye {
  if (body.uniform || theirs.uniform) return { upper: null, lower: null };
  const up = (o: Outfit) => linOf((o.outer ?? o.top).fabric.color), low = (o: Outfit) => (o.dress && !o.outer ? up(o) : linOf(o.bottom.fabric.color));
  const f = (a: RGB, b: RGB): RGB => { const g = factor(a, b), k = Math.min(1, GAIN_MAX / Math.max(...g)); return g.map((v) => v * k) as RGB; };
  // the borrowed body has its own skin: a colour near that would undress it (tests/crowd-dressed.test.ts); that garment then goes darker
  const on = (own: RGB, g: RGB, least: number): RGB | null => { if (!skin) return g; const t = linOf(skin); for (const k of [1, 0.55, 0.3, 0.15]) { const h = g.map((v) => v * k) as RGB; if (apart(own.map((v, q) => Math.max(v, 0.0015) * h[q]) as RGB, t) >= least) return h; } return null; }; // (darker before not at all: a red body stayed red)
  const [u, l] = [f(up(body), up(theirs)), f(low(body), low(theirs))], one = body.dress && !body.outer; return { upper: on(up(body), u, 17.5), lower: one ? on(up(body), u, 17.5) : on(low(body), l, 15) };
}

/** a factor as one float of 24 bits (0..4, finer near 0), 0: none. The crowd's people texture carries it (crowdMaterial.ts reads it) */
export const packGain = (g: RGB | null | undefined): number => { if (!g) return 0; let n = 0; for (let k = 0; k < 3; k++) n = n * 256 + Math.min(255, Math.max(1, Math.round(255 * Math.sqrt(g[k] / 4)))); return n; };
export const unpackGain = (n: number): RGB => (n ? [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((q) => 4 * (q / 255) ** 2) as RGB : [1, 1, 1]);
