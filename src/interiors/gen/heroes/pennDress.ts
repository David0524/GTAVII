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
export function wornLane(k: Kit, ax: number, az: number, bx: number, bz: number, w: number, y: number, /** the dust's own color, for a floor darker than it */ c: [number, number, number] = [1, 1, 1]) {
  const dx = bx - ax, dz = bz - az, L = Math.hypot(dx, dz); if (L < 0.1) return;
  const px = (-dz / L) * w, pz = (dx / L) * w;
  k.quad([ax - px / 2, y + laneY, az - pz / 2], [dx, 0, dz], [px, 0, pz], [0, 1, 0], { c, pat: Pat.Wear, p: w / 2, wear: 0, e: L } as Mat, { glass: true, tess: 99, uv0: [0, -w / 2] });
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
      // m09: the box is double-sided (the 7th Ave side carries an ad too)
      const bz2 = z + h;
      k.box(x - 0.44, yC + 0.95, bz2, x + 0.44, yC + 2.35, bz2 + 0.06, tint(M.steel, '#2a2a28'), { occlude: false });
      k.box(x - 0.41, yC + 0.98, bz2 + 0.06, x + 0.41, yC + 2.32, bz2 + 0.064, tint(M.bulb, '#f4eedc', { e: 0.55 }), { occlude: false });
      k.artSlot('poster', x, yC + 1.65, bz2 + 0.066, 0.72, 1.22, 0, 1, undefined, S.AMBIENT[(ci * 5 + 3) % S.AMBIENT.length]);
    } else if (t === 1) {
      // a fire extinguisher on its bracket and the red FIRE plate above it
      const fx = x + h;
      k.box(fx, yC + 1.33, z - 0.05, fx + 0.04, yC + 1.4, z + 0.05, M.steel, { occlude: false });
      k.cyl(fx + 0.11, yC + 0.85, z, 0.075, 0.52, tint(M.paintRed, '#b01a12'), 10);
      k.cyl(fx + 0.11, yC + 1.37, z, 0.028, 0.07, M.black, 6);
      k.box(fx, yC + 1.6, z - 0.12, fx + 0.012, yC + 1.84, z + 0.12, tint(M.paintRed, '#c82a1a'), { occlude: false });
      // m09: a glazed timetable case on the opposite face (LIRR branch schedules, typed and posted)
      const tx = x - h; k.box(tx - 0.05, yC + 1.05, z - 0.3, tx, yC + 1.95, z + 0.3, tint(M.steel, '#3a3a36'), { occlude: false });
      k.artSlot('notice', tx - 0.052, yC + 1.5, z, 0.52, 0.82, -1, 0, undefined, undefined, 'int.penn.notice'); { const a = k.art[k.art.length - 1]; if (a) a.text = TIMETABLES[ci % TIMETABLES.length]; }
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
  for (let q = 0; q < lowN(k, 3); q++) { const sx = k.wr.pick([-1, 1]), row = k.wr.int(0, 2); paperLitter(k, bx + sx * 3.0 + k.wr.range(0.3, 2.9), yC + (row ? 0 : 0.47), bz + 3.0 + row * 2.2 + k.wr.range(-0.08, 0.08)); }   // on the bench seats (random spots floated off them)
  // benches facing the track gates, between the stair heads (people wait for the track call here)
  k.at(yC, () => {
    for (const cx of [mx0 + 11, mx0 + 19]) for (let row = 0; row < 2; row++) {   // clear of the column row at mz1 - 9
      const z = mz1 - 9.2 - row * 2.2;
      if (row) luggageSits(k, cx - 1.5, z, 7 + Math.round(cx));   // photoreal pass: the second row is people on their cases
      else { stationBench(k, { x: cx, z, yaw: Math.PI }, 3.0, tint(M.wood, '#6a5038')); k.benchSlots('traveler', { x: cx, z, yaw: Math.PI }, 3.0, { prio: 2 }); }   // m09: waiting for the track call
      if (r.chance(0.6)) luggage(k, cx + r.pick([-1.75, 1.75]), z);
    }
  });
  litterAt(k, mx0 + 9, mz1 - 12.5, mx0 + 21, mz1 - 8.6, yC, 0.12);
  // a newsstand kiosk on the concourse floor: green stall, papers stacked on the counter, magazine racks on both ends,
  // a canopy with its sign, a tube light under it
  const nx = mx0 + 11, nz = mz0 + 13.5, stackTops: [number, number, number][] = [];
  k.at(yC, () => {
    G.bb(k, { x: nx, z: nz, yaw: 0 }, -1.2, 0, -0.8, 1.2, 1.0, 0.8, tint(M.paintDarkGreen, '#2e4a36'), 0.02, { collide: 'cover' });
    for (let q = 0; q < 6; q++) { const yaw = r.range(-0.1, 0.1), th = r.range(0.04, 0.14); G.bb(k, { x: nx - 1.0 + q * 0.4, z: nz - 0.55, yaw }, -0.17, 1.0, -0.12, 0.17, 1.0 + th, 0.12, M.newsprint, 0.003); stackTops.push([nx - 1.0 + q * 0.4, 1.0 + th, yaw]); }
    for (const sx of [-1, 1]) {
      const fx = nx + sx * 1.2;
      k.box(Math.min(fx, fx + sx * 0.3), 0, nz - 0.75, Math.max(fx, fx + sx * 0.3), 1.6, nz + 0.75, tint(M.paintDarkGreen, '#24382a'), { collide: 'cover' });
      // m09 (oversight: "a colour checker"): real covers, each on its own paper slab at a slight lean, a wire rail per row,
      // the odd gap where a copy sold; the covers are code-drawn (artCards drawCover: photo, painted, type and list layouts)
      for (let row = 0; row < 5; row++) {
        const y0 = 0.2 + row * 0.27, ox = fx + sx * 0.3;
        for (let q = 0; q < lowN(k, 5); q++) {
          r.pick([0]);   // the old cover-colour roll, kept so every later roll is unchanged
          const hh = (s2: number) => { const v = Math.sin((row * 7 + q + sx * 13) * 127.1 + s2 * 311.7) * 43758.5453; return v - Math.floor(v); };   // local hash: the shared streams stay as UI blocked them
          if (hh(1) < 0.08) continue;
          const z0 = nz - 0.7 + q * 0.28 + (hh(2) - 0.5) * 0.03, lean = 0.004 + hh(3) * 0.016, sh = 0.225 + hh(4) * 0.02;
          k.box(Math.min(ox, ox + sx * (0.012 + lean)), y0, z0, Math.max(ox, ox + sx * (0.012 + lean)), y0 + sh, z0 + 0.2, tint(M.paper, ['#e8e0cc', '#dcd4c0', '#f0ead8'][Math.floor(hh(5) * 3)]), { occlude: false });
          k.artSlot('sign', ox + sx * (0.0125 + lean), y0 + sh / 2, z0 + 0.1, 0.19, sh - 0.01, sx, 0, undefined, undefined, 'int.penn.mag');
          const a = k.art[k.art.length - 1]; if (a) a.text = PENN_MAGS[(row * 5 + q + (sx > 0 ? 3 : 0)) % PENN_MAGS.length];
        }
        if (!k.low) k.box(Math.min(ox, ox + sx * 0.05), y0 + 0.07, nz - 0.72, Math.max(ox, ox + sx * 0.05), y0 + 0.08, nz + 0.72, tint(M.chrome, '#8a8a80'), { occlude: false });
      }
    }
    for (const [cx, cz] of [[-1.15, -0.75], [1.15, -0.75], [-1.15, 0.75], [1.15, 0.75]]) k.tube([nx + cx, 1.0, nz + cz], [nx + cx, 2.35, nz + cz], 0.02, tint(M.paintDarkGreen, '#1e2e22'), 5);
    k.box(nx - 1.6, 2.35, nz - 1.1, nx + 1.6, 2.47, nz + 1.1, tint(M.paintDarkGreen, '#24382a'), { occlude: false });
  });
  k.artSlot('sign', nx, yC + 2.62, nz - 1.11, 2.8, 0.3, 0, -1, undefined, 'brand.ny_tomes');
  // the counter front: a price board and the evening headline bills clipped to it; front pages face up on the stacks
  k.artSlot('notice', nx + 0.72, yC + 0.6, nz - 0.81, 0.5, 0.56, 0, -1, undefined, undefined, 'int.penn.ratecard'); { const a = k.art[k.art.length - 1]; if (a) a.text = 'PRICES|DAILY PAPERS 15¢|SUNDAY 50¢|MAGAZINES 60¢ - $1.25|CIGARETTES 55¢|GUM · MINTS 10¢|NO CHANGE FOR PHONE'; }
  for (const [dx, t] of [[-0.75, 'DAILY TICKER|CITY BORROWS AGAIN|FINAL'], [-0.15, 'THE EVENING DISPATCH|SUBWAY FARE: 35¢?|LATE CITY']] as [number, string][]) { k.artSlot('notice', nx + dx, yC + 0.6, nz - 0.81, 0.46, 0.56, 0, -1, undefined, undefined, 'int.penn.notice'); const a = k.art[k.art.length - 1]; if (a) a.text = t; }
  stackTops.forEach(([sx, sy, yaw], q) => { k.artSlot('notice', sx, yC + sy, nz - 0.55, 0.32, 0.22, 0, 0, undefined, undefined, 'int.penn.notice', { yaw: Math.PI + yaw }); const a = k.art[k.art.length - 1]; if (a) a.text = PENN_HEADS[q % PENN_HEADS.length]; });
  k.light(nx, yC + 2.25, nz - 0.5, [1.0, 0.9, 0.7], 1.5, 'tube');   // v4: a focal point among the dead troffer runs
  for (const dx of [-0.7, 0.6]) k.slot('browser', nx + dx, yC, nz - 1.45, 0, { prio: 2, hours: ['06:00', '00:30'] });   // m09: reading the headlines (facing the stand, +z)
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
    if (n % 2 === 0) k.at(y, () => stationBin(k, (n % 4 ? pass.x0 + 0.3 : pass.x1 - 0.3), z + 2.4));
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
  k.at(yp, () => { for (let x = px0 + 12; x < px1 - 4; x += 12) stationBin(k, x, sxm + 0.9); });
  litterAt(k, px0 + 1, isl0 + 0.35, px1 - 1, isl0 + 1.2, yp, 0.12);
  litterAt(k, px0 + 1, isl1 - 1.2, px1 - 1, isl1 - 0.35, yp, 0.12);
  litterAt(k, px0 + 1, isl0 + 1.2, px1 - 1, isl1 - 1.2, yp, 0.04);
  newspapers(k, px0 + 2, isl0 + 0.6, px1 - 2, isl1 - 0.6, yp, 6);
  k.at(yp, () => sleeperKit(k, px0 + 5.5, sxm + 1.2, 'x'));
  k.use(g.mez);
  const [mx0b, mz0b, mx1b, mz1b] = g.mezBox;
  litterAt(k, mx0b + 0.3, mz0b + 0.3, mx1b - 0.3, mz1b - 0.3, yC, 0.05);
  litterAt(k, mx0b + 0.2, mz0b + 0.2, mx0b + 1.0, mz1b - 0.2, yC, 0.2);
  k.at(yC, () => { stationBin(k, mx1b - 0.4, mz1b - 1.4); stationBin(k, mx0b + 0.4, mz0b + 2.0); });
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
  const lane = (ax: number, az: number, bx2: number, bz2: number, w: number, buffed = false) => {
    const dx = bx2 - ax, dz = bz2 - az, L = Math.hypot(dx, dz), ux = dx / L, uz = dz / L, px = -uz * w, pz = ux * w;
    k.quad([ax - px / 2, yC + ly, az - pz / 2], [dx, 0, dz], [px, 0, pz], [0, 1, 0], { c: [1, 1, 1], pat: Pat.Wear, p: w / 2, wear: buffed ? 1 : 0, e: L } as Mat, { glass: true, tess: 99, uv0: [0, -w / 2] }); ly += 0.0004;
  };
  const [cx, cz] = g.conn;
  for (const gx of g.gates) { lane(cx, cz, gx, mz1 - 5.6, 3.0); lane(cx, cz, gx, mz1 - 5.6, 1.3); }   // photoreal pass: a darker worn core down each main run
  lane(cx, cz, (pass.x0 + pass.x1) / 2, mz1 - 0.2, 1.6);
  lane(cx, cz, (pass.x0 + pass.x1) / 2, mz1 - 0.2, 3.6);
  lane(cx - 1.5, cz, cx + 12, cz + 2.2, 3.0);                                                   // toward the LIRR windows
  lane(cx + 4, mz0 + 2.05, mx1 - 6.5, mz0 + 2.05, 2.4);                                         // the queue strip at the windows
  // m09 (oversight: "grime and scuff variation"): short heel scuffs and cart tracks between the lanes
  for (let q = 0; q < lowN(k, 40); q++) { const hh = (s2: number) => { const v = Math.sin(q * 91.7 + s2 * 311.7) * 43758.5453; return v - Math.floor(v); }; const x = mx0 + 2 + hh(1) * (mx1 - mx0 - 4), z = mz0 + 3 + hh(2) * (mz1 - mz0 - 9), pr = 0.25 + hh(3) * 0.65, a = hh(4) * 3.1; lane(x - Math.cos(a) * pr / 2, z - Math.sin(a) * pr / 2, x + Math.cos(a) * pr / 2, z + Math.sin(a) * pr / 2, 0.12 + hh(5) * 0.18); }   // local hash: the shared stream stays as blocked
  for (let q = 0; q < lowN(k, 16); q++) { const x = r.range(mx0 + 3, mx1 - 3), z = r.range(mz0 + 4, mz1 - 7), pr = r.range(1.2, 3.0), a = r.range(0, 3.1); lane(x - Math.cos(a) * pr / 2, z - Math.sin(a) * pr / 2, x + Math.cos(a) * pr / 2, z + Math.sin(a) * pr / 2, pr * 0.8); }
  // m09 (oversight: "broad tonal variation"): buffed pale fans where the machines turn at the two mouths and round the
  // information booth, and wide dark bands down the main runs (the polish walked off), first so the narrow lanes sit on them
  const [cxm, czm] = g.conn, px7 = (pass.x0 + pass.x1) / 2;
  for (const [ax, az, bx2, bz2, w] of [[cxm - 3, czm + 2.2, cxm + 3, czm + 2.6, 4.5], [px7 - 3, mz1 - 3.2, px7 + 3, mz1 - 3.6, 4.0], [cxm + 6, czm + 9, cxm + 13, czm + 11, 3.2]] as number[][]) lane(ax, az, bx2, bz2, w, true);
  lane(cxm, czm + 1, px7, mz1 - 1, 6.5); lane(cxm + 1, czm + 1, mx1 - 4, mz0 + 2.5, 5.0); lane(mx0 + 2, mz0 + 6, mx0 + 2, mz1 - 6, 3.0);
  // photoreal pass (oversight: "darker grime in corners and along walls"): a grime strip hugging each wall of the hall, the
  // corners doubled up where the mop never reaches
  for (const [ax, az, bx2, bz2] of [[mx0 + 0.35, mz0 + 1, mx0 + 0.35, mz1 - 1], [mx1 - 0.35, mz0 + 1, mx1 - 0.35, mz1 - 1], [mx0 + 1, mz1 - 0.35, mx1 - 1, mz1 - 0.35], [mx0 + 1, mz0 + 0.35, mx1 - 1, mz0 + 0.35]] as number[][]) lane(ax, az, bx2, bz2, 0.9);
  for (const [qx, qz] of [[mx0 + 0.8, mz0 + 0.8], [mx1 - 0.8, mz0 + 0.8], [mx0 + 0.8, mz1 - 0.8], [mx1 - 0.8, mz1 - 0.8]] as number[][]) lane(qx - 0.9, qz, qx + 0.9, qz, 1.4);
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
  for (let z = mz0 + 9; z < mz1 - 4; z += 9) k.box(mx0 + 1.3, ceil - 0.36, z - 0.3, mx1 - 1.3, ceil, z + 0.3, tint(M.plasterCream, '#6a6258'), { occlude: false });   // photoreal pass: dark soffits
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

/** Invented 1974 newsstand titles (no real mastheads): "MASTHEAD|cover line|cover line". */
export const PENN_MAGS = ['MANHATTAN NOW|The Disco Boom|Where the Nights Go', 'PRIZE FIGHT|Ali vs. Foreman: Who Wins?', 'TELE-WEEK|Fall Premieres', 'THE PICTURE MONTHLY|Gas Lines: The Long Wait', 'GOTHAM NIGHTS|Twenty Bars That Never Close',
  'SPEED & SPARK|The 1975 Muscle Cars', 'CASEBOOK DETECTIVE|The Hell\'s Kitchen Torso', 'GOOD HEARTH|Thanksgiving for Twelve', 'SCREEN WHISPERS|Inside the New Hollywood', 'BALLPARK|Mets: Wait Till Next Year',
  'STARGAZER|Your 1975 Horoscope', 'THE SATURDAY COURIER|Watergate: What Now?', 'SHOP & BENCH|Build a Quad Hi-Fi', 'ROD & CREEL|Blues off Montauk', 'TRUE CONFIDENCES|I Married a Stranger', 'NEST EGG|Beat Inflation at Home', 'GLOSS|Fall Faces, Fall Hair', 'MECHANIX MONTHLY|Fix Your Own Brakes'];
const PENN_HEADS = ['DAILY TICKER|CITY BORROWS AGAIN', 'THE EVENING DISPATCH|TRANSIT STRIKE TALK', 'DAILY TICKER|KNICKS DROP 3RD', 'MANHATTAN TOMES|FORD ON INFLATION', 'THE EVENING DISPATCH|HEAT WAVE ENDS', 'DAILY TICKER|GARDEN FIGHT: K.O.'];
/** Copy for the parody brands' posters and fascia signs: [display name, tag line, poster graphic]. Invented brands only. */
const BRAND_COPY: Record<string, [string, string, string]> = {
  cola_coma: ['COLA-COMA', 'Wake up later', 'bottle'], pep_up: ['PEP-UP', 'Get up and go-go', 'bottle'], marlbrawl: ['MARLBRAWL', 'Smoke first. Swing later.', 'chevron'],
  ghoul: ['GHOUL', "Colder than you'll ever be", 'chevron'], shafter: ['SHUFFLER BEER', 'Walk it off', 'bottle'], rhinegilt: ['RHINEGILT', 'So dry the glass asks for water', 'bottle'],
  nadines: ["NADINE'S", 'Infamous hot dogs · since 1931', 'frank'], hoarder_hart: ['HOARDER & HART', 'Nickels in, pie out', 'pie'], chock_nerves: ["CHOCK FULL O' NERVES", 'Sit down. If you can.', 'cup'],
  ny_tomes: ['THE MANHATTAN TOMES', "Yesterday's news, first thing tomorrow", 'chevron'], mercys: ["MERCY'S", 'Have mercy on your wallet', 'ticket'], fumbels: ['FUMBELS', 'We dropped the price', 'awning'],
  pan_amity: ['PAN AMITY', "We'll get along up there", 'plane'], komodo_color: ['KODGER COLOR', 'Your memories, slightly faded', 'oldman'],
  the_commuter_s_counter: ["THE COMMUTER'S COUNTER", 'Coffee · donuts · papers', 'cup'], mr_lucky_s_lunch: ["MR. LUCKY'S LUNCH", 'Hot lunch all day', 'frank'],
};
const PENN_SIGNS: Record<string, string> = {
  'int.penn_station_sign': 'PENNSYLVANIA STATION · TRAINS · SUBWAY vv', 'int.penn_wayfinding': '<< 8 AV SUBWAY    AMBLETRAK · LI RAILWAY >>', 'int.penn_7th_ave_exit': '7 AV · 32 ST · STREET ^^',
  'int.penn_amtrak_tickets': 'AMBLETRAK · TICKETS · RESERVATIONS', 'int.penn_lirr_tickets': 'LONG ISLE RAILWAY · TICKETS', 'int.penn_ind_tablet': '34 ST · PENN STATION',
  'int.penn_information': 'INFORMATION', 'int.penn_police_post': 'POLICE · TRANSIT AUTHORITY',
  'int.penn_track_0': 'TRACKS 13 · 14 vv', 'int.penn_track_1': 'TRACKS 15 · 16 vv', 'int.penn_track_2': 'TRACKS 17 · 18 vv',
  'int.penn_departures_board': 'AMBLETRAK · LI RAILWAY   DEPARTURES|10:45~BOSTON · NEW HAVEN · PROVIDENCE~11|10:52~HUNTINGTON (LI RWY)~19|11:00~PHILADELPHIA · BALTIMORE · WASHINGTON~13|11:05~PORT WASHINGTON (LI RWY)~17|11:22~RONKONKOMA (LI RWY)~20|11:40~NORTH JERSEY COAST~5|12:05~WASHINGTON (NIGHT HERON)~12|12:30~BABYLON (LI RWY)~18',
};
/**
 * m09 (oversight 17 Dec: "blank black slabs", "posters on the columns"): the Penn art slots from index `from` get their copy.
 * Station signs become backlit '*.litsign' cards (glowing letters, artCards.signCardTexture), the departures board a lit
 * board; parody-brand posters become '*.poster' cards and brand fascias lit signs; the locker notice its card.
 */
export function pennCopy(k: Kit, from: number) {
  for (let i = from; i < k.art.length; i++) {
    const a = k.art[i]; if (a.text) continue;
    if (a.art && PENN_SIGNS[a.art]) { a.text = PENN_SIGNS[a.art]; a.art = a.art === 'int.penn_departures_board' ? 'int.penn.flapboard' : a.art.includes('_tickets') ? 'int.penn.litsign_amber' : 'int.penn.litsign'; continue; }
    const b = a.brand && BRAND_COPY[a.brand.replace(/^brand\./, '')];
    if (b && a.use === 'poster') { a.art = 'int.penn.poster'; a.text = `${b[0]}|${b[1]}|${b[2]}`; }
    else if (b && a.use === 'sign') { a.art = 'int.penn.litsign'; a.text = b[0] + (a.w / a.h > 7 ? `  ·  ${b[1].toUpperCase()}` : ''); }
    else if (a.use === 'notice' && !a.art) { a.art = 'int.penn.notice'; a.text = 'LOCKERS|25¢ · 24 HOURS'; }
  }
}

const TIMETABLES = ['LI RAILWAY|PORT WASHINGTON|9:52  10:22|10:52  11:22|11:52  12:22A|2:10A',
  'LI RAILWAY|BABYLON|9:41  10:14|10:44  11:14|11:44  12:30A|1:40A', 'AMBLETRAK|SOUTHBOUND|8:00  9:00|10:00  11:00|NIGHT HERON|12:05A',
  'LI RAILWAY|HUNTINGTON|10:52  11:49|12:49A|WEEKENDS|SEE FOLDER'];

/**
 * A 1970s station bench (oversight photoreal pass: "plain planks on legs read as primitive"): four seat slats and three
 * back slats in varnished oak, dark cast-iron standards at the ends and between every seat, chrome armrests on them, the
 * front slat worn pale where knees and coats rub. Same frame and footprint as props.bench (x along 0..len, sitters face
 * +z, seat top 0.47), with armrests between the 0.62 m seats of Kit.benchSlots, so the seat slots still fit.
 */
export function stationBench(k: Kit, f: { x: number; z: number; yaw: number }, len: number, wood: Mat) {
  const IRON = tint(M.black, '#2a2826'), CHROME = M.chrome, worn = tint(M.wood, '#a8885c');
  for (let i = 0; i < 4; i++) P.pbox(k, f, 0.03, 0.44, -0.19 + i * 0.1, len - 0.03, 0.47, -0.11 + i * 0.1, i === 3 ? worn : wood, { collide: i === 0 });
  for (let i = 0; i < 3; i++) P.pbox(k, f, 0.03, 0.56 + i * 0.11, -0.25, len - 0.03, 0.64 + i * 0.11, -0.22, wood, { occlude: false });
  const n = Math.max(1, Math.floor(len / 0.62)), lx0 = (len - (n - 1) * 0.62) / 2, posts = [0.04, len - 0.04];
  for (let i = 0; i < n - 1; i++) posts.push(lx0 + (i + 0.5) * 0.62);
  for (const lx of posts) {
    P.pbox(k, f, lx - 0.022, 0, -0.24, lx + 0.022, 0.44, 0.16, IRON, { occlude: false });   // the cast standard
    P.pbox(k, f, lx - 0.02, 0.4, -0.27, lx + 0.02, 0.88, -0.235, IRON, { occlude: false });   // the back stile (carries the back rails)
    P.pbox(k, f, lx - 0.016, 0.47, 0.06, lx + 0.016, 0.64, 0.1, IRON, { occlude: false });   // the armrest post
    P.pbox(k, f, lx - 0.028, 0.64, -0.2, lx + 0.028, 0.67, 0.14, CHROME, { occlude: false });   // the chrome arm
  }
}

const hb = (a: number, b: number, c = 0) => { const h = Math.sin(a * 127.1 + b * 311.7 + c * 74.7) * 43758.5453; return h - Math.floor(h); };
/**
 * Photoreal pass (oversight: "overflowing trash cans"): a dark-green wire-sided city bin, rim and base hoops, a mound of
 * crumpled paper, cups and a folded paper heaped over the rim, and spill on the floor round its foot. Local hash only
 * (no k.rng / k.wr), so nothing else in the hall moves.
 */
export function stationBin(k: Kit, x: number, z: number) {
  const GREEN = tint(M.paintGrey, '#4a5a44'), RIM = tint(M.steel, '#5a5e58');
  const R = 0.24, H = 0.72, full = hb(x, z) ;
  k.cyl(x, 0, z, R * 0.94, H, tint(M.newsprint, '#6e6656'), 10, { top: false, collide: true });          // the trash packed behind the wire
  for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2; k.obox(x + Math.cos(a) * R, H / 2, z + Math.sin(a) * R, 0.012, H / 2, 0.012, -a, GREEN, { occlude: false }); }
  for (const y of [0.03, H * 0.5, H - 0.02]) k.cyl(x, y - 0.018, z, R + 0.012, 0.036, y > H * 0.9 ? RIM : GREEN, 12, { top: false, occlude: false });
  // the heap: crumpled paper and cups, rising above the rim when full
  const n = 7 + Math.floor(full * 6), top = H + full * 0.16;
  for (let q = 0; q < n; q++) {
    const a = hb(x, z, q) * 6.28, rr = hb(z, x, q) * R * 0.85, y = H - 0.06 + hb(q, x, z) * (top - H + 0.06);
    const m = tint(M.newsprint, ['#d8d0bc', '#c4bca6', '#e8e2d4', '#b0a48a'][q % 4]);
    if (q % 4 === 3) k.cyl(x + Math.cos(a) * rr, y, z + Math.sin(a) * rr, 0.035, 0.09, tint(M.paper, q % 8 === 3 ? '#e8e4dc' : '#c84a2a'), 8);
    else k.obox(x + Math.cos(a) * rr, y + 0.03, z + Math.sin(a) * rr, 0.05 + hb(q, z) * 0.04, 0.03, 0.045, a * 2, m, { occlude: false });
  }
  if (full > 0.4) k.obox(x + 0.05, top + 0.02, z - 0.03, 0.18, 0.006, 0.13, full * 3, tint(M.newsprint, '#d4ccb8'), { occlude: false });   // a folded paper on top
  // spill at the foot
  for (let q = 0; q < 2 + Math.floor(full * 4); q++) {
    const a = hb(q, z, x) * 6.28, rr = R + 0.08 + hb(x, q) * 0.4;
    k.obox(x + Math.cos(a) * rr, 0.012, z + Math.sin(a) * rr, 0.04 + hb(q, x) * 0.05, 0.012, 0.035, a, tint(M.newsprint, q % 2 ? '#cfc6b0' : '#b8ae96'), { occlude: false });
  }
}

