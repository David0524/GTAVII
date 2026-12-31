/**
 * Big rooms: office and hotel lobbies, garages, churches, union halls, cinemas, and the
 * upstairs trades (pool hall, boxing gym) reached by a straight stair from a street door.
 */
import type { Kit, Opening } from '../kit/Kit';
import { M, type Mat, tint } from '../kit/materials';
import * as P from '../kit/props';
import { type GenCtx, WALL_T, PARTY, fitRect, revealBox } from './common';
import { coreFacade, stairTower } from './vertical';
import { coreLayout, towerLayout } from '../layout';
import { facadeOpenings } from '../facade';
import { smokeStain } from '../kit/wear';
import { sconce } from '../kit/civic';
import { wornLane } from './heroes/pennDress';

export function bigRoom(c: GenCtx, name: string, H: number, m: { floor: Mat; wall: Mat; ceiling: Mat; frame?: Mat; door?: Mat }, ops: { z1?: Opening[] } = {}) {
  const { k, unit: u } = c;
  const x0 = PARTY, x1 = u.w - PARTY, z1 = u.d - PARTY;
  const cell = k.cell(name, [x0, 0, WALL_T, x1, H, z1], 0);
  const L = { ...coreLayout(u, c.b), fh: H };
  coreFacade(c, cell, L, m.wall, m.frame ?? M.chrome, m.door ?? M.woodDark, true);
  k.room(x0, WALL_T, x1, z1, 0, H, { floor: m.floor, wall: m.wall, ceiling: m.ceiling }, ops, { skip: ['z0'] });
  // strip between the facade wall and z0 is part of the room already (room starts at WALL_T)
  return { cell, x0, x1, z0: WALL_T, z1, H };
}

export function genOfficeLobby(c: GenCtx) {
  const { k, r } = c; const H = Math.min(5.2, Math.max(3.8, c.b.fh * 1.25));
  // v5 (oversight 10 Dec, photoreal slice): a marble lobby is a marble WAINSCOT to 1.45 m with plaster above, not marble to
  // the ceiling (the same rolls as before, so every later pick is unchanged)
  const floorM = r.pick([M.terrazzo, M.marble, tint(M.terrazzo, '#9a8e7a')]), wallPick = r.pick([M.marble, tint(M.marble, '#b8a98a'), M.panelingLight]);
  const marbleWalls = wallPick !== M.panelingLight, wallM = marbleWalls ? tint(M.plasterCream, '#ddd2bc') : wallPick;
  const s = bigRoom(c, 'lobby', H, { floor: floorM, wall: wallM, ceiling: c.b.year < 1935 ? M.tin : M.acoustic, frame: tint(M.chrome, '#b08a4a'), door: tint(M.chrome, '#a8a49a') });
  const tower = c.b.roof ? towerLayout(c.unit, c.b) : null;
  if (tower) stairTower(c, tower, s.cell);
  const W = s.x1 - s.x0 - (tower ? 2.9 : 0), D = s.z1 - s.z0;
  // elevator bank on the back wall (or both side walls in deep lobbies)
  const cars = Math.max(1, Math.min(4, Math.floor((W - 0.6) / 1.8)));
  for (let q = 0; q < cars; q++) P.elevatorDoors(k, { x: s.x0 + (W / cars) * (q + 0.5), z: s.z1 - 0.02, yaw: 0 }, 1.05, 2.25, tint(M.chrome, r.pick(['#8a7a5a', '#9a9a92', '#6a5a3a'])));
  if (D > 12 && W > 5) for (let q = 0; q < 2; q++) { P.elevatorDoors(k, { x: s.x0 + 0.02, z: s.z1 - 3 - q * 1.9 - (tower ? 2 : 0), yaw: -Math.PI / 2 }, 1.05); if (!tower) P.elevatorDoors(k, { x: s.x1 - 0.02, z: s.z1 - 3 - q * 1.9, yaw: Math.PI / 2 }, 1.05); }
  // directory board, starter's podium, cigar stand by the door, mail chute, sand urn ashtrays
  const dirf = { x: s.x0 + 0.02, z: s.z0 + Math.min(3, D * 0.3), yaw: -Math.PI / 2 };
  P.pbox(k, dirf, -0.6, 1.0, -0.03, 0.6, 2.2, 0.0, M.black, { occlude: false });
  P.pbox(k, dirf, -0.55, 1.05, -0.035, 0.55, 2.15, -0.03, tint(M.newsprint, '#2a2622', { p: 2 }), { occlude: false });
  // the starter's podium: off the line from the street door (doorway rule: in short lobbies z1 - 2.6 stood in the doorway)
  { const side = c.unit.door.t + 1.35 + 0.45 < s.x1 ? 1.35 : -1.35, pz = Math.max(s.z0 + 2.0, s.z1 - 2.6), px = Math.max(s.x0 + 0.5, Math.min((tower && pz > tower.zs - 0.6 ? tower.x0 : s.x1) - 0.5, c.unit.door.t + side));   // (and never on the fire stair)
    P.pbox(k, { x: px, z: pz, yaw: Math.PI }, -0.4, 0, -0.25, 0.4, 1.1, 0.25, M.woodDark, { collide: 'cover' }); }
  k.slot('starter', (s.x0 + s.x1) / 2, 0, s.z1 - 2.1, Math.PI);
  if (W > 4.5 && c.unit.door.t + c.unit.door.w / 2 + 0.75 < s.x1 - 1.35) { P.displayCase(k, { x: s.x1 - 0.7, z: s.z0 + 0.8, yaw: -Math.PI / 2 }, 2.0, { goods: 'cigars' });   /* the case faces the lobby, the clerk stands between it and the wall */ k.slot('cigar_stand', s.x1 - 0.35, 0, s.z0 + 1.8, -Math.PI / 2); k.marker('shop', s.x1 - 1.5, 0, s.z0 + 1.8, 'cigar stand'); }
  k.box(s.x0 + 0.02, 0.9, s.z1 - 0.35, s.x0 + 0.1, 3.2, s.z1 - 0.2, tint(M.chrome, '#b08a4a'), { occlude: false });
  for (let z = s.z0 + 2; z < s.z1 - 2; z += 4) k.cyl(s.x0 + 0.4, 0, z, 0.18, 0.65, M.steel, 10, { collide: true });
  for (let z = s.z0 + 1.5; z < s.z1 - 0.5; z += 3) for (let x = s.x0 + W / 4; x < s.x1; x += W / 2) {
    if (c.era === 'modern' || c.b.year > 1945) P.fluorescent(k, x, z, H, 1.22, 2.6, Math.PI / 2); else P.globeLight(k, x, z, H, 2.6);
  }
  P.payphone(k, { x: s.x0 + 0.02, z: s.z1 - 1.5, yaw: -Math.PI / 2 }, 'lobby payphone');
  officeLobbyDress(c, s, { W, D, cars, marble: marbleWalls ? wallPick : null, terrazzo: floorM !== M.marble, dirf, tower: !!tower });
  k.marker('hide', s.x1 - 0.5, 0, s.z1 - 0.5, 'fire stair');
  k.slot('guard', s.x0 + 1, 0, s.z1 - 3.5, Math.PI / 2);
}

