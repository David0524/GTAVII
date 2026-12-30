/**
 * Kitchen kit (homes and apartments): a 1950s-60s run along one wall: refrigerator, gas range with backguard and grates,
 * base cabinets with a formica top, a porcelain sink under the window spot, wall cabinets above, and grade-aware clutter
 * (canisters, bread box, toaster, dish rack, a pot on the burner, dish towel). Frame convention as props.ts:
 * local x runs along the wall, local z is depth into the wall (+z = toward the wall), the run faces local -z.
 */
import type { Kit, V3 } from './Kit';
import { M, type Mat, Pat, tint } from './materials';
import { bb } from './propsGap';
import { footShade, lathe, tumbler } from './lunchCounter';
import { pbox, toWorld, type Frame } from './props';

export interface KitchenStyle { front: Mat; top: Mat; appliance: Mat; uppers: Mat; grade: number }

/** Gas range (30 in): enamel body, oven door with a chrome handle, four grates, knobs, a backguard with a clock panel. */
export function gasRange(k: Kit, f: Frame, x: number, enamel: Mat) {
  const w = 0.76, d = 0.64;
  pbox(k, f, x, 0, 0, x + w, 0.9, d, enamel, { collide: 'cover' });
  pbox(k, f, x + 0.06, 0.12, -0.012, x + w - 0.06, 0.62, 0, tint(enamel, '#e8e4dc'), { occlude: false });          // oven door
  pbox(k, f, x + 0.12, 0.64, -0.04, x + w - 0.12, 0.66, -0.02, M.chrome, { occlude: false });                        // handle
  for (let q = 0; q < 5; q++) { const [kx, kz] = toWorld(f, x + 0.12 + q * 0.13, -0.02); k.cyl(kx, 0.74, kz, 0.018, 0.02, M.black, 8); }  // knobs (on the apron)
  for (const [gx, gz] of [[0.2, 0.17], [0.56, 0.17], [0.2, 0.47], [0.56, 0.47]]) {
    const [wx, wz] = toWorld(f, x + gx, gz); k.cyl(wx, 0.9, wz, 0.1, 0.012, tint(M.black, '#1a1a1a'), 10); k.cyl(wx, 0.912, wz, 0.04, 0.008, tint(M.steel, '#3a3a36'), 8);
  }
  pbox(k, f, x, 0.9, d - 0.06, x + w, 1.22, d, enamel, { occlude: false });                                         // backguard
  pbox(k, f, x + 0.28, 1.0, d - 0.065, x + 0.48, 1.14, d - 0.06, tint(M.chrome, '#c8c4b8'), { occlude: false });     // clock panel
  return w;
}
/** Base cabinets with a formica top and a steel edge band, door seams and knobs. */
export function baseCabinets(k: Kit, f: Frame, x0: number, x1: number, s: KitchenStyle) {
  if (x1 - x0 < 0.2) return;
  pbox(k, f, x0, 0, 0.06, x1, 0.1, 0.6, tint(M.black, '#1a1814'), { occlude: false });                                // toe kick
  pbox(k, f, x0, 0.1, 0, x1, 0.88, 0.6, s.front, { collide: 'cover' });
  pbox(k, f, x0 - 0.01, 0.88, -0.03, x1 + 0.01, 0.92, 0.62, s.top, { occlude: false });
  pbox(k, f, x0 - 0.01, 0.88, -0.035, x1 + 0.01, 0.92, -0.03, M.chrome, { occlude: false });                         // steel edge band
  for (let x = x0 + 0.45; x < x1 - 0.1; x += 0.45) pbox(k, f, x - 0.004, 0.14, -0.004, x + 0.004, 0.84, 0, tint(s.front, '#2a2620'), { occlude: false });
  for (let x = x0 + 0.38; x < x1; x += 0.45) { const [kx, kz] = toWorld(f, x, -0.015); k.cyl(kx, 0.74, kz, 0.012, 0.02, M.chrome, 6); }
}
/** Porcelain sink set into the counter with a drainboard and a gooseneck faucet. */
export function kitchenSink(k: Kit, f: Frame, x: number) {
  pbox(k, f, x, 0.921, 0.04, x + 0.62, 0.93, 0.56, tint(M.enamelWhite, '#ece8de'), { occlude: false });
  pbox(k, f, x + 0.08, 0.8, 0.1, x + 0.54, 0.931, 0.48, tint(M.enamelWhite, '#d8d4ca'), { occlude: false });          // basin (reads as a recess)
  const [fx, fz] = toWorld(f, x + 0.31, 0.53); k.cyl(fx, 0.93, fz, 0.02, 0.22, M.chrome, 6);
  const [sx, sz] = toWorld(f, x + 0.31, 0.38); k.tube([fx, 1.15, fz], [sx, 1.1, sz], 0.012, M.chrome, 5);
}
/** Wall cabinets over the counter (1.4 to 2.1 m), seams and knobs. */
export function wallCabinets(k: Kit, f: Frame, x0: number, x1: number, s: KitchenStyle) {
  if (x1 - x0 < 0.3) return;
  pbox(k, f, x0, 1.42, 0.27, x1, 2.12, 0.6, s.uppers, { occlude: false });
  for (let x = x0 + 0.4; x < x1 - 0.1; x += 0.4) pbox(k, f, x - 0.004, 1.45, 0.266, x + 0.004, 2.09, 0.27, tint(s.uppers, '#2a2620'), { occlude: false });
  for (let x = x0 + 0.34; x < x1; x += 0.4) { const [kx, kz] = toWorld(f, x, 0.255); k.cyl(kx, 1.48, kz, 0.011, 0.02, M.chrome, 6); }
}
/** A whole run from x0 to x1 along the frame's wall: fridge at the right end, then range, counter, sink, counter. */
export function kitchenRun(k: Kit, f: Frame, x0: number, x1: number, s: KitchenStyle, fridge: (fx: number) => void) {
  const L = x1 - x0; if (L < 1.6) return; if (!k.low) return fullRun(k, f, x0, x1, s);
  const fx = x1 - 0.72; fridge(fx);
  const rx = fx - 0.84; const rw = gasRange(k, f, rx, s.appliance);
  const sinkX = x0 + Math.max(0.3, (rx - x0) * 0.45 - 0.31);
  baseCabinets(k, f, x0, rx - 0.04, s);
  if (rx - x0 > 1.2) kitchenSink(k, f, sinkX);
  wallCabinets(k, f, x0, rx - 0.08, s);
  pbox(k, f, rx - 0.02, 1.7, 0.1, rx + rw + 0.02, 1.85, 0.62, s.uppers, { occlude: false });                         // range hood shelf
  clutter(k, f, x0, rx, sinkX, rx, s.grade);
}
function clutter(k: Kit, f: Frame, x0: number, x1: number, sinkX: number, rx: number, grade: number) {
  const r = k.rng, at = (x: number, z: number) => toWorld(f, x, z);
  // canisters (flour, sugar, coffee, tea) against the backsplash
  for (let q = 0; q < 4; q++) { const [cx, cz] = at(x0 + 0.15 + q * 0.16, 0.48); k.cyl(cx, 0.92, cz, 0.06 - q * 0.008, 0.2 - q * 0.03, tint(M.enamelWhite, grade >= 3 ? '#e8e0cc' : '#c84a32'), 10); }
  // bread box and toaster between the canisters and the sink
  if (sinkX - x0 > 1.1) { pbox(k, f, x0 + 0.8, 0.92, 0.3, x0 + 1.15, 1.1, 0.56, tint(M.chrome, '#c8c4b8'), { occlude: false }); }
  { const tx = (sinkX + 0.62 + rx) / 2; if (rx - (sinkX + 0.62) > 0.5) { pbox(k, f, tx - 0.12, 0.92, 0.3, tx + 0.12, 1.1, 0.46, M.chrome, { occlude: false }); } }
  // dish rack on the drainboard side of the sink, a dish towel over the oven handle, a pot on a front burner
  { const dx = sinkX + 0.66; if (dx + 0.4 < rx) { pbox(k, f, dx, 0.92, 0.12, dx + 0.38, 0.94, 0.5, tint(M.rubber, '#c84a32'), { occlude: false }); for (let q = 0; q < 5; q++) pbox(k, f, dx + 0.05 + q * 0.07, 0.94, 0.2, dx + 0.065 + q * 0.07, 1.12, 0.42, tint(M.paper, '#f8f4ea'), { occlude: false }); } }
  pbox(k, f, rx + 0.3, 0.42, -0.06, rx + 0.46, 0.66, -0.045, tint(M.fabricRust, r.pick(['#c8a46a', '#b03a2a', '#e8e0c8'])), { occlude: false });
  { const [px, pz] = at(rx + 0.2, 0.17); k.cyl(px, 0.92, pz, 0.12, 0.13, tint(M.steel, grade >= 3 ? '#b8b4ac' : '#5a5650'), 12); }
  void x1;
}

