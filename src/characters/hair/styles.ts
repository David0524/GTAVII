/** The haircuts (groom.ts): a comb field and layers each. Lengths and heights in mm on a standard head. */
import { HAIRLINES, norm, mad, smooth, type V3 } from './scalp';
import { away, field, toPart, type Style, type Spot, type Part } from './groom';

const DOWN: V3 = [0, -1, 0];
const mix = (a: V3, b: V3, t: number): V3 => norm([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]);
const CROWN: V3 = norm([0.06, 0.8, -0.6]);
/** a man's sideburns: the patch before the ear, its hairs growing down */
const burn = (s: Spot) => smooth(12, -2, s.up) * smooth(58, 66, s.az) * smooth(97, 90, s.az);
/** THE EDGE, one method for every cut: separate tapering hairs, long enough to run into the locks behind (short ones lay on the brow as dashes), growing the way the hair is combed, none at the skin's side
 *  and close together 2 cm in; locks start only behind them and with broken-up roots (groom.ts `mark`), the scalp's tone fades under both */
const edge = (n: number, len: [number, number] = [13, 28], ed: (s: Spot) => number = (s) => s.inside) => ({ n: Math.round(n * (len[1] > 20 ? 1.2 : 1.1)), soft: true, rim: true, tiles: [5], len, w: (len[1] > 20 ? [3.4, 5.2] : [5.6, 8.4]) as [number, number], h: [0.3, 1.8] as [number, number], segs: len[1] > 20 ? 3 : 2, jit: len[1] > 20 ? 0.3 : 0.42, past: 9, edge: 5, depth: [0.6, 0.95] as [number, number], tuck: 0.1, where: (s: Spot) => { const e = ed(s); return smooth(-5, 14, e) * smooth(40, 28, e); } });
/** the band behind the edge: the same single hairs, longer and closer, lying over the locks' roots so tone and hair arrive together */
const fill = (n: number, len: [number, number] = [16, 28], ed: (s: Spot) => number = (s) => s.inside) => ({ n, soft: true, tiles: [5], len, w: [8, 12] as [number, number], h: [1, 4] as [number, number], segs: 3, jit: 0.26, past: 5, depth: [0.6, 0.95] as [number, number], tuck: 0.1, where: (s: Spot) => { const e = ed(s); return smooth(4, 14, e) * smooth(36, 24, e) * (1 - burn(s)); } });
/** the shade of cut hairs in the skin under the line and the sideburns: without it the edge's hairs were strokes on bare skin */
const shade = (k = 0.55, back = 1) => ({ n: 3600, soft: true, shade: true, tiles: [14], len: [7, 9] as [number, number], w: [7.5, 9] as [number, number], h: [0, 0.2] as [number, number], segs: 2, jit: 0.6, past: 12, edge: 6, depth: [k * 0.75, k] as [number, number], tuck: 0, where: (s: Spot) => Math.max(smooth(-7, 3, s.inside) * smooth(24, 14, s.inside), burn(s)) * (s.az > 104 ? back : 1) });
const flyaways = (n: number, h: [number, number], len: [number, number]) => ({ n, tiles: [4], len, w: [10, 18] as [number, number], h, segs: 7, jit: 0.4, past: 8, depth: [0.9, 1] as [number, number], tuck: -0.3 });

const sideburns = (n: number, len: [number, number] = [10, 17]) => ({ n: Math.round(n * 1.35), soft: true, rim: true, tiles: [5], len: [len[0] * 0.6, len[1] * 0.68] as [number, number], w: [7, 10] as [number, number], h: [0.3, 1.4] as [number, number], segs: 2, jit: 0.25, past: 7, edge: 1, depth: [0.45, 0.85] as [number, number], where: burn });
/** combed away from a parting, falling with the head's sides, a little back */
const fromPart = (p: Part, back = 0.3) => (s: Spot): V3 => {
  const t = toPart(s.d, p), a = away(s.d, [t.q]), side = smooth(48, 95, s.az) * smooth(75, 5, s.up);
  let f = mix(a, DOWN, 0.55 * side); f = norm(mad(f, [0, 0, -1], back * (0.35 + 0.65 * smooth(20, 70, s.az))));
  return mix(f, DOWN, burn(s));
};
/** short root hairs along the parting, leaning over it */
const partRoots = (p: Part, n: number) => ({ n, soft: true, rim: true, tiles: [5], len: [10, 20] as [number, number], w: [7.5, 11] as [number, number], h: [0.6, 3] as [number, number], segs: 2, jit: 0.9, depth: [0.5, 0.9] as [number, number], where: (s: Spot) => { const t = toPart(s.d, p); return s.d[1] > 0 ? smooth(18, 8, Math.abs(t.mm)) * t.along : 0; } });

