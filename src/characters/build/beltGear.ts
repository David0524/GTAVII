/**
 * What hangs on a policeman's belt, as shapes and not boxes: a nightstick turned from wood (1974: 61 cm, a grooved grip, a leather thong), a closed
 * leather holster that follows the revolver inside it (wide at the trigger, narrow at the muzzle, a flap with a snap), a round-shouldered handcuff
 * case, a buckle with a raised frame. A few hundred triangles in all.
 */
import { MeshBuilder, KIND, type MatData } from './MeshBuilder';
import { lin } from './garments';

type V3 = [number, number, number];
export const leatherOf = (hex: string, rough = 0.42, gloss = 0.5): MatData => ({ cA: lin(hex), cB: lin(hex), m0: [0, 0, rough, gloss], m1: [KIND.leather, 0.1, 0.2, 0] });
const plain = (hex: string, rough: number): MatData => ({ cA: lin(hex), cB: lin(hex), m0: [0, 0, rough, 0.2], m1: [KIND.leather, 0, 0, 0] });
export const metalOf = (hex: string, rough: number): MatData => ({ cA: lin(hex), cB: lin(hex), m0: [0, 0, rough, 0.8], m1: [KIND.metal, 0, 0, 0] });
/** a place on the belt: its middle, along the belt, up, out */
export interface Spot { o: V3; s: V3; u: V3; n: V3 }
const at = (f: Spot, a: number, b: number, c: number): V3 => [0, 1, 2].map((k) => f.o[k] + f.s[k] * a + f.u[k] * b + f.n[k] * c) as V3;

/** a skin over closed rings of equally many points; hard: rings to crease at (their points doubled); ends closed */
export function loft(mb: MeshBuilder, rings: V3[][], m: MatData, joint: number, hard: number[] = [], caps: [boolean, boolean] = [true, true]) {
  const N = rings[0].length, sj = [joint, 0, 0, 0], sw = [1, 0, 0, 0], cuts = [0, ...hard, rings.length - 1];
  // which way round: the first band's normal must point away from the ring's middle
  const mid = (r: V3[]) => [0, 1, 2].map((k) => r.reduce((x, p) => x + p[k], 0) / N) as V3, sub = (a: V3, b: V3) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]] as V3;
  const j = Math.max(0, rings.findIndex((r, i) => i + 1 < rings.length && Math.hypot(...sub(mid(r), mid(rings[i + 1]))) > 1e-4)), a = rings[j][0], b = rings[j][1], c = rings[j + 1][0], e = sub(b, a), g = sub(c, a), nn: V3 = [e[1] * g[2] - e[2] * g[1], e[2] * g[0] - e[0] * g[2], e[0] * g[1] - e[1] * g[0]], w = sub(a, mid(rings[j]));
  const flip = nn[0] * w[0] + nn[1] * w[1] + nn[2] * w[2] < 0, tri = (x: number, y: number, z: number) => (flip ? mb.tri(x, z, y) : mb.tri(x, y, z));
  for (let q = 0; q + 1 < cuts.length; q++) {
    const b0 = mb.count, i0 = mb.indexCount, from = cuts[q], to = cuts[q + 1]; for (let r = from; r <= to; r++) for (const p of rings[r]) mb.vertex(p, null, sj, sw, m);
    for (let r = 0; r < to - from; r++) for (let i = 0; i < N; i++) { const v = b0 + r * N + i, v1 = b0 + r * N + ((i + 1) % N); tri(v, v1, v + N); tri(v1, v1 + N, v + N); }
    mb.computeNormals(b0, mb.count, i0);
  }
  for (const [end, on] of [[0, caps[0]], [rings.length - 1, caps[1]]] as [number, boolean][]) if (on) {
    const b0 = mb.count, i0 = mb.indexCount; for (const p of rings[end]) mb.vertex(p, null, sj, sw, m); mb.vertex(mid(rings[end]), null, sj, sw, m);
    for (let i = 0; i < N; i++) { const v = b0 + i, v1 = b0 + ((i + 1) % N); if (end === 0) tri(v1, v, b0 + N); else tri(v, v1, b0 + N); }
    mb.computeNormals(b0, mb.count, i0);
  }
}
/** a rounded rectangle, half sizes a and b; k: how square (2 an ellipse, 6 nearly a box) */
const rounded = (a: number, b: number, k: number, n: number) => Array.from({ length: n }, (_, i): [number, number] => { const t = ((i + 0.5) / n) * 2 * Math.PI, c = Math.cos(t), s = Math.sin(t); return [Math.sign(c) * a * Math.abs(c) ** (2 / k), Math.sign(s) * b * Math.abs(s) ** (2 / k)]; });
/** something flat lying on the belt: outline (across, up) at rising heights over it */
const plate = (mb: MeshBuilder, f: Spot, outline: [number, number][], steps: [scale: number, out: number][], m: MatData, joint: number, hard: number[] = []) => loft(mb, steps.map(([k, c]) => outline.map(([x, y]) => at(f, x * k, y * k, c))), m, joint, hard, [false, true]);

