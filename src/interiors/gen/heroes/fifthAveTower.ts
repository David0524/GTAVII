/**
 * Fifth Avenue office tower (content: interior.fifth_ave_tower, 5th Ave & W 35th St; side.stuck_elevator "Between Floors").
 * During a brownout a car hangs between 9 and 10 with people in it; the doorman begs; the player climbs the stair tower to
 * the elevator machine-room penthouse on the roof and cranks the car down by hand (o4: brake released, the handwheel turned
 * in time with the prompt), then meets whoever was inside at the lobby doors (o5).
 *   street doors -> marble lobby at brownout: the bank of three cars with their floor dials (the middle one stopped at 9½),
 *   the doorman's desk with a battery lantern, the building directory, emergency battery lamps;
 *   the stair tower to the roof (vertical.ts stairTower + roofTop) -> the machine-room penthouse beside the bulkhead:
 *   three hoist machines over the shafts, the governor, the controller boards, the brake-release lever and handwheel on car 2.
 * The cars are decor (no MoverOut): the upper floors are not built, so a working car would go nowhere.
 * vs GTA V / VI: no comparable climb-and-crank beat; the bar is the readability of the machinery under a work light.
 */
import { M, tint } from '../../kit/materials';
import { type Kit, F } from '../../kit/Kit';
import * as P from '../../kit/props';
import * as G from '../../kit/propsGap';
import * as D from '../../kit/dress';
import { type GenCtx, WALL_T, PARTY } from '../common';
import { coreFacade, stairTower } from '../vertical';
import { ceilingCoffers, wallBreakup } from '../../kit/arch';
import { towerLayout } from '../../layout';

const MARBLE = tint(M.marble, '#cfc6b4');
const MARBLE_DK = tint(M.marble, '#5a4a3e');
const BRONZE = tint(M.chrome, '#c8a060');   // v4 redo: warmer, brighter brass (oversight)
const BRASS_DK = tint(M.chrome, '#8a6a3a');
const VEIN = tint(M.marble, '#d6cab2', { p: 3 });   // the wainscot: bold-veined marble slabs with a warm sheen (material variant 3)
const STONE_LT = tint(M.marble, '#c8bca2');           // medallion star: matte stone
const VEIN_GN = tint(M.marble, '#4a5648');   // inlay: verde antique, muted
const GREASE = tint(M.steel, '#2e2a26');
const MACH = tint(M.paintDarkGreen, '#3e5a40', { wear: 0.7 });   // v2: a lighter machinery green so the hoists read under the work light

function hoist(k: Kit, x: number, z: number, crank: boolean) {
  k.tube([x - 0.55, 0.5, z], [x + 0.1, 0.5, z], 0.3, MACH, 14);                                                  // motor
  G.bb(k, { x: x + 0.42, z, yaw: 0 }, -0.28, 0, -0.32, 0.28, 0.75, 0.32, MACH, 0.03, { collide: 'cover' });      // gearbox
  k.tube([x + 0.75, 0.9, z - 0.17], [x + 0.75, 0.9, z + 0.17], 0.38, GREASE, 16);                               // drive sheave
  for (let q = 0; q < 5; q++) k.tube([x + 0.75 + 0.35, 0.95, z - 0.12 + q * 0.06], [x + 0.75 + 0.35, -0.1, z - 0.12 + q * 0.06], 0.008, GREASE, 3);   // ropes down through the floor slot
  k.tube([x - 0.05, 0.5, z - 0.36], [x - 0.05, 0.5, z + 0.36], 0.22, tint(M.steel, '#5a5650'), 14);            // brake drum
  k.collider({ c: [x + 0.1, 0.5, z], h: [0.9, 0.5, 0.4], yaw: 0, cover: true });
  if (crank) {
    // the brake-release lever (raised) and the handwheel on the motor's tail shaft, painted yellow
    k.tube([x - 0.05, 0.75, z + 0.38], [x - 0.35, 1.45, z + 0.5], 0.025, tint(M.paintRed, '#d8b020'), 6);
    k.tube([x - 0.85, 0.5, z], [x - 0.95, 0.5, z], 0.05, M.steel, 8);
    k.tube([x - 0.96, 0.5, z - 0.02], [x - 0.98, 0.5, z + 0.02], 0.32, tint(M.paintRed, '#d8b020'), 18);
    for (let q = 0; q < 4; q++) { const a = q * Math.PI / 2; k.tube([x - 0.97, 0.5, z], [x - 0.97, 0.5 + Math.sin(a) * 0.3, z + Math.cos(a) * 0.3], 0.015, tint(M.paintRed, '#d8b020'), 4); }
    k.tube([x - 0.97, 0.5 + 0.3, z], [x - 1.12, 0.5 + 0.3, z], 0.02, M.black, 5);                                // the handle
  }
}

