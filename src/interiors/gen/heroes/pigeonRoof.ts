/**
 * The Commodore's roof (content: interior.pigeon_roof, W 29th St & 7th Ave; side.pigeon_commodore and the pigeon side
 * content). A walk-up tenement (vertical.ts genTenement: hall, stair to the roof bulkhead, the tar) with the hero dressing
 * on the roof: the Commodore's coop (a wire-faced loft on legs, landing board, trap, birds, the feed bin), his folding chair
 * and a coffee can, the tar beach, the water tank, and a plank laid across to the next roof. The 'IF FOUND' sign wired to
 * the coop (before side.pigeon_commodore) turns into 'CHAMPIONS ALL HOME. THANK YOU, FRIEND.' after it.
 * vs GTA V / VI / RDR2: rooftop life is set dressing in GTA V; here it is a place with a keeper, a sign that changes, and a
 * plank route for chases.
 */
import { M, tint } from '../../kit/materials';
import type { Kit } from '../../kit/Kit';
import * as P from '../../kit/props';
import { type GenCtx } from '../common';
import { genTenement } from '../vertical';
import { Pat, type Mat } from '../../kit/materials';
import * as G from '../../kit/propsGap';
import * as CV from '../../kit/civic';

/**
 * Art pass v2 (3 Dec): the tar gets puddles (Pat.Puddle), patches and seams and droppings; the coop its regulars on the roof,
 * scattered feed, burlap sacks and a galvanized fountain; the Commodore a weathered armchair with a crate table and his
 * radio, tomato buckets, and a line of washing. Everything stays inside the roof ring.
 */