/**
 * Photoreal pass: a two-seat shoeshine stand (oversight: "a shoeshine stand"): a raised oak platform with a step,
 * high-backed padded chairs, brass foot-rests, the shiner's box and stool, a hand-lettered price card.
 */
export function shoeshineStand(k: Kit, x: number, z: number, art?: (x: number, y: number, z: number) => void) {
  // keep the k.wr stream where the three P.chair calls this replaced left it (grade 2: broken roll, seat-wear roll,
  // and four more when that 8% fires), so every prop placed after the stand stays put
  for (let q = 0; q < 3; q++) { k.wr.next(); if (k.wr.next() < 0.08) for (let i = 0; i < 4; i++) k.wr.next(); }
  const OAK = tint(M.wood, '#6a4428'), DARK = tint(M.woodDark, '#3a2414'), LEATHER = tint(M.vinylBrown, '#7a2a1c'), BRASS = tint(M.chrome, '#c8a050');
  // platform (0.45 m) and step, facing -x
  k.box(x - 0.6, 0, z - 1.3, x + 0.7, 0.45, z + 1.3, OAK, { collide: 'cover' });
  k.box(x - 0.95, 0, z - 1.3, x - 0.6, 0.22, z + 1.3, DARK, { collide: 'cover' });
  k.box(x - 0.62, 0.43, z - 1.3, x - 0.58, 0.45, z + 1.3, BRASS, { occlude: false });                 // brass nosing
  // oversight (v3: "reads as boxes"): 1970s shine chairs: a fluted oak pedestal, a deep padded seat and a tall padded back
  // in oxblood vinyl with tufted buttons, curved oak arms on turned posts, brass foot-rest posts with shoe-sole plates
  const BUTTON = tint(M.vinylBrown, '#3a0e0a');
  for (const dz of [-0.62, 0.62]) {
    const cz = z + dz, y = 0.45;
    k.cyl(x + 0.18, y, cz, 0.22, 0.3, DARK, 12);                                                           // pedestal
    k.cyl(x + 0.18, y + 0.3, cz, 0.3, 0.04, OAK, 12);                                                      // its cap
    G.bb(k, { x: x + 0.15, z: cz, yaw: 0 }, -0.26, y + 0.34, -0.29, 0.26, y + 0.48, 0.29, LEATHER, 0.05);   // padded seat
    G.bb(k, { x: x + 0.15, z: cz, yaw: 0 }, -0.2, y + 0.47, -0.25, 0.2, y + 0.5, 0.25, LEATHER, 0.03);     // seat crown
    G.bb(k, { x: x + 0.47, z: cz, yaw: 0 }, -0.07, y + 0.48, -0.3, 0.07, y + 1.28, 0.3, LEATHER, 0.06);    // padded back
    k.box(x + 0.52, y + 0.46, cz - 0.31, x + 0.56, y + 1.32, cz + 0.31, OAK);                              // the back's oak shell
    G.bb(k, { x: x + 0.5, z: cz, yaw: 0 }, -0.06, y + 1.28, -0.33, 0.07, y + 1.36, 0.33, OAK, 0.03);      // crest rail
    for (let i = 0; i < 3; i++) for (let j = 0; j < 2; j++) k.cyl(x + 0.395, y + 0.72 + j * 0.3, cz - 0.18 + i * 0.18, 0.014, 0.012, BUTTON, 6);   // tufting
    for (const s2 of [-1, 1]) {
      const az = cz + s2 * 0.33;
      k.cyl(x - 0.08, y + 0.34, az, 0.022, 0.36, OAK, 8);                                                  // turned arm post
      k.tube([x - 0.12, y + 0.72, az], [x + 0.12, y + 0.76, az], 0.035, OAK, 8);                          // curved arm: front sweep
      k.tube([x + 0.12, y + 0.76, az], [x + 0.46, y + 0.82, az], 0.032, OAK, 8);                          // and back to the shell
      k.cyl(x - 0.12, y + 0.7, az, 0.04, 0.05, OAK, 8);                                                    // the scroll at the hand
      const fz = cz + s2 * 0.11;
      k.cyl(x - 0.52, y - 0.22, fz, 0.016, 0.3, BRASS, 8);                                                 // foot-rest post
      k.cyl(x - 0.52, y + 0.08, fz, 0.026, 0.02, BRASS, 8);
      G.bb(k, { x: x - 0.55, z: fz, yaw: 0 }, -0.13, y + 0.1, -0.045, 0.1, y + 0.125, 0.045, BRASS, 0.02);   // shoe-sole plate
      k.box(x - 0.66, y + 0.125, fz - 0.035, x - 0.6, y + 0.17, fz + 0.035, BRASS, { occlude: false });   // toe stop
    }
  }
  // the shiner's box: a slant-top kit box with a foot-rest, tins of polish, a brush, a dauber and a rag over the edge
  k.box(x - 1.55, 0, z - 0.25, x - 1.15, 0.32, z + 0.05, DARK, { collide: 'cover' });
  k.box(x - 1.57, 0.32, z - 0.27, x - 1.13, 0.34, z + 0.07, OAK);
  G.bb(k, { x: x - 1.35, z: z - 0.1, yaw: 0 }, -0.05, 0.34, -0.09, 0.05, 0.37, 0.09, BRASS, 0.01);        // the box's own foot-rest
  for (let q = 0; q < 3; q++) { k.cyl(x - 1.5 + q * 0.07, 0.34, z + 0.0, 0.03, 0.022, tint(M.chrome, '#a8a090'), 10); k.cyl(x - 1.5 + q * 0.07, 0.362, z + 0.0, 0.031, 0.006, tint(M.paintRed, ['#1a1a1a', '#6a2a10', '#c8a050'][q]), 10); }
  G.bb(k, { x: x - 1.22, z: z - 0.2, yaw: 0.3 }, -0.08, 0.34, -0.025, 0.08, 0.37, 0.025, tint(M.wood, '#8a5a30'), 0.01);   // brush back
  k.box(x - 1.29, 0.37, z - 0.215, x - 1.15, 0.39, z - 0.185, tint(M.black, '#2a2018'), { occlude: false });               // bristles
  k.box(x - 1.58, 0.12, z - 0.2, x - 1.555, 0.34, z - 0.02, tint(M.fabricBrown, '#b8a888'), { occlude: false });          // the rag hung over the edge
  k.box(x - 1.58, 0.33, z - 0.2, x - 1.48, 0.345, z - 0.02, tint(M.fabricBrown, '#b8a888'), { occlude: false });
  // footstool for the customer's parcels / the shiner's low stool: a round padded top on three splayed legs
  for (let q = 0; q < 3; q++) { const a = q * 2.09; k.tube([x - 1.35 + Math.cos(a) * 0.16, 0, z + 0.5 + Math.sin(a) * 0.16], [x - 1.35 + Math.cos(a) * 0.1, 0.36, z + 0.5 + Math.sin(a) * 0.1], 0.014, M.chrome, 6); }
  k.cyl(x - 1.35, 0.36, z + 0.5, 0.17, 0.07, LEATHER, 12, { collide: true });
  art?.(x + 0.62, 1.95, z);
}

