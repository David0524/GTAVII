/**
 * The machines behind a lunch counter, for eyes on a stool two meters away: a twin coffee urn, a pie case with pies in it, a malt mixer, a
 * toaster, a griddle with its splash plate, the shelf of cups. Frame: x along the counter, z = 0 at its front edge, the wall behind (+z);
 * y0 is the top they stand on. Medium and up; Low keeps the plain shapes in gen/food.ts. Nothing here rolls the room's random stream.
 */
import { type Kit, type V3 } from './Kit';
import { M, Pat, type Mat, tint } from './materials';
import { toWorld, type Frame } from './props';
import { bb } from './propsGap';

const SS: Mat = tint({ ...M.chrome, pat: Pat.Stainless, p: 0, wear: 0.35 }, '#b9b9b3'), SSW: Mat = { ...SS, wear: 0.75 }, POL: Mat = tint({ ...M.chrome, pat: Pat.Stainless, p: 2, wear: 0.15 }, '#c9c8c2'), BLK = tint(M.black, '#15130f'), BAKE = tint(M.black, '#241a14');
const hash = (a: number, b = 0) => { const v = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return v - Math.floor(v); };
type P2 = [number, number];
const at = (f: Frame, x: number, y: number, z: number): V3 => { const [wx, wz] = toWorld(f, x, z); return [wx, y, wz]; };
/** a turned shape round (x, z): rings of [radius, y], smooth */
export function lathe(k: Kit, f: Frame, x: number, z: number, prof: P2[], m: Mat, seg = 24, o: { cap?: boolean; glass?: boolean; /** seen from inside */ inner?: boolean } = {}) {
  if (!k.ultra && seg > 18) seg = Math.round(18 + (seg - 18) * 0.35);
  const [cx, cz] = toWorld(f, x, z), s = o.inner ? 1 : -1; k.loft(prof.map(([r, y]) => Array.from({ length: seg }, (_, i): V3 => { const a = (i / seg) * Math.PI * 2; return [cx + Math.cos(a) * r, y, cz + s * Math.sin(a) * r]; })), m, { capEnd: o.cap ?? true, ...(o.glass ? { glass: true } : {}) });
}
const rod = (k: Kit, f: Frame, a: V3, b: V3, r: number, m: Mat, seg = 8) => k.tube(at(f, ...a), at(f, ...b), r, m, seg);
/** a bent tube through points */
const bent = (k: Kit, f: Frame, pts: V3[], r: number, m: Mat, seg = 7) => { for (let i = 1; i < pts.length; i++) rod(k, f, pts[i - 1], pts[i], r, m, seg); };