function roofDress(k: Kit, cx: number, y: number, cz: number, ring: Float64Array | null, r: () => number) {
  const ok = (x: number, z: number) => inRing(ring, x, z);
  const TAR = tint(M.tar, '#1e1c1a'), DROP = tint(M.paper, '#e8e4dc');
  // tar: patched squares, lap seams, puddles in the low spots
  for (let q = 0; q < 6; q++) { const x = cx - 3 + r() * 5, z = cz - 3.2 + r() * 2.2, w = 0.5 + r() * 0.9, d = 0.4 + r() * 0.7;   // near the coop: known tar (the ring has light wells)
    if (ok(x, z) && ok(x + w, z + d)) k.box(x, y + 0.001, z, x + w, y + 0.008, z + d, TAR, { occlude: false }); }
  for (const [px, pz, R] of [[cx + 1.4, cz - 2.8, 0.8], [cx - 1.6, cz - 3.0, 0.6]] as [number, number, number][]) if (ok(px - R, pz - R) && ok(px + R, pz + R)) k.quad([px - R, y + 0.01, pz - R], [2 * R, 0, 0], [0, 0, 2 * R], [0, 1, 0], { c: [1, 1, 1], pat: Pat.Puddle, p: R, wear: 0 } as Mat, { glass: true, tess: 99, uv0: [-R, -R] });
  for (let q = 0; q < (k.low ? 30 : 90); q++) { const x = cx - 2.2 + r() * 4.6, z = cz - 2.4 + r() * 2.6; if (ok(x, z)) k.box(x, y + 0.002, z, x + 0.025, y + 0.006, z + 0.025, DROP, { occlude: false }); }
  // the regulars on the coop roof and the bin, feed scattered in front of the landing board
  const bird = (bx: number, by: number, bz: number, yaw: number) => { const m = tint(M.paintGrey, r() < 0.3 ? '#e8e4dc' : r() < 0.5 ? '#8a6a5a' : '#6a6c74'); k.obox(bx, by + 0.05, bz, 0.08, 0.05, 0.05, yaw, m); k.obox(bx + Math.cos(yaw) * 0.08, by + 0.12, bz - Math.sin(yaw) * 0.08, 0.03, 0.03, 0.03, yaw, m); };
  for (let q = 0; q < 6; q++) bird(cx - 1.4 + q * 0.5 + r() * 0.2, y + 0.5 + 1.7 + 0.06, cz - 0.2 + r() * 0.6, r() * 6.28);
  for (let q = 0; q < 2; q++) bird(cx + 2.4 + q * 0.25, y + 0.6, cz - 0.1 + q * 0.2, r() * 6.28);
  for (let q = 0; q < 4; q++) bird(cx - 1.0 + r() * 2.0, y, cz - 1.6 - r() * 1.0, r() * 6.28);
  for (let q = 0; q < (k.low ? 20 : 60); q++) { const x = cx - 1.2 + r() * 2.4, z = cz - 1.0 - r() * 1.4; k.box(x, y + 0.002, z, x + 0.012, y + 0.008, z + 0.012, tint(M.paper, '#d8b860'), { occlude: false }); }
  // burlap feed sacks against the bin, a galvanized fountain on a brick
  k.at(y, () => {
    for (let q = 0; q < 2; q++) G.bb(k, { x: cx + 2.5, z: cz + 0.7 + q * 0.5, yaw: r() * 0.4 }, -0.25, 0, -0.18, 0.25, 0.55 - q * 0.08, 0.18, tint(M.fabricCamel, '#a8885a'), 0.08);
    k.box(cx - 0.3, 0, cz - 1.4, cx + 0.0, 0.08, cz - 1.25, tint(M.brick, '#8a4a3a'));
    k.cyl(cx - 0.15, 0.08, cz - 1.32, 0.14, 0.2, tint(M.chrome, '#a8aaa4'), 12, { r1: 0.1 }); k.cyl(cx - 0.15, 0.08, cz - 1.32, 0.17, 0.03, tint(M.chrome, '#9a9c96'), 12);
  });
  // the Commodore's armchair (weathered), a crate for a table with his radio, tomato buckets
  const ax = cx - 2.6, az = cz - 1.0;
  if (ok(ax - 0.6, az - 0.6) && ok(ax + 1.6, az + 0.6)) k.at(y, () => {
    CV.clubChair(k, { x: ax, z: az, yaw: Math.PI * 0.85 }, tint(M.fabricOlive, '#6a6a4a'));   // a club chair carried up and left to the weather
    k.box(ax + 0.7, 0, az - 0.25, ax + 1.2, 0.4, az + 0.25, tint(M.planksWorn, '#8a7a5a'), { collide: 'cover' });
    k.box(ax + 0.8, 0.4, az - 0.1, ax + 1.1, 0.58, az + 0.02, tint(M.paintRed, '#7a2a1a'));
    for (let q = 0; q < 3; q++) { const bx = ax - 0.4 + q * 0.5, bz = az + 1.2; k.cyl(bx, 0, bz, 0.16, 0.32, tint(M.chrome, '#8a8c86'), 10, { r1: 0.19 }); k.cyl(bx, 0.3, bz, 0.17, 0.015, tint(M.concrete, '#3a2a1c'), 10); const cr = CV.plantCrown('fern_small', 0.9); if (!k.low && cr) k.model(cr.key, bx, 0.315, bz, r() * 6.28, cr.s); else for (let l = 0; l < 4; l++) k.tube([bx, 0.32, bz], [bx + Math.cos(l * 1.6) * 0.18, 0.55, bz + Math.sin(l * 1.6) * 0.18], 0.02, tint(M.fabricBrown, '#4a6a34'), 4); }
  });
  // a line of washing between the pole and the coop's corner post
  { const x0 = cx - 2.3, z0 = cz - 1.45, x1 = cx - 1.7, z1 = cz + 0.8, yl = y + 1.9;
    if (ok(x0, z0) && ok(x1, z1)) { k.tube([x0, yl, z0], [x1, yl, z1], 0.004, tint(M.paper, '#d8d0c0'), 4);
      for (let q = 1; q < 5; q++) { const t = q / 5, wx = x0 + (x1 - x0) * t, wz = z0 + (z1 - z0) * t; k.obox(wx, yl - 0.3, wz, 0.2, 0.28, 0.006, Math.atan2(-(z1 - z0), x1 - x0), tint(M.fabricRust, ['#e8e4dc', '#4a6a9a', '#c8a050', '#e8e4dc'][q - 1])); } } }
}

const Q = (key: string) => `mission.side_${key}`;
const WOOD = tint(M.planksWorn, '#7a6448'), WIRE = tint(M.steel, '#8a8a82');

