/**
 * Penn Station art pass (v2, 3 Dec; GTA VI density bar): the v1 shell read as an empty terrazzo plain. This pass dresses
 * what a player sees walking the station: the clad columns carry backlit ad boxes, fire extinguishers and hung blade signs;
 * litter drifts to the walls and gathers under the benches; the waiting rows get luggage and the sleepers their cardboard and
 * bags; a newsstand kiosk stands on the concourse; benches face the track gates; the 7th Ave passage gets poster frames,
 * trash cans, a grime band at the wall foot and two sleepers' alcoves; the IND platform and mezzanine get trash cans,
 * newspapers and litter. Counts halve on Low (phone budget).
 */
import { M, tint, Pat, type Mat } from '../../kit/materials';
import type { Kit } from '../../kit/Kit';
import * as P from '../../kit/props';
import * as G from '../../kit/propsGap';
import * as D from '../../kit/dress';
import * as S from '../../kit/sets';
import { W } from '../../kit/wear';
import * as CV from '../../kit/civic';

const lowN = (k: Kit, n: number) => (k.low ? Math.max(1, Math.round(n * 0.5)) : n);
const GUM = tint(M.black, '#3a3630');
const COVERS = ['#c83a2a', '#e8c040', '#2a5a9a', '#e8e0d0', '#3a8a5a', '#d86a2a', '#8a3a8a', '#1a1a1a'];
const BAGS = ['#8a5a3a', '#3a3a3a', '#6a2a2a', '#2a3a5a', '#7a6a4a'];

export interface PennGeom {
  yC: number; HC: number; mx0: number; mx1: number; mz0: number; mz1: number; bx: number; bz: number;
  main: number; p1: number; plat: number; mez: number; ent: number;
  pass: { x0: number; x1: number }; pz0: number; pzS: number; pzS1: number; pz1: number; yU: number;
  yp: number; px0: number; px1: number; isl0: number; isl1: number;
  mezBox: [number, number, number, number];   // x0, z0, x1, z1 of the IND mezzanine
  vest: [number, number, number, number];     // the 8th Ave vestibule floor at y 0
  island: [number, number, number, number];   // the concourse retail island (x0, z0, x1, z1)
}