/** o: the ring's place on the belt; down the leg from there */
export function nightstick(mb: MeshBuilder, o: V3, joint: number, sides = 12) {
  const wood = plain('#4a2a18', 0.38), D: V3 = [0.03, -0.995, 0.09], X: V3 = [1, 0.03, 0], Z: V3 = [-0.002, 0.09, 0.996], R = (t: number, r: number): V3[] => Array.from({ length: sides }, (_, i) => { const q = (i / sides) * 2 * Math.PI, c = Math.cos(q) * r, s = Math.sin(q) * r; return [0, 1, 2].map((k) => o[k] + D[k] * t + X[k] * c + Z[k] * s) as V3; });
  // (t: metres down from the ring; the grip stands up behind the hip)
  const prof: [number, number][] = [[-0.158, 0.006], [-0.156, 0.013], [-0.150, 0.0165], [-0.140, 0.0172], [-0.132, 0.0150]];
  for (let i = 0; i < 5; i++) prof.push([-0.124 + i * 0.021, 0.0162], [-0.116 + i * 0.021, 0.0162], [-0.113 + i * 0.021, 0.0142], [-0.108 + i * 0.021, 0.0142]);
  prof.push([-0.018, 0.0168], [0.1, 0.0170], [0.42, 0.0158], [0.440, 0.0146], [0.449, 0.0095], [0.452, 0.004]);
  loft(mb, prof.map(([t, r]) => R(t, r)), wood, joint);
  // the ring that carries it, and the thong round the grip
  const L = leatherOf('#141210'); loft(mb, [R(-0.012, 0.0185), R(-0.012, 0.0215), R(0.012, 0.0215), R(0.012, 0.0185)], L, joint, [1, 2], [false, false]);
  loft(mb, [R(-0.0065 - 0.0235, 0.0165), R(-0.029, 0.0182), R(-0.025, 0.0182), R(-0.0235, 0.0165)], leatherOf('#2a1a10', 0.6, 0.2), joint, [], [false, false]);
}
/** f: on the belt at the hip */
export function holster(mb: MeshBuilder, f: Spot, joint: number) {
  const L = leatherOf('#141210', 0.4, 0.5), N = 14;
  // [down, half width, half depth, how far its middle lies toward the back, squareness]
  const S: [number, number, number, number, number][] = [[0.016, 0.026, 0.012, 0.010, 3], [0.004, 0.034, 0.0175, 0.008, 3], [-0.022, 0.0355, 0.0195, 0.006, 2.8], [-0.055, 0.032, 0.0195, 0.003, 2.6], [-0.085, 0.0265, 0.0185, 0, 2.5], [-0.125, 0.0225, 0.0165, -0.002, 2.4], [-0.158, 0.0195, 0.0145, -0.003, 2.4], [-0.166, 0.0125, 0.009, -0.003, 2.2]];
  loft(mb, S.map(([y, a, b, c, k]) => rounded(a, b, k, N).map(([x, z]) => at(f, x - c, y, z + 0.022))), L, joint);
  // the flap over the butt, folded down in front, its snap; the welt down the back edge where the leather is stitched
  const flap: [number, number][] = [[-0.036, 0.020], [0.030, 0.020], [0.032, 0.0], [0.024, -0.026], [0.008, -0.044], [-0.010, -0.044], [-0.030, -0.026], [-0.038, 0.0]].map(([x, y]) => [x, y] as [number, number]);
  loft(mb, [[1, 0.0375], [1, 0.0425], [0.95, 0.0438]].map(([k, c]) => flap.map(([x, y]) => at(f, x * k - 0.005, y * k, c + (y > 0.01 ? -0.010 : 0)))), L, joint, [1], [false, true]);
  plate(mb, { ...f, o: at(f, -0.006, -0.032, 0.0436) }, rounded(0.0062, 0.0062, 2, 10), [[1, 0], [1, 0.0016], [0.7, 0.0026]], metalOf('#b9a878', 0.3), joint, [1]);
  loft(mb, S.slice(1, 7).map(([y, a, , c]) => [[-1, 0.002], [-1, -0.002], [1, -0.002], [1, 0.002]].map(([, z], i) => at(f, -a - c + (i < 2 ? -0.005 : 0.004), y, z + 0.022))), leatherOf('#0f0d0c', 0.6, 0.2), joint);
}
export function cuffCase(mb: MeshBuilder, f: Spot, joint: number) {
  const L = leatherOf('#141210', 0.4, 0.5), body = rounded(0.036, 0.038, 3.2, 16);
  loft(mb, [[1, 0.002], [1.02, 0.012], [0.98, 0.022], [0.86, 0.0275]].map(([k, c]) => body.map(([x, y]) => at(f, x * k, y * k - 0.012, c))), L, joint, [], [false, true]);
  loft(mb, [[1.0, 0.0235], [1.0, 0.0285], [0.93, 0.0302]].map(([k, c]) => body.map(([x, y]) => at(f, x * k * 1.03, (y > -0.008 ? y : -0.008 - (0.036 - Math.abs(x)) * 0.35) * k - 0.010, c))), L, joint, [1], [false, true]);
  plate(mb, { ...f, o: at(f, 0, -0.022, 0.0298) }, rounded(0.0058, 0.0058, 2, 10), [[1, 0], [1, 0.0016], [0.7, 0.0026]], metalOf('#b9a878', 0.3), joint, [1]);
}
/** a plain garrison buckle: rounded corners, raised frame round a sunk field */
export function buckle(mb: MeshBuilder, f: Spot, hw: number, hh: number, joint: number) {
  plate(mb, f, rounded(hw, hh, 7, 20), [[1, 0], [1, 0.003], [0.93, 0.0042], [0.85, 0.0042], [0.8, 0.0028]], metalOf('#b39a5e', 0.28), joint, [1]);
}
/** four figures of a shield's number, pressed in dark: seven strokes each */
export function figures(mb: MeshBuilder, f: Spot, num: string, h: number, joint: number) {
  const SEG = ['1110111', '0010010', '1011101', '1011011', '0111010', '1101011', '1101111', '1010010', '1111111', '1111011'], w = h * 0.52, t = h * 0.085, m = plain('#2a2824', 0.6);
  const bars: [number, number, number, number][] = [[0, 0.5, 0.5, 0], [-0.5, 0.25, 0, 0.5], [0.5, 0.25, 0, 0.5], [0, 0, 0.5, 0], [-0.5, -0.25, 0, 0.5], [0.5, -0.25, 0, 0.5], [0, -0.5, 0.5, 0]];
  [...num].forEach((d, i) => { const x0 = (i - (num.length - 1) / 2) * w * 1.55; bars.forEach(([x, y, hx, hy], k) => { if (SEG[+d][k] !== '1') return;
    const cx = x0 + x * w, cy = y * h, a = hx ? w / 2 + t * 0.5 : t, b = hy ? h / 4 : t, b0 = mb.count, i0 = mb.indexCount; for (const [u, v] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) mb.vertex(at(f, cx + u * a, cy + v * b, 0), null, [joint, 0, 0, 0], [1, 0, 0, 0], m);
    mb.tri(b0, b0 + 1, b0 + 2); mb.tri(b0, b0 + 2, b0 + 3); mb.computeNormals(b0, mb.count, i0); }); });
}