/**
 * Office lobby, v5 art pass (oversight 10 Dec: the 1097 Broadway lobby was sparse): marble wainscot with a brass cap, a
 * terrazzo border with brass divider strips, a brass-framed directory with its header plate, brass floor dials and call
 * plates at the elevators, the mailbox under the chute, and the wear of a working lobby (a lane from the street door to the
 * cars, heel marks at the doors, butts at the urns, dust at the bases, a dropped newspaper). Position-hashed: the
 * generator's rng and Low/High parity are untouched.
 */
function officeLobbyDress(c: GenCtx, s: { x0: number; x1: number; z0: number; z1: number; H: number }, o: { W: number; D: number; cars: number; marble: Mat | null; terrazzo: boolean; dirf: P.Frame; tower: boolean }) {
  const { k, unit: u } = c, BRASS = tint(M.chrome, '#b08a4a'), h = (a: number, b = 0) => { const v = Math.sin(a * 91.7 + b * 47.3 + u.ox * 3.1 + u.oz * 1.7) * 43758.5453; return v - Math.floor(v); };
  const xR = s.x0 + o.W;   // the room's usable right edge (the stair tower takes the rest)
  // marble wainscot and its brass cap on the side and back walls (doors and cars sit proud of it)
  if (o.marble) {
    const WH = 1.45;
    for (const [ax, az, bx, bz, nx, nz] of [[s.x0, s.z0, s.x0, s.z1, 1, 0], [xR, s.z1, xR, s.z0, -1, 0], [s.x0, s.z1, xR, s.z1, 0, -1]] as [number, number, number, number, number, number][]) {
      const off = 0.012;
      k.quad([ax + nx * off, 0.15, az + nz * off], [bx - ax, 0, bz - az], [0, WH - 0.15, 0], [nx, 0, nz], o.marble);
      k.box(Math.min(ax, bx) + (nx > 0 ? 0 : nx < 0 ? -0.03 : 0), WH, Math.min(az, bz) + (nz < 0 ? -0.03 : 0), Math.max(ax, bx) + (nx > 0 ? 0.03 : 0), WH + 0.035, Math.max(az, bz) + (nz < 0 ? 0 : 0), BRASS, { occlude: false });
    }
  }
  // terrazzo border: a darker band along the walls with brass divider strips (the field keeps its own terrazzo)
  if (o.terrazzo) {
    const bw = 0.34, BORDER = tint(M.terrazzo, '#6a5e4a'), up: [number, number, number] = [0, 1, 0];
    for (const [x, z, w, d] of [[s.x0, s.z0, o.W, bw], [s.x0, s.z1 - bw, o.W, bw], [s.x0, s.z0 + bw, bw, o.D - 2 * bw], [xR - bw, s.z0 + bw, bw, o.D - 2 * bw]] as [number, number, number, number][]) k.quad([x, 0.0015, z], [w, 0, 0], [0, 0, d], up, BORDER);
    for (const [x, z, w, d] of [[s.x0 + bw, s.z0 + bw, o.W - 2 * bw, 0.006], [s.x0 + bw, s.z1 - bw, o.W - 2 * bw, 0.006], [s.x0 + bw, s.z0 + bw, 0.006, o.D - 2 * bw], [xR - bw, s.z0 + bw, 0.006, o.D - 2 * bw]] as [number, number, number, number][]) k.quad([x, 0.0025, z], [w, 0, 0], [0, 0, d], up, BRASS, { tess: 99 });
  }
  // the directory: a brass frame and a header plate around the felt letter board
  P.pbox(k, o.dirf, -0.64, 0.96, -0.045, 0.64, 1.0, 0.0, BRASS, { occlude: false }); P.pbox(k, o.dirf, -0.64, 2.2, -0.045, 0.64, 2.24, 0.0, BRASS, { occlude: false });
  for (const sx of [-1, 1]) P.pbox(k, o.dirf, sx * 0.62 - 0.02, 1.0, -0.045, sx * 0.62 + 0.02, 2.2, 0.0, BRASS, { occlude: false });
  P.pbox(k, o.dirf, -0.4, 2.27, -0.04, 0.4, 2.4, 0.0, BRASS, { occlude: false }); P.pbox(k, o.dirf, -0.34, 2.3, -0.042, 0.34, 2.37, -0.04, tint(M.black, '#1a1410'), { occlude: false });   // DIRECTORY
  // elevator floor dials (a brass half-moon plate, a dark face, the needle) and the call plate beside each car
  for (let q = 0; q < o.cars; q++) {
    const x = s.x0 + (o.W / o.cars) * (q + 0.5), z = s.z1 - 0.03;
    k.box(x - 0.26, 2.42, z - 0.025, x + 0.26, 2.66, z, BRASS, { occlude: false });
    k.box(x - 0.21, 2.46, z - 0.028, x + 0.21, 2.62, z - 0.025, tint(M.paper, '#e8dcc0'), { occlude: false });
    const ang = (h(q, 1) - 0.5) * 2.2, nl = 0.13; k.obox(x + Math.sin(ang) * nl / 2, 2.47, z - 0.03, 0.006, 0.006, 0.004, 0, M.black, { occlude: false }); k.box(x - 0.004 + Math.sin(ang) * nl * 0.5, 2.47, z - 0.031, x + 0.004 + Math.sin(ang) * nl * 0.5, 2.47 + Math.cos(ang) * nl, z - 0.029, M.black, { occlude: false });
    const bx = x + 0.78; k.box(bx - 0.05, 1.0, z - 0.015, bx + 0.05, 1.25, z, BRASS, { occlude: false }); for (const by of [1.07, 1.17]) k.cyl(bx, by, z - 0.02, 0.016, 0.012, tint(M.paper, '#f0e8d0'), 8);
    for (let m = 0; m < 3; m++) k.quad([x - 0.5 + h(q, 10 + m) * 1.0, 0.003, s.z1 - 0.9 - h(q, 20 + m) * 0.6], [0.05, 0, 0.012], [0.008, 0, -0.03], [0, 1, 0], tint(M.black, '#14100c'), { tess: 99 });   // heel marks
  }
  // the mailbox at the foot of the chute
  k.box(s.x0 + 0.02, 0.85, s.z1 - 0.45, s.x0 + 0.2, 1.4, s.z1 - 0.1, BRASS, { occlude: false });
  k.box(s.x0 + 0.2, 1.22, s.z1 - 0.38, s.x0 + 0.205, 1.25, s.z1 - 0.17, M.black, { occlude: false });
  // wear: the lane from the street door to the cars, dust at the wall bases, butts by the urns, a dropped newspaper
  const dx = u.door.t; wornLane(k, dx, s.z0 + 0.4, (s.x0 + xR) / 2, s.z1 - 1.2, 0.9, 0.0035);
  for (const [ax, az, bx, bz, nx, nz] of [[s.x0, s.z0, s.x0, s.z1, 1, 0], [xR, s.z1, xR, s.z0, -1, 0], [s.x0, s.z1, xR, s.z1, 0, -1]] as [number, number, number, number, number, number][]) smokeStain(k, ax, az, bx, bz, nx, nz, 0.0, 0.12);
  for (let z = s.z0 + 2, i = 0; z < s.z1 - 2; z += 4, i++) for (let m = 0; m < 3; m++) k.cyl(s.x0 + 0.62 + h(i, 30 + m) * 0.3, 0.001, z - 0.2 + h(i, 40 + m) * 0.4, 0.004, 0.006, tint(M.paper, '#e8e0d0'), 5);
  k.box(dx - 0.6 + h(5, 5) * 1.2, 0.002, s.z0 + 1.6 + h(6, 6), dx - 0.32 + h(5, 5) * 1.2, 0.012, s.z0 + 1.82 + h(6, 6), tint(M.newsprint, '#d8d2c0'), { occlude: false });
  // v5.1 (oversight 10 Dec: "still a big empty box"): a waiting bench, a reception desk, sconces between the cars, and the
  // brass-and-glass vestibule inside the street door
  const BENCH = tint(M.woodDark, '#4a3020');
  { const L = 1.8, zA = s.z0 + 3.4; if (o.W > 4.5 && zA + L < s.z1 - 5.8) {   // right wall, clear of the cigar stand and the side cars
      k.at(0, () => P.bench(k, { x: xR - 0.32, z: zA + L, yaw: -Math.PI / 2 }, L, BENCH));
      k.box(xR - 0.1, 0.47, zA, xR - 0.05, 0.95, zA + L, BENCH, { occlude: false });   // backrest against the marble
      for (const z of [zA + 0.1, zA + L - 0.1]) k.box(xR - 0.36, 0.47, z - 0.03, xR - 0.08, 0.68, z + 0.03, BRASS, { occlude: false });   // brass arms
      k.benchSlots('lobby_wait', { x: xR - 0.32, z: zA + L, yaw: -Math.PI / 2 }, L); } }
  { const dx0 = s.x0 + 0.7, dz = s.z1 - 5.0; if (o.D > 9 && dx0 + 1.6 < s.x0 + o.W * 0.45) {   // reception desk, front-left of the cars
      k.box(dx0, 0, dz, dx0 + 1.6, 0.74, dz + 0.65, tint(M.woodDark, '#3a2618'), { collide: 'cover' });
      k.box(dx0 - 0.02, 0.74, dz - 0.03, dx0 + 1.62, 0.78, dz + 0.68, tint(M.woodDark, '#2a1a10'), { occlude: false });
      k.box(dx0 + 0.05, 0.1, dz - 0.012, dx0 + 1.55, 0.66, dz, tint(M.woodDark, '#4a3020'), { occlude: false });   // a raised front panel
      k.box(dx0 + 0.2, 0.78, dz + 0.15, dx0 + 0.6, 0.81, dz + 0.45, tint(M.vinylBrown, '#3a1a14'), { occlude: false });   // the sign-in ledger
      k.box(dx0 + 0.22, 0.81, dz + 0.17, dx0 + 0.58, 0.812, dz + 0.43, tint(M.paper, '#ece4cc'), { occlude: false });
      k.cyl(dx0 + 1.3, 0.78, dz + 0.45, 0.07, 0.02, BRASS, 10); k.cyl(dx0 + 1.3, 0.8, dz + 0.45, 0.01, 0.32, BRASS, 6); k.cyl(dx0 + 1.3, 1.08, dz + 0.4, 0.12, 0.08, tint(M.enamelGreen, '#1e5a32', { e: 0.25 }), 10, { r1: 0.05 });
      k.light(dx0 + 1.3, 1.05, dz + 0.38, [1, 0.84, 0.6], 0.4, 'bulb');
      k.at(0, () => P.chair(k, { x: dx0 + 0.8, z: dz + 1.05, yaw: Math.PI }, tint(M.woodDark, '#3a2618')));
      k.slot('lobby_desk', dx0 + 0.8, 0, dz + 1.05, Math.PI, { pose: 'sit', seat: 0.49 }); } }
  // sconces on the back wall between the cars
  for (let q = 1; q < o.cars; q++) sconce(k, s.x0 + (o.W / o.cars) * q, 2.05, s.z1 - 0.02, 0, -1, 0.55, BRASS);
  // vestibule: glass side screens and a brass transom inside the street door (open in the middle: no inner doors to snag on)
  { const vw = 1.1, vd = 1.6, vx0 = dx - vw, vx1 = dx + vw, z0 = s.z0;
    if (vx0 > s.x0 + 0.4 && vx1 < xR - (o.W > 4.5 ? 1.6 : 0.4)) {
      for (const x of [vx0, vx1]) {
        k.box(x - 0.006, 0.12, z0 + 0.05, x + 0.006, 2.5, z0 + vd, tint(M.glass, '#d0d8d4'), { glass: true, occlude: false, collide: true });
        k.box(x - 0.03, 0, z0 + 0.04, x + 0.03, 0.12, z0 + vd, BRASS, { occlude: false });   // brass kick rail
        k.box(x - 0.03, 2.5, z0 + 0.04, x + 0.03, 2.56, z0 + vd, BRASS, { occlude: false });
        k.box(x - 0.035, 0, z0 + vd - 0.035, x + 0.035, 2.95, z0 + vd + 0.035, BRASS, { occlude: false });   // the front post
      }
      k.box(vx0, 2.5, z0 + vd - 0.03, vx1, 2.58, z0 + vd + 0.03, BRASS, { occlude: false });   // the transom bar
      k.box(vx0, 2.58, z0 + vd - 0.004, vx1, 2.95, z0 + vd + 0.004, tint(M.glass, '#d8dcd4'), { glass: true, occlude: false });   // the transom light
      k.box(vx0 + 0.1, 0.0015, z0 + 0.1, vx1 - 0.1, 0.012, z0 + vd - 0.1, tint(M.carpetRed, '#3a2a24'), { occlude: false });   // the door mat
    } }
  void o.tower;
}

