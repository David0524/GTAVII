/**
 * Feld Frocks, the 9th-floor loft on W 37th St (content: interior.feld_loft; M4 "Surcharge" o1), a dress contractor's shop,
 * 1974. Street hall with the building directory and the freight elevator; the 9th floor is one room, 18 x 13 m: cutting
 * tables down the left, three double rows of machines under hung tubes with their power dropped from the ceiling, the
 * pressing corner, Feld's half-glazed office, racks of finished dresses at the freight door and the time clock.
 * Reference sheet: references/contact/pass2_loft.jpg (OWI and NCLC garment shops, public domain) for layout and clutter.
 */
import { M, tint, type Mat } from '../../kit/materials';
import type { Kit, Opening } from '../../kit/Kit';
import * as P from '../../kit/props';
import * as D from '../../kit/dress';
import * as G from '../../kit/propsGap';
import { type GenCtx, WALL_T, PARTY, fitRect, coarse, bayWindowSpans, floorWindowY } from '../common';
import { coreFacade, stairTower } from '../vertical';
import { towerLayout } from '../../layout';
import { grime } from '../grime';

const WALL = tint(M.plasterCream, '#cdc3a6', { wear: 0.9 }), DADO = tint(M.plasterGreen, '#76816a', { wear: 0.9 }), PAINT = tint(M.paintGrey, '#8a907c'), PAINT_D = tint(M.paintGrey, '#5f6a57'), STEEL = tint(M.steel, '#6a6a62'), BENCH = tint(M.wood, '#8a6a44', { wear: 0.8 });
const IRON = tint(M.enamelWhite, '#46524a'), BLACK = tint(M.black, '#191a1a'), CORD = tint(M.black, '#26231f');
/** the week's order: one dress in three colors */
const CLOTH = ['#a8483c', '#3f6673', '#c2963e'].map((h) => tint(M.fabricCamel, h));
const FLOOR = 8;   // the 9th floor

/** cheap position hash: the dressing never touches the shared random stream */
const h2 = (a: number, b: number) => { const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return s - Math.floor(s); };

/** One operator's place on a shared bench. (x, z) is the bench edge at the operator, yaw as for furniture: local -z toward the bench. */
function station(k: Kit, x: number, z: number, yaw: number, cloth: Mat, seed: number) {
  const f = { x, z, yaw }, R = (n: number) => h2(seed, n), T = 0.77;
  // the head: bed plate, column on the right, arm, nose, needle bar, balance wheel
  P.pbox(k, f, -0.24, T, -0.36, 0.24, T + 0.012, -0.17, tint(M.chrome, '#9a9c98'), { occlude: false });
  G.bb(k, f, 0.13, T + 0.01, -0.33, 0.23, T + 0.27, -0.2, IRON, 0.02); G.bb(k, f, -0.2, T + 0.18, -0.315, 0.16, T + 0.28, -0.215, IRON, 0.025); G.bb(k, f, -0.23, T + 0.1, -0.32, -0.14, T + 0.29, -0.21, IRON, 0.02);
  if (!k.low) {
    const W = (lx: number, y: number, lz: number): [number, number, number] => { const c = Math.cos(yaw), s = Math.sin(yaw); return [x + lx * c + lz * s, y, z - lx * s + lz * c]; };
    k.tube(W(-0.185, T + 0.015, -0.265), W(-0.185, T + 0.11, -0.265), 0.006, M.chrome, 5); k.tube(W(0.23, T + 0.22, -0.265), W(0.27, T + 0.22, -0.265), 0.065, tint(M.chrome, '#7d7f7a'), 12);
    // two cones on the thread stand, a gooseneck lamp on every other place
    k.tube(W(0.3, T, -0.42), W(0.3, T + 0.42, -0.42), 0.006, M.chrome, 4);
    for (const [q, y] of [[0, 0.02], [1, 0.2]]) P.pcyl(k, f, 0.3 + (q ? 0.03 : -0.03), T + y, -0.42, 0.034, 0.13, tint(M.paper, ['#e8e0cc', '#a8483c', '#3f6673', '#c2963e'][Math.floor(R(q + 1) * 4)]), 8, { r1: 0.018, occlude: false });
    if (seed % 2) { k.tube(W(0.38, T, -0.3), W(0.36, T + 0.36, -0.34), 0.007, STEEL, 5); k.tube(W(0.36, T + 0.36, -0.34), W(-0.06, T + 0.4, -0.27), 0.007, STEEL, 5); P.pcyl(k, f, -0.08, T + 0.31, -0.27, 0.055, 0.08, STEEL, 9, { r1: 0.03, occlude: false }); }
  }
  // under the bench: motor and treadle
  P.pbox(k, f, 0.08, 0.54, -0.4, 0.28, 0.722, -0.2, BLACK, { occlude: false }); P.pbox(k, f, -0.18, 0, -0.36, 0.18, 0.05, -0.08, STEEL, { occlude: false });
  // the work: a dress panel under the needle falling over the edge, a bundle waiting on the left, finished pieces in a bin
  const sl = -0.28 - R(3) * 0.12; G.bb(k, f, sl, T + 0.012, -0.34, -0.05, T + 0.03, 0.015, cloth, 0.008); G.bb(k, f, sl + 0.02, T - 0.22 - R(4) * 0.18, 0.002, -0.08, T + 0.022, 0.02, cloth, 0.008);
  { const n = 2 + Math.floor(R(5) * 4); for (let q = 0; q < n; q++) P.pbox(k, f, -0.52 + R(q + 6) * 0.03, T + q * 0.022, -0.4, -0.33, T + 0.02 + q * 0.022, -0.12, q % 3 === 2 ? tint(M.paper, '#e4dcc6') : cloth, { occlude: false }); }
}