/** the haze of single hairs every head carries against the light: short, sparse, standing a few mm off the surface */
const haze = (n: number, h: [number, number], len: [number, number] = [16, 30]) => ({ n, soft: true, faint: true, tiles: [4], len, w: [11, 17] as [number, number], h, segs: 4, jit: 0.55, tuck: -0.25, past: 6, depth: [0.9, 1] as [number, number], where: (s: Spot) => smooth(4, 14, s.inside) });

/** tight coils cropped close (`h`: height, 1 = about 9 mm). In photographs no curl stands alone on the forehead: the mass comes to the line,
 *  small coils break its edge up, and the tone under it is gone within a centimetre */
const coils = (o: { line: Style['line']; front: number; h: number }): Style => ({
  line: o.line, front: o.front, shine: 0.25, coil: 1, cap: () => 0.95, capH: 0.7, tone: [-5, 11],
  flow: (s) => mad(away(s.d, [CROWN]), [field(s.d, 9, 31), field(s.d, 9, 37), field(s.d, 9, 41)], 1.1),
  vol: (s) => o.h * (0.35 + 0.65 * smooth(-45, 45, s.up) * smooth(0, 18, s.inside)), len: (s) => (0.6 + 0.4 * o.h) * (0.5 + 0.5 * smooth(-50, 40, s.up) * smooth(0, 16, s.inside)),
  layers: [
    { n: 560, tiles: [7], len: [16, 24], w: [10, 14], h: [2, 5], segs: 2, jit: 0.9, depth: [0.1, 0.45], past: 2, core: true, where: (s) => smooth(12, 20, s.inside) },
    { n: 2050, tiles: [7], len: [9, 14], w: [7.5, 11], h: [4, 8], segs: 2, jit: 1.4, stand: 0.55, depth: [0.45, 0.95], core: true, where: (s) => smooth(11, 20, s.inside) },
    { n: 900, tiles: [7, 7, 15], len: [10, 16], w: [8, 12], h: [6, 9], segs: 2, jit: 1.6, stand: 0.62, depth: [0.85, 1], where: (s) => smooth(14, 26, s.inside) },
    { n: 800, soft: true, tiles: [15, 7], len: [13, 21], w: [10, 15], h: [8, 12], segs: 2, jit: 1.6, stand: 0.78, depth: [0.9, 1], where: (s) => smooth(6, 14, s.inside) },
    // the edge: small coils, close together and strong from half a centimetre in
    { n: 9600, soft: true, rim: true, tiles: [15], len: [6.5, 10.5], w: [6.5, 10.5], h: [1.2, 5], segs: 2, jit: 1.5, past: 1, edge: 0, depth: [0.5, 0.9], where: (s) => smooth(1, 9, s.inside) * smooth(28, 20, s.inside) },
    // and baby hair, finest at the temples and the nape
    { ...edge(2600, [4, 9]), w: [6, 8.5] },
  ],
});