/** Litter at a density per square metre (drifts at the walls, sparse in the walked middle). */
function litterAt(k: Kit, x0: number, z0: number, x1: number, z1: number, y: number, dens: number) {
  D.litter(k, x0, z0, x1, z1, y, Math.max(1, Math.round((x1 - x0) * (z1 - z0) * dens * (k.low ? 0.5 : 1))));   // Low: half the litter (the station is vast)
}
/** Newspaper litter at real scale (oversight: "flat white sheets"): a folded tabloid with its crease lifted, or a crumpled ball. */
export function paperLitter(k: Kit, x: number, y: number, z: number) {
  const yaw = k.wr.range(0, 3.1);
  if (k.wr.chance(0.55)) { for (const sd of [-1, 1]) k.obox(x + Math.cos(yaw) * sd * 0.07, y + 0.006 + (sd > 0 ? 0.012 : 0), z - Math.sin(yaw) * sd * 0.07, 0.07, 0.003, 0.1, yaw, tint(M.newsprint, sd > 0 ? '#d8d2c0' : '#c8c0aa')); }
  else { for (let q = 0; q < 3; q++) k.obox(x + k.wr.range(-0.02, 0.02), y + 0.02 + q * 0.012, z + k.wr.range(-0.02, 0.02), 0.035, 0.022, 0.03, yaw + q, tint(M.newsprint, q % 2 ? '#d0c8b4' : '#b8b09c')); }
}
function newspapers(k: Kit, x0: number, z0: number, x1: number, z1: number, y: number, n: number) {
  for (let q = 0; q < lowN(k, n); q++) paperLitter(k, k.wr.range(x0, x1), y, k.wr.range(z0, z1));
}
/** Grime on tile (oversight: "reads too clean"): a dirt band at the floor and water streaks down from the ceiling, on an axis-aligned wall. */
export function wallGrime(k: Kit, ax: number, az: number, bx: number, bz: number, nx: number, nz: number, y0: number, y1: number, n: number) {
  const L = Math.hypot(bx - ax, bz - az), ux = (bx - ax) / L, uz = (bz - az) / L, d = 0.004, DIRT = tint(M.concrete, '#5a554a'), WATER = tint(M.concrete, '#948a76');
  const slab = (s0: number, s1: number, ya: number, yb: number, off: number, m: Mat) => { const p0x = ax + ux * s0 + nx * off, p0z = az + uz * s0 + nz * off, p1x = ax + ux * s1 + nx * (off + 0.002), p1z = az + uz * s1 + nz * (off + 0.002); k.box(Math.min(p0x, p1x), ya, Math.min(p0z, p1z), Math.max(p0x, p1x), yb, Math.max(p0z, p1z), m, { occlude: false }); };
  slab(0, L, y0, y0 + 0.22, d, DIRT);
  for (let q = 0; q < lowN(k, n); q++) { const s = k.wr.range(0.2, L - 0.3), w = k.wr.range(0.02, 0.09), h = k.wr.range(0.4, Math.min(1.8, y1 - y0 - 0.3)); slab(s, s + w, y1 - h, y1 - 0.02, d + 0.001, WATER); }
}
/** A worn walking lane on a floor (glass-pass shader decal, no hard edges): from (ax,az) to (bx,bz), w wide, at floor y. */
let laneY = 0.0012;
export function wornLane(k: Kit, ax: number, az: number, bx: number, bz: number, w: number, y: number) {
  const dx = bx - ax, dz = bz - az, L = Math.hypot(dx, dz); if (L < 0.1) return;
  const px = (-dz / L) * w, pz = (dx / L) * w;
  k.quad([ax - px / 2, y + laneY, az - pz / 2], [dx, 0, dz], [px, 0, pz], [0, 1, 0], { c: [1, 1, 1], pat: Pat.Wear, p: w / 2, wear: 0, e: L } as Mat, { glass: true, tess: 99, uv0: [0, -w / 2] });
  laneY = laneY > 0.004 ? 0.0012 : laneY + 0.0004;
}
/** A standing suitcase or a duffel beside a bench (floor y 0 inside k.at). */
function luggage(k: Kit, x: number, z: number) {
  const m = tint(M.fabricBrown, k.wr.pick(BAGS));
  if (k.wr.chance(0.6)) { G.bb(k, { x, z, yaw: k.wr.range(-0.3, 0.3) }, -0.23, 0, -0.1, 0.23, 0.62, 0.1, m, 0.02); k.box(x - 0.06, 0.62, z - 0.015, x + 0.06, 0.66, z + 0.015, M.black, { occlude: false }); }
  else { k.tube([x - 0.28, 0.14, z], [x + 0.28, 0.14, z], 0.14, m, 8); k.box(x - 0.12, 0.27, z - 0.01, x + 0.12, 0.29, z + 0.01, M.black, { occlude: false }); }
}
/** A sleeper's things on the floor in front of a bench or against a wall: flattened cardboard, two shopping bags, a bottle. */
function sleeperKit(k: Kit, x: number, z: number, along: 'x' | 'z') {
  const [hx, hz] = along === 'x' ? [0.55, 0.35] : [0.35, 0.55];
  k.box(x - hx, 0.001, z - hz, x + hx, 0.011, z + hz, W.cardboard, { occlude: false });
  for (let q = 0; q < 2; q++) { const ox = along === 'x' ? -0.4 + q * 0.3 : 0, oz = along === 'x' ? 0 : -0.4 + q * 0.3; G.bb(k, { x: x + ox, z: z + oz, yaw: k.wr.range(0, 1) }, -0.14, 0.011, -0.08, 0.14, 0.36, 0.08, tint(M.paper, q ? '#b89a6a' : '#e8e0d0'), 0.01); }
  k.cyl(x + (along === 'x' ? 0.42 : 0.12), 0.011, z + (along === 'x' ? 0.12 : 0.42), 0.04, 0.24, tint(M.paper, '#8a6a46'), 8);   // a bottle in a paper bag
  G.bb(k, { x: x - (along === 'x' ? 0.3 : 0.05), z: z + (along === 'x' ? 0.05 : -0.3), yaw: 0.3 }, -0.3, 0.011, -0.22, 0.3, 0.2, 0.22, tint(M.fabricRust, '#4a4a3a'), 0.06);   // the blanket bundle
}

