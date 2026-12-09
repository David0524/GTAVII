/**
 * The Commodore's roof (content: interior.pigeon_roof, W 29th St & 7th Ave; side.pigeon_commodore and the pigeon side
 * content). A walk-up tenement (vertical.ts genTenement: hall, stair to the roof bulkhead, the tar) with the hero dressing
 * on the roof: the Commodore's coop (a wire-faced loft on legs, landing board, trap, birds, the feed bin), his folding chair
 * and a coffee can, the tar beach, the water tank, and a plank laid across to the next roof. The 'IF FOUND' sign wired to
 * the coop (before side.pigeon_commodore) turns into 'CHAMPIONS ALL HOME. THANK YOU, FRIEND.' after it.
 * vs GTA V / VI / RDR2: rooftop life is set dressing in GTA V; here it is a place with a keeper, a sign that changes, and a
 * plank route for chases.
 */
import { smokeStain } from '../../kit/wear';
import { M, tint } from '../../kit/materials';
import type { Kit } from '../../kit/Kit';
import * as P from '../../kit/props';
import { type GenCtx, WALL_T } from '../common';
import { genTenement } from '../vertical';
import { Pat, type Mat } from '../../kit/materials';
import * as G from '../../kit/propsGap';
import * as CV from '../../kit/civic';
import { pigeonGeometry, type PigeonPose } from '../../../shared/pigeon';

/**
 * Art pass v2 (3 Dec): the tar gets puddles (Pat.Puddle), patches and seams and droppings; the coop its regulars on the roof,
 * scattered feed, burlap sacks and a galvanized fountain; the Commodore a weathered armchair with a crate table and his
 * radio, tomato buckets, and a line of washing. Everything stays inside the roof ring.
 */
/**
 * The roof's architecture (oversight: parapet, coping, flashing, vents, skylight, fire-escape top): a brick parapet on every
 * footprint edge with tar flashing up its inner face and a stone coping cap (a gap where the chase plank crosses), cast-iron
 * vent stacks, a hipped wire-glass skylight over the stair hall, and the fire escape's gooseneck ladder over the rear parapet.
 */
