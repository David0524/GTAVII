/**
 * Lisle & Associates, 11th floor (content/interiors.json interior.lisle_office), 5th Ave & W 36th St, west side: a
 * pre-war office tower; the firm is a quiet suite of wood panelling, frosted glass and green-shaded lamps. 1974, PRISTINE
 * grade at the suite, KEPT in the lobby.
 *   Ground: a marble lobby with a starter's desk, the building directory, the elevator bank (one car serves L and 11) and
 *   the stair tower (the freight stairs, which the content lists as the way out to W 37th St).
 *   11th floor: a corridor along the core (the elevator bank at one end, "corridor east" at the other); off it Marjorie's
 *   outer office (the reception desk), Lisle's office through hers (windows on Fifth), the conference room, and the
 *   records room behind a locked door (the ledger cabinet: M20's sneak target).
 * M20 stealth markup (narrative names, gameplay contract): posts['reception desk'] (yaw 180, desk_phone),
 * patrols['guard'] over 'corridor east' -> 'records door' -> 'elevator bank', zones['interior.lisle_records'] (restricted)
 * and zones['interior.lisle_conference'] (the return point).
 */
import type { Kit } from '../../kit/Kit';
import { M, type Mat, tint } from '../../kit/materials';
import * as P from '../../kit/props';
import * as D from '../../kit/dress';
import { deskLamp } from '../../kit/sets';
import { type GenCtx, WALL_T, PARTY, coarse } from '../common';
import { coreFacade, stairTower } from '../vertical';
import * as FS from './foreshadow';
import { towerLayout } from '../../layout';
import { dressOfficeHall } from './lobbyDress';

const MARBLE = tint(M.marble, '#d8d0c0');
const PANEL = tint(M.paneling, '#6a4a30', { wear: 0.1 });
const SUITE_WALL = tint(M.plasterCream, '#d8ccb0', { wear: 0.12 });
const CARPET = tint(M.carpetGreen, '#3a4a3a', { wear: 0.15 });
const FROSTED: Mat = tint(M.glass, '#dfe6e4');

