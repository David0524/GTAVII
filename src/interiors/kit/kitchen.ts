/**
 * Kitchen kit (homes and apartments): a 1950s-60s run along one wall: refrigerator, gas range with backguard and grates,
 * base cabinets with a formica top, a porcelain sink under the window spot, wall cabinets above, and grade-aware clutter
 * (canisters, bread box, toaster, dish rack, a pot on the burner, dish towel). Frame convention as props.ts:
 * local x runs along the wall, local z is depth into the wall (+z = toward the wall), the run faces local -z.
 */
import type { Kit } from './Kit';
import { M, type Mat, tint } from './materials';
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
  const L = x1 - x0; if (L < 1.6) return;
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