/**
 * Photoreal pass (NARA 556705: "suitcases are used for seats"): a luggage island where a bench row was: two hard cases
 * laid flat and stacked (a 0.4 m seat), a duffel, a shopping bag, and a sit slot on each stack (root at the floor, seat 0.4, as benchSlots).
 * Local hash only.
 */
export function luggageSits(k: Kit, x: number, z: number, seed: number) {
  // oversight (v4: "scattered coloured boxes"): each spot is one party's things, grouped tight: two 1970s hard cases laid
  // flat and stacked to sit on (rounded shells, two leather straps, an arched handle, brass corner caps, a scuffed front),
  // the CC0 scanned vintage case stood on end beside it, and on alternate spots a duffel and a paper shopping bag
  const SHELL = ['#5e6e7e', '#a8885a', '#6e2420', '#4e5a3a', '#c4b28c', '#3a3a40'], STRAP = tint(M.vinylBrown, '#2e1e14'), CAP = tint(M.chrome, '#b89a5a');
  const caseAt = (cx: number, cy: number, cz: number, yaw: number, L: number, D: number, T: number, col: string, n: number) => {
    const f = { x: cx, z: cz, yaw }, m = tint(M.vinylBrown, col);
    G.bb(k, f, -L / 2, cy, -D / 2, L / 2, cy + T, D / 2, m, 0.045, n ? {} : { collide: 'cover' });                            // the shell
    G.bb(k, f, -L / 2 - 0.004, cy + T * 0.47, -D / 2 - 0.004, L / 2 + 0.004, cy + T * 0.53, D / 2 + 0.004, tint(m, col, { wear: 1 }), 0.01);   // the seam band
    for (const sx of [-0.32, 0.32]) G.bb(k, f, sx * L - 0.022, cy - 0.002, -D / 2 - 0.006, sx * L + 0.022, cy + T + 0.006, D / 2 + 0.006, STRAP, 0.008);   // straps over the lid
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) G.bb(k, f, sx * L / 2 - (sx > 0 ? 0.05 : -0.0), cy + T - 0.02, sz * D / 2 - (sz > 0 ? 0.05 : 0), sx * L / 2 + (sx > 0 ? 0.006 : 0.05), cy + T + 0.006, sz * D / 2 + (sz > 0 ? 0.006 : 0.05), CAP, 0.006);
    G.bb(k, f, -0.08, cy + T * 0.55, -D / 2 - 0.035, 0.08, cy + T * 0.68, -D / 2 - 0.02, STRAP, 0.01);                             // the handle grip
    for (const sx of [-0.07, 0.07]) G.bb(k, f, sx - 0.012, cy + T * 0.55, -D / 2 - 0.03, sx + 0.012, cy + T * 0.62, -D / 2, CAP, 0.004);   // its lugs
    G.bb(k, f, -L * 0.3, cy + T * 0.12, -D / 2 - 0.003, L * 0.05, cy + T * 0.4, -D / 2 - 0.001, tint(m, col, { wear: 1 }), 0.002);   // a scuff
  };
  for (let q = 0; q < 3; q++) {
    const h = hb(x + q, z, seed), sx = x - 1.0 + q * 1.0 + (h - 0.5) * 0.2, yaw = (h - 0.5) * 0.5;
    const c1 = SHELL[(seed + q) % SHELL.length], c2 = SHELL[(seed + q + 3) % SHELL.length];
    if (q === 1 && seed % 2) {   // a duffel and a paper shopping bag, set down together
      const dm = tint(M.fabricBrown, c1);
      k.tube([sx - 0.32, 0.15, z], [sx + 0.32, 0.15, z], 0.15, dm, 10);
      for (const e of [-0.18, 0.18]) k.tube([sx + e, 0.0, z - 0.15], [sx + e, 0.3, z], 0.012, STRAP, 5);
      k.tube([sx - 0.18, 0.3, z], [sx, 0.42, z + 0.02], 0.01, STRAP, 5); k.tube([sx, 0.42, z + 0.02], [sx + 0.18, 0.3, z], 0.01, STRAP, 5);   // the shoulder strap
      k.box(sx + 0.38, 0, z + 0.06, sx + 0.66, 0.36, z + 0.22, tint(M.paper, '#c8a878'), { occlude: false });   // the bag
      k.box(sx + 0.38, 0.33, z + 0.055, sx + 0.66, 0.36, z + 0.225, tint(M.paper, '#e0c8a0'), { occlude: false });   // its turned-down top
      for (const e of [0.45, 0.59]) k.tube([e + sx, 0.36, z + 0.14], [e + sx + 0.02, 0.44, z + 0.14], 0.005, tint(M.paper, '#e8e0d0'), 4);
      continue;
    }
    caseAt(sx, 0, z, yaw, 0.7, 0.46, 0.19, c1, 0);
    caseAt(sx + 0.02, 0.19, z + 0.01, yaw + 0.08, 0.62, 0.4, 0.17, c2, 1);
    k.model('suitcase', sx + Math.cos(yaw) * 0.6 + 0.05, 0, z - 0.32, yaw + 0.2 + h * 0.4, 0.5);   // the owner's other case, on end
    k.slot('traveler', sx, 0, z, yaw, { pose: 'sit', seat: 0.36, prio: 3, tag: 'luggage_sit' });
  }
}
/** A sleeper's floor bed (1974 Penn at night): flattened cartons, a rolled coat for a pillow, a bag and a bottle. */
export function floorBed(k: Kit, x: number, z: number) {
  k.box(x - 1.0, 0, z - 0.4, x + 1.0, 0.02, z + 0.4, tint(M.paper, '#a8865a'), { occlude: false });
  k.box(x - 0.95, 0.02, z - 0.3, x - 0.1, 0.035, z + 0.36, tint(M.paper, '#9a7a50'), { occlude: false });
  k.tube([x - 0.9, 0.1, z - 0.25], [x - 0.9, 0.1, z + 0.25], 0.08, tint(M.fabricBrown, '#4a4038'), 8);
  k.box(x + 1.05, 0, z - 0.2, x + 1.35, 0.4, z + 0.05, tint(M.paper, '#d8d0c0'), { occlude: false });
  k.cyl(x + 1.2, 0, z + 0.3, 0.035, 0.26, tint(M.glass, '#3a5a2a'), 8);
}