export function genHotelLobby(c: GenCtx) {
  const { k, r } = c; const H = Math.min(6, Math.max(4.2, c.b.fh * 1.4));
  const s = bigRoom(c, 'lobby', H, { floor: r.pick([M.terrazzo, M.carpetRed, M.marble]), wall: r.pick([M.wallpaper, M.marble, M.panelingLight, M.wallpaperGreen]), ceiling: M.tin, frame: tint(M.chrome, '#b08a4a'), door: M.woodDark });
  const tower = c.b.roof ? towerLayout(c.unit, c.b) : null;
  if (tower) stairTower(c, tower, s.cell);
  const W = s.x1 - s.x0, D = s.z1 - s.z0;
  // front desk across the back third, key rack and pigeonholes behind it, bell, register book
  const dz = s.z0 + D * 0.62;
  // where the fire stair's door is behind the desk's line, the desk stops short of it (it stood across the door)
  const room = tower && dz + 2 > tower.zs - 1.4 ? tower.x0 - 0.25 - s.x0 : W, deskLen = Math.min(room < W ? room - 0.3 : W - 2.2, 5), dkx = room < W ? s.x0 + 0.3 : s.x0 + (W - deskLen) / 2, dkm = dkx + deskLen / 2;
  P.counter(k, { x: dkx, z: dz, yaw: 0 }, deskLen, { h: 1.1, d: 0.7, top: M.marble, front: M.paneling, overhang: 0.1 });
  const kf = { x: dkx, z: Math.min(s.z1 - 0.06, dz + 2.0), yaw: 0 };
  P.pbox(k, kf, 0, 1.0, 0, deskLen, 2.4, 0.06, M.woodDark, { occlude: false });
  for (let x = 0.08; x < deskLen - 0.1; x += 0.14) for (let y = 1.08; y < 2.3; y += 0.18) P.pbox(k, kf, x, y, -0.02, x + 0.11, y + 0.14, 0, r.chance(0.3) ? M.paper : M.black, { occlude: false });
  k.slot('desk_clerk', dkm, 0, dz + 1.2, Math.PI);
  k.marker('shop', dkm, 0, dz - 0.7, 'front desk');
  k.marker('wait', s.x0 + 1, 0.42, s.z0 + 2.2, 'lobby armchair');
  P.register(k, { x: Math.min(dkm + 1, dkx + deskLen - 0.35), z: dz + 0.35, yaw: 0 }, 1.1);
  // lounge: armchairs, sofa, potted palms (tubs), standing ashtrays, columns
  for (let q = 0; q < Math.min(4, Math.floor(W / 2)); q++) { const x = s.x0 + 1 + q * 1.8; P.armchair(k, { x, z: s.z0 + 2.2, yaw: Math.PI }, r.pick([M.vinylGreen, M.fabricCamel, M.vinylBrown, M.fabricRust])); if (r.chance(0.3)) k.slot('guest_lounge', x, 0, s.z0 + 2.2, 0, { pose: 'sit', seat: 0.44 }); }
  if (W > 6) for (const x of [s.x0 + W / 3, s.x0 + (2 * W) / 3]) k.box(x - 0.3, 0, s.z0 + D * 0.4 - 0.3, x + 0.3, H, s.z0 + D * 0.4 + 0.3, M.marble, { collide: 'cover' });
  for (const x of [s.x0 + 0.6, s.x1 - 0.6]) { k.cyl(x, 0, s.z0 + 0.9, 0.3, 0.5, tint(M.steel, '#7a6a4a'), 10, { collide: true }); for (let q = 0; q < 6; q++) k.obox(x, 0.9, s.z0 + 0.9, 0.04, 0.5, 0.35, q, tint(M.fabricOlive, '#3a5a2a')); }
  P.elevatorDoors(k, { x: tower ? s.x0 + 0.02 : s.x1 - 0.02, z: s.z1 - (tower ? 3.4 : 1.4), yaw: tower ? -Math.PI / 2 : Math.PI / 2 }, 1.05);
  for (let q = 0; q < 2; q++) P.payphone(k, { x: s.x0 + 0.02, z: s.z1 - 1 - q * 0.75, yaw: -Math.PI / 2 }, 'hotel payphone');
  for (let z = s.z0 + 2; z < s.z1; z += 3.5) P.pendant(k, s.x0 + W / 2, z, H, 1.2, 3.0, tint(M.chrome, '#b08a4a'));
  k.marker('hide', s.x0 + 0.5, 0, s.z1 - 0.5, 'luggage room');
}

