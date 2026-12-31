/**
 * The Garden, W 33rd St doors, 1974 (content: interior.garden_lobby; side.fight_door). The 1968 arena: a lobby of aluminium
 * ticket doors and box-office windows, the curved concourse's concession stand and gates behind the ticket takers, the
 * promoter's back corridor on one side, and a portal that looks down over the ringside seats to the lit ring (view only).
 * Everything here is invented but the building: no real bout, promoter or brand.
 */
import { M, tint, type Mat } from '../../kit/materials';
import * as P from '../../kit/props';
import { bigRoom } from '../halls';
import { paperLitter } from './pennDress';
import { PARTY, type GenCtx } from '../common';

const ALU = tint(M.steel, '#a3a49e'), PRECAST = tint(M.ashlar, '#b5ac9a', { wear: 0.35 }), BLUE = tint(M.vinylBrown, '#3a5470'), RED = tint(M.vinylRed, '#8c3a30'), GOLD = tint(M.vinylOrange, '#b48a3a'), DARK = tint(M.black, '#0f0e0e');

export function genGardenLobby(c: GenCtx) {
  const { k, r, unit: u } = c, H = 4.4, low = k.low;
  const X1 = u.w - PARTY, zv = u.d - PARTY, back = X1 - 4.2, cx = u.w / 2, px0 = cx - 2.2, px1 = cx + 1.4;
  const s = bigRoom(c, 'garden_lobby', H, { floor: tint(M.terrazzo, '#a59a86', { p: 1, wear: 0.6 }), wall: PRECAST, ceiling: M.acoustic, frame: ALU, door: ALU }, { z1: [{ s0: X1 - px1, s1: X1 - px0, y0: 0, y1: 2.7, depth: 0.12 }] });
  k.unitOf(s.cell, 'interior.garden_lobby'); const W = s.x1 - s.x0, zt = 8.2;
  // the ticket line: turnstiles between aluminium rails, a taker at each lane
  for (let q = 0; q < 5; q++) { const x = s.x0 + 2.4 + q * (back - s.x0 - 4.4) / 4;
    k.bbox(x, 0.5, zt, 0.17, 0.5, 0.62, 0, ALU, 0.03, { collide: 'cover' }); if (q < 4) { const g1 = x + (back - s.x0 - 4.4) / 4 - 0.17; k.tube([x + 0.75, 0.95, zt], [g1, 0.95, zt], 0.022, M.chrome, 6); k.tube([x + 0.75, 0.5, zt], [g1, 0.5, zt], 0.018, M.chrome, 6); k.tube([x + 0.75, 0, zt], [x + 0.75, 0.97, zt], 0.024, M.chrome, 6); k.collider({ c: [(x + 0.75 + g1) / 2, 0.5, zt], h: [(g1 - x - 0.75) / 2, 0.5, 0.04], yaw: 0 }); } k.box(x - 0.17, 1.0, zt - 0.56, x + 0.17, 1.03, zt + 0.56, tint(M.steel, '#6f706a'), { occlude: false });
    if (q < 4) for (const a of [0, 1, 2]) { const t = a * 2.094 + 0.5; k.tube([x + 0.16, 0.86, zt], [x + 0.55, 0.86 + Math.cos(t) * 0.2, zt + Math.sin(t) * 0.2], 0.016, M.chrome, 6); }
    if (q < 4) { const lane = x + (back - s.x0 - 4.4) / 8; k.artSlot('sign', lane, 2.75, zt - 0.02, 1.1, 0.34, 0, -1, undefined, undefined, 'int.garden.gate'); k.art[k.art.length - 1].text = `GATE ${33 + q}`; k.box(lane - 0.6, 2.56, zt, lane + 0.6, 2.94, zt + 0.05, DARK, { occlude: false }); for (const e of [-0.4, 0.4]) k.cyl(lane + e, 2.94, zt + 0.02, 0.008, H - 2.94, ALU, 4, { top: false }); } }
  for (const x of [s.x0 + 3.4, cx + 0.4]) k.slot('staff_ticket_taker', x, 0, zt + 0.95, Math.PI, { hours: ['18:30', '23:30'] });
  // box office on the left wall: four windows under a lit strip, the evening's card beside it
  { const x = s.x0, z0 = 2.0, n = 4; k.box(x, 0, z0, x + 0.3, 1.05, z0 + n * 1.25, tint(M.formicaCream, '#b9ad93'), { collide: true }); k.box(x, 1.05, z0, x + 0.42, 1.09, z0 + n * 1.25, ALU, { occlude: false }); k.box(x, 2.25, z0, x + 0.3, 2.75, z0 + n * 1.25, tint(M.paintGrey, '#33404c'), { occlude: false });
    for (let q = 0; q < n; q++) { const z = z0 + 0.62 + q * 1.25; k.box(x + 0.02, 1.09, z - 0.5, x + 0.05, 2.25, z + 0.5, tint(M.glass, '#39403c'), { occlude: false }); for (const e of [-0.55, 0.55]) k.box(x, 1.09, z + e - 0.05, x + 0.2, 2.25, z + e + 0.05, ALU, { occlude: false }); k.box(x + 0.05, 1.09, z - 0.18, x + 0.3, 1.11, z + 0.18, M.chrome, { occlude: false }); k.artSlot('notice', x + 0.06, 1.95, z, 0.6, 0.18, 1, 0, undefined, undefined, 'int.garden.window'); k.art[k.art.length - 1].text = ['TONIGHT', 'ADVANCE SALE', 'WILL CALL', 'CLOSED'][q]; }
    k.artSlot('sign', x + 0.31, 2.5, z0 + n * 0.62, 3.4, 0.36, 1, 0, undefined, undefined, 'int.garden.box_office'); k.art[k.art.length - 1].text = 'BOX OFFICE';
    k.light(x + 0.7, 2.2, z0 + 2.5, [0.94, 1.0, 0.94], 1.6, 'tube'); k.marker('shop', x + 1.3, 0, z0 + 1.9, 'the Garden box office'); }
  for (let q = 0; q < 3; q++) { const z = 2.2 + q * 1.7, x = back; void z; k.box(x - 0.05, 0.95, z, x, 2.25, z + 0.9, ALU, { occlude: false }); k.artSlot('poster', x - 0.055, 1.6, z + 0.45, 0.78, 1.2, -1, 0); }
  // the concourse behind the gates: a concession stand on the left, seat-colour gate portals along the back
  { const x = s.x0, z0 = zt + 1.5, L = 3.9; k.box(x + 1.5, 0, z0, x + 2.15, 1.05, z0 + L, tint(M.formicaCream, '#c0b397'), { collide: true }); k.box(x + 1.45, 1.05, z0 - 0.05, x + 2.2, 1.09, z0 + L + 0.05, tint(M.formicaRed, '#8f4030'), { occlude: false }); k.box(x, 2.45, z0, x + 2.1, 2.95, z0 + L, tint(M.paintRed, '#7d2f24'), { occlude: false });
    k.artSlot('sign', x + 2.11, 2.7, z0 + L / 2, 3.2, 0.36, 1, 0, undefined, undefined, 'int.garden.food'); k.art[k.art.length - 1].text = 'FRANKS  BEER  SODA'; k.box(x + 0.02, 0.9, z0, x + 0.55, 2.2, z0 + L, tint(M.steel, '#8b8c85'), { occlude: false });
    k.at(1.09, () => { P.pbox(k, { x: x + 1.8, z: z0 + 0.8, yaw: Math.PI / 2 }, -0.35, 0, -0.2, 0.35, 0.42, 0.2, ALU, { occlude: false }); for (let q = 0; q < 6; q++) k.cyl(x + 1.75, 0, z0 + 1.7 + q * 0.13, 0.045, 0.16, tint(M.paper, q % 2 ? '#d8cfba' : '#b8402a'), 8, { r1: 0.055 }); });
    k.slot('staff_concession', x + 1.0, 0, z0 + L / 2, Math.PI / 2, { hours: ['18:30', '23:30'] }); k.marker('shop', x + 2.9, 0, z0 + L / 2, 'the Garden concession stand'); k.light(x + 2.6, 2.4, z0 + L / 2, [1.0, 0.9, 0.74], 1.7, 'tube'); }
  // the back wall, the portal to the seats, two shut gates
  for (const [x0, x1] of [[s.x0, back]]) { k.box(x0, 3.25, zv - 0.03, x1, 3.6, zv, BLUE, { occlude: false }); k.box(x0, 3.6, zv - 0.03, x1, 3.72, zv, GOLD, { occlude: false }); }   // the house colors round the concourse
  k.box(s.x0, 3.25, 7.4, s.x0 + 0.03, 3.6, zv, BLUE, { occlude: false }); k.box(s.x0, 3.6, 7.4, s.x0 + 0.03, 3.72, zv, GOLD, { occlude: false });
  for (const [x, m, t] of [[px0 - 1.7, BLUE, 'BLUE SEATS'], [px1 + 2.0, GOLD, 'MEZZANINE']] as [number, Mat, string][]) { k.box(x - 0.95, 0, zv - 0.05, x + 0.95, 2.3, zv, m, { occlude: false }); k.box(x - 0.01, 0, zv - 0.06, x + 0.01, 2.3, zv - 0.05, DARK, { occlude: false }); k.artSlot('sign', x, 2.62, zv - 0.06, 1.7, 0.3, 0, -1, undefined, undefined, 'int.garden.seats'); k.art[k.art.length - 1].text = t; }
  k.artSlot('sign', (px0 + px1) / 2, 2.98, zv - 0.03, 2.6, 0.38, 0, -1, undefined, undefined, 'int.garden.seats'); k.art[k.art.length - 1].text = 'RINGSIDE';
  // ---- the promoter's back corridor on the right: cinder block, pipes, three doors, a payphone
  k.wall(back, WALL0, back, zt - 0.2, 0, H, PRECAST, 1, [], { collide: true }); k.wall(back, zt + 1.3, back, zv + 0.1, 0, H, PRECAST, 1, [], { collide: true }); k.wall(back, zt - 0.2, back, zt + 1.3, 2.3, H, PRECAST, 1);
  const cor = k.cell('garden_back_corridor', [back + 0.15, 0, WALL0, s.x1, 3.0, u.d - 0.12], 0); k.portalRect(s.cell, cor, back, zt - 0.2, back, zt + 1.3, 0, 2.3); k.use(cor);
  const x2 = back + 0.15, zc1 = u.d - 0.12, BLOCK = tint(M.dadoHall, '#b3b3a2'); k.wall(x2, zc1, x2, WALL0, 0, 3.0, BLOCK, 1, [{ s0: zc1 - (zt + 1.3), s1: zc1 - (zt - 0.2), y0: 0, y1: 2.3, depth: 0.15 }], { collide: false }); k.wall(s.x1 - 0.01, WALL0, s.x1 - 0.01, zc1, 0, 3.0, BLOCK, 1, [], { collide: false }); k.wall(x2, WALL0 + 0.01, s.x1, WALL0 + 0.01, 0, 3.0, BLOCK, 1, [], { collide: true }); k.wall(s.x1, zc1, x2, zc1, 0, 3.0, BLOCK, 1, [], { collide: true });
  k.box(x2, 0, WALL0, s.x1, 0.004, zc1, tint(M.concrete, '#6f6a60'), { occlude: false }); k.ceiling(x2, WALL0, s.x1, zc1, 3.0, tint(M.ceilingPlaster, '#8f887a')); for (const [x, y, R0] of [[x2 + 0.4, 2.7, 0.06], [x2 + 0.62, 2.76, 0.035], [s.x1 - 0.5, 2.66, 0.09]]) k.tube([x, y, WALL0], [x, y, zc1], R0, tint(M.steel, '#7c7a70'), low ? 6 : 10);
  for (const [z, t] of [[3.2, 'PROMOTER'], [6.4, 'DRESSING ROOM 2'], [11.6, 'OFFICIALS']] as [number, string][]) { k.box(s.x1 - 0.06, 0, z - 0.47, s.x1 - 0.01, 2.1, z + 0.47, tint(M.paintDarkGreen, '#3c4a42'), { occlude: false }); k.box(s.x1 - 0.08, 0, z - 0.54, s.x1 - 0.01, 2.17, z - 0.47, ALU, { occlude: false }); k.box(s.x1 - 0.08, 0, z + 0.47, s.x1 - 0.01, 2.17, z + 0.54, ALU, { occlude: false }); k.cyl(s.x1 - 0.1, 0.98, z - 0.36, 0.03, 0.05, M.chrome, 8); k.artSlot('sign', s.x1 - 0.065, 1.6, z, 0.62, 0.16, -1, 0, undefined, undefined, 'int.garden.door'); k.art[k.art.length - 1].text = t; }
  for (const z of [2.6, 7.2, 12.4]) P.fluorescent(k, (x2 + s.x1) / 2, z, 3.0, 1.22, 1.5, Math.PI / 2); P.payphone(k, { x: x2 + 0.02, z: 4.6, yaw: -Math.PI / 2 }, 'the Garden back corridor payphone'); k.at(0, () => { P.bench(k, { x: x2 + 0.28, z: 13.4, yaw: Math.PI / 2 }, 1.8, tint(M.wood, '#5a4028')); });
  k.slot('augustus_kitt', s.x1 - 1.1, 0, 3.2, -Math.PI / 2);   // the promoter (side.fight_door): narrative places him, no stand-in
  k.marker('prop', s.x1 - 1.5, 0, 3.2, "the promoter's door");
  // ---- the arena through the portal: six rows of ringside chairs falling to the ring under its lamps; the crowd is dark (view only)
  { const az1 = zv + 21, ax0 = cx - 13, ax1 = cx + 12, rz = zv + 13.5, rx = cx - 0.4, y = -1.6, a = k.cell('garden_arena_view', [ax0, y, zv, ax1, 8.5, az1], 0); k.portalRect(s.cell, a, px0, zv, px1, zv, 0, 2.7); k.use(a); k.fillOf(a, 0.12);
    k.floor(px0 - 0.6, zv, px1 + 0.6, zv + 1.5, 0, tint(M.concrete, '#5a554d')); { const t = k.tess; k.tess = 7; k.floor(ax0, zv + 1.5, ax1, az1, y, tint(M.concrete, '#4b4740')); k.tess = t; }
    k.tube([px0 - 0.6, 1.0, zv + 1.42], [px1 + 0.6, 1.0, zv + 1.42], 0.025, ALU, 8); k.tube([px0 - 0.6, 0.55, zv + 1.42], [px1 + 0.6, 0.55, zv + 1.42], 0.02, ALU, 6); for (let x = px0 - 0.6; x <= px1 + 0.7; x += 0.96) k.tube([x, 0, zv + 1.42], [x, 1.0, zv + 1.42], 0.02, ALU, 6); k.collider({ c: [(px0 + px1) / 2, 0.9, zv + 1.45], h: [2.6, 0.9, 0.05], yaw: 0 }); for (const x of [px0 - 0.62, px1 + 0.62]) k.collider({ c: [x, 0.9, zv + 0.75], h: [0.05, 0.9, 0.75], yaw: 0 });
    for (const [p, n] of [[[ax0, y, zv], 1], [[ax1, y, zv], -1]] as [[number, number, number], number][]) k.quad(p, [0, 0, az1 - zv], [0, 10.1, 0], [n, 0, 0], DARK); k.quad([ax0, y, az1], [ax1 - ax0, 0, 0], [0, 10.1, 0], [0, 0, -1], DARK); k.quad([ax0, 8.5, zv], [ax1 - ax0, 0, 0], [0, 0, az1 - zv], [0, -1, 0], DARK);
    k.quad([ax0, y, zv + 0.02], [px0 - ax0, 0, 0], [0, 10.1, 0], [0, 0, 1], DARK); k.quad([px1, y, zv + 0.02], [ax1 - px1, 0, 0], [0, 10.1, 0], [0, 0, 1], DARK); k.quad([px0, 2.7, zv + 0.02], [px1 - px0, 0, 0], [0, 5.8, 0], [0, 0, 1], DARK);
    // chairs: rows either side of the aisle, and the far side
    for (const [z0, dir, n] of [[rz - 4.4, -1, low ? 4 : 6], [rz + 4.4, 1, 2]] as number[][]) for (let q = 0; q < n; q++) for (let x = rx - 6; x <= rx + 6; x += low ? 1.2 : 0.6) { if (Math.abs(x - rx) < 0.7) continue; const z = z0 + dir * q * 0.95, w = low ? 0.5 : 0.23; k.box(x - w, y, z - 0.2, x + w, y + 0.45, z + 0.2, RED, { occlude: false }); k.box(x - w, y + 0.45, z + dir * 0.2 - 0.02, x + w, y + 0.88, z + dir * 0.2 + 0.02, RED, { occlude: false });
      if (!low && r.chance(0.42)) { const hy = y + 1.17, hc = r.pick(['#1a1412', '#2a1c14', '#3a2c20', '#201a18']), cc = r.pick(['#2a2c34', '#3a2a24', '#24302c', '#40382c']); k.cyl(x, y + 0.46, z, 0.17, 0.6, tint(M.fabricBrown, cc), 7, { r1: 0.13 }); k.cyl(x, hy - 0.12, z, 0.085, 0.24, tint(M.fur, hc), 7, { r1: 0.06 }); } }   // the backs of heads in the dark
    // the ring: apron, canvas, posts and ropes, the lamp truss over it
    const R1 = 3.05, yr = y + 1.05; k.box(rx - R1 - 0.4, y, rz - R1 - 0.4, rx + R1 + 0.4, yr - 0.02, rz + R1 + 0.4, tint(M.fabricDenim, '#27406a'), { occlude: false }); k.box(rx - R1 - 0.4, yr - 0.02, rz - R1 - 0.4, rx + R1 + 0.4, yr, rz + R1 + 0.4, tint(M.fabricCamel, '#cfc6ae'), { occlude: false });
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) { k.cyl(rx + sx * R1, yr, rz + sz * R1, 0.05, 1.4, M.chrome, 10); k.bbox(rx + sx * (R1 - 0.1), yr + 0.85, rz + sz * (R1 - 0.1), 0.11, 0.45, 0.11, Math.PI / 4, sx === sz ? tint(M.vinylRed, '#a8342a') : tint(M.vinylBrown, '#d6d0c0'), 0.03); }
    for (const [i, h] of [0.5, 0.88, 1.25].entries()) { const m = tint(M.fabricCamel, ['#a8342a', '#d8d2c2', '#2f4f86'][i]); for (const e of [-1, 1]) { k.tube([rx - R1, yr + h, rz + e * R1], [rx + R1, yr + h, rz + e * R1], 0.02, m, 6); k.tube([rx + e * R1, yr + h, rz - R1], [rx + e * R1, yr + h, rz + R1], 0.02, m, 6); } }
    k.asArch(() => { k.box(rx - 2.8, 5.6, rz - 2.8, rx + 2.8, 5.75, rz + 2.8, DARK, { occlude: false }); for (const lx of [-1.9, 0, 1.9]) for (const lz of [-1.9, 0, 1.9]) { k.cyl(rx + lx, 5.42, rz + lz, 0.3, 0.2, tint(M.steel, '#30302c'), 10, { r1: 0.14 }); k.cyl(rx + lx, 5.41, rz + lz, 0.24, 0.012, tint(M.bulb, '#fff0d2', { e: 3 }), 10); } });   // the truss hangs in the dark (view only)
    for (const [lx, lz] of [[-1.5, -1.5], [1.5, 1.5], [1.5, -1.5], [-1.5, 1.5]]) k.light(rx + lx, 5.2, rz + lz, [1.0, 0.93, 0.8], 26, 'shade');
    k.marker('prop', (px0 + px1) / 2, 0, zv + 0.9, 'ringside, from the portal'); }
  // ---- lobby light and use
  k.use(s.cell); for (const z of [2.4, 5.4, 10.4, 13.0]) for (let x = s.x0 + 2.2; x < back - 0.6; x += 3.7) P.fluorescent(k, x, z, H, 1.22, 2.0, 0);
  for (const [x, z] of [[s.x0 + 1.1, 7.4], [back - 0.5, 7.3], [px1 + 0.5, zv - 0.4]]) k.cyl(x, 0, z, 0.2, 0.7, ALU, 12, { r1: 0.23, collide: 'cover' });
  for (let q = 0; q < (low ? 3 : 9); q++) paperLitter(k, s.x0 + 1 + r.next() * (W - 6), 0.001, 1.6 + r.next() * 12);
  for (const [x, z, yaw] of [[s.x0 + 2.0, 3.0, -1.57], [cx, 5.4, 0.2], [cx + 2.6, 4.6, 0.1], [cx - 3, 10.4, -1.4], [cx + 1.6, 12.2, 0]]) k.slot('public_fight_crowd', x, 0, z, yaw, { hours: ['18:30', '23:00'] });
  k.marker('service', s.x0 + 3.4, 0, zt - 0.9, 'the ticket doors');
}
const WALL0 = 0.3;