/**
 * v4 redo (oversight 9 Dec, "a beige box"): a pale veined-marble wainscot in panels with a dark base and a brass cap rail,
 * plaster above; a terrazzo field with a verde-antique band and brass divider strips and a compass medallion; a brass-framed
 * directory under glass; the starter's podium by the bank with his clicker and call board; three deco pendant lanterns
 * on the coffers at brownout amber (filaments glowing at low voltage), so the light falls in warm pools with dark between
 * (the cell's bounce fill is cut to 65%).
 */
function lobbyV4(k: Kit, lobby: number, x0: number, x1: number, zl: number, H: number, cars: number[]) {
  const z0 = WALL_T, cx = (x0 + x1) / 2, cz = (z0 + zl) / 2;
  k.fillOf(lobby, 0.25, 0.45);   // and the street spill through the doors at 45%, so the lantern pools carry dusk
  // the wainscot on both side walls: panels 1.2 m wide between the openings (skip the directory and the desk spans)
  for (const [wx, n] of [[x0, 1], [x1, -1]] as [number, number][]) {
    for (let z = z0 + 0.8; z < zl - 0.9; z += 1.25) {
      if (n > 0 && ((z > zl - 2.9 && z < zl - 0.9) || (z > z0 + 1.4 && z < z0 + 3.9))) continue;   // the directory, the desk
      const a = Math.min(wx, wx + n * 0.03), b = Math.max(wx, wx + n * 0.03);
      k.box(a, 0.16, z, b, 1.38, z + 1.25, VEIN, { occlude: false });
      k.box(Math.min(wx, wx + n * 0.036), 0.16, z - 0.012, Math.max(wx, wx + n * 0.036), 1.38, z + 0.012, BRONZE, { occlude: false });   // a brass bead at each joint
    }
    k.box(Math.min(wx, wx + n * 0.045), 1.38, z0 + 0.5, Math.max(wx, wx + n * 0.045), 1.43, zl - 0.5, BRONZE, { occlude: false });   // the cap rail
  }
  // the floor: a verde band inside the black one, brass strips either side of it, a compass medallion at the centre
  const band = (o: number, w: number, m: typeof VEIN_GN, y: number) => { for (const [ax, az, bx, bz] of [[x0 + o, z0 + o, x1 - o, z0 + o + w], [x0 + o, zl - o - w, x1 - o, zl - o], [x0 + o, z0 + o, x0 + o + w, zl - o], [x1 - o - w, z0 + o, x1 - o, zl - o]]) k.quad([ax, y, az], [bx - ax, 0, 0], [0, 0, bz - az], [0, 1, 0], m, { tess: 99 }); };
  band(0.9, 0.28, VEIN_GN, 0.0018); band(0.86, 0.02, BRONZE, 0.0022); band(1.2, 0.02, BRONZE, 0.0022);
  { const R0 = Math.min(1.3, (x1 - x0) / 2 - 1.6) * 0.6, mz = cz + 0.4;   // the medallion: a brass ring, a verde disc, an eight-point compass star in pale marble
    const ring = (r0: number, n: number, star = false) => { const out: number[] = []; for (let q = 0; q < n; q++) { const a = (q / n) * Math.PI * 2, rr = star && q % 2 ? r0 * 0.38 : r0; out.push(cx + Math.cos(a) * rr, mz + Math.sin(a) * rr); } return out; };
    k.polyFloor(ring(R0 + 0.04, k.low ? 16 : 32), 0.0019, BRASS_DK); k.polyFloor(ring(R0, k.low ? 16 : 32), 0.0023, VEIN_GN); k.polyFloor(ring(R0 * 0.9, 16, true), 0.0027, STONE_LT);
    k.polyFloor(ring(0.06, 12), 0.003, BRASS_DK); }
  // the directory under glass in a brass frame (the black letter board was already on the left wall)
  { const za = zl - 2.65, zb = zl - 1.15, ya = 0.95, yb = 2.45, f = 0.05;
    for (const [y0, y1, a, b] of [[ya - f, ya, za - f, zb + f], [yb, yb + f, za - f, zb + f], [ya, yb, za - f, za], [ya, yb, zb, zb + f]]) k.box(x0, y0, a, x0 + 0.075, y1, b, BRONZE, { occlude: false });
    k.box(x0 + 0.07, ya, za, x0 + 0.074, yb, zb, M.glass, { glass: true, occlude: false });
    k.box(x0, yb + f, za + 0.3, x0 + 0.06, yb + f + 0.2, zb - 0.3, BRONZE, { occlude: false }); }   // the cresting
  // the starter's podium by the bank: walnut lectern with a brass edge, the car-call board and his clicker
  { const px = Math.min(x1 - 0.9, Math.max(...cars) + 1.3), pz = zl - 1.6;
    k.box(px - 0.28, 0, pz - 0.22, px + 0.28, 1.0, pz + 0.22, tint(M.woodDark, '#6a4426'), { collide: 'cover' });
    for (const yy of [0.12, 0.85]) k.box(px - 0.29, yy, pz - 0.23, px + 0.29, yy + 0.03, pz + 0.23, BRONZE, { occlude: false });   // brass bands
    k.obox(px, 1.03, pz - 0.02, 0.32, 0.03, 0.26, 0, tint(M.woodDark, '#4a2e1a'));
    k.box(px - 0.33, 1.0, pz - 0.29, px + 0.33, 1.07, pz - 0.27, BRONZE, { occlude: false });
    k.box(px - 0.2, 1.06, pz - 0.15, px + 0.2, 1.09, pz + 0.15, tint(M.black, '#1a1814'), { occlude: false });   // the call board
    for (let q = 0; q < 3; q++) k.box(px - 0.15 + q * 0.15, 1.09, pz - 0.05, px - 0.11 + q * 0.15, 1.1, pz - 0.01, q === 1 ? tint(M.bulb, '#ff8a3a', { e: 0.8 }) : tint(M.black, '#3a3630'), { occlude: false });
    k.cyl(px + 0.12, 1.06, pz + 0.1, 0.02, 0.015, BRONZE, 8);   // the clicker
    k.slot('elevator_starter', px, 0, pz + 0.55, Math.PI); k.marker('service', px, 0, pz + 0.9, "the starter's podium"); }
  // three deco lanterns on the coffers, glowing amber at brownout voltage: warm pools under each, dark between
  for (const lx of [cx - (x1 - x0) * 0.28, cx + (x1 - x0) * 0.28].concat([cx])) {
    const lz = lx === cx ? zl - 2.4 : cz - 0.6, drop = 1.7, y = H - drop;   // hung low (bottom at ~2.9 m) so each pool has an edge
    k.cyl(lx, H - 0.04, lz, 0.12, 0.04, BRONZE, 12); k.cyl(lx, y + 0.42, lz, 0.01, drop - 0.46, BRASS_DK, 5, { top: false });
    k.cyl(lx, y, lz, 0.17, 0.42, tint(M.glass, '#f0d8a8', { e: 0.35 }), 10, { glass: true, top: false });
    for (const yy of [y - 0.02, y + 0.4]) k.cyl(lx, yy, lz, 0.185, 0.04, BRONZE, 10);
    k.cyl(lx, y - 0.06, lz, 0.05, 0.04, BRONZE, 8);
    k.light(lx, y + 0.1, lz, [1.0, 0.62, 0.3], 8.0, 'shade', 0.15); k.light(lx, y + 0.25, lz, [1.0, 0.6, 0.3], 0.5, 'bulb');
  }
  k.use(lobby);
}