/** The waist-high walls of a booth somebody works in: a counter ledge toward the street (z0), a way in at the back */
export function boothWalls(k: Kit, x0: number, z0: number, x1: number, z1: number, m: Mat, y = 0) {
  const T = 0.05, way = Math.min(0.75, (x1 - x0) * 0.5);
  for (const b of [[x0, z0, x1, z0 + T], [x0, z0 + T, x0 + T, z1], [x1 - T, z0 + T, x1, z1], [x0 + T, z1 - T, x1 - T - way, z1]]) k.box(b[0], y, b[1], b[2], y + 1.0, b[3], m, { collide: true });
  k.box(x0, y + 1.0, z0 - 0.04, x1, y + 1.04, z0 + 0.28, M.woodDark, { occlude: false });
}

export function genGarage(c: GenCtx) {
  const { k, r } = c; const H = Math.min(5, Math.max(3.6, c.b.fh));
  const s = bigRoom(c, 'garage', H, { floor: M.concrete, wall: r.pick([M.brickPainted, M.brick, tint(M.plasterCream, '#b0a888')]), ceiling: M.ceilingPlaster, frame: M.steel, door: tint(M.steel, '#6a6a5a') });
  const W = s.x1 - s.x0, D = s.z1 - s.z0;
  for (let x = s.x0 + 6; x < s.x1 - 2; x += 6) for (let z = s.z0 + 6; z < s.z1 - 2; z += 6) k.box(x - 0.25, 0, z - 0.25, x + 0.25, H, z + 0.25, M.concrete, { collide: 'cover' });
  // painted bay lines, a glass dispatch booth, tool benches, tires, oil drums, a grease pit hint
  for (let x = s.x0 + 2.8; x < s.x1 - 1; x += 2.8) k.box(x - 0.05, 0.003, s.z0 + D * 0.4, x + 0.05, 0.008, s.z1 - 0.3, tint(M.paper, '#d8c86a'), { occlude: false });
  const bx = s.x0 + 0.2, bz = s.z0 + 1.6;
  boothWalls(k, bx, bz, bx + 2.4, bz + 2.0, M.paintGrey);
  k.box(bx, 1.0, bz, bx + 2.4, 2.4, bz + 0.03, M.glass, { glass: true, occlude: false }); k.box(bx + 2.37, 1.0, bz, bx + 2.4, 2.4, bz + 2.0, M.glass, { glass: true, occlude: false });
  k.box(bx, 2.4, bz, bx + 2.4, 2.5, bz + 2.0, M.paintGrey, { occlude: false });
  P.desk(k, { x: bx + 1.2, z: bz + 1.2, yaw: Math.PI }, 1.2, 0.6, M.steel);
  k.slot('dispatcher', bx + 1.2, 0, bz + 1.6, Math.PI);
  k.marker('shop', bx + 1.2, 0, bz - 0.6, 'dispatch window');
  for (let q = 0; q < r.int(3, 8); q++) k.cyl(s.x1 - 0.5 - (q % 3) * 0.65, 0, s.z1 - 0.5 - Math.floor(q / 3) * 0.65, 0.29, 0.88, r.pick([M.paintRed, tint(M.paintRed, '#3a5a3a'), M.paintGrey]), 10, { collide: 'cover' });
  for (let q = 0; q < r.int(4, 10); q++) k.cyl(s.x0 + 0.5, 0.0 + (q % 4) * 0.22, s.z1 - 1 - Math.floor(q / 4) * 0.7, 0.33, 0.21, M.rubber, 12);
  P.counter(k, { x: s.x0 + 3, z: s.z1 - 0.7, yaw: 0 }, Math.min(4, W - 4), { top: M.woodDark, front: M.paintGrey, h: 0.9 });
  for (let x = s.x0 + 2; x < s.x1; x += 4) for (let z = s.z0 + 2; z < s.z1; z += 4) P.fluorescent(k, x, z, H, 2.4, 2.2, 0);
  for (let q = 0; q < 3; q++) if (4 + q * 3 < W - 0.6) k.slot('mechanic', s.x0 + 4 + q * 3, 0, s.z0 + D * 0.6, 0);
  k.marker('hide', s.x1 - 1.5, 0, s.z1 - 1.5, 'behind drums');
  k.marker('spawn', s.x0 + W / 2, 0, s.z0 + D / 2, 'bay');
}