const LIGHTBOX_BRANDS = ['mercys', 'hoarder_hart', 'komodo_color', 'pan_amity', 'gambles', 'cola_coma', 'marlbrawl', 'rhinegilt'];
/**
 * Photoreal pass (oversight 11:26, ref NARA 556703/556706: "large backlit ad lightboxes on the walls"): a steel-framed
 * lightbox flush on an axis-aligned wall (normal nx, nz), the brand poster on an emitter page, a warm stable light in
 * front so the box lights its patch of floor. Brands from the registered copy only.
 */
export function lightbox(k: Kit, x: number, y: number, z: number, nx: number, nz: number, w: number, h: number, n: number) {
  const along = nx !== 0 ? 'z' : 'x', d = 0.12;
  const bx0 = nx < 0 ? x - d : nx > 0 ? x : x - w / 2 - 0.06, bx1 = nx < 0 ? x : nx > 0 ? x + d : x + w / 2 + 0.06;
  const bz0 = nz < 0 ? z - d : nz > 0 ? z : z - w / 2 - 0.06, bz1 = nz < 0 ? z : nz > 0 ? z + d : z + w / 2 + 0.06;
  void along;
  k.box(bx0, y - h / 2 - 0.06, bz0, bx1, y + h / 2 + 0.06, bz1, tint(M.steel, '#2a2a28'), { occlude: false });
  const fx = x + nx * (d + 0.004), fz = z + nz * (d + 0.004);
  k.artSlot('poster', fx, y, fz, w, h, nx, nz, undefined, undefined, 'int.penn.litsign_poster');
  const b = BRAND_COPY[LIGHTBOX_BRANDS[((n % LIGHTBOX_BRANDS.length) + LIGHTBOX_BRANDS.length) % LIGHTBOX_BRANDS.length]];
  const a = k.art[k.art.length - 1]; if (a) a.text = `${b[0]}|${b[1]}|${b[2]}`;
  k.light(x + nx * 0.7, y + 0.2, z + nz * 0.7, [1.0, 0.9, 0.74], 1.3, 'bulb', undefined, undefined, true);
}
/**
 * Photoreal pass (ref NARA 556703: "new car display" on the open concourse): a carpeted turntable plinth with a chrome
 * edge, uplights at the corners and a lit dealer sign; a 'prop' marker 'display_car' where engine/vehicles parks a
 * static hero car (interiors has no car mesh).
 */