export function genLisle(c: GenCtx) {
  const { k, unit: u } = c;
  const L = towerLayout(u, c.b);
  const x0 = PARTY, x1 = u.w - PARTY, zl = L.zs - 0.15, Hl = 4.2;
  // ------------------------------------------------ ground: the marble lobby
  const lobby = k.cell('lisle_lobby', [x0, 0, WALL_T, x1, Hl, zl], 0);
  coreFacade(c, lobby, { ...L, fh: Hl }, MARBLE, tint(M.chrome, '#b8a878'), M.woodDark, true);
  k.room(x0, WALL_T, x1, zl, 0, Hl, { floor: tint(M.terrazzo, '#c8bca8'), wall: MARBLE, ceiling: tint(M.ceilingPlaster, '#e8e0cc') }, {}, { skip: ['z0', 'z1'], dado: tint(M.marble, '#8a7a6a') });
  k.wall(L.x0, zl, x0, zl, 0, Hl, MARBLE, 1);   // back wall left of the stair tower (the tower draws its own front); was missing: a hole to the void
  const ex = Math.max(x0 + 2.4, L.x0 - 1.6);
  P.elevatorDoors(k, { x: ex, z: zl - 0.02, yaw: 0 }, 1.1, 2.3, tint(M.chrome, '#b8a878'));
  FS.fsElevatorCert(k, ex + 1.15, 1.55, zl - 0.03, -1);   // foreshadow: ELEVATOR INSPECTED 1971
  k.at(0, () => {                                                                      // starter's desk and the directory board
    G2.bbox(k, x0 + 1.4, zl - 2.6);
    k.box(x0 + 0.02, 1.2, zl - 3.0, x0 + 0.05, 2.6, zl - 1.6, tint(M.black, '#1a1a18'), { occlude: false });
    for (let q = 0; q < 18; q++) k.box(x0 + 0.052, 1.3 + q * 0.07, zl - 2.9, x0 + 0.056, 1.33 + q * 0.07, zl - 1.7 - (q % 3) * 0.2, tint(M.paper, '#e8e4d8'), { occlude: false });
    k.artSlot('sign', x0 + 0.06, 1.9, zl - 2.3, 1.05, 1.4, 1, 0, undefined, undefined, 'int.lisle_lobby_directory');   // directory: 'LISLE & ASSOCIATES ........ 1100' among invented tenants; no street number
  });
  for (const z of [WALL_T + 1.8, (WALL_T + zl) / 2, zl - 1.4]) P.globeLight(k, (x0 + x1) / 2, z, Hl, 2.4);
  // lobby dressing: a pre-war office lobby kept up by a building manager (KEPT grade)
  k.box(x0 + 0.6, 0.004, WALL_T + 0.6, x1 - 0.6, 0.008, zl - 0.6, tint(M.terrazzo, '#8a6a4a'), { occlude: false });          // terrazzo field inside a border
  k.box(x0 + 0.75, 0.0085, WALL_T + 0.75, x1 - 0.75, 0.009, zl - 0.75, tint(M.terrazzo, '#c8bca8'), { occlude: false });
  for (const z of [WALL_T + 2.4, (WALL_T + zl) / 2 + 1, zl - 1.2]) for (const x of [x0 + 0.02, x1 - 0.06]) {                          // marble pilasters with bronze sconces
    k.box(x, 0, z - 0.25, x + 0.04, Hl - 0.3, z + 0.25, tint(M.marble, '#a89888'), { occlude: false });
    const nx = x < (x0 + x1) / 2 ? 1 : -1;
    k.cyl(x + 0.02 + nx * 0.12, 2.6, z, 0.07, 0.22, tint(M.chrome, '#a88848'), 10, { r1: 0.04 });
    k.light(x + nx * 0.25, 2.75, z, [1.0, 0.82, 0.55], 0.6, 'bulb');
  }
  k.box(ex + 0.62, 1.1, zl - 0.04, ex + 0.78, 2.6, zl - 0.02, tint(M.chrome, '#b8985a'), { occlude: false });                  // brass mail chute
  k.box(ex + 0.55, 0.85, zl - 0.18, ex + 0.85, 1.1, zl - 0.02, tint(M.chrome, '#b8985a'), { collide: true });                 // the mail box at its foot
  k.box(ex - 0.45, 2.42, zl - 0.04, ex + 0.45, 2.62, zl - 0.02, tint(M.chrome, '#b8985a'), { occlude: false });               // floor-dial indicator
  k.tube([ex, 2.5, zl - 0.05], [ex + 0.25, 2.58, zl - 0.05], 0.006, M.black, 3);
  k.at(0, () => {
    P.bench(k, { x: x1 - 0.4, z: WALL_T + 3.4, yaw: Math.PI / 2 }, 1.8, tint(M.woodDark, '#3a2416'));
    for (const [px, pz] of [[x0 + 0.5, WALL_T + 0.7], [x1 - 0.5, WALL_T + 0.7]] as [number, number][]) {          // potted palms by the doors
      k.cyl(px, 0, pz, 0.22, 0.5, tint(M.enamelGreen, '#2a4a3a'), 12, { collide: true, r1: 0.26 });
      for (let q = 0; q < 7; q++) { const a = q * 0.9; k.tube([px, 0.5, pz], [px + Math.cos(a) * 0.5, 1.1 + (q % 3) * 0.15, pz + Math.sin(a) * 0.5], 0.012, tint(M.enamelGreen, '#3a6a2a'), 4); }
    }
    for (const [ux, uz] of [[ex - 1.0, zl - 0.4], [x1 - 0.4, WALL_T + 5.6]] as [number, number][]) { k.cyl(ux, 0, uz, 0.18, 0.62, tint(M.chrome, '#8a8478'), 12, { collide: true }); k.cyl(ux, 0.62, uz, 0.16, 0.01, tint(M.paper, '#c8b890'), 10); }   // sand urns
    k.box(x1 - 0.2, 0.9, zl - 2.0, x1 - 0.03, 1.8, zl - 1.3, tint(M.paintRed, '#a02018'), { occlude: false });              // fire hose cabinet
  });
  P.wallClock(k, (x0 + x1) / 2, Hl - 0.6, zl - 0.03, 0, -1);
  // the rest of the bank: two more cars' doors with dials (cars 2 and 3; only car 1 is modelled, the others are 'out of service')
  for (const dx of [-1.6, -3.2]) { const xx = ex + dx; if (xx - 0.6 < x0 + 0.3) continue; P.elevatorDoors(k, { x: xx, z: zl - 0.02, yaw: 0 }, 1.1, 2.3, tint(M.chrome, '#b8a878')); k.box(xx - 0.45, 2.42, zl - 0.04, xx + 0.45, 2.62, zl - 0.02, tint(M.chrome, '#b8985a'), { occlude: false }); }
  // the cigar stand by the door: a glass case of cigars and candy, a magazine rack, the papers stacked on the counter
  k.at(0, () => {
    P.displayCase(k, { x: x0 + 1.25, z: WALL_T + 1.6, yaw: -Math.PI / 2 }, 1.8, { goods: 'cigars' });   // out from the wall: the clerk stands behind it
    k.box(x0 + 0.03, 0.5, WALL_T + 3.6, x0 + 0.35, 1.7, WALL_T + 4.8, tint(M.woodDark, '#3a2416'), { collide: true });
    for (let q = 0; q < 12; q++) k.box(x0 + 0.35, 0.6 + Math.floor(q / 4) * 0.36, WALL_T + 3.65 + (q % 4) * 0.28, x0 + 0.37, 0.88 + Math.floor(q / 4) * 0.36, WALL_T + 3.88 + (q % 4) * 0.28, tint(M.paper, ['#c84030', '#e8d8b0', '#3a5a8a', '#f0e0a0', '#2a6a3a', '#e0e0d8'][q % 6]), { occlude: false });
    for (let q = 0; q < 3; q++) k.box(x0 + 0.9, 1.0 + q * 0.02, WALL_T + 1.9 + q * 0.04, x0 + 1.25, 1.02 + q * 0.02, WALL_T + 2.35 + q * 0.04, M.newsprint, { occlude: false });
  });
  k.slot('cigar_stand', x0 + 0.3, 0, WALL_T + 2.5, Math.PI / 2);
  k.artSlot('sign', x0 + 0.04, 2.4, WALL_T + 2.2, 1.4, 0.3, 1, 0, undefined, 'brand.ny_tomes');   // the paper's tin sign over the stand
  k.slot('starter', x0 + 1.4, 0, zl - 2.0, Math.PI / 2);
  k.marker('spawn', u.door.t, 0, WALL_T + 1.4, '5th Ave office lobby (Lisle & Associates, 11)');
  // ------------------------------------------------ the core: stairs (the freight stairs) and the elevator to 11
  const f = Math.max(1, Math.min(10, L.floors - 1)), y0 = f * L.fh, H = Math.min(3.3, L.fh - 0.3);
  const stairs = coarse(k, 2.2, () => stairTower(c, L, lobby, [f]));   // Low: 15 floors of fire stair, coarse walls
  k.elevator('elevator', ex, zl + 0.75, [0, y0], { w: 1.4, d: 1.3, yaw: 0, labels: ['L', `${f + 1}`] });
  // ------------------------------------------------ the 11th floor suite
  const zc = zl - 1.8;                                                                  // corridor band zc..zl
  const corr = k.cell('lisle_corridor', [x0, y0, zc, x1, y0 + H, zl], f);
  k.use(corr);
  k.portalRect(stairs[f], corr, L.x0 + 0.2, zl, L.x0 + 1.1, zl, y0, y0 + 2.1);
  k.at(y0, () => P.elevatorDoors(k, { x: ex, z: zl - 0.02, yaw: 0 }, 1.1, 2.3, tint(M.chrome, '#b8a878')));
  // plan: records (x0 end, off 'corridor east') and the conference room run the full depth; the right half is the corner
  // suite: Lisle's office across the front (windows on Fifth), Marjorie's reception behind it on the corridor side
  const W = x1 - x0, xr = x0 + Math.min(3.2, W * 0.2), xc = xr + Math.max(3.4, W * 0.26), zf = WALL_T + Math.max(4.8, (zc - WALL_T) * 0.55);
  const ld: [number, number] = [x1 - 2.1, x1 - 1.2];                                 // Lisle's door, in the reception's front wall
  type Rm = { name: string; a: number; b: number; z0: number; z1: number; door: [number, number] | null; locked?: boolean; key?: string; frosted?: boolean };
  const rooms: Rm[] = [
    { name: 'interior.lisle_records', a: x0, b: xr, z0: WALL_T, z1: zc, door: [xr - 1.2, xr - 0.3], locked: true, key: 'key.lisle.records' },
    { name: 'interior.lisle_conference', a: xr, b: xc, z0: WALL_T, z1: zc, door: [xr + 0.6, xr + 1.5], frosted: true },
    { name: 'lisle_private_office', a: xc, b: x1, z0: WALL_T, z1: zf, door: null },
    { name: 'lisle_reception', a: xc, b: x1, z0: zf, z1: zc, door: [xc + 1.0, xc + 2.6], frosted: true },
  ];
  const cells: Record<string, number> = {};
  for (const rm of rooms) {
    const cell = k.cell(rm.name, [rm.a, y0, rm.z0, rm.b, y0 + H, rm.z1], f);
    cells[rm.name] = cell; k.use(cell);
    const winOps = [] as { s0: number; s1: number; y0: number; y1: number; depth: number }[];
    if (rm.z0 === WALL_T) for (let x = rm.a + 0.9; x + 1.1 < rm.b - 0.4; x += 1.9) winOps.push({ s0: x - rm.a, s1: x - rm.a + 1.1, y0: y0 + 0.8, y1: y0 + 2.5, depth: 0.25 });
    const z1Ops = rm.door ? [{ s0: rm.b - rm.door[1], s1: rm.b - rm.door[0], y0, y1: y0 + 2.15 }] : rm.name === 'lisle_private_office' ? [{ s0: rm.b - ld[1], s1: rm.b - ld[0], y0, y1: y0 + 2.15 }] : [];
    const z0Ops = rm.name === 'lisle_reception' ? [{ s0: ld[0] - rm.a, s1: ld[1] - rm.a, y0, y1: y0 + 2.15 }] : winOps;
    const rec = rm.name.includes('records');
    k.room(rm.a, rm.z0, rm.b, rm.z1, y0, y0 + H, { floor: rec ? tint(M.lino, '#6a6250') : rm.name === 'lisle_private_office' ? tint(M.carpetRed, '#5a2a24', { wear: 0.1 }) : CARPET, wall: rec ? tint(M.plasterGreen, '#a8b098') : SUITE_WALL, ceiling: tint(M.acoustic, '#e0dccc') },
      { z0: z0Ops, z1: z1Ops }, { dado: rec ? undefined : PANEL });
    for (const w of winOps) {                                                          // glazing, a sill, venetian blinds half down, window light
      const wx0 = rm.a + w.s0, wx1 = rm.a + w.s1;
      k.box(wx0, y0 + 0.8, WALL_T + 0.02, wx1, y0 + 2.5, WALL_T + 0.035, M.glass, { glass: true, occlude: false });
      k.box(wx0 - 0.05, y0 + 0.76, WALL_T + 0.02, wx1 + 0.05, y0 + 0.8, WALL_T + 0.22, M.enamelWhite, { occlude: false });
      for (let y = y0 + 2.45; y > y0 + 1.6; y -= k.low ? 0.1 : 0.05) k.box(wx0, y, WALL_T + 0.08, wx1, y + 0.012, WALL_T + 0.1, tint(M.enamelCream, '#e8e0cc'), { occlude: false });
      k.portalRect(cell, -1, wx0, WALL_T, wx1, WALL_T, y0 + 0.8, y0 + 2.5);
    }
    if (rm.door) {
      k.portalRect(corr, cell, rm.door[0], zc, rm.door[1], zc, y0, y0 + 2.15);
      k.door(`${u.id}:${rm.name.replace('interior.', '')}`, rm.door[0], y0, zc - 0.03, rm.door[1] - rm.door[0], 2.15, 0, -1, { cellA: corr, cellB: cell, locked: rm.locked, key: rm.key, mat: rm.frosted ? tint(M.woodDark, '#5a3a24') : tint(M.woodDark, '#4a3020'), glazed: rm.frosted });
    }
  }
  // Lisle's door: through Marjorie's office only
  k.portalRect(cells['lisle_reception'], cells['lisle_private_office'], ld[0], zf, ld[1], zf, y0, y0 + 2.15);
  k.door(`${u.id}:lisle_private`, ld[0], y0, zf + 0.03, ld[1] - ld[0], 2.15, 0, 1, { cellA: cells['lisle_reception'], cellB: cells['lisle_private_office'], mat: tint(M.woodDark, '#3a2416') });
  k.artSlot('sign', (ld[0] + ld[1]) / 2, y0 + 2.3, zf + 0.04, 0.48, 0.12, 0, 1, undefined, undefined, 'int.lisle_nameplate');       // nameplate: HOWARD LISLE (narrative canon, char.howard_lisle)
  k.use(corr);
  // corridor: panelled, carpet runner, the firm's name on the frosted reception doors, a bench, a fire hose cabinet
  k.room(x0, zc, x1, zl, y0, y0 + H, { floor: tint(M.terrazzo, '#b8b0a0'), wall: SUITE_WALL, ceiling: tint(M.acoustic, '#e0dccc') },
    { z0: rooms.filter((r) => r.door).map((r) => ({ s0: r.door![0] - x0, s1: r.door![1] - x0, y0, y1: y0 + 2.15 })), z1: [{ s0: x1 - (ex + 0.65), s1: x1 - (ex - 0.65), y0, y1: y0 + 2.3 }, { s0: x1 - (L.x0 + 1.1), s1: x1 - (L.x0 + 0.2), y0, y1: y0 + 2.1 }] },
    { dado: PANEL });
  k.box(x0 + 0.5, y0 + 0.004, zc + 0.5, x1 - 0.5, y0 + 0.01, zl - 0.5, tint(M.carpetRed, '#5a2a22'), { occlude: false });
  const rd = rooms[3].door!;
  k.box(rd[0], y0 + 1.2, zc - 0.035, rd[1], y0 + 1.95, zc - 0.03, FROSTED, { glass: true, occlude: false });
  k.artSlot('sign', (rd[0] + rd[1]) / 2, y0 + 1.6, zc + 0.04, 1.2, 0.3, 0, 1, undefined, undefined, 'int.lisle_door_goldleaf');         // LISLE & ASSOCIATES · ATTORNEYS AT LAW, gold leaf (never the street number: narrative)
  k.at(y0, () => { P.bench(k, { x: (xr + xc) / 2 + 0.3, z: zl - 0.35, yaw: Math.PI }, 1.8, M.woodDark); });
  k.box(x0 + 1.0, y0 + 0.9, zl - 0.18, x0 + 1.7, y0 + 1.8, zl - 0.02, tint(M.paintRed, '#a02018'), { occlude: false });   // fire hose cabinet
  for (let x = x0 + 2.0; x < x1 - 1; x += 3.2) P.globeLight(k, x, (zc + zl) / 2, y0 + H, 1.6);
  k.use(cells['lisle_reception']);
  // ------------------------------------------------ reception: Marjorie's desk faces the corridor door (the post), waiting chairs
  const rx = (xc + x1) / 2 + 0.6, rz = zf + (zc - zf) * 0.55;
  k.at(y0, () => {
    P.desk(k, { x: rx, z: rz, yaw: Math.PI }, 1.6, 0.8, M.woodDark);
    P.chair(k, { x: rx, z: rz - 1.1, yaw: 0 }, M.woodDark, M.vinylGreen);
    D.typewriter(k, rx - 0.35, 0.76, rz - 0.4, 0); deskLamp(k, rx + 0.6, 0.76, rz - 0.55);
    G2.phone(k, rx + 0.25, 0.76, rz - 0.3);
    P.fileCabinet(k, { x: x1 - 0.4, z: zc - 0.5, yaw: Math.PI / 2 }); P.fileCabinet(k, { x: x1 - 0.4, z: zc - 1.0, yaw: Math.PI / 2 });
    P.coatRack(k, xc + 0.4, zc - 0.5);
  });
  k.at(y0, () => {
    // switchboard: a cord board cabinet against the side wall, jack field, cords, the operator's headset on its hook
    const sx = x1 - 0.35, sz = zf + 1.2;
    k.box(sx - 0.3, 0, sz - 0.45, sx + 0.3, 1.25, sz + 0.45, tint(M.woodDark, '#4a3020'), { collide: 'cover' });
    k.box(sx - 0.31, 0.8, sz - 0.4, sx - 0.3, 1.2, sz + 0.4, tint(M.black, '#1a1a18'), { occlude: false });
    for (let q = 0; q < 40; q++) k.cyl(sx - 0.315, 0.85 + Math.floor(q / 10) * 0.08, sz - 0.35 + (q % 10) * 0.078, 0.008, 0.005, M.chrome, 5);
    for (let q = 0; q < 6; q++) k.tube([sx - 0.32, 0.9 + (q % 3) * 0.08, sz - 0.3 + q * 0.11], [sx - 0.45, 0.78, sz - 0.2 + q * 0.08], 0.004, M.black, 3);
    k.box(sx - 0.45, 0.76, sz - 0.4, sx - 0.3, 0.8, sz + 0.4, tint(M.woodDark, '#4a3020'), { occlude: false });
    k.cyl(sx - 0.4, 0.8, sz + 0.3, 0.05, 0.02, M.black, 8);
    // waiting: a settee instead of loose chairs' clutter, a side table with magazines and an ashtray stand, a rubber plant
    P.bench(k, { x: xc + 0.35, z: zf + 0.6, yaw: Math.PI / 2 }, 1.8, tint(M.vinylBrown, '#3a2a1e'));
    k.box(xc + 0.15, 0, zf + 2.6, xc + 0.65, 0.5, zf + 3.1, tint(M.woodDark, '#3a2416'), { collide: 'cover' });
    for (let q = 0; q < 4; q++) k.box(xc + 0.2 + q * 0.05, 0.5 + q * 0.006, zf + 2.65 + (q % 2) * 0.1, xc + 0.42 + q * 0.05, 0.505 + q * 0.006, zf + 2.95 + (q % 2) * 0.1, tint(M.paper, ['#c84030', '#e8d8b0', '#3a5a8a', '#f0e0a0'][q]), { occlude: false });
    k.cyl(xc + 0.4, 0, zf + 3.5, 0.13, 0.02, M.black, 10); k.cyl(xc + 0.4, 0.02, zf + 3.5, 0.02, 0.62, M.chrome, 6); k.cyl(xc + 0.4, 0.64, zf + 3.5, 0.13, 0.04, M.chrome, 10);
    plant(k, x1 - 0.45, zc - 1.6);
  });
  k.at(y0, () => k.post('reception desk', rx, rz - 1.1, Math.PI, ['desk_phone']));
  k.slot('marjorie', rx, y0, rz - 1.1, Math.PI);
  P.pendant(k, rx, rz - 0.3, y0 + H, 0.7, 2.8, tint(M.enamelGreen, '#2a5a3a')); P.pendant(k, xc + 1.2, zf + 1.6, y0 + H, 0.7, 1.4, M.enamelCream);
  k.use(cells['lisle_private_office']);
  // ------------------------------------------------ Lisle's office: the partners' desk with its back to Fifth, leather chairs, bar cart
  const ox = (xc + x1) / 2, oz = WALL_T + (zf - WALL_T) * 0.4;
  k.at(y0, () => {
    P.desk(k, { x: ox, z: oz, yaw: 0 }, 1.9, 0.9, tint(M.woodDark, '#3a2416'));
    P.armchair(k, { x: ox, z: oz - 0.75, yaw: Math.PI }, M.vinylBrown);   // (it had its back to the desk, and so did the visitors')
    P.armchair(k, { x: ox - 0.7, z: oz + 1.6, yaw: 0.3 }, tint(M.vinylBrown, '#5a2a1a')); P.armchair(k, { x: ox + 0.7, z: oz + 1.6, yaw: -0.3 }, tint(M.vinylBrown, '#5a2a1a'));
    deskLamp(k, ox - 0.7, 0.76, oz + 0.3); G2.phone(k, ox + 0.6, 0.76, oz + 0.3); D.paperStacks(k, ox, 0.76, oz + 0.45, 2);
    { const sl = Math.min(3, zf - WALL_T - 1.0); P.shelves(k, { x: xc + 0.42, z: zf - 0.4 - sl, yaw: -Math.PI / 2 }, sl, { h: 2.2, d: 0.35, levels: 6, goods: 'folded', mat: tint(M.woodDark, '#4a2e1a') }); }   // runs from the back wall toward the door, inside the office
    P.sofa(k, { x: x1 - 0.5, z: (WALL_T + zf) / 2 + 0.6, yaw: Math.PI / 2 }, 1.8, tint(M.vinylBrown, '#4a2418'));
    D.bottle(k, x1 - 1.1, 0.82, zf - 0.5, 0.28, 0.04); D.bottle(k, x1 - 1.0, 0.82, zf - 0.5, 0.3, 0.035);   // on the bar cart
  });
  k.box(x1 - 1.35, y0, zf - 0.75, x1 - 0.75, y0 + 0.82, zf - 0.25, tint(M.woodDark, '#3a2416'), { collide: 'cover' });   // bar cart
  k.artSlot('photo', ox, y0 + 1.8, zf - 0.03, 0.8, 0.6, 0, -1, undefined, undefined, 'int.lisle_photo_ribboncut');                      // a framed photograph (art slot)
  k.slot('lisle', ox, y0, oz - 0.75, 0, { pose: 'sit', seat: 0.46 });
  k.marker('safe', xc + 0.05, y0 + 1.4, WALL_T + 1.2, "Lisle's wall safe (behind the painting)");
  P.pendant(k, ox - 1.2, oz + 0.6, y0 + H, 0.7, 3.0, tint(M.enamelGreen, '#2a5a3a')); P.pendant(k, ox + 1.4, oz + 1.6, y0 + H, 0.7, 1.6, M.enamelCream);
  k.use(cells['interior.lisle_conference']);
  // ------------------------------------------------ conference room: the long table down the room, chairs, ashtrays, a carafe
  const cx = (xr + xc) / 2, cz = WALL_T + (zc - WALL_T) * 0.5, tl = Math.min(6.0, zc - WALL_T - 2.6);
  k.at(y0, () => {
    k.box(cx - 0.55, 0.72, cz - tl / 2, cx + 0.55, 0.76, cz + tl / 2, tint(M.woodDark, '#3a2416'), { collide: 'cover' });
    for (const sz of [-tl / 2 + 0.3, tl / 2 - 0.3]) k.box(cx - 0.4, 0, cz + sz - 0.08, cx + 0.4, 0.72, cz + sz + 0.08, tint(M.woodDark, '#3a2416'), { occlude: false });
    for (let q = 0; q < Math.floor(tl / 0.75); q++) for (const sx of [-0.85, 0.85]) { const z = cz - tl / 2 + 0.4 + q * 0.75; P.chair(k, { x: cx + sx, z, yaw: sx > 0 ? Math.PI / 2 : -Math.PI / 2 }, tint(M.woodDark, '#3a2416'), tint(M.vinylBrown, '#4a2418')); k.cyl(cx + sx * 0.45, 0.76, z, 0.05, 0.015, M.glass, 8); }   // dark wood, leather seats (a law firm, not a kitchen); an ashtray per seat
    P.armchair(k, { x: cx, z: cz - tl / 2 - 0.6, yaw: Math.PI }, tint(M.vinylBrown, '#4a2418')); k.cyl(cx, 0.76, cz, 0.07, 0.24, M.glass, 10);   // the head of the table; the carafe
  });
  // the partners' meeting (M20 o3): Lisle at the head, Lomax and Wurtz on either side of the table; empty unless a scene fills them
  k.slot('conference_lisle', cx, y0, cz - tl / 2 - 0.6, 0, { pose: 'sit', seat: 0.46 }); { const z = cz - tl / 2 + 0.4; k.slot('conference_lomax', cx - 0.85, y0, z, Math.PI / 2, { pose: 'sit', seat: 0.46 }); k.slot('conference_wurtz', cx + 0.85, y0, z, -Math.PI / 2, { pose: 'sit', seat: 0.46 }); }
  // on camera in M20 (Marjorie stalls the partners here): the city map, a clock, the credenza with decanters, diplomas
  k.box(xc - 0.03, y0 + 1.0, cz - 1.4, xc - 0.01, y0 + 2.3, cz + 1.4, tint(M.woodDark, '#3a2416'), { occlude: false });
  k.box(xc - 0.035, y0 + 1.06, cz - 1.34, xc - 0.03, y0 + 2.24, cz + 1.34, tint(M.paper, '#e8e0c4'), { occlude: false });   // the map sheet (art slot draws over it)
  for (let q = 0; q < 14; q++) k.box(xc - 0.037, y0 + 1.08, cz - 1.3 + q * 0.2, xc - 0.035, y0 + 2.22, cz - 1.29 + q * 0.2, tint(M.paper, '#b8a888'), { occlude: false });   // avenues
  for (let q = 0; q < 10; q++) k.box(xc - 0.037, y0 + 1.1 + q * 0.12, cz - 1.32, xc - 0.035, y0 + 1.105 + q * 0.12, cz + 1.32, tint(M.paper, '#c8b898'), { occlude: false });   // streets
  k.box(xc - 0.038, y0 + 1.1, cz + 0.6, xc - 0.036, y0 + 2.2, cz + 0.95, tint(M.enamelGreen, '#7a9a6a'), { occlude: false });   // the park
  k.artSlot('poster', xc - 0.035, y0 + 1.65, cz, 2.6, 1.2, -1, 0);                    // framed street map of Manhattan (1960s)
  P.wallClock(k, (xr + xc) / 2, y0 + H - 0.45, zc - 0.03, 0, -1);
  k.at(y0, () => {
    k.box(xr + 0.05, 0, cz - 1.2, xr + 0.5, 0.85, cz + 1.2, tint(M.woodDark, '#3a2416'), { collide: 'cover' });   // credenza
    for (let q = 0; q < 3; q++) { D.bottle(k, xr + 0.27, 0.85, cz - 0.6 + q * 0.25, 0.26, 0.05, tint(M.glass, ['#8a5a2a', '#c8a050', '#e0e0d8'][q])); }
    k.box(xr + 0.12, 0.85, cz + 0.2, xr + 0.42, 0.86, cz + 0.6, M.chrome, { occlude: false });                    // silver tray
    for (let q = 0; q < 4; q++) k.cyl(xr + 0.2 + (q % 2) * 0.14, 0.86, cz + 0.3 + Math.floor(q / 2) * 0.16, 0.03, 0.07, M.glass, 8);
  });
  for (let q = 0; q < 4; q++) { const z = cz - 1.0 + q * 0.6; k.box(xr + 0.01, y0 + 1.45, z - 0.17, xr + 0.03, y0 + 1.75, z + 0.17, tint(M.woodDark, '#2a1a10'), { occlude: false }); k.box(xr + 0.03, y0 + 1.48, z - 0.14, xr + 0.035, y0 + 1.72, z + 0.14, tint(M.paper, '#efe8d4'), { occlude: false }); }   // framed diplomas
  k.at(y0, () => k.zone('interior.lisle_conference', cx, cz, Math.min(2.0, (xc - xr) / 2), false));
  for (const dz of [-tl / 3, 0, tl / 3]) P.pendant(k, cx, cz + dz, y0 + H, 0.8, 2.6, M.enamelCream);
  k.use(cells['interior.lisle_records']);
  // ------------------------------------------------ records room: steel shelving of file boxes, the ledger cabinet (target)
  const qx = (x0 + xr) / 2, qz = WALL_T + (zc - WALL_T) * 0.5;
  k.at(y0, () => {
    for (let z = WALL_T + 0.6; z < zc - 1.4; z += 1.9) P.shelves(k, { x: x0 + 0.3, z, yaw: -Math.PI / 2 }, Math.min(2.4, xr - x0 - 1.0), { h: 2.2, d: 0.4, levels: 5, goods: 'files', mat: tint(M.steel, '#5a6a5a') });
    for (let q = 0; q < 3; q++) P.fileCabinet(k, { x: xr - 0.69, z: WALL_T + 0.5 + q * 0.5, yaw: Math.PI / 2 });   // (their backs stood in the conference room)
    copier(k, { x: xr - 0.62, z: WALL_T + 2.5, yaw: Math.PI / 2 });
  });
  k.slot('copier', xr - 1.02, y0, WALL_T + 2.5, Math.PI / 2);   // M21: forty pages, and the machine is slow
  k.marker('stash', xr - 0.69, y0 + 0.7, WALL_T + 1.0, 'the ledger cabinet (ledger pages to photograph)');
  k.at(y0, () => k.zone('interior.lisle_records', qx, qz, Math.min(1.8, (xr - x0) / 2 + 0.3), true));
  P.fluorescent(k, qx, qz - 2.5, y0 + H, 1.22, 1.6, 0, 0); P.fluorescent(k, qx, qz + 2.5, y0 + H, 1.22, 1.6, 0, 1);
  // general fill: opal globes on the ceiling of every suite room (the shade pendants above are the pools on the desks)
  for (const rm of rooms) { k.use(cells[rm.name]); const n = Math.max(1, Math.round(((rm.b - rm.a) * (rm.z1 - rm.z0)) / 16)); for (let q = 0; q < n; q++) P.globeLight(k, (rm.a + rm.b) / 2 + ((q % 2) - 0.5) * (n > 1 ? (rm.b - rm.a) * 0.4 : 0), rm.z0 + (rm.z1 - rm.z0) * (q + 0.5) / n, y0 + H, rm.name.includes('records') ? 1.4 : 2.0); }
  k.use(corr);
  // ------------------------------------------------ the guard's patrol (narrative names) and the corridor post
  const zm = (zc + zl) / 2;
  k.at(y0, () => k.patrol('guard', [['corridor east', x0 + 0.9, zm], ['records door', (rooms[0].door![0] + rooms[0].door![1]) / 2, zc + 0.6], ['elevator bank', ex, zl - 0.9]], true));
  k.marker('hide', (xr + xc) / 2 + 0.3, y0, zl - 0.35, 'corridor bench (sit, read a paper)');
  dressOfficeHall(k, { cell: lobby, x0, x1, zl, H: Hl, door: u.door.t, lift: ex, stair: L.x0 + 0.65 });
  k.use(lobby);
}