export function genFifthAveTower(c: GenCtx) {
  const { k, unit: u, r } = c;
  const H = 4.6;
  const L = towerLayout(u, c.b);
  const x0 = PARTY, x1 = u.w - PARTY, zl = L.zs - 0.15;
  // ------------------------------------------------ the lobby at brownout
  const lobby = k.cell('fifth_ave_tower_lobby', [x0, 0, WALL_T, x1, H, zl], 0);
  coreFacade(c, lobby, { ...L, fh: H }, MARBLE, BRONZE, BRONZE, true);
  k.room(x0, WALL_T, x1, zl, 0, H, { floor: tint(M.terrazzo, '#9a9282', { p: 1 }), wall: tint(M.plasterCream, '#d6c8a8'),   // v4 redo: a terrazzo field, plaster above a marble wainscot
    ceiling: tint(M.ceilingPlaster, '#d8ccb0') }, {}, { skip: ['z0', 'z1'], dado: MARBLE_DK });
  k.wall(L.x0, zl, x0, zl, 0, H, MARBLE, 1);
  // the elevator bank on the back wall: three cars, dials over each, the middle needle stopped between 9 and 10
  const cars = [0, 1, 2].map((q) => Math.max(x0 + 1.2, L.x0 - 1.0 - q * 1.7)).filter((x, q, a) => a.indexOf(x) === q);
  cars.forEach((ex, q) => {
    k.at(0, () => P.elevatorDoors(k, { x: ex, z: zl - 0.02, yaw: 0 }, 1.1, 2.4, BRONZE));
    k.cyl(ex, 2.75, zl - 0.03, 0.22, 0.02, BRONZE, 16);
    const a = q === 1 ? Math.PI * 0.55 : Math.PI * (0.15 + r.range(0, 0.1));
    k.tube([ex, 2.75, zl - 0.05], [ex + Math.cos(a) * 0.17, 2.75 + Math.sin(a) * 0.17, zl - 0.05], 0.006, M.black, 3);
  });
  const stuck = cars[Math.min(1, cars.length - 1)];
  k.box(stuck - 0.3, 1.5, zl - 0.04, stuck + 0.3, 1.82, zl - 0.03, tint(M.paper, '#efe6c8'), { occlude: false });
  k.artSlot('notice', stuck, 1.66, zl - 0.045, 0.3, 0.16, 0, -1);   // OUT OF ORDER (hand-lettered, taped)
  k.marker('wait', stuck, 0, zl - 0.9, 'car 2 doors (who was inside steps out here, o5)');
  // the doorman's desk with a battery lantern, the building directory, a bench
  const dx = x0 + 1.2, dz = WALL_T + 2.6;
  // v2.1: a deco reception desk: black marble plinth, walnut body with bronze fluting and a band, an overhanging marble top,
  // bronze end columns, the logbook and a phone (front faces +x, into the lobby)
  k.box(dx - 0.38, 0, dz - 0.95, dx + 0.38, 0.1, dz + 0.95, MARBLE_DK, { occlude: false });
  k.box(dx - 0.33, 0.1, dz - 0.9, dx + 0.33, 1.0, dz + 0.9, tint(M.woodDark, '#3a2414'), { collide: 'cover' });
  for (let z = dz - 0.78; z < dz + 0.8; z += 0.12) k.box(dx + 0.33, 0.18, z - 0.015, dx + 0.345, 0.9, z + 0.015, BRONZE, { occlude: false });
  k.box(dx + 0.33, 0.9, dz - 0.9, dx + 0.35, 0.95, dz + 0.9, BRONZE, { occlude: false });
  for (const ez of [dz - 0.9, dz + 0.9]) k.cyl(dx + 0.3, 0.1, ez, 0.07, 0.9, BRONZE, 10);
  k.box(dx - 0.4, 1.0, dz - 0.97, dx + 0.45, 1.05, dz + 0.97, MARBLE_DK, { occlude: false });
  k.box(dx - 0.2, 1.05, dz + 0.25, dx + 0.12, 1.08, dz + 0.65, tint(M.paper, '#3a2a20'), { occlude: false }); k.box(dx - 0.18, 1.08, dz + 0.27, dx + 0.1, 1.085, dz + 0.63, tint(M.paper, '#efe6c8'), { occlude: false });   // the logbook, open
  k.box(dx - 0.2, 1.05, dz - 0.6, dx + 0.02, 1.13, dz - 0.4, M.black, { occlude: false });   // the desk phone
  k.box(dx - 0.12, 1.05, dz - 0.1, dx + 0.12, 1.3, dz + 0.1, tint(M.steel, '#4a5a4a'), { occlude: false });
  k.light(dx, 1.35, dz, [1.0, 0.85, 0.6], 0.9, 'bulb', 0.3);
  k.slot('doorman', dx - 0.6, 0, dz, Math.PI / 2); k.marker('service', dx + 0.9, 0, dz, "the doorman's plea (o2)");
  k.box(x0 + 0.02, 1.0, zl - 2.6, x0 + 0.06, 2.4, zl - 1.2, tint(M.black, '#141210'), { occlude: false });
  for (let row = 0; row < 12; row++) k.box(x0 + 0.06, 1.12 + row * 0.1, zl - 2.5, x0 + 0.065, 1.16 + row * 0.1, zl - 1.3 - (row % 3) * 0.15, tint(M.enamelWhite, '#e8e4d8'), { occlude: false });
  k.artSlot('sign', x0 + 0.07, 2.25, zl - 1.9, 1.2, 0.18, 1, 0);   // the directory header
  k.at(0, () => P.bench(k, { x: x1 - 0.4, z: WALL_T + 2.4, yaw: Math.PI / 2 }, 1.6, tint(M.woodDark, '#3a2416')));
  // brownout light: the ceiling fixtures dead, two battery emergency lamps over the doors and the bank
  for (const [ex, ez] of [[(x0 + x1) / 2, WALL_T + 0.1], [stuck, zl - 0.1]] as [number, number][]) { k.box(ex - 0.2, H - 0.6, ez - 0.05, ex + 0.2, H - 0.45, ez + 0.05, tint(M.steel, '#8a8a82'), { occlude: false }); for (const sx of [-0.12, 0.12]) k.cyl(ex + sx, H - 0.68, ez, 0.05, 0.08, M.bulb, 8); k.light(ex, H - 0.8, ez + (ez < 1 ? 0.6 : -0.6), [1.0, 0.95, 0.85], 1.1, 'shade', 0, 1); }
  k.marker('spawn', (x0 + x1) / 2, 0, WALL_T + 1.2, 'Fifth Ave tower lobby');
  // ------------------------------------------------ art pass v2 (3 Dec): a 1908 lobby re-clad in deco bronze in the '30s
  {
    ceilingCoffers(k, x0, WALL_T, x1, zl, H, 2.2, tint(M.plasterCream, '#d8ccb0'), BRONZE);
    for (const [ax, nx] of [[x0, 1], [x1, -1]] as [number, number][]) wallBreakup(k, ax, nx > 0 ? zl : WALL_T, ax, nx > 0 ? WALL_T : zl, nx, 0, 0, H, { pilaster: tint(M.marble, '#b8ae9a'), panel: BRONZE, cornice: tint(M.plasterCream, '#d8ccb0'), every: 2.6, skip: nx > 0 ? [[zl - (WALL_T + 2.6) - 1.3, zl - (WALL_T + 2.6) + 1.3], [0.8, 3.2]] : [] });
    // stepped bronze surrounds over each car (a deco ziggurat header), fluted bronze jambs
    for (const ex of cars) { for (let st = 0; st < 3; st++) k.box(ex - 0.75 + st * 0.15, 2.5 + st * 0.12, zl - 0.06, ex + 0.75 - st * 0.15, 2.62 + st * 0.12, zl - 0.02, BRONZE, { occlude: false }); for (const sd of [-1, 1]) for (let fl = 0; fl < 3; fl++) k.box(ex + sd * 0.68 - 0.025 + fl * 0.02 * sd, 0, zl - 0.05, ex + sd * 0.68 + 0.005 + fl * 0.02 * sd, 2.5, zl - 0.02, BRONZE, { occlude: false }); }
    // a black marble border band and a rubber mat inside the doors
    for (const [ax, az, bx, bz] of [[x0 + 0.4, WALL_T + 0.4, x1 - 0.4, WALL_T + 0.62], [x0 + 0.4, zl - 0.62, x1 - 0.4, zl - 0.4], [x0 + 0.4, WALL_T + 0.4, x0 + 0.62, zl - 0.4], [x1 - 0.62, WALL_T + 0.4, x1 - 0.4, zl - 0.4]] as number[][]) k.box(ax, 0.001, az, bx, 0.006, bz, tint(M.marble, '#22201c'), { occlude: false });
    k.box((x0 + x1) / 2 - 1.1, 0.007, WALL_T + 0.15, (x0 + x1) / 2 + 1.1, 0.02, WALL_T + 1.2, tint(M.black, '#2a2826'), { occlude: false });
    // the bronze mail chute down the back wall between the cars, its box at the foot
    if (cars.length > 1) { const mx = (cars[0] + cars[1]) / 2; k.box(mx - 0.08, 1.2, zl - 0.09, mx + 0.08, H - 0.4, zl - 0.02, BRONZE, { occlude: false }); k.box(mx - 0.05, 1.25, zl - 0.095, mx + 0.05, H - 0.45, zl - 0.09, M.glass, { glass: true, occlude: false }); k.box(mx - 0.22, 0.75, zl - 0.2, mx + 0.22, 1.25, zl - 0.02, BRONZE, { collide: 'cover' }); k.box(mx - 0.14, 1.12, zl - 0.205, mx + 0.14, 1.15, zl - 0.2, M.black, { occlude: false }); }
    // a plant in a bronze urn, the out-of-service sawhorse by car 2, the doorman's flashlight
    { const sx = stuck + 0.2, sz = zl - 1.3; for (const dz of [-0.25, 0.25]) { k.tube([sx - 0.55, 0, sz + dz], [sx - 0.5, 0.9, sz], 0.02, tint(M.paintRed, '#c8a020'), 4); k.tube([sx + 0.55, 0, sz + dz], [sx + 0.5, 0.9, sz], 0.02, tint(M.paintRed, '#c8a020'), 4); } k.box(sx - 0.6, 0.78, sz - 0.02, sx + 0.6, 0.96, sz + 0.02, tint(M.paintRed, '#e8e0d0'), { collide: 'cover' }); for (let q = 0; q < 4; q++) k.box(sx - 0.6 + q * 0.3, 0.78, sz - 0.025, sx - 0.45 + q * 0.3, 0.96, sz + 0.025, tint(M.paintRed, '#c82a1a'), { occlude: false }); }
    k.cyl(dx + 0.2, 1.05, dz + 0.4, 0.025, 0.04, M.black, 8); k.tube([dx + 0.2, 1.09, dz + 0.4], [dx + 0.2, 1.09, dz + 0.62], 0.02, tint(M.chrome, '#8a8a82'), 6);
  }
  // ------------------------------------------------ the stair tower to the roof (lobby door), then the machine-room penthouse
  { const qx1 = L.x0 - 0.3; k.roofKeepOut.push([Math.max(x0, qx1 - 5.4), L.zs, qx1, Math.min(L.ze + 1.5, L.zs + 4.4)]); }   // the penthouse: no chimney through it
  stairTower(c, L, lobby, []);
  k.use(lobby); lobbyV4(k, lobby, x0, x1, zl, H, cars);   // v4 redo (oversight 9 Dec): replaces the generic leavings pass
  const y = L.roofY, ph = 3.0, px1 = L.x0 - 0.3, px0 = Math.max(x0, px1 - 5.4), pz0 = L.zs, pz1 = Math.min(L.ze + 1.5, L.zs + 4.4);
  if (px1 - px0 < 3.0) { k.use(lobby); return; }
  const mr = k.cell('fifth_ave_machine_room', [px0, y - 0.3, pz0, px1, y + ph, pz1], L.floors);
  const doorX = px1 - 1.3;
  k.room(px0, pz0, px1, pz1, y, y + ph, { floor: tint(M.concrete, '#4a4640'), wall: tint(M.brickPainted, '#6a645a', { wear: 0.9 }), ceiling: tint(M.concrete, '#5a5650') },
    { z0: [{ s0: doorX - px0, s1: doorX - px0 + 0.9, y0: y, y1: y + 2.05 }] }, { collide: true, trim: false });
  k.portalRect(mr, -1, doorX, pz0, doorX + 0.9, pz0, y, y + 2.05);
  k.door(`${u.id}:machine_room`, doorX, y, pz0 - 0.05, 0.9, 2.05, 0, -1, { cellA: mr, cellB: -1, mat: tint(M.steel, '#4a4a44', { wear: 0.8 }) });
  // the penthouse's outside: brick shell with a tar cap, the door cut (owned by the outdoor roof cell, lit like the bulkhead)
  const roofCell = k.cells.findIndex((cc) => cc.name === 'roof'); if (roofCell >= 0) k.use(roofCell);
  const ext = tint(M.brick, '#5a3a2a'), t = 0.25;
  k.asArch(() => {   // the shell is architecture: not a prop box (the validator's cameras stood 'inside' it)
  k.box(px0 - t, y - 0.05, pz0 + 0.01, px1 + t, y + ph + 0.1, pz1 + t, ext, { faces: F.NX | F.PX | F.PY | F.PZ, occlude: false });
  k.wall(px1 + t, pz0 - t, px0 - t, pz0 - t, y - 0.05, y + ph + 0.1, ext, 1, [{ s0: px1 + t - (doorX + 0.9), s1: px1 + t - doorX, y0: y, y1: y + 2.05 }], { collide: false });
  k.box(px0 - t, y - 0.05, pz0 - t, px1 + t, y + ph + 0.1, pz0 + 0.01, ext, { faces: F.NX | F.PX, occlude: false });
  k.box(px0 - t - 0.05, y + ph + 0.1, pz0 - t - 0.05, px1 + t + 0.05, y + ph + 0.22, pz1 + t + 0.05, M.tar, { occlude: false });
  });
  k.artSlot('notice', doorX + 0.45, y + 1.55, pz0 - t - 0.01, 0.3, 0.2, 0, -1);   // ELEVATOR MACHINE ROOM · AUTHORIZED PERSONNEL ONLY
  k.use(mr);
  k.at(y, () => {
    const n = Math.max(1, Math.min(3, Math.floor((px1 - px0 - 0.6) / 1.8)));
    for (let q = 0; q < n; q++) hoist(k, px0 + 1.4 + q * 1.8, (pz0 + pz1) / 2 + 0.4, q === Math.min(1, n - 1));
    // the governor on a stand, the controller boards on the back wall behind a mesh guard, a work bench
    k.box(px1 - 0.9, 0, pz1 - 1.0, px1 - 0.5, 0.9, pz1 - 0.6, MACH, { collide: 'cover' }); k.tube([px1 - 0.7, 1.1, pz1 - 0.95], [px1 - 0.7, 1.1, pz1 - 0.65], 0.2, GREASE, 12);
    k.box(px0 + 0.3, 0.4, pz1 - 0.08, px1 - 1.3, 2.2, pz1 - 0.04, tint(M.black, '#1e1e1a'), { occlude: false });
    for (let q = 0; q < 30; q++) k.box(px0 + 0.4 + (q % 10) * ((px1 - px0 - 1.9) / 10), 0.55 + Math.floor(q / 10) * 0.5, pz1 - 0.12, px0 + 0.55 + (q % 10) * ((px1 - px0 - 1.9) / 10), 0.8 + Math.floor(q / 10) * 0.5, pz1 - 0.08, tint(M.steel, '#8a8070'), { occlude: false });
    G.bb(k, { x: px0 + 0.45, z: pz0 + 0.9, yaw: Math.PI / 2 }, -0.6, 0, -0.3, 0.6, 0.85, 0.3, tint(M.woodDark, '#4a3424'), 0.02, { collide: 'cover' });
    D.workLight(k, (px0 + px1) / 2, pz0 + 1.2, ph, 1.0, 2.0);
    // v2: brass nameplates on the hoists, the rope slots dark in the floor, an oil can, the inspection card by the door
    for (let q = 0; q < n; q++) { const hx = px0 + 1.4 + q * 1.8, hz = (pz0 + pz1) / 2 + 0.4; k.box(hx + 0.3, 0.45, hz - 0.325, hx + 0.54, 0.6, hz - 0.322, tint(M.chrome, '#b08a4a'), { occlude: false }); k.box(hx + 1.0, 0.001, hz - 0.2, hx + 1.2, 0.004, hz + 0.2, M.black, { occlude: false }); }
    k.cyl(px0 + 0.45, 0.85, pz0 + 0.6, 0.06, 0.14, tint(M.paintRed, '#a82a1a'), 10); k.tube([px0 + 0.45, 0.99, pz0 + 0.6], [px0 + 0.62, 1.05, pz0 + 0.6], 0.008, M.steel, 4);   // the battery work light the doorman lent
  });
  const cx = px0 + 1.4 + Math.min(1, Math.max(1, Math.min(3, Math.floor((px1 - px0 - 0.6) / 1.8))) - 1) * 1.8;
  k.marker('service', cx - 1.1, y, (pz0 + pz1) / 2 + 0.4, 'car 2 handwheel and brake release (side.stuck_elevator o4: crank the car down)');
  k.marker('prop', cx - 0.35, y + 1.4, (pz0 + pz1) / 2 + 0.9, 'brake release lever');
  k.light((px0 + px1) / 2, y + 2.6, pz0 + 0.6, [0.55, 0.6, 0.7], 0.5, 'bulb');
  k.use(lobby);
}