function roofArchitecture(k: Kit, y: number, cx: number, cz: number, ring: Float64Array | null, r: () => number) {
  if (!ring) return;
  const n = ring.length / 2; let area = 0; for (let i = 0; i < n; i++) { const j = (i + 1) % n; area += ring[2 * i] * ring[2 * j + 1] - ring[2 * j] * ring[2 * i + 1]; }
  const sgn = area > 0 ? 1 : -1, BRICK = tint(M.brick, '#7a4434'), COPING = tint(M.concrete, '#b8b2a4'), FLASH = tint(M.tar, '#1c1a18');
  const gaps = k.traversal.filter((t) => t.kind === 'roof_gap').map((t) => t.a);
  let back = { z: -Infinity, ax: 0, az: 0, bx: 0, bz: 0, nx: 0, nz: 0 };
  k.asArch(() => {
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n, ax = ring[2 * i], az = ring[2 * i + 1], bx = ring[2 * j], bz = ring[2 * j + 1], L = Math.hypot(bx - ax, bz - az); if (L < 0.6) continue;
      const ux = (bx - ax) / L, uz = (bz - az) / L, inx = -((bz - az) / L) * sgn, inz = ((bx - ax) / L) * sgn;   // inward normal
      if ((az + bz) / 2 > back.z) back = { z: (az + bz) / 2, ax, az, bx, bz, nx: -inx, nz: -inz };
      // split the edge around any plank crossing (a 1.2 m gap)
      const cuts: [number, number][] = [[0, L]];
      for (const g of gaps) { const t = (g[0] - ax) * ux + (g[2] - az) * uz, dist = Math.abs((g[0] - ax) * inx + (g[2] - az) * inz); if (dist < 1.0 && t > 0 && t < L) { const c0 = cuts.pop()!; cuts.push([c0[0], t - 0.6], [t + 0.6, c0[1]]); } }
      for (const [s0, s1] of cuts) {
        if (s1 - s0 < 0.2) continue;
        const m0 = (s0 + s1) / 2, hl = (s1 - s0) / 2, yaw = Math.atan2(-uz, ux), px = ax + ux * m0, pz = az + uz * m0;
        k.obox(px + inx * 0.15, y + 0.45, pz + inz * 0.15, hl, 0.45, 0.15, yaw, BRICK, { collide: true });                         // the parapet
        k.obox(px + inx * 0.31, y + 0.15, pz + inz * 0.31, hl, 0.15, 0.012, yaw, FLASH);                                         // flashing up the inner face
        k.obox(px + inx * 0.15, y + 0.94, pz + inz * 0.15, hl + 0.02, 0.04, 0.2, yaw, COPING);                                  // coping cap with an overhang
      }
    }
  });
  const ok = (x: number, z: number) => inRing(ring, x, z);
  // cast-iron vent stacks with caps
  for (const [vx, vz] of [[cx + 3.2, cz - 2.6], [cx + 3.7, cz - 2.2], [cx - 3.4, cz + 3.6]] as [number, number][]) if (ok(vx, vz)) { k.cyl(vx, y, vz, 0.07, 0.9, tint(M.steel, '#3a3634'), 10, { collide: true }); k.cyl(vx, y + 0.9, vz, 0.12, 0.05, tint(M.steel, '#2e2a28'), 10); k.cyl(vx, y + 0.95, vz, 0.03, 0.08, tint(M.steel, '#2e2a28'), 6); }
  // a hipped wire-glass skylight on a tarred curb
  { const sx = cx + 0.6, sz = cz + 4.6, w = 1.3, d = 0.9;
    if (ok(sx - w / 2, sz - d / 2) && ok(sx + w / 2, sz + d / 2)) {
      k.box(sx - w / 2, y, sz - d / 2, sx + w / 2, y + 0.3, sz + d / 2, tint(M.tar, '#24211e'), { collide: true });
      for (const sd of [-1, 1]) k.obox(sx, y + 0.42, sz + sd * d / 4, w / 2, 0.006, d / 4 + 0.03, 0, tint(M.glass, '#9aa8a8'), { glass: true });
      k.box(sx - w / 2, y + 0.3, sz - 0.02, sx + w / 2, y + 0.56, sz + 0.02, tint(M.steel, '#4a4a44'), { occlude: false });   // the ridge
      for (let q = 0; q < 5; q++) k.box(sx - w / 2 + q * (w / 4) - 0.01, y + 0.3, sz - d / 2, sx - w / 2 + q * (w / 4) + 0.01, y + 0.56, sz + d / 2, tint(M.steel, '#4a4a44'), { occlude: false });   // glazing bars
    } }
  // the fire escape's gooseneck ladder over the rear parapet, the top landing just below outside
  if (Number.isFinite(back.z)) {
    const mx = back.ax + (back.bx - back.ax) * 0.7, mz = back.az + (back.bz - back.az) * 0.7, nx = back.nx, nz = back.nz, ux = (back.bx - back.ax), uz = (back.bz - back.az), ul = Math.hypot(ux, uz), px = -uz / ul * 0.0 + ux / ul, pz = uz / ul;
    const IRON = tint(M.steel, '#2a2a28');
    for (const sd of [-0.25, 0.25]) {
      const ox = mx + px * sd, oz = mz + pz * sd;
      k.tube([ox + nx * 0.5, y - 1.2, oz + nz * 0.5], [ox + nx * 0.5, y + 1.15, oz + nz * 0.5], 0.018, IRON, 5);
      k.tube([ox + nx * 0.5, y + 1.15, oz + nz * 0.5], [ox - nx * 0.45, y + 1.15, oz - nz * 0.45], 0.018, IRON, 5);
      k.tube([ox - nx * 0.45, y + 1.15, oz - nz * 0.45], [ox - nx * 0.45, y, oz - nz * 0.45], 0.018, IRON, 5);
    }
    for (let q = 0; q < 7; q++) { const ry = y - 1.0 + q * 0.3; k.tube([mx + px * -0.25 + nx * 0.5, ry, mz + pz * -0.25 + nz * 0.5], [mx + px * 0.25 + nx * 0.5, ry, mz + pz * 0.25 + nz * 0.5], 0.012, IRON, 4); }
    const lx = mx + nx * 0.9, lz = mz + nz * 0.9;
    k.obox(lx, y - 1.3, lz, 0.9, 0.02, 0.45, Math.atan2(-pz, px), IRON);
    k.tube([lx - px * 0.9 + nx * 0.45, y - 0.4, lz - pz * 0.9 + nz * 0.45], [lx + px * 0.9 + nx * 0.45, y - 0.4, lz + pz * 0.9 + nz * 0.45], 0.016, IRON, 5);
    k.marker('prop', mx, y, mz, 'fire escape gooseneck ladder (down to the rear fire escape)');
  }
  void r;
}