/** a diner's cup: thick white china, a green line under the lip, a ring handle. y = where it stands; over: upside down on its rim */
export function cup(k: Kit, f: Frame, x: number, y: number, z: number, turn = 0, o: { over?: boolean; seg?: number; /** one of many on a shelf: fewer rings */ plain?: boolean } = {}) {
  // the profile, handle and lines are those of Food's served cup (src/food), so the two can stand on one counter
  const C = tint(M.porcelain, '#e9e4d6'), S = k.ultra ? 14 : o.seg ?? 14, plain = !k.ultra && !!o.plain, Y = (h: number) => (o.over ? y + 0.0738 - h : y + h), pr = (p: P2[]) => { const q = p.map(([r, h]): P2 => [r, Y(h)]); return o.over ? q.reverse() : q; };
  lathe(k, f, x, z, pr(plain ? [[0.027, 0], [0.0372, 0.028], [0.041, 0.0738]] : [[0.0262, 0], [0.0278, 0.004], [0.0325, 0.012], [0.0372, 0.028], [0.0415, 0.06], [0.0418, 0.0728], [0.0402, 0.0738]]), C, S, { cap: !!o.over });
  if (!o.over) lathe(k, f, x, z, (plain ? [[0.0395, y + 0.0735], [0.001, y + 0.046]] : [[0.0402, y + 0.0738], [0.0385, y + 0.073], [0.0352, y + 0.045], [0.028, y + 0.013], [0.001, y + 0.0062]]).reverse() as P2[], tint(C, '#c9c4b6'), S, { cap: false, inner: true });
  const rl = (h: number) => (plain ? 0.0372 + (h - 0.028) / 0.0458 * 0.0038 : h < 0.06 ? 0.0372 + (h - 0.028) / 0.032 * 0.0043 : 0.0415) + 0.0004, line = (a: number, b: number) => lathe(k, f, x, z, pr([[rl(a), a], [rl(b), b]]), tint(M.porcelain, '#26523a'), S, { cap: false });
  line(0.053, 0.059); if (!plain) line(0.048, 0.0492);
  const c = Math.cos(turn), s = Math.sin(turn), h = (r: number, yy: number): V3 => [x + c * r, Y(yy), z + s * r]; bent(k, f, plain ? [h(0.039, 0.057), h(0.061, 0.05), h(0.055, 0.026), h(0.034, 0.019)] : [h(0.04, 0.057), h(0.055, 0.056), h(0.0605, 0.042), h(0.052, 0.026), h(0.034, 0.019)], 0.0046, C, plain ? 3 : 6);
}
/** a cup of coffee on its saucer, the foot in the saucer's well */
export function coffee(k: Kit, f: Frame, x: number, y: number, z: number, turn = 0, o: { seg?: number; /** coffee's height in the cup */ level?: number } = {}) {
  const S = o.seg ?? 18, L = o.level ?? 0.06;
  lathe(k, f, x, z, [[0.03, y], [0.045, y + 0.004], [0.066, y + 0.014], [0.076, y + 0.0196]], M.porcelain, 22, { cap: false }); lathe(k, f, x, z, [[0.002, y + 0.0052], [0.033, y + 0.0052], [0.05, y + 0.008], [0.076, y + 0.0196]], M.porcelain, 22, { cap: false, inner: true });
  cup(k, f, x, y + 0.0052, z, turn, { seg: S }); lathe(k, f, x, z, [[0.0366, y + 0.0052 + L], [0.001, y + 0.0053 + L]], tint(M.paper, '#2c170c'), S);
}
/** a pressed glass ashtray, amber or smoke, a thick rim with rests, ash and butts in it */
export function ashDish(k: Kit, x: number, y: number, z: number, butts = 4) {
  const f: Frame = { x: 0, z: 0, yaw: 0 }, g = tint(M.vinylBrown, hash(x * 7, z * 3) < 0.6 ? '#5a3212' : '#3c3a34', { p: 0 }), S = k.low ? 8 : 16;
  lathe(k, f, x, z, [[0.052, y], [0.062, y + 0.012], [0.064, y + 0.026], [0.06, y + 0.029]], g, S, { cap: false }); lathe(k, f, x, z, [[0.004, y + 0.008], [0.045, y + 0.009], [0.055, y + 0.027], [0.06, y + 0.029]], tint(g, '#241a12'), S, { cap: false, inner: true });
  if (!k.low) for (let q = 0; q < butts; q++) { const a = hash(q + x * 13, z) * 6.283, r = 0.012 + hash(q, x * 5) * 0.022, b = a + 0.9 + hash(q, 9) * 1.4, p: V3 = [x + Math.cos(a) * r, y + 0.0135, z + Math.sin(a) * r], e: V3 = [p[0] + Math.cos(b) * 0.021, y + 0.019, p[2] + Math.sin(b) * 0.021], m: V3 = [(p[0] + e[0]) / 2, y + 0.016, (p[2] + e[2]) / 2]; k.tube(p, m, 0.0038, tint(M.paper, '#d9d0bd'), 6); k.tube(m, e, 0.0038, tint(M.paper, '#b9824a'), 6); }
}
/** the shelf of cups over the back counter: a steel shelf with a rolled lip on brackets, cups two by two, more on hooks beneath */
export function cupShelf(k: Kit, f: Frame, len: number, y: number) {
  bb(k, f, 0, y, 0, len, y + 0.022, 0.29, SS, 0.004); rod(k, f, [0, y + 0.012, 0], [len, y + 0.012, 0], 0.013, POL, 10);
  for (let a = 0.25; a < len; a += 1.15) { bb(k, f, a - 0.012, y - 0.16, 0.262, a + 0.012, y, 0.288, SS, 0.003); bent(k, f, [[a, y - 0.15, 0.27], [a, y - 0.09, 0.18], [a, y - 0.012, 0.05]], 0.008, POL, 7); }
  for (let q = 0.1, i = 0; q < len - 0.08; q += k.ultra ? 0.118 : 0.148, i++) { const v = hash(i, f.z); if (v < 0.1) continue; cup(k, f, q, y + 0.022, 0.1 + v * 0.02, v * 6.28, { seg: 8, plain: true, over: v > 0.62 }); if (v > 0.35 && v <= 0.62) cup(k, f, q + 0.003, y + 0.05, 0.1 + v * 0.02, v * 6.28 + 0.7, { seg: 8, plain: true }); }
  for (let q = 0.16, i = 0; q < len - 0.1; q += 0.13, i++) { if (hash(i, 7.7 + f.z) < (k.ultra ? 0.35 : 0.58)) continue; bent(k, f, [[q, y, 0.055], [q, y - 0.024, 0.055], [q + 0.01, y - 0.032, 0.055], [q + 0.018, y - 0.022, 0.055]], 0.0022, POL, 5); cup(k, f, q - 0.043, y - 0.115, 0.055, 0.06 + hash(i) * 0.12, { seg: 8, plain: true }); }
}

/** twin coffee urn on a stand, 0.75 wide: two drums with gauge glasses, taps over a grated tray, a hot-water dome between */
export function urn(k: Kit, f: Frame, y0: number) {
  bb(k, f, 0, y0 + 0.06, 0.1, 0.75, y0 + 0.095, 0.5, SS, 0.006); for (const x of [0.04, 0.71]) for (const z of [0.13, 0.47]) lathe(k, f, x, z, [[0.02, y0], [0.012, y0 + 0.01], [0.012, y0 + 0.062]], POL, 10);
  bb(k, f, 0.03, y0 + 0.095, -0.005, 0.72, y0 + 0.105, 0.14, SSW, 0.004); for (let q = 0; q < 16; q++) rod(k, f, [0.05 + q * 0.0435, y0 + 0.108, 0.005], [0.05 + q * 0.0435, y0 + 0.108, 0.13], 0.003, POL, 5);
  for (const x of [0.18, 0.57]) {
    const b = y0 + 0.095; lathe(k, f, x, 0.31, [[0.158, b], [0.162, b + 0.012], [0.15, b + 0.03], [0.15, b + 0.43], [0.157, b + 0.436], [0.157, b + 0.452], [0.15, b + 0.458], [0.135, b + 0.488], [0.09, b + 0.518], [0.03, b + 0.53]], SS, 36);
    lathe(k, f, x, 0.31, [[0.012, b + 0.53], [0.012, b + 0.545], [0.024, b + 0.556], [0.02, b + 0.574], [0.006, b + 0.58]], BAKE, 14);
    for (const h of [0.1, 0.33]) lathe(k, f, x, 0.31, [[0.151, b + h], [0.154, b + h + 0.004], [0.154, b + h + 0.012], [0.151, b + h + 0.016]], POL, 36, { cap: false });
    // the gauge: brass ends, a glass tube with coffee two thirds up
    const gx = x + 0.085, gz = 0.31 - 0.138, BR = tint(M.chrome, '#a98a4c'); for (const h of [0.07, 0.4]) { rod(k, f, [gx, b + h, gz + 0.02], [gx, b + h, gz - 0.02], 0.008, BR); lathe(k, f, gx, gz - 0.02, [[0.011, b + h - 0.012], [0.011, b + h + 0.012]], BR, 10); }
    lathe(k, f, gx, gz - 0.02, [[0.0045, b + 0.08], [0.0045, b + 0.29]], tint(M.paper, '#2a140a'), 8); lathe(k, f, gx, gz - 0.02, [[0.0075, b + 0.08], [0.0075, b + 0.39]], tint(M.glass, '#e2e6de'), 10, { glass: true, cap: false });
    // the tap: a body out of the drum, a spout down, a black lever leaning back
    rod(k, f, [x, b + 0.085, 0.165], [x, b + 0.085, 0.09], 0.013, POL, 12); lathe(k, f, x, 0.088, [[0.009, b + 0.04], [0.012, b + 0.055], [0.019, b + 0.075], [0.019, b + 0.1], [0.012, b + 0.108]], POL, 14); rod(k, f, [x, b + 0.108, 0.088], [x, b + 0.128, 0.084], 0.005, POL); bent(k, f, [[x, b + 0.128, 0.084], [x, b + 0.165, 0.07], [x, b + 0.182, 0.066]], 0.0085, BAKE, 9);
    bb(k, f, x - 0.045, b + 0.2, 0.31 - 0.156, x + 0.045, b + 0.235, 0.31 - 0.146, tint(M.enamelCream, x < 0.3 ? '#8a1c14' : '#2c4a34'), 0.004);   // REGULAR, DECAF: the plate's color tells them apart
  }
}

