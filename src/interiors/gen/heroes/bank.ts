/**
 * Ashgrove Trust, 34th St branch (content: interior.bank_branch, 5th Ave & W 34th St; M16 Margin Call: "Whitlock loves you
 * less in July"). A 1920 banking hall kept up for Fifth Avenue customers in 1974 (grade KEPT): marble floor and walls,
 * a coffered plaster ceiling with bronze pendants, a row of teller windows behind brass grilles on a marble counter, the
 * check-writing stands down the middle, the guard's post by the doors, the officers' platform behind a low bronze rail
 * (desks, a secretary, a waiting bench), the round vault door standing open at the back behind its day gate, and
 * Whitlock's corner office: walnut panelling, the desk, two client chairs, the window onto Fifth.
 * vs GTA V / VI: GTA V's Fleeca branches are small modern boxes; this is a stately period hall for a talk, not a heist.
 */
import { M, tint } from '../../kit/materials';
import type { Kit } from '../../kit/Kit';
import * as P from '../../kit/props';
import * as G from '../../kit/propsGap';
import { type GenCtx, WALL_T, PARTY, fitRect } from '../common';
import { facadeOpenings } from '../../facade';

const MARBLE = tint(M.marble, '#d4ccbc');
const MARBLE_DK = tint(M.marble, '#4a4038');
const BRONZE = tint(M.chrome, '#8a6a3a');
const WALNUT = tint(M.woodDark, '#4a2e1a');
const PLASTER = tint(M.plasterCream, '#e4dac4');

function pendant(k: Kit, x: number, z: number, ceil: number) {
  k.tube([x, ceil, z], [x, ceil - 1.2, z], 0.008, BRONZE, 4);
  k.cyl(x, ceil - 1.55, z, 0.26, 0.35, tint(M.enamelWhite, '#f0e8d4'), 14, { r1: 0.18 });
  k.cyl(x, ceil - 1.2, z, 0.08, 0.06, BRONZE, 8);
  k.light(x, ceil - 1.6, z, [1.0, 0.9, 0.72], 1.6, 'bulb');
}