// ---------------------------------------------------------------- Medium and up: the same run at the same places, built piece by piece
const at3 = (f: Frame, x: number, y: number, z: number): V3 => { const [wx, wz] = toWorld(f, x, z); return [wx, y, wz]; };
const N = { occlude: false } as const;
/** a rounded rectangle, n points a corner, counterclockwise seen from above; for lofts */
const rrect = (cx: number, cz: number, w: number, d: number, r: number, n = 3): [number, number][] => { const o: [number, number][] = []; for (const [sx, sz, a0] of [[1, 1, 0], [-1, 1, 1], [-1, -1, 2], [1, -1, 3]]) for (let q = 0; q <= n; q++) { const a = (a0 + q / n) * Math.PI / 2; o.push([cx + sx * (w - r) + Math.cos(a) * r, cz + sz * (d - r) + Math.sin(a) * r]); } return o; };
const CHROME = tint({ ...M.chrome, pat: Pat.Stainless, p: 2, wear: 0.2 }, '#c4c2ba'), IRON = tint(M.black, '#1b1a19'), DARK = tint(M.black, '#14120f');

function fullRange(k: Kit, f: Frame, x: number, E: Mat, towel: string) {
  const w = 0.76, d = 0.64, GR = tint(M.paper, '#5a4018', { wear: 0.8 });
  bb(k, f, x + 0.03, 0, 0.05, x + w - 0.03, 0.08, d, DARK, 0.002, N); bb(k, f, x, 0.08, 0, x + w, 0.885, d, E, 0.012, { collide: 'cover' }); bb(k, f, x - 0.004, 0.882, -0.012, x + w + 0.004, 0.905, d, E, 0.009, N);
  // broiler drawer, oven door with its window, towel bar; the knobs' panel over them
  bb(k, f, x + 0.03, 0.1, -0.014, x + w - 0.03, 0.27, 0.002, E, 0.007, N); bb(k, f, x + 0.03, 0.285, -0.02, x + w - 0.03, 0.715, 0.002, E, 0.01, N); bb(k, f, x + 0.2, 0.4, -0.024, x + w - 0.2, 0.58, -0.018, CHROME, 0.004, N); bb(k, f, x + 0.215, 0.415, -0.0262, x + w - 0.215, 0.565, -0.02, tint(M.black, '#1d1a16'), 0.002, N);
  for (const [y, a, b] of [[0.675, 0.09, 0.67], [0.225, 0.22, 0.54]]) { k.rod([at3(f, x + a, y, -0.018), at3(f, x + a, y, -0.05), at3(f, x + a + 0.012, y, -0.058), at3(f, x + b - 0.012, y, -0.058), at3(f, x + b, y, -0.05), at3(f, x + b, y, -0.018)], 0.0075, CHROME, 8); }
  bb(k, f, x + 0.012, 0.735, -0.006, x + w - 0.012, 0.87, 0.004, tint(M.chrome, '#aaa79c', { wear: 0.6 }), 0.003, N);
  for (let q = 0; q < 5; q++) { const kx = x + 0.12 + q * 0.13, tw = [0, 0.9, 0, 0, -0.4][q]; k.tube(at3(f, kx, 0.803, -0.006), at3(f, kx, 0.803, -0.013), 0.03, CHROME, 18); k.tube(at3(f, kx, 0.803, -0.012), at3(f, kx, 0.803, -0.034), 0.0215, DARK, 16); const c = Math.cos(tw) * 0.019, s = Math.sin(tw) * 0.019; k.tube(at3(f, kx - s, 0.803 - c, -0.037), at3(f, kx + s, 0.803 + c, -0.037), 0.0055, DARK, 6); }
  // the top: four bowls with burners, an iron grate over each, spills baked on round them
  for (const [q, [gx, gz]] of ([[0.2, 0.17], [0.56, 0.17], [0.2, 0.45], [0.56, 0.45]] as [number, number][]).entries()) { const X = x + gx, F: Frame = { ...f }, y = 0.905;
    lathe(k, F, X, gz, [[0.108, y + 0.001], [0.112, y + 0.004], [0.106, y + 0.0045], [0.085, y + 0.0015], [0.03, y + 0.001]], tint(CHROME, q === 1 ? '#77705f' : '#a5a196'), 22, { cap: false }); lathe(k, F, X, gz, [[0.034, y + 0.002], [0.036, y + 0.013], [0.03, y + 0.017], [0.001, y + 0.018]], IRON, 16);
    const g = 0.118, h = y + 0.022, R = 0.0046; k.rod([at3(f, X - g, h, gz - g), at3(f, X + g, h, gz - g), at3(f, X + g, h, gz + g), at3(f, X - g, h, gz + g), at3(f, X - g, h, gz - g)], R, IRON, 6, true);
    for (const [ax, az] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { k.tube(at3(f, X + ax * g, h, gz + az * g), at3(f, X + ax * 0.038, h + 0.003, gz + az * 0.038), R, IRON, 6); } for (const [ax, az] of [[1, 1], [-1, 1], [1, -1], [-1, -1]]) k.tube(at3(f, X + ax * g, y, gz + az * g), at3(f, X + ax * g, h, gz + az * g), R, IRON, 5);
    for (let u = 0; u < 4; u++) { const a = q * 1.9 + u * 1.7, r = 0.128 + (u % 3) * 0.012, [wx, wz] = toWorld(f, X + Math.cos(a) * r, gz + Math.sin(a) * r * 0.9); k.cyl(wx, 0.9048, wz, 0.004 + ((u * 7 + q) % 4) * 0.003, 0.0008, GR, 7); } }
  // the backguard: rounded shoulders, a lamp under its hood, a clock with hands, salt and pepper on top
  { const B = (y: number, z: number, i: number) => rrect(x + w / 2, z, w / 2 - i, 0.03, 0.02, 2).map(([a, b]) => at3(f, a, y, b)); k.loft([B(0.9, d - 0.035, 0), B(1.17, d - 0.035, 0), B(1.215, d - 0.035, 0.012), B(1.226, d - 0.035, 0.035)], E, { capEnd: true, flip: true });
    bb(k, f, x + 0.06, 1.165, d - 0.105, x + w - 0.06, 1.185, d - 0.06, CHROME, 0.006, N); k.tube(at3(f, x + w / 2, 1.05, d - 0.062), at3(f, x + w / 2, 1.05, d - 0.075), 0.062, CHROME, 26); k.tube(at3(f, x + w / 2, 1.05, d - 0.07), at3(f, x + w / 2, 1.05, d - 0.0765), 0.054, tint(M.paper, '#e9e2cc'), 26); for (const [a, l] of [[0.9, 0.03], [-1.9, 0.042]]) k.tube(at3(f, x + w / 2, 1.05, d - 0.0775), at3(f, x + w / 2 + Math.sin(a) * l, 1.05 + Math.cos(a) * l, d - 0.0775), 0.0018, DARK, 4); for (const a of [0.14, 0.6]) { k.tube(at3(f, x + a, 1.05, d - 0.062), at3(f, x + a, 1.05, d - 0.08), 0.018, DARK, 14); } }
  // a dish towel over the bar, its two leaves not quite level
  { const T: Mat = { ...tint(M.fabricRust, towel), pat: Pat.Fabric }, z0 = -0.058, W = 0.1, cx = x + 0.36; for (const [s, L] of [[-1, 0.3], [1, 0.22]]) k.surface(8, 6, (i, j) => { const u = i / 8 - 0.5, v = j / 6, fold = Math.sin(u * 15 + s) * 0.007 * v; return at3(f, cx + u * 2 * W * (1 - v * 0.08), 0.683 - v * L, z0 + (s < 0 ? -0.0095 : 0.0095) + fold - (s < 0 ? v * 0.004 : 0)); }, at3(f, cx, 0.6, s < 0 ? -9 : 9), T); bb(k, f, cx - W, 0.681, z0 - 0.0095, cx + W, 0.6865, z0 + 0.0095, T, 0.002, N); }
}
/** doors and drawers with a gap round each, a pull on every one; the top's edge in a metal band, a low splash of the same laminate, tiles behind */
function fullBase(k: Kit, f: Frame, x0: number, x1: number, sinkX: number | null, s: KitchenStyle) {
  if (x1 - x0 < 0.2) return; const GAP = tint(s.front, '#1f1c17'), body = (a: number, b: number, top: number) => bb(k, f, a, 0.1, 0.012, b, top, 0.6, GAP, 0.002, { collide: 'cover' });
  bb(k, f, x0, 0, 0.07, x1, 0.1, 0.6, DARK, 0.002, N); const S0 = sinkX === null ? x1 : sinkX + 0.03, S1 = sinkX === null ? x1 : sinkX + 0.59; body(x0, S0, 0.88); if (sinkX !== null) { body(S0, S1, 0.7); bb(k, f, S0, 0.7, 0.012, S1, 0.88, 0.03, GAP, 0.002, N); body(S1, x1, 0.88); }
  const n = Math.max(1, Math.round((x1 - x0) / 0.44)), w = (x1 - x0) / n; for (let q = 0; q < n; q++) { const a = x0 + q * w + 0.006, b = a + w - 0.012, m = (a + b) / 2, hx = q % 2 ? a + 0.045 : b - 0.045;
    bb(k, f, a, 0.72, -0.004, b, 0.868, 0.014, s.front, 0.007, N); bb(k, f, a, 0.112, -0.004, b, 0.706, 0.014, s.front, 0.007, N);
    k.rod([at3(f, m - 0.045, 0.795, -0.003), at3(f, m - 0.042, 0.793, -0.022), at3(f, m, 0.788, -0.026), at3(f, m + 0.042, 0.793, -0.022), at3(f, m + 0.045, 0.795, -0.003)], 0.0045, CHROME, 7); k.rod([at3(f, hx, 0.66, -0.003), at3(f, hx, 0.655, -0.022), at3(f, hx, 0.615, -0.026), at3(f, hx, 0.575, -0.022), at3(f, hx, 0.57, -0.003)], 0.0045, CHROME, 7); }
  const top = (a: number, b: number, z0: number, z1: number) => { if (b - a > 0.005) bb(k, f, a, 0.882, z0, b, 0.92, z1, s.top, 0.003, N); };
  if (sinkX === null) top(x0 - 0.01, x1 + 0.01, -0.028, 0.61); else { top(x0 - 0.01, sinkX + 0.05, -0.028, 0.61); top(sinkX + 0.57, x1 + 0.01, -0.028, 0.61); top(sinkX + 0.05, sinkX + 0.57, -0.028, 0.08); top(sinkX + 0.05, sinkX + 0.57, 0.5, 0.61); }
  bb(k, f, x0 - 0.012, 0.88, -0.034, x1 + 0.012, 0.922, -0.027, CHROME, 0.003, N); bb(k, f, x0 - 0.01, 0.92, 0.592, x1 + 0.01, 1.02, 0.612, s.top, 0.004, N); bb(k, f, x0 - 0.01, 1.018, 0.59, x1 + 0.01, 1.024, 0.613, CHROME, 0.002, N);
  k.quad(at3(f, x1 + 0.84, 1.024, 0.6135), [at3(f, x0 - 0.01, 0, 0)[0] - at3(f, x1 + 0.84, 0, 0)[0], 0, at3(f, x0 - 0.01, 0, 0)[2] - at3(f, x1 + 0.84, 0, 0)[2]], [0, 0.4, 0], (() => { const a = at3(f, 0, 0, 0), b = at3(f, 0, 0, -1); return [b[0] - a[0], 0, b[2] - a[2]] as V3; })(), tint(M.subway, '#ddd6c2', { wear: 0.6 }));
}
/** a cast sink with rolled rim and a real basin, the drain, a wall-mounted pair of taps with a swinging spout, soap and a sponge */
function fullSink(k: Kit, f: Frame, x: number) {
  const P = tint(M.porcelain, '#e4dfd0'), cx = x + 0.31, cz = 0.29, R = (y: number, w: number, d: number, r: number) => rrect(cx, cz, w, d, r, 4).map(([a, b]) => at3(f, a, y, b));
  k.loft([R(0.921, 0.29, 0.235, 0.05), R(0.934, 0.286, 0.231, 0.05), R(0.937, 0.275, 0.22, 0.05), R(0.93, 0.262, 0.207, 0.05), R(0.86, 0.252, 0.197, 0.055), R(0.77, 0.24, 0.185, 0.07), R(0.748, 0.2, 0.15, 0.08), R(0.742, 0.04, 0.04, 0.038)], P, { flip: true }); lathe(k, f, cx, cz, [[0.045, 0.7435], [0.04, 0.746], [0.024, 0.744], [0.001, 0.7425]], CHROME, 18); for (let q = 0; q < 6; q++) { const a = q * 1.047; const [wx, wz] = toWorld(f, cx + Math.cos(a) * 0.014, cz + Math.sin(a) * 0.014); k.cyl(wx, 0.7442, wz, 0.0035, 0.0008, DARK, 6); }
  const yT = 1.13; k.tube(at3(f, cx - 0.1, yT, 0.565), at3(f, cx + 0.1, yT, 0.565), 0.0125, CHROME, 10); for (const s of [-1, 1]) { k.tube(at3(f, cx + s * 0.1, yT, 0.612), at3(f, cx + s * 0.1, yT, 0.55), 0.019, CHROME, 12); k.tube(at3(f, cx + s * 0.1, yT, 0.55), at3(f, cx + s * 0.1, yT, 0.525), 0.011, CHROME, 8); for (let q = 0; q < 2; q++) { const a = q * 1.571 + 0.4; k.tube(at3(f, cx + s * 0.1 - Math.cos(a) * 0.026, yT - Math.sin(a) * 0.026, 0.52), at3(f, cx + s * 0.1 + Math.cos(a) * 0.026, yT + Math.sin(a) * 0.026, 0.52), 0.006, CHROME, 6); } }
  k.rod([at3(f, cx, yT, 0.56), at3(f, cx + 0.004, yT + 0.045, 0.545), at3(f, cx + 0.01, yT + 0.062, 0.5), at3(f, cx + 0.018, yT + 0.055, 0.44), at3(f, cx + 0.026, yT + 0.03, 0.385), at3(f, cx + 0.028, yT + 0.0, 0.375)], 0.0085, CHROME, 9);
  bb(k, f, x + 0.03, 0.937, 0.5, x + 0.12, 0.944, 0.555, tint(M.porcelain, '#d6cdb6'), 0.003, N); bb(k, f, x + 0.045, 0.944, 0.51, x + 0.105, 0.96, 0.545, tint(M.vinylBrown, '#b8c48a', { p: 0 }), 0.007, N); bb(k, f, x + 0.49, 0.937, 0.505, x + 0.58, 0.965, 0.56, tint(M.fabricCamel, '#c8a83c'), 0.006, N);
}
function fullUppers(k: Kit, f: Frame, x0: number, x1: number, s: KitchenStyle) {
  if (x1 - x0 < 0.3) return; const n = Math.max(1, Math.round((x1 - x0) / 0.4)), w = (x1 - x0) / n, GAP = tint(s.uppers, '#2a1c10'); bb(k, f, x0, 1.42, 0.285, x1, 2.12, 0.612, s.uppers, 0.003, N); bb(k, f, x0 + 0.01, 1.435, 0.281, x1 - 0.01, 2.105, 0.29, GAP, 0.001, N); bb(k, f, x0 - 0.015, 2.12, 0.255, x1 + 0.015, 2.15, 0.612, s.uppers, 0.008, N);
  for (let q = 0; q < n; q++) { const a = x0 + q * w + 0.006, b = a + w - 0.012, hx = q % 2 ? a + 0.04 : b - 0.04; bb(k, f, a, 1.43, 0.265, b, 2.11, 0.283, s.uppers, 0.006, N); k.rod([at3(f, hx, 1.56, 0.266), at3(f, hx, 1.555, 0.247), at3(f, hx, 1.515, 0.243), at3(f, hx, 1.475, 0.247), at3(f, hx, 1.47, 0.266)], 0.0045, CHROME, 7); for (const y of [1.5, 2.04]) bb(k, f, q % 2 ? b - 0.004 : a - 0.006, y, 0.26, q % 2 ? b + 0.006 : a + 0.004, y + 0.045, 0.267, CHROME, 0.002, N); }
}
/** a refrigerator of the fifties: round shoulders, one tall door, a long handle, a badge */
function fullFridge(k: Kit, f: Frame, x: number, E: Mat) {
  const w = 0.68, R = (y: number, i: number, z0: number, z1: number, r = 0.055) => rrect(x + w / 2, (z0 + z1) / 2, w / 2 - i, (z1 - z0) / 2 - i, r, 4).map(([a, b]) => at3(f, a, y, b));
  bb(k, f, x + 0.03, 0, 0.06, x + w - 0.03, 0.09, 0.6, DARK, 0.002, N); k.loft([R(0.08, 0.004, 0.04, 0.62), R(0.09, 0, 0.04, 0.62), R(1.52, 0, 0.04, 0.62), R(1.575, 0.014, 0.04, 0.62), R(1.6, 0.05, 0.04, 0.62)], E, { capEnd: true, flip: true }); k.collider({ c: at3(f, x + w / 2, 0.8, 0.31), h: [w / 2, 0.8, 0.31], yaw: f.yaw });
  bb(k, f, x + 0.012, 0.11, 0.022, x + w - 0.012, 1.53, 0.05, tint(M.black, '#3a3833'), 0.004, N);
  { const D = (z: number, i: number) => { const o: V3[] = []; for (const [sx, sy, a0] of [[1, 1, 0], [-1, 1, 1], [-1, -1, 2], [1, -1, 3]]) for (let q = 0; q <= 4; q++) { const a = (a0 + q / 4) * Math.PI / 2, r = 0.06; o.push(at3(f, x + w / 2 + sx * (w / 2 - r) + Math.cos(a) * (r - i), 0.825 + sy * (0.72 - r) + Math.sin(a) * (r - i), z)); } return o; }; k.loft([D(0.03, 0), D(-0.02, 0), D(-0.034, 0.008), D(-0.04, 0.028)], E, { capEnd: true }); }
  k.rod([at3(f, x + 0.075, 1.16, -0.036), at3(f, x + 0.075, 1.155, -0.07), at3(f, x + 0.075, 1.1, -0.082), at3(f, x + 0.075, 0.96, -0.082), at3(f, x + 0.075, 0.905, -0.07), at3(f, x + 0.075, 0.9, -0.036)], 0.011, CHROME, 9); bb(k, f, x + 0.055, 1.13, -0.05, x + 0.095, 1.19, -0.036, CHROME, 0.006, N); bb(k, f, x + 0.055, 0.87, -0.05, x + 0.095, 0.93, -0.036, CHROME, 0.006, N); bb(k, f, x + w / 2 - 0.07, 1.36, -0.046, x + w / 2 + 0.07, 1.385, -0.038, CHROME, 0.004, N);
}
function fullRun(k: Kit, f: Frame, x0: number, x1: number, s: KitchenStyle) {
  const r = k.rng, towel = r.pick(['#c8a46a', '#b03a2a', '#e8e0c8']), fx = x1 - 0.72, rx = fx - 0.84, sinkX = x0 + Math.max(0.3, (rx - x0) * 0.45 - 0.31), sink = rx - x0 > 1.2;
  fullFridge(k, f, fx + 0.02, s.appliance); fullRange(k, f, rx, s.appliance, towel); fullBase(k, f, x0, rx - 0.04, sink ? sinkX : null, s); if (sink) fullSink(k, f, sinkX); fullUppers(k, f, x0, rx - 0.08, s);
  // the hood over the range: enamel, a chrome lip
  { const H = (y: number, z0: number, i: number) => [[rx + i, z0], [rx + i, 0.612], [rx + 0.76 - i, 0.612], [rx + 0.76 - i, z0]].map(([a, b]) => at3(f, a, y, b)); k.loft([H(1.62, 0.1, 0), H(1.7, 0.1, 0), H(1.84, 0.3, 0.05), H(2.12, 0.3, 0.05)], s.appliance, { capEnd: true }); bb(k, f, rx - 0.003, 1.615, 0.094, rx + 0.763, 1.632, 0.104, CHROME, 0.003, N); }
  // ------------------------------------------------ what stands about
  const TIN = tint(M.enamelWhite, '#d8ccae'), RED = tint(M.enamelWhite, '#a8301f');
  // canisters against the splash, largest first, as many as the counter has room for
  const stop = sink ? sinkX - 0.02 : rx - 0.1; let cx = x0 + 0.09; for (let q = 0; q < 4; q++) { const R = 0.068 - q * 0.008, h = 0.19 - q * 0.028; if (cx + R > stop) break; footShade(k, f, cx, 0.47, R * 3.2, R * 3.2, 0.92); lathe(k, f, cx, 0.49, [[R * 0.97, 0.92], [R, 0.925], [R, 0.92 + h]], TIN, 22, { cap: false }); lathe(k, f, cx, 0.49, [[R + 0.002, 0.92 + h - 0.012], [R + 0.003, 0.92 + h + 0.012], [R * 0.9, 0.92 + h + 0.018], [0.012, 0.92 + h + 0.02], [0.011, 0.92 + h + 0.028], [0.016, 0.92 + h + 0.036], [0.001, 0.92 + h + 0.042]], RED, 22); lathe(k, f, cx, 0.49, [[R + 0.0006, 0.92 + h * 0.4], [R + 0.0006, 0.92 + h * 0.62]], tint(M.enamelWhite, '#8a2a1c'), 22, { cap: false }); cx += R * 2 + 0.015; }
  // the rack: bent wire, plates on edge, a cup and two glasses upside down, on its rubber mat
  const dx = sinkX + 0.66; if (sink && dx + 0.4 < rx) { const W = 0.38, z0 = 0.12, z1 = 0.46, y = 0.935; bb(k, f, dx, 0.92, z0 - 0.02, dx + W, 0.928, z1 + 0.03, tint(M.rubber, '#8e3222'), 0.003, N); const w3 = tint(CHROME, '#b6b3a8');
    for (const h of [0, 0.095]) k.rod([[0.01, z0], [W - 0.01, z0], [W - 0.01, z1], [0.01, z1], [0.01, z0]].map(([a, b]) => at3(f, dx + a, y + h, b)), h ? 0.0035 : 0.0028, w3, 6, true); for (let a = 0.03; a < W; a += 0.03) k.rod([at3(f, dx + a, y + 0.095, z0), at3(f, dx + a, y, z0), at3(f, dx + a, y, z1), at3(f, dx + a, y + 0.095, z1)], 0.0018, w3, 4);
    for (let q = 0; q < 6; q++) { const a = dx + 0.045 + q * 0.03, R = q % 3 === 2 ? 0.085 : 0.115, yy = y + 0.004 + R, zc = 0.3; k.tube(at3(f, a, yy, zc), at3(f, a + 0.007, yy, zc), R, tint(M.porcelain, '#e2dccb'), 28); k.tube(at3(f, a - 0.0004, yy, zc), at3(f, a, yy, zc), R * 0.93, tint(M.porcelain, '#3a5a8a'), 28); k.tube(at3(f, a - 0.0008, yy, zc), at3(f, a, yy, zc), R * 0.9, tint(M.porcelain, '#e2dccb'), 28); }
    for (const [a, z] of [[0.27, 0.19], [0.33, 0.28]]) { const g = tint(M.glass, '#dfe8e4'); lathe(k, f, dx + a, z, [[0.034, y + 0.004], [0.029, y + 0.112], [0.001, y + 0.114]], g, 18, { glass: true, cap: false }); } lathe(k, f, dx + 0.3, 0.4, [[0.042, y + 0.004], [0.04, y + 0.03], [0.026, y + 0.07], [0.001, y + 0.072]], tint(M.porcelain, '#e2dccb'), 18); }
  else tumbler(k, f, rx - 0.16, 0.92, 0.3, 0);
  // the toaster where the counter is long enough
  { const tx = (sinkX + 1.12 + rx) / 2; if (rx - (sinkX + 1.1) > 0.36) { const T = (y: number, i: number) => rrect(tx, 0.38, 0.135 - i, 0.075 - i, 0.05, 4).map(([a, b]) => at3(f, a, y, b)); bb(k, f, tx - 0.125, 0.92, 0.315, tx + 0.125, 0.935, 0.445, DARK, 0.003, N); k.loft([T(0.935, 0), T(1.06, 0), T(1.092, 0.012), T(1.1, 0.03)], CHROME, { capEnd: true, flip: true }); for (const z of [0.36, 0.4]) bb(k, f, tx - 0.09, 1.0985, z - 0.009, tx + 0.09, 1.1012, z + 0.009, DARK, 0.0005, N); } }
  // the pot that never leaves the front burner: aluminum, two handles, a lid with a black knob, dull and dented from use
  { const px = rx + 0.2, pz = 0.17, A = tint(M.steel, s.grade >= 3 ? '#a9a69c' : '#6a665e', { wear: 0.7 }), y = 0.932; lathe(k, f, px, pz, [[0.1, y], [0.112, y + 0.008], [0.114, y + 0.12], [0.119, y + 0.127]], A, 30, { cap: false }); lathe(k, f, px, pz, [[0.121, y + 0.126], [0.121, y + 0.131], [0.1, y + 0.143], [0.03, y + 0.153], [0.001, y + 0.154]], A, 30); lathe(k, f, px, pz, [[0.008, y + 0.153], [0.008, y + 0.163], [0.019, y + 0.17], [0.018, y + 0.18], [0.001, y + 0.184]], DARK, 14); for (const q of [-1, 1]) k.rod([[0.112, -0.032], [0.14, -0.028], [0.15, 0], [0.14, 0.028], [0.112, 0.032]].map(([a, b]) => at3(f, px + q * a, y + 0.1, pz + b)), 0.0052, A, 7); }
}
