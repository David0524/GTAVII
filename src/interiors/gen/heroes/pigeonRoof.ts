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
  k.marker('spawn', cx, y, cz - 2.8, "the Commodore's roof");
  k.use(pv);
}