export function genBank(c: GenCtx) {
  const { k, unit: u, r } = c;
  const x0 = PARTY, x1 = u.w - PARTY, W = x1 - x0;
  const rc = fitRect(c.ring, [x0, WALL_T, x1, WALL_T + 12], [x0, WALL_T, x1, WALL_T + 22], [], 0.3);
  const z1 = Math.max(WALL_T + 14, rc[3]), H = Math.min(7.0, Math.max(5.2, c.b.fh * 1.6));
  // ------------------------------------------------ the banking hall
  const hall = k.cell('interior.bank_branch', [x0, 0, WALL_T, x1, H, z1], 0);
  const fo = facadeOpenings(u, c.b.year, c.b.fh);
  k.wall(0, WALL_T, u.w, WALL_T, 0, H, MARBLE, 1, fo.map((q) => ({ s0: q.s0, s1: q.s1, y0: q.y0, y1: Math.min(q.y1, H - 0.05) })));
  const d = fo.find((q) => q.kind === 'door')!, t = fo.find((q) => q.kind === 'transom');
  if (t) k.box(t.s0, t.y0, 0.06, t.s1, Math.min(t.y1, H - 0.05), 0.075, M.glass, { glass: true, occlude: false });
  k.portalRect(hall, -1, d.s0, 0, d.s1, 0, 0, d.y1);
  k.door(`${u.id}:street`, d.s0, 0, 0.12, d.s1 - d.s0, d.y1, 0, -1, { street: true, glazed: true, cellA: hall, cellB: -1, mat: BRONZE });
  // the corner office takes the front-left corner; its partition is walnut below and glass above
  const ox1 = x0 + Math.min(5.0, W * 0.32), oz1 = WALL_T + 4.6;
  k.room(x0, WALL_T, x1, z1, 0, H, { floor: tint(M.terrazzo, '#c8c0b0'), wall: MARBLE, ceiling: PLASTER }, {}, { collide: true, skip: ['z0'], dado: MARBLE_DK });
  for (let x = x0 + 1.5; x < x1 - 0.5; x += 2.0) k.box(x - 0.06, H - 0.25, WALL_T, x + 0.06, H, z1, tint(M.plasterCream, '#d4c8b0'), { occlude: false });   // ceiling coffers
  for (let z = WALL_T + 1.5; z < z1 - 0.5; z += 2.0) k.box(x0, H - 0.25, z - 0.06, x1, H, z + 0.06, tint(M.plasterCream, '#d4c8b0'), { occlude: false });
  for (const x of [x0 + W * 0.4, x0 + W * 0.75]) for (const z of [WALL_T + 5.5, z1 - 4.5]) pendant(k, x, z, H);
  // teller line along the right wall: marble counter, brass grilles, the window numbers, a clerk at each
  const tx = x1 - 1.4, tz0 = WALL_T + 3.0, tz1 = z1 - 5.0;
  k.box(tx - 0.35, 0, tz0, tx + 0.35, 1.1, tz1, MARBLE_DK, { collide: true });
  k.box(tx - 0.42, 1.1, tz0, tx + 0.42, 1.16, tz1, MARBLE, { occlude: false });
  for (let z = tz0 + 0.2; z < tz1; z += 0.08) k.box(tx - 0.01, 1.16, z, tx + 0.01, 2.3, z + 0.012, BRONZE, { occlude: false });
  k.box(tx - 0.05, 2.3, tz0, tx + 0.05, 2.45, tz1, BRONZE, { collide: true });
  const nWin = Math.max(3, Math.floor((tz1 - tz0) / 1.6));
  for (let q = 0; q < nWin; q++) {
    const wz = tz0 + (q + 0.5) * ((tz1 - tz0) / nWin);
    k.box(tx - 0.06, 1.2, wz - 0.3, tx + 0.06, 1.75, wz + 0.3, tint(M.glass, '#a8b0a8'), { glass: true, occlude: false });   // the open window in the grille
    k.box(tx - 0.44, 1.16, wz - 0.1, tx - 0.3, 1.2, wz + 0.1, BRONZE, { occlude: false });                                  // pen and chain stand
    k.artSlot('sign', tx - 0.07, 2.38, wz, 0.3, 0.1, -1, 0);                                                                   // the window number plate
    k.slot('teller', tx + 0.8, 0, wz, -Math.PI / 2);
  }
  k.marker('register', tx - 0.6, 1.16, (tz0 + tz1) / 2, 'teller windows');
  // check-writing stands down the middle, a marble table each with a glass top, deposit slips in the rack
  for (let z = WALL_T + 5.5; z < z1 - 5; z += 3.0) {
    const sx = x0 + W * 0.55;
    k.box(sx - 0.15, 0, z - 0.6, sx + 0.15, 1.0, z + 0.6, MARBLE_DK, { collide: 'cover' });
    k.box(sx - 0.45, 1.0, z - 0.75, sx + 0.45, 1.06, z + 0.75, MARBLE, { occlude: false });
    k.box(sx - 0.08, 1.06, z - 0.5, sx + 0.08, 1.2, z + 0.5, BRONZE, { occlude: false });
    for (let q = 0; q < 4; q++) k.box(sx - 0.3 + (q % 2) * 0.42, 1.061, z - 0.6 + Math.floor(q / 2) * 0.9, sx - 0.15 + (q % 2) * 0.42, 1.063, z - 0.4 + Math.floor(q / 2) * 0.9, tint(M.paper, '#e8e4d0'), { occlude: false });
  }
  // the guard's post by the doors, a clock, a flag
  k.slot('bank_guard', d.s1 + 0.9, 0, WALL_T + 1.4, Math.PI);
  P.wallClock(k, (x0 + x1) / 2, H - 1.2, z1 - 0.03, 0, -1);
  // the officers' platform at the back left behind a low bronze rail: two desks, a secretary, a waiting bench
  const pz0 = z1 - 7.0, px1 = x0 + W * 0.45;
  k.box(x0, 0, pz0, px1, 0.15, z1, tint(M.carpetRed, '#5a2a24'), { collide: true });
  k.tube([px1, 0.95, pz0], [px1, 0.95, z1 - 0.3], 0.025, BRONZE, 6); k.tube([x0 + 0.2, 0.95, pz0], [px1 - 1.2, 0.95, pz0], 0.025, BRONZE, 6);
  for (let z = pz0 + 0.6; z < z1; z += 1.2) k.cyl(px1, 0.15, z, 0.02, 0.8, BRONZE, 5);
  k.collider({ c: [px1, 0.5, (pz0 + z1) / 2], h: [0.05, 0.5, (z1 - pz0) / 2], yaw: 0 });
  k.collider({ c: [(x0 + px1 - 1.2) / 2, 0.5, pz0], h: [(px1 - 1.2 - x0) / 2, 0.5, 0.05], yaw: 0 });
  k.at(0.15, () => {
    P.desk(k, { x: x0 + 1.4, z: pz0 + 2.0, yaw: 0 }, 1.4, 0.75, WALNUT); P.armchair(k, { x: x0 + 1.4, z: pz0 + 2.8, yaw: Math.PI }, tint(M.vinylBrown, '#4a2a1a'));
    P.desk(k, { x: x0 + 1.4, z: pz0 + 4.6, yaw: 0 }, 1.4, 0.75, WALNUT); P.armchair(k, { x: x0 + 1.4, z: pz0 + 5.4, yaw: Math.PI }, tint(M.vinylBrown, '#4a2a1a'));
    P.chair(k, { x: x0 + 2.5, z: pz0 + 2.0, yaw: -Math.PI / 2 }, WALNUT, tint(M.vinylBrown, '#4a2a1a'));
    P.bench(k, { x: px1 - 0.5, z: pz0 + 3.5, yaw: -Math.PI / 2 }, 1.6, WALNUT);
  });
  k.slot('bank_officer', x0 + 1.4, 0.15, pz0 + 2.8, Math.PI); k.slot('secretary', x0 + 1.4, 0.15, pz0 + 5.4, Math.PI);
  // the vault at the back right: the round door standing open on its hinge, the day gate closed, the light inside
  const vx = x0 + W * 0.72, vz = z1 - 0.05;
  k.box(vx - 1.5, 0, vz - 0.6, vx + 1.5, 3.2, vz - 0.05, tint(M.steel, '#5a5a52'), { occlude: false });
  k.cyl(vx, 0, vz - 0.65, 1.15, 0.02, tint(M.steel, '#3a3a36'), 24);
  for (let y = 0.1; y < 2.4; y += 0.12) k.box(vx - 1.0, y, vz - 0.66, vx + 1.0, y + 0.015, vz - 0.64, BRONZE, { occlude: false });   // the day gate
  k.collider({ c: [vx, 1.2, vz - 0.65], h: [1.05, 1.2, 0.05], yaw: 0 });
  k.tube([vx + 1.2, 1.2, vz - 0.7], [vx + 2.1, 1.2, vz - 1.55], 1.1, tint(M.steel, '#8a8a82'), 24);                  // the door, swung open (a thick disc)
  for (let q = 0; q < 6; q++) { const a = q * Math.PI / 3; k.tube([vx + 1.66, 1.2, vz - 1.12], [vx + 1.66 + Math.cos(a) * 0.4 * 0.7, 1.2 + Math.sin(a) * 0.4, vz - 1.12 - Math.cos(a) * 0.4 * 0.7], 0.025, M.chrome, 5); }   // the wheel
  k.collider({ c: [vx + 1.65, 1.2, vz - 1.1], h: [0.35, 1.15, 0.7], yaw: Math.PI / 4 });
  k.light(vx, 1.8, vz - 0.3, [0.9, 0.95, 1.0], 0.6, 'tube');
  k.marker('deposit_box', vx, 0, vz - 1.4, 'the vault (day gate locked)');
  k.artSlot('sign', (x0 + x1) / 2, H - 0.6, WALL_T + 0.03, 3.6, 0.5, 0, 1, undefined, undefined, 'int.ashgrove_trust_sign');   // ASHGROVE TRUST COMPANY over the doors, inside
  // ------------------------------------------------ Whitlock's corner office (front left)
  const odz0 = oz1 - 1.6;
  // the partition above the office and the glass panel belong to the hall (lit by it)
  k.box(ox1, 3.2, WALL_T, ox1 + 0.1, H, oz1, PLASTER, { occlude: false });
  k.box(x0, 3.2, oz1, ox1 + 0.1, H, oz1 + 0.1, PLASTER, { occlude: false });
  k.box(ox1 + 0.02, 1.1, WALL_T + 0.3, ox1 + 0.04, 2.6, odz0 - 0.2, tint(M.glass, '#b8c0b8'), { glass: true, occlude: false });
  const off = k.cell('ashgrove_whitlock_office', [x0, 0, WALL_T, ox1, 3.2, oz1], 0);
  k.room(x0 + 0.03, WALL_T + 0.03, ox1, oz1, 0.012, 3.2, { floor: tint(M.carpetRed, '#3a2a24'), wall: tint(M.paneling, '#4a2e1a'), ceiling: PLASTER }, { x1: [{ s0: odz0 - WALL_T - 0.03, s1: odz0 + 0.9 - WALL_T - 0.03, y0: 0.012, y1: 2.1 }] }, { collide: true });   // inset off the hall's floor and walls (no z-fight); its own front wall inside the facade
  k.portalRect(hall, off, ox1, odz0, ox1, odz0 + 0.9, 0, 2.1);
  k.door(`${u.id}:whitlock`, ox1 + 0.05, 0, odz0, 0.9, 2.1, -Math.PI / 2, 1, { cellA: hall, cellB: off, mat: WALNUT });
  k.artSlot('sign', ox1 + 0.06, 2.3, odz0 + 0.45, 0.4, 0.1, 1, 0, undefined, undefined, 'int.ashgrove_whitlock_nameplate');   // G. R. WHITLOCK · BRANCH MANAGER (Gordon Whitlock, content/cast/secondary.json)
  k.at(0, () => {
    P.desk(k, { x: (x0 + ox1) / 2, z: WALL_T + 1.6, yaw: Math.PI }, 1.6, 0.8, WALNUT);
    P.armchair(k, { x: (x0 + ox1) / 2, z: WALL_T + 0.9, yaw: 0 }, tint(M.vinylBrown, '#3a1a10'));
    for (const dx of [-0.5, 0.5]) P.chair(k, { x: (x0 + ox1) / 2 + dx, z: WALL_T + 2.6, yaw: Math.PI }, WALNUT, tint(M.vinylBrown, '#5a2a1a'));
    G.bb(k, { x: x0 + 0.3, z: oz1 - 0.9, yaw: Math.PI / 2 }, -0.5, 0, -0.22, 0.5, 1.9, 0.22, WALNUT, 0.02, { collide: 'cover' });
  });
  k.box((x0 + ox1) / 2 - 0.3, 0.76, WALL_T + 1.5, (x0 + ox1) / 2 + 0.3, 0.79, WALL_T + 1.85, tint(M.paper, '#e8e0c8'), { occlude: false });   // the file on the blotter
  k.artSlot('photo', x0 + 0.03, 1.7, (WALL_T + oz1) / 2, 0.6, 0.45, 1, 0);
  P.globeLight(k, (x0 + ox1) / 2, (WALL_T + oz1) / 2, 3.2, 2.6);
  // the banker's lamp on the desk: brass stem, green glass shade, a warm pool on the blotter
  { const lx = (x0 + ox1) / 2 + 0.55, lz = WALL_T + 1.45; k.cyl(lx, 0.76, lz, 0.07, 0.02, BRONZE, 8); k.cyl(lx, 0.78, lz, 0.012, 0.3, BRONZE, 5); k.tube([lx - 0.16, 1.1, lz], [lx + 0.16, 1.1, lz], 0.07, tint(M.glass, '#2a6a3a'), 10); k.light(lx, 1.0, lz - 0.1, [1.0, 0.86, 0.6], 1.2, 'shade', 0, 2); }
  k.slot('whitlock', (x0 + ox1) / 2, 0, WALL_T + 0.9, 0);
  k.marker('service', (x0 + ox1) / 2, 0, WALL_T + 2.6, "Whitlock's desk (M16 o2)");
  k.use(hall);
  k.marker('spawn', d.s0 + 0.5, 0, WALL_T + 1.2, 'Ashgrove Trust lobby');
  for (let q = 0; q < 4; q++) k.slot('bank_customer', r.range(x0 + W * 0.4, x1 - 2), 0, r.range(WALL_T + 3, z1 - 6), r.range(0, 6.28));
}