/** pulled back smooth to a tie, the hair combed toward it from all round */
const tied = (g: NonNullable<Style['gather']>, o: { front?: number; shine?: number; h?: number; loose?: number } = {}): Style => { const h = o.h ?? 1; return {
  gather: g, sway: g.kind === 'tail' ? 26 : 2, line: HAIRLINES.woman, front: o.front ?? -4, shine: o.shine ?? 0.3, coil: 0, cap: () => 0.96,
  flow: (s) => sub3(g.d, s.d), vol: (s) => h * (0.2 + 0.8 * smooth(0, 26, s.inside)) * (0.7 + 0.3 * smooth(-40, 60, s.up)),
  layers: [
    { n: 460, tiles: [0, 1], len: [70, 110], w: [11, 16], h: [1.5, 4], segs: 4, jit: 0.07, where: (s) => smooth(6, 16, s.inside), depth: [0.05, 0.4], core: true },
    { n: 520, tiles: [0, 1, 2], len: [80, 130], w: [9, 13], h: [3, 6], segs: 7, jit: 0.09, depth: [0.4, 0.8], past: 3, where: (s) => smooth(7, 18, s.inside), core: true },
    { n: 420, tiles: [2, 3, 3], len: [80, 130], w: [7, 11], h: [5, 7.5], segs: 7, jit: 0.12, depth: [0.75, 1], past: 4, where: (s) => smooth(9, 22, s.inside) },
    shade(0.4, 0.7), edge(4000, [13, 28]), fill(3600, [18, 32]), haze(o.loose ?? 260, [6, 11]), flyaways(14, [7, 11], [40, 70]),
  ],
}; };
const sub3 = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
/** straight or waved, falling free from a parting: a bob, a wig, a shag */
const falling = (o: { x: number; len: [number, number]; h: number; shine: number; wave?: { a: number; l: number }; jit?: number; layered?: number; front?: number }): Style => { const p: Part = { x: o.x, back: -0.35 }, j = o.jit ?? 0.1, short = (s: Spot) => 1 - (o.layered ?? 0) * smooth(-20, 80, s.up); return {
  part: p, sway: 30, line: HAIRLINES.woman, front: o.front ?? -5, shine: o.shine, coil: 0, cap: () => 0.97, flow: fromPart(p, 0.12),
  vol: (s) => o.h * (0.3 + 0.7 * smooth(0, 20, s.inside)) * (0.45 + 0.55 * smooth(2, 34, Math.abs(toPart(s.d, p).mm) + (s.up < 40 ? 40 : 0))), len: short,
  layers: [
    { n: 420, tiles: [0, 1], len: [o.len[0] * 0.75, o.len[1] * 0.85], w: [13, 18], h: [2, 6], segs: 6, jit: j, hang: 0, depth: [0.05, 0.4], over: true, core: true, where: (s) => smooth(5, 15, s.inside) },
    { n: 420, tiles: [0, 1, 2], len: o.len, w: [10, 15], h: [6, 11], segs: 9, jit: j, hang: 0, wave: o.wave, depth: [0.4, 0.8], past: 6, over: true, core: true, where: (s) => smooth(7, 18, s.inside) },
    { n: 330, tiles: [2, 3, 3], len: o.len, w: [7, 12], h: [9, 14], segs: 10, jit: j * 1.4, hang: 0, wave: o.wave, depth: [0.75, 1], past: 8, over: true, where: (s) => smooth(9, 22, s.inside) },
    partRoots(p, 3200), shade(0.4, 0), edge(3800), fill(3000), haze(220, [9, 14]), flyaways(16, [10, 15], [60, 100]),
  ],
}; };
/** a weekly set: big smooth curls brushed off the face, `h` its height */
const setCurls = (h: number, r: [number, number], shine: number, smoothK = 0): Style => ({
  sway: 4, line: HAIRLINES.woman, front: -4, shine, coil: smoothK ? 0 : 0.15, cap: () => 0.97,
  flow: (s) => mix(away(s.d, [norm([0, 0.42, 1])]), DOWN, 0.15 + 0.5 * smooth(70, 130, s.az) * smooth(60, 0, s.up)),
  vol: (s) => h * (0.4 + 0.6 * smooth(0, 22, s.inside)) * (0.7 + 0.5 * smooth(-50, 60, s.up)), len: (s) => 0.7 + 0.3 * smooth(-40, 50, s.up),
  // (a roller set brushed over: soft round curls on a surface that rises and falls with them)
  ...(smoothK ? {} : { roll: { a: 5, l: 40, from: norm([0, 0.42, 1]) as V3 } }),
  layers: [
    { n: 460, tiles: [0, 1], len: [40, 62], w: [13, 18], h: [3, 7], segs: 4, jit: 0.2, depth: [0.05, 0.35], core: true, where: (s) => smooth(6, 16, s.inside) },
    { n: smoothK ? 560 : 540, tiles: smoothK ? [0, 1, 2] : [1, 12, 2], len: smoothK ? [90, 130] : [42, 60], w: smoothK ? [10, 15] : [8, 12], h: smoothK ? [7, 14] : [6, 12], segs: 8, tuck: smoothK ? 0.75 : 0.35, jit: smoothK ? 0.1 : 0.3, ...(smoothK ? { wave: { a: 3, l: 60 } } : { ring: { r: [r[0] * 0.7, r[1] * 0.75] as [number, number], pitch: [32, 44] as [number, number] } }), depth: [0.45, 0.9], past: 6, over: true, core: true, where: (s) => smooth(8, 18, s.inside) },
    { n: smoothK ? 380 : 330, tiles: smoothK ? [2, 3] : [12, 13, 3], len: smoothK ? [95, 140] : [40, 58], w: smoothK ? [8, 12] : [6, 10], h: smoothK ? [11, 17] : [9, 14], segs: 8, tuck: smoothK ? 0.8 : 0.35, jit: smoothK ? 0.15 : 0.38, ...(smoothK ? { wave: { a: 4, l: 60 } } : { ring: { r: [r[0] * 0.7, r[1] * 0.8] as [number, number], pitch: [32, 46] as [number, number] } }), depth: [0.75, 1], past: 7, over: true, where: (s) => smooth(12, 24, s.inside) },
    // the turned-under ends, round the face and at the nape
    ...(smoothK ? [] : [{ n: 180, tiles: [12, 3], len: [30, 42] as [number, number], w: [8, 12] as [number, number], h: [7, 11] as [number, number], segs: 8, jit: 0.25, ring: { r, pitch: [30, 42] as [number, number] }, depth: [0.7, 1] as [number, number], past: 6, over: true, where: (s: Spot) => smooth(8, 16, s.inside) * smooth(34, 22, s.inside) }]),
    edge(4000), fill(2800, [14, 24]), ...(smoothK ? [] : [haze(260, [12, 18]), flyaways(12, [12, 18], [40, 60])]),
  ],
});