export function carDisplay(k: Kit, x: number, z: number, yaw: number) {
  k.cyl(x, 0, z, 2.9, 0.18, tint(M.carpetRed, '#6a1a1a'), 24, { collide: 'cover' });
  k.cyl(x, 0.17, z, 2.95, 0.025, M.chrome, 24);
  k.cyl(x, 0, z, 3.0, 0.03, tint(M.black, '#1a1a18'), 24);
  for (let q = 0; q < 4; q++) {
    const a = yaw + Math.PI / 4 + q * Math.PI / 2, lx = x + Math.cos(a) * 3.3, lz = z + Math.sin(a) * 3.3;
    k.cyl(lx, 0, lz, 0.12, 0.22, tint(M.black, '#222220'), 10, { collide: true }); k.cyl(lx, 0.22, lz, 0.09, 0.01, tint(M.bulb, '#fff4dc', { e: 2.2 }), 10);
    k.light(lx, 0.6, lz, [1.0, 0.94, 0.82], 1.5, 'bulb', undefined, undefined, true);
  }
  const sx = x - Math.sin(yaw) * 3.4, sz = z - Math.cos(yaw) * 3.4;
  k.box(sx - 0.04, 0, sz - 0.04, sx + 0.04, 1.1, sz + 0.04, M.chrome, { collide: true });
  k.box(sx - 0.7, 1.1, sz - 0.05, sx + 0.7, 1.5, sz + 0.05, tint(M.black, '#1a1a18'));
  for (const nz of [-1, 1]) { k.artSlot('sign', sx, 1.3, sz + nz * 0.052, 1.3, 0.32, 0, nz, undefined, undefined, 'int.penn.litsign'); const a = k.art[k.art.length - 1]; if (a) a.text = 'THE NEW 1975 MODELS · SEE THEM HERE'; }
  k.marker('prop', x, 0.2, z, 'display_car', { yaw });
}