/** one pie in its tin. kind 0 apple (domed, vented), 1 cherry (lattice), 2 lemon meringue (browned peaks), 3 blueberry; cut: a slice or more is gone (0 to 1 of the round left) */
export function pie(k: Kit, f: Frame, x: number, y: number, z: number, kind: number, left = 1, turn = 0) {
  const S = k.ultra ? 40 : 24, R = 0.112, TIN = tint(M.chrome, '#a9a8a2'), CRUST = tint(M.paper, ['#b9763a', '#c08444', '#c99a58', '#b57a42'][kind & 3]), DARK = tint(M.paper, ['#8d5426', '#97602c', '#a06a32', '#8a5628'][kind & 3]), FILL = tint(M.vinylRed, ['#a86a2c', '#7a0f12', '#d9b53a', '#2a1636'][kind & 3]);
  lathe(k, f, x, z, [[0.085, y], [0.09, y + 0.002], [0.112, y + 0.03], [0.12, y + 0.032]], TIN, 28, { cap: false }); lathe(k, f, x, z, [[0.085, y + 0.002], [0.116, y + 0.0315]].reverse() as P2[], tint(M.chrome, '#8e8c86'), 28, { inner: false });
  const n = Math.max(3, Math.round(S * left)), a0 = turn, da = (Math.PI * 2) / S, pt = (r: number, a: number, h: number) => at(f, x + Math.cos(a) * r, y + h, z + Math.sin(a) * r);
  const wave = (a: number) => 1 + 0.028 * Math.cos(a * 22), prof: P2[] = kind === 2 ? [[R, 0.034], [R * 0.93, 0.056], [R * 0.7, 0.07], [R * 0.4, 0.075], [0.002, 0.078]] : kind === 0 || kind === 3 ? [[R, 0.036], [R * 0.9, 0.039], [R * 0.82, 0.048], [R * 0.5, 0.06], [0.002, 0.064]] : [[R, 0.036], [R * 0.9, 0.037], [R * 0.86, 0.035], [R * 0.5, 0.037], [0.002, 0.038]];
  const ring = (i: number, r: number, h: number) => { const a = a0 + i * da, bump = kind === 2 && r > 0.01 ? 0.011 * (hash(i, r * 97) - 0.3) : 0; return pt(r > R * 0.88 ? r * wave(a) : r, a, h + bump); };
  // the top: strips from the rim to the middle, as far round as there is pie
  for (let q = 1; q < prof.length; q++) k.loft([Array.from({ length: n + 1 }, (_, i) => ring(i, prof[q - 1][0], prof[q - 1][1])), Array.from({ length: n + 1 }, (_, i) => ring(i, prof[q][0], prof[q][1]))].map((g) => g.reverse()), kind === 1 && q > 1 ? FILL : kind === 2 ? tint(M.paper, q === 1 ? '#c99252' : '#f0e2c0') : q === 1 ? DARK : CRUST);
  if (left < 0.999) for (const [i, s] of [[0, 1], [n, -1]] as P2[]) {   // the cut: filling between two crusts
    const a = a0 + i * da, nx = -Math.sin(a) * -s, nz = Math.cos(a) * -s, face = (h0: number, h1: number, m: Mat) => { const p = pt(0.004, a, h0), q = pt(R * 0.92, a, h0), [wx, wz] = toWorld({ x: 0, z: 0, yaw: f.yaw }, nx, nz); k.quad(p, [q[0] - p[0], 0, q[2] - p[2]], [0, h1 - h0, 0], [wx, 0, wz], m, { tess: 99 }); k.quad(p, [q[0] - p[0], 0, q[2] - p[2]], [0, h1 - h0, 0], [-wx, 0, -wz], m, { tess: 99 }); };
    face(0.004, 0.009, CRUST); face(0.009, kind === 1 ? 0.036 : 0.046, FILL); if (kind !== 1) face(0.046, kind === 2 ? 0.068 : 0.052, kind === 2 ? tint(M.paper, '#f0e2c0') : CRUST);
  }
  if (kind === 1) for (const g of [0, 1]) for (let q = -3; q <= 3; q++) { const o = q * R * 0.27, L = Math.sqrt(Math.max(0, (R * 0.93) ** 2 - o * o)), c = Math.cos(turn + g * 1.45), s = Math.sin(turn + g * 1.45), w = (u: number, v: number): V3 => [x + c * u - s * v, y + 0.0405 + g * 0.002, z + s * u + c * v];
    const N = 8; for (let e = 0; e < N; e++) { const u0 = -L + (2 * L * e) / N, u1 = -L + (2 * L * (e + 1)) / N, um = (u0 + u1) / 2, ang = ((Math.atan2(s * um + c * o, c * um - s * o) - a0) % 6.2832 + 6.2832) % 6.2832; if (ang < n * da) rod(k, f, w(u0, o), w(u1, o), 0.0058, CRUST, 6); } }
  if (kind === 0 || kind === 3) for (let q = 0; q < 5; q++) { const a = turn + q * 1.2566 + 0.3; if (((a - a0) % 6.2832 + 6.2832) % 6.2832 < n * da) k.tube(pt(R * 0.3, a, 0.0632), pt(R * 0.58, a, 0.0592), 0.0032, kind === 3 ? FILL : DARK, 5); }
}
/** the pie case, 0.9 wide: a chrome frame, glass front and sides, two glass shelves on pins, a lamp along the top, sliding doors behind */
export function pieCase(k: Kit, f: Frame, y0: number) {
  const L = 0.9, z0 = 0.05, z1 = 0.52, H = 0.52, G = tint(M.glass, '#dfe8e4');
  bb(k, f, 0, y0, z0, L, y0 + 0.03, z1, SS, 0.005); bb(k, f, 0, y0 + H, z0 + 0.06, L, y0 + H + 0.03, z1, SS, 0.006);
  for (const x of [0.008, L - 0.008]) { bent(k, f, [[x, y0 + 0.03, z0 + 0.008], [x, y0 + 0.3, z0 + 0.008], [x, y0 + H, z0 + 0.07]], 0.008, POL, 8); rod(k, f, [x, y0 + 0.03, z1 - 0.01], [x, y0 + H, z1 - 0.01], 0.008, POL); }
  bb(k, f, 0.01, y0 + 0.03, z1 - 0.012, L - 0.01, y0 + H, z1 - 0.006, tint(M.mirror, '#aab0ac'), 0.001);
  for (const h of [0.2, 0.36]) { k.box(...box(f, 0.012, y0 + h, z0 + (h > 0.3 ? 0.06 : 0.02), L - 0.012, y0 + h + 0.005, z1 - 0.014), G, { glass: true, occlude: false }); rod(k, f, [0.012, y0 + h + 0.0025, z0 + (h > 0.3 ? 0.06 : 0.02)], [L - 0.012, y0 + h + 0.0025, z0 + (h > 0.3 ? 0.06 : 0.02)], 0.0035, POL, 6); }
  k.box(...box(f, 0.01, y0 + 0.03, z0 + 0.004, L - 0.01, y0 + 0.3, z0 + 0.007), G, { glass: true, occlude: false });
  rod(k, f, [0.03, y0 + H - 0.012, z0 + 0.1], [L - 0.03, y0 + H - 0.012, z0 + 0.1], 0.009, tint(M.bulb, '#fff0d0', { e: 1.5 }), 8); { const p = at(f, L / 2, y0 + H - 0.03, z0 + 0.12); k.light(p[0], p[1], p[2], [1, 0.88, 0.68], 0.35, 'tube', undefined, undefined, true); }
  const left = [1, 0.8, 0.45, 0.66, 1, 0.3, 0.88], yy = [y0 + 0.031, y0 + 0.206, y0 + 0.366];
  for (let r = 0, i = 0; r < 3; r++) for (let q = 0; q < 3; q++, i++) { if (i === 5) continue; const v = hash(i, f.z), [px, pz] = [0.16 + q * 0.29, 0.3 + (v - 0.5) * 0.03]; pie(k, f, px, yy[r], pz, (i * 3 + Math.floor(v * 2)) & 3, left[(i + Math.floor(v * 5)) % 7], v * 6.28); }
}
/** an axis-aligned world box from a frame's corners (frames here are quarter turns) */
function box(f: Frame, x0: number, y0: number, z0: number, x1: number, y1: number, z1: number): [number, number, number, number, number, number] { const a = toWorld(f, x0, z0), b = toWorld(f, x1, z1); return [Math.min(a[0], b[0]), y0, Math.min(a[1], b[1]), Math.max(a[0], b[0]), y1, Math.max(a[1], b[1])]; }