// small local helpers (kept here: only the suite needs a 1974 desk phone and the starter's podium)
const G2 = {
  phone(k: import('../../kit/Kit').Kit, x: number, y: number, z: number) {
    k.box(x - 0.1, y, z - 0.09, x + 0.1, y + 0.07, z + 0.09, M.black, { occlude: false });
    k.box(x - 0.11, y + 0.07, z - 0.03, x + 0.11, y + 0.11, z + 0.03, M.black, { occlude: false });
    k.cyl(x, y + 0.071, z + 0.03, 0.04, 0.003, tint(M.enamelWhite, '#d8d4cc'), 10);
  },
  bbox(k: import('../../kit/Kit').Kit, x: number, z: number) {
    k.box(x - 0.45, 0, z - 0.35, x + 0.45, 1.1, z + 0.35, tint(M.woodDark, '#4a3020'), { collide: 'cover' });
    k.box(x - 0.5, 1.1, z - 0.4, x + 0.5, 1.14, z + 0.4, MARBLE, { occlude: false });
  },
};

/** A rubber plant in a glazed pot (offices, lobbies). */
function plant(k: import('../../kit/Kit').Kit, x: number, z: number) {
  k.cyl(x, 0, z, 0.2, 0.42, tint(M.enamelGreen, '#2a4a3a'), 12, { collide: true, r1: 0.24 });
  k.cyl(x, 0.42, z, 0.012, 0.9, tint(M.woodDark, '#4a3a20'), 5);
  for (let q = 0; q < 9; q++) { const a = q * 0.8, y = 0.6 + q * 0.08, r = 0.18 + (q % 3) * 0.04; k.loft([[0, 0.02], [0.5, 0.06], [1, 0.0]].map(([t, w]) => [[x + Math.cos(a) * r * t - Math.sin(a) * w, y + t * 0.08, z + Math.sin(a) * r * t + Math.cos(a) * w], [x + Math.cos(a) * r * t + Math.sin(a) * w, y + t * 0.08, z + Math.sin(a) * r * t - Math.cos(a) * w]]) as never, tint(M.enamelGreen, '#2a5a2a')); }
}

