/**
 * The way over the roofs behind the Hotel Arden (M8 "Back Stairs"): up the fire escape on the hotel's rear wing on W 39th, across the 2 m
 * shaft to the lower roof next door, past its water tank, through the stairhead and down five flights to the street. Exteriors draw the
 * walls, the roofs, the tank and its platform (garment/arden.ts CHASE, docs/exteriors/m8_collision.json: the numbers here are theirs, in
 * world metres); this room makes all of it solid and builds what one touches: the escape, the cans, the stairhead with its door, the stair.
 * The old map shells of the two buildings stand higher than these roofs; tools/interiors/bakeCuts.ts opens them along the way.
 * Placed by tools/interiors/m8Roofs.ts, only together with exteriors' Garment District fronts.
 */
import { M, tint, type Mat } from '../../kit/materials';
import type { Kit } from '../../kit/Kit';
import * as P from '../../kit/props';
import * as S70 from '../../kit/seventies';
import { turned } from '../sliceHero';
import { smokeStain } from '../../kit/wear';
import { type GenCtx } from '../common';

type V3 = [number, number, number];
/** world numbers (exteriors): the wing's front and sides, floors over its base, the two roofs, the shaft, what stands on the low roof */
export const M8 = {
  door: -936.9, front: -1297.78, back: -1264.38, wing: [-933, -927.06], low: [-942.6, -934.99], wingRoof: 17.098, lowRoof: 16.015, base: -1.902, floors: [4.608, 8.293, 11.737, 14.94],
  bulkhead: { x: [-941.6, -939], z: [-1274.5, -1270.5], h: 2.7 }, deck: { x: [-941.4, -937.4], z: [-1285.6, -1281.6], y: 18.615 }, tank: { x: [-940.6, -938.2], z: [-1284.8, -1282.4], h: 4.05 },
} as const;
const IRON = tint(M.steel, '#2b2b29', { wear: 1 }), RUST = tint(M.steel, '#5a3a28', { wear: 1 }), BRICK = tint(M.brick, '#6e4436', { wear: 0.8 }), TIN = tint(M.steel, '#4c5650', { wear: 0.9 }), WALLP = tint(M.dadoTenement, '#bcb191', { wear: 1 });