/** three-spindle malt mixer, 0.34 wide: cast enamel foot, column and head, domed motors, steel cups hung on their rests */
export function maltMixer(k: Kit, f: Frame, y0: number) {
  const E = tint({ ...M.enamelGreen, wear: 0.3 }, '#5f9476');
  bb(k, f, 0, y0 + 0.008, 0.14, 0.34, y0 + 0.045, 0.46, E, 0.016); for (const x of [0.03, 0.31]) for (const z of [0.17, 0.43]) lathe(k, f, x, z, [[0.012, y0], [0.012, y0 + 0.01]], BLK, 8);
  bb(k, f, 0.1, y0 + 0.04, 0.36, 0.24, y0 + 0.38, 0.45, E, 0.026); bb(k, f, -0.005, y0 + 0.36, 0.19, 0.345, y0 + 0.43, 0.46, E, 0.026);
  for (let q = 0; q < 3; q++) { const x = 0.055 + q * 0.115, z = 0.25;
    lathe(k, f, x, z, [[0.043, y0 + 0.425], [0.046, y0 + 0.44], [0.046, y0 + 0.5], [0.038, y0 + 0.525], [0.018, y0 + 0.538]], E, 20); lathe(k, f, x, z, [[0.0465, y0 + 0.448], [0.048, y0 + 0.452], [0.048, y0 + 0.46], [0.0465, y0 + 0.464]], POL, 20, { cap: false });
    lathe(k, f, x, z, [[0.012, y0 + 0.33], [0.018, y0 + 0.345], [0.02, y0 + 0.362]], POL, 12, { cap: false }); rod(k, f, [x, y0 + 0.09, z], [x, y0 + 0.335, z], 0.0032, POL, 6); lathe(k, f, x, z, [[0.004, y0 + 0.088], [0.015, y0 + 0.09], [0.015, y0 + 0.094], [0.004, y0 + 0.096]], POL, 10);
    if (q !== 1) { lathe(k, f, x, z, [[0.036, y0 + 0.07], [0.039, y0 + 0.074], [0.05, y0 + 0.243], [0.053, y0 + 0.247], [0.05, y0 + 0.25]], POL, 24, { cap: false }); lathe(k, f, x, z, [[0.036, y0 + 0.075], [0.0485, y0 + 0.247]], tint(SS, '#7c7b76'), 24, { cap: false, inner: true }); }
    bb(k, f, x - 0.02, y0 + 0.225, 0.305, x + 0.02, y0 + 0.24, 0.37, POL, 0.003); rod(k, f, [x, y0 + 0.4, 0.192], [x, y0 + 0.41, 0.172], 0.004, POL, 6); lathe(k, f, x, 0.172, [[0.006, y0 + 0.402], [0.007, y0 + 0.412], [0.003, y0 + 0.42]], BLK, 8); }
  lathe(k, f, 0.17, 0.08, [[0.036, y0], [0.039, y0 + 0.004], [0.05, y0 + 0.173], [0.053, y0 + 0.177], [0.05, y0 + 0.18]], POL, 24, { cap: false }); lathe(k, f, 0.17, 0.08, [[0.036, y0 + 0.004], [0.0485, y0 + 0.177]], tint(SS, '#7c7b76'), 24, { cap: false, inner: true });   // the spare cup, rinsed, on the steel
}