/** A desk-size office copier of the early seventies on its steel stand, the operator at local -z: two-tone enamel case, the
 *  book held open under the rubber cover, dial and lamps, warm copies in the tray, reams and a toner bottle below. */
function copier(k: Kit, f: { x: number; z: number; yaw: number }) {
  const b = (x0: number, y0: number, z0: number, x1: number, y1: number, z1: number, m: Mat) => P.pbox(k, f, x0, y0, z0, x1, y1, z1, m, { occlude: false }), CASE = tint(M.enamelCream, '#cfc8b4'), DARK = tint(M.paintGrey, '#3f4644'), ST = tint(M.steel, '#6a6e6a'), PAPER = tint(M.paper, '#ece6d6');
  for (const x of [-0.36, 0.33]) for (const z of [0.03, 0.51]) b(x, 0, z, x + 0.03, 0.68, z + 0.03, ST); b(-0.36, 0.66, 0.02, 0.36, 0.69, 0.55, ST); b(-0.35, 0.2, 0.04, 0.35, 0.215, 0.53, ST);
  P.pbox(k, f, -0.32, 0.69, 0.03, 0.32, 0.83, 0.55, DARK, { collide: 'cover' }); b(-0.33, 0.83, 0.02, 0.33, 0.985, 0.56, CASE); b(-0.33, 0.985, 0.12, 0.33, 0.995, 0.56, DARK);
  b(-0.24, 0.995, 0.15, 0.2, 1.0, 0.5, tint(M.glass, '#26302e')); { const [x, z] = P.toWorld(f, -0.02, 0.36); k.obox(x, 1.035, z, 0.16, 0.014, 0.12, f.yaw, tint(M.vinylBrown, '#5a2a1e')); k.obox(x, 1.018, z, 0.155, 0.006, 0.115, f.yaw, PAPER, { occlude: false }); k.obox(x, 1.058, z, 0.2, 0.008, 0.16, f.yaw + 0.03, tint(M.vinylBrown, '#1c1c1c'), { occlude: false }); }   // the ledger, face down, the cover on its back
  b(-0.3, 0.85, 0.012, 0.3, 0.955, 0.02, tint(M.steel, '#b8b6ac')); for (let q = 0; q < 3; q++) b(-0.26 + q * 0.05, 0.89, 0.004, -0.225 + q * 0.05, 0.915, 0.012, q ? tint(M.enamelCream, '#e4decb') : tint(M.paintRed, '#a02a1c'));
  { const [x, z] = P.toWorld(f, 0.17, 0.008), [x2, z2] = P.toWorld(f, 0.17, -0.014); k.tube([x, 0.905, z], [x2, 0.905, z2], 0.026, M.black, 12); } b(0.02, 0.895, 0.006, 0.07, 0.912, 0.012, tint(M.bulb, '#ffb050', { e: 0.8 }));
  b(-0.56, 0.78, 0.12, -0.32, 0.788, 0.46, ST); b(-0.56, 0.788, 0.12, -0.553, 0.82, 0.46, ST); for (let q = 0; q < 4; q++) { const [x, z] = P.toWorld(f, -0.44 + (q % 2) * 0.012, 0.29 + (q % 3) * 0.008); k.obox(x, 0.791 + q * 0.0025, z, 0.105, 0.001, 0.14, f.yaw + (q - 1.5) * 0.05, PAPER, { occlude: false }); }
  for (let q = 0; q < 3; q++) b(-0.3, 0.215 + q * 0.055, 0.12, -0.08, 0.267 + q * 0.055, 0.41, tint(M.paper, ['#c8d0d4', '#d8cfb8', '#c8d0d4'][q])); { const [x, z] = P.toWorld(f, 0.16, 0.26); k.cyl(x, 0.215, z, 0.045, 0.19, tint(M.porcelain, '#d8d4c8'), 10); k.cyl(x, 0.405, z, 0.02, 0.03, M.black, 8); }
  { const [x, z] = P.toWorld(f, 0.3, 0.56), [x2, z2] = P.toWorld(f, 0.38, 0.6); k.tube([x, 0.78, z], [x2, 0.02, z2], 0.006, M.black, 4); }
}