export type StyleId = 'parted' | 'combover' | 'perm' | 'crop' | 'cropman' | 'back' | 'fringe' | 'side' | 'barber' | 'crew' | 'pomp' | 'collar' | 'afro' | 'curls' | 'set' | 'bouffant' | 'bob' | 'long' | 'wig' | 'shag' | 'chignon' | 'bun' | 'tail' | 'cornrows';
export const STYLES: Record<StyleId, () => Style> = {
  // the early-seventies man's cut: thick, side-parted, a soft wave across the forehead, over the tops of the ears, to the collar
  parted: () => {
    const p: Part = { x: 0.4, back: -0.2 }, lift = (s: Spot) => { const t = toPart(s.d, p); return 0.35 + 0.65 * smooth(2, 34, Math.abs(t.mm)) * (t.mm > 0 ? 1 : 0.75) * (1 - 0.3 * smooth(-0.1, -0.5, s.d[2])); };
    return {
      part: p, sway: 17, line: HAIRLINES.man, front: -7, shine: 0.2, coil: 0.08, cap: () => 0.97, flow: fromPart(p),
      vol: (s) => (0.3 + 0.7 * smooth(0, 20, s.inside)) * (0.25 + 0.75 * (s.up > 40 ? lift(s) : 1)) * (0.6 + 0.4 * smooth(-60, 50, s.up)) * (1 - 0.6 * smooth(70, 88, s.az) * smooth(124, 108, s.az) * smooth(40, 5, s.up)), len: (s) => 0.55 + 0.45 * smooth(-70, 30, s.up),
      layers: [
        { n: 440, tiles: [0, 1], len: [50, 75], w: [12, 17], h: [2, 6], segs: 3, jit: 0.14, depth: [0.05, 0.4], where: (s) => smooth(5, 15, s.inside) * (1 - burn(s)), over: true, core: true },
        { n: 400, tiles: [0, 1, 2], len: [58, 104], w: [8, 13], h: [7, 13], segs: 7, jit: 0.17, wave: { a: 2.4, l: 72 }, depth: [0.4, 0.8], past: 12, where: (s) => (1 - burn(s)) * smooth(6, 17, s.inside), over: true, core: true },
        { n: 330, tiles: [2, 3, 6, 7], len: [55, 114], w: [6, 11], h: [10, 17], segs: 8, jit: 0.25, wave: { a: 3, l: 72 }, depth: [0.75, 1], past: 15, where: (s) => (1 - burn(s)) * smooth(9, 22, s.inside), over: true },
        partRoots(p, 4200), shade(), sideburns(2800), edge(4000), fill(3200), haze(260, [12, 16]), flyaways(16, [12, 17], [45, 70]),
      ],
    };
  },
  // thinning hair kept long on one side and combed over the top: the scalp shows through, the sides are full
  combover: () => {
    const p: Part = { x: 0.62, back: -0.35 }, thin = (s: Spot) => smooth(22, 52, s.up) * smooth(138, 104, s.az) * smooth(-9, 4, toPart(s.d, p).mm), keep = (k: number) => (s: Spot) => (1 - thin(s) * (1 - k)) * (1 - burn(s));
    return {
      part: p, sway: 12, line: HAIRLINES.receding, shine: 0.35, coil: 0, cap: (s) => (0.95 - 0.87 * thin(s)) * Math.max(0.9 * smooth(-0.12, -0.3, s.d[2]), 0.35 + 0.65 * smooth(0, 16, -toPart(s.d, p).mm + 30 * thin(s) + 30 * smooth(20, 40, Math.abs(toPart(s.d, p).mm)))), flow: fromPart(p, 0.12),
      vol: (s) => (0.35 + 0.65 * smooth(0, 16, s.inside)) * (0.55 + 0.45 * smooth(-60, 40, s.up)) * (1 - 0.45 * thin(s)), len: (s) => 0.35 + 0.65 * smooth(-60, 40, s.up),
      layers: [
        { n: 620, tiles: [0, 1, 2], len: [45, 70], w: [9, 14], h: [1.5, 4], segs: 5, jit: 0.12, depth: [0.1, 0.45], where: (s) => keep(0.1)(s) * smooth(2, 10, s.inside), core: true },
        { n: 620, tiles: [2, 3], len: [80, 125], w: [8, 13], h: [3, 7], segs: 8, jit: 0.12, depth: [0.5, 0.9], past: 4, where: (s) => keep(0.2)(s) * smooth(4, 14, s.inside), wave: { a: 1.5, l: 70 }, core: true },
        // the whorl where the parting ends (with nothing starting there, a star of bare skin)
        { n: 2400, tiles: [1, 2, 3], len: [36, 58], w: [7, 11], h: [2, 6], segs: 5, jit: 0.4, tuck: 0.5, depth: [0.4, 0.95], where: (s) => { const q = norm([p.x, 0.7, p.back - 0.06]); return smooth(0.9, 0.975, s.d[0] * q[0] + s.d[1] * q[1] + s.d[2] * q[2]) * smooth(-0.05, -0.22, s.d[2]); }, core: true },
        { n: 760, soft: true, tiles: [4], len: [90, 135], w: [10, 17], h: [1.5, 6], segs: 8, jit: 0.13, depth: [0.7, 1], past: 5, where: (s) => 0.25 + 0.75 * thin(s) },
        partRoots(p, 3200), shade(), sideburns(4600), edge(5200), haze(180, [5, 8]), flyaways(16, [6, 10], [50, 80]),
      ],
    };
  },
  // a short permanent, brushed off the face: curls set all over, fullest at the crown and sides
  perm: () => ({
    sway: 9, line: HAIRLINES.woman, shine: 0.24, coil: 0.35, front: -5, cap: () => 0.97,
    flow: (s) => mix(away(s.d, [norm([0, 0.42, 1])]), DOWN, 0.15 + 0.55 * smooth(70, 130, s.az) * smooth(60, 0, s.up)),
    vol: (s) => (0.6 + 0.4 * smooth(0, 16, s.inside)) * (0.72 + 0.5 * smooth(-60, 60, s.up)), len: (s) => 0.7 + 0.3 * smooth(-40, 50, s.up),
    layers: [
      { n: 520, tiles: [0, 1, 12], len: [34, 52], w: [13, 18], h: [3, 7], segs: 4, jit: 0.35, depth: [0.05, 0.35], core: true, where: (s) => smooth(6, 16, s.inside) },
      { n: 520, tiles: [12, 2, 3, 12], len: [42, 60], w: [7, 11], h: [6, 13], segs: 9, jit: 0.5, ring: { r: [4, 7], pitch: [24, 34] }, depth: [0.45, 1], past: 7, over: true, core: true, where: (s) => smooth(8, 18, s.inside) },
      { n: 220, tiles: [13, 3], len: [36, 54], w: [5, 9], h: [10, 16], segs: 8, jit: 0.8, ring: { r: [5, 8], pitch: [26, 38] }, depth: [0.8, 1], past: 9, over: true, where: (s) => smooth(12, 24, s.inside) },
      // loose curls just behind the line, falling any way, some onto the forehead
      { n: 800, tiles: [13, 3], len: [22, 34], w: [5, 8], h: [4, 9], segs: 6, jit: 1.5, ring: { r: [3.5, 5.5], pitch: [22, 30] }, depth: [0.7, 1], past: 8, over: true, soft: true, where: (s) => 0.8 * smooth(5, 13, s.inside) * smooth(26, 16, s.inside) * smooth(104, 84, s.az) },
      edge(4000), fill(2600, [14, 24]), haze(300, [13, 20]), flyaways(24, [12, 20], [40, 60]),
    ],
  }),
  // natural hair cropped close: a felt of tight coils, tapered over the ears and at the nape
  // (a short natural worn round: the line curves down to the temples with no corner, and comes in softly)
  crop: () => ({ ...coils({ line: HAIRLINES.round, front: -7, h: 1.45 }), tone: [-3, 20] as [number, number] }),
  // the same on a man, cut shorter, the temples a little back
  cropman: () => coils({ line: HAIRLINES.man, front: -5, h: 0.72 }),
  // thick hair combed straight back with tonic
  back: () => ({
    sway: 6, line: HAIRLINES.man, front: -4, shine: 0.4, coil: 0, cap: () => 0.96,
    flow: (s) => mix(mix(away(s.d, [norm([0, 0.2, 1])]), DOWN, 0.1 + 0.45 * smooth(75, 150, s.az) * smooth(70, -20, s.up)), DOWN, burn(s)),
    vol: (s) => (0.18 + 0.82 * smooth(0, 26, s.inside)) * (0.35 + 0.65 * smooth(-30, 60, s.up)), len: (s) => 0.4 + 0.6 * smooth(-60, 40, s.up),
    layers: [
      { n: 440, tiles: [0, 1], len: [50, 80], w: [11, 16], h: [1.5, 4], segs: 3, jit: 0.1, depth: [0.05, 0.4], where: (s) => smooth(8, 18, s.inside) * (1 - burn(s)), core: true },
      { n: 470, tiles: [0, 1, 2], len: [75, 110], w: [9, 14], h: [4, 8], segs: 7, jit: 0.13, depth: [0.4, 0.8], past: 3, where: (s) => smooth(9, 19, s.inside) * (1 - burn(s)), core: true },
      { n: 460, tiles: [2, 3, 3, 4], len: [80, 120], w: [7, 12], h: [6.5, 10], segs: 7, jit: 0.17, wave: { a: 1.4, l: 60 }, depth: [0.75, 1], past: 4, where: (s) => smooth(12, 24, s.inside) * (1 - burn(s)) },
      // single hairs lying across the locks, a few of them loose: combed hair is never all parallel
      { n: 210, soft: true, tiles: [4], len: [55, 95], w: [11, 17], h: [8, 11.5], segs: 6, jit: 0.42, tuck: 0.1, past: 5, depth: [0.9, 1], where: (s) => smooth(14, 26, s.inside) * (1 - burn(s)) },
      shade(), sideburns(2800), edge(3900, [9, 19]), fill(3600), haze(230, [7, 10.5]), flyaways(16, [7, 11], [60, 90]),
    ],
  }),
  // bald on top: a soft white fringe round the sides and back, a few last hairs over the crown
  fringe: () => {
    const top = (s: Spot) => 47 - 52 * smooth(82, 52, s.az) + 6 * smooth(100, 170, s.az) + 6 * field(s.d, 6, 51), rim = (s: Spot) => smooth(top(s) + 9, top(s) - 14, s.up), bound = (s: Spot) => Math.min(s.inside, top(s) + 9 - s.up);
    return {
      sway: 1.5, bound, line: HAIRLINES.man, shine: 0.1, coil: 0.15, cap: (s: Spot) => 0.8 * rim(s),
      flow: (s: Spot) => mix(away(s.d, [norm([0, 0.75, 0.6])]), DOWN, 0.45), vol: (s: Spot) => 0.45 + 0.55 * smooth(-75, -5, s.up), len: (s: Spot) => 0.55 + 0.45 * smooth(-90, -10, s.up),
      layers: [
        { n: 1700, tiles: [1, 2, 3], len: [24, 36], w: [6, 10], h: [1.5, 4.5], segs: 4, jit: 0.3, depth: [0.3, 0.65], where: rim, past: 5, core: true },
        { n: 1200, tiles: [3, 2, 4], len: [24, 40], w: [6, 10], h: [4, 8], segs: 5, jit: 0.5, depth: [0.6, 1], where: (s: Spot) => rim(s) ** 1.4, past: 7, wave: { a: 1.8, l: 30 }, core: true },
        edge(6500, [8, 18], bound), { ...haze(420, [6, 10]), where: rim }, { ...flyaways(40, [6, 11], [24, 38]), where: rim },
      ],
    };
  },
  // the barber's side part: short, neat, tapered over the ears and up the neck
  side: () => {
    const p: Part = { x: 0.42, back: -0.1 }, top = (s: Spot) => smooth(5, 55, s.up), lift = (s: Spot) => { const t = toPart(s.d, p); return 0.4 + 0.6 * smooth(2, 30, Math.abs(t.mm)) * (t.mm > 0 ? 1 : 0.7); };
    return {
      part: p, sway: 4, line: HAIRLINES.man, front: -4, shine: 0.3, coil: 0, cap: (s) => 0.8 + 0.16 * top(s), flow: fromPart(p, 0.45),
      vol: (s) => (0.3 + 0.7 * smooth(0, 20, s.inside)) * (0.22 + 0.78 * top(s) * lift(s)), len: (s) => 0.26 + 0.74 * top(s),
      layers: [
        { n: 560, tiles: [0, 1], len: [45, 62], w: [10, 15], h: [1.5, 4], segs: 3, jit: 0.12, depth: [0.05, 0.4], where: (s) => smooth(6, 16, s.inside) * (1 - burn(s)), core: true },
        { n: 620, tiles: [0, 1, 2], len: [55, 80], w: [9, 13], h: [4, 9], segs: 6, jit: 0.15, wave: { a: 1.2, l: 70 }, depth: [0.4, 0.8], past: 3, where: (s) => smooth(7, 18, s.inside) * (1 - burn(s)), core: true },
        { n: 520, tiles: [2, 3, 3], len: [58, 85], w: [8, 12], h: [7, 11], segs: 7, jit: 0.18, wave: { a: 1.5, l: 70 }, depth: [0.75, 1], past: 4, where: (s) => smooth(10, 23, s.inside) * (1 - burn(s)) },
        partRoots(p, 3200), shade(), sideburns(2500, [8, 13]), edge(3900, [5, 12]), fill(3400, [12, 20]), haze(240, [5, 10], [12, 22]), flyaways(8, [6, 10], [30, 50]),
      ],
    };
  },
  // an older man's barber cut of 1974: parted at the side, the top long enough to lie across and back, flat, with a little tonic
  barber: () => { const b = STYLES.side(), p: Part = { x: 0.44, back: -0.25 }, top = (s: Spot) => smooth(10, 58, s.up); return { ...b, part: p, sway: 7, shine: 0.42, front: -4, flow: fromPart(p, 0.95), len: (s) => 0.3 + 1.05 * top(s),
    vol: (s) => (0.25 + 0.75 * smooth(0, 24, s.inside)) * (0.24 + 0.7 * top(s) * (0.45 + 0.55 * smooth(2, 26, Math.abs(toPart(s.d, p).mm)))),
    layers: [...b.layers.filter((l) => !l.soft && l.where).map((l) => ({ ...l, jit: 0.2, tuck: 0.75, wave: { a: 2, l: 62 }, where: (s: Spot) => l.where!(s) * smooth(-42, -8, s.up) })),
      // the whorl where the parting ends: hair starts here too, turning away from it
      { n: 2600, tiles: [2, 3], len: [32, 52], w: [7, 11], h: [3, 8], segs: 5, jit: 0.5, tuck: 0.6, depth: [0.6, 1], where: (s) => { const q = norm([p.x, 0.84, p.back - 0.08]); return smooth(0.93, 0.985, s.d[0] * q[0] + s.d[1] * q[1] + s.d[2] * q[2]); } },
      // the nape is clippered: single short hairs over the tone, no locks
      { n: 3400, soft: true, rim: true, tiles: [5], len: [10, 18], w: [4.5, 7], h: [0.5, 2.5], segs: 2, jit: 0.25, past: 3, depth: [0.5, 0.95], where: (s) => smooth(-6, -36, s.up) * smooth(3, 26, s.inside) ** 1.3 },
      { n: 260, soft: true, tiles: [4], len: [45, 80], w: [11, 16], h: [7, 11], segs: 6, jit: 0.45, tuck: 0.6, past: 4, depth: [0.9, 1], where: (s) => smooth(14, 26, s.inside) * (1 - burn(s)) },
      partRoots(p, 2700), shade(), sideburns(2300, [9, 14]), { ...edge(3400, [7, 15]), where: (s) => { const e = s.inside; return smooth(-5, 14, e) * smooth(40, 28, e) * (1 - 0.75 * smooth(-30, -60, s.up) * smooth(12, 2, e)); } }, fill(2100, [14, 24]), haze(150, [5, 9], [12, 22]), flyaways(8, [6, 9], [35, 55])] }; },
  // a crew cut: standing up on top, clipped round the sides
  crew: () => ({
    line: HAIRLINES.man, front: -2, shine: 0.15, coil: 0.12, cap: (s) => 0.72 + 0.2 * smooth(20, 60, s.up), tone: [0, 22],
    flow: (s) => mix(mad([0, 0, 1], [field(s.d, 7, 31), 0, field(s.d, 7, 37)], 0.6), DOWN, smooth(70, 30, s.up) * 0.9),
    vol: (s) => 0.3 + 0.7 * smooth(10, 60, s.up), len: (s) => (0.35 + 0.65 * smooth(10, 65, s.up)) * (0.65 + 0.35 * smooth(0, 18, s.inside)),
    layers: [
      { n: 1500, tiles: [14, 2], len: [12, 17], w: [8, 12], h: [2, 5], segs: 2, jit: 0.5, stand: 0.5, depth: [0.2, 0.6], core: true, where: (s) => smooth(4, 15, s.inside) },
      { n: 1900, tiles: [14, 3, 2], len: [13, 19], w: [7, 11], h: [4, 9], segs: 2, jit: 0.6, stand: 0.62, depth: [0.6, 1], core: true, where: (s) => smooth(6, 18, s.inside) },
      { n: 1500, soft: true, tiles: [5], len: [13, 20], w: [8, 12], h: [5, 9], segs: 2, jit: 0.6, stand: 0.66, depth: [0.85, 1], where: (s) => smooth(3, 14, s.inside) },
      edge(3600, [4, 9]), fill(2600, [8, 14]), sideburns(2200, [6, 10]),
    ],
  }),
  // a pompadour: greased, up and back off the forehead, the sides combed back to meet behind
  pomp: () => {
    const roll = (s: Spot) => smooth(35, 75, s.up) * smooth(95, 30, s.az);
    return {
      sway: 5, line: HAIRLINES.man, front: -3, shine: 0.45, coil: 0, cap: () => 0.96,
      flow: (s) => mix(mix(away(s.d, [norm([0, 0.25, 1])]), DOWN, 0.1 + 0.3 * smooth(80, 150, s.az) * smooth(70, -20, s.up)), DOWN, burn(s)),
      vol: (s) => (0.16 + 0.84 * smooth(0, 24, s.inside)) * (0.32 + 0.5 * smooth(-30, 60, s.up) + 1.35 * roll(s)), len: (s) => 0.45 + 0.55 * smooth(-60, 40, s.up),
      layers: [
        { n: 440, tiles: [0, 1], len: [50, 80], w: [11, 16], h: [2, 5], segs: 4, jit: 0.1, depth: [0.05, 0.4], where: (s) => smooth(6, 16, s.inside) * (1 - burn(s)), core: true },
        { n: 480, tiles: [0, 1, 2], len: [70, 105], w: [9, 14], h: [5, 9], segs: 8, jit: 0.12, depth: [0.4, 0.8], past: 3, where: (s) => smooth(7, 18, s.inside) * (1 - burn(s)), core: true },
        { n: 460, tiles: [2, 3, 3], len: [75, 115], w: [8, 12], h: [8, 12], segs: 8, jit: 0.15, wave: { a: 1.6, l: 70 }, depth: [0.75, 1], past: 4, where: (s) => smooth(9, 21, s.inside) * (1 - burn(s)) },
        shade(), sideburns(3600, [11, 18]), edge(3800), fill(3600, [18, 30]), haze(200, [8, 12]), flyaways(10, [9, 13], [60, 90]),
      ],
    };
  },
  // long on a man, 1974: over the ears and the collar, parted near the middle
  collar: () => { const b = STYLES.parted(); return { ...b, sway: 24, part: { x: 0.14, back: -0.2 }, flow: fromPart({ x: 0.14, back: -0.2 }, 0.22), vol: (s) => b.vol!(s) * (1 + 0.25 * smooth(20, -50, s.up)), len: (s) => 1.05 + 0.35 * smooth(30, -40, s.up), layers: b.layers.filter((l) => l.jit !== 0.9).concat(partRoots({ x: 0.14, back: -0.2 }, 4600)).map((l) => (l.over ? { ...l, past: 34 } : l)) }; },
  // a rounded natural, picked out: small coils set at every height, so the mass is full and its outline round and soft
  afro: () => { const b = coils({ line: HAIRLINES.natural, front: -5, h: 1 }), full = (s: Spot) => smooth(2, 30, s.inside); return { ...b, capUp: 20,
    vol: (s) => (0.12 + 0.88 * full(s)) * (0.62 + 0.38 * smooth(-60, 40, s.up)), len: (s) => 0.7 + 0.3 * full(s),
    layers: [
      { n: 560, tiles: [7], len: [20, 30], w: [14, 20], h: [2, 5], segs: 2, jit: 1.4, stand: 0.75, base: [2, 14], depth: [0.05, 0.35], core: true, where: (s) => smooth(10, 20, s.inside) },
      { n: 1000, tiles: [7], len: [13, 20], w: [10, 15], h: [2, 5], segs: 2, jit: 1.6, stand: 0.6, base: [16, 30], depth: [0.4, 0.8], core: true, where: (s) => smooth(12, 22, s.inside) },
      { n: 2300, tiles: [7], len: [7, 11], w: [6, 9], h: [2, 5], segs: 2, jit: 1.6, stand: 0.6, base: [28, 36], depth: [0.8, 1], core: true, where: (s) => smooth(14, 26, s.inside) },
      { n: 1500, soft: true, faint: true, tiles: [15], len: [9, 15], w: [6.5, 10], h: [2, 5], segs: 2, jit: 1.6, stand: 0.75, base: [30, 37], depth: [0.9, 1], where: (s) => smooth(16, 28, s.inside) },
      ...b.layers.slice(-2),
    ] }; },
  // a man's short curls
  curls: () => { const b = STYLES.perm(); return { ...b, line: HAIRLINES.man, front: -4, shine: 0.2, vol: (s) => 0.72 * b.vol!(s), len: (s) => 0.8 * b.len!(s), layers: b.layers.map((l) => (l.ring ? { ...l, ring: { r: [3, 5] as [number, number], pitch: [18, 26] as [number, number] } } : l)).concat(sideburns(2600)) }; },
  set: () => setCurls(1, [8, 12], 0.22),
  bouffant: () => setCurls(1.8, [10, 15], 0.35, 1),
  // chin length, tucked back from the face
  bob: () => falling({ x: 0.38, len: [105, 150], h: 0.8, shine: 0.34 }),
  // long and straight from a middle parting, to the shoulder blades
  long: () => falling({ x: 0.04, len: [230, 320], h: 0.85, shine: 0.32, wave: { a: 2.5, l: 140 }, jit: 0.07 }),
  // a wig: thick, glossy, exact, to the shoulders
  wig: () => falling({ x: 0.3, len: [170, 215], h: 1.15, shine: 0.6, jit: 0.05 }),
  // layered and feathered
  shag: () => falling({ x: 0.1, len: [110, 200], h: 1.5, shine: 0.25, wave: { a: 5, l: 80 }, jit: 0.2, layered: 0.45 }),
  // neat rows straight back, plaited close to the scalp
  cornrows: () => ({
    line: HAIRLINES.natural, front: -4, shine: 0.3, coil: 0.35, cap: () => 0.42, tone: [-3, 12], flow: (s) => mad([0, 0, -1], s.d, 0.2), rows: { gap: 7.8, w: 9.2, h: 4.6, pitch: 5.6 },
    layers: [{ ...edge(2200, [6, 11]), w: [7, 9.5], faint: true, rim: false }],
  }),
  chignon: () => tied({ d: norm([0, -0.3, -1]), kind: 'bun', r: 33 }),
  bun: () => tied({ d: norm([0, 0.32, -1]), kind: 'bun', r: 30 }),
  tail: () => tied({ d: norm([0, 0.62, -1]), kind: 'tail', r: 12, len: 250 }, { h: 1.1 }),
};
