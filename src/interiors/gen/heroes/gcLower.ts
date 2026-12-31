/**
 * Grand Central, below the Main Concourse, 1974: the whispering gallery (interior.gc_whispering_gallery), the two Oyster Bar
 * ramps that meet in it, and the lower (suburban) concourse it opens onto (interior.grand_central_lower).
 *
 * The gallery is the landing under the bridge that joins the waiting room to the Main Concourse: a ramp comes down from the
 * east and one from the west, and the bridge's underside is a low Guastavino vault on four piers, open by an arch on each
 * side. A person facing one pier hears a whisper from the pier diagonally opposite.
 * Dimensions and their sources: docs/interiors/GC_WHISPERING_GALLERY.md. In 1974 the ramps are still half roofed by the
 * ticket offices of 1927 (removed 1998), so their lower ends are low, wide and lit by tubes.
 */
import { M, tint, type Mat } from '../../kit/materials';
import type { Kit, Opening } from '../../kit/Kit';
import * as P from '../../kit/props';
import { grime } from '../grime';
import { paperLitter } from './pennDress';

const TILE = tint(M.guastavino, '#c0b397');       // buff glazed tile under sixty years of smoke
const TILE_D = tint(M.guastavino, '#b3a688');     // the arch soffits: closer to the crowd, dirtier
const STONE = tint(M.marble, '#b9ab93');          // Botticino pier facing
const ASHLAR = tint(M.ashlar, '#b0a189');
const FLOOR = tint(M.ashlar, '#9f9481', { wear: 0.85 });   // worn stone flags, 1.2 x 0.6 m
const BRASS = tint(M.chrome, '#a5823f'), BRONZE = tint(M.chrome, '#5e4b2c'), DARK = tint(M.black, '#12110f');
const PLASTER = tint(M.ceilingPlaster, '#a89d86');

type V = [number, number, number];
const surface = (k: Kit, nu: number, nv: number, at: (i: number, j: number) => V, toward: V, mat: Mat, shade?: (i: number, j: number) => number) => k.surface(nu, nv, at, toward, mat, shade);
/** a wall whose visible side faces (nx, nz) */
function wallTo(k: Kit, ax: number, az: number, bx: number, bz: number, y0: number, y1: number, mat: Mat, nx: number, nz: number, ops: Opening[] = [], collide = true) {
  const side = (-(bz - az) * nx + (bx - ax) * nz) > 0 ? 1 : -1; k.wall(ax, az, bx, bz, y0, y1, mat, side, ops, { collide });
}

export interface GcFrame { cx: number; W: number; yC: number; Z0: number; Z1: number; main: number; stairX: number; landing: number; landZ: number }
/** the doorway each ramp opens into the Main Concourse by (x range, mirrored for the other side); grandCentral.ts cuts it */
export const RAMP_DOOR = { d0: 29.9, d1: 33.5, h: 3.2 };

