/**
 * interior.western_reunion: the telegraph office on the ground floor of 186 Fifth Avenue, its door on W 23rd Street (narrative, 30 Dec: "WESTERN REUNION",
 * window "TELEGRAMS · MONEY ORDERS · KEEP IT TO TEN WORDS"; Mon to Sat, 8 AM to 8 PM). It held the building's corner until Frankly Orange took that.
 * A public counter with brass grilles, a slant-top writing stand with blank forms, a wall map, teleprinters behind the counter, fluorescent tubes added
 * in the 1960s under the old plaster ceiling.
 */
import { M, tint, type Mat } from '../../kit/materials';
import * as P from '../../kit/props';
import * as D from '../../kit/dress';
import * as C from '../../kit/civic';
import * as SL from '../../kit/slice';
import { type GenCtx, WALL_T } from '../common';
import { wornLane } from './pennDress';
import { sliceFront } from './madison';

const OAK = tint(M.wood, '#7a5230'), BRASS = tint(M.chrome, '#a8884a'), CREAM = tint(M.plasterCream, '#d8ccb0');
export function genTelegraph(c: GenCtx) {
  const { k, unit: u, r } = c;
  const W = u.w, D0 = Math.min(u.d, 8.5), H = 4.4, x1 = W - 0.12;
  const cell = k.cell('interior.western_reunion', [0.05, 0, WALL_T, x1, H, D0], 0); k.fillOf(cell, 0.5, 0.9);
  const FLOOR = { ...tint(M.terrazzo, '#b09574', { p: 4 }), wear: 0.55 } as Mat;
  k.floor(0, WALL_T, W, D0, 0, FLOOR); k.ceiling(0, WALL_T, W, D0, H, tint(M.ceilingPlaster, '#cfc3a8'));
  sliceFront(c, cell, H, CREAM, OAK);
  k.wall(0.05, D0, 0.05, WALL_T, 0, H, CREAM, 1, [], { collide: true });
  k.wall(x1, WALL_T, x1, D0, 0, H, CREAM, 1, [], { collide: true });
  k.wall(x1, D0, 0.05, D0, 0, H, CREAM, 1, [], { collide: true });
  // a dark oak dado all round, a picture rail, a plaster cornice
  for (const [ax, az, bx, bz, nx, nz] of [[x1, WALL_T, x1, D0, -1, 0], [x1, D0, 0.05, D0, 0, -1], [0.05, D0, 0.05, WALL_T, 1, 0]] as number[][]) {
    k.sweep(ax, az, bx, bz, nx, nz, [[0, 0], [0.03, 0], [0.03, 1.1], [0.05, 1.12], [0.05, 1.16], [0, 1.18]], OAK);
    k.sweep(ax, az, bx, bz, nx, nz, [[0, H - 0.4], [0.12, H - 0.3], [0.2, H - 0.12], [0.2, H], [0, H]], CREAM);
  }
  // the public counter across the room: oak front in fielded panels, a marble top, brass grilles with three windows
  const cz = 4.0, cx0 = 1.2, cx1 = W - 0.6, cl = cx1 - cx0;
  P.counter(k, { x: cx0, z: cz, yaw: 0 }, cl, { h: 1.05, d: 0.7, top: tint(M.marble, '#b8ab94'), front: { ...OAK, wear: 0.6 } as Mat, kick: tint(M.black, '#1a1612') });
  for (let x = cx0 + 0.1; x < cx1 - 0.1; x += 0.6) k.box(x, 0.2, cz - 0.015, x + 0.4, 0.85, cz, tint(OAK, '#6a4428'), { occlude: false });   // panels
  const wins = [cx0 + cl * 0.2, cx0 + cl * 0.5, cx0 + cl * 0.8];
  for (let x = cx0; x <= cx1 + 0.01; x += k.low ? 0.16 : 0.08) { const inWin = wins.some((w) => Math.abs(x - w) < 0.4), bw = k.low ? 0.014 : 0.008; k.box(x - bw, inWin ? 1.85 : 1.05, cz + 0.08, x + bw, 2.3, cz + 0.095, BRASS, { occlude: false }); }   // Low: half as many, thicker (oversight reshoot v3: 'no bars on Low')   // grille bars
  k.box(cx0, 2.3, cz + 0.05, cx1, 2.34, cz + 0.12, BRASS, { occlude: false }); k.box(cx0 - 0.03, 2.34, cz + 0.03, cx1 + 0.03, 2.37, cz + 0.14, BRASS, { occlude: false }); k.box(cx0 - 0.015, 2.37, cz + 0.045, cx1 + 0.015, 2.385, cz + 0.125, BRASS, { occlude: false });
  // square posts carry it at the ends and beside each window, with a turned ball on the two outer ones
  for (const x of [cx0 + 0.02, cx1 - 0.02, ...wins.flatMap((w) => [w - 0.42, w + 0.42])]) { const e = x < cx0 + 0.1 || x > cx1 - 0.1, q = e ? 0.02 : 0.013; k.box(x - q, 1.05, cz + 0.085 - q, x + q, 2.3, cz + 0.085 + q, BRASS, { occlude: false }); k.box(x - q * 1.9, 1.05, cz + 0.085 - q * 1.9, x + q * 1.9, 1.065, cz + 0.085 + q * 1.9, BRASS, { occlude: false });
    if (e) k.loft([[0.014, 0], [0.012, 0.02], [0.03, 0.045], [0.034, 0.065], [0.026, 0.09], [0.004, 0.1]].map(([r1, h]) => Array.from({ length: k.low ? 8 : 14 }, (_, i): [number, number, number] => { const a = i / (k.low ? 8 : 14) * Math.PI * 2; return [x + Math.cos(a) * r1, 2.385 + h, cz + 0.085 - Math.sin(a) * r1]; })), BRASS, { capEnd: true }); }
  for (const w of wins) { k.box(w - 0.42, 1.05, cz + 0.05, w + 0.42, 1.1, cz + 0.12, BRASS, { occlude: false }); k.box(w - 0.42, 1.8, cz + 0.05, w + 0.42, 1.86, cz + 0.12, BRASS, { occlude: false }); }
  ['TELEGRAMS', 'WIRE MONEY HOME', 'MONEY ORDERS'].forEach((t, i) => { k.artSlot('sign', wins[i], 2.55, cz + 0.04, 0.8, 0.18, 0, -1, undefined, undefined, 'int.mad.telegraph_window'); const a = k.art[k.art.length - 1]; if (a) a.text = t; });
  k.artSlot('sign', W / 2, 3.35, D0 - 0.02, 3.6, 0.5, 0, -1, undefined, undefined, 'int.mad.telegraph_sign'); { const a = k.art[k.art.length - 1]; if (a) a.text = 'WESTERN REUNION · TELEGRAMS · MONEY ORDERS'; }
  // posted on the grille between the windows: the rate card and a notice (oversight mad_v2), the night sign on the wall
  const posted: [number, string, number, number][] = [
    [(wins[0] + wins[1]) / 2, "TELEGRAM RATES|Full-rate, 15 words .... $2.85|Each add'l word ........ .12|Night letter, 50 words . $3.15|Money order, to $50 .... $3.50|Cablegram, per word ..... .29|Singing telegram ...... $6.00", 0.62, 0.78],
    [(wins[1] + wins[2]) / 2, 'NOTICE|Money orders paid only on|presentation of identification.|Messages accepted for all|points in the U.S., Canada|and overseas.', 0.5, 0.6],
  ];
  for (const [px, t, pw, ph] of posted) { k.box(px - pw / 2 - 0.02, 1.5 - ph / 2 - 0.02, cz + 0.068, px + pw / 2 + 0.02, 1.5 + ph / 2 + 0.02, cz + 0.078, tint(M.woodDark, '#3a2414'), { occlude: false }); k.artSlot('sign', px, 1.5, cz + 0.067, pw, ph, 0, -1, undefined, undefined, 'int.mad.ratecard'); const a = k.art[k.art.length - 1]; if (a) a.text = t; }
  k.artSlot('sign', x1 - 0.015, 2.05, 4.6, 0.45, 0.6, -1, 0, undefined, undefined, 'int.mad.notice'); { const a = k.art[k.art.length - 1]; if (a) a.text = 'OFFICE HOURS|Monday to Saturday|8 AM to 8 PM|Closed Sunday|Western Reunion'; }
  // the cage's back: a clerk's stool at each window, pigeonholes let into the counter's back, a rack of rubber stamps, an
  // inkwell, a date stamp and the night bell
  for (const w of wins) {
    P.stool(k, w + 0.1, cz + 1.05, tint(M.vinylBrown, '#3a2a1e'), 0.78);
    k.box(w - 0.4, 0.15, cz + 0.68, w + 0.4, 0.95, cz + 0.7, tint(OAK, '#4a3018'), { occlude: false });
    if (!k.low) for (let q = 0; q < 4; q++) for (let rr = 0; rr < 3; rr++) { k.box(w - 0.38 + q * 0.19, 0.2 + rr * 0.24, cz + 0.6, w - 0.38 + q * 0.19 + 0.012, 0.42 + rr * 0.24, cz + 0.68, tint(OAK, '#3a2410'), { occlude: false }); if ((q + rr) % 2 === 0) k.box(w - 0.36 + q * 0.19, 0.2 + rr * 0.24, cz + 0.62, w - 0.21 + q * 0.19, 0.27 + rr * 0.24, cz + 0.67, tint(M.paper, '#e8dcbc'), { occlude: false }); }
  }
  if (!k.low) {
    const sx = wins[1] + 0.35, sz = cz + 0.5;
    k.cyl(sx, 1.05, sz, 0.09, 0.02, tint(M.woodDark, '#3a2414'), 12); k.cyl(sx, 1.07, sz, 0.012, 0.16, BRASS, 6);
    for (let q = 0; q < 6; q++) { const a = (q / 6) * Math.PI * 2; k.cyl(sx + Math.cos(a) * 0.065, 1.07, sz + Math.sin(a) * 0.065, 0.012, 0.07, tint(M.woodDark, '#2a1a10'), 6); k.cyl(sx + Math.cos(a) * 0.065, 1.14, sz + Math.sin(a) * 0.065, 0.016, 0.02, tint(M.wood, '#8a5a32'), 8); }   // stamp carousel
    k.box(wins[0] + 0.25, 1.05, cz + 0.45, wins[0] + 0.33, 1.1, cz + 0.53, M.glass, { glass: true, occlude: false }); k.cyl(wins[0] + 0.29, 1.1, cz + 0.49, 0.012, 0.015, M.black, 6);   // inkwell
    k.box(wins[2] - 0.35, 1.05, cz + 0.45, wins[2] - 0.25, 1.13, cz + 0.52, tint(M.steel, '#3a3e36'), { occlude: false });   // date stamp
    k.cyl(wins[2] + 0.3, 1.05, cz + 0.2, 0.04, 0.01, tint(M.black, '#121212'), 10); k.cyl(wins[2] + 0.3, 1.06, cz + 0.2, 0.035, 0.03, tint(M.chrome, '#c0c0b8'), 12, { r1: 0.012 });   // the bell
  }
  // behind the counter: two steel desks (typewriter, forms, stapler, an ashtray), the teleprinters in a row on their stands
  // with the day's traffic rising off the platens, the clerk's coat on the rack in the corner
  for (let q = 0; q < 2; q++) {
    const x = cx0 + cl * (0.27 + q * 0.46), z = cz + 1.75;
    SL.tankerDesk(k, { x, z, yaw: Math.PI }); k.collider({ c: [x, 0.4, z], h: [1.0, 0.4, 0.47], yaw: 0, cover: true });
    k.glassContacts.push([x - 1.0, 0, z - 0.47, x + 1.0, 0.79, z + 0.47]);   // the model's top carries the desk things (validator support)
    D.typewriter(k, x - 0.35, 0.79, z - 0.05, Math.PI);
    if (!k.low) { k.model('stationery', x + 0.45, 0.79, z + 0.1, Math.PI + 0.3); k.model('stapler', x + 0.75, 0.79, z - 0.15, Math.PI - 0.5); k.model('clipboard', x + 0.2, 0.79, z - 0.2, Math.PI + 0.2); SL.ashtray(k, x - 0.8, 0.79, z + 0.15); D.paperStacks(k, x + 0.55, 0.79, z - 0.15, 2); }
    P.chair(k, { x: x - 0.2, z: z + 0.75, yaw: Math.PI }, tint(M.steel, '#5a6058'), M.vinylBrown);
    k.slot('clerk', x + 0.2, 0, z - 0.85, Math.PI, { hours: ['08:00', '20:00'] });
  }
  for (let q = 0; q < 3; q++) SL.teleprinter(k, { x: cx0 + 0.3 + q * 1.45, z: D0 - 0.62, yaw: 0 });
  P.coatRack(k, x1 - 0.5, D0 - 1.5); D.hangingCoat(k, x1 - 0.38, 1.6, D0 - 1.5, Math.PI / 2, { mat: tint(M.fabricCamel, '#6a5a44') });
  k.box(x1 - 0.42, 0.9, cz + 1.2, x1 - 0.02, 2.4, cz + 3.0, tint(OAK, '#5a3a20'), { collide: true });   // pigeonholes
  if (!k.low) for (let y = 1.05; y < 2.3; y += 0.18) k.box(x1 - 0.43, y, cz + 1.2, x1 - 0.42, y + 0.012, cz + 3.0, tint(OAK, '#3a2410'), { occlude: false });
  // the customers' side: slant-top writing stands with blank forms and a chained pen, a bench, the wall map, a clock
  SL.writingStand(k, { x: 2.7, z: 1.75, yaw: 0 }, 1.8, OAK);
  SL.standAshtray(k, 1.5, 1.8);
  k.model('cash_register', wins[1] - 0.1, 1.05, cz + 0.36, 0);
  if (!k.low) { SL.ashtray(k, wins[0] + 0.3, 1.05, cz - 0.05); k.model('notepads', wins[0] - 0.2, 1.05, cz - 0.08, 0.1, 0.2); k.model('notepads', wins[2] - 0.2, 1.05, cz - 0.08, -0.1, 0.2); }
  P.bench(k, { x: 0.45, z: 3.4, yaw: Math.PI / 2 }, 2.0, OAK);
  if (!k.low) D.paperStacks(k, 0.45, 0.47, 2.3, 1);   // a left newspaper
  k.artSlot('poster', x1 - 0.02, 2.25, 3.0, 1.75, 1.15, -1, 0, undefined, undefined, 'int.mad.usmap'); { const a = k.art[k.art.length - 1]; if (a) a.text = 'WESTERN REUNION TELEGRAPH SYSTEM|Principal relay offices and trunk circuits'; }
  for (const [y, q] of [[2.84, 0.018], [1.66, 0.016]]) k.tube([x1 - 0.03, y, 2.08], [x1 - 0.03, y, 3.92], q, tint(OAK, '#3a2414'), 8);   // the map's rollers
  k.model('wall_clock', x1 - 0.01, 3.6, 3.05, -Math.PI / 2, 1.7);   // over the map
  // the door to the back office and the messengers' stair
  { const g = SL.officeDoor(k, { x: x1 - 1.0, z: D0, yaw: 0 }, 0.95, 2.2, OAK, tint(M.paper, '#d4ccb6'));
    k.artSlot('sign', x1 - 1.0, g.y + 0.1, D0 - 0.036, 0.5, 0.12, 0, -1, undefined, undefined, 'int.mad.telegraph_window'); const a = k.art[k.art.length - 1]; if (a) a.text = 'EMPLOYEES ONLY'; }
  // light: two rows of fluorescent tubes on the old ceiling, the counter's green-shaded lamps
  for (let z = 1.7; z < D0 - 0.8; z += 2.5) for (const x of [W * 0.3, W * 0.7]) P.fluorescent(k, x, z, H, 1.22, 2.2, Math.PI / 2, r.chance(0.12) ? 1 : 0);
  if (!k.low) for (const w of wins) C.bankersLamp(k, w + 0.3, cz + 0.5, 1.05, 0.6);
  P.trashCan(k, 0.45, 1.15); P.trashCan(k, 0.4, cz + 2.4);
  // (oversight mad_v7: "still sparse") a wall rack of blank forms by the door, a fern in the front corner, the wall calendar
  // and a greeting-rates card by the stair door; the counter front and the floor take scuffs
  { const fx = x1 - 0.02, fz = 0.95;
    for (const [a, b, d, e] of [[1.0, 1.02, 0, 0.9], [1.73, 1.75, 0, 0.9], [1.0, 1.75, 0, 0.02], [1.0, 1.75, 0.88, 0.9]]) k.box(fx - 0.14, a, fz + d, fx, b, fz + e, tint(OAK, '#5a3a20'), { collide: a === 1.0 && e === 0.9 && b > 1.1 });
    for (let r2 = 0; r2 < 3; r2++) for (let c2 = 0; c2 < 3; c2++) { const y = 1.04 + r2 * 0.24, z = fz + 0.04 + c2 * 0.28;
      k.box(fx - 0.135, y, z, fx - 0.005, y + 0.012, z + 0.26, tint(OAK, '#3a2410'), { occlude: false });
      if (!k.low) k.box(fx - 0.12, y + 0.012, z + 0.03, fx - 0.02, y + 0.05 + 0.03 * ((r2 + c2) % 3), z + 0.23, tint(M.paper, ['#f0e8d0', '#e8d8b8', '#f4d8c8'][(r2 + c2) % 3]), { occlude: false }); }
    k.artSlot('sign', fx - 0.15, 1.85, fz + 0.45, 0.8, 0.14, -1, 0, undefined, undefined, 'int.mad.telegraph_window'); const a = k.art[k.art.length - 1]; if (a) a.text = 'TELEGRAM BLANKS'; }
  // the left wall: what the company wants to sell you, in frames, over the bench
  for (const [z, w, t] of [[2.95, 0.62, "SAY IT IN|FEWER WORDS|They will|read it twice"], [2.05, 0.62, "MONEY|BY WIRE|Coast to coast|in 15 minutes*||*on a good day"], [1.15, 0.5, "TO OUR PATRONS|Kindly print.|Our operators have|no time to guess."]] as [number, number, string][]) { const h = w * 1.35; for (const [a, b, d, e] of [[-w / 2 - 0.03, w / 2 + 0.03, -h / 2 - 0.03, -h / 2], [-w / 2 - 0.03, w / 2 + 0.03, h / 2, h / 2 + 0.03], [-w / 2 - 0.03, -w / 2, -h / 2, h / 2], [w / 2, w / 2 + 0.03, -h / 2, h / 2]]) k.box(0.05, 2.0 + d, z + a, 0.075, 2.0 + e, z + b, tint(M.woodDark, '#3a2414'), { occlude: false });
    k.artSlot('sign', 0.062, 2.0, z, w, h, 1, 0, undefined, undefined, 'int.mad.notice_house'); const a = k.art[k.art.length - 1]; if (a) a.text = t; }
  C.pottedPalm(k, x1 - 0.45, WALL_T + 0.45, tint(M.chrome, '#8a6a3a'), 1.3);
  k.artSlot('sign', 0.95, 1.85, D0 - 0.02, 0.42, 0.58, 0, -1, undefined, undefined, 'int.mad.notice_cal'); { const a = k.art[k.art.length - 1]; if (a) a.text = 'JUNE 1974|S M T W T F S|. . . . . . 1|2 3 4 5 6 7 8|9 10 11 12 13 14 15|16 17 18 19 20 21 22|23 24 25 26 27 28 29|30'; }
  k.artSlot('sign', 4.1, 1.95, D0 - 0.02, 0.5, 0.62, 0, -1, undefined, undefined, 'int.mad.notice_holiday'); { const a = k.art[k.art.length - 1]; if (a) a.text = 'SAY IT TO THE GRADUATE|Greeting telegram|on a decorated blank|15 words $1.95|Ask at any window'; }
  if (!k.low) { wornLane(k, u.door.t, WALL_T + 0.3, W / 2 + 0.6, cz - 0.6, 1.6, 0); wornLane(k, 1.0, cz - 0.6, W - 1.0, cz - 0.6, 1.0, 0); }
  for (const x of wins) k.slot('customer', x, 0, cz - 0.7, 0, { hours: ['08:00', '20:00'] });
}
