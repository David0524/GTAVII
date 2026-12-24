/** The haircuts (groom.ts): a comb field and layers each. Lengths and heights in mm on a standard head. */
import { HAIRLINES, norm, mad, smooth, clamp, type V3 } from './scalp';
import { away, field, toPart, type Style, type Spot, type Part } from './groom';

const DOWN: V3 = [0, -1, 0];
const mix = (a: V3, b: V3, t: number): V3 => norm([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]);
const CROWN: V3 = norm([0.06, 0.8, -0.6]);
/** fine short hairs along the edge, every style */
const wisps = (n: number, len: [number, number] = [9, 22]) => ({ n, soft: true, tiles: [4], len, w: [10, 16] as [number, number], h: [0.5, 1.6] as [number, number], segs: 4, jit: 0.45, past: 9, edge: 3.5, depth: [0.55, 0.9] as [number, number], where: (s: Spot) => smooth(24, 12, s.inside) * (0.12 + 0.88 * smooth(-3, 13, s.inside)) });
/** short root hairs that carry the first two centimetres, thinning out toward the skin */
const edge = (n: number, len: [number, number] = [14, 28], w: [number, number] = [9, 14]) => ({ n, soft: true, tiles: [2, 3, 3, 4], len, w, h: [0.6, 2.6] as [number, number], segs: 4, jit: 0.3, past: 6, edge: 1.5, depth: [0.4, 0.85] as [number, number], where: (s: Spot) => smooth(30, 18, s.inside) * smooth(5, 15, s.inside) });
const flyaways = (n: number, h: [number, number], len: [number, number]) => ({ n, tiles: [4], len, w: [10, 18] as [number, number], h, segs: 7, jit: 0.4, past: 8, depth: [0.9, 1] as [number, number], tuck: -0.3 });

/** a man's sideburns: the patch before the ear, its hairs growing down */
const burn = (s: Spot) => smooth(12, -2, s.up) * smooth(58, 66, s.az) * smooth(97, 90, s.az);
const sideburns = (n: number, len: [number, number] = [10, 17]) => ({ n, soft: true, tiles: [2, 3, 3], len, w: [8, 12] as [number, number], h: [0.6, 2.4] as [number, number], segs: 3, jit: 0.25, past: 7, edge: 1, depth: [0.45, 0.85] as [number, number], where: burn });
/** combed away from a parting, falling with the head's sides, a little back */
const fromPart = (p: Part, back = 0.3) => (s: Spot): V3 => {
  const t = toPart(s.d, p), a = away(s.d, [t.q]), side = smooth(48, 95, s.az) * smooth(75, 5, s.up);
  let f = mix(a, DOWN, 0.55 * side); f = norm(mad(f, [0, 0, -1], back * (0.35 + 0.65 * smooth(20, 70, s.az))));
  return mix(f, DOWN, burn(s));
};
/** short root hairs along the parting, leaning over it */
const partRoots = (p: Part, n: number) => ({ n, soft: true, tiles: [2, 3], len: [16, 30] as [number, number], w: [8, 12] as [number, number], h: [1, 4] as [number, number], segs: 4, jit: 0.55, depth: [0.5, 0.9] as [number, number], where: (s: Spot) => { const t = toPart(s.d, p); return s.d[1] > 0 ? smooth(12, 3, Math.abs(t.mm)) * t.along : 0; } });

/** the haze of single hairs every head carries against the light: short, sparse, standing a few mm off the surface */
const haze = (n: number, h: [number, number], len: [number, number] = [16, 30]) => ({ n, soft: true, faint: true, tiles: [4], len, w: [11, 17] as [number, number], h, segs: 4, jit: 0.55, tuck: -0.25, past: 6, depth: [0.9, 1] as [number, number], where: (s: Spot) => smooth(4, 14, s.inside) });