export function genArdenRoofs(c: GenCtx) {
  const { k, unit: u } = c, low = k.low, X = (x: number) => x - (M8.door - u.door.t), Z = (z: number) => z - M8.front, Y = (y: number) => y - u.y;
  const WR = Y(M8.wingRoof), LR = Y(M8.lowRoof), w0 = X(M8.wing[0]), w1 = X(M8.wing[1]), l0 = X(M8.low[0]), l1 = X(M8.low[1]), D = Z(M8.back);
  const roof = k.cell('m8_roofs', [l0 - 0.2, -0.1, -2.2, X(-910), WR + 7, D + 0.3], 0, true); k.unitOf(roof, 'interior.arden_roofs'); k.use(roof);
  const solid = (x0: number, y0: number, z0: number, x1: number, y1: number, z1: number) => k.collider({ c: [(x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2], h: [Math.abs(x1 - x0) / 2, Math.abs(y1 - y0) / 2, Math.abs(z1 - z0) / 2], yaw: 0 });

  // ------------------------------------------------ what exteriors draw, made solid
  solid(w0, -2, 0, w1, WR, Z(-1283.11)); solid(w0, -2, Z(-1283.11), X(-923.82), WR, D); solid(X(-923.82), -2, Z(-1281.84), X(-910.08), WR, Z(-1267.51)); solid(X(-923.82), WR - 0.15, Z(-1283.11), X(-910.45), WR, Z(-1281.84));   // (the Arden's own rooms and fire stair reach 1.2 m into the wing: over them only its roof)
  // what exteriors set on the two roofs (31 Dec): a skylight and a chimney on each
  for (const [a, b, c1, d, y, h] of [[-920.1, -916.7, -1276.4, -1274.5, WR, 0.8], [-911.8, -910.8, -1269.5, -1268.5, WR, 2], [-941.4, -939.4, -1293.6, -1290.8, LR, 0.85], [-936.7, -935.7, -1266.5, -1265.5, LR, 2]]) solid(X(a), y - 0.05, Z(c1), X(b), y + h, Z(d));
  solid(l1, -2, D - 0.15, w0, 6, D + 0.15);   // the shaft's end
  const B = { x0: X(M8.bulkhead.x[0]), x1: X(M8.bulkhead.x[1]), z0: Z(M8.bulkhead.z[0]), z1: Z(M8.bulkhead.z[1]) }, T = 0.35;   // the low roof is a slab with a hole at the stairhead; the shop and the hall are under it
  solid(l0, LR - T, 0, l1, LR, B.z0); solid(l0, LR - T, B.z1, l1, LR, D); solid(l0, LR - T, B.z0, B.x0, LR, B.z1); solid(B.x1, LR - T, B.z0, l1, LR, B.z1);
  solid(l0, LR, D - 0.05, l1, LR + 6, D + 0.25);   // the loft's next step, 27 m up, closes the roof on the south
  solid(l0 - 0.25, LR, 0, l0, LR + 6, D);   // and the neighbor's wall on the west
  { const q = M8.deck, a = X(q.x[0]), b = X(q.x[1]), e = Z(q.z[0]), f = Z(q.z[1]), t = Y(q.y); solid(a, t - 0.16, e, b, t, f); for (const x of [a + 0.12, b - 0.12]) for (const z of [e + 0.12, f - 0.12]) solid(x - 0.08, LR, z - 0.08, x + 0.08, t, z + 0.08); solid(X(M8.tank.x[0]), t, Z(M8.tank.z[0]), X(M8.tank.x[1]), t + M8.tank.h, Z(M8.tank.z[1])); }

  // ------------------------------------------------ the fire escape: a balcony a floor, a stair between, the last one to the roof
  const A = w0 + 0.2, E = w1 - 0.14, OUT = -1.7, MID = -0.8, /* two lanes the player fits in: he is 70 cm wide (0.32 m and a skin of 3 cm a side), and at 74 cm between centers the rails left him 66 */ lv = [...M8.floors.map((h) => Y(M8.base + h) + 0.08), WR];
  const bar = (a: V3, b: V3, r: number, m: Mat = IRON) => k.tube(a, b, r, m, low ? 4 : 5);
  /** a stretch of walkway: flat-bar grating on an angle frame, solid */
  const grate = (x0: number, z0: number, x1: number, z1: number, y: number) => { if (x1 - x0 < 0.05) return; solid(x0, y - 0.07, z0, x1, y, z1); for (const z of [z0, z1]) k.box(x0, y - 0.07, z - 0.02, x1, y, z + 0.02, IRON, { occlude: false }); for (const x of [x0, x1]) k.box(x - 0.02, y - 0.07, z0, x + 0.02, y, z1, IRON, { occlude: false }); const n = Math.max(2, Math.round((z1 - z0) / (low ? 0.24 : 0.09))); for (let q = 1; q < n; q++) { const z = z0 + (z1 - z0) * q / n; k.box(x0, y - 0.035, z - 0.007, x1, y, z + 0.007, q % 7 === 3 ? RUST : IRON, { occlude: false }); } };
  const rail = (a: [number, number], b: [number, number], y: number) => { const L = Math.hypot(b[0] - a[0], b[1] - a[1]); if (L < 0.1) return; bar([a[0], y + 0.95, a[1]], [b[0], y + 0.95, b[1]], 0.019); bar([a[0], y + 0.14, a[1]], [b[0], y + 0.14, b[1]], 0.012); const n = Math.max(1, Math.round(L / (low ? 0.45 : 0.15))); for (let q = 0; q <= n; q++) { const t = q / n, x = a[0] + (b[0] - a[0]) * t, z = a[1] + (b[1] - a[1]) * t; bar([x, y, z], [x, y + 0.95, z], q === 0 || q === n ? 0.02 : 0.008); } k.collider({ c: [(a[0] + b[0]) / 2, y + 0.5, (a[1] + b[1]) / 2], h: [Math.max(0.03, Math.abs(b[0] - a[0]) / 2), 0.5, Math.max(0.03, Math.abs(b[1] - a[1]) / 2)], yaw: 0 }); };
  const run0 = A + 0.75, lad = E - 0.62;   // every stair starts at the west end and arrives at the east; the drop ladder hangs at the east end of the first balcony
  k.asArch(() => lv.forEach((y, i) => {
    const top = i === lv.length - 1, below = i > 0 ? y - lv[i - 1] : 0, len = (h: number) => Math.min(3.6, h * 0.98), end = run0 + len(below), hole0 = i ? end - 2.3 : E;   // the opening over the stair that comes up
    if (top) { grate(end, OUT, E, 0.05, y); rail([end + 0.02, OUT], [E, OUT], y); rail([E, OUT], [E, 0], y); rail([end, OUT + 0.02], [end, OUT + 0.02], y); rail([end, MID], [end, 0], y); }
    else {
      grate(A, MID, E, -0.03, y); if (i) { grate(A, OUT, hole0, MID, y); grate(end, OUT, E, MID, y); rail([hole0, MID], [end, MID], y); rail([hole0, OUT], [hole0, MID], y); } else grate(A, OUT, E, MID, y);
      if (i) rail([A, OUT], [E, OUT], y); else { rail([A, OUT], [lad - 0.32, OUT], y); rail([lad + 0.32, OUT], [E, OUT], y); } rail([A, OUT], [A, 0], y); rail([E, OUT], [E, 0], y); }
    if (!top || true) for (const x of [A + 0.25, (A + E) / 2, E - 0.25]) if (!top || x > end) { bar([x, y - 0.95, 0], [x, y - 0.08, OUT + 0.12], 0.024); bar([x, y - 0.09, 0], [x, y - 0.09, OUT], 0.018); }
    if (top) return;
    // the stair to the next balcony in the outer lane: open treads between two flat stringers, a handrail
    const up = lv[i + 1], L = len(up - y), n = Math.round((up - y) / 0.2), za = OUT + 0.06, zb = MID - 0.02;
    for (const z of [za, zb]) k.beam([run0, y - 0.02, z], [run0 + L, up - 0.02, z], 0, 0.012, 0.085, IRON);
    for (let q = 1; q <= n; q++) { const x = run0 + L * (q - 0.5) / n, yy = y + (up - y) * q / n; k.box(x - 0.11, yy - 0.025, za, x + 0.11, yy, zb, q % 5 === 2 ? RUST : IRON, { occlude: false }); }
    for (const z of [za, zb]) { bar([run0, y + 0.88, z], [run0 + L, up + 0.88, z], 0.017); for (let q = 0; q <= (low ? 2 : 5); q++) { const t = q / (low ? 2 : 5); bar([run0 + L * t, y + (up - y) * t, z], [run0 + L * t, y + (up - y) * t + 0.88, z], 0.012); } }
    const pitch = Math.atan2(up - y, L), yaw = Math.PI / 2; k.collider({ c: [run0 + L / 2, (y + up) / 2 - 0.09, (za + zb) / 2], h: [(zb - za) / 2, 0.08, Math.hypot(L, up - y) / 2 + 0.04], yaw, pitch }); for (const z of [za - 0.02, zb + 0.02]) { const f = 0.12; /* solid from a step above its foot: he turns in there */ k.collider({ c: [run0 + L * (0.5 + f / 2), (y + up) / 2 + (up - y) * f / 2 + 0.5, z], h: [0.02, 0.42, Math.hypot(L, up - y) * (1 - f) / 2 - 0.15], yaw, pitch }); }
  }));
  // lived on: a geranium pot, a milk bottle, a mop, washing on a line under the third balcony
  { const [, y2, y3] = lv, z = -0.3; turned(k, A + 0.3, z, [[0.07, y2], [0.1, y2 + 0.16], [0.11, y2 + 0.17]], tint(M.brick, '#a85a38', { wear: 0 }), 10); for (let q = 0; q < 6; q++) { const a = q * 1.05; k.tube([A + 0.3, y2 + 0.16, z], [A + 0.3 + Math.cos(a) * 0.09, y2 + 0.32 + (q % 3) * 0.04, z + Math.sin(a) * 0.09], 0.004, tint(M.fabricOlive, '#47632f'), 3); turned(k, A + 0.3 + Math.cos(a) * 0.09, z + Math.sin(a) * 0.09, [[0.01, y2 + 0.31 + (q % 3) * 0.04], [0.03, y2 + 0.34 + (q % 3) * 0.04], [0.01, y2 + 0.365 + (q % 3) * 0.04]], tint(M.paper, '#b2302a'), 6); }
    bar([A, y3 + 0.9, OUT + 0.1], [E, y3 + 0.9, -0.1], 0.003, tint(M.paper, '#c8c0a8')); for (let q = 0; q < 4; q++) { const t = 0.12 + q * 0.17, x = A + (E - A) * t, zz = OUT + 0.1 - t * (OUT + 0.2), m = tint(M.fabricCamel, ['#d8d0bc', '#7a8ea0', '#d8d0bc', '#a8746a'][q]); k.surface(3, 3, (i, j) => [x + i * 0.13, y3 + 0.9 - j * 0.16, zz + 0.02 * Math.sin(i * 2 + j) + i * 0.03], [x, y3, zz - 5], m); k.surface(3, 3, (i, j) => [x + i * 0.13, y3 + 0.9 - j * 0.16, zz + 0.02 * Math.sin(i * 2 + j) + i * 0.03], [x, y3, zz + 5], m); } }
  // the drop ladder in its guides, a counterweight on a cable; pulled down, its foot is at the pavement
  { const y = lv[0], foot = 2.55, z = OUT - 0.1; k.asArch(() => { for (const e of [-0.21, 0.21]) { k.box(lad + e - 0.02, foot, z - 0.008, lad + e + 0.02, y + 1.0, z + 0.008, RUST, { occlude: false }); bar([lad + e, y + 0.95, z], [lad + e, y + 0.95, z + 0.3], 0.012); } for (let q = 0; foot + 0.15 + q * 0.3 < y + 0.95; q++) bar([lad - 0.21, foot + 0.15 + q * 0.3, z], [lad + 0.21, foot + 0.15 + q * 0.3, z], 0.011, RUST); k.box(lad + 0.28, y - 1.0, z - 0.05, lad + 0.42, y - 0.45, z + 0.05, IRON, { occlude: false }); bar([lad + 0.35, y - 0.45, z], [lad + 0.35, y + 1.05, z], 0.004); bar([lad + 0.35, y + 1.05, z], [lad, y + 1.05, z], 0.004); });
    k.traversal.push({ kind: 'drop_ladder', name: 'tv.arden_fe_ladder', a: [lad, foot, z], b: [lad, y, OUT + 0.45], n: [0, -1], first: 0.15, rung: 0.3, over: 0.95, ground: 0 }); }
  k.traversal.push({ kind: 'fe_stair', name: 'tv.arden_fe_stairs', a: [run0, lv[0], (OUT + MID) / 2], b: [E - 0.6, WR, -0.6], w: 0.7 }, { kind: 'roof_gap', name: 'tv.w39_shaft_gap', a: [w0 + 0.15, WR, 12], b: [l1 - 0.95, LR, 12], n: [-1, 0], w: 24 });
  k.marker('hide', X(-938.2), LR, Z(-1280.9), 'behind the water tank');

  // ------------------------------------------------ the leap: the low roof has a parapet along the shaft, a hand higher than her own roof. Without it one was over at a
  // jog, off the edge and down (tests/leap.test.ts); level with her roof a sprint still did it; so high only a jump does. And what tells her there is a shaft: both edges whitewashed, two lamps over there
  { const PAR = WR + 0.25, wash = tint(M.paintGrey, '#d9d2c0', { wear: 0.5 }), z1 = D - 0.05; solid(l1 - 0.3, LR, 0, l1, PAR, z1);
    k.asArch(() => { k.box(l1 - 0.3, LR - 0.02, 0, l1, PAR - 0.07, z1, BRICK); k.box(l1 - 0.36, PAR - 0.07, -0.02, l1 + 0.05, PAR, z1, wash); k.box(l1 - 0.004, PAR - 0.3, 0, l1 + 0.006, PAR - 0.07, z1, wash, { occlude: false }); k.box(w0 - 0.03, WR - 0.14, 0, w0 + 0.28, WR + 0.03, z1, wash, { occlude: false });
      // two bulbs under tin shades on bent pipes over the shaft: they light both edges, the walls below and her own roof (src/interiors/roofLamps.ts puts them in the lamp field: move both together)
      for (const z of [8.2, 15.6]) { const xp = l1 - 0.15, xb = l1 + 0.3, top = PAR + 1.35, P3: V3[] = [[xp, PAR - 0.05, z], [xp, top - 0.12, z], [xp + 0.12, top, z], [xb, top, z], [xb, top - 0.12, z]]; for (let q = 1; q < P3.length; q++) k.tube(P3[q - 1], P3[q], 0.014, IRON, low ? 5 : 8); k.cyl(xp, PAR, z, 0.045, 0.015, IRON, 10);
        turned(k, xb, z, [[0.03, top - 0.1], [0.05, top - 0.14], [0.15, top - 0.22], [0.155, top - 0.225], [0.14, top - 0.222], [0.04, top - 0.145]], TIN, low ? 10 : 18, false); k.cyl(xb, top - 0.27, z, 0.035, 0.1, tint(M.bulb, '#ffce90', { e: 1.4 }), 10); k.light(xb, top - 0.3, z, [1, 0.8, 0.52], 2.4, 'bulb'); } }); }

  // ------------------------------------------------ the shaft's mouth: ash cans, two on their feet, one over
  { const z = 0.55; const can = (x: number, zz: number, h = 0.68) => { turned(k, x, zz, [[0.2, 0.01], [0.23, h * 0.5], [0.245, h], [0.255, h + 0.015]], tint(M.steel, '#7c807c', { wear: 1 }), 14, false); turned(k, x, zz, [[0.265, h + 0.01], [0.25, h + 0.06], [0.05, h + 0.1], [0.05, h + 0.13]], tint(M.steel, '#8a8e88', { wear: 1 }), 14); solid(x - 0.21, 0, zz - 0.21, x + 0.21, h + 0.08, zz + 0.21); }; for (const [x, dz] of [[l1 + 0.3, 0], [l1 + 0.82, 0.06], [w0 - 0.3, 0.02], [w0 - 0.82, 0.1]]) can(x, z + dz);
    k.traversal.push({ kind: 'vault', name: 'tv.w39_shaft_cans', a: [l1 + 0.3, 0, z], b: [w0 - 0.3, 0, z], n: [0, -1], h: 0.8 }); }

  // ------------------------------------------------ the tank's ladder (exteriors draw it) and a hatch for the stairhead
  { const x = X(-940.7), z = Z(M8.deck.z[0]) - 0.08; k.traversal.push({ kind: 'ladder', name: 'tv.w39_watertank', a: [x, LR, z], b: [x, Y(M8.deck.y), z + 0.55], n: [0, -1], first: 0.3, rung: 0.32, over: 0.9 }); }
  stairhead(k, u.id, B, LR, X, Z, low);
}

/** The brick stairhead on the roof, its tin door to the tank side, five double flights round a narrow well, the hall to W 39th */
function stairhead(k: Kit, id: string, B: { x0: number; x1: number; z0: number; z1: number }, LR: number, X: (v: number) => number, Z: (v: number) => number, low: boolean) {
  void Z; const roofCell = k.cur, t = 0.15, x0 = B.x0 + t, x1 = B.x1 - t, z0 = B.z0 + t, z1 = B.z1 - t, H = M8.bulkhead.h, dc = (x0 + x1) / 2, dw = 0.9, xm = (x0 + x1) / 2;
  k.asArch(() => { const V = { x0: B.x0 - 0.02, x1: B.x1 + 0.02, z0: B.z0 - 0.02, z1: B.z1 + 0.02 } /* just outside the one exteriors draw: in one plane the two flickered */, O = (a: number, y0: number, b: number, c: number, y1: number, d: number, m: Mat) => k.box(a, y0, b, c, y1, d, m, { collide: true, occlude: true });
    O(V.x0, LR - 0.1, V.z0, dc - dw / 2, LR + H, V.z0 + 0.1, BRICK); O(dc + dw / 2, LR - 0.1, V.z0, V.x1, LR + H, V.z0 + 0.1, BRICK); O(dc - dw / 2, LR + 2.1, V.z0, dc + dw / 2, LR + H, V.z0 + 0.1, BRICK); O(V.x0, LR - 0.1, V.z1 - 0.1, V.x1, LR + H, V.z1, BRICK); O(V.x0, LR - 0.1, V.z0 + 0.1, V.x0 + 0.1, LR + H, V.z1 - 0.1, BRICK); O(V.x1 - 0.1, LR - 0.1, V.z0 + 0.1, V.x1, LR + H, V.z1 - 0.1, BRICK);
    k.box(B.x0 - 0.08, LR + H, B.z0 - 0.08, B.x1 + 0.08, LR + H + 0.12, B.z1 + 0.08, tint(M.tar, '#211e1b'), { collide: true }); k.box(dc - dw / 2 - 0.1, LR - 0.02, B.z0 - 0.12, dc + dw / 2 + 0.1, LR + 0.06, B.z0 + 0.1, tint(M.concrete, '#8a8274'), { occlude: false });
    P.pbox(k, { x: dc + 0.75, z: B.z0, yaw: 0 }, -0.07, LR + 2.0, -0.16, 0.07, LR + 2.12, 0, IRON, { occlude: false }); k.cyl(dc + 0.75, LR + 1.86, B.z0 - 0.11, 0.06, 0.13, tint(M.bulb, '#ffce90', { e: 1.1 }), 8); k.light(dc + 0.6, LR + 1.85, B.z0 - 0.5, [1, 0.8, 0.52], 2.2, 'bulb'); });
  const st = k.cell('m8_stair', [x0, 0, z0, x1, LR + H - 0.05, z1], 0); k.unitOf(st, 'interior.arden_roofs'); k.portalRect(roofCell, st, dc - dw / 2, B.z0, dc + dw / 2, B.z0, LR, LR + 2.1);
  k.door(`${id}:roof`, dc - dw / 2, LR, B.z0 + 0.05, dw, 2.08, 0, -1, { cellA: st, cellB: roofCell, mat: TIN }); k.traversal.push({ kind: 'hatch', name: 'tv.w39_bulkhead', a: [dc, LR, B.z0 - 0.6], b: [dc, LR, z0 + 0.5], n: [0, -1], w: dw, h: 2.05 });
  k.use(st); k.setCondition(1); const hx0 = X(-937.75), hx1 = X(-936.05), za = z0, zb = za + 0.95, zc = z1 - 0.85 /* a landing he turns on with room to spare; the treads are 21 cm */, storeys = 5, sh = LR / storeys, w = xm - x0 - 0.04;
  k.room(x0, z0, x1, z1, 0, LR + H - 0.05, { floor: tint(M.hexWhite, '#b8ae98', { wear: 0.6 }), wall: WALLP, ceiling: M.ceilingPlaster }, { z0: [{ s0: dc - dw / 2 - x0, s1: dc + dw / 2 - x0, y0: LR, y1: LR + 2.1 }], x1: [{ s0: 0.02, s1: 0.93, y0: 0, y1: 2.2 }] });
  const TREAD = tint(M.marble, '#8d8676', { wear: 1 }), SIDE = tint(M.paintBrown, '#3c2a1e');
  for (let s = 0; s < storeys; s++) { const y = s * sh, ym = y + sh / 2; k.stair(x1, zb, 0, 1, w, y, ym, SIDE, { run: (zc - zb) / Math.max(2, Math.round(sh / 2 / 0.19)), nosing: TREAD, rail: 'left', railMat: M.woodDark, soffit: tint(M.ceilingPlaster, '#8a806a') }); k.stair(x0, zc, 0, -1, w, ym, y + sh, SIDE, { run: (zc - zb) / Math.max(2, Math.round(sh / 2 / 0.19)), nosing: TREAD, rail: 'left', railMat: M.woodDark, soffit: tint(M.ceilingPlaster, '#8a806a') });
    k.box(x0, ym - 0.12, zc, x1, ym, z1, TREAD, { collide: true }); k.box(x0, y + sh - 0.12, za, x1, y + sh, zb, TREAD, { collide: true });
    P.bareBulb(k, xm, zb - 0.45, y + sh - 0.12, s === 2 ? 0 : 3.2); if (s > 0) { k.box(x0 + 0.005, y + 0.02, za + 0.06, x0 + 0.03, y + 2.0, za + 0.86, tint(M.paintBrown, '#4a3626'), { occlude: false }); k.cyl(x0 + 0.05, y + 1.0, za + 0.78, 0.022, 0.04, M.chrome, 8); S70.numberPlate(k, x0 + 0.034, y + 1.55, za + 0.46, 1, 0, `${s + 1}`, 0.12, 0.08); } }
  // a wired-glass skylight in the stairhead's roof: gray day down the well, dark at night
  k.box(xm - 0.55, LR + H - 0.075, z0 + 1.3, xm + 0.55, LR + H - 0.055, z1 - 1.2, tint(M.steel, '#4a4a44'), { occlude: false }); for (const q of [-0.36, 0, 0.36]) k.box(xm + q - 0.15, LR + H - 0.085, z0 + 1.36, xm + q + 0.15, LR + H - 0.074, z1 - 1.26, tint(M.bulb, '#cdd6d8', { e: 0.55 }), { occlude: false });
  k.light(xm, LR + H - 0.5, (z0 + z1) / 2, [0.8, 0.88, 1], 2.4, 'window');
  k.marker('hide', xm, 2.5 * sh, z1 - 0.4, 'the turn of the stair under the dead bulb'); smokeStain(k, x1 - 0.004, zb, x1 - 0.004, zc, -1, 0, 0.9, 2.2);
  // the hall: narrow, dado and hex tile, mail boxes, a carriage, the street door
  const hall = k.cell('m8_hall', [x1 + 0.02, 0, 0, hx1, 2.75, zb + 0.05], 0); /* with the passage to the stair in its box: from there nothing but the roof's cell was found, no room was drawn, and one saw the street through the building */ k.unitOf(hall, 'interior.arden_roofs'); k.portalRect(hall, st, x1 + 0.05, za + 0.02, x1 + 0.05, za + 0.93, 0, 2.2); k.use(hall);
  const o = { s0: DT - DW / 2 - hx0, s1: DT + DW / 2 - hx0, y0: 0, y1: 2.25, depth: 0.12 };
  k.room(hx0, 0.12, hx1, zb, 0, 2.75, { floor: tint(M.hexWhite, '#c4bba6', { wear: 0.6 }), wall: WALLP, ceiling: M.ceilingPlaster }, { z0: [o], x0: [{ s0: zb - (za + 0.93), s1: zb - (za + 0.02), y0: 0, y1: 2.2 }] });
  // the passage between hall and stair
  k.box(x1, 0, za, hx0, 0.004, za + 0.95, tint(M.hexWhite, '#c4bba6', { wear: 0.6 }), { occlude: false }); solid2(k, x1, -0.2, za, hx0, 0, za + 0.95); for (const z of [za - 0.02, za + 0.95]) k.box(x1, 0, z, hx0, 2.2, z + 0.02, WALLP, { collide: true }); k.box(x1, 2.2, za - 0.02, hx0, 2.24, za + 0.97, M.ceilingPlaster, { occlude: false });
  k.door(`${id}:street`, DT - DW / 2, 0, 0.1, DW, 2.2, 0, -1, { street: true, glazed: true, cellA: hall, cellB: -1, mat: tint(M.paintDarkGreen, '#26322a') }); k.portalRect(hall, -1, DT - DW / 2, 0, DT + DW / 2, 0, 0, 2.25);
  for (const z of [2.6, 7.2, 11.8, 16.4, 21]) P.bareBulb(k, (hx0 + hx1) / 2, z, 2.75, z === 16.4 ? 0 : 3.4); P.mailboxes(k, { x: hx0 + 0.02, z: 2.2, yaw: -Math.PI / 2 }, 4, 3); P.radiator(k, { x: hx1 - 0.12, z: 1.4, yaw: Math.PI / 2 }, 0.7);
  for (const z of [5.2, 11.4, 17.2]) { k.box(hx1 - 0.03, 0.02, z, hx1 - 0.005, 2.02, z + 0.82, tint(M.paintBrown, '#4a3626'), { occlude: false }); k.cyl(hx1 - 0.05, 1.0, z + 0.1, 0.022, 0.04, M.chrome, 8); } if (!low) for (const y of [2.55, 2.64]) k.tube([hx0 + 0.14, y, 0.2], [hx0 + 0.14, y, zb], 0.03, tint(M.steel, '#7a7468'), 6);
  k.marker('spawn', DT, 0, 1.3, 'entry'); k.use(roofCell);
}
const DW = 0.95, DT = 1;   // the street door: its width, its place along the unit (tools/interiors/m8Roofs.ts)
const solid2 = (k: Kit, x0: number, y0: number, z0: number, x1: number, y1: number, z1: number) => k.collider({ c: [(x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2], h: [(x1 - x0) / 2, (y1 - y0) / 2, (z1 - z0) / 2], yaw: 0 });