export function dressPenn(k: Kit, g: PennGeom) {
  const { yC, HC, mx0, mx1, mz0, mz1, bx, bz } = g, r = k.wr;
  // ------------------------------------------------ concourse
  k.use(g.main);
  const [ix0, iz0, ix1, iz1] = g.island;
  let ci = 0;
  for (let x = mx0 + 7, i = 0; x < mx1 - 3; x += 8, i++) for (let z = mz0 + 9, j = 0; z < mz1 - 4; z += 9, j++) {
    if (x > ix0 - 0.5 && x < ix1 + 0.5 && z > iz0 - 0.5 && z < iz1 + 0.5) continue;   // inside the retail island
    const t = (i + j) % 3, h = 0.32; ci++;
    if (t === 0) {
      // a backlit ad box on the face toward the ticket windows: steel frame, a glowing panel edge, the poster
      const fz = z - h;
      k.box(x - 0.44, yC + 0.95, fz - 0.06, x + 0.44, yC + 2.35, fz, tint(M.steel, '#2a2a28'), { occlude: false });
      k.box(x - 0.41, yC + 0.98, fz - 0.064, x + 0.41, yC + 2.32, fz - 0.06, tint(M.bulb, '#f4eedc', { e: 0.55 }), { occlude: false });
      k.artSlot('poster', x, yC + 1.65, fz - 0.066, 0.72, 1.22, 0, -1, undefined, r.pick(S.AMBIENT));
    } else if (t === 1) {
      // a fire extinguisher on its bracket and the red FIRE plate above it
      const fx = x + h;
      k.box(fx, yC + 1.33, z - 0.05, fx + 0.04, yC + 1.4, z + 0.05, M.steel, { occlude: false });
      k.cyl(fx + 0.11, yC + 0.85, z, 0.075, 0.52, tint(M.paintRed, '#b01a12'), 10);
      k.cyl(fx + 0.11, yC + 1.37, z, 0.028, 0.07, M.black, 6);
      k.box(fx, yC + 1.6, z - 0.12, fx + 0.012, yC + 1.84, z + 0.12, tint(M.paintRed, '#c82a1a'), { occlude: false });
    } else {
      // a blade direction sign hung from the ceiling beside the column, lettered both faces
      const sx = x + 1.7;
      k.box(sx - 0.9, yC + 2.5, z - 0.03, sx + 0.9, yC + 2.9, z + 0.03, tint(M.black, '#121212'), { occlude: false });
      for (const dx of [-0.7, 0.7]) k.tube([sx + dx, yC + 2.9, z], [sx + dx, yC + HC, z], 0.008, M.steel, 4);
      for (const nz of [-1, 1]) k.artSlot('sign', sx, yC + 2.7, z + nz * 0.034, 1.7, 0.34, 0, nz, undefined, undefined, nz < 0 ? 'int.penn_wayfinding' : 'int.penn_7th_ave_exit');
    }
    // gum and butts around the base, where people wait
    for (let q = 0; q < lowN(k, 5); q++) { const a = r.range(0, 6.28), d = r.range(0.45, 1.0); k.cyl(x + Math.cos(a) * d, yC + 0.001, z + Math.sin(a) * d, 0.012, 0.002, GUM, 5); }
    if (ci % 2 === 0) litterAt(k, x - 0.9, z - 0.9, x + 0.9, z + 0.9, yC, 1.2);
  }
  // litter drifts to the walls and the gates; the walked middle stays sparse
  litterAt(k, mx0 + 0.6, mz0 + 1.3, mx1 - 0.6, mz0 + 3.2, yC, 0.14);        // in front of the ticket windows
  litterAt(k, mx0 + 0.6, mz0 + 3.2, mx0 + 1.9, mz1 - 1.4, yC, 0.12);       // along the lockers
  litterAt(k, mx1 - 1.9, mz0 + 3.2, mx1 - 0.6, mz1 - 1.4, yC, 0.12);       // along the payphones and the hot-dog counter
  litterAt(k, mx0 + 1.5, mz1 - 6.5, mx1 - 1.5, mz1 - 5.2, yC, 0.12);       // in front of the track gates
  litterAt(k, mx0 + 2.5, mz0 + 4, mx1 - 2.5, mz1 - 7, yC, 0.02);
  newspapers(k, mx0 + 2, mz0 + 3, mx1 - 2, mz1 - 6, yC, 14);
  // the waiting rows: luggage beside some benches, papers and litter under them, the sleepers' things
  k.at(yC, () => {
    for (let row = 0; row < 3; row++) for (const sx of [-1, 1]) if (r.chance(0.55)) luggage(k, bx + sx * 3.0 + sx * 1.85, bz + 3.0 + row * 2.2 + r.range(-0.2, 0.2));
    sleeperKit(k, bx + 3.0, bz + 5.2 - 0.75, 'x');
    sleeperKit(k, bx - 3.0, bz + 7.4 - 0.75, 'x');
  });
  litterAt(k, bx - 5, bz + 2.2, bx + 5, bz + 8.6, yC, 0.16);
  // concrete planters at the ends of the waiting rows, a fern in each (CC0 scanned crown on Medium+, procedural on Low)
  k.at(yC, () => { for (const sx of [-6, 6]) for (const dz of [3.0, 7.4]) { const px = bx + sx, pz = bz + dz; k.box(px - 0.6, 0, pz - 0.6, px + 0.6, 0.5, pz + 0.6, tint(M.concrete, '#8a847a'), { collide: 'cover' }); k.box(px - 0.66, 0.5, pz - 0.66, px + 0.66, 0.56, pz + 0.66, tint(M.concrete, '#9a948a'), { occlude: false }); CV.pottedPalm(k, px, pz, tint(M.concrete, '#6a645a'), 1.7); } });
  for (let q = 0; q < lowN(k, 3); q++) { const sx = k.wr.pick([-1, 1]), row = k.wr.int(0, 2); paperLitter(k, bx + sx * 3.0 + k.wr.range(0.3, 2.9), yC + 0.47, bz + 3.0 + row * 2.2 + k.wr.range(-0.08, 0.08)); }   // on the bench seats (random spots floated off them)
  // benches facing the track gates, between the stair heads (people wait for the track call here)
  k.at(yC, () => {
    for (const cx of [mx0 + 11, mx0 + 19]) for (let row = 0; row < 2; row++) {   // clear of the column row at mz1 - 9
      const z = mz1 - 9.2 - row * 2.2; P.bench(k, { x: cx, z, yaw: Math.PI }, 3.0, tint(M.wood, '#6a5038'));
      if (r.chance(0.6)) luggage(k, cx + r.pick([-1.75, 1.75]), z);
    }
  });
  litterAt(k, mx0 + 9, mz1 - 12.5, mx0 + 21, mz1 - 8.6, yC, 0.12);
  // a newsstand kiosk on the concourse floor: green stall, papers stacked on the counter, magazine racks on both ends,
  // a canopy with its sign, a tube light under it
  const nx = mx0 + 11, nz = mz0 + 13.5;
  k.at(yC, () => {
    G.bb(k, { x: nx, z: nz, yaw: 0 }, -1.2, 0, -0.8, 1.2, 1.0, 0.8, tint(M.paintDarkGreen, '#2e4a36'), 0.02, { collide: 'cover' });
    for (let q = 0; q < 6; q++) G.bb(k, { x: nx - 1.0 + q * 0.4, z: nz - 0.55, yaw: r.range(-0.1, 0.1) }, -0.17, 1.0, -0.12, 0.17, 1.0 + r.range(0.04, 0.14), 0.12, M.newsprint, 0.003);
    for (const sx of [-1, 1]) {
      const fx = nx + sx * 1.2;
      k.box(Math.min(fx, fx + sx * 0.3), 0, nz - 0.75, Math.max(fx, fx + sx * 0.3), 1.6, nz + 0.75, tint(M.paintDarkGreen, '#24382a'), { collide: 'cover' });
      for (let row = 0; row < 5; row++) for (let q = 0; q < lowN(k, 5); q++) { const ox = fx + sx * 0.3, z0 = nz - 0.7 + q * 0.28; k.box(Math.min(ox, ox + sx * 0.015), 0.2 + row * 0.27, z0, Math.max(ox, ox + sx * 0.015), 0.44 + row * 0.27, z0 + 0.22, tint(M.paper, r.pick(COVERS)), { occlude: false }); }
    }
    for (const [cx, cz] of [[-1.15, -0.75], [1.15, -0.75], [-1.15, 0.75], [1.15, 0.75]]) k.tube([nx + cx, 1.0, nz + cz], [nx + cx, 2.35, nz + cz], 0.02, tint(M.paintDarkGreen, '#1e2e22'), 5);
    k.box(nx - 1.6, 2.35, nz - 1.1, nx + 1.6, 2.47, nz + 1.1, tint(M.paintDarkGreen, '#24382a'), { occlude: false });
  });
  k.artSlot('sign', nx, yC + 2.62, nz - 1.11, 2.8, 0.3, 0, -1, undefined, 'brand.ny_tomes');
  k.light(nx, yC + 2.25, nz - 0.5, [1.0, 0.9, 0.7], 1.5, 'tube');   // v4: a focal point among the dead troffer runs
  k.slot('counterman', nx, yC, nz + 0.2, Math.PI, { booth: true }); k.marker('shop', nx, yC, nz - 1.6, 'concourse newsstand', { yaw: 0, shop: 'shop.penn_concourse_news' });
  litterAt(k, nx - 2.2, nz - 2.2, nx + 2.2, nz + 2.2, yC, 0.3);

  // ------------------------------------------------ the 7th Ave passage
  k.use(g.p1);
  const { pass, pz0, pzS, pzS1, pz1, yU } = g;
  // a grime band where the floor meets the tile, both walls, both levels
  for (const [z0, z1, y] of [[pz0, pzS, yC], [pzS1, pz1, yU]] as [number, number, number][]) for (const [wx, sg] of [[pass.x0, 1], [pass.x1, -1]] as [number, number][])
    k.box(Math.min(wx, wx + sg * 0.012), y, z0, Math.max(wx, wx + sg * 0.012), y + 0.14, z1, tint(M.concrete, '#4a463e'), { occlude: false });
  for (let z = pz0 + 10.5, n = 0; z < pz1 - 4; z += 9, n++) {
    if (z > pzS - 3 && z < pzS1 + 3) continue;
    const y = z < pzS ? yC : yU;
    // a lit poster frame on alternating walls, between the shopfronts
    const wx = n % 2 ? pass.x0 : pass.x1, sg = n % 2 ? 1 : -1;
    k.box(Math.min(wx, wx + sg * 0.05), y + 0.95, z - 0.62, Math.max(wx, wx + sg * 0.05), y + 2.25, z + 0.62, tint(M.steel, '#2a2a28'), { occlude: false });
    k.box(Math.min(wx + sg * 0.05, wx + sg * 0.054), y + 0.98, z - 0.59, Math.max(wx + sg * 0.05, wx + sg * 0.054), y + 2.22, z + 0.59, tint(M.bulb, '#f4eedc', { e: 0.5 }), { occlude: false });
    k.artSlot('poster', wx + sg * 0.056, y + 1.6, z, 1.05, 1.15, sg, 0, undefined, r.pick(S.AMBIENT));
    if (n % 2 === 0) k.at(y, () => P.trashCan(k, (n % 4 ? pass.x0 + 0.3 : pass.x1 - 0.3), z + 2.4));
    litterAt(k, pass.x0 + 0.2, z - 4.5, pass.x0 + 1.2, z + 4.5, y, 0.18);
    litterAt(k, pass.x1 - 1.2, z - 4.5, pass.x1 - 0.2, z + 4.5, y, 0.18);
    litterAt(k, pass.x0 + 1.2, z - 4.5, pass.x1 - 1.2, z + 4.5, y, 0.03);
    if (n % 3 === 1) newspapers(k, pass.x0 + 1, z - 4, pass.x1 - 1, z + 4, y, 2);
  }
  // two sleepers' alcoves against the wall (one each level)
  for (const [z, y] of [[pz0 + 40, yC], [pzS1 + 12, yU]] as [number, number][]) { k.at(y, () => sleeperKit(k, pass.x0 + 0.45, z, 'z')); k.slot('sleeper', pass.x0 + 0.5, y + 0.05, z, Math.PI / 2, { pose: 'lie' }); }

  // ------------------------------------------------ the IND platform and mezzanine
  k.use(g.plat);
  const { yp, px0, px1, isl0, isl1 } = g, sxm = (isl0 + isl1) / 2;
  k.at(yp, () => { for (let x = px0 + 12; x < px1 - 4; x += 12) P.trashCan(k, x, sxm + 0.9); });
  litterAt(k, px0 + 1, isl0 + 0.35, px1 - 1, isl0 + 1.2, yp, 0.12);
  litterAt(k, px0 + 1, isl1 - 1.2, px1 - 1, isl1 - 0.35, yp, 0.12);
  litterAt(k, px0 + 1, isl0 + 1.2, px1 - 1, isl1 - 1.2, yp, 0.04);
  newspapers(k, px0 + 2, isl0 + 0.6, px1 - 2, isl1 - 0.6, yp, 6);
  k.at(yp, () => sleeperKit(k, px0 + 5.5, sxm + 1.2, 'x'));
  k.use(g.mez);
  const [mx0b, mz0b, mx1b, mz1b] = g.mezBox;
  litterAt(k, mx0b + 0.3, mz0b + 0.3, mx1b - 0.3, mz1b - 0.3, yC, 0.05);
  litterAt(k, mx0b + 0.2, mz0b + 0.2, mx0b + 1.0, mz1b - 0.2, yC, 0.2);
  k.at(yC, () => { P.trashCan(k, mx1b - 0.4, mz1b - 1.4); P.trashCan(k, mx0b + 0.4, mz0b + 2.0); });
  newspapers(k, mx0b + 1, mz0b + 1, mx1b - 1, mz1b - 1, yC, 3);

  // ------------------------------------------------ the 8th Ave vestibule: a rubber mat inside the doors, litter
  k.use(g.ent);
  const [vx0, vz0, vx1, vz1] = g.vest;
  k.box(vx0, 0.001, vz0 + 0.1, vx1, 0.014, vz0 + 1.3, tint(M.black, '#2a2826') as Mat, { occlude: false });   // the doors' width
  litterAt(k, vx0 + 0.2, vz0 + 0.2, vx1 - 0.2, vz1 - 0.2, 0, 0.2);
}