export function genChurch(c: GenCtx) {
  const { k, r } = c; const H = Math.min(12, Math.max(6, c.b.top - c.unit.y - 1));
  const s = bigRoom(c, 'nave', H, { floor: r.pick([M.terrazzo, M.planks, M.marble]), wall: r.pick([M.plasterCream, tint(M.marble, '#c9bc9a'), M.brickPainted]), ceiling: tint(M.ceilingPlaster, '#b8ab8a'), frame: M.woodDark, door: M.woodDark });
  const W = s.x1 - s.x0, D = s.z1 - s.z0;
  // pews in two banks with a centre aisle, sanctuary rail and altar, stained-glass glow, votive stand
  const aisle = 1.4, pewLen = (W - aisle - 1.2) / 2;
  for (let z = s.z0 + 2.5; z < s.z1 - 4.5; z += 1.0) for (const side of [0, 1]) {
    const x = side ? s.x0 + 0.6 + pewLen + aisle : s.x0 + 0.6;
    P.bench(k, { x, z, yaw: 0 }, pewLen, M.woodDark);
    k.box(x, 0.47, z - 0.24, x + pewLen, 0.95, z - 0.18, M.woodDark, { occlude: false });   // backs to the street: pews face the altar
    if (r.chance(0.12)) k.slot('parishioner', x + r.range(0.3, pewLen - 0.3), 0, z, 0, { pose: 'sit', seat: 0.47 });
  }
  // the sanctuary step and rail stay behind the street door's path (doorway rule: in a shallow storefront church 3.6 m from
  // the back wall was the front door); too shallow for a sanctuary, the altar table stands on the floor at the back
  const sd = Math.min(3.6, D - 2.0), ay = sd >= 2.2 ? 0.35 : 0;
  if (sd >= 2.2) {
    k.box(s.x0, 0, s.z1 - sd, s.x1, 0.35, s.z1, M.marble, { collide: true });
    k.box(s.x0 + 0.5, 0.35, s.z1 - sd, s.x1 - 0.5, 1.15, s.z1 - sd + 0.1, M.woodDark, { collide: 'cover' });
  }
  if (D >= 3.2) {
    k.box(s.x0 + W / 2 - 1.2, ay, s.z1 - 1.8, s.x0 + W / 2 + 1.2, ay + 1.0, s.z1 - 1.0, M.marble, { collide: 'cover' });
    k.box(s.x0 + W / 2 - 1.3, ay + 1.0, s.z1 - 1.85, s.x0 + W / 2 + 1.3, ay + 1.02, s.z1 - 0.95, M.enamelWhite, { occlude: false });
  }
  for (let z = s.z0 + 3; z < s.z1 - 3; z += 3.2) for (const x of [s.x0 + 0.01, s.x1 - 0.01]) {
    const nx = x < s.x0 + 1 ? 1 : -1;
    k.box(x - 0.005 * nx, H * 0.35, z - 0.6, x + 0.02 * nx, H * 0.8, z + 0.6, r.pick([tint(M.neonBlue, '#6a8ac0', { e: 0.9 }), tint(M.neonRed, '#c05a4a', { e: 0.9 }), tint(M.bulb, '#d0a050', { e: 0.9 })]), { occlude: false });
    k.light(x + nx * 0.8, H * 0.6, z, [0.8, 0.7, 0.85], 2.0, 'window');
  }
  for (let q = 0; q < 12; q++) k.cyl(s.x0 + 1 + (q % 6) * 0.1, 0.9, s.z1 - 4.2 - Math.floor(q / 6) * 0.1, 0.025, 0.06, tint(M.bulb, '#ffb060', { e: 2 }), 6);
  k.light(s.x0 + 1.2, 1.2, s.z1 - 4.3, [1, 0.6, 0.3], 0.6, 'bulb');
  for (let z = s.z0 + 3; z < s.z1; z += 4.5) P.pendant(k, s.x0 + W / 2, z, H, H * 0.5, 4.5, tint(M.chrome, '#b08a4a'));
  k.slot('priest', s.x0 + W / 2, 0.35, s.z1 - 2.2, Math.PI);
  k.marker('hide', s.x1 - 0.8, 0, s.z0 + 1.0, 'confessional');
  void D;
}

export function genUnionHall(c: GenCtx) {
  const { k, r } = c; const H = Math.min(5, Math.max(3.8, c.b.fh * 1.2));
  const s = bigRoom(c, 'hall', H, { floor: M.linoGreen, wall: r.pick([M.plasterGreen, M.plasterCream, M.panelingLight]), ceiling: M.acoustic, frame: M.steel, door: M.paintBrown });
  const W = s.x1 - s.x0, D = s.z1 - s.z0;
  // low stage with lectern and flags (generic), folding chairs in rows, bulletin boards, coffee urn table
  k.box(s.x0, 0, s.z1 - 2.6, s.x1, 0.6, s.z1, M.planks, { collide: true });
  k.box(s.x0 + W / 2 - 0.3, 0.6, s.z1 - 1.8, s.x0 + W / 2 + 0.3, 1.8, s.z1 - 1.4, M.woodDark, { collide: 'cover' });
  for (const x of [s.x0 + 0.8, s.x1 - 0.8]) { k.cyl(x, 0.6, s.z1 - 0.6, 0.02, 2.3, tint(M.chrome, '#b08a4a'), 6); k.box(x, 2.0, s.z1 - 0.62, x + 0.9 * (x < s.x0 + 2 ? 1 : -1), 2.8, s.z1 - 0.6, r.pick([M.paintRed, tint(M.paintRed, '#3c4a63')]), { occlude: false }); }
  for (let z = s.z0 + 2; z < s.z1 - 3.5; z += 0.95) for (let x = s.x0 + 0.8; x < s.x1 - 0.5; x += 0.55) { if (Math.abs(x - (s.x0 + W / 2)) < 0.5) continue; if (r.chance(0.08)) continue; P.chromeChair(k, { x, z, yaw: Math.PI }, M.paintGrey); }
  P.table(k, { x: s.x0 + 1.0, z: s.z0 + 1.0, yaw: 0 }, 1.6, 0.7, M.formicaCream);
  for (const ox of [0.5, 1.0]) k.cyl(s.x0 + 0.2 + ox, 0.75, s.z0 + 1.0, 0.14, 0.5, M.chrome, 10);
  for (let z = s.z0 + 2; z < s.z1 - 3; z += 3) { k.artSlot('notice', s.x1 - 0.036, 1.6, z + 0.8, 1.6, 1.0, -1, 0); k.box(s.x1 - 0.03, 1.1, z, s.x1 - 0.01, 2.1, z + 1.6, tint(M.paper, '#a8834a'), { occlude: false }); for (let q = 0; q < 5; q++) k.box(s.x1 - 0.035, 1.2 + r.range(0, 0.7), z + 0.1 + r.range(0, 1.2), s.x1 - 0.03, 1.4 + r.range(0, 0.7), z + 0.3 + r.range(0, 1.2), M.paper, { occlude: false }); }
  for (let x = s.x0 + 1.5; x < s.x1; x += 3) for (let z = s.z0 + 1.5; z < s.z1; z += 3) P.fluorescent(k, x, z, H, 1.22, 2.4, Math.PI / 2);
  k.slot('speaker', s.x0 + W / 2, 0.6, s.z1 - 1.2, Math.PI);
  for (let q = 0; q < 6; q++) k.slot('member', s.x0 + 1 + r.range(0, W - 2), 0, s.z0 + 2 + r.range(0, D - 6), 0);
  P.payphone(k, { x: s.x0 + 0.02, z: s.z0 + 2.5, yaw: -Math.PI / 2 }, 'hall payphone');
  k.marker('hide', s.x1 - 0.5, 0.6, s.z1 - 0.4, 'backstage');
}

