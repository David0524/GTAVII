/**
 * Hotel Arden (content/interiors.json interior.arden_lobby + child interior.arden_back_stairs), 8th Ave & W 39th St,
 * NE corner, door on W 39th. A 1927 Eighth Avenue hotel gone to seed by 1974 (grade WORN/DERELICT edge):
 *   lobby: the desk behind a wire window, the porter's stool by the door, mail cubbies, and Rita's lobby bar along the
 *   side wall (short bar, six stools, a back bar of bottles under a mirror, a TV on a shelf);
 *   back: a service corridor behind the bar with the back stairs (service stairwell up, locked) and the boiler room at
 *   grade (the engine's ground can't be cut for a cellar yet), where Marcus keeps the club cash (content/homes.json: "Club cash still lives in the Arden boiler room").
 * The hotel's own stair tower serves the upper floors (locked; rooms are generic SRO beyond the story's need).
 * vs RDR2 / GTA: a lived-in hotel bar with a back way down is the RDR2 saloon pattern (front room, a staff route, a
 * cellar with a stash); ours is seamless from the street with markers for the club-cash beat.
 */
import { M, tint } from '../../kit/materials';
import * as P from '../../kit/props';
import * as G from '../../kit/propsGap';
import { type GenCtx, WALL_T, PARTY } from '../common';
import { coreFacade, stairTower } from '../vertical';
import { towerLayout } from '../../layout';

const WALLPAPER = tint(M.wallpaper, '#8a6a4a');
const NICOTINE = tint(M.plasterCream, '#b89a68');