function inRing(r: Float64Array | null, x: number, z: number) {
  if (!r) return true; let ins = false; const n = r.length / 2;
  for (let a = 0, b = n - 1; a < n; b = a++) { const xi = r[2 * a], zi = r[2 * a + 1], xj = r[2 * b], zj = r[2 * b + 1]; if ((zi > z) !== (zj > z) && x < ((xj - xi) * (z - zi)) / (zj - zi) + xi) ins = !ins; }
  return ins;
}
/** A pigeon loft on legs: frame, plank back and roof, chicken-wire front, landing board with a trap, birds. Faces -z. */
export function pigeonCoop(k: Kit, x: number, y: number, z: number, w = 3.4, r: () => number) {
  const d = 1.6, h = 1.7, lift = 0.5;
  for (const [lx, lz] of [[-w / 2, -d / 2], [w / 2, -d / 2], [-w / 2, d / 2], [w / 2, d / 2]]) k.box(x + lx - 0.05, y, z + lz - 0.05, x + lx + 0.05, y + lift + h, z + lz + 0.05, WOOD, { collide: true });
  k.box(x - w / 2, y + lift, z - d / 2, x + w / 2, y + lift + 0.05, z + d / 2, WOOD, { collide: true });                       // floor
  k.box(x - w / 2, y + lift, z + d / 2 - 0.04, x + w / 2, y + lift + h, z + d / 2, WOOD, { collide: true });                   // back
  for (const sx of [-1, 1]) k.box(x + sx * w / 2 - 0.02, y + lift, z - d / 2, x + sx * w / 2 + 0.02, y + lift + h, z + d / 2, WOOD, { collide: true });
  k.box(x - w / 2 - 0.15, y + lift + h, z - d / 2 - 0.25, x + w / 2 + 0.15, y + lift + h + 0.06, z + d / 2 + 0.1, tint(M.tar, '#2a2622'), { occlude: false });   // tar-paper roof
  for (let s = -w / 2; s <= w / 2; s += 0.1) k.box(x + s - 0.003, y + lift + 0.05, z - d / 2 - 0.003, x + s + 0.003, y + lift + h, z - d / 2 + 0.003, WIRE, { occlude: false });   // chicken wire (vertical strands)
  for (let s = 0.15; s < h; s += 0.15) k.box(x - w / 2, y + lift + s - 0.003, z - d / 2 - 0.003, x + w / 2, y + lift + s + 0.003, z - d / 2 + 0.003, WIRE, { occlude: false });
  k.collider({ c: [x, y + lift + h / 2, z - d / 2], h: [w / 2, h / 2, 0.03], yaw: 0 });
  // landing board and the trap at the top of the front, birds on it and inside
  k.box(x - 0.8, y + lift + h - 0.45, z - d / 2 - 0.45, x + 0.8, y + lift + h - 0.42, z - d / 2, WOOD, { occlude: false });
  const bird = (bx: number, by: number, bz: number) => { k.box(bx - 0.08, by, bz - 0.05, bx + 0.08, by + 0.1, bz + 0.05, tint(M.paintGrey, r() < 0.3 ? '#e8e4dc' : '#6a6c74'), { occlude: false }); k.box(bx + 0.06, by + 0.07, bz - 0.03, bx + 0.12, by + 0.13, bz + 0.03, tint(M.paintGrey, '#5a5c64'), { occlude: false }); };
  for (let q = 0; q < 4; q++) bird(x - 0.6 + q * 0.4, y + lift + h - 0.42, z - d / 2 - 0.25);
  for (let q = 0; q < 10; q++) bird(x - w / 2 + 0.3 + r() * (w - 0.6), y + lift + 0.05 + Math.floor(r() * 3) * 0.5, z - d / 2 + 0.3 + r() * (d - 0.6));
  for (let q = 0; q < 3; q++) k.box(x - w / 2 + 0.1, y + lift + 0.5 + q * 0.5, z + d / 2 - 0.35, x + w / 2 - 0.1, y + lift + 0.52 + q * 0.5, z + d / 2 - 0.05, WOOD, { occlude: false });   // perches
  k.light(x, y + lift + h - 0.2, z, [1, 0.9, 0.7], 0.25, 'bulb');
}