/**
 * Penn v3 (oversight 3 Dec: "still a vast, clean, empty floor"): large-scale floor wear (worn traffic lanes from the 8th Ave
 * connector to the gates and the 7th Ave passage, a queue strip at the LIRR windows, patches, puddles at the mouths), mid-height
 * structures that break the sightlines (a back-to-back phone-booth bank, a line of parked redcap carts, lit gate signs over
 * each stair head) and ceiling depth (soffit beams on the column lines, two duct runs, water stains on the tiles).
 */
export function dressPennV3(k: Kit, g: PennGeom & { conn: [number, number]; gates: number[] }) {
  const { yC, HC, mx0, mx1, mz0, mz1, pass } = g, r = k.wr, ceil = yC + HC;
  k.use(g.main);
  // worn lanes: a darker, matte strip of terrazzo along each walked line (mid-tone, not a hole), stacked a hair apart
  // v3.2 (oversight: "real wear has no edges"): lanes, patches and puddles are shader decals in the glass pass (Pat.Wear:
  // a noisy Gaussian across the lane, matte at grazing angles; Pat.Puddle: a noisy outline, fresnel reflection)
  let ly = 0.0012;
  const lane = (ax: number, az: number, bx2: number, bz2: number, w: number) => {
    const dx = bx2 - ax, dz = bz2 - az, L = Math.hypot(dx, dz), ux = dx / L, uz = dz / L, px = -uz * w, pz = ux * w;
    k.quad([ax - px / 2, yC + ly, az - pz / 2], [dx, 0, dz], [px, 0, pz], [0, 1, 0], { c: [1, 1, 1], pat: Pat.Wear, p: w / 2, wear: 0, e: L } as Mat, { glass: true, tess: 99, uv0: [0, -w / 2] }); ly += 0.0004;
  };
  const [cx, cz] = g.conn;
  for (const gx of g.gates) lane(cx, cz, gx, mz1 - 5.6, 3.0);
  lane(cx, cz, (pass.x0 + pass.x1) / 2, mz1 - 0.2, 3.6);
  lane(cx - 1.5, cz, cx + 12, cz + 2.2, 3.0);                                                   // toward the LIRR windows
  lane(cx + 4, mz0 + 2.05, mx1 - 6.5, mz0 + 2.05, 2.4);                                         // the queue strip at the windows
  for (let q = 0; q < lowN(k, 16); q++) { const x = r.range(mx0 + 3, mx1 - 3), z = r.range(mz0 + 4, mz1 - 7), pr = r.range(1.2, 3.0), a = r.range(0, 3.1); lane(x - Math.cos(a) * pr / 2, z - Math.sin(a) * pr / 2, x + Math.cos(a) * pr / 2, z + Math.sin(a) * pr / 2, pr * 0.8); }
  // puddles at the two mouths (tracked-in rain)
  for (const [px, pz, R] of [[cx, cz + 1.6, 1.3], [(pass.x0 + pass.x1) / 2 - 0.6, mz1 - 2.0, 1.6], [cx + 3.2, cz + 3.4, 0.8]] as [number, number, number][])
    k.quad([px - R, yC + 0.004, pz - R], [2 * R, 0, 0], [0, 0, 2 * R], [0, 1, 0], { c: [1, 1, 1], pat: Pat.Puddle, p: R, wear: 0 } as Mat, { glass: true, tess: 99, uv0: [-R, -R] });
  // a back-to-back phone-booth bank between the column rows (eight booths, lit tops)
  k.at(yC, () => { for (let q = 0; q < 4; q++) { const x = mx0 + 8.6 + q * 0.92; D.phoneBooth(k, { x, z: mz0 + 31.0, yaw: 0 }, `concourse booth ${q + 1}`); D.phoneBooth(k, { x, z: mz0 + 31.92, yaw: Math.PI }, `concourse booth ${q + 5}`); } });
  k.box(mx0 + 8.1, yC + 2.2, mz0 + 30.5, mx0 + 12.4, yC + 2.32, mz0 + 32.42, tint(M.steel, '#2a2a28'), { occlude: false });
  for (const nz of [-1, 1]) k.artSlot('sign', mx0 + 10.25, yC + 2.45, nz < 0 ? mz0 + 30.48 : mz0 + 32.44, 2.6, 0.26, 0, nz, undefined, 'brand.nadines');
  // redcap carts parked nose to tail along the gate side
  k.at(yC, () => { for (let q = 0; q < lowN(k, 6); q++) {
    const x = mx0 + 26.5 + q * 1.15, z = mz1 - 7.6, m = tint(M.steel, '#6a6a62');
    G.bb(k, { x, z, yaw: 0 }, -0.5, 0.3, -0.32, 0.5, 0.36, 0.32, m, 0.01, { collide: 'cover' });
    for (const [wx, wz] of [[-0.4, -0.26], [0.4, -0.26], [-0.4, 0.26], [0.4, 0.26]]) k.cyl(x + wx, 0, z + wz, 0.07, 0.3, M.black, 8);
    k.tube([x + 0.48, 0.36, z - 0.28], [x + 0.48, 1.0, z - 0.28], 0.015, m, 5); k.tube([x + 0.48, 0.36, z + 0.28], [x + 0.48, 1.0, z + 0.28], 0.015, m, 5); k.tube([x + 0.48, 1.0, z - 0.28], [x + 0.48, 1.0, z + 0.28], 0.015, m, 5);
    if (r.chance(0.4)) luggage(k, x - 0.1, z);
  } });
  // lit gate signs over each stair head (the TRACK art slots sit on these)
  for (const gx of g.gates) { const gz = mz1 - 3.4 - 1.6; k.box(gx - 1.3, yC + 2.38, gz - 0.06, gx + 1.3, yC + 2.86, gz - 0.02, tint(M.steel, '#1a1a18'), { occlude: false }); k.box(gx - 1.25, yC + 2.36, gz - 0.07, gx + 1.25, yC + 2.38, gz - 0.02, tint(M.bulb, '#fff0d0', { e: 1.0 }), { occlude: false }); for (const dx of [-1.1, 1.1]) k.tube([gx + dx, yC + 2.86, gz - 0.04], [gx + dx, ceil, gz - 0.04], 0.008, M.steel, 4); }
  // ceiling depth: soffit beams on the column lines (x-running), two duct runs along z, water stains on the tiles
  for (let z = mz0 + 9; z < mz1 - 4; z += 9) k.box(mx0 + 1.3, ceil - 0.36, z - 0.3, mx1 - 1.3, ceil, z + 0.3, tint(M.plasterCream, '#b8b09c'), { occlude: false });
  for (const dx of [mx0 + 11, mx0 + 27]) {
    k.box(dx - 0.28, ceil - 0.36 - 0.32, mz0 + 1.6, dx + 0.28, ceil - 0.36, mz1 - 1.6, tint(M.steel, '#8a8a82'), { occlude: false });
    for (let z = mz0 + 3; z < mz1 - 2; z += 2.4) k.box(dx - 0.3, ceil - 0.69, z, dx + 0.3, ceil - 0.36, z + 0.05, tint(M.steel, '#6a6a62'), { occlude: false });   // seams
    for (let z = mz0 + 5, q = 0; z < mz1 - 4; z += 6, q++) if (q % 2) k.box(dx - 0.2, ceil - 0.72, z, dx + 0.2, ceil - 0.68, z + 0.4, tint(M.enamelWhite, '#c8c4b8'), { occlude: false });   // diffusers
  }
  for (let q = 0; q < lowN(k, 26); q++) { const x = r.range(mx0 + 2, mx1 - 2), z = r.range(mz0 + 2, mz1 - 2); k.cyl(x, ceil - 0.006, z, r.range(0.3, 1.2), 0.003, tint(M.plasterCream, r.pick(['#a89670', '#9a8a68', '#b8a882'])), 12); }
}