const FASHION: [string, string][] = [["MERCY'S", 'The fall collection is here'], ['BUSTLE BROGUES', 'Step out in 1975'], ['GAMBLES', 'Coats for every kind of cold'],
  ['FLEETSHOE', 'Made to walk the city'], ['KOMODO COLOR', 'Look your best in every print'], ["MERCY'S", 'Junior miss · fourth floor']];
/**
 * Photoreal pass (oversight v4, ref NARA 556703): the concourse's main light source, a continuous high bank of backlit
 * fashion panels on an x-facing wall (x = wx, facing -x), from z0 to z1, skipping `gaps`: a dark steel fascia, 2 m panels
 * on emitter pages (figures in coats, the brand, a line), a lit diffuser edge between them, and a warm stable light per
 * panel strong enough to wash the floor in front.
 */
export function fashionBank(k: Kit, wx: number, y0: number, y1: number, z0: number, z1: number, gaps: [number, number][]) {
  const FR = tint(M.steel, '#26241f'), PW = 2.0;
  let n = 0;
  for (let z = z0; z + PW <= z1 + 0.01; z += PW + 0.08) {
    const za = z, zb = z + PW;
    if (gaps.some(([g0, g1]) => zb > g0 && za < g1)) continue;
    k.box(wx - 0.16, y0 - 0.06, za - 0.04, wx, y1 + 0.06, zb + 0.04, FR, { occlude: false });                                        // the fascia
    k.box(wx - 0.165, y0 - 0.02, za - 0.02, wx - 0.16, y1 + 0.02, zb + 0.02, tint(M.bulb, '#ffe2b0', { e: 1.2 }), { occlude: false });   // the glowing border
    k.artSlot('poster', wx - 0.168, (y0 + y1) / 2, (za + zb) / 2, PW - 0.08, y1 - y0 - 0.06, -1, 0, undefined, undefined, 'int.penn.litsign_poster');
    const [b, t] = FASHION[n % FASHION.length]; const a = k.art[k.art.length - 1]; if (a) a.text = `${b}|${t}|figure`;
    k.light(wx - 1.2, y0 - 0.1, (za + zb) / 2, [1.0, 0.86, 0.66], 2.6, 'bulb', undefined, undefined, true);
    n++;
  }
}