export type StyleId = 'parted' | 'combover' | 'perm' | 'crop' | 'back' | 'fringe';
export const STYLES: Record<StyleId, () => Style> = {
  // the early-seventies man's cut: thick, side-parted, a soft wave across the forehead, over the tops of the ears, to the collar
  parted: () => {
    const p: Part = { x: 0.4, back: -0.2 }, lift = (s: Spot) => { const t = toPart(s.d, p); return 0.35 + 0.65 * smooth(2, 34, Math.abs(t.mm)) * (t.mm > 0 ? 1 : 0.75) * (1 - 0.3 * smooth(-0.1, -0.5, s.d[2])); };
    return {
      part: p, sway: 2, line: HAIRLINES.man, front: -7, shine: 0.32, coil: 0.08, cap: () => 0.97, flow: fromPart(p),
      vol: (s) => (0.3 + 0.7 * smooth(0, 20, s.inside)) * (0.25 + 0.75 * (s.up > 40 ? lift(s) : 1)) * (0.6 + 0.4 * smooth(-60, 50, s.up)) * (1 - 0.6 * smooth(70, 88, s.az) * smooth(124, 108, s.az) * smooth(40, 5, s.up)), len: (s) => 0.55 + 0.45 * smooth(-70, 30, s.up),
      layers: [
        { n: 560, tiles: [0, 1], len: [50, 75], w: [11, 16], h: [2, 6], segs: 5, jit: 0.14, depth: [0.05, 0.4], where: (s) => smooth(2, 11, s.inside) * (1 - burn(s)), over: true, core: true },
        { n: 540, tiles: [0, 1, 2], len: [70, 100], w: [9, 14], h: [7, 13], segs: 8, jit: 0.17, wave: { a: 3, l: 62 }, depth: [0.4, 0.8], past: 12, where: (s) => (1 - burn(s)) * smooth(4, 14, s.inside), over: true, core: true },
        { n: 420, tiles: [2, 3, 6, 7], len: [75, 110], w: [8, 13], h: [11, 17], segs: 9, jit: 0.22, wave: { a: 4, l: 58 }, depth: [0.75, 1], past: 15, where: (s) => (1 - burn(s)) * smooth(6, 18, s.inside), over: true },
        partRoots(p, 2600), sideburns(5200), wisps(2600, [12, 28]), edge(1500, [18, 34]), haze(260, [12, 16]), flyaways(16, [12, 17], [45, 70]),
      ],
    };
  },
  // thinning hair kept long on one side and combed over the top: the scalp shows through, the sides are full
  combover: () => {
    const p: Part = { x: 0.62, back: -0.35 }, thin = (s: Spot) => smooth(22, 52, s.up) * smooth(138, 104, s.az) * smooth(-9, 4, toPart(s.d, p).mm), keep = (k: number) => (s: Spot) => (1 - thin(s) * (1 - k)) * (1 - burn(s));
    return {
      part: p, sway: 1.5, line: HAIRLINES.receding, shine: 0.35, coil: 0, cap: (s) => (0.95 - 0.87 * thin(s)) * (0.35 + 0.65 * smooth(0, 16, -toPart(s.d, p).mm + 30 * thin(s) + 30 * smooth(20, 40, Math.abs(toPart(s.d, p).mm)))), flow: fromPart(p, 0.12),
      vol: (s) => (0.35 + 0.65 * smooth(0, 16, s.inside)) * (0.55 + 0.45 * smooth(-60, 40, s.up)) * (1 - 0.45 * thin(s)), len: (s) => 0.35 + 0.65 * smooth(-60, 40, s.up),
      layers: [
        { n: 620, tiles: [0, 1, 2], len: [45, 70], w: [9, 14], h: [1.5, 4], segs: 5, jit: 0.12, depth: [0.1, 0.45], where: (s) => keep(0.1)(s) * smooth(2, 10, s.inside), core: true },
        { n: 620, tiles: [2, 3], len: [80, 125], w: [8, 13], h: [3, 7], segs: 8, jit: 0.12, depth: [0.5, 0.9], past: 4, where: (s) => keep(0.2)(s) * smooth(4, 14, s.inside), wave: { a: 1.5, l: 70 }, core: true },
        { n: 760, soft: true, tiles: [4, 4, 5], len: [90, 135], w: [10, 17], h: [1.5, 6], segs: 8, jit: 0.13, depth: [0.7, 1], past: 5, where: (s) => 0.25 + 0.75 * thin(s) },
        partRoots(p, 3200), sideburns(4600), wisps(2000, [10, 24]), edge(1200, [16, 30]), haze(180, [5, 8]), flyaways(16, [6, 10], [50, 80]),
      ],
    };
  },
  // a short permanent, brushed off the face: curls set all over, fullest at the crown and sides
  perm: () => ({
    sway: 5, line: HAIRLINES.woman, shine: 0.4, coil: 0.35, front: -5, cap: () => 0.97,
    flow: (s) => mix(away(s.d, [norm([0, 0.42, 1])]), DOWN, 0.15 + 0.55 * smooth(70, 130, s.az) * smooth(60, 0, s.up)),
    vol: (s) => (0.6 + 0.4 * smooth(0, 16, s.inside)) * (0.72 + 0.5 * smooth(-60, 60, s.up)), len: (s) => 0.7 + 0.3 * smooth(-40, 50, s.up),
    layers: [
      { n: 520, tiles: [0, 1, 12], len: [34, 52], w: [13, 18], h: [3, 7], segs: 5, jit: 0.35, depth: [0.05, 0.35], core: true },
      { n: 520, tiles: [12, 2, 3, 12], len: [42, 60], w: [7, 11], h: [6, 13], segs: 11, jit: 0.5, ring: { r: [4, 7], pitch: [24, 34] }, depth: [0.45, 1], past: 7, over: true, core: true },
      { n: 220, tiles: [13, 3], len: [36, 54], w: [5, 9], h: [10, 16], segs: 10, jit: 0.8, ring: { r: [5, 8], pitch: [26, 38] }, depth: [0.8, 1], past: 9, over: true },
      // curls that fall forward onto the forehead and in front of the ears
      { n: 900, tiles: [13, 3, 5], len: [22, 34], w: [5, 8], h: [4, 9], segs: 8, jit: 1.5, ring: { r: [3.5, 5.5], pitch: [22, 30] }, depth: [0.7, 1], past: 16, edge: 1, over: true, where: (s) => 0.6 * smooth(12, 2, s.inside) * smooth(104, 84, s.az) },
      wisps(2400, [10, 22]), edge(1300), haze(300, [13, 20]), flyaways(24, [12, 20], [40, 60]),
    ],
  }),
  // natural hair cropped close: a felt of tight coils, tapered over the ears and at the nape
  crop: () => ({
    line: HAIRLINES.natural, front: -5, shine: 0.25, coil: 1, cap: () => 1, capH: 1.6,
    flow: (s) => mad(away(s.d, [CROWN]), [field(s.d, 9, 31), field(s.d, 9, 37), field(s.d, 9, 41)], 1.1),
    vol: (s) => 0.35 + 0.65 * smooth(-45, 45, s.up) * smooth(0, 18, s.inside), len: (s) => 0.5 + 0.5 * smooth(-50, 40, s.up) * smooth(0, 16, s.inside),
    layers: [
      { n: 1000, tiles: [8, 9], len: [16, 24], w: [10, 14], h: [2, 5], segs: 3, jit: 0.9, depth: [0.1, 0.45], past: 2, core: true, where: (s) => smooth(3, 12, s.inside) },
      { n: 1900, tiles: [8, 9, 10, 10], len: [11, 17], w: [9, 13], h: [4, 8], segs: 2, jit: 1.4, stand: 0.55, depth: [0.45, 0.95], core: true, where: (s) => smooth(3, 13, s.inside) },
      { n: 1000, tiles: [10, 11], len: [12, 18], w: [10, 14], h: [6, 9], segs: 2, jit: 1.6, stand: 0.62, depth: [0.85, 1], where: (s) => smooth(8, 18, s.inside) },
      { n: 700, soft: true, tiles: [11], len: [10, 16], w: [11, 16], h: [8, 11], segs: 2, jit: 1.6, stand: 0.7, depth: [0.9, 1], where: (s) => smooth(6, 14, s.inside) },
      { n: 2600, soft: true, tiles: [14, 15], len: [9, 15], w: [10, 15], h: [0.5, 1.8], segs: 2, jit: 1, edge: 3, past: 7, depth: [0.5, 0.8], where: (s) => smooth(22, 12, s.inside) * (0.1 + 0.9 * smooth(-3, 13, s.inside)) },
    ],
  }),
  // thick hair combed straight back with tonic
  back: () => ({
    sway: 0.8, line: HAIRLINES.man, front: -4, shine: 0.75, coil: 0, cap: () => 0.96,
    flow: (s) => mix(mix(away(s.d, [norm([0, 0.2, 1])]), DOWN, 0.1 + 0.45 * smooth(75, 150, s.az) * smooth(70, -20, s.up)), DOWN, burn(s)),
    vol: (s) => (0.18 + 0.82 * smooth(0, 26, s.inside)) * (0.35 + 0.65 * smooth(-30, 60, s.up)), len: (s) => 0.4 + 0.6 * smooth(-60, 40, s.up),
    layers: [
      { n: 560, tiles: [0, 1], len: [50, 80], w: [10, 15], h: [1.5, 4], segs: 5, jit: 0.1, where: (s) => smooth(2, 12, s.inside), depth: [0.05, 0.4], core: true },
      { n: 560, tiles: [0, 1, 2], len: [75, 110], w: [8, 13], h: [4, 8], segs: 7, jit: 0.13, depth: [0.4, 0.8], past: 3, where: (s) => smooth(4, 14, s.inside), core: true },
      { n: 460, tiles: [2, 3, 5, 5], len: [80, 120], w: [7, 12], h: [6.5, 10], segs: 7, jit: 0.17, wave: { a: 1.4, l: 60 }, depth: [0.75, 1], past: 4 },
      sideburns(5200), wisps(2800, [12, 28]), edge(1700, [18, 36]), haze(260, [7, 10.5]), flyaways(12, [7, 10], [60, 90]),
    ],
  }),
  // bald on top: a soft white fringe round the sides and back, a few last hairs over the crown
  fringe: () => {
    const rim = (s: Spot) => { const top = 26 - 34 * smooth(80, 48, s.az) + 14 * smooth(100, 170, s.az) + 5 * field(s.d, 8, 51); return smooth(top + 11, top - 12, s.up); };
    return {
      sway: 1.5, line: HAIRLINES.man, shine: 0.1, coil: 0.15, cap: (s: Spot) => 0.5 * rim(s) ** 1.5,
      flow: (s: Spot) => mix(away(s.d, [norm([0, 0.75, 0.6])]), DOWN, 0.45), vol: (s: Spot) => 0.45 + 0.55 * smooth(-75, -5, s.up), len: (s: Spot) => 0.55 + 0.45 * smooth(-90, -10, s.up),
      layers: [
        { n: 1300, tiles: [2, 3], len: [22, 34], w: [6, 10], h: [1.5, 4.5], segs: 4, jit: 0.3, depth: [0.3, 0.65], where: rim, past: 5, core: true },
        { n: 1200, tiles: [3, 5, 5], len: [24, 40], w: [6, 10], h: [4, 8], segs: 5, jit: 0.5, depth: [0.6, 1], where: (s: Spot) => rim(s) ** 1.4, past: 7, wave: { a: 1.8, l: 30 }, core: true },
        { n: 700, tiles: [5], len: [18, 34], w: [6, 10], h: [0.8, 2.5], segs: 5, jit: 0.5, depth: [0.7, 1], where: (s: Spot) => clamp(rim(s) * (1 - rim(s)) * 4), past: 4 },
        { ...wisps(420), where: (s: Spot) => smooth(13, 2, s.inside) * rim(s) }, { ...haze(420, [6, 10]), where: rim }, { ...flyaways(40, [6, 11], [24, 38]), where: rim },
      ],
    };
  },
};