export function gcLower(k: Kit, f: GcFrame) {
  const { cx, yC, Z0, main } = f, tess0 = k.tess, low = k.low;
  const yL = yC - 4.4, cz = 19.4, A = 4.9, C = 4.0, YS = yL + 1.05, RA = 2.05;    // wall plane, clear half span, spring line, arch rise
  const E = (t: number) => Math.sqrt(Math.max(0, 1 - t * t)), N = low ? 12 : 26, SEG = low ? 12 : 26;
  const arch = (i: number, n: number, c = C, ra = RA): [number, number] => { const a = -Math.PI / 2 + Math.PI * i / n; return [Math.sin(a) * c, YS + ra * Math.cos(a)]; };
  const TOP = yC - 0.25;

  // an arch's outer face, built from the space that looks at it (the bake lights a surface from its own cell)
  const outerFace = (nx: number, nz: number) => {
    const at = (s: number, y: number, d: number): V => [cx + nx * d + (nz ? s : 0), y, cz + nz * d + (nx ? s : 0)];
    const out: V = [cx + nx * (A + 30), YS, cz + nz * (A + 30)], RW = 0.42;
    surface(k, SEG, 1, (i, j) => { const [s, y] = arch(i, SEG, C + j * RW, RA + j * RW); return at(s, y, A + 0.03); }, out, tint(ASHLAR, '#b8aa92'));   // voussoirs
    surface(k, SEG, 1, (i, j) => { const [s, y] = arch(i, SEG, C + RW, RA + RW); return j ? at(s, Math.max(y, TOP), A) : at(s, y, A); }, out, ASHLAR);   // spandrels up to the bridge
    { const kx = cx + nx * (A + 0.05), kz = cz + nz * (A + 0.05), w = 0.17; k.asArch(() => k.box(kx - (nz ? w : 0.07), YS + RA - 0.05, kz - (nx ? w : 0.07), kx + (nz ? w : 0.07), YS + RA + RW + 0.12, kz + (nx ? w : 0.07), tint(M.marble, '#c2b59d'), { occlude: false })); }
    for (const s of [-1, 1]) { const b = at(s * C, 0, A), e = at(s * (C + 0.42), 0, A + 0.03), z = at(s * A, 0, A); wallTo(k, b[0], b[2], e[0], e[2], yL, YS, STONE, nx, nz, [], false); wallTo(k, e[0], e[2], z[0], z[2], yL, TOP, ASHLAR, nx, nz, [], false); }
    { const a = at(-C, 0, A - 0.12), b = at(C, 0, A + 0.16); k.box(Math.min(a[0], b[0]), yL, Math.min(a[2], b[2]), Math.max(a[0], b[0]), yL + 0.004, Math.max(a[2], b[2]), tint(M.marble, '#857a68'), { occlude: false }); }   // the sill between the floors
  };
  // ================================================ the whispering gallery
  const g = k.cell('interior.gc_whispering_gallery', [cx - A, yL, cz - A - 1.3, cx + A, TOP, cz + A], -1); k.unitOf(g, 'interior.gc_whispering_gallery'); k.fillOf(g, 0.55); k.use(g);
  k.floor(cx - A, cz - A - 1.3, cx + A, cz + A, yL, FLOOR);
  // the vault: springs from the four piers, its edges are the four arches; crown 3.5 m over the floor
  surface(k, N, N, (i, j) => { const a = -Math.PI / 2 + Math.PI * i / N, b = -Math.PI / 2 + Math.PI * j / N, x = Math.sin(a), z = Math.sin(b); return [cx + x * C, YS + RA * Math.pow(E(x) ** 4 + E(z) ** 4, 0.25), cz + z * C]; }, [cx, yL + 0.5, cz], TILE, (i, j) => {   // sixty years: sooty in broad patches and low at the piers, paler where leaks were patched
    const x = i / N * 2 - 1, z = j / N * 2 - 1, n = Math.sin(x * 5.1 + z * 2.3) * Math.sin(z * 6.3 - x * 1.7) * 0.5 + Math.sin(x * 13 + 1) * Math.sin(z * 11 + 2) * 0.25; return 0.9 + n * 0.13 - 0.2 * Math.pow(Math.abs(x * z), 1.5); });
  // the arches: tiled soffits through the thickness of the bridge, stone rings and keystones on the outer faces
  const dirs: [number, number][] = [[1, 0], [-1, 0], [0, 1], [0, -1]];
  for (const [nx, nz] of dirs) {
    const at = (s: number, y: number, d: number): V => [cx + nx * d + (nz ? s : 0), y, cz + nz * d + (nx ? s : 0)];
    surface(k, SEG, 1, (i, j) => { const [s, y] = arch(i, SEG); return at(s, y, C + j * (A + 0.03 - C)); }, [cx + nx * (C + 0.45), yL + 1, cz + nz * (C + 0.45)], TILE_D);
    for (const s of [-1, 1]) {   // jambs and the wall beside them
      const a = at(s * C, 0, C), b = at(s * C, 0, A);
      wallTo(k, a[0], a[2], b[0], b[2], yL, YS, STONE, nz ? -s : 0, nx ? -s : 0, [], false);
    }
  }
  outerFace(0, -1);
  { const J = tint(M.concrete, '#5f574a'); for (let x = -4.2; x < A; x += 1.2) k.box(cx + x - 0.004, yL, cz - A, cx + x + 0.004, yL + 0.0015, cz + A, J, { occlude: false }); for (let z = -4.2; z < A; z += 1.2) k.box(cx - A, yL, cz + z - 0.004, cx + A, yL + 0.0015, cz + z + 0.004, J, { occlude: false }); }   // the flags' joints
  // the four piers: their marble faces turned to the middle of the room, worn dark at face height by sixty years of whisperers
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    const px = cx + sx * (C + 0.45), pz = cz + sz * (C + 0.45); k.collider({ c: [px, yL + 1.8, pz], h: [0.45, 1.8, 0.45], yaw: 0 });
    const qx = cx + sx * (C + 0.02), qz = cz + sz * (C + 0.02); k.asArch(() => { k.bbox(qx, yL + 0.8, qz, 0.4, 0.8, 0.15, Math.PI / 4 * (sx * sz), STONE, 0.02, { collide: true }); k.bbox(qx, yL + 1.64, qz, 0.45, 0.05, 0.2, Math.PI / 4 * (sx * sz), tint(M.marble, '#c6b9a1'), 0.015); k.bbox(qx, yL + 0.09, qz, 0.44, 0.09, 0.19, Math.PI / 4 * (sx * sz), tint(M.marble, '#6d6252'), 0.015); });   // the room's own piers, not props
  }
  // the restaurant's front behind the south arch: open until 31 July 1974, then shut (content: grand_central_lower dateVariants)
  { const z1 = cz - A, zr = z1 - 1.25, x0 = cx - A, x1 = cx + A, OAK = tint(M.woodDark, '#3d2817');
    wallTo(k, x0, zr, x1, zr, yL, TOP, tint(M.paneling, '#4a3220'), 0, 1); for (const [x, n] of [[x0, 1], [x1, -1]]) wallTo(k, x, zr, x, z1, yL, TOP, STONE, n, 0); k.ceiling(x0, zr, x1, z1, TOP, PLASTER);
    for (const x of [cx - 2.9, cx + 2.9]) { k.box(x - 1.0, yL + 0.95, zr, x + 1.0, yL + 2.35, zr + 0.03, tint(M.glass, '#22241f'), { occlude: false }); for (let q = 0; q <= 4; q++) k.box(x - 1.02 + q * 0.51 - 0.02, yL + 0.93, zr + 0.02, x - 1.02 + q * 0.51 + 0.02, yL + 2.37, zr + 0.06, OAK, { occlude: false }); k.box(x - 1.06, yL + 0.87, zr, x + 1.06, yL + 0.95, zr + 0.12, OAK, { occlude: false }); }
    for (const s of [-1, 1]) { const x = cx + s * 0.52; k.bbox(x, yL + 1.1, zr + 0.04, 0.5, 1.1, 0.03, 0, OAK, 0.01); k.box(x - 0.33, yL + 1.0, zr + 0.07, x + 0.33, yL + 1.95, zr + 0.08, tint(M.glass, '#1d1f1b'), { occlude: false }); k.box(x - 0.36, yL + 0.18, zr + 0.07, x + 0.36, yL + 0.42, zr + 0.08, BRASS, { occlude: false }); k.tube([cx + s * 0.1, yL + 0.95, zr + 0.09], [cx + s * 0.1, yL + 1.35, zr + 0.09], 0.014, BRASS, 6); }
    k.artSlot('sign', cx, yL + 2.62, zr + 0.05, 2.7, 0.5, 0, 1, undefined, undefined, 'int.gc.sign_oyster_room'); k.art[k.art.length - 1].text = 'THE CONCOURSE OYSTER ROOM';
    const card = (text: string) => { k.artSlot('notice', cx - 0.52, yL + 1.55, zr + 0.085, 0.36, 0.48, 0, 1, undefined, undefined, 'int.gc.oyster_closed'); k.art[k.art.length - 1].text = text; };
    // open: lamps behind the glass over cafe curtains, the dinner card; shut: dark, brown paper inside the door glass, the CLOSED card
    k.variant('oyster_open', { until: '1974-07-31' }, () => {
      const pane = (a: number, b: number, y0: number, y1: number, z: number) => {
        const m = y0 + (y1 - y0) * 0.42; k.box(a, m, z, b, y1, z + 0.004, tint(M.bulb, '#b07a3c', { e: 0.34 }), { occlude: false }); k.box(a, y0, z, b, m, z + 0.004, tint(M.bulb, '#a8885c', { e: 0.2 }), { occlude: false }); k.box(a, m - 0.012, z, b, m + 0.012, z + 0.007, BRASS, { occlude: false });
      };
      for (const x of [cx - 2.9, cx + 2.9]) { pane(x - 1.0, x + 1.0, yL + 0.95, yL + 2.35, zr + 0.031); for (let q = 0; q < 4; q++) { const lx = x - 0.76 + q * 0.51; k.box(lx - 0.05, yL + 1.98, zr + 0.035, lx + 0.05, yL + 2.1, zr + 0.039, tint(M.bulb, '#ffe2b0', { e: 1.5 }), { occlude: false }); } }
      for (const s of [-1, 1]) pane(cx + s * 0.52 - 0.33, cx + s * 0.52 + 0.33, yL + 1.0, yL + 1.95, zr + 0.0805);
      card('THE CONCOURSE|OYSTER ROOM|DINNER FROM 5');
    });
    k.variant('oyster_shut', { from: '1974-08-01' }, () => {
      for (const s of [-1, 1]) k.box(cx + s * 0.52 - 0.31, yL + 1.02, zr + 0.0805, cx + s * 0.52 + 0.31, yL + 1.72 + s * 0.05, zr + 0.0825, tint(M.paper, '#4a3a26'), { occlude: false });
      card('CLOSED|REOPENING THIS FALL|UNDER NEW MANAGEMENT');
    });
    k.collider({ c: [cx, yL + 1.2, zr + 0.02], h: [A, 1.2, 0.08], yaw: 0 });
    // the end counter: an oak ledge under the east window on brass brackets, two stools, what stands on every oyster counter (the side job The Last Pan Roast is served here)
    { const w0 = cx + 2.05, w1 = cx + 3.75, y = yL + 1.03, zf = zr + 0.44; k.box(w0, y - 0.045, zr + 0.1, w1, y, zf, OAK, { collide: 'cover' }); k.box(w0, y - 0.075, zf - 0.03, w1, y - 0.045, zf, BRASS, { occlude: false });
      for (const x of [w0 + 0.18, w1 - 0.18]) { k.tube([x, y - 0.05, zf - 0.08], [x, y - 0.4, zr + 0.04], 0.014, BRASS, low ? 5 : 8); k.box(x - 0.02, y - 0.44, zr + 0.03, x + 0.02, y - 0.05, zr + 0.05, BRASS, { occlude: false }); }
      for (const [q, x] of [cx + 2.48, cx + 3.3].entries()) { k.at(yL, () => P.stool(k, x, zr + 0.78, tint(M.vinylBrown, '#5a2a1c'), 0.74)); k.slot(`oyster_stool_${q + 1}`, x, yL, zr + 0.78, Math.PI, { pose: 'sit', seat: 0.74, tag: 'eating' }); }
      k.slot('oyster_counterman', cx + 1.5, yL, zr + 0.5, Math.PI / 2);
      const m = cx + 2.89, z = zr + 0.2; k.cyl(m, y, z, 0.05, 0.05, tint(M.enamelWhite, '#ece6d6'), 14, { r1: 0.075 }); k.cyl(m, y + 0.035, z, 0.062, 0.02, tint(M.paper, '#d8b878'), 10, { r1: 0.05 });   // oyster crackers in their bowl
      k.cyl(m - 0.16, y, z, 0.022, 0.09, tint(M.glass, '#b04a2a'), 10); k.cyl(m - 0.16, y + 0.09, z, 0.012, 0.04, tint(M.enamelWhite, '#e8e4d8'), 8); k.box(m + 0.1, y, z - 0.05, m + 0.2, y + 0.13, z + 0.05, tint(M.chrome, '#a8aaa8'), { occlude: false }); k.box(m + 0.115, y + 0.02, z + 0.05, m + 0.185, y + 0.11, z + 0.053, M.paper, { occlude: false }); }
  }
  // light: a bronze and opal lantern under the crown, bare lamps at the crown of each arch, and at every pier enough for a face
  k.asArch(() => { const y = yL + 2.62; k.cyl(cx, y + 0.3, cz, 0.012, YS + RA * 1.19 - y - 0.3, BRONZE, 6, { top: false }); k.cyl(cx, y + 0.24, cz, 0.23, 0.05, BRONZE, 8, { r1: 0.06 }); k.cyl(cx, y, cz, 0.19, 0.24, tint(M.bulb, '#ffe6bd', { e: 1.7 }), 8, { r1: 0.21 }); k.cyl(cx, y - 0.03, cz, 0.21, 0.03, BRONZE, 8); for (let q = 0; q < 8; q++) { const a = (q + 0.5) / 8 * Math.PI * 2; k.tube([cx + Math.cos(a) * 0.2, y, cz + Math.sin(a) * 0.2], [cx + Math.cos(a) * 0.215, y + 0.24, cz + Math.sin(a) * 0.215], 0.008, BRONZE, 3); }
    k.light(cx, y - 0.15, cz, P.TUNGSTEN, 3.4, 'bulb'); });   // (asArch: the validator knows flat ceilings only, not the vault they hang from)
  for (const [nx, nz] of dirs) k.asArch(() => { const x = cx + nx * (C + 0.45), z = cz + nz * (C + 0.45), y = YS + RA; k.cyl(x, y - 0.06, z, 0.05, 0.06, BRONZE, 8); k.cyl(x, y - 0.15, z, 0.035, 0.09, M.bulb, 8, { r1: 0.02 }); k.light(x, y - 0.3, z, P.TUNGSTEN, 1.7, 'bulb'); });
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) k.light(cx + sx * (C - 1.35), yL + 1.9, cz + sz * (C - 1.35), P.TUNGSTEN, 2.2, 'bulb', undefined, undefined, true);   // the lamps coming back off the vault
  // use: litter, gum, a sand urn, a trash basket; dirt up the piers and in the corners
  const R = (() => { let h = 7919; return () => { h = (Math.imul(h, 1103515245) + 12345) >>> 0; return (h >>> 8) / 16777216; }; })();
  for (let q = 0; q < (low ? 10 : 46); q++) k.cyl(cx + (R() - 0.5) * 8.6, yL + 0.0008, cz + (R() - 0.5) * 9, 0.008 + R() * 0.012, 0.0012, tint(M.concrete, '#3d362c'), 6);
  for (let q = 0; q < (low ? 2 : 5); q++) paperLitter(k, cx + (R() - 0.5) * 7, yL + 0.001, cz + (R() - 0.5) * 7);
  if (!low) for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) grime(k, [cx + sx * (C - 0.9), yL + 0.004, cz + sz * (C + 0.05)], [sx * 0.95, 0, 0], [0, 0, -sz * 0.8], [0, 1, 0]);
  k.cyl(cx + A - 1.35, yL, cz - A + 0.5, 0.2, 0.62, tint(M.steel, '#6b675c'), 12, { r1: 0.23, collide: 'cover' }); k.cyl(cx - A + 1.35, yL, cz - A + 0.5, 0.15, 0.55, STONE, 12, { r1: 0.19, collide: 'cover' });
  // the four listening spots, each facing its pier: a and b are one diagonal, c and d the other
  const spot = (sx: number, sz: number): [number, number, number, number] => [cx + sx * (C - 0.52), yL, cz + sz * (C - 0.52), Math.atan2(sx, sz)];
  for (const [n, sx, sz] of [['whisper_a', -1, -1], ['whisper_b', 1, 1], ['whisper_c', 1, -1], ['whisper_d', -1, 1]] as [string, number, number][]) { const [x, y, z, yaw] = spot(sx, sz); k.slot(n, x, y, z, yaw); }
  for (const [x, z, yaw] of [[cx + 1.2, cz + 1.9, 0.4], [cx - 1.5, cz + 0.6, 2.8]]) k.slot('commuter', x, yL, z, yaw, { hours: ['07:00', '19:30'] });
  k.marker('prop', cx, yL, cz, 'the whispering arches');

  // ================================================ the two ramps
  const xf = A + 0.6, xc = 14.5, xt = 29.5, xe = 33.9, zL0 = 15.0, zL1 = 23.8, zH0 = 16.3, zH1 = 22.1, yR = (d: number) => yL + (yC - yL) * Math.min(1, Math.max(0, (d - xf) / (xt - xf))), HC = yC + 3.6;
  for (const e of [1, -1]) {
    const X = (d: number) => cx + e * d, lo = (a: number, b: number): [number, number] => [Math.min(X(a), X(b)), Math.max(X(a), X(b))], tag = e > 0 ? 1 : 0;
    const [l0, l1] = lo(A, xc), [h0, h1] = lo(xc, xe), cl = k.cell(`gc_ramp_low_${tag}`, [l0, yL, zL0, l1, TOP, zL1], -1), ch = k.cell(`gc_ramp_${tag}`, [h0, yL, zH0, h1, HC, Z0], -1);
    k.portalRect(g, cl, X(A), cz - C, X(A), cz + C, yL, YS + RA); k.portalRect(cl, ch, X(xc), zH0, X(xc), zH1, yL, TOP); k.portalRect(main, ch, X(RAMP_DOOR.d0), Z0, X(RAMP_DOOR.d1), Z0, yC, yC + RAMP_DOOR.h);
    const slope = (a: number, b: number, z0: number, z1: number) => {
      const ya = yR(a), yb = yR(b), L = Math.abs(b - a), pitch = Math.atan2(yb - ya, L); k.quad([X(a), ya, z0], [X(b) - X(a), yb - ya, 0], [0, 0, z1 - z0], [0, 1, 0], FLOOR, { tess: 1.5 });
      k.collider({ c: [X((a + b) / 2), (ya + yb) / 2 - 0.1 * Math.cos(pitch), (z0 + z1) / 2], h: [(z1 - z0) / 2, 0.1, Math.hypot(L, yb - ya) / 2 + 0.05], yaw: e * Math.PI / 2, pitch });
    };
    // the lower half, under the ticket offices of 1927: wide, low, lit by tubes
    k.use(cl); outerFace(e, 0); k.floor(X(A), zL0, X(xf), zL1, yL, FLOOR); slope(xf, xc, zL0, zL1); k.ceiling(l0, zL0, l1, zL1, TOP, PLASTER);
    for (const [z, n] of [[zL0, 1], [zL1, -1]]) { wallTo(k, X(A), z, X(xc), z, yL, TOP, ASHLAR, 0, n); }
    wallTo(k, X(xc), zL0, X(xc), zL1, yL, TOP, ASHLAR, -e, 0, [{ s0: zH0 - zL0, s1: zH1 - zL0, y0: yL, y1: TOP }]);
    for (const x of [7.6, 11.4]) for (const z of [cz - 2.4, cz + 2.4]) P.fluorescent(k, X(x), z, TOP, 1.22, 1.35, Math.PI / 2);
    k.light(X(8.4), yL + 2.0, cz, [0.94, 1.0, 0.92], 1.6, 'tube', undefined, undefined, true);   // the tubes' light off the floor, up onto the arch
    { const x = X(8.0), z = zL0 + 0.012, y = yR(8.0);   // the arched bronze grille into the restaurant's kitchen passage (Detroit Publishing photograph)
      k.box(x - 1.1, y + 0.55, zL0, x + 1.1, y + 1.55, z, DARK, { occlude: false }); surface(k, 10, 1, (i, j) => { const a = -Math.PI / 2 + Math.PI * i / 10; return [x + Math.sin(a) * 1.1 * j, y + 1.55 + Math.cos(a) * 0.62 * j, z]; }, [x, y + 1.5, z + 5], DARK);
      for (let q = -5; q <= 5; q++) k.box(x + q * 0.2 - 0.01, y + 0.55, z + 0.01, x + q * 0.2 + 0.01, y + 1.55 + 0.6 * E(q * 0.2 / 1.1), z + 0.03, BRONZE, { occlude: false }); for (const yy of [0.55, 1.05, 1.55]) k.box(x - 1.1, y + yy - 0.015, z + 0.01, x + 1.1, y + yy + 0.015, z + 0.035, BRONZE, { occlude: false }); }
    k.artSlot('sign', X(xc - 0.02), TOP - 0.36, cz - 0.2, 2.4, 0.42, -e, 0, undefined, undefined, 'int.gc.ramp_up'); k.art[k.art.length - 1].text = 'MAIN CONCOURSE';
    // the upper half, open above, and the landing into the Main Concourse beside the ticket windows
    k.use(ch); slope(xc, xt, zH0, zH1); k.floor(X(xt), zH0, X(xe), zH1, yC, FLOOR); k.ceiling(h0, zH0, h1, zH1, HC, PLASTER);
    const dA = RAMP_DOOR.d0, dB = RAMP_DOOR.d1, NZ = Z0 - 0.02;
    wallTo(k, X(xc), zH0, X(xe), zH0, yL, HC, ASHLAR, 0, 1); wallTo(k, X(xc), zH1, X(xe), zH1, yL, HC, ASHLAR, 0, -1, [{ s0: dA - xc, s1: dB - xc, y0: yC, y1: yC + RAMP_DOOR.h }]);
    wallTo(k, X(xe), zH0, X(xe), zH1, yC, HC, ASHLAR, -e, 0); wallTo(k, X(xc), zH0, X(xc), zH1, TOP, HC, ASHLAR, e, 0);
    k.floor(X(dA), zH1, X(dB), NZ, yC, FLOOR); k.ceiling(X(dA), zH1, X(dB), NZ, yC + RAMP_DOOR.h, PLASTER); wallTo(k, X(dA), zH1, X(dA), NZ, yC, yC + RAMP_DOOR.h, STONE, e, 0); wallTo(k, X(dB), zH1, X(dB), NZ, yC, yC + RAMP_DOOR.h, STONE, -e, 0);
    for (const x of [18.5, 24.0, 30.8]) P.globeLight(k, X(x), cz - 0.2, HC, 2.0);
    // brass rails down both walls, in and out of the covered half
    for (const [a, b, z0, z1] of [[xf, xc, zL0, zL1], [xc, xt, zH0, zH1]]) for (const [z, n] of [[z0, 1], [z1, -1]]) { k.tube([X(a), yR(a) + 0.88, z + n * 0.07], [X(b), yR(b) + 0.88, z + n * 0.07], 0.022, BRASS, low ? 5 : 8); if (!low) for (let x = a + 0.8; x < b; x += 2.4) k.tube([X(x), yR(x) + 0.88, z + n * 0.07], [X(x), yR(x) + 0.83, z], 0.01, BRASS, 4); }
    if (!low) for (const [a, b, z, n] of [[xf, xc, zL0, 1], [xf, xc, zL1, -1], [xc, xt, zH0, 1], [xc, xt, zH1, -1]]) grime(k, [X(a), yR(a) + 0.004, z + n * 0.7], [X(b) - X(a), yR(b) - yR(a), 0], [0, 0, -n * 0.68], [0, 1, 0]);
  }

  // ================================================ the lower concourse: a low hall of columns, suburban track gates
  { const x0 = cx - 24, x1 = cx + 24, z0 = cz + A, z1 = 50, y1 = yL + 3.9, WT = tint(M.subway, '#c3b698'), c = k.cell('interior.grand_central_lower', [x0, yL, z0, x1, y1, z1], -1); k.unitOf(c, 'interior.grand_central_lower'); k.fillOf(c, 0.5); k.use(c); outerFace(0, 1);
    k.tess = low ? 4 : 2.2; k.portalRect(g, c, cx - C, z0, cx + C, z0, yL, YS + RA);
    k.floor(x0, z0, x1, z1, yL, tint(M.terrazzo, '#9b8f7b', { p: 1, wear: 0.6 })); k.ceiling(x0, z0, x1, z1, y1, tint(M.ceilingPlaster, '#b5aa92', { wear: 0.8 }));
    const gates = Array.from({ length: 7 }, (_, i) => cx - 18 + i * 6), lx = f.stairX + (f.stairX < cx ? 7 : -7), lxIn = Math.abs(lx - cx) < 22;
    for (const [a, b] of [[x0, cx - A], [cx + A, x1]]) wallTo(k, a, z0, b, z0, yL, y1, WT, 0, 1); wallTo(k, cx - A, z0, cx + A, z0, TOP, y1, WT, 0, 1);
    wallTo(k, x0, z1, x1, z1, yL, y1, WT, 0, -1, gates.map((x) => ({ s0: x - x0 - 1.1, s1: x - x0 + 1.1, y0: yL, y1: yL + 2.6, depth: 0.4 })));
    // the way on: the shuttle passage east, the Lexington passage west (both gated), and the corridor to the stair's foot
    const E0 = f.stairX < cx ? x0 : x1, en = f.stairX < cx ? 1 : -1, cor: [number, number] = [44.5, 48.5];
    for (const [x, n] of [[x0, 1], [x1, -1]]) { const st = x === E0; wallTo(k, x, z0, x, z1, yL, y1, WT, n, 0, [{ s0: 32 - z0, s1: 36 - z0, y0: yL, y1: yL + 2.8, depth: st ? 0.5 : 0.5 }, ...(st ? [{ s0: cor[0] - z0, s1: cor[1] - z0, y0: yL, y1: yL + 2.9 }] : [])]);
      k.box(Math.min(x, x - n * 0.45), yL, 32, Math.max(x, x - n * 0.45), yL + 2.8, 36, tint(M.steel, '#4e4e47'), { collide: true, occlude: false }); for (let q = 0; q < (low ? 8 : 20); q++) k.box(x - n * 0.05 - 0.01, yL + 0.1 + q * (low ? 0.34 : 0.135), 32, x - n * 0.05 + 0.02, yL + 0.13 + q * (low ? 0.34 : 0.135), 36, tint(M.steel, '#33332e'), { occlude: false });
      k.artSlot('sign', x + n * 0.03, yL + 3.2, 34, 3.4, 0.42, n, 0, undefined, undefined, 'int.gc.lower_way'); k.art[k.art.length - 1].text = st ? 'LEXINGTON AVE SUBWAY' : 'SHUTTLE TO TIMES SQUARE'; }
    gates.forEach((x, i) => { k.box(x - 1.1, yL, z1 + 0.4, x + 1.1, yL + 2.6, z1 + 0.44, DARK, { collide: true, occlude: false }); for (let q = 0; q <= (low ? 5 : 11); q++) k.box(x - 1.08 + q * 2.16 / (low ? 5 : 11) - 0.012, yL, z1 + 0.2, x - 1.08 + q * 2.16 / (low ? 5 : 11) + 0.012, yL + 2.5, z1 + 0.225, BRONZE, { occlude: false }); k.collider({ c: [x, yL + 1.3, z1 + 0.2], h: [1.1, 1.3, 0.05], yaw: 0 });
      k.box(x - 0.8, yL + 2.75, z1 - 0.06, x + 0.8, yL + 3.3, z1, DARK, { occlude: false }); k.artSlot('sign', x, yL + 3.02, z1 - 0.07, 1.4, 0.42, 0, -1, undefined, undefined, 'int.gc.gate_plate_blank'); k.art[k.art.length - 1].text = `TRACK ${102 + i * 2}`; });
    for (const x of [-18, -9, 9, 18]) for (const z of [31, 40]) { k.bbox(cx + x, yL + 1.95, z, 0.38, 1.95, 0.38, 0, WT, 0.03, { collide: true }); k.box(cx + x - 0.44, yL, z - 0.44, cx + x + 0.44, yL + 0.3, z + 0.44, tint(M.marble, '#6d6252'), { occlude: false }); k.box(cx + x - 0.46, y1 - 0.22, z - 0.46, cx + x + 0.46, y1, z + 0.46, tint(M.marble, '#b9ab93'), { occlude: false }); }
    for (const z of [31, 40]) k.box(x0, y1 - 0.34, z - 0.24, x1, y1, z + 0.24, tint(M.ceilingPlaster, '#a99e87'), { occlude: false });   // girders over the columns
    for (const x of [-18, -9, 0, 9, 18]) { k.box(cx + x - 0.2, y1 - 0.26, z0, cx + x + 0.2, y1, z1, tint(M.ceilingPlaster, '#a99e87'), { occlude: false }); }
    for (const x of [-20, -13.5, -4.5, 4.5, 13.5, 20]) for (const z of [28, 35.5, 45]) P.fluorescent(k, cx + x, z, y1, 1.22, 3.1, 0);
    for (const [a, b] of [[x0, cx - A], [cx + A, x1]]) { k.box(a, yL, z0, b, yL + 0.24, z0 + 0.03, tint(M.marble, '#5d5447'), { occlude: false }); k.box(a, yL + 2.35, z0, b, yL + 2.43, z0 + 0.025, tint(M.subway, '#5f6f5a'), { occlude: false }); }
    k.box(x0, yL + 2.35 + 0.35, z1 - 0.025, x1, yL + 2.43 + 0.35, z1, tint(M.subway, '#5f6f5a'), { occlude: false });   // green tile courses
    for (const [x, i] of [[-21.5, 0], [-9.6, 1], [-7.4, 2], [7.2, 3], [9.4, 4], [21.3, 5]]) { k.box(cx + x - 0.44, yL + 0.95, z0, cx + x + 0.44, yL + 2.25, z0 + 0.03, tint(M.steel, '#4a4a44'), { occlude: false }); k.artSlot('poster', cx + x, yL + 1.6, z0 + 0.032, 0.78, 1.2, 0, 1); void i; }
    for (const x of [-15, -9, -3, 3, 9, 15]) { k.box(cx + x - 0.36, yL + 0.95, z1 - 0.03, cx + x + 0.36, yL + 2.05, z1, tint(M.steel, '#4a4a44'), { occlude: false }); k.artSlot(x % 2 ? 'poster' : 'notice', cx + x, yL + 1.5, z1 - 0.032, 0.64, 1.0, 0, -1); }
    k.at(yL, () => P.cigaretteMachine(k, { x: cx - 21, z: z1 - 0.45, yaw: 0 }));
    for (const [x, z] of [[-8.3, 40], [9.7, 31], [18.7, 40]]) k.cyl(cx + x, yL, z, 0.2, 0.72, tint(M.steel, '#6b675c'), 12, { r1: 0.23, collide: 'cover' });
    for (let q = 0; q < (low ? 14 : 60); q++) k.cyl(cx + (R() - 0.5) * 46, yL + 0.0008, z0 + 1 + R() * 24, 0.01 + R() * 0.014, 0.0012, tint(M.concrete, '#3d362c'), 6);
    for (const x of gates) k.floor(x - 1.1, z1, x + 1.1, z1 + 0.4, yL, FLOOR);
    // coin lockers, benches, a shoeshine stand, phones' worth of notices, urns
    for (const x of [cx - 15, cx + 12]) { for (let q = 0; q < 6; q++) for (let r = 0; r < 4; r++) { k.box(x + q * 0.42, yL + 0.1 + r * 0.45, z0 + 0.02, x + q * 0.42 + 0.4, yL + 0.52 + r * 0.45, z0 + 0.5, tint(M.steel, '#6d7168'), { occlude: false, faces: 63 & ~16 }); if (!low) k.cyl(x + q * 0.42 + 0.33, yL + 0.3 + r * 0.45, z0 + 0.5, 0.018, 0.02, BRASS, 6); } k.collider({ c: [x + 1.26, yL + 0.95, z0 + 0.26], h: [1.27, 0.95, 0.25], yaw: 0 }); k.artSlot('notice', x + 1.26, yL + 2.05, z0 + 0.02, 0.4, 0.26, 0, 1, undefined, undefined, 'int.gc.locker_plate'); k.marker('stash', x + 0.8, yL, z0 + 0.95, 'lower-level coin locker'); }
    k.at(yL, () => { for (const x of [-13.5, 0, 13.5]) for (const z of [35.2]) { P.bench(k, { x: cx + x - 1.2, z, yaw: 0 }, 2.4, tint(M.wood, '#5a4028')); k.benchSlots('commuter', { x: cx + x - 1.2, z, yaw: 0 }, 2.4, { hours: ['06:30', '22:00'] }); } });
    { const x = cx + 18, z = 47.6; k.box(x - 1.1, yL, z - 0.5, x + 1.1, yL + 0.4, z + 0.5, tint(M.woodDark, '#4a3220'), { collide: 'cover' }); for (const d of [-0.55, 0.55]) k.at(yL + 0.4, () => P.barberChair(k, { x: x + d, z: z + 0.05, yaw: 0 })); k.slot('shoeshine', x, yL, z - 0.95, 0, { hours: ['06:30', '19:00'] }); k.marker('service', x, yL, z - 1.3, 'shoeshine'); }
    for (let q = 0; q < (low ? 3 : 8); q++) paperLitter(k, cx + (R() - 0.5) * 40, yL + 0.001, z0 + 2 + R() * 22);
    for (let q = 0; q < (low ? 8 : 16); q++) k.slot('commuter', cx + (R() - 0.5) * 40, yL, z0 + 3 + R() * 18, R() * 6.28, { hours: q % 2 ? ['07:30', '09:30'] : ['16:30', '18:30'] });
    k.patrol('gc_lower_cop', [['arches', cx, z0 + 3], ['west gates', cx - 16, 46], ['east gates', cx + 16, 46]]); k.marker('prop', cx, yL, 37, 'the lower concourse');
    // the corridor to the foot of the stair under the east balcony
    const zc = f.landZ, cc = k.cell('gc_lower_corridor', [Math.min(lx - en * 2, E0), yL, cor[0], Math.max(lx - en * 2, E0), yL + 3.0, cor[1]], -1), cd = k.cell('gc_lower_corridor_north', [lx - 2, yL, cor[1], lx + 2, yL + 3.0, zc], -1); k.portalRect(c, cc, E0, cor[0], E0, cor[1], yL, yL + 2.9); k.portalRect(cc, cd, lx - 2, cor[1], lx + 2, cor[1], yL, yL + 3.0); k.portalRect(cd, f.landing, lx - 2, zc, lx + 2, zc, yL, yL + 2.9); k.use(cc); void lxIn;
    const cy = yL + 3.0, far = lx - en * 2, near = lx + en * 2; k.floor(Math.min(far, E0), cor[0], Math.max(far, E0), cor[1], yL, FLOOR); k.ceiling(Math.min(far, E0), cor[0], Math.max(far, E0), cor[1], cy, PLASTER);
    wallTo(k, far, cor[0], E0, cor[0], yL, cy, WT, 0, 1); wallTo(k, far, cor[0], far, cor[1], yL, cy, WT, en, 0); if (Math.abs(E0 - near) > 0.05) wallTo(k, near, cor[1], E0, cor[1], yL, cy, WT, 0, -1); P.fluorescent(k, lx, 46.5, cy, 1.22, 1.9, 0);
    k.use(cd); k.floor(lx - 2, cor[1], lx + 2, zc, yL, FLOOR); k.ceiling(lx - 2, cor[1], lx + 2, zc, cy, PLASTER); wallTo(k, far, cor[1], far, zc, yL, cy, WT, en, 0); wallTo(k, near, cor[1], near, zc, yL, cy, WT, -en, 0);
    for (const z of [52, 57.5, 63]) P.fluorescent(k, lx, z, cy, 1.22, 1.9, Math.PI / 2); }
  k.tess = tess0; k.use(main);
}
/** x range of the landing's opening onto the corridor */
export const corridorX = (stairX: number, cx: number): [number, number] => { const x = stairX + (stairX < cx ? 7 : -7); return [x - 2, x + 2]; };
