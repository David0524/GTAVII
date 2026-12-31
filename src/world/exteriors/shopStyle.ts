/**
 * What a shop front is made of, shop by shop: frames, the panel under the glass, the sign band, the piers. By 1974 a block's fronts are fifty years of
 * remodeling side by side: painted wood of the 1910s, Vitrolite and stainless of the 1930s and 40s, enameled steel panels of the 50s, raw and bronze
 * aluminum of the 60s. Pure data and one rule: no two neighbors alike, along a front and over the lot line to the next house (each house deals its outer shops
 * from the half of the list its neighbor doesn't use).
 * The kinds are the ones to be seen in the 1970s and 80s street photographs the research records link to; which shop had which is PLAUSIBLE.
 */
export type V3 = [number, number, number];
/** how a facing is drawn: 0 painted wood or sheet metal (the kit's enamel), else a code in the 'bronze' material (nodes.ts 'trim') */
export const TRIM = { enamel: 0, metal: 1, vitrolite: 2, porcelain: 3, tile: 4, stainless: 5 } as const;
export interface Facing { code: number; col: V3 }
export interface ShopStyle {
  id: string; frame: Facing; /** the panel under the glass */ base: Facing; band: Facing;
  /** 'own' the building's masonry, 'clad' in the base's facing, 'painted' over in the band's color, 'column' a slim iron column before a dark recess */
  pier: 'own' | 'clad' | 'painted' | 'column';
  /** m from the shop's floor to the glass; how far the sign band comes down from the storey's top (the transom is behind it past 1.6) */
  sill: number; band0: number;
  /** upright bars in the big pane */ bars: number;
}
const e = (r: number, g: number, b: number): Facing => ({ code: TRIM.enamel, col: [r, g, b] }), t = (code: number, r: number, g: number, b: number): Facing => ({ code, col: [r, g, b] });
const ALU = t(1, 0.56, 0.56, 0.55), DARK = t(1, 0.075, 0.058, 0.045), STEEL = t(5, 0.6, 0.6, 0.59), GOLD = t(1, 0.42, 0.3, 0.13);
// reflectances of paint: dark green, brown, oxblood, cream, navy, black, gray, mustard
const PAINT = { green: e(0.045, 0.085, 0.055), brown: e(0.085, 0.052, 0.034), red: e(0.17, 0.035, 0.028), cream: e(0.5, 0.45, 0.33), navy: e(0.035, 0.05, 0.1), black: e(0.025, 0.025, 0.026), gray: e(0.2, 0.205, 0.2), ocher: e(0.33, 0.21, 0.07), blue: e(0.09, 0.17, 0.25) };
type Make = Omit<ShopStyle, 'sill' | 'band0' | 'bars'> & { for?: number[] };
/** the two halves; `for`: SHOP_KIND_ID it suits best */
const HALF: [Make[], Make[]] = [[
  { id: 'wood_green', frame: PAINT.green, base: PAINT.green, band: PAINT.green, pier: 'own', for: [16, 17, 9, 21] },
  { id: 'vitrolite_black', frame: STEEL, base: t(2, 0.012, 0.012, 0.013), band: t(2, 0.012, 0.012, 0.013), pier: 'clad', for: [1, 2, 8, 22] },
  { id: 'aluminum', frame: ALU, base: t(4, 0.3, 0.27, 0.2), band: PAINT.red, pier: 'painted', for: [10, 23, 4, 11] },
  { id: 'wood_ocher', frame: PAINT.brown, base: PAINT.ocher, band: PAINT.brown, pier: 'column', for: [14, 9, 7] },
  { id: 'porcelain_blue', frame: ALU, base: t(3, 0.1, 0.2, 0.3), band: t(3, 0.1, 0.2, 0.3), pier: 'clad', for: [23, 12, 16] },
  { id: 'bronze', frame: GOLD, base: t(4, 0.045, 0.075, 0.06), band: PAINT.black, pier: 'own', for: [13, 22, 5] },
], [
  { id: 'anodized', frame: DARK, base: DARK, band: t(3, 0.3, 0.27, 0.22), pier: 'own', for: [5, 13, 3] },
  { id: 'porcelain_cream', frame: STEEL, base: t(3, 0.5, 0.45, 0.35), band: t(3, 0.5, 0.45, 0.35), pier: 'clad', for: [7, 8, 6, 4] },
  { id: 'wood_red', frame: PAINT.cream, base: PAINT.red, band: PAINT.red, pier: 'column', for: [2, 21, 14, 12] },
  { id: 'stainless', frame: STEEL, base: STEEL, band: PAINT.navy, pier: 'painted', for: [8, 6, 10, 15] },
  { id: 'vitrolite_jade', frame: ALU, base: t(2, 0.12, 0.2, 0.14), band: t(2, 0.4, 0.38, 0.3), pier: 'clad', for: [3, 9, 2, 23] },
  { id: 'wood_black', frame: PAINT.black, base: PAINT.gray, band: PAINT.black, pier: 'own', for: [1, 15, 17, 11] },
]];
const hash = (q: number) => { const v = Math.sin(q * 12.9898 + 4.1) * 43758.5453; return v - Math.floor(v); };
/** which shop each bay belongs to: bays of one interiors unit, or two of a kind side by side */
export function shopGroups(bays: { unit?: string | null; kindId?: number }[], whole: boolean): number[] {
  let g = 0, run = 0; return bays.map((b, i) => { if (!i) return 0; const p = bays[i - 1], same = whole || (b.unit || p.unit ? b.unit === p.unit : b.kindId === p.kindId && run < 1); if (same) run++; else { g++; run = 0; } return g; });
}
/** the shops of one front, by group. `salt` 0..1 per front, `side` 0 or 1: the half the outer shops take (neighbors pass different ones) */
export function shopStyles(kinds: number[], salt: number, side: number, /** the makes by id, where a front names its shops' */ named?: string[]): ShopStyle[] {
  const out: ShopStyle[] = [], n = kinds.length;
  for (let i = 0; i < n; i++) {
    const outer = i === 0 || i === n - 1, L = HALF[(side + (outer ? 0 : i)) % 2].filter((q) => !out.slice(-2).some((p) => p.id === q.id) && out[i - 1]?.pier !== q.pier), had = (id: string) => out.filter((p) => p.id === id).length;
    const m = (named?.[i] ? HALF.flat().filter((q) => q.id === named[i]) : L.length ? L : HALF[(side + 1) % 2]).map((q, j) => ({ q, v: hash(salt * 97 + i * 7.3 + j * 1.7) + (q.for?.includes(kinds[i]) ? 0.55 : 0) - had(q.id) * 0.8 })).sort((a, b) => b.v - a.v)[0].q, h = hash(salt * 53 + i * 3.1);
    const { for: _, ...s } = m; void _; out.push({ ...s, sill: [0.55, 0.62, 0.55, 0.78][Math.floor(hash(h * 11) * 4)], band0: [1.0, 1.0, 1.3, 1.72][Math.floor(hash(h * 29) * 4)], bars: Math.floor(hash(h * 41) * 3) });
  }
  return out;
}