export function genPigeonRoof(c: GenCtx) {
  const { k, r } = c;
  genTenement(c);
  const roof = k.cells.findIndex((cc) => cc.name === 'roof'); if (roof < 0) return;
  const rb = k.cells[roof].box, y = rb[1] + 0.5, pv = k.cur;
  k.use(roof);
  // find a clear spot on the tar for the coop: away from the bulkhead (the stair tower sits at the unit's right end)
  const ring = c.ring, w = c.unit.w;
  const tries: [number, number][] = [[w * 0.3, 7.5], [w * 0.25, 10], [w * 0.4, 5.5], [w * 0.2, 13], [-2, 8]];
  const [cx, cz] = tries.find(([tx, tz]) => inRing(ring, tx - 2, tz - 1.2) && inRing(ring, tx + 2, tz + 1.2)) ?? tries[0];
  pigeonCoop(k, cx, y, cz, 3.4, () => r.next());
  // the feed bin, the Commodore's folding chair with a coffee can, a long bamboo flagging pole
  k.box(cx + 2.2, y, cz - 0.4, cx + 2.8, y + 0.6, cz + 0.4, tint(M.steel, '#5a6a5a'), { collide: 'cover' });
  k.at(y, () => P.foldingChair(k, { x: cx - 1.0, z: cz - 2.2, yaw: Math.PI * 0.9 }));
  k.cyl(cx - 0.55, y, cz - 2.3, 0.06, 0.14, tint(M.steel, '#a83a2a'), 8);
  k.tube([cx - 2.4, y, cz - 1.4], [cx - 2.2, y + 4.2, cz - 1.5], 0.015, tint(M.wood, '#c8b080'), 5);
  k.box(cx - 2.25, y + 3.8, cz - 1.52, cx - 1.8, y + 4.1, cz - 1.48, tint(M.fabricRust, '#d8d0c0'), { occlude: false });   // the rag on the pole
  k.slot('the_commodore', cx - 1.0, y, cz - 2.2, Math.PI * 0.9);
  k.marker('wait', cx - 1.0, y + 0.45, cz - 2.2, "the Commodore's chair");
  k.marker('service', cx, y, cz - 1.6, "the Commodore's coop");
  // the sign wired to the coop: before / after side.pigeon_commodore (narrative content/foreshadow.json)
  for (const show of ['before', 'after'] as const) k.variant(`fs_pigeon_commodore_${show}`, { quest: Q('pigeon_commodore'), show }, () => {
    const sx = cx + 1.1, sy = y + 1.15, sz = cz - 0.82;
    k.box(sx - 0.3, sy - 0.2, sz - 0.01, sx + 0.3, sy + 0.2, sz, tint(M.paper, show === 'before' ? '#e4d8b4' : '#f4f0e4'), { occlude: false });   // hand-lettered card on cardboard
    k.artSlot('sign', sx, sy, sz - 0.012, 0.56, 0.36, 0, -1, undefined, undefined, `int.fs_pigeon_commodore_${show}`);
  });
  // tar beach: two beach chairs, a towel, a transistor radio
  const bx = cx + 1.5, bz = cz + 3.0;
  if (inRing(ring, bx, bz) && inRing(ring, bx + 1.6, bz + 1.6)) {
    for (const ox of [0, 0.8]) { k.box(bx + ox, y + 0.1, bz, bx + ox + 0.55, y + 0.14, bz + 1.5, tint(M.fabricRust, ox ? '#3c6a8a' : '#c9a24a'), { occlude: false }); k.box(bx + ox, y, bz, bx + ox + 0.55, y + 0.1, bz + 0.05, M.chrome, { occlude: false }); }
    k.box(bx - 0.9, y + 0.002, bz + 0.2, bx - 0.1, y + 0.006, bz + 1.6, tint(M.fabricRust, '#b2302a'), { occlude: false });
    k.box(bx - 0.5, y, bz + 1.7, bx - 0.25, y + 0.14, bz + 1.76, tint(M.paintRed, '#2a2a2a'), { occlude: false });
  }
  // a plank laid from the parapet across to the next roof (the chase route): over the nearest ring edge to the coop
  if (ring) {
    let best = { d: Infinity, ax: 0, az: 0, nx: 0, nz: 0 }; const n = ring.length / 2;
    let area = 0; for (let i = 0; i < n; i++) { const j = (i + 1) % n; area += ring[2 * i] * ring[2 * j + 1] - ring[2 * j] * ring[2 * i + 1]; }
    const sgn = area > 0 ? 1 : -1;
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n, ax = ring[2 * i], az = ring[2 * i + 1], bx2 = ring[2 * j], bz2 = ring[2 * j + 1], L = Math.hypot(bx2 - ax, bz2 - az);
      if (L < 3 || Math.min(az, bz2) < 1) continue;                                                // not the street face
      const mx = (ax + bx2) / 2, mz = (az + bz2) / 2, dd = Math.hypot(mx - cx, mz - cz);
      if (dd < best.d) best = { d: dd, ax: mx, az: mz, nx: ((bz2 - az) / L) * sgn, nz: (-(bx2 - ax) / L) * sgn };
    }
    if (best.d < 30) {
      const { ax, az, nx, nz } = best, ex = ax + nx * 2.6, ez = az + nz * 2.6, px = -nz * 0.15, pz = nx * 0.15;
      k.box(Math.min(ax, ex) - Math.abs(px), y + 0.02, Math.min(az, ez) - Math.abs(pz), Math.max(ax, ex) + Math.abs(px), y + 0.07, Math.max(az, ez) + Math.abs(pz), WOOD, { occlude: false });
      k.traversal.push({ kind: 'roof_gap', a: [ax - nx * 0.4, y, az - nz * 0.4], b: [ex, y, ez], w: 0.3, n: [nx, nz], name: 'tv.pigeon_roof_plank' });
      k.marker('prop', ax, y + 0.05, az, 'the plank to the next roof');
    }
  }
  roofDress(k, cx, y, cz, ring, () => r.next());
  k.marker('spawn', cx, y, cz - 2.8, "the Commodore's roof");
  k.use(pv);
}