/**
 * A generic station-hall dressing (Herald Square, 9 Dec; Penn's v2/v3 grammar for any rectangular hall): litter drifting to
 * the long walls and gathering at column feet, newspapers, gum, worn traffic lanes (Pat.Wear), puddles (Pat.Puddle) and an
 * optional sleeper's corner. `box` is the walkable floor (x0, z0, x1, z1) at height y in the current cell.
 */
export function dressStationHall(k: Kit, cell: number, y: number, box: [number, number, number, number], o: { lanes?: [number, number, number, number, number][]; puddles?: [number, number, number][]; columns?: [number, number][]; sleeper?: [number, number, 'x' | 'z'] } = {}) {
  const pv = k.cur; k.use(cell);
  const [x0, z0, x1, z1] = box, r = k.wr, alongZ = z1 - z0 > x1 - x0;
  if (alongZ) { litterAt(k, x0 + 0.2, z0 + 0.3, x0 + 1.1, z1 - 0.3, y, 0.16); litterAt(k, x1 - 1.1, z0 + 0.3, x1 - 0.2, z1 - 0.3, y, 0.16); }
  else { litterAt(k, x0 + 0.3, z0 + 0.2, x1 - 0.3, z0 + 1.1, y, 0.16); litterAt(k, x0 + 0.3, z1 - 1.1, x1 - 0.3, z1 - 0.2, y, 0.16); }
  litterAt(k, x0 + 1, z0 + 1, x1 - 1, z1 - 1, y, 0.03);
  newspapers(k, x0 + 0.5, z0 + 0.5, x1 - 0.5, z1 - 0.5, y, Math.max(2, Math.round((x1 - x0) * (z1 - z0) * 0.012)));
  for (const [cx, cz] of o.columns ?? []) { for (let q = 0; q < lowN(k, 4); q++) { const a = r.range(0, 6.28), d = r.range(0.3, 0.8); k.cyl(cx + Math.cos(a) * d, y + 0.001, cz + Math.sin(a) * d, 0.012, 0.002, GUM, 5); } litterAt(k, cx - 0.7, cz - 0.7, cx + 0.7, cz + 0.7, y, 0.8); }
  let ly = 0.0012;
  for (const [ax, az, bx, bz, w] of o.lanes ?? []) {
    const dx = bx - ax, dz = bz - az, L = Math.hypot(dx, dz), ux = dx / L, uz = dz / L, px = -uz * w, pz = ux * w;
    k.quad([ax - px / 2, y + ly, az - pz / 2], [dx, 0, dz], [px, 0, pz], [0, 1, 0], { c: [1, 1, 1], pat: Pat.Wear, p: w / 2, wear: 0, e: L } as Mat, { glass: true, tess: 99, uv0: [0, -w / 2] }); ly += 0.0004;
  }
  for (const [px, pz, R] of o.puddles ?? []) k.quad([px - R, y + 0.004, pz - R], [2 * R, 0, 0], [0, 0, 2 * R], [0, 1, 0], { c: [1, 1, 1], pat: Pat.Puddle, p: R, wear: 0 } as Mat, { glass: true, tess: 99, uv0: [-R, -R] });
  if (o.sleeper) { const [sx, sz, al] = o.sleeper; k.at(y, () => sleeperKit(k, sx, sz, al)); k.slot('sleeper', sx, y + 0.05, sz, 0, { pose: 'lie' }); }
  k.use(pv);
}