/** a commercial toaster, 0.32 wide: rounded chrome shell, four slots, levers and a dial, black feet, crumbs */
export function toaster(k: Kit, f: Frame, y0: number) {
  const x0 = 0.0, x1 = 0.34, z0 = 0.15, z1 = 0.4, rr = (inset: number, y: number): V3[] => { const r = 0.045, S = 6, out: V3[] = [], c: P2[] = [[x1 - r - inset, z0 + r + inset], [x1 - r - inset, z1 - r - inset], [x0 + r + inset, z1 - r - inset], [x0 + r + inset, z0 + r + inset]]; for (let q = 0; q < 4; q++) for (let i = 0; i <= S; i++) { const a = -Math.PI / 2 + q * (Math.PI / 2) + (i / S) * (Math.PI / 2); out.push(at(f, c[q][0] + Math.cos(a) * r, y, c[q][1] + Math.sin(a) * r)); } return out.reverse(); };
  k.loft([rr(-0.006, y0 + 0.012), rr(-0.006, y0 + 0.034)], BAKE, { capEnd: true }); k.loft([rr(0, y0 + 0.034), rr(0, y0 + 0.175), rr(0.006, y0 + 0.196), rr(0.02, y0 + 0.208), rr(0.034, y0 + 0.211)], POL, { capEnd: true });
  for (const x of [0.04, 0.3]) for (const z of [0.19, 0.36]) lathe(k, f, x, z, [[0.013, y0], [0.013, y0 + 0.013]], BLK, 10);
  for (const x of [0.05, 0.185]) for (const z of [0.205, 0.3]) { bb(k, f, x, y0 + 0.2105, z, x + 0.11, y0 + 0.2125, z + 0.034, BLK, 0.001); rod(k, f, [x, y0 + 0.2125, z], [x + 0.11, y0 + 0.2125, z], 0.0018, POL, 5); rod(k, f, [x, y0 + 0.2125, z + 0.034], [x + 0.11, y0 + 0.2125, z + 0.034], 0.0018, POL, 5); }
  { const y = y0 + 0.203; bb(k, f, 0.056, y, 0.216, 0.152, y + 0.036, 0.228, tint(M.paper, '#a9845a'), 0.005); bb(k, f, 0.054, y, 0.2145, 0.154, y + 0.033, 0.2295, tint(M.paper, '#5e3b1e'), 0.003); }   // one slice up
  for (const x of [0.105, 0.24]) { bb(k, f, x - 0.004, y0 + 0.07, z0 - 0.002, x + 0.004, y0 + 0.17, z0 + 0.002, BLK, 0.001); bb(k, f, x - 0.022, y0 + 0.145, z0 - 0.03, x + 0.022, y0 + 0.158, z0 - 0.002, BAKE, 0.005); }
  { const [wx, , wz] = at(f, 0.17, 0, z0); const [ox, , oz] = at(f, 0.17, 0, z0 - 0.018); k.tube([wx, y0 + 0.07, wz], [ox, y0 + 0.07, oz], 0.017, BAKE, 14); }
  for (let q = 0; q < 14; q++) { const p = at(f, hash(q, 3) * 0.36 - 0.01, y0 + 0.0015, 0.05 + hash(q, 5) * 0.09); k.box(p[0] - 0.002, p[1], p[2] - 0.002, p[0] + 0.002, p[1] + 0.002, p[2] + 0.002, tint(M.paper, '#a06a34'), { occlude: false }); }
}