function racks(k: Kit, x: number, z: number, yaw: number, n: number) { k.asArch(() => { for (let q = 0; q < n; q++) P.rollingRack(k, { x: x + Math.cos(yaw) * q * 1.75, z: z - Math.sin(yaw) * q * 1.75, yaw: yaw + (h2(q, x) - 0.5) * 0.12 }, 1.5, 0.9); }); }

export function genFeldLoft(c: GenCtx) {
  const { k, unit: u } = c, L = towerLayout(u, c.b), x0 = PARTY, X1 = u.w - PARTY, zl = L.zs - 0.15, H0 = 3.6;
  // ---------------------------------------------------------------- street hall
  const hall = k.cell('feld_hall', [x0, 0, WALL_T, X1, H0, zl], 0);
  coreFacade(c, hall, { ...L, fh: H0 }, WALL, M.steel, STEEL, false);
  coarse(k, 2.2, () => k.room(x0, WALL_T, X1, zl, 0, H0, { floor: M.concrete, wall: WALL, ceiling: tint(M.concrete, '#8a867c') }, {}, { skip: ['z0', 'z1'] }));
  k.wall(L.x0, zl, x0, zl, 0, H0, WALL, 1);
  const ex = Math.max(x0 + 1.2, L.x0 - 1.6), f = Math.min(FLOOR, L.floors - 1);
  P.elevatorDoors(k, { x: ex, z: zl - 0.02, yaw: 0 }, 1.6, 2.4, STEEL, true);
  k.elevator('freight', ex, zl + 1.0, [0, f * L.fh], { w: 2.0, d: 1.9, yaw: 0, labels: ['L', `${f + 1}`], panel: tint(M.steel, '#5a5a52') });
  const stairs = coarse(k, 2.2, () => stairTower(c, L, hall, [f], WALL));
  k.use(hall);
  k.at(0, () => {
    racks(k, x0 + 0.9, zl - 1.0, 0, 1); D.cartonQueue(k, { x: x0 + 0.05, z: zl - 2.2, yaw: Math.PI / 2 }, 4.0); D.handTruck(k, { x: X1 - 1.0, z: WALL_T + 2.2, yaw: 0.2 }); D.boltCart(k, { x: x0 + 3.4, z: zl - 3.4, yaw: 0.15 }); D.pallet(k, X1 - 1.2, 0, WALL_T + 4.0, 0.08);
  });
  k.box(X1 - 0.03, 1.0, WALL_T + 0.9, X1 - 0.01, 2.0, WALL_T + 1.7, M.black, { occlude: false }); k.artSlot('sign', X1 - 0.04, 1.5, WALL_T + 1.3, 0.74, 0.94, -1, 0, undefined, undefined, 'int.feld.directory'); k.art[k.art.length - 1].text = '3 REGAL BUTTON|5 M & S TRIM|7 KAY-LOU SPORT|9 FELD FROCKS|12 ACE PLEATING';
  D.ceilingPipes(k, x0, WALL_T, X1, zl, H0); D.litter(k, x0 + 0.4, WALL_T + 0.4, X1 - 0.4, zl - 0.4, 0, 16);
  for (let z = WALL_T + 2; z < zl; z += 4) P.fluorescent(k, (x0 + X1) / 2, z, H0, 1.22, 2.6, 0);
  k.marker('spawn', u.door.t, 0, WALL_T + 1.4, 'the loft building on W 37th St');
  // ---------------------------------------------------------------- the ninth floor
  const y0 = f * L.fh, H = L.fh - 0.25;
  const rc = fitRect(c.ring, [x0, WALL_T, X1, zl], [x0 - 8.8, WALL_T, X1, zl], [], 0.3), a = Math.min(x0, rc[0] < X1 ? rc[0] : x0), W = X1 - a;
  const loft = k.cell('feld_loft', [a, y0, WALL_T, X1, y0 + H, zl], f); k.unitOf(loft, 'interior.feld_loft'); k.fillOf(loft, 0.55); k.use(loft);
  const [wy0, wy1] = floorWindowY(c, f), sill = Math.max(y0 + 0.75, wy0), head = Math.min(y0 + H - 0.25, wy1);
  const wins = bayWindowSpans(c, a, X1), wo: Opening[] = wins.map(([s, e]) => ({ s0: s - a, s1: e - a, y0: sill, y1: head, depth: 0.3 }));
  k.box(a, y0 - 0.25, WALL_T, X1, y0, zl, M.concrete, { collide: true, faces: 0b000100 });
  k.room(a, WALL_T, X1, zl, y0, y0 + H, { floor: tint(M.planksWorn, '#b39a76', { wear: 0.95 }), wall: WALL, ceiling: tint(M.tin, '#b9b09a', { wear: 0.9 }) }, { z0: wo }, { skip: ['z1'], dado: DADO });
  k.wall(L.x0, zl, a, zl, y0, y0 + H, WALL, 1, [], { collide: true });
  k.portalRect(stairs[f], loft, L.x0 + 0.2, zl, L.x0 + 1.1, zl, y0, y0 + 2.1);
  for (const [s, e] of wins) {
    k.portalRect(loft, -1, s, WALL_T, e, WALL_T, sill, head); k.light((s + e) / 2, (sill + head) / 2, WALL_T + 0.5, [0.86, 0.93, 1.0], 2.4, 'window'); k.box(s, sill, WALL_T - 0.02, e, head, WALL_T - 0.01, M.glass, { glass: true, occlude: false });
    k.box(s - 0.06, sill - 0.05, WALL_T, e + 0.06, sill, WALL_T + 0.14, tint(M.wood, '#7a725c'), { occlude: false });
    const m = (sill + head) / 2; k.box(s, m - 0.025, WALL_T - 0.04, e, m + 0.025, WALL_T + 0.01, PAINT_D, { occlude: false }); k.box((s + e) / 2 - 0.02, sill, WALL_T - 0.04, (s + e) / 2 + 0.02, head, WALL_T + 0.01, PAINT_D, { occlude: false });
    k.at(y0, () => P.radiator(k, { x: (s + e) / 2, z: WALL_T + 0.14, yaw: Math.PI }, Math.min(1.1, e - s - 0.1)));
  }
  const cut0 = a + 1.45, cut1 = a + 4.0, cutL = Math.min(7.2, zl - 5.4), sx0 = a + 6.3, N = Math.max(3, Math.floor((X1 - 1.3 - sx0) / 1.3)), sx1 = sx0 + N * 1.3;
  k.at(y0, () => {
    // ---- the cutting tables: a lay of cloth under brown-paper markers, the straight knife, shears, chalk, weights
    for (const [t, x] of [cut0, cut1].entries()) {
      const z = WALL_T + 1.1; P.cuttingTable(k, { x, z, yaw: -Math.PI / 2 }, cutL); D.cuttingTableTop(k, { x, z, yaw: -Math.PI / 2 }, cutL, 0.92);
    void t; }
    for (let q = 0; q < 3; q++) D.scrapBin(k, a + 2.72, WALL_T + 2.2 + q * 2.4);
    D.scraps(k, a + 0.4, WALL_T + 0.8, a + 5.6, WALL_T + cutL + 1.4, 0, k.low ? 20 : 70);
    // the patterns: brown card on hooks down the left wall
    for (let q = 0; q < (k.low ? 7 : 18); q++) { const z = WALL_T + 0.9 + q * (cutL / (k.low ? 7 : 18)), w = 0.12 + h2(q, 1) * 0.12, l = 0.55 + h2(q, 2) * 0.5, off = 0.03 + (q % 3) * 0.018; k.box(a + off, 2.02 - l, z - w, a + off + 0.006, 2.02, z + w, tint(M.paper, ['#a98a5c', '#b5966a', '#94784e'][q % 3]), { occlude: false }); k.tube([a + 0.005, 2.05, z], [a + off + 0.05, 2.03, z], 0.004, STEEL, 4); }
    k.box(a, 2.04, WALL_T + 0.7, a + 0.025, 2.1, WALL_T + 1.1 + cutL, BENCH, { occlude: false });
    // ---- three double rows of machines
    for (let row = 0; row < 3; row++) {
      const z = WALL_T + 2.3 + row * 2.75, cl = CLOTH[row];
      G.bb(k, { x: 0, z: 0, yaw: 0 }, sx0 - 0.1, 0.72, z - 0.62, sx1 + 0.1, 0.77, z + 0.62, BENCH, 0.012, { collide: 'cover' });
      k.box(sx0 - 0.1, 0.77, z - 0.1, sx1 + 0.1, 0.84, z - 0.085, BENCH, { occlude: false }); k.box(sx0 - 0.1, 0.77, z + 0.085, sx1 + 0.1, 0.84, z + 0.1, BENCH, { occlude: false });   // the trough down the middle
      for (let q = 0; q <= N; q++) { const x = sx0 + q * 1.3; for (const s of [-1, 1]) k.box(x - 0.025, 0, z + s * 0.55 - 0.025, x + 0.025, 0.72, z + s * 0.55 + 0.025, IRON, { occlude: false }); k.box(x - 0.02, 0.18, z - 0.55, x + 0.02, 0.22, z + 0.55, IRON, { occlude: false }); }
      for (let q = 0; q < N; q++) for (const s of [-1, 1]) {
        const x = sx0 + 0.65 + q * 1.3, seed = row * 40 + q * 2 + (s > 0 ? 1 : 0), yaw = s > 0 ? 0 : Math.PI, zc = z + s * 1.0 + (h2(seed, 9) - 0.5) * 0.08, cy = yaw + (h2(seed, 8) - 0.5) * 0.3;
        station(k, x, z + s * 0.62, yaw, cl, seed);
        P.chair(k, { x, z: zc, yaw: cy }, tint(M.wood, ['#6e4a2c', '#8a6a44', '#5c4636'][seed % 3])); if (h2(seed, 11) < 0.6) G.bb(k, { x, z: zc, yaw: cy }, -0.2, 0.49, -0.2, 0.2, 0.53, 0.18, tint(M.fabricCamel, ['#8a4a44', '#5a6a78', '#a08a5a', '#6a7a5a'][seed % 4]), 0.018);   // the operator's own cushion
        if (h2(seed, 12) < 0.35) G.bb(k, { x, z: zc, yaw: cy }, -0.21, 0.55, 0.2, 0.21, 0.9, 0.245, tint(M.fabricCamel, ['#b8a07a', '#6a7a8a', '#8a5a6a'][seed % 3]), 0.015);   // a cardigan on the back
        if (q < N - 1 && seed % 3 === 0) { const bx = x + 0.65, bz = z + s * 1.05; k.box(bx - 0.2, 0, bz - 0.25, bx + 0.2, 0.42, bz + 0.25, tint(M.paper, '#a88a5a'), { collide: 'cover' }); G.bb(k, { x: bx, z: bz, yaw: h2(seed, 13) }, -0.18, 0.4, -0.2, 0.16, 0.5, 0.2, cl, 0.04); }
      }
      D.scraps(k, sx0 - 0.3, z - 1.3, sx1 + 0.3, z + 1.3, 0, k.low ? 10 : 34);
    }
    // ---- power: a bus duct over each row, a cord to every machine pair (the forest of drops in every shop photograph)
    for (let row = 0; row < 3; row++) { const z = WALL_T + 2.3 + row * 2.75; k.box(sx0 - 0.2, 2.66, z - 0.05, sx1 + 0.2, 2.76, z + 0.05, STEEL, { occlude: false }); for (let x = sx0; x <= sx1 + 0.01; x += (sx1 - sx0) / 3) k.tube([x, 2.76, z], [x, H, z], 0.01, STEEL, 4);
      for (let q = 0; q < N; q++) { const x = sx0 + 0.65 + q * 1.3 + 0.3; k.tube([x, 2.66, z], [x + 0.05, 1.7, z + 0.02], 0.007, CORD, 4); k.tube([x + 0.05, 1.7, z + 0.02], [x - 0.02, 0.78, z], 0.007, CORD, 4); } }
    // ---- the pressing corner, bolts, finished racks by the freight door
    D.steamPress(k, { x: a + 4.6, z: zl - 1.15, yaw: 0 }); D.steamPress(k, { x: a + 6.3, z: zl - 1.15, yaw: 0 });
    P.shelves(k, { x: a + 7.4, z: zl - 0.32, yaw: 0 }, 2.4, { h: 1.9, d: 0.55, levels: 3, goods: 'folded' }); D.fabricBolts(k, { x: a + 7.4, z: zl - 0.4, yaw: 0 }, 2.3, 1.95);
    racks(k, a + 10.2, zl - 1.0, 0, 2); D.boltCart(k, { x: a + 5.7, z: zl - 3.0, yaw: 0.2 });
    D.timeClock(k, { x: X1 - 0.02, z: zl - 1.1, yaw: Math.PI / 2 }); D.timeCardRack(k, { x: X1 - 0.02, z: zl - 1.8, yaw: Math.PI / 2 }); D.fireBuckets(k, { x: X1 - 0.02, z: zl - 3.6, yaw: Math.PI / 2 }, 3);
    G.wallPayphone(k, { x: X1 - 0.02, z: zl - 2.8, yaw: Math.PI / 2 }, 'the loft payphone');
    for (const [x, z, y] of [[a + 5.75, WALL_T + 1.0, 0.6], [X1 - 0.6, WALL_T + 0.7, -0.5]]) { k.cyl(x, 0, z, 0.2, 0.03, IRON, 12); k.tube([x, 0.03, z], [x, 1.35, z], 0.014, M.chrome, 6); G.bb(k, { x, z, yaw: y }, -0.06, 1.3, -0.02, 0.06, 1.44, 0.16, IRON, 0.03); k.tube([x + Math.sin(y) * -0.02, 1.37, z + 0.0], [x + Math.sin(y) * -0.1, 1.37, z - Math.cos(y) * -0.1], 0.22, tint(M.steel, '#5c605c'), k.low ? 8 : 16); }   // pedestal fans
  });
  // ---- Feld's office: a half-glazed box in the back corner with the ledger, the phone and the unpaid bills
  { const ox = a + 3.4, oz = zl - 3.0, FR = tint(M.paneling, '#6a4e34');
    const seg = (ax: number, az: number, bx: number, bz: number) => { k.box(Math.min(ax, bx) - 0.03, y0, Math.min(az, bz) - 0.03, Math.max(ax, bx) + 0.03, y0 + 1.05, Math.max(az, bz) + 0.03, FR, { collide: true }); k.box(Math.min(ax, bx) - 0.01, y0 + 1.05, Math.min(az, bz) - 0.01, Math.max(ax, bx) + 0.01, y0 + 2.3, Math.max(az, bz) + 0.01, M.glass, { glass: true, occlude: false }); k.box(Math.min(ax, bx) - 0.035, y0 + 2.3, Math.min(az, bz) - 0.035, Math.max(ax, bx) + 0.035, y0 + 2.42, Math.max(az, bz) + 0.035, FR, { occlude: false }); };
    seg(a, oz, ox, oz); seg(ox, oz + 1.1, ox, zl); k.box(ox - 0.035, y0 + 2.3, oz, ox + 0.035, y0 + 2.42, oz + 1.1, FR, { occlude: false });
    for (const [px, pz] of [[ox, oz], [ox, oz + 1.1], [(a + ox) / 2, oz]]) k.box(px - 0.045, y0, pz - 0.045, px + 0.045, y0 + 2.42, pz + 0.045, FR, { occlude: false });
    k.at(y0, () => { P.desk(k, { x: a + 1.5, z: zl - 1.35, yaw: Math.PI }, 1.4, 0.7, M.woodDark); P.chair(k, { x: a + 1.5, z: zl - 0.75, yaw: 0 }, M.woodDark); P.fileCabinet(k, { x: a + 0.35, z: zl - 0.45, yaw: 0 }); P.fileCabinet(k, { x: a + 0.35, z: oz + 0.5, yaw: -Math.PI / 2 }); D.paperStacks(k, a + 1.1, 0.77, zl - 1.65, 4); P.dressForm(k, a + 2.9, zl - 0.45); });
    k.artSlot('calendar', a + 1.9, y0 + 1.7, zl - 0.02, 0.36, 0.5, 0, -1); k.artSlot('sign', a + 1.7, y0 + 1.62, oz - 0.045, 1.5, 0.26, 0, -1, undefined, undefined, 'int.feld.office'); k.art[k.art.length - 1].text = 'FELD FROCKS'; k.marker('prop', a + 1.5, y0 + 0.9, zl - 1.6, "Feld's desk: trucking invoices with a surcharge"); k.light(a + 1.7, y0 + 2.5, zl - 1.5, P.TUNGSTEN, 1.6, 'bulb', undefined, undefined, true); P.pendant(k, a + 1.7, zl - 1.5, y0 + H, 0.7, 1.2); }
  // ---- posts, tubes on chains, pipes, notices, dirt
  for (const x of [a + 5.75, a + 5.75 + (X1 - a - 5.75) / 2]) for (const z of [WALL_T + 3.7, WALL_T + 6.45]) { k.cyl(x, y0, z, 0.11, H, PAINT, 12, { collide: 'cover' }); k.cyl(x, y0 + H - 0.22, z, 0.12, 0.2, PAINT, 12, { r1: 0.24, occlude: false }); k.cyl(x, y0, z, 0.114, 1.2, PAINT_D, 12, { occlude: false }); }
  const tube = (x: number, z: number, yaw: number, fl = 0) => k.asArch(() => { const y = y0 + H - 0.45; P.fluorescent(k, x, z, y, 1.22, 3.0, yaw, fl); for (const s of [-0.45, 0.45]) k.tube([x + Math.cos(yaw) * s, y, z + Math.sin(yaw) * s], [x + Math.cos(yaw) * s, y0 + H, z + Math.sin(yaw) * s], 0.006, STEEL, 4); });   // on chains
  for (let row = 0; row < 3; row++) for (let x = sx0 + 0.9; x < sx1; x += 2.6) tube(x, WALL_T + 2.3 + row * 2.75 + 0.35, 0, row === 1 && x > sx1 - 2.2 ? 1 : 0);
  for (const x of [cut0, cut1]) for (let z = WALL_T + 2.2; z < WALL_T + 1 + cutL; z += 2.7) tube(x, z, Math.PI / 2);
  for (let x = a + 5.2; x < X1 - 1; x += 3.6) P.pendant(k, x, zl - 1.6, y0 + H, 0.8, 1.7);
  D.ceilingPipes(k, a, WALL_T, X1, zl, y0 + H);
  const card = (x: number, y: number, z: number, w: number, h: number, nx: number, nz: number, art: string, text: string) => { k.artSlot('notice', x, y0 + y, z, w, h, nx, nz, undefined, undefined, art); k.art[k.art.length - 1].text = text; };
  card(X1 - 0.025, 2.05, zl - 1.45, 0.62, 0.3, -1, 0, 'int.feld.clock', 'PUNCH YOUR OWN CARD ONLY'); card(X1 - 0.025, 1.65, zl - 4.5, 0.5, 0.36, -1, 0, 'int.feld.smoke', 'NO SMOKING|NO FUMAR|EXIT AISLES CLEAR'); card(a + 9.9, 1.9, zl - 0.02, 0.6, 0.4, 0, -1, 'int.feld.union', 'UNION SHOP|MEETING THURS 5:30');
  for (const [z, at, up] of [[WALL_T + 0.01, WALL_T, 1], [zl - 0.01, zl, -1]] as [number, number, number][]) { void at; grime(k, [a + 0.05, y0 + 0.7, z], [W - 0.1 - (up < 0 ? X1 - L.x0 : 0), 0, 0], [0, -0.7, 0], [0, 0, up]); }
  for (const [x, n] of [[a + 0.012, 1], [X1 - 0.012, -1]]) { grime(k, [x, y0 + 0.8, WALL_T + 0.05], [0, 0, zl - WALL_T - 0.1], [0, -0.8, 0], [n, 0, 0]); grime(k, [x + n * 0.8, y0 + 0.004, WALL_T + 0.05], [0, 0, zl - WALL_T - 0.1], [-n * 0.78, 0, 0], [0, 1, 0]); }
  // ---------------------------------------------------------------- people (M4 o1, content/scene_staging.json) and the day shift
  k.slot('sam_feld', cut1 + 1.15, y0, WALL_T + cutL * 0.72, -Math.PI / 2);                    // by the cutting table
  const HRS: [string, string] = ['08:00', '17:30'], sit = { pose: 'sit' as const, seat: 0.5, hours: HRS };
  for (let row = 0; row < 3; row++) for (let q = 0; q < N; q++) for (const s of [-1, 1]) {
    const x = sx0 + 0.65 + q * 1.3, z = WALL_T + 2.3 + row * 2.75 + s * 1.0, yaw = s > 0 ? Math.PI : 0, seed = row * 40 + q * 2 + (s > 0 ? 1 : 0);
    if (row === 2 && s > 0 && q === 1) k.slot('carmen_machine', x, y0, z, yaw, { pose: 'sit', seat: 0.5 });   // row three, facing the windows
    else if (h2(seed, 21) < 0.5) k.slot('garment_worker', x, y0, z, yaw, { ...sit, tag: 'sewing' });
  }
  k.slot('dwayne_freight', ex - 1.35, y0, zl - 0.75, Math.PI); k.slot('cutter', cut0 + 1.3, y0, WALL_T + 3.0, -Math.PI / 2, HRS); k.slot('presser', a + 5.0, y0, zl - 2.0, 0, HRS);
  k.marker('service', cut1 + 1.4, y0, WALL_T + cutL * 0.72, 'Mr. Feld'); k.marker('spawn', L.x0 + 0.65, y0, zl - 1.0, 'Feld Frocks, 9th floor'); k.marker('hide', a + 10.6, y0, zl - 0.55, 'behind the dress racks');
  k.use(hall);
}