export function genCinemaLobby(c: GenCtx) {
  const { k, r, unit: u } = c; const H = Math.min(6.5, Math.max(4.5, c.b.fh * 1.4));
  const s = bigRoom(c, 'lobby', H, { floor: M.carpetRed, wall: r.pick([tint(M.wallpaper, '#8a3a2a'), M.panelingLight, tint(M.plasterCream, '#b88a5a')]), ceiling: M.tin, frame: tint(M.chrome, '#b08a4a'), door: tint(M.chrome, '#b08a4a') });
  const W = s.x1 - s.x0, D = s.z1 - s.z0;
  const lobbyD = Math.min(7, D * 0.35);
  // ticket booth inside the doors, concession stand, poster frames, then the auditorium behind a wall with two doors
  boothWalls(k, s.x0 + 0.3, s.z0 + 0.6, s.x0 + 1.8, s.z0 + 1.8, tint(M.chrome, '#b08a4a'));
  k.box(s.x0 + 0.3, 1.0, s.z0 + 0.6, s.x0 + 1.8, 2.2, s.z0 + 0.63, M.glass, { glass: true, occlude: false });
  k.slot('cashier', s.x0 + 1.0, 0, s.z0 + 1.3, Math.PI); k.marker('register', s.x0 + 1.0, 1.0, s.z0 + 0.8, 'ticket booth');
  P.displayCase(k, { x: s.x1 - 0.65, z: s.z0 + 1.0, yaw: -Math.PI / 2 }, Math.min(3.5, lobbyD - 1.5), { goods: 'candy', d: 0.7 });
  k.slot('concession', s.x1 - 0.35, 0, s.z0 + 2.2, -Math.PI / 2); k.marker('shop', s.x1 - 1.7, 0, s.z0 + 2.2, 'concession');
  for (let z = s.z0 + 1.5; z < s.z0 + lobbyD; z += 1.4) { k.box(s.x0 + 0.01, 1.0, z, s.x0 + 0.05, 2.4, z + 0.9, M.black, { occlude: false }); k.artSlot('poster', s.x0 + 0.06, 1.7, z + 0.45, 0.78, 1.24, 1, 0); k.box(s.x0 + 0.05, 1.08, z + 0.06, s.x0 + 0.055, 2.32, z + 0.84, tint(M.sign, r.pick(['#c0503a', '#d0a040', '#3a5a8a', '#efe3c4']), { e: 0.6 }), { occlude: false }); }
  for (let x = s.x0 + 1; x < s.x1; x += 2.5) P.globeLight(k, x, s.z0 + lobbyD / 2, H, 2.6);
  // auditorium cell
  const za = s.z0 + lobbyD;
  const dw = 1.4, ops = [{ s0: s.x1 - (s.x0 + 1.0 + dw), s1: s.x1 - (s.x0 + 1.0), y0: 0, y1: 2.3 }, { s0: 1.0, s1: 1.0 + dw, y0: 0, y1: 2.3 }];
  k.wall(s.x1, za, s.x0, za, 0, H, tint(M.wallpaper, '#6a2a24'), 1, ops);
  const aud = k.cell('auditorium', [s.x0, 0, za + 0.15, s.x1, H, s.z1], 0);
  k.wall(s.x0, za + 0.15, s.x1, za + 0.15, 0, H, M.black, 1, [{ s0: 1.0, s1: 1.0 + dw, y0: 0, y1: 2.3 }, { s0: W - 1.0 - dw, s1: W - 1.0, y0: 0, y1: 2.3 }], { collide: false });
  for (const a of [s.x0 + 1.0, s.x1 - 1.0 - dw]) { for (const x of [a - 0.05, a + dw]) k.box(x, 0, za - 0.02, x + 0.05, 2.35, za + 0.17, M.woodDark, { occlude: false }); k.box(a, 2.3, za - 0.02, a + dw, 2.35, za + 0.17, M.woodDark, { occlude: false }); }   // the openings' frames: without them one looked into the wall
  k.portalRect(s.cell, aud, s.x0 + 1.0, za, s.x0 + 1.0 + dw, za, 0, 2.3);
  k.portalRect(s.cell, aud, s.x1 - 1.0 - dw, za, s.x1 - 1.0, za, 0, 2.3);
  const ad = s.z1 - za - 0.15;
  // seat rows on a flat floor, facing the screen (they faced the lobby, on steps that rose toward the screen), screen glow
  for (let z = za + 1.5, row = 0; z < s.z1 - 3; z += 0.95, row++) {
    const y = 0; void row;
    k.box(s.x0 + 0.3, 0, z - 0.5, s.x1 - 0.3, y + 0.001, z + 0.45, M.carpetRed, { collide: y > 0.05 });
    for (let x = s.x0 + 1.4; x < s.x1 - 1.3; x += 0.55) { if (Math.abs(x - (s.x0 + W / 2)) < 0.6) continue; k.box(x - 0.24, y, z - 0.22, x + 0.24, y + 0.45, z + 0.2, M.vinylRed, { occlude: false }); k.box(x - 0.24, y + 0.45, z - 0.22, x + 0.24, y + 0.95, z - 0.12, M.vinylRed, { occlude: false }); }
  }
  void ad;
  k.box(s.x0 + 0.8, 1.6, s.z1 - 0.12, s.x1 - 0.8, H - 0.6, s.z1 - 0.05, tint(M.tvGlow, '#b0b8c0', { e: 0.9 }), { occlude: false });
  k.light(s.x0 + W / 2, H / 2, s.z1 - 2, [0.7, 0.75, 0.85], 3.0, 'neon', 2);
  for (let z = za + 2; z < s.z1 - 2; z += 4) for (const x of [s.x0 + 0.05, s.x1 - 0.05]) { k.box(x - 0.04, 2.2, z - 0.15, x + 0.04, 2.5, z + 0.15, tint(M.bulb, '#ff9050', { e: 1.2 }), { occlude: false }); k.light(x + (x < s.x0 + 1 ? 0.4 : -0.4), 2.3, z, [1, 0.5, 0.3], 0.35, 'bulb'); }
  k.box(s.x0 + 0.2, 2.25, za + 0.2, s.x0 + 0.6, 2.4, za + 0.25, M.exitSign, { occlude: false });
  const seatX: number[] = []; for (let x = s.x0 + 1.4; x < s.x1 - 1.3; x += 0.55) if (Math.abs(x - (s.x0 + W / 2)) >= 0.6) seatX.push(x);
  const rows = Math.max(0, Math.ceil((s.z1 - 3 - (za + 1.5)) / 0.95 - 1e-6)), taken = new Set<string>();
  for (let q = 0; q < 8; q++) {   // each in a real seat, no two in one
    const wx = s.x0 + 1.5 + r.range(0, W - 3), wz = za + 2 + r.range(0, Math.max(1, s.z1 - za - 6)); if (!seatX.length || !rows) continue;
    const row = Math.max(0, Math.min(rows - 1, Math.round((wz - za - 1.5) / 0.95))), x = seatX.reduce((a, b) => (Math.abs(b - wx) < Math.abs(a - wx) ? b : a)), id = `${row}:${x}`; if (taken.has(id)) continue; taken.add(id);
    k.slot('moviegoer', x, 0, za + 1.5 + row * 0.95, 0, { pose: 'sit', seat: 0.45 });
  }
  k.marker('hide', s.x0 + 0.5, 0, s.z1 - 1, 'under the screen');
  void u; void D;
}