export function genArden(c: GenCtx) {
  const { k, unit: u, r } = c;
  const H = 3.8;
  const L = towerLayout(u, c.b);
  const x0 = PARTY, zl = L.zs - 0.15;
  const lobby = k.cell('arden_lobby', [x0, 0, WALL_T, u.w - PARTY, H, zl], 0);
  coreFacade(c, lobby, { ...L, fh: H }, NICOTINE, tint(M.chrome, '#7a6a42'), M.woodDark, true);
  k.room(x0, WALL_T, u.w - PARTY, zl, 0, H, { floor: tint(M.hexWhite, '#b8ab90'), wall: WALLPAPER, ceiling: M.tin }, {}, { skip: ['z0', 'z1'] });
  k.wall(L.x0 - 0.15, zl, x0, zl, 0, H, NICOTINE, 1, [{ s0: L.x0 - 0.15 - (x0 + 1.9), s1: L.x0 - 0.15 - (x0 + 1.0), y0: 0, y1: 2.05, depth: 0.15 }]); // service door behind the bar end
  // ------------------------------------------------ Rita's lobby bar along the x0 wall
  const bz0 = WALL_T + 1.2, bz1 = Math.min(zl - 1.6, bz0 + 5.0), barX = x0 + 1.6;
  k.at(0, () => {
    P.counter(k, { x: barX, z: bz0, yaw: -Math.PI / 2 }, bz1 - bz0, { top: M.woodDark, front: tint(M.paneling, '#4a3020'), h: 1.05, d: 0.6 });
    for (let z = bz0 + 0.4; z < bz1 - 0.2; z += 0.75) P.stool(k, barX + 0.55, z, M.vinylRed, 0.76);
    P.shelves(k, { x: x0 + 0.05, z: bz0 + 0.2, yaw: -Math.PI / 2 }, bz1 - bz0 - 0.4, { goods: 'bottles', h: 1.9, d: 0.3, levels: 3 });
  });
  P.mirror(k, { x: x0 + 0.02, z: (bz0 + bz1) / 2, yaw: -Math.PI / 2 }, bz1 - bz0 - 0.8, 0.7, 1.95);
  k.at(2.0, () => P.consoleTV(k, { x: x0 + 0.3, z: bz1 - 0.3, yaw: -Math.PI / 2 }, true));
  P.register(k, { x: barX - 0.35, z: bz1 - 0.6, yaw: -Math.PI / 2 }, 1.05);
  k.slot('bartender_rita', x0 + 0.9, 0, (bz0 + bz1) / 2, Math.PI / 2);
  k.marker('shop', barX + 1.0, 0, (bz0 + bz1) / 2, "Rita's lobby bar");
  k.marker('wait', barX + 0.55, 0.76, bz0 + 1.15, 'bar stool');
  P.neonSign(k, x0 + 0.04, 2.6, (bz0 + bz1) / 2, 1.4, M.neonRed, 1);
  k.artSlot('sign', x0 + 0.05, 3.1, (bz0 + bz1) / 2, 1.6, 0.35, 1, 0);
  // ------------------------------------------------ the desk behind a wire window, cubbies, the porter's stool
  const dx = u.w - PARTY - 0.05, dz0 = WALL_T + 1.5;
  k.at(0, () => G.bb(k, { x: dx - 0.45, z: dz0 + 1.2, yaw: Math.PI / 2 }, -1.2, 0, -0.35, 1.2, 1.1, 0.35, tint(M.paneling, '#4a3424'), 0.02, { collide: 'cover' }));
  for (let z = dz0; z < dz0 + 2.4; z += 0.12) k.tube([dx - 0.82, 1.1, z], [dx - 0.82, 2.3, z], 0.004, M.steel, 4);   // wire window
  for (let q = 0; q < 24; q++) { const cz = dz0 + 0.1 + (q % 8) * 0.28, cy = 1.3 + Math.floor(q / 8) * 0.28; k.box(dx - 0.02, cy, cz, dx, cy + 0.24, cz + 0.24, tint(M.woodDark, '#3a2a1a'), { occlude: false }); }
  k.slot('night_clerk', dx - 0.3, 0, dz0 + 1.2, -Math.PI / 2);
  k.at(0, () => P.stool(k, u.door.t + 1.2, WALL_T + 0.8, tint(M.vinylBrown, '#4a3022'), 0.7));
  k.slot('porter', u.door.t + 1.2, 0.7, WALL_T + 0.8, Math.PI);            // the porter's stool by the door
  k.marker('wait', u.door.t + 1.2, 0.7, WALL_T + 0.8, "porter's stool");
  k.at(0, () => G.wallPayphone(k, { x: dx, z: zl - 0.8, yaw: Math.PI / 2 }, 'Arden lobby payphone'));
  k.marker('spawn', u.door.t, 0, WALL_T + 1.4, 'Hotel Arden lobby');
  for (const z of [WALL_T + 1.5, (WALL_T + zl) / 2 + 1, zl - 1.2]) P.pendant(k, (x0 + u.w) / 2, z, H, 0.9, 3.0, M.enamelCream);
  for (const z of [bz0 + 1.0, bz1 - 1.0]) P.pendant(k, barX + 0.2, z, H, 1.2, 2.2, tint(M.enamelGreen, '#3a5a3a')); // green shades over the bar
  // ------------------------------------------------ hotel stair (upper floors locked)
  stairTower(c, L, lobby, []);
  // ------------------------------------------------ service corridor -> back stairs down -> boiler room
  const sx0 = x0 + 0.3, sx1 = x0 + 2.6, sz0 = zl, sz1 = Math.min(L.ze, zl + 4.2);
  const svc = k.cell('arden_service', [sx0, 0, sz0, sx1, H, sz1], 0);
  k.portalRect(lobby, svc, x0 + 1.0, zl, x0 + 1.9, zl, 0, 2.05);
  k.door(`${u.id}:service`, x0 + 1.0, 0, zl + 0.05, 0.9, 2.05, 0, 1, { cellA: lobby, cellB: svc, mat: tint(M.paintBrown, '#3a2a1a'), locked: false });
  k.room(sx0, sz0, sx1, sz1, 0, H, { floor: M.concrete, wall: tint(M.paintGrey, '#7a766a'), ceiling: M.ceilingPlaster }, {}, { skip: ['z0'] });
  P.bareBulb(k, (sx0 + sx1) / 2, sz0 + 0.8, H, 1.5);
  k.marker('service', (sx0 + sx1) / 2, 0, sz0 + 0.6, 'door to the lobby bar (staff)');
  // the back stairs: a service flight up along the corridor's far wall to a locked landing door (the hotel floors)
  k.use(svc);
  const stW = 0.95, flightL = Math.min(sz1 - sz0 - 1.2, 3.4), rise = Math.min(H - 0.3, flightL * 0.68);
  k.stair(sx1 - stW / 2 - 0.05, sz0 + 1.0, 0, 1, stW, 0, rise, M.concrete, { run: 0.26, rail: 'left', railMat: M.steel });
  k.box(sx1 - stW - 0.05, rise - 0.15, sz0 + 1.0 + flightL, sx1 - 0.05, rise, sz1, M.concrete, { collide: true });
  k.door(`${u.id}:back_stairs_up`, sx1 - stW - 0.05, rise, sz1 - 0.05, stW, 2.05, 0, 1, { locked: true, cellA: svc, cellB: -1, mat: tint(M.steel, '#5a5a52'), key: 'key.arden.back' });
  k.marker('hide', sx0 + 0.4, 0, sz1 - 0.5, 'under the back stairs');
  // boiler room at grade behind the corridor (door in the corridor's x1 wall)
  const bx0 = sx1 + 0.12, bx1 = Math.max(bx0 + 2.6, L.x0 - 0.25), rz0 = sz0, rz1 = sz1;
  const boil = k.cell('arden_boiler', [bx0, 0, rz0, bx1, H, rz1], 0);
  k.portalRect(svc, boil, sx1, sz0 + 0.3, sx1, sz0 + 1.1, 0, 2.05);
  k.door(`${u.id}:boiler`, sx1 + 0.05, 0, sz0 + 0.3, 0.8, 2.05, Math.PI / 2, -1, { cellA: svc, cellB: boil, mat: tint(M.steel, '#4a4a44') });
  k.room(bx0, rz0, bx1, rz1, 0, H, { floor: M.concrete, wall: tint(M.brickPainted, '#8a7a62'), ceiling: tint(M.concrete, '#5a5650') }, { x0: [{ s0: (rz1 - rz0) - 1.1, s1: (rz1 - rz0) - 0.3, y0: 0, y1: 2.05 }] });
  // boiler: a riveted drum along z on brick piers, firebox door and glow, gauges, pipes; coal bin; the bench with the cash
  const bcx = (bx0 + bx1) / 2 + 0.2, bL = Math.min(1.3, (rz1 - rz0) / 2 - 0.6), bcz = (rz0 + rz1) / 2;
  k.tube([bcx, 1.05, bcz - bL], [bcx, 1.05, bcz + bL], 0.75, tint(M.steel, '#4a4640'), 16);
  for (const pz of [-bL + 0.4, bL - 0.4]) k.box(bcx - 0.55, 0, bcz + pz - 0.25, bcx + 0.55, 0.32, bcz + pz + 0.25, M.brick, { collide: true });
  k.collider({ c: [bcx, 1.05, bcz], h: [0.75, 0.75, bL], yaw: 0, cover: true });
  k.box(bcx - 0.3, 0.75, bcz - bL - 0.02, bcx + 0.3, 1.3, bcz - bL, tint(M.black, '#2a1a10'), { occlude: false });
  k.light(bcx, 0.95, bcz - bL - 0.3, [1, 0.45, 0.15], 0.7, 'neon', 2);
  for (const gz of [-0.4, 0.3]) k.cyl(bcx + 0.2, 1.85, bcz + gz, 0.07, 0.04, M.chrome, 10);
  k.tube([bcx, 1.8, bcz + bL - 0.3], [bcx, H - 0.1, bcz + bL - 0.3], 0.1, tint(M.steel, '#5a544a'), 10);
  k.box(bx1 - 1.1, 0, rz1 - 1.3, bx1 - 0.05, 0.9, rz1 - 0.05, tint(M.planksWorn, '#3a3028'), { collide: true });
  for (let q = 0; q < 8; q++) { const qx = bx1 - 1.0 + r.range(0, 0.85), qz = rz1 - 1.2 + r.range(0, 1.0); k.box(qx, 0.85, qz, qx + 0.12, 0.95, qz + 0.1, M.black, { occlude: false }); }
  k.at(0, () => { G.bb(k, { x: bx0 + 0.45, z: rz0 + 1.2, yaw: Math.PI / 2 }, -0.7, 0.85, -0.3, 0.7, 0.9, 0.3, M.woodDark, 0.01, { collide: 'cover' }); P.chair(k, { x: bx0 + 1.1, z: rz0 + 1.2, yaw: -Math.PI / 2 }); });
  k.box(bx0 + 0.3, 0.9, rz0 + 0.9, bx0 + 0.6, 1.05, rz0 + 1.25, tint(M.steel, '#3a4a3a'), { occlude: false });
  k.marker('stash', bx0 + 0.45, 0.95, rz0 + 1.05, 'club cash box (Marcus keeps it here)');
  k.slot('marcus', bx0 + 1.1, 0, rz0 + 1.2, -Math.PI / 2);
  k.marker('hide', bx1 - 0.6, 0, rz1 - 1.6, 'behind the coal bin');
  P.bareBulb(k, bx0 + 0.9, rz0 + 1.2, H, 1.8); P.bareBulb(k, bcx, rz1 - 0.6, H, 1.4);
  k.use(lobby);
}
