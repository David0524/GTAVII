/**
 * Architectural breakup for big rooms (art pass, oversight 3 Dec: "no blank plane larger than about 2 m"). Kit.room's trim
 * gives baseboards, casings, a crown cove and an optional dado; this adds what tall public rooms need above that:
 *   wallBreakup: pilasters at a rhythm, raised panel mouldings between them, a frieze band and a stepped cornice;
 *   ceilingCoffers: a beam grid with a rosette medallion at each crossing (or under each pendant you name).
 * Edges run a->b with the visible side given by the inward normal (nx, nz); openings (s0..s1 along the edge) are skipped.
 */
import type { Kit } from './Kit';
import { type Mat, tint } from './materials';

export interface Breakup { pilaster: Mat; panel: Mat; cornice: Mat; every?: number; y0?: number; skip?: [number, number][]; panels?: boolean }

/** Pilasters, panel mouldings and a cornice along one wall from (ax,az) to (bx,bz), floor y0f, ceiling y1. */
export function wallBreakup(k: Kit, ax: number, az: number, bx: number, bz: number, nx: number, nz: number, y0f: number, y1: number, b: Breakup) {
  const L = Math.hypot(bx - ax, bz - az); if (L < 1.2) return;
  const ux = (bx - ax) / L, uz = (bz - az) / L, every = b.every ?? 2.6, base = y0f + (b.y0 ?? 1.0);
  const at = (s: number, d: number): [number, number] => [ax + ux * s + nx * d, az + uz * s + nz * d];
  const slab = (s0: number, s1: number, ya: number, yb: number, d0: number, d1: number, m: Mat) => {
    const [x0, z0] = at(s0, d0), [x1, z1] = at(s1, d1);
    k.box(Math.min(x0, x1), ya, Math.min(z0, z1), Math.max(x0, x1), yb, Math.max(z0, z1), m, { occlude: false });
  };
  const free = (s0: number, s1: number) => !(b.skip ?? []).some(([a, c]) => s1 > a - 0.15 && s0 < c + 0.15);
  // cornice: a frieze band and two stepped mouldings under the ceiling, broken at openings that reach it
  const cy = y1 - 0.42;
  slab(0, L, cy, cy + 0.22, 0, 0.025, tint(b.cornice, '#e8dcc4'));
  slab(0, L, cy + 0.22, cy + 0.3, 0, 0.07, b.cornice);
  slab(0, L, cy + 0.3, y1 - 0.02, 0, 0.12, b.cornice);
  // pilasters: base block, shaft, capital; n bays spread evenly
  const nb = Math.max(1, Math.round(L / every)), bw = L / nb, pw = 0.36;
  for (let q = 0; q <= nb; q++) {
    const s = Math.min(L - pw / 2, Math.max(pw / 2, q * bw));
    if (!free(s - pw / 2, s + pw / 2)) continue;
    slab(s - pw / 2 - 0.04, s + pw / 2 + 0.04, y0f, y0f + 0.32, 0, 0.09, b.pilaster);
    slab(s - pw / 2, s + pw / 2, y0f + 0.32, cy - 0.18, 0, 0.06, b.pilaster);
    slab(s - pw / 2 - 0.05, s + pw / 2 + 0.05, cy - 0.18, cy, 0, 0.1, b.pilaster);
  }
  // raised panel mouldings in each bay above the dado line: a rectangle of thin rails
  if (b.panels !== false) for (let q = 0; q < nb; q++) {
    const s0 = q * bw + pw / 2 + 0.18, s1 = (q + 1) * bw - pw / 2 - 0.18; if (s1 - s0 < 0.6 || !free(s0, s1)) continue;
    const ya = base + 0.25, yb = cy - 0.35; if (yb - ya < 0.8) continue;
    const t = 0.045, d = 0.02;
    slab(s0, s1, ya, ya + t, 0, d, b.panel); slab(s0, s1, yb - t, yb, 0, d, b.panel);
    slab(s0, s0 + t, ya, yb, 0, d, b.panel); slab(s1 - t, s1, ya, yb, 0, d, b.panel);
  }
}