function roofDress(k: Kit, cx: number, y: number, cz: number, ring: Float64Array | null, r: () => number) {
  const ok = (x: number, z: number) => inRing(ring, x, z);
  const DROP = tint(M.paper, '#e8e4dc');
  // v3 (oversight: "a flat black plane"): our own rolled-roofing membrane over the footprint (Pat.Tar: courses and laps,
  // sun-fade, gravel ballast, repairs), puddles in the low spots
  if (ring) k.polyFloor(ring, y + 0.006, { c: [0.27, 0.25, 0.22], pat: Pat.Tar, p: 0, wear: 0.6 });   // weathered grey-brown (it read near-black at golden hour)
  roofArchitecture(k, y, cx, cz, ring, r);
  for (const [px, pz, R] of [[cx + 1.4, cz - 2.8, 0.8], [cx - 1.6, cz - 3.0, 0.6], [cx + 3.0, cz + 2.6, 1.0]] as [number, number, number][]) if (ok(px - R, pz - R) && ok(px + R, pz + R)) k.quad([px - R, y + 0.01, pz - R], [2 * R, 0, 0], [0, 0, 2 * R], [0, 1, 0], { c: [1, 1, 1], pat: Pat.Puddle, p: R, wear: 0 } as Mat, { glass: true, tess: 99, uv0: [-R, -R] });
  for (let q = 0; q < (k.low ? 30 : 90); q++) { const x = cx - 2.2 + r() * 4.6, z = cz - 2.4 + r() * 2.6; if (ok(x, z)) k.box(x, y + 0.002, z, x + 0.025, y + 0.006, z + 0.025, DROP, { occlude: false }); }
  // the regulars on the coop roof and the bin, feed scattered in front of the landing board
  const poses: PigeonPose[] = ['stand', 'peck', 'peck', 'preen', 'stand', 'flap'];
  const bird = (bx: number, by: number, bz: number, yaw: number) => k.rawMesh(pigeonGeometry(poses[Math.floor(r() * poses.length)], k.low ? 'low' : 'high'), bx, by, bz, yaw);
  for (let q = 0; q < 6; q++) bird(cx - 1.4 + q * 0.5 + r() * 0.2, y + 0.5 + 1.7 + 0.07, cz - 0.2 + r() * 0.6, r() * 6.28);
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
/**
 * A pigeon loft on legs (v2, oversight: "a flat plank wall"): corner posts and rails, board walls with gaps and battens,
 * a braced side, a deep tar-paper roof with rafter ends, a diagonal chicken-wire front on its own frame, a wire door, nest
 * boxes on the back wall, perches, the landing board with a bob-wire trap, birds (the shared rock dove). Faces -z.
 */
export function pigeonCoop(k: Kit, x: number, y: number, z: number, w = 3.4, r: () => number) {
  const d = 1.6, h = 1.7, lift = 0.5, top = y + lift + h, fz = z - d / 2;
  const POST = tint(M.planksWorn, '#6a5438'), BOARD = [tint(M.planksWorn, '#7a6448'), tint(M.planksWorn, '#8a7254'), tint(M.planksWorn, '#6e5a40')];
  for (const [lx, lz] of [[-w / 2, -d / 2], [w / 2, -d / 2], [-w / 2, d / 2], [w / 2, d / 2]]) k.box(x + lx - 0.045, y, z + lz - 0.045, x + lx + 0.045, top, z + lz + 0.045, POST, { collide: true });
  k.box(x - w / 2, y + lift, z - d / 2, x + w / 2, y + lift + 0.05, z + d / 2, WOOD, { collide: true });                       // floor
  for (const ry of [y + lift + 0.05, top - 0.06]) k.box(x - w / 2, ry, fz - 0.05, x + w / 2, ry + 0.06, fz, POST, { occlude: false });   // front rails
  k.box(x - 0.03, y + lift + 0.05, fz - 0.05, x + 0.03, top - 0.06, fz, POST, { occlude: false });                             // mullion
  // board walls: back and both sides, 0.18 m boards with hairline gaps, two battens across
  for (let s = -w / 2, q = 0; s < w / 2 - 0.01; s += 0.18, q++) k.box(x + s + 0.004, y + lift, z + d / 2 - 0.03, x + Math.min(w / 2, s + 0.18) - 0.004, top, z + d / 2, BOARD[q % 3], { occlude: false });
  k.box(x - w / 2, y + lift, z + d / 2 - 0.035, x + w / 2, top, z + d / 2 - 0.03, tint(M.black, '#120f0c'), { occlude: false });   // dark behind the gaps
  for (const sx of [-1, 1]) {
    for (let s = -d / 2, q = 0; s < d / 2 - 0.01; s += 0.18, q++) k.box(x + sx * w / 2 - 0.015, y + lift, z + s + 0.004, x + sx * w / 2 + 0.015, top, z + Math.min(d / 2, s + 0.18) - 0.004, BOARD[(q + 1) % 3], { occlude: false });
    k.box(x + sx * w / 2 - 0.02, y + lift, z - d / 2, x + sx * w / 2 - 0.016, top, z + d / 2, tint(M.black, '#120f0c'), { occlude: false });
    for (const by of [y + lift + 0.4, top - 0.4]) k.box(x + sx * (w / 2 + 0.015), by, z - d / 2, x + sx * (w / 2 + 0.04), by + 0.08, z + d / 2, POST, { occlude: false });   // battens
    k.tube([x + sx * (w / 2 + 0.03), y + 0.05, z - d / 2 + 0.05], [x + sx * (w / 2 + 0.03), y + lift - 0.02, z + d / 2 - 0.05], 0.025, POST, 4);   // brace under the floor
  }
  for (const by of [y + lift + 0.4, top - 0.4]) k.box(x - w / 2, by, z + d / 2, x + w / 2, by + 0.08, z + d / 2 + 0.025, POST, { occlude: false });
  // roof: a deep tar-paper lid with an overhang and rafter ends showing under it
  k.box(x - w / 2 - 0.18, top, z - d / 2 - 0.3, x + w / 2 + 0.18, top + 0.07, z + d / 2 + 0.12, tint(M.tar, '#2a2622'), { occlude: false });
  for (let s = -w / 2; s <= w / 2 + 0.01; s += 0.6) k.box(x + s - 0.025, top - 0.06, z - d / 2 - 0.28, x + s + 0.025, top, z + d / 2 + 0.1, POST, { occlude: false });
  // chicken wire on the front: two diagonal sets of fine strands (real gaps), set just behind the frame
  const wz = fz + 0.01, wy0 = y + lift + 0.11, wy1 = top - 0.06, ww = w - 0.12, sp = 0.09;
  for (let t = -1.8; t < ww + 1.8; t += sp) for (const dir of [1, -1]) {
    let ax = t, ay = 0, bx = t + dir * (wy1 - wy0), by = wy1 - wy0;
    const clip = (px: number, py: number, qx: number, qy: number): [number, number, number, number] | null => {
      // clip the segment p->q to 0..ww in x
      if ((px < 0 && qx < 0) || (px > ww && qx > ww)) return null;
      const f = (xv: number) => py + ((xv - px) / (qx - px)) * (qy - py);
      if (px < 0) { py = f(0); px = 0; } if (px > ww) { py = f(ww); px = ww; } if (qx < 0) { qy = f(0); qx = 0; } if (qx > ww) { qy = f(ww); qx = ww; }
      return [px, py, qx, qy];
    };
    const c = clip(ax, ay, bx, by); if (!c) continue; [ax, ay, bx, by] = c;
    if (k.low && dir < 0) continue;
    k.tube([x - ww / 2 + ax, wy0 + ay, wz], [x - ww / 2 + bx, wy0 + by, wz], 0.0018, WIRE, 3);
  }
  k.collider({ c: [x, y + lift + h / 2, fz], h: [w / 2, h / 2, 0.03], yaw: 0 });
  // the wire door at the right end of the front: its own frame and hinges
  { const dx0 = x + w / 2 - 0.75, dx1 = x + w / 2 - 0.1; for (const [a0, a1, b0, b1] of [[dx0, dx0 + 0.04, wy0, wy1 - 0.1], [dx1 - 0.04, dx1, wy0, wy1 - 0.1], [dx0, dx1, wy0, wy0 + 0.04], [dx0, dx1, wy1 - 0.14, wy1 - 0.1]]) k.box(a0, b0, fz - 0.07, a1, b1, fz - 0.05, POST, { occlude: false }); for (const hy of [wy0 + 0.2, wy1 - 0.3]) k.box(dx1 - 0.01, hy, fz - 0.075, dx1 + 0.03, hy + 0.06, fz - 0.05, tint(M.steel, '#3a3a36'), { occlude: false }); }
  // nest boxes on the back wall: two rows of five open pigeonholes
  { const nw = (w - 0.4) / 5; for (let row = 0; row < 2; row++) { const ny = y + lift + 0.75 + row * 0.42; k.box(x - w / 2 + 0.2, ny, z + d / 2 - 0.36, x + w / 2 - 0.2, ny + 0.025, z + d / 2 - 0.03, WOOD, { occlude: false }); for (let q = 0; q <= 5; q++) k.box(x - w / 2 + 0.2 + q * nw - 0.012, ny, z + d / 2 - 0.36, x - w / 2 + 0.2 + q * nw + 0.012, ny + 0.4, z + d / 2 - 0.03, WOOD, { occlude: false }); } }
  for (let q = 0; q < 2; q++) k.box(x - w / 2 + 0.1, y + lift + 0.35 + q * 0.28, z - 0.1, x + w / 2 - 0.1, y + lift + 0.37 + q * 0.28, z + 0.05, WOOD, { occlude: false });   // perches across the middle
  // the landing board and its bob-wire trap
  k.box(x - 0.8, top - 0.45, fz - 0.45, x + 0.8, top - 0.42, fz, WOOD, { occlude: false });
  for (let q = 0; q < 10; q++) k.tube([x - 0.45 + q * 0.1, top - 0.13, fz - 0.06], [x - 0.45 + q * 0.1, top - 0.4, fz - 0.06], 0.003, WIRE, 3);
  k.box(x - 0.5, top - 0.15, fz - 0.08, x + 0.5, top - 0.12, fz - 0.04, POST, { occlude: false });
  // birds: the shared rock dove, on the landing board and inside on the perches and nest ledges
  const det = k.low ? 'low' : 'high', poses: PigeonPose[] = ['stand', 'stand', 'peck', 'preen', 'stand'];
  for (let q = 0; q < 4; q++) k.rawMesh(pigeonGeometry(poses[Math.floor(r() * poses.length)], det), x - 0.6 + q * 0.4, top - 0.42, fz - 0.22, Math.PI / 2 + (r() - 0.5) * 1.2);
  for (let q = 0; q < (k.low ? 4 : 9); q++) { const row = Math.floor(r() * 3); const by = row === 0 ? y + lift + 0.37 : row === 1 ? y + lift + 0.65 : y + lift + 0.775; k.rawMesh(pigeonGeometry(poses[Math.floor(r() * poses.length)], det), x - w / 2 + 0.35 + r() * (w - 0.7), by, row === 2 ? z + d / 2 - 0.2 : z - 0.02, (r() - 0.5) * 6); }
  k.light(x, y + lift + h - 0.2, z, [1, 0.9, 0.7], 0.25, 'bulb');
}

/**
 * v4 redo (oversight 9 Dec, "an empty 8 x 18 m gym"): the walk-up is re-celled as a real 1925 tenement hall: a 1.5 m corridor
 * from the street door to a 2.7 m stair compartment, three apartment doors a side (numbers, peepholes, kick plates, odd
 * paint and locks), hex tile with a border on the ground floor and cracked lino above, peeling paint over the dado, a cast
 * radiator on its riser, two bare bulbs a floor with the dark between them (the cell's bounce fill is cut to 70%).
 */
const DOOR_PAINT = [tint(M.woodDark, '#4a1e1a'), tint(M.woodDark, '#22301f'), tint(M.woodDark, '#3a2618'), tint(M.steel, '#3a3e3c'), tint(M.woodDark, '#5a3a22'), tint(M.woodDark, '#1e2830')];   // dark wood and painted steel
function walkupHall(k: Kit, cell: number, y0: number, fh: number, hx0: number, hx1: number, zs: number, z0: number, ground: boolean, doorZ: number[]) {
  const pv = k.cur, wr = k.wr, H = fh - 0.25, cx = (hx0 + hx1) / 2;
  k.use(cell); k.fillOf(cell, ground ? 0.62 : 0.42);
  const free = (z: number, w: number) => doorZ.every((d) => Math.abs(d - z) > 0.45 + w / 2 + 0.1) && z - w / 2 > z0 + 0.3 && z + w / 2 < zs - 0.3;
  // a worn lane down the middle of the corridor (wear decal)
  { const lw = 0.7, L = zs - z0 - 0.6; k.quad([cx - lw / 2, y0 + 0.0015, z0 + 0.3], [0, 0, L], [lw, 0, 0], [0, 1, 0], { c: [1, 1, 1], pat: Pat.Wear, p: lw / 2, wear: 0, e: L } as Mat, { glass: true, tess: 99, uv0: [0, -lw / 2] }); }
  // nicotine and soot in the upper band of both walls
  smokeStain(k, hx0, zs, hx0, z0, 1, 0, y0 + H - 1.3, y0 + H - 0.02); smokeStain(k, hx1, z0, hx1, zs, -1, 0, y0 + H - 1.3, y0 + H - 0.02);
  // ground floor: a dark hex border band along both walls; above: cracks in the lino
  if (ground) for (const [xa, xb] of [[hx0, hx0 + 0.2], [hx1 - 0.2, hx1]]) k.quad([xa, y0 + 0.001, z0], [xb - xa, 0, 0], [0, 0, zs - z0], [0, 1, 0], tint(M.hexWhite, '#161616'), { tess: 99 });
  else {   // lino: butt seams across the corridor every 0.9 m, scuffs by the doors
    for (let z = z0 + 0.9; z < zs - 0.2; z += 0.9) k.quad([hx0, y0 + 0.0025, z], [hx1 - hx0, 0, 0], [0, 0, 0.006], [0, 1, 0], tint(M.black, '#1e1a14'), { tess: 99 });
    for (const dz of doorZ) for (const sd of [-1, 1]) { const x = sd < 0 ? hx0 + 0.35 : hx1 - 0.35, w = wr.range(0.18, 0.32); k.quad([x - w / 2, y0 + 0.0028, dz - 0.2], [w, 0, 0.05], [0.03, 0, 0.4], [0, 1, 0], tint(M.black, '#3a3226'), { tess: 99 }); }
  }
  if (!ground) for (let q = 0; q < (k.low ? 3 : 7); q++) {
    const z = wr.range(z0 + 0.5, zs - 0.5), x = wr.range(hx0 + 0.15, hx1 - 0.15), a = wr.range(0, Math.PI), l = wr.range(0.25, 0.7), ux = Math.cos(a) * l, uz = Math.sin(a) * l;
    k.quad([x - ux / 2 + Math.sin(a) * 0.004, y0 + 0.0035, z - uz / 2 - Math.cos(a) * 0.004], [ux, 0, uz], [-Math.sin(a) * 0.008, 0, Math.cos(a) * 0.008], [0, 1, 0], tint(M.black, '#2a241c'), { tess: 99 });
  }
  // peeling paint above the dado: bare plaster patches with a dark lifted rim
  for (let q = 0; q < (k.low ? 3 : 6); q++) {
    const side = q % 2 ? 1 : -1, wx = side < 0 ? hx0 : hx1, w = wr.range(0.22, 0.42), h = wr.range(0.2, 0.4), z = wr.range(z0 + 0.6, zs - 0.6), y = y0 + wr.range(1.5, H - 0.4);
    if (!free(z, w)) continue;
    const n = -side, ox = wx + n * 0.003;
    k.quad([ox, y - h / 2 - 0.015, z + side * (w / 2 + 0.015)], [0, 0, -side * (w + 0.03)], [0, h + 0.03, 0], [n, 0, 0], tint(M.plasterCream, '#ece4d0'), { tess: 99 });   // the curled paint edge, pale
    k.quad([ox + n * 0.002, y - h / 2, z + side * (w / 2)], [0, 0, -side * w], [0, h, 0], [n, 0, 0], tint(M.plasterCream, '#7a6e5c'), { tess: 99 });   // the bare plaster, darker
  }
  // one sure patch on the x1 wall a few metres in, where the corridor camera looks (oversight: 'peeling still doesn't show')
  for (const zt of [z0 + (zs - z0) * 0.28, z0 + (zs - z0) * 0.4, z0 + (zs - z0) * 0.55]) if (free(zt, 0.45)) {
    const w = 0.4, h = 0.34, y = y0 + 1.72, ox = hx1 - 0.003;
    k.quad([ox, y - h / 2 - 0.02, zt - w / 2 - 0.02], [0, 0, w + 0.04], [0, h + 0.04, 0], [-1, 0, 0], tint(M.plasterCream, '#ece4d0'), { tess: 99 });
    k.quad([ox - 0.002, y - h / 2, zt - w / 2], [0, 0, w], [0, h, 0], [-1, 0, 0], tint(M.plasterCream, '#6e6252'), { tess: 99 });
    k.quad([ox - 0.003, y - h / 2 - 0.12, zt - 0.05], [0, 0, 0.1], [0, 0.12, 0], [-1, 0, 0], tint(M.plasterCream, '#6e6252'), { tess: 99 });   // a drip of it lower down
    break;
  }
  // ground floor: a bulb inside the inner door so the hex tile reads (the street end was the only source)
  if (ground) P.bareBulb(k, cx, z0 + 1.3, y0 + H, 1.5);
  // a moulded dado rail on both walls (a bead over a flat), broken at the door casings
  for (const [wx, n] of [[hx0, 1], [hx1, -1]] as [number, number][]) { let za = z0 + 0.05;
    for (const e of [...doorZ.map((d) => [d - 0.55, d + 0.55]), [zs - 0.05, zs]].sort((a, b) => a[0] - b[0])) { if (e[0] - za > 0.2) { k.box(Math.min(wx, wx + n * 0.022), y0 + 1.17, za, Math.max(wx, wx + n * 0.022), y0 + 1.23, e[0], tint(M.woodDark, '#2a2018'), { occlude: false }); k.box(Math.min(wx, wx + n * 0.035), y0 + 1.2, za, Math.max(wx, wx + n * 0.035), y0 + 1.225, e[0], tint(M.woodDark, '#3a2c20'), { occlude: false }); } za = e[1]; } }
  // the cast radiator on the floor between two doors, its riser into the wall and the ceiling
  { const len = 0.9; for (const z of [zs - 1.6, (z0 + zs) / 2, z0 + 1.6]) if (free(z, len + 0.2)) {
    k.at(y0, () => P.radiator(k, { x: hx0 + 0.05, z: z + len / 2, yaw: Math.PI / 2 }, len));
    k.tube([hx0 + 0.06, y0, z - len / 2 - 0.08], [hx0 + 0.06, y0 + H, z - len / 2 - 0.08], 0.022, tint(M.enamelCream, '#c8bca0'), 6);   // riser
    k.tube([hx0 + 0.06, y0 + 0.2, z - len / 2 - 0.08], [hx0 + 0.13, y0 + 0.2, z - len / 2 + 0.02], 0.016, tint(M.enamelCream, '#c8bca0'), 6);   // elbow into the radiator
    break; } }
  // at the doors: a mat here, the milk bottles there, a folded paper
  for (const dz of doorZ) for (const side of [-1, 1]) {
    const wx = side < 0 ? hx0 : hx1, t = wr.next();
    if (t < 0.35) k.box(wx - side * 0.05 - 0.22, y0, dz - 0.35, wx - side * 0.05 + 0.22, y0 + 0.012, dz + 0.35, tint(M.fabricBrown, wr.pick(['#5a4430', '#3a3a2a', '#6a2a20'])), { occlude: false });
    else if (t < 0.5) for (let q = 0; q < wr.int(1, 3); q++) k.cyl(wx - side * 0.12, y0, dz + 0.5 + q * 0.09, 0.035, 0.22, tint(M.glass, '#e8ecec'), 7, { r1: 0.025 });
    else if (t < 0.6) k.box(wx - side * 0.3 - 0.12, y0, dz + 0.2, wx - side * 0.3 + 0.12, y0 + 0.03, dz + 0.5, M.newsprint, { occlude: false });
  }
  if (!ground && wr.chance(0.6)) k.at(y0, () => P.trashCan(k, hx1 - 0.3, zs - 0.45));
  k.use(pv);
}

export function genPigeonRoof(c: GenCtx) {
  const { k, r } = c;
  const { L, Lh } = genTenement(c, false, 'tenement', [], { coreW: 2.7, hallW: 1.5, perSide: 3, doorMats: DOOR_PAINT, kick: tint(M.chrome, '#b0a890'), casing: tint(M.woodDark, '#2e2016'), wall: M.dadoTenement, floor: tint(M.linoGreen, '#5a6048', { wear: 0.7 }) });
  { const hz0 = WALL_T + 0.6, hz1 = L.zs - 0.2, dz = [0, 1, 2].map((q) => hz0 + 0.9 + (q * (hz1 - 0.6 - hz0 - 0.9)) / 2);
    for (const cc of k.cells) { const m = /^floor(\d+)$/.exec(cc.name); if (!m) continue; const f = +m[1];
      walkupHall(k, cc.id, f * L.fh, L.fh, Lh.x0, Lh.x1, L.zs, f === 0 ? WALL_T + L.vest + 0.1 : WALL_T, f === 0, f === 0 ? [] : dz); } }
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