/** The upstairs room for a stair rising to height fh, or a null rectangle where the building is too shallow for the flight and a room behind it. */
export function upstairsRoom(u: { w: number; d: number }, fh: number, ring: Float64Array | null) {
  const x0 = PARTY, x1 = u.w - PARTY, top = WALL_T + 1.0 + Math.round(fh / 0.19) * 0.25, rc = fitRect(ring, [x0, top - 1, x1, top + 2], [x0 - 14, WALL_T, x1 + 14, u.d + 22], [], 0.3);
  return { top, rc, fits: rc[3] - rc[1] > 2 };
}
export const upstairsFh = (fh: number) => Math.max(3.2, Math.min(4.6, fh * 1.1));

/** Upstairs trades: street door -> straight stair -> a room fitted over the shops below. */
export function genUpstairs(c: GenCtx, kind: 'pool_hall' | 'gym') {
  const { k, r, unit: u } = c;
  const fh = upstairsFh(c.b.fh);
  const x0 = PARTY, x1 = u.w - PARTY;
  const { top, rc, fits } = upstairsRoom(u, fh, c.ring);   // a building too shallow for the flight has no room up there: its street door stays locked
  const stairCell = k.cell('stair', [x0, 0, WALL_T, x1, fh + 2.6, u.d - PARTY], 0);
  const fo = facadeOpenings(u, c.b.year, c.b.fh);
  k.wall(0, WALL_T, u.w, WALL_T, 0, fh, M.dadoHall, 1, fo.map((q) => ({ ...q, y1: Math.min(q.y1, fh - 0.05) })));
  for (const q of fo) revealBox(k, q.s0, q.s1, q.y0, Math.min(q.y1, fh - 0.05), M.woodDark, q.y0 > 0.01);
  const d = fo.find((q) => q.kind === 'door')!;
  k.portalRect(stairCell, -1, d.s0, 0, d.s1, 0, 0, d.y1);
  k.door(`${u.id}:street`, d.s0, 0, 0.12, d.s1 - d.s0, d.y1, 0, -1, { street: true, glazed: true, locked: u.locked || !fits, cellA: stairCell, cellB: -1, mat: M.woodDark });
  // straight stair running into the building
  const sw = Math.min(1.2, x1 - x0 - 0.1);
  const run = 0.25;
  const zStart = WALL_T + 1.0;
  k.floor(x0, WALL_T, x1, zStart, 0, M.hexWhite);
  k.stair(x0 + (x1 - x0 + sw) / 2, zStart, 0, 1, sw, 0, fh, M.woodDark, { run, rail: 'both', stringer: M.paintBrown });
  // the flight runs in its own well; in a wide lot the street hall in front of it is the full width and the sides are closed off
  const mid = (x0 + x1) / 2, wide = x1 - x0 > sw + 1, sx0 = wide ? mid - sw / 2 - 0.05 : x0, sx1 = wide ? mid + sw / 2 + 0.05 : x1, yc = wide ? fh - 0.12 : fh + 2.6;
  k.wall(x1, WALL_T, x1, zStart, 0, yc, M.dadoHall, 1); k.wall(x0, zStart, x0, WALL_T, 0, yc, M.dadoHall, 1); k.ceiling(x0, WALL_T, x1, zStart, yc, M.ceilingPlaster);
  if (wide) { k.wall(x1, zStart, sx1, zStart, 0, yc, M.dadoHall, 1); k.wall(sx0, zStart, x0, zStart, 0, yc, M.dadoHall, 1); }
  { const zt = fits ? top : Math.min(top, u.d - PARTY); k.wall(sx1, zStart, sx1, zt, 0, fh - 0.02, M.dadoHall, 1); k.wall(sx0, zt, sx0, zStart, 0, fh - 0.02, M.dadoHall, 1); }
  P.bareBulb(k, mid, zStart - 0.5, yc, 1.6);
  // a house too shallow for a room up there: behind the locked door the flight goes up to a wall, under a ceiling (one looked over its top, out of the house)
  if (!fits) { const zb = Math.min(top, u.d - PARTY), y2 = Math.max(yc, fh + 2.6); if (wide) k.wall(sx0, zStart, sx1, zStart, yc, y2, M.dadoHall, 1);
    k.wall(sx1, zb, sx0, zb, 0, y2, M.dadoHall, 1); k.wall(sx1, zStart, sx1, zb, fh - 0.02, y2, M.dadoHall, 1); k.wall(sx0, zb, sx0, zStart, fh - 0.02, y2, M.dadoHall, 1); k.ceiling(sx0, zStart, sx1, zb, y2, M.ceilingPlaster); }
  // hand-painted sign at the foot of the stair
  k.box(x0 + 0.05, 2.4, zStart + 0.5, x0 + 0.08, 2.9, zStart + 1.6, tint(M.sign, kind === 'gym' ? '#d8c8a0' : '#c84a3a'), { occlude: false });
  // the room upstairs: grow over the neighbours' ceilings within the footprint
  const y0 = fh;
  if (!fits) return;
  const room = k.cell(kind, [rc[0], y0, rc[1], rc[2], y0 + (/^b\d+s\d+$/.test(u.id) ? 3.25 : 3.4), rc[3]], 1);
  const H = Math.min(3.6, c.b.top - u.y - y0 - 0.2 > 3 ? 3.6 : 3.1);
  k.room(rc[0], rc[1], rc[2], rc[3], y0, y0 + H, { floor: null, wall: kind === 'gym' ? M.brickPainted : r.pick([M.plasterGreen, M.panelingLight]), ceiling: kind === 'gym' ? M.ceilingPlaster : M.tin }, {}, {});
  // the floor in four pieces round the stairwell: one slab across it was also a lid nobody could climb through
  { const fm = kind === 'gym' ? M.planksWorn : M.planks, e = 0.06, zs = Math.max(rc[1], zStart);
    for (const [a, b, p, q] of [[rc[0] - e, rc[1] - e, rc[2] + e, zs], [rc[0] - e, top, rc[2] + e, rc[3] + e], [rc[0] - e, zs, sx0, top], [sx1, zs, rc[2] + e, top]]) if (p - a > 0.02 && q - b > 0.02) k.floor(a, b, p, q, y0, fm); }
  // stair arrives through a floor opening
  k.portalFloor(stairCell, room, sx0, zStart, sx1, top + 0.01, y0);
  k.use(room);
  // rails round the well: both sides and the head of the opening over the foot of the flight
  { const RAIL = (ax: number, az: number, bx: number, bz: number) => { k.box(Math.min(ax, bx) - 0.025, y0 + 0.9, Math.min(az, bz) - 0.025, Math.max(ax, bx) + 0.025, y0 + 0.96, Math.max(az, bz) + 0.025, M.woodDark, { occlude: false }); const n = Math.max(1, Math.round(Math.hypot(bx - ax, bz - az) / 1.1)); for (let q = 0; q <= n; q++) { const x = ax + (bx - ax) * q / n, z = az + (bz - az) * q / n; k.box(x - 0.025, y0, z - 0.025, x + 0.025, y0 + 0.9, z + 0.025, M.woodDark, { occlude: false }); }
      k.collider({ c: [(ax + bx) / 2, y0 + 0.5, (az + bz) / 2], h: [Math.abs(bx - ax) / 2 + 0.03, 0.5, Math.abs(bz - az) / 2 + 0.03], yaw: 0 }); };
    const zr = Math.max(rc[1] + 0.03, zStart); RAIL(sx0 - 0.03, zr, sx0 - 0.03, top); RAIL(sx1 + 0.03, zr, sx1 + 0.03, top); if (rc[1] < zStart - 0.3) RAIL(sx0, zStart - 0.03, sx1, zStart - 0.03); }
  const W = rc[2] - rc[0], D = rc[3] - rc[1];
  if (kind === 'pool_hall') {
    let n = 0;
    for (let x = rc[0] + 1.6; x < rc[2] - 1.4; x += 2.9) for (let z = rc[1] + 2.0; z < rc[3] - 1.6; z += 3.9) {
      if (x > x0 - 1.5 && x < x1 + 1.5 && z < top + 1.6) continue;
      k.at(y0, () => P.poolTable(k, { x, z, yaw: 0 })); P.pendant(k, x, z, y0 + H, 0.9, 1.6, M.enamelGreen); n++;
      if (r.chance(0.5) && x + 0.9 < rc[2] - 1.9) k.slot('pool_player', x + 0.9, y0, z, -Math.PI / 2);
    }
    k.box(rc[0] + 0.05, y0 + 0.9, rc[3] - 0.08, rc[0] + 1.6, y0 + 1.9, rc[3] - 0.03, M.woodDark, { occlude: false });
    for (let q = 0; q < 10; q++) k.box(rc[0] + 0.1 + q * 0.14, y0 + 0.9, rc[3] - 0.12, rc[0] + 0.12 + q * 0.14, y0 + 2.3, rc[3] - 0.1, M.woodLight, { occlude: false });
    const cz = rc[2] - 1.8 < x1 + 0.1 ? Math.max(rc[1], top + 1.0) : rc[1];   // clear of the stairwell in a narrow room
    k.at(y0, () => P.counter(k, { x: rc[2] - 1.45, z: cz + 0.4 + Math.min(3, rc[3] - cz - 1.4), yaw: Math.PI / 2 }, Math.min(3, rc[3] - cz - 1.4), { top: M.woodDark, front: M.paneling }));
    k.slot('rack_man', rc[2] - 0.4, y0, cz + 2, -Math.PI / 2); k.marker('shop', rc[2] - 2.0, y0, cz + 2, 'counter');
    P.register(k, { x: rc[2] - 1.15, z: cz + 1.4, yaw: Math.PI / 2 }, y0 + 1.0);
    void n;
  } else {
    // boxing ring with ropes, heavy bags, speed bags, benches, lockers, a scale
    const rx = rc[0] + W / 2, rz = rc[1] + D / 2 + 1;
    const rs = Math.min(5, Math.min(W, D) - 3);
    if (rs > 3) {
      k.box(rx - rs / 2, y0, rz - rs / 2, rx + rs / 2, y0 + 0.9, rz + rs / 2, M.fabricBrown, { collide: true });
      for (const [px, pz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) k.cyl(rx + (px * rs) / 2, y0 + 0.9, rz + (pz * rs) / 2, 0.06, 1.3, M.paintRed, 8);
      for (const h of [1.3, 1.65, 2.0]) for (const [ax, az, bx, bz] of [[-1, -1, 1, -1], [1, -1, 1, 1], [1, 1, -1, 1], [-1, 1, -1, -1]]) {
        const cx = rx + ((ax + bx) * rs) / 4, cz = rz + ((az + bz) * rs) / 4; const lx = Math.abs(bx - ax) * rs / 2, lz = Math.abs(bz - az) * rs / 2;
        k.box(cx - lx / 2 - 0.015, y0 + h, cz - lz / 2 - 0.015, cx + lx / 2 + 0.015, y0 + h + 0.03, cz + lz / 2 + 0.015, M.enamelWhite, { occlude: false });
      }
      k.slot('boxer', rx - 0.8, y0 + 0.9, rz, Math.PI / 2); k.slot('boxer', rx + 0.8, y0 + 0.9, rz, -Math.PI / 2); k.slot('trainer', rx + rs / 2 + 0.6, y0, rz, -Math.PI / 2);
      P.fluorescent(k, rx, rz, y0 + H, 2.4, 3.2, 0);
    }
    for (let q = 0; q < 4; q++) { const x = rc[0] + 1 + q * 1.4; if (x > rc[2] - 0.8) break; k.cyl(x, y0 + H - 0.5, rc[3] - 1.0, 0.012, 0.5, M.steel, 4, { top: false }); k.cyl(x, y0 + 0.9, rc[3] - 1.0, 0.18, 1.1, r.pick([M.vinylRed, M.vinylBrown, M.black]), 10, { collide: true }); }
    for (let q = 0; q < 6; q++) k.box(rc[2] - 0.5, y0, rc[1] + 0.5 + q * 0.42, rc[2] - 0.05, y0 + 1.8, rc[1] + 0.9 + q * 0.42, tint(M.paintGrey, '#5a6a5a'), { collide: q === 0 });
    k.at(y0, () => P.bench(k, { x: rc[0] + 0.5, z: rc[1] + 1.2, yaw: 0 }, 2.2, M.woodLight));
    for (let x = rc[0] + 1.5; x < rc[2]; x += 3) for (let z = rc[1] + 1.5; z < rc[3]; z += 3) P.bareBulb(k, x, z, y0 + H, 1.6);
  }
  k.at(y0, () => P.payphone(k, { x: rc[0] + 0.02, z: (rc[1] + rc[3]) / 2, yaw: -Math.PI / 2 }));
  k.marker('hide', rc[2] - 0.6, y0, rc[3] - 0.6, kind === 'gym' ? 'locker room' : 'back corner');
  k.use(stairCell);
}