/** Coffered ceiling: a beam grid at `step` with a rosette at each crossing; returns the crossing points. */
export function ceilingCoffers(k: Kit, x0: number, z0: number, x1: number, z1: number, y: number, step: number, beam: Mat, rosette: Mat) {
  const pts: [number, number][] = [];
  const nx = Math.max(1, Math.round((x1 - x0) / step)), nz = Math.max(1, Math.round((z1 - z0) / step));
  for (let i = 1; i < nx; i++) { const x = x0 + (i * (x1 - x0)) / nx; k.box(x - 0.11, y - 0.24, z0, x + 0.11, y, z1, beam, { occlude: false }); k.box(x - 0.16, y - 0.27, z0, x + 0.16, y - 0.24, z1, tint(beam, '#c8bca4'), { occlude: false }); }
  for (let j = 1; j < nz; j++) { const z = z0 + (j * (z1 - z0)) / nz; k.box(x0, y - 0.24, z - 0.11, x1, y, z + 0.11, beam, { occlude: false }); k.box(x0, y - 0.27, z - 0.16, x1, y - 0.24, z + 0.16, tint(beam, '#c8bca4'), { occlude: false }); }
  for (let i = 1; i < nx; i++) for (let j = 1; j < nz; j++) { const x = x0 + (i * (x1 - x0)) / nx, z = z0 + (j * (z1 - z0)) / nz; pts.push([x, z]); rosetteAt(k, x, y - 0.27, z, rosette); }
  return pts;
}
/** A plaster ceiling rosette (medallion) hanging from y. */
export function rosetteAt(k: Kit, x: number, y: number, z: number, m: Mat, r = 0.32) {
  k.cyl(x, y - 0.03, z, r, 0.03, m, 16);
  k.cyl(x, y - 0.06, z, r * 0.62, 0.03, tint(m, '#d8ccb4'), 14);
  if (!k.low) for (let q = 0; q < 8; q++) { const a = (q / 8) * Math.PI * 2; k.cyl(x + Math.cos(a) * r * 0.82, y - 0.045, z + Math.sin(a) * r * 0.82, r * 0.12, 0.02, m, 6); }
}

/**
 * A row of theatre seats facing +z from x0 to x1 at floor y (art pass): cast-iron standards shared between neighbours,
 * wooden armrests, plush cushions (some folded up), a two-part reclined back with a wooden shell. ~60 tris a seat on High;
 * Low keeps two boxes. `skip` holds aisle ranges.
 */
export function theatreRow(k: Kit, x0: number, x1: number, z: number, y: number, skip: [number, number][], plush: Mat, iron: Mat, wood: Mat, r: () => number, rim = 0) {
  // v4: the screen's cool rim on the seat-back tops and armrests (emissive edge, strength by the row's distance to the screen)
  const RIM: Mat = { c: [0.7, 0.74, 0.84], pat: 16 as Mat['pat'], p: 0, wear: 0, e: rim };
  const pitch = 0.54, xs: number[] = [];
  for (let x = x0 + pitch / 2; x < x1 - pitch / 2 + 0.01; x += pitch) if (!skip.some(([a, b]) => x > a && x < b)) xs.push(x);
  for (const x of xs) {
    const up = r() < 0.12, torn = r() < 0.08;
    if (k.low) { k.box(x - 0.24, y + 0.05, z - 0.02, x + 0.24, y + 0.45, z + 0.42, plush, { occlude: false }); k.box(x - 0.24, y + 0.4, z - 0.12, x + 0.24, y + 0.95, z - 0.02, plush, { occlude: false }); if (rim > 0.02) k.box(x - 0.24, y + 0.95, z - 0.12, x + 0.24, y + 0.96, z - 0.02, RIM, { occlude: false }); continue; }
    // standard on the left of each seat (and one more after the last of a run)
    k.box(x - pitch / 2 - 0.02, y, z - 0.18, x - pitch / 2 + 0.02, y + 0.62, z + 0.3, iron, { occlude: false });
    k.box(x - pitch / 2 - 0.035, y + 0.62, z - 0.12, x - pitch / 2 + 0.035, y + 0.66, z + 0.32, wood, { occlude: false });   // armrest
    if (up) k.box(x - 0.22, y + 0.2, z - 0.04, x + 0.22, y + 0.62, z + 0.06, plush, { occlude: false });                       // folded up
    else { k.box(x - 0.22, y + 0.36, z - 0.02, x + 0.22, y + 0.46, z + 0.4, torn ? tint(plush, '#4a1410') : plush, { occlude: false }); k.box(x - pitch / 2 + 0.02, y + 0.3, z, x + pitch / 2 - 0.02, y + 0.36, z + 0.36, iron, { occlude: false }); }   // the seat pan spans standard to standard (validator: it hovered)
    k.box(x - 0.23, y + 0.42, z - 0.14, x + 0.23, y + 0.8, z - 0.05, plush, { occlude: false });                              // lower back
    k.box(x - 0.23, y + 0.8, z - 0.19, x + 0.23, y + 1.0, z - 0.1, plush, { occlude: false });                                // upper back, reclined
    k.box(x - 0.24, y + 0.4, z - 0.22, x + 0.24, y + 1.0, z - 0.19, wood, { occlude: false });                                // the back shell
    if (rim > 0.02) k.box(x - 0.235, y + 0.995, z - 0.222, x + 0.235, y + 1.006, z - 0.2, RIM, { occlude: false });   // a thin lit line along the shell's top edge
  }
  /* a closing standard at the end of every run (before an aisle and after the last seat), not only the row's last */
  if (!k.low) for (const [q, x] of xs.entries()) if (q === xs.length - 1 || xs[q + 1] - x > pitch + 0.01) { k.box(x + pitch / 2 - 0.02, y, z - 0.18, x + pitch / 2 + 0.02, y + 0.62, z + 0.3, iron, { occlude: false }); k.box(x + pitch / 2 - 0.035, y + 0.62, z - 0.12, x + pitch / 2 + 0.035, y + 0.66, z + 0.32, wood, { occlude: false }); }
}