/**
 * v4 (9 Dec): 1974 marker and spray tags on a wall plane (x = wx, facing nx): each tag a scrawled random-walk stroke with
 * loops and a drip or two, in the era's colours (black marker, red, a silver-chrome outline, blue). Decal quads 4 mm proud.
 */
const TAG_COLS = ['#141414', '#141414', '#a82a22', '#b8b8b0', '#2a3a8a', '#141414'];
/** A stroke alphabet for tags (unit box, y up): invented letter runs plus a street number, never a real writer's name. */
const GLYPH: Record<string, number[][][]> = {
  A: [[[0, 0], [0.5, 1], [1, 0]], [[0.25, 0.5], [0.75, 0.5]]], E: [[[1, 1], [0, 1], [0, 0], [1, 0]], [[0, 0.5], [0.7, 0.5]]],
  K: [[[0, 0], [0, 1]], [[1, 1], [0, 0.45], [1, 0]]], S: [[[1, 1], [0, 1], [0, 0.5], [1, 0.5], [1, 0], [0, 0]]],
  T: [[[0, 1], [1, 1]], [[0.5, 1], [0.5, 0]]], O: [[[0, 0], [0, 1], [1, 1], [1, 0], [0, 0]]], R: [[[0, 0], [0, 1], [1, 1], [1, 0.5], [0, 0.5], [1, 0]]],
  N: [[[0, 0], [0, 1], [1, 0], [1, 1]]], Z: [[[0, 1], [1, 1], [0, 0], [1, 0]]], L: [[[0, 1], [0, 0], [1, 0]]], M: [[[0, 0], [0, 1], [0.5, 0.5], [1, 1], [1, 0]]],
  '1': [[[0.3, 0.8], [0.5, 1], [0.5, 0]]], '7': [[[0, 1], [1, 1], [0.3, 0]]], '4': [[[0.8, 0], [0.8, 1], [0, 0.35], [1, 0.35]]], '3': [[[0, 1], [1, 1], [0.4, 0.55], [1, 0.4], [0.8, 0], [0, 0]]],
};
const TAG_L = 'AEKSTORNZLM', TAG_N = '1743';
export function graffiti(k: Kit, axis: 'x' | 'z', wx: number, nx: number, za: number, zb: number, y0: number, y1: number, n: number) {
  // axis 'x': the wall is the plane x = wx facing nx, words run along z; 'z': the plane z = wx facing nx, words run along x
  const wr = k.wr, ox = wx + nx * 0.004;
  const P = (a: number, y: number, d: number): [number, number, number] => (axis === 'x' ? [d, y, a] : [a, y, d]);
  const V = (da: number, dy: number): [number, number, number] => (axis === 'x' ? [0, dy, da] : [da, dy, 0]);
  const NN: [number, number, number] = axis === 'x' ? [nx, 0, 0] : [0, 0, nx];
  const mirror = axis === 'x' ? nx > 0 : nx < 0;   // read left to right for someone facing the wall
  for (let t = 0; t < n; t++) {
    const col = tint(M.black, wr.pick(TAG_COLS)), out = wr.chance(0.5) ? tint(M.black, wr.pick(['#141414', '#c8c8c0', '#2a3a8a'])) : null, sw0 = wr.range(0.06, 0.11), lh = wr.range(0.28, 0.48), lw = lh * wr.range(0.55, 0.75), slant = wr.range(0.1, 0.35);
    const word = Array.from({ length: wr.int(3, 5) }, () => TAG_L[wr.int(0, TAG_L.length - 1)]).join('') + (wr.chance(0.6) ? ' ' + Array.from({ length: wr.int(2, 3) }, () => TAG_N[wr.int(0, TAG_N.length - 1)]).join('') : '');
    const len = word.length * lw * 1.25, cz = wr.range(za + 0.2, Math.max(za + 0.3, zb - len - 0.2)), cy = wr.range(y0 + 0.2, y1 - lh - 0.1);
    // read left to right for someone facing the wall: their right is -z on a +x-facing wall, so mirror the run within its span
    const mz = (zz: number) => (mirror ? 2 * cz + len - zz : zz);
    // fat marker: the width wanders stroke to stroke; two-colour tags get a wider outline stroke laid first, 1 mm behind
    const seg = (az0: number, ay: number, bz0: number, by: number) => { const az = mz(az0), bz = mz(bz0), dz = bz - az, dy = by - ay, l = Math.hypot(dz, dy) || 1, sw = sw0 * wr.range(0.7, 1.25);
      const put = (w: number, m: typeof col, o: number) => { const qz = (-dy / l) * w, qy = (dz / l) * w; k.quad(P(az - qz / 2, ay - qy / 2, ox - nx * o), V(bz - az, by - ay), V(qz, qy), NN, m, { tess: 99 }); };
      if (out) put(sw * 1.7, out, 0.001); put(sw, col, 0); };
    if (wr.chance(0.35)) k.quad(P(cz - 0.1, cy - 0.08, ox - nx * 0.001), V(0, lh + 0.16), V(len + 0.2, 0), NN, tint(M.black, wr.pick(['#c8c8c0', '#d8d4c8', '#b03028'])), { tess: 99 });   // a throw-up fill behind
    let z = cz;
    for (const ch of word) {
      const g = GLYPH[ch]; if (g) for (const stroke of g) for (let q = 0; q + 1 < stroke.length; q++) {
        const [ax, ay] = stroke[q], [bx, by] = stroke[q + 1], j = () => wr.range(-0.04, 0.04);
        seg(z + (ax + ay * slant + j()) * lw, cy + (ay + j()) * lh, z + (bx + by * slant + j()) * lw, cy + (by + j()) * lh);
      }
      if (g && wr.chance(0.2)) seg(z + lw * 0.5, cy, z + lw * 0.52, cy - wr.range(0.08, 0.2));   // a drip
      z += lw * 1.25;
    }
    if (wr.chance(0.5)) seg(cz, cy - 0.08, z, cy - 0.06);   // the underline
  }
}
/** Water streaks on an x-facing tiled wall (x = wx, facing nx) between z a0..a1: a dark rust source under the ceiling (top),
 *  fading and narrowing down the tile, as layered irregular decals. */
export function waterStreaks(k: Kit, wx: number, nx: number, a0: number, a1: number, top: number, n: number, axis: 'x' | 'z' = 'x') {
  for (let q = 0; q < n; q++) { const z = k.wr.range(a0, a1), w = k.wr.range(0.25, 0.6), h = k.wr.range(0.8, 1.9);
    k.wallBlob(wx + nx * 0.0025, nx, z, top - h * 0.62, w * 0.16, h * 0.4, tint(M.subway, '#a8a08a'), 0.3, 10, undefined, axis);
    k.wallBlob(wx + nx * 0.003, nx, z, top - h * 0.32, w * 0.3, h * 0.3, tint(M.subway, '#857a62'), 0.35, 12, undefined, axis);
    k.wallBlob(wx + nx * 0.0035, nx, z, top - 0.1, w * 0.5, 0.12, tint(M.subway, '#5e4a36'), 0.4, 12, undefined, axis); }
}