/** the griddle, 0.9 wide: a steel body with a rolled front, valve knobs, a seasoned plate, splash plates on three sides, the trough with its grease, tools */
export function griddle(k: Kit, f: Frame, y0: number) {
  const PLATE: Mat = tint({ ...M.chrome, pat: Pat.Stainless, p: 1, wear: 0.9 }, '#4a4540'), GR = tint(M.paper, '#3a2610'), y1 = y0 + 0.19;
  for (const x of [0.05, 0.85]) for (const z of [0.1, 0.5]) lathe(k, f, x, z, [[0.022, y0], [0.016, y0 + 0.012], [0.014, y0 + 0.035]], POL, 12);
  bb(k, f, 0, y0 + 0.032, 0.05, 0.9, y0 + 0.165, 0.55, SSW, 0.008); rod(k, f, [0.0, y0 + 0.155, 0.045], [0.9, y0 + 0.155, 0.045], 0.018, SS, 12);
  for (let q = 0; q < 4; q++) { const x = 0.12 + q * 0.22, a = -0.6 + hash(q, 9) * 1.9, y = y0 + 0.092; k.tube(at(f, x, y, 0.05), at(f, x, y, 0.044), 0.026, POL, 20); k.tube(at(f, x, y, 0.046), at(f, x, y, 0.02), 0.0195, BAKE, 18); rod(k, f, [x, y, 0.018], [x + Math.sin(a) * 0.017, y + Math.cos(a) * 0.017, 0.018], 0.0028, tint(M.enamelWhite, '#e8e2d2'), 5); }
  k.box(...box(f, 0.02, y0 + 0.165, 0.105, 0.88, y1, 0.535), PLATE, { occlude: false }); rod(k, f, [0.02, y1 - 0.002, 0.105], [0.88, y1 - 0.002, 0.105], 0.004, PLATE, 6);
  bb(k, f, 0.02, y0 + 0.14, 0.058, 0.88, y0 + 0.168, 0.066, SS, 0.002); k.box(...box(f, 0.02, y0 + 0.166, 0.066, 0.88, y0 + 0.1675, 0.104), tint(M.vinylBrown, '#2c1b0a'), { occlude: false }); for (let q = 0; q < 7; q++) { const x = 0.06 + hash(q, 21) * 0.78, p = at(f, x, y0 + 0.168, 0.085); k.cyl(p[0], p[1], p[2], 0.006 + hash(q, 22) * 0.008, 0.002, GR, 9); }
  // splash plates, folded at their edges, browned low down where the fat has baked on
  k.box(...box(f, 0.004, y1 - 0.02, 0.538, 0.896, y0 + 0.47, 0.552), SSW, { occlude: false }); rod(k, f, [0, y0 + 0.47, 0.543], [0.9, y0 + 0.47, 0.543], 0.009, SS, 8);
  for (const x of [0, 0.888]) { const p = [at(f, x + 0.006, y1 - 0.02, 0.1), at(f, x + 0.006, y0 + 0.27, 0.1), at(f, x + 0.006, y0 + 0.47, 0.42), at(f, x + 0.006, y0 + 0.47, 0.545), at(f, x + 0.006, y1 - 0.02, 0.545)], [nx, nz] = toWorld({ x: 0, z: 0, yaw: f.yaw }, 0.006, 0), sh = (s: number): V3[] => p.map(([a, b, c]) => [a + nx * s, b, c + nz * s]); k.loft([sh(-1), sh(1)], SSW, { capEnd: true, capStart: true }); k.loft([sh(1), sh(-1)], SSW, { capEnd: true, capStart: true }); }
  // fat spots up the back plate, scraped crusts on the plate, a spatula, a bacon press, a towel over the rail
  for (let q = 0; q < 44; q++) { const u = hash(q, 31), v = hash(q, 32), p = at(f, 0.05 + u * 0.8, y1 + 0.004 + v * v * 0.2, 0.5375), s = 0.0012 + hash(q, 33) * 0.0024, [ax, az] = toWorld({ x: 0, z: 0, yaw: f.yaw }, 0, -0.0012); k.tube([p[0], p[1], p[2]], [p[0] + ax, p[1], p[2] + az], s, GR, 7); }
  for (let q = 0; q < 16; q++) { const p = at(f, 0.05 + hash(q, 41) * 0.8, y1 + 0.0008, 0.13 + hash(q, 42) * 0.37); k.cyl(p[0], p[1], p[2], 0.004 + hash(q, 43) * 0.012, 0.0012, tint(M.vinylBrown, hash(q, 44) > 0.5 ? '#1a100a' : '#3a2410'), 8); }
  { const t = (u: number, y: number, v: number) => at(f, 0.62 + u * 0.94 - v * 0.34, y, 0.3 - u * 0.34 - v * 0.94 + 0.0), b = [t(-0.05, y1 + 0.004, 0.0), t(0.05, y1 + 0.004, 0.0), t(0.045, y1 + 0.004, -0.1), t(-0.045, y1 + 0.004, -0.1)]; k.loft([b, b.map(([x, y, z]): V3 => [x, y + 0.002, z])], POL, { capEnd: true }); k.tube(t(0, y1 + 0.006, 0), t(0, y1 + 0.03, 0.09), 0.005, POL, 7); k.tube(t(0, y1 + 0.03, 0.09), t(0, y1 + 0.036, 0.2), 0.0105, tint(M.woodDark, '#3c2415'), 9); }
  lathe(k, f, 0.2, 0.4, [[0.062, y1 + 0.001], [0.064, y1 + 0.01], [0.055, y1 + 0.016]], tint(M.black, '#241f1b'), 24); bent(k, f, [[0.165, y1 + 0.014, 0.4], [0.17, y1 + 0.045, 0.4], [0.23, y1 + 0.045, 0.4], [0.235, y1 + 0.014, 0.4]], 0.006, tint(M.woodDark, '#4a2c1a'), 8);
  bb(k, f, 0.7, y0 + 0.02, 0.022, 0.83, y0 + 0.176, 0.03, tint(M.fabricOlive, '#c9c2ae'), 0.003); bb(k, f, 0.7, y0 + 0.17, 0.024, 0.83, y0 + 0.178, 0.07, tint(M.fabricOlive, '#c9c2ae'), 0.003);
}
/** a sugar pourer, a squeeze bottle, salt and pepper, a napkin holder with its napkins: what stands along a counter, seen from a foot away */
export function condiments(k: Kit, f: Frame, y: number, o: { ketchup?: boolean; mustard?: boolean } = {}) {
  if (!k.low) { footShade(k, f, 0, 0.012, 0.19, 0.2, y); footShade(k, f, 0.15, 0.01, 0.12, 0.12, y); footShade(k, f, 0.225, 0.015, 0.08, 0.13, y); if (o.ketchup) footShade(k, f, -0.115, 0.018, 0.1, 0.1, y); if (o.mustard) footShade(k, f, -0.185, 0.018, 0.1, 0.1, y); }
  bb(k, f, -0.055, y, -0.06, 0.055, y + 0.135, 0.06, POL, 0.012); for (const s of [-1, 1]) bb(k, f, -0.042, y + 0.02, s * 0.0605 - 0.002, 0.042, y + 0.118, s * 0.0605 + 0.002, tint(M.paper, '#f2eee2'), 0.001);
  const g = tint(M.glass, '#e0e8e4'); lathe(k, f, 0.15, 0, [[0.03, y + 0.004], [0.031, y + 0.07]], tint(M.enamelWhite, '#eeeae0'), 16); lathe(k, f, 0.15, 0, [[0.034, y], [0.036, y + 0.02], [0.034, y + 0.1], [0.028, y + 0.115]], g, 18, { glass: true, cap: false }); lathe(k, f, 0.15, 0, [[0.03, y + 0.112], [0.031, y + 0.124], [0.022, y + 0.138], [0.007, y + 0.143]], POL, 18); rod(k, f, [0.158, y + 0.138, 0], [0.172, y + 0.158, 0], 0.005, POL, 7);
  for (const [z, col] of [[0.035, '#efe9da'], [-0.02, '#4a4038']] as [number, string][]) { lathe(k, f, 0.225, z, [[0.015, y + 0.003], [0.014, y + 0.045]], tint(M.paper, col), 12); lathe(k, f, 0.225, z, [[0.018, y], [0.0165, y + 0.055]], g, 14, { glass: true, cap: false }); lathe(k, f, 0.225, z, [[0.0175, y + 0.054], [0.0175, y + 0.064], [0.01, y + 0.073]], POL, 14); }
  const sq = (x: number, col: string) => { const m = tint(M.vinylRed, col); lathe(k, f, x, 0.01, [[0.027, y], [0.029, y + 0.006], [0.029, y + 0.118], [0.024, y + 0.132], [0.012, y + 0.14], [0.0095, y + 0.146], [0.003, y + 0.19]], { ...m, pat: Pat.Vinyl, p: 2, wear: 0 }, 18); };
  if (o.ketchup) sq(-0.115, '#a3150d'); if (o.mustard) sq(-0.185, '#cc9a12');
}
/** knife, fork or spoon of stamped steel, its handle toward +z, the head at -z; about 19 cm */
export function cutlery(k: Kit, f: Frame, x: number, y: number, z: number, kind: 'knife' | 'fork' | 'spoon', turn = 0) {
  const c = Math.cos(turn), s = Math.sin(turn), m = tint({ ...M.chrome, pat: Pat.Stainless, p: 2, wear: 0.3 }, '#8d8b82'), P = (a: number, h: number, l: number): V3 => at(f, x + a * c + l * s, y + h, z - a * s + l * c);
  const ring = (l: number, w: number, h: number, t: number): V3[] => [P(-w, h, l), P(-w * 0.6, h + t, l), P(w * 0.6, h + t, l), P(w, h, l), P(w * 0.6, h - t * 0.4, l), P(-w * 0.6, h - t * 0.4, l)];
  const body: [number, number, number, number][] = kind === 'knife' ? [[0.095, 0.006, 0.002, 0.002], [0.07, 0.0085, 0.002, 0.003], [0.0, 0.005, 0.0022, 0.003], [-0.012, 0.0085, 0.002, 0.0016], [-0.08, 0.009, 0.002, 0.001], [-0.108, 0.003, 0.002, 0.0008]]
    : [[0.093, 0.005, 0.0015, 0.0018], [0.075, 0.0095, 0.002, 0.002], [0.03, 0.005, 0.005, 0.0022], [-0.02, 0.0034, 0.007, 0.0024], [-0.036, 0.005, 0.0055, 0.002], ...(kind === 'fork' ? [[-0.046, 0.0115, 0.003, 0.0014], [-0.06, 0.012, 0.0025, 0.0013]] : [[-0.05, 0.017, 0.003, 0.0014], [-0.07, 0.02, 0.002, 0.0012], [-0.088, 0.013, 0.003, 0.0014], [-0.095, 0.004, 0.0045, 0.0012]]) as [number, number, number, number][]];
  k.loft(body.map(([l, w, h, t]) => ring(l, w, h, t)).reverse(), m, { capStart: true, capEnd: true });
  if (kind === 'fork') for (let q = 0; q < 4; q++) { const a = -0.0095 + q * 0.00633; k.tube(P(a, 0.0028, -0.058), P(a * 0.94, 0.0062, -0.097), 0.0014, m, 4); }
}
/** a straight drinking glass with a thick foot; fill: 0 to 1, col what is in it */
export function tumbler(k: Kit, f: Frame, x: number, y: number, z: number, fill = 0, col = '#c8d4d4', h = 0.115) {
  const g = tint(M.glass, '#dfe8e4'), S = k.low ? 10 : 20, r = (t: number) => 0.028 + 0.006 * t; lathe(k, f, x, z, [[0.001, y + 0.001], [0.027, y + 0.001], [r(0), y + 0.006], [r(0.5), y + h * 0.5], [r(1), y + h], [r(1) - 0.0022, y + h], [r(0.5) - 0.0024, y + h * 0.5], [r(0.1) - 0.003, y + 0.013], [0.001, y + 0.012]], g, S, { glass: true, cap: false });
  if (!k.low) { const R = tint(M.porcelain, '#c3cfcb'), ring = (h0: number, r0: number, w: number, t: number) => lathe(k, f, x, z, [[r0 - w, h0], [r0, h0 + t * 0.4], [r0 - w * 0.5, h0 + t], [r0 - w, h0 + t * 0.5]], R, S, { cap: false }); ring(y + h - 0.001, r(1), 0.0016, 0.0014); ring(y + 0.0125, r(0.1) - 0.0015, 0.0035, 0.0012); }   // the lip and the thick foot catch the light
  if (fill > 0) { const t = 0.12 + fill * 0.8; lathe(k, f, x, z, [[r(0.12) - 0.004, y + 0.0135], [r(t) - 0.0035, y + h * t], [0.001, y + h * t]], tint(M.glass, col), S, { glass: true, cap: false }); }
}
/** a paper napkin folded to a triangle, the upper leaf lifting a little */
export function napkin(k: Kit, f: Frame, x: number, y: number, z: number, turn: number, col = '#ece8dc', /** half its long side */ L = 0.085) {
  const c = Math.cos(turn), s = Math.sin(turn), P = (a: number, h: number, l: number): V3 => at(f, x + a * c + l * s, y + h, z - a * s + l * c), m = tint(M.paper, col), D = L * 0.47;
  for (const [h, up, d] of [[0.0012, 0, 0], [0.0032, 0.007, 0.006]]) { const r = [P(-L + d, h, D), P(L - d * 0.4, h + up * 0.3, D - d), P(0, h + up, -L * 0.65 + d)]; k.loft([r, r.map((p) => [p[0], p[1] + 0.0012, p[2]] as V3)], m, { capStart: true, capEnd: true, flip: true }); }
}
/** a napkin folded in three beside a plate: its layers a little open along one side, the cloth not quite straight */
export function foldedNapkin(k: Kit, f: Frame, x: number, y: number, z: number, turn: number, col = '#e9e3d2', w = 0.031, l = 0.076) {
  const c = Math.cos(turn), s = Math.sin(turn), P = (a: number, h: number, b: number): V3 => at(f, x + a * c + b * s, y + h, z - a * s + b * c), m = { ...tint(M.paper, col), pat: Pat.Fabric, p: 0 } as Mat;
  for (const [h, i, d] of [[0.0005, 0, 0.0016], [0.0022, 0.0016, -0.001], [0.0039, 0.0008, 0.002]]) { const r = (e: number, up: number) => [P(w - i - e, h + up, l - e), P(w - i - e, h + up, -l + e), P(-w + d + e, h + up * 1.5, -l + 0.001 + e), P(-w + d + e, h + up * 1.3, l - 0.0015 - e)]; k.loft([r(0, 0), r(0, 0.0011), r(0.0008, 0.0016)], m, { capEnd: true, flip: true }); }
}
/** an enamel water pitcher, its rim and handle dark blue */
export function pitcher(k: Kit, f: Frame, x: number, y: number, z: number, turn = 0) {
  const E = tint(M.porcelain, '#e6e2d4'), B = tint(M.porcelain, '#23365a'), S = k.low ? 12 : 30, c = Math.cos(turn), s = Math.sin(turn), p = (a: number, h: number): V3 => at(f, x + a * c, y + h, z - a * s);
  // one skin whose rim draws out into the lip; blue inside, two thirds full
  const ring = (r: number, h: number, b: number): V3[] => Array.from({ length: S }, (_, i) => { const g = -(i / S) * Math.PI * 2, u = Math.atan2(Math.sin(g), Math.cos(g)), q = r * (1 + b * Math.exp(-((u / 0.34) ** 2))), l = Math.cos(g) * q, m = Math.sin(g) * q; return at(f, x + l * c + m * s, y + h + b * 0.022 * Math.exp(-((u / 0.34) ** 2)), z - l * s + m * c); });
  k.loft([ring(0.044, 0, 0), ring(0.052, 0.006, 0), ring(0.06, 0.06, 0), ring(0.056, 0.11, 0), ring(0.042, 0.15, 0.04), ring(0.044, 0.172, 0.22), ring(0.05, 0.19, 0.42)], E);
  k.loft([ring(0.05, 0.19, 0.42), ring(0.0525, 0.1935, 0.43), ring(0.0505, 0.197, 0.43), ring(0.048, 0.193, 0.41), ring(0.042, 0.172, 0.2), ring(0.039, 0.15, 0.03), ring(0.052, 0.12, 0)], B); k.loft([ring(0.052, 0.12, 0), ring(0.002, 0.1201, 0)], tint(M.porcelain, '#5a7484'), { capEnd: true });
  k.rod([p(-0.044, 0.18), p(-0.075, 0.178), p(-0.092, 0.155), p(-0.093, 0.115), p(-0.08, 0.08), p(-0.058, 0.062)], 0.0062, B, 7); 
}
/** the soft shade a small thing keeps round its foot, a little to the eater's side; w, d: how far it reaches */
export function footShade(k: Kit, f: Frame, x: number, z: number, w: number, d: number, y: number) {
  const [ax, az] = toWorld(f, x - w / 2, z - d / 2), [bx, bz] = toWorld(f, x + w / 2, z - d / 2), [cx, cz] = toWorld(f, x - w / 2, z + d / 2);
  k.quad([ax, y + 0.0012, az], [bx - ax, 0, bz - az], [cx - ax, 0, cz - az], [0, 1, 0], { c: [0.2, 0.17, 0.13], pat: Pat.FootShade, p: d / 2, wear: 0, e: w } as Mat, { glass: true, tess: 99, uv0: [0, -d / 2] });
}
/** plates in a stack, n of them: one turned shape with a groove at every rim, the well of the top one */
export function plateStack(k: Kit, f: Frame, x: number, y: number, z: number, n: number, r = 0.095) {
  const C = tint(M.porcelain, '#e9e4d6'), t = 0.0075, p: P2[] = [[r * 0.6, y]]; for (let q = 0; q < n; q++) p.push([r * 0.72, y + q * t + 0.002], [r, y + q * t + 0.0145]); const S = k.ultra ? 26 : 15; lathe(k, f, x, z, p, C, S, { cap: false });
  const top = y + (n - 1) * t; lathe(k, f, x, z, [[r, top + 0.0155], [r * 0.66, top + 0.0045], [0.001, top + 0.004]], C, S, { cap: false }); lathe(k, f, x, z, [[r * 0.93, top + 0.0137], [r * 0.905, top + 0.0128]], tint(M.porcelain, '#2f6a48'), S, { cap: false });
}
/** water glasses upside down on a folded towel, four in a row along x */
export function glassesDry(k: Kit, f: Frame, x: number, y: number, z: number) {
  bb(k, f, x - 0.05, y, z - 0.05, x + 0.29, y + 0.008, z + 0.05, tint(M.fabricOlive, '#d2ccba'), 0.003); const G = tint(M.glass, '#dfe9e5');
  for (let u = 0; u < 4; u++) { const q = x + u * 0.079, j = z + (hash(u, x) - 0.5) * 0.012; lathe(k, f, q, j, [[0.034, y + 0.008], [0.0345, y + 0.012], [0.027, y + 0.108], [0.025, y + 0.112]], G, 16, { glass: true }); lathe(k, f, q, j, [[0.0345, y + 0.0085], [0.035, y + 0.0115]], G, 16, { glass: true, cap: false }); }
}
