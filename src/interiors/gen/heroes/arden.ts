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
import { lampShade } from '../../kit/seventies';
import { bulbString } from '../lunchLife';
import { shadeArtCards } from '../../kit/artShade';
import { M, Pat, tint, type Mat } from '../../kit/materials';
import { wornLane } from './pennDress';
import type { Kit } from '../../kit/Kit';
import * as P from '../../kit/props';
import * as DM from '../../kit/domestic';
import * as G from '../../kit/propsGap';
import * as D from '../../kit/dress';
import * as W from '../../kit/wear';
import { type GenCtx, WALL_T, PARTY } from '../common';
import { coreFacade, stairTower } from '../vertical';
import * as FS from './foreshadow';
import * as CV from '../../kit/civic';
import { towerLayout } from '../../layout';

const WALLPAPER = tint(M.wallpaper, '#684840');   // smoke-browned oxblood; less red than v3's #5e2c22, which went orange under the neutral look
const CLEAN = tint(M.wallpaper, '#7d5b4e');   // the paper as it was, where a picture hung for forty years

export function genArden(c: GenCtx) {
  const { k, unit: u } = c;
  const H = 3.8;
  k.haze = 0.032; // cigarette smoke: the far wall softens and the lamp pools bloom in the haze
  const L = towerLayout(u, c.b);
  const x0 = PARTY, zl = L.zs - 0.15;
  const lobby = k.cell('arden_lobby', [x0, 0, WALL_T, u.w - PARTY, H, zl], 0);
  k.fillOf(lobby, 0.16, 3); const artStart = k.art.length;   // photoreal pass (refs NARA 547376/547794): murky between the pools; the tubes, pendants and neon carry the room
  coreFacade(c, lobby, { ...L, fh: H }, WALLPAPER, tint(M.chrome, '#7a6a42'), M.woodDark, true);
  k.room(x0, WALL_T, u.w - PARTY, zl, 0, H, { floor: tint(M.hexWhite, '#6a5244', { wear: 1.4 }), wall: WALLPAPER, ceiling: tint(M.tin, '#7a6a4e', { wear: 1.5 }) }, {}, { skip: ['z0', 'z1'] });
  k.wall(L.x0, zl, x0, zl, 0, H, WALLPAPER, 1, [{ s0: L.x0 - (x0 + 1.9), s1: L.x0 - (x0 + 1.0), y0: 0, y1: 2.05, depth: 0.15 }]); // service door behind the bar end
  // ------------------------------------------------ Rita's lobby bar along the x0 wall
  const bz0 = WALL_T + 1.2, bz1 = Math.min(zl - 1.6, bz0 + 5.0), barX = x0 + 1.6;
  k.at(0, () => {
    P.counter(k, { x: barX, z: bz0, yaw: -Math.PI / 2 }, bz1 - bz0, { top: M.woodDark, front: tint(M.paneling, '#4a3020'), h: 1.05, d: 0.6 });
    for (let z = bz0 + 0.4; z < bz1 - 0.2; z += 0.75) P.stool(k, barX + 0.55, z, M.vinylRed, 0.76);
    D.backBar(k, { x: x0 + 0.27, z: bz0 + 0.2, yaw: -Math.PI / 2 }, bz1 - bz0 - 0.4, 3);
    D.barTopClutter(k, { x: barX, z: bz0, yaw: -Math.PI / 2 }, bz1 - bz0, 1.05);
    P.cigaretteMachine(k, { x: barX + 0.6, z: bz1 + 0.5, yaw: 0 }); // face to the door
    D.phoneBooth(k, { x: x0 + 0.55, z: bz1 + 1.1, yaw: -Math.PI / 2 }, 'Arden phone booth');
  });
  // the bar mirror, smoked and foxed, the whole run behind the shelves: the bottles' backs show in it
  P.mirror(k, { x: x0 + 0.02, z: (bz0 + bz1) / 2, yaw: -Math.PI / 2 }, bz1 - bz0 - 0.5, 1.3, 1.08, k.low ? tint(M.mirror, '#3a2e26') : { ...tint(M.mirror, '#4a3e34'), p: 3 });
  // lamps one can see: two small shaded ones on the back counter's ends, a string of colored bulbs along the top of the mirror
  if (!k.low) { const SH = tint(M.chrome, '#8a6f42'); for (const z of [bz0 + 0.12, bz1 - 0.12]) { k.cyl(x0 + 0.2, 1.1, z, 0.05, 0.015, SH, 16); k.cyl(x0 + 0.2, 1.115, z, 0.011, 0.2, SH, 10); lampShade(k, x0 + 0.2, 1.3, z, 0.105, 0.13, 0.95, 1.2); }
    bulbString(k, x0 + 0.09, bz0 + 0.3, bz1 - 0.3, 2.5, 1); }
  k.at(2.0, () => P.consoleTV(k, { x: x0 + 0.3, z: bz1 - 0.3, yaw: -Math.PI / 2 }, true));
  P.register(k, { x: barX - 0.35, z: bz1 - 0.6, yaw: -Math.PI / 2 }, 1.05);
  k.slot('bartender_rita', x0 + 0.9, 0, (bz0 + bz1) / 2, Math.PI / 2); k.slot('bartender', x0 + 0.9, 0, (bz0 + bz1) / 2 + 1.7, Math.PI / 2, ['11:00', '04:00']);   // Rita's scenes; whoever has the shift
  D.wallFrames(k, { x: u.w - PARTY - 0.02, z: zl - 1.6, yaw: Math.PI / 2 }, 2.6, 1.7, 4);                       // fighters and old Broadway, faded
  D.letterBoard(k, { x: barX + 1.4, z: zl - 0.02, yaw: 0 }, 0.9, 0.6, 1.9);
  // the floor: three small tables with odd chairs (1974: a hotel bar with tables, not a lounge), a jukebox, a coat rack
  k.at(0, () => {
    const tx0 = barX + 2.1, tx1 = u.w - PARTY - 1.75;
    const spots: [number, number][] = [[tx0, WALL_T + 2.6], [tx1, WALL_T + 4.6], [tx0 + 0.3, Math.min(zl - 2.4, WALL_T + 6.4)]];
    let tina: [number, number, number, number] | null = null;   // [score, x, z, yaw]
    for (const [q3, [tx, tz]] of spots.entries()) {
      if (tx1 - tx0 < 0.6 && tx === tx1) continue;
      const f = { x: tx, z: tz, yaw: k.wr.range(-0.2, 0.2) };
      P.table(k, f, 0.7, 0.7, tint(M.woodDark, '#4a3424'), 0.74, M.black); W.tableDressing(k, f, 0.7, 0.7, 0.74);
      G.bb(k, f, -0.06, 0.74, -0.06, 0.06, 0.765, 0.06, M.glass, 0.01);                                          // ashtray
      for (const a of [0, Math.PI / 2, Math.PI, -Math.PI / 2]) { if (k.wr.chance(0.25)) continue; const [cx, cz] = P.toWorld(f, Math.sin(a) * 0.55, -Math.cos(a) * 0.55); P.chair(k, { x: cx, z: cz, yaw: f.yaw + a + Math.PI + k.wr.range(-0.3, 0.3) }, M.woodDark, M.vinylBrown);
        const yaw = Math.atan2(tx - cx, tz - cz), seat = () => k.slot('public_guest_lobby', cx, 0, cz, yaw, { pose: 'sit', seat: 0.46, tag: 'drinking' });
        // Tina's chair (M6 o1): at the back table, the one whose sitter looks past the table at Rita and the stools; nobody else takes it
        if (q3 !== 2) { seat(); continue; }
        const rx = x0 + 0.9 - cx, rz = (bz0 + bz1) / 2 - cz, sc = (Math.sin(yaw) * rx + Math.cos(yaw) * rz) / Math.hypot(rx, rz);
        if (!tina || sc > tina[0]) { if (tina) k.slot('public_guest_lobby', tina[1], 0, tina[2], tina[3], { pose: 'sit', seat: 0.46, tag: 'drinking' }); tina = [sc, cx, cz, yaw]; } else seat(); }
    }
    if (tina) k.slot('tina_table', tina[1], 0, tina[2], tina[3], { pose: 'sit', seat: 0.46 });
    P.jukebox(k, { x: barX + 2.9, z: zl - 0.35, yaw: 0 });
    P.coatRack(k, u.door.t - 1.0, WALL_T + 0.45);
  });
  D.litter(k, x0 + 0.3, WALL_T + 0.3, u.w - PARTY - 0.3, zl - 0.3, 0, 22);
  k.marker('shop', barX + 1.0, 0, (bz0 + bz1) / 2, "Rita's lobby bar", { yaw: -Math.PI / 2, shop: 'shop.arden_lobby_bar' });   // facing the bar (-x)
  k.marker('wait', barX + 0.55, 0.76, bz0 + 1.15, 'bar stool');
  for (let z = bz0 + 0.4; z < bz1 - 0.2; z += 0.75) k.slot('public_bar', barX + 0.55, 0.76 - 0.47, z, -Math.PI / 2, { pose: 'sit', seat: 0.47, tag: 'drinking' });   // on a stool: the root raised so the seated hips land on the 0.76 m seat (feet on the rail)
  P.neonSign(k, x0 + 0.04, 2.6, (bz0 + bz1) / 2, 1.4, M.neonRed, 1, 'BAR', 1, true);
  k.artSlot('sign', x0 + 0.05, 3.1, (bz0 + bz1) / 2, 1.6, 0.35, 1, 0);
  // ------------------------------------------------ the desk behind a wire window, cubbies, the porter's stool
  const dx = u.w - PARTY - 0.05, dz0 = WALL_T + 1.5;
  // the counter stands 0.6 m off the cubby wall so the clerk has an aisle behind it (validator, NPC slots: he stood inside it)
  k.at(0, () => G.bb(k, { x: dx - 1.1, z: dz0 + 1.2, yaw: Math.PI / 2 }, -1.2, 0, -0.25, 1.2, 1.1, 0.25, tint(M.paneling, '#4a3424'), 0.02, { collide: 'cover' }));
  for (let z = dz0; z < dz0 + 2.4; z += 0.12) k.tube([dx - 1.1, 1.1, z], [dx - 1.1, 2.3, z], 0.004, M.steel, 4);   // wire window on the counter
  for (let q = 0; q < 24; q++) { const cz = dz0 + 0.1 + (q % 8) * 0.28, cy = 1.3 + Math.floor(q / 8) * 0.28; k.box(dx - 0.02, cy, cz, dx, cy + 0.24, cz + 0.24, tint(M.woodDark, '#3a2a1a'), { occlude: false }); }
  k.slot('staff_desk_clerk', dx - 0.5, 0, dz0 + 1.2, -Math.PI / 2, { prio: 1, tag: 'reading' });   // in the aisle behind the counter, facing the lobby
  k.slot('staff_bellhop', dx - 1.9, 0, dz0 + 2.9, Math.PI);   // waits by the end of the desk
  k.at(0, () => P.stool(k, u.door.t + 1.2, WALL_T + 0.8, tint(M.vinylBrown, '#4a3022'), 0.7));
  k.slot('staff_porter', u.door.t + 1.2, 0.7 - 0.47, WALL_T + 0.8, Math.PI, { pose: 'sit', seat: 0.47 });            // the porter's stool by the door
  k.marker('wait', u.door.t + 1.2, 0.7, WALL_T + 0.8, "porter's stool");
  k.at(0, () => G.wallPayphone(k, { x: dx, z: zl - 0.8, yaw: Math.PI / 2 }, 'Arden lobby payphone'));
  k.marker('spawn', u.door.t, 0, WALL_T + 1.4, 'Hotel Arden lobby');
  // ------------------------------------------------ photoreal pass step 2 (refs NARA 547376, 556440; LoC Margolies 1972)
  // local geometry only (no shared-stream rolls): every M6/M8 mark and the dressing above stay where they were
  { // the bar front: a tufted oxblood vinyl apron on the counter face, a varnished rail on the lobby edge, a brass foot rail on standoffs
    const fx = barX + 0.3, VIN = tint(M.vinylBrown, '#4a1a12'), BR = tint(M.chrome, '#a8844a');
    k.box(fx, 0.16, bz0 + 0.04, fx + 0.05, 1.04, bz1 - 0.04, VIN, { occlude: false });
    for (let z = bz0 + 0.3; z < bz1 - 0.2; z += 0.34) for (const y of [0.38, 0.7]) k.cyl(fx + 0.052, y, z + (y > 0.5 ? 0.17 : 0), 0.012, 0.006, tint(M.black, '#1a0a08'), 6);
    k.tube([fx + 0.03, 1.06, bz0 + 0.02], [fx + 0.03, 1.06, bz1 - 0.02], 0.035, tint(M.woodDark, '#4a2a16'), 10);
    k.tube([fx + 0.2, 0.2, bz0 + 0.1], [fx + 0.2, 0.2, bz1 - 0.1], 0.022, BR, 10);
    for (let z = bz0 + 0.3; z < bz1; z += 1.2) k.tube([fx + 0.05, 0.2, z], [fx + 0.2, 0.2, z], 0.012, BR, 6);
  }
  { // the back bar, crammed (ref 547376): two lit beer signs, a bar clock, a snack card, hand-lettered house cards
    const wx = x0 + 0.04;
    for (const [z, t] of [[bz0 + 0.55, 'SHUFFLER BEER'], [bz1 - 1.35, 'RHINEGILT · EXTRA DRY']] as [number, string][]) {
      k.box(wx - 0.02, 2.18, z - 0.4, wx + 0.06, 2.48, z + 0.4, tint(M.black, '#161410'), { occlude: false });
      k.artSlot('sign', wx + 0.062, 2.33, z, 0.76, 0.26, 1, 0, undefined, undefined, 'int.arden.litsign_amber'); const a = k.art[k.art.length - 1]; if (a) a.text = t;
      k.light(wx + 0.5, 2.2, z, P.TUNGSTEN, 0.7, 'bulb', undefined, undefined, true);
    }
    k.cyl(wx + 0.02, 2.72, (bz0 + bz1) / 2 - 1.4, 0.17, 0.04, tint(M.black, '#1a1a1a'), 20); 
    k.artSlot('sign', wx + 0.065, 2.72, (bz0 + bz1) / 2 - 1.4, 0.3, 0.3, 1, 0, undefined, undefined, 'int.arden.clock'); { const a = k.art[k.art.length - 1]; if (a) a.text = '11:20'; }
    const cards: [number, number, string][] = [[bz0 + 1.25, 1.95, 'NO CREDIT|NO CHECKS'], [bz0 + 1.6, 2.05, 'HAPPY HOUR|4 - 6|DRAFT 25c'], [(bz0 + bz1) / 2 + 0.5, 1.98, 'NO MINORS|PROOF OF AGE'], [bz1 - 0.6, 1.92, 'IF YOU DRINK|DON\'T DRIVE|- RITA']];
    void cards;   // v3: the house cards moved to the shelf edge below
    k.artSlot('poster', wx + 0.065, 2.0, (bz0 + bz1) / 2 - 0.6, 0.28, 0.4, 1, 0, undefined, undefined, 'int.arden.poster_faded'); { const a = k.art[k.art.length - 1]; if (a) a.text = 'CORN RUBBLE|Fresh at the bar|sun'; }
  }
  { // the desk (ref LoC Margolies 1972): a gooseneck lamp throwing a hot pool on the counter, mail and keys in the cubbies,
    // a bell, the register open, a house-rule card taped to the wire
    const cxL = dx - 1.27, cz = dz0 + 0.45, BRZ = tint(M.chrome, '#7a6038');
    k.cyl(cxL, 1.1, cz, 0.07, 0.02, BRZ, 12); k.tube([cxL, 1.12, cz], [cxL - 0.02, 1.42, cz + 0.06], 0.008, BRZ, 6); k.tube([cxL - 0.02, 1.42, cz + 0.06], [cxL - 0.08, 1.46, cz + 0.22], 0.008, BRZ, 6);
    k.cyl(cxL - 0.09, 1.38, cz + 0.25, 0.08, 0.09, tint(M.enamelWhite, '#2a4a3a'), 12, { r1: 0.03 }); k.cyl(cxL - 0.09, 1.379, cz + 0.25, 0.07, 0.004, tint(M.bulb, '#ffe0a8', { e: 1.6 }), 12);
    k.light(cxL - 0.09, 1.34, cz + 0.25, P.TUNGSTEN, 5.2, 'shade', undefined, 3, true); k.light(cxL - 0.3, 1.3, cz + 0.6, P.TUNGSTEN, 1.2, 'bulb', undefined, undefined, true);
    k.cyl(cxL + 0.02, 1.1, dz0 + 1.9, 0.05, 0.012, tint(M.black, '#181410'), 14); k.cyl(cxL + 0.02, 1.112, dz0 + 1.9, 0.044, 0.032, tint(M.chrome, '#c8b890'), 14, { r1: 0.012 });
    k.box(cxL - 0.05, 1.1, dz0 + 1.0, cxL + 0.2, 1.108, dz0 + 1.45, tint(M.paper, '#3a1a12'), { occlude: false });
    k.artSlot('notice', cxL + 0.075, 1.1085, dz0 + 1.22, 0.22, 0.4, 0, 0, undefined, undefined, 'int.arden.notice', { yaw: -Math.PI / 2 }); { const a = k.art[k.art.length - 1]; if (a) a.text = 'GUESTS|201 MORENO|305 KANE  PD|410 SHAW|512 DIAZ  PD|618 COLE'; }
    k.artSlot('notice', dx - 1.112, 1.75, dz0 + 1.8, 0.22, 0.28, -1, 0, undefined, undefined, 'int.arden.notice'); { const a = k.art[k.art.length - 1]; if (a) a.text = 'NO VISITORS|AFTER|MIDNIGHT|NO REFUNDS'; }
    for (let q = 0; q < 24; q++) {
      const h = Math.sin(q * 41.7) * 43758.5453, v = h - Math.floor(h); if (v > 0.55) continue;
      const cz2 = dz0 + 0.1 + (q % 8) * 0.28, cy = 1.3 + Math.floor(q / 8) * 0.28;
      if (v < 0.3) k.box(dx - 0.05, cy + 0.01, cz2 + 0.03, dx - 0.025, cy + 0.12 + v * 0.2, cz2 + 0.2, tint(M.paper, ['#e0d8c4', '#d0c4a8', '#c8d0d4'][q % 3]), { occlude: false });   // letters standing in the slot
      else { k.cyl(dx - 0.04, cy + 0.12, cz2 + 0.12, 0.006, 0.08, BRZ, 4); k.box(dx - 0.045, cy + 0.05, cz2 + 0.08, dx - 0.035, cy + 0.12, cz2 + 0.16, tint(M.paper, '#b03020'), { occlude: false }); }   // a key on its fob
    }
  }
  { // v4 stools (oversight v3: "ladybugs"): a flat 7 cm cushion (top 0.775, over the kit seat and its tape) in cracked oxblood vinyl (the leather_worn scan on Ultra) with
    // a rolled welt, a sat-in dip in the middle, no buttons, over a chrome skirt band, on the kit's chrome pedestal
    const CH = M.chrome, VIN = tint(M.vinylBrown, '#5a1814'), WELT = tint(M.vinylBrown, '#3e100c'), DIP = tint(M.vinylBrown, '#4a1410');
    for (let z = bz0 + 0.4; z < bz1 - 0.2; z += 0.75) {
      const x = barX + 0.55;
      k.cyl(x, 0.672, z, 0.198, 0.028, CH, 20);
      k.cyl(x, 0.705, z, 0.2, 0.07, VIN, 22);
      k.cyl(x, 0.752, z, 0.205, 0.024, WELT, 22, { r1: 0.198 });               // the rolled welt at the rim
      k.cyl(x + 0.01, 0.7755, z, 0.12, 0.001, DIP, 16);                         // the sat-in dip, darker and duller
    }
  }
  { // step 3: the residents' wall over the sofa (ref LoC Margolies 1972's notice board): a tack board crowded with notices,
    // a 1974 calendar, a faded card for the fights; a cast-iron radiator under the street window
    const wx = u.w - PARTY - 0.012, zc = Math.min(zl - 2.6, dz0 + 4.4);
    k.box(wx - 0.02, 1.35, zc - 0.75, wx, 2.2, zc + 0.75, tint(M.fabricBrown, '#6a4a30'), { occlude: false });
    const notes: [number, number, number, number, string][] = [[-0.55, 2.0, 0.18, 0.22, 'ROOM 4 RENT|WEEKLY|SEE DESK'], [-0.28, 1.95, 0.2, 0.16, 'LOST|WATCH|REWARD'], [0.0, 2.02, 0.22, 0.17, 'NO COOKING|IN ROOMS'], [0.27, 1.97, 0.16, 0.22, 'TV REPAIR|RM 412'], [0.55, 2.0, 0.18, 0.2, 'MOVING|SALE|SAT'],
      [-0.48, 1.6, 0.2, 0.25, 'DAY WORK|6 AM|PIER 84'], [0.48, 1.62, 0.2, 0.16, 'RIDE TO|ALBANY'], [-0.15, 1.55, 0.18, 0.2, 'BINGO|HOLY CROSS|FRI']];
    for (const [dz, y, w, h, t] of notes) { k.artSlot('notice', wx - 0.021, y, zc + dz, w, h, -1, 0, undefined, undefined, 'int.arden.notice'); const a = k.art[k.art.length - 1]; if (a) a.text = t; }
    k.artSlot('notice', wx - 0.022, 1.68, zc + 0.15, 0.26, 0.34, -1, 0, undefined, undefined, 'int.arden.notice'); { const a = k.art[k.art.length - 1]; if (a) a.text = 'OCTOBER 1974|S M T W T F S|1 2 3 4 5|6 7 8 9 10 11 12|13 14 15 16 17 18 19'; }
    k.artSlot('poster', wx - 0.012, 1.8, zc - 1.2, 0.42, 0.6, -1, 0, undefined, undefined, 'int.arden.poster_faded'); { const a = k.art[k.art.length - 1]; if (a) a.text = 'GAMBLES|Nobody bets bigger|sun'; }
  }
  { // v3: the house cards taped to the top shelf's front edge so they hang over the bottles (they read now)
    const sx = x0 + 0.48;
    for (const [z, t] of [[bz0 + 0.9, 'NO CREDIT|NO CHECKS'], [bz0 + 1.7, 'HAPPY HOUR|4 - 6|DRAFT 25c'], [(bz0 + bz1) / 2 + 0.3, 'NO MINORS|PROOF OF AGE'], [bz1 - 0.6, 'IF YOU DRINK|DON\'T DRIVE|- RITA']] as [number, string][]) {
      k.artSlot('notice', sx, 1.71, z, 0.17, 0.15, 1, 0, undefined, undefined, 'int.arden.notice'); const a = k.art[k.art.length - 1]; if (a) a.text = t; }
  }
  { // v3 bar-side dressing past the phone booth: a cast-iron radiator under a 1974 calendar and a fight card, a dented bin
    const z = Math.min(zl - 1.0, bz1 + 2.8);
    k.at(0, () => P.radiator(k, { x: x0 + 0.17, z, yaw: -Math.PI / 2 }, 1.0));
    k.box(x0 + 0.01, 1.35, z - 0.23, x0 + 0.03, 1.4, z + 0.23, tint(M.woodDark, '#3a2416'), { occlude: false });
    k.artSlot('notice', x0 + 0.032, 1.65, z, 0.3, 0.42, 1, 0, undefined, undefined, 'int.arden.notice'); { const a = k.art[k.art.length - 1]; if (a) a.text = 'NOVEMBER 1974|S M T W T F S|1 2|3 4 5 6 7 8 9|10 11 12 13 14 15 16'; }
    k.artSlot('poster', x0 + 0.032, 1.75, z - 0.75, 0.4, 0.58, 1, 0, undefined, undefined, 'int.arden.poster_faded'); { const a = k.art[k.art.length - 1]; if (a) a.text = 'SHUFFLER BEER|For when you\'re having more than you should|bottle'; }
    k.cyl(x0 + 0.35, 0, z + 0.85, 0.2, 0.55, tint(M.steel, '#4a4a40'), 14, { collide: true, r1: 0.22 });
  }
  // v3 maroon cast (refs 547376/547794): low, dim warm-red fills where the oxblood walls and floor would bounce the lamps,
  // and a fill on the desk front so its silhouette reads outside the lamp pool (stable: no shared-stream rolls)
  for (const [lx, lz] of [[(x0 + u.w) / 2, WALL_T + 3.0], [(x0 + u.w) / 2, zl - 3.0], [barX + 1.2, (bz0 + bz1) / 2]] as [number, number][]) k.light(lx, 0.6, lz, P.TUNGSTEN, 0.75, 'bulb', undefined, undefined, true);
  k.light(dx - 2.3, 1.2, dz0 + 1.2, P.TUNGSTEN, 0.7, 'bulb', undefined, undefined, true);
  { // v4 (oversight: "things in front"): on the bartender's side of the bar top, a pyramid of glasses upside down on a mat,
    // a jar of pickled eggs, a cigar box; a snack clip strip hung at the bar end
    const bx = barX - 0.18, GL = tint(M.glass, '#c8d0c8');
    k.box(bx - 0.14, 1.05, bz0 + 2.2, bx + 0.14, 1.056, bz0 + 2.75, tint(M.black, '#1a1a16'), { occlude: false });
    for (let row = 0; row < 3; row++) for (let q = 0; q < 3 - row; q++) k.cyl(bx, 1.056 + row * 0.095, bz0 + 2.31 + q * 0.085 + row * 0.042, 0.036, 0.095, GL, 14, { r1: 0.03, glass: true });
    k.cyl(bx, 1.05, bz0 + 0.55, 0.09, 0.26, tint(M.glass, '#c8c4a0'), 14); k.cyl(bx, 1.31, bz0 + 0.55, 0.095, 0.03, tint(M.chrome, '#b8b098'), 14);
    for (let q = 0; q < 6; q++) k.cyl(bx + Math.cos(q * 1.1) * 0.045, 1.07 + (q % 3) * 0.06, bz0 + 0.55 + Math.sin(q * 1.1) * 0.045, 0.026, 0.05, tint(M.enamelWhite, '#e8e0c8'), 8);   // the eggs in their brine
    G.bb(k, { x: bx, z: bz0 + 1.25, yaw: 0.2 }, -0.11, 1.05, -0.08, 0.11, 1.11, 0.08, tint(M.wood, '#8a5a2a'), 0.006);
    k.box(bx - 0.105, 1.111, bz0 + 1.18, bx + 0.105, 1.112, bz0 + 1.32, tint(M.paper, '#c83a20'), { occlude: false });   // its paper label
    const sz = bz1 + 0.05;
    k.box(x0 + 0.04, 1.15, sz - 0.03, x0 + 0.05, 1.95, sz + 0.03, tint(M.chrome, '#9a9a90'), { occlude: false });
    for (let q = 0; q < 5; q++) k.box(x0 + 0.05, 1.2 + q * 0.15, sz - 0.07, x0 + 0.08, 1.33 + q * 0.15, sz + 0.07, tint(M.paper, ['#d8a020', '#c83020', '#2a6a3a', '#d8a020', '#3a4a8a'][q]), { occlude: false });
  }
  { // v4 (oversight: "no bare planes"): the back wall gets the same dark wainscot as a hotel lobby would carry, chair rail and skirting
    const W2 = tint(M.woodDark, '#3a2014'), R2 = tint(M.woodDark, '#2a170e');
    for (const [xa, xb] of [[x0 + 2.0, L.x0 - 0.05]] as [number, number][]) if (xb - xa > 0.4) {
      k.box(xa, 0.14, zl - 0.02, xb, 1.0, zl, W2, { occlude: false }); k.box(xa, 0, zl - 0.03, xb, 0.15, zl, R2, { occlude: false }); k.box(xa, 1.0, zl - 0.045, xb, 1.06, zl, R2, { occlude: false });
    }
  }
  // what the drinkers have in front of them: a highball, a beer in its glass with the bottle beside it, a shot, each on a coaster
  if (!k.low) { let q = 0; for (let z = bz0 + 0.4; z < bz1 - 0.2; z += 0.75, q++) { const x = barX + 0.06, zz = z + 0.1 - (q % 2) * 0.17, y = 1.05, GL = tint(M.glass, '#dfe8e4'), BEER = tint(M.vinylBrown, '#c98a2c', { p: 0 }), RYE = tint(M.vinylBrown, '#8a4a16', { p: 0 });
      k.cyl(x, y, zz, 0.047, 0.002, tint(M.paper, q % 2 ? '#b9a27a' : '#8e3b2c'), 16);
      if (q % 3 === 1) { k.cyl(x, y + 0.002, zz, 0.03, 0.15, GL, 14, { glass: true, r1: 0.036 }); k.cyl(x, y + 0.006, zz, 0.0275, 0.1, BEER, 14, { r1: 0.031 }); k.cyl(x, y + 0.106, zz, 0.031, 0.014, tint(M.enamelWhite, '#e9dfc6'), 14); D.bottle(k, x - 0.1, y, zz + 0.09, 0.23, 0.03, tint(M.glass, '#5a3416')); }
      else if (q % 3 === 0) { k.cyl(x, y + 0.002, zz, 0.031, 0.125, GL, 14, { glass: true, r1: 0.034 }); k.cyl(x, y + 0.006, zz, 0.0285, 0.075, RYE, 14, { r1: 0.03 }); for (let c = 0; c < 2; c++) k.obox(x + (c ? 0.009 : -0.01), y + 0.086, zz + (c ? 0.008 : -0.006), 0.0105, 0.0105, 0.0105, c + 0.4, tint(M.glass, '#dfe6e6'), { occlude: false }); k.tube([x + 0.02, y + 0.02, zz], [x - 0.024, y + 0.17, zz + 0.01], 0.0022, tint(M.enamelWhite, '#c8463a'), 5); }
      else { k.cyl(x, y + 0.002, zz, 0.021, 0.062, GL, 12, { glass: true, r1: 0.026 }); k.cyl(x, y + 0.008, zz, 0.0185, 0.034, RYE, 12, { r1: 0.021 }); } } }
  // the way everybody walks (door to the bar, along the stools, back to the stair door), and what was spilled at the bar
  if (!k.low) { wornLane(k, u.door.t, WALL_T + 0.6, barX + 1.35, bz0 + 1.6, 0.9, 0.002, [0.34, 0.27, 0.22]); wornLane(k, barX + 1.3, bz0 + 0.3, barX + 1.3, bz1 + 0.9, 0.95, 0.002, [0.34, 0.27, 0.22]); wornLane(k, barX + 1.5, bz1 + 0.4, L.x0 + 0.4, zl - 0.5, 0.8, 0.002, [0.34, 0.27, 0.22]);
    for (const [px, pz, R] of [[barX + 0.92, bz0 + 1.75, 0.13], [barX + 1.02, bz1 - 0.9, 0.17]]) k.quad([px - R, 0.004, pz - R], [2 * R, 0, 0], [0, 0, 2 * R], [0, 1, 0], { c: [1, 1, 1], pat: Pat.Puddle, p: R, wear: 0 } as Mat, { glass: true, tess: 99, uv0: [-R, -R] }); }
  // a wooden bead down the back corners (daylight leaked through the seam), and two shaded bracket lamps either side of the jukebox
  for (const cx of [u.w - PARTY - 0.012, x0 + 0.012]) k.box(cx - 0.014, 0, zl - 0.026, cx + 0.014, H, zl + 0.004, tint(M.woodDark, '#2a170e'), { occlude: false });
  if (!k.low) for (const lx of [barX + 2.0, barX + 3.8]) { const BR = tint(M.chrome, '#8a6f42'), lz = zl - 0.15; k.tube([lx, 1.72, zl - 0.022], [lx, 1.72, zl - 0.004], 0.045, BR, 14); k.tube([lx, 1.72, zl - 0.02], [lx, 1.7, lz], 0.008, BR, 7); k.tube([lx, 1.69, lz], [lx, 1.79, lz], 0.01, BR, 7); lampShade(k, lx, 1.77, lz, 0.095, 0.14, 0.75, 1.5); }
  shadeArtCards(k, artStart, [x0 - 0.5, -0.5, WALL_T - 0.5, u.w - PARTY + 0.5, H + 0.5, zl + 0.5]);
  // v3 (oversight: "flat brown"): the lobby pendants throw cone pools (a dim bulb term + a 'shade' pool), the bar back spills warm,
  // and the corners fall away
  for (const z of [WALL_T + 1.5, (WALL_T + zl) / 2 + 1, zl - 1.2]) { P.pendant(k, (x0 + u.w) / 2, z, H, 0.9, 0.8, M.enamelCream); k.light((x0 + u.w) / 2, H - 1.0, z, P.TUNGSTEN, 4.4, 'shade'); }
  k.light(x0 + 0.5, 1.5, (bz0 + bz1) / 2, P.TUNGSTEN, 1.5, 'neon');   // the bar back's warm spill (bottles, the mirror)
  for (const z of [bz0 + 1.0, bz1 - 1.0]) { P.pendant(k, barX + 0.2, z, H, 1.2, 0.6, tint(M.enamelGreen, '#3a5a3a')); k.light(barX + 0.2, H - 1.4, z, P.TUNGSTEN, 2.9, 'shade'); }
  // what spills from under those shades onto whoever tends the bar: from the front, a little to one side (Rita's face was black against the lit bottles, M13)
  for (const z of [(bz0 + bz1) / 2 + 0.55, (bz0 + bz1) / 2 + 2.2]) k.light(barX + 0.45, 2.0, z, P.TUNGSTEN, 1.5, 'bulb', undefined, undefined, true);
  // photoreal pass (ref NARA 547376): two bare fluorescent tubes on the ceiling over the back bar, greenish, the bottles and
  // the bartender's side lit flat and hard; stable lights (no shared-stream rolls, so the M6/M8 dressing stays put)
  for (const z of [bz0 + 1.3, bz1 - 1.3]) {
    k.box(x0 + 0.55, H - 0.06, z - 0.62, x0 + 0.75, H, z + 0.62, tint(M.enamelWhite, '#b8b4a4'), { occlude: false });
    for (const dx of [-0.05, 0.05]) k.box(x0 + 0.65 + dx - 0.02, H - 0.1, z - 0.58, x0 + 0.65 + dx + 0.02, H - 0.06, z + 0.58, M.tube, { occlude: false });
    k.light(x0 + 0.65, H - 0.2, z, [0.66, 1.0, 0.7], 1.8, 'tube', undefined, undefined, true);   // distinctly green against the amber pendants (oversight)
  } // green shades over the bar, pooling on the bar top
  // ------------------------------------------------ art pass v2 (9 Dec, GTA VI / RDR2 saloon bar): the bar's brass foot rail and
  // leather bead, a ceiling fan over the tables, water stains on the tin, peeling paper, a sagging sofa and a tired plant
  {
    const BRASS = tint(M.chrome, '#a8884a'), H0 = 1.05;
    k.tube([barX + 0.2, 0.2, bz0 + 0.15], [barX + 0.2, 0.2, bz1 - 0.15], 0.025, BRASS, k.low ? 6 : 10);
    for (let z = bz0 + 0.3; z < bz1 - 0.1; z += 1.1) { k.tube([barX + 0.2, 0.2, z], [barX + 0.005, 0.2, z], 0.012, BRASS, 5); k.tube([barX + 0.2, 0.2, z], [barX + 0.2, 0.0, z], 0.012, BRASS, 5); }
    k.tube([barX + 0.2, H0 + 0.01, bz0], [barX + 0.2, H0 + 0.01, bz1], 0.03, tint(M.vinylBrown, '#3a2214'), k.low ? 6 : 10);   // the leather armrest bead
    // a ceiling fan over the tables
    const fx = (barX + 2.1 + u.w - PARTY - 1.75) / 2, fz = WALL_T + 4.4;
    k.tube([fx, H, fz], [fx, H - 0.5, fz], 0.015, tint(M.chrome, '#5a4a32'), 6); k.cyl(fx, H - 0.62, fz, 0.1, 0.12, tint(M.chrome, '#5a4a32'), 12);
    for (let q = 0; q < 4; q++) { const a2 = q * Math.PI / 2 + 0.3; k.obox(fx + Math.cos(a2) * 0.42, H - 0.58, fz - Math.sin(a2) * 0.42, 0.34, 0.006, 0.07, a2, tint(M.wood, '#5a3a22')); }
    // water stains on the tin and peeling paper on the side walls
    for (let q = 0; q < 6; q++) k.cyl(x0 + 1 + k.wr.range(0, u.w - 3), H - 0.004, WALL_T + 1 + k.wr.range(0, zl - WALL_T - 2), k.wr.range(0.25, 0.7), 0.002, tint(M.plasterCream, '#8a7650'), 12);
    for (let q = 0; q < 5; q++) { const z = WALL_T + 1.5 + q * 1.6, y = k.wr.range(1.4, 2.8), w = k.wr.range(0.25, 0.6), xw = u.w - PARTY - 0.004; if (z > dz0 - 0.3 && z < dz0 + 2.7) continue; k.box(xw - 0.004, y, z, xw, y + w * 0.8, z + w, CLEAN, { occlude: false }); k.obox(xw - 0.03, y + w * 0.8, z + w * 0.5, 0.025, 0.004, w * 0.45, 0, tint(M.wallpaper, '#7a5a3a')); }
    // a sagging tufted sofa against the desk wall, a tired plant beside it
    k.at(0, () => { DM.floorLamp(k, u.w - PARTY - 0.4, Math.min(zl - 2.6, dz0 + 4.4) - 1.25, 0, undefined, 1.5); CV.chesterfield(k, { x: u.w - PARTY - 0.48, z: Math.min(zl - 2.6, dz0 + 4.4), yaw: Math.PI / 2 }, 1.8, tint(M.vinylBrown, '#5a3a2a')); CV.pottedPalm(k, u.w - PARTY - 0.45, Math.min(zl - 1.3, dz0 + 5.8), tint(M.enamelWhite, '#a89878'), 1.2); });
  }
  // ------------------------------------------------ hotel stair (upper floors locked)
  stairTower(c, L, lobby, [], WALLPAPER);   // v4: the lobby face in the same oxblood paper, not the kit's marble
  // ------------------------------------------------ service corridor -> back stairs down -> boiler room
  const sx0 = x0 + 0.3, sx1 = x0 + 2.6, sz0 = zl, sz1 = Math.min(L.ze, zl + 4.2);
  const svc = k.cell('arden_service', [sx0, 0, sz0, sx1, H, sz1], 0); k.unitOf(svc, 'interior.arden_back_stairs');
  k.portalRect(lobby, svc, x0 + 1.0, zl, x0 + 1.9, zl, 0, 2.05);
  k.door(`${u.id}:service`, x0 + 1.0, 0, zl + 0.05, 0.9, 2.05, 0, 1, { cellA: lobby, cellB: svc, mat: tint(M.paintBrown, '#3a2a1a'), locked: false });
  k.room(sx0, sz0, sx1, sz1, 0, H, { floor: M.concrete, wall: tint(M.paintGrey, '#7a766a'), ceiling: M.ceilingPlaster }, { x1: [{ s0: 0.3, s1: 1.1, y0: 0, y1: 2.05 }], x0: [{ s0: sz1 - (sz0 + 2.5), s1: sz1 - (sz0 + 1.0), y0: 0, y1: 2.2 }], z0: [{ s0: x0 + 1.0 - sx0, s1: x0 + 1.9 - sx0, y0: 0, y1: 2.05 }] /* its own side of the lobby's back wall: without it one looked through into nothing */ });   // the boiler room's doorway (it was walled shut on this side); the trunk room's opening
  P.bareBulb(k, (sx0 + sx1) / 2, sz0 + 0.8, H, 1.5);
  k.marker('service', (sx0 + sx1) / 2, 0, sz0 + 0.6, 'door to the lobby bar (staff)');
  k.slot('marcus_service_door', x0 + 2.25, 0, zl - 0.5, Math.PI);   // M6: beside the door, his back to the wall; scenes only
  // the back stairs: a service flight up along the corridor's far wall to a locked landing door (the hotel floors)
  k.use(svc);
  // its foot stood 10 cm of play from the door's wall and its rail 8 cm from the trunk room's opening, for a player 0.64 m wide (M23 o2)
  const stW = 0.85, foot = 1.5, flightL = Math.min(sz1 - sz0 - foot - 0.2, 3.4), rise = Math.min(H - 0.3, flightL * 0.68);
  k.stair(sx1 - 0.05 /* the flight's right-hand edge: it stood half beside its landing */, sz0 + foot, 0, 1, stW, 0, rise, M.concrete, { run: 0.26, rail: 'left', railMat: M.steel });
  k.box(sx1 - stW - 0.05, rise - 0.15, sz0 + foot + flightL, sx1 - 0.05, rise, sz1, M.concrete, { collide: true });
  k.door(`${u.id}:back_stairs_up`, sx1 - stW - 0.05, rise, sz1 - 0.05, stW, 2.05, 0, 1, { locked: true, cellA: svc, cellB: -1, mat: tint(M.steel, '#5a5a52'), key: 'key.arden.back' });
  k.marker('hide', sx0 + 0.4, 0, sz1 - 0.5, 'under the back stairs');
  trunkRoom(k, svc, sx0, sz0, H);
  // boiler room at grade behind the corridor (door in the corridor's x1 wall)
  const bx0 = sx1 + 0.12, bx1 = Math.max(bx0 + 2.6, L.x0 - 0.25), rz0 = sz0, rz1 = sz1;
  const boil = k.cell('arden_boiler', [bx0, 0, rz0, bx1, H, rz1], 0); k.unitOf(boil, 'interior.arden_back_stairs');
  k.portalRect(svc, boil, sx1, sz0 + 0.3, sx1, sz0 + 1.1, 0, 2.05);
  k.door(`${u.id}:boiler`, sx1 + 0.05, 0, sz0 + 0.3, 0.8, 2.05, -Math.PI / 2, 1, { cellA: svc, cellB: boil, mat: tint(M.steel, '#4a4a44') });
  k.room(bx0, rz0, bx1, rz1, 0, H, { floor: M.concrete, wall: tint(M.brickPainted, '#8a7a62'), ceiling: tint(M.concrete, '#5a5650') }, { x0: [{ s0: (rz1 - rz0) - 1.1, s1: (rz1 - rz0) - 0.3, y0: 0, y1: 2.05 }] });
  // boiler: riveted fire-tube boiler along z (dressing kit), coal bunker with the street chute, the bench in a work-light
  // pool; the cash box sits on the shelf under the bench, in shadow (findable, not lit)
  const bcx = (bx0 + bx1) / 2 + 0.25, bL = Math.min(2.4, rz1 - rz0 - 1.6), bcz = (rz0 + rz1) / 2 + 0.2;
  D.boiler(k, { x: bcx, z: bcz, yaw: -Math.PI / 2 }, bL, 0.62, 0);
  D.coalBunker(k, { x: bx1 - 0.15, z: rz1 - 1.25, yaw: Math.PI }, 1.0, 1.1);
  // (the bench stands past the door: until 30 Dec it stood across the doorway)
  k.at(0, () => {
    G.bb(k, { x: bx0 + 0.45, z: rz0 + 2.55, yaw: Math.PI / 2 }, -0.7, 0.85, -0.3, 0.7, 0.9, 0.3, M.woodDark, 0.01, { collide: 'cover' });
    G.bb(k, { x: bx0 + 0.45, z: rz0 + 2.55, yaw: Math.PI / 2 }, -0.65, 0.3, -0.28, 0.65, 0.33, 0.28, M.woodDark, 0.006);      // the shelf below
    for (const [lx, lz] of [[-0.66, -0.26], [0.66, -0.26], [-0.66, 0.26], [0.66, 0.26]]) { const [wx, wz] = P.toWorld({ x: bx0 + 0.45, z: rz0 + 2.55, yaw: Math.PI / 2 }, lx, lz); k.box(wx - 0.03, 0, wz - 0.03, wx + 0.03, 0.85, wz + 0.03, M.woodDark, { occlude: false }); }   // the bench's legs (it stood on nothing)
    P.chair(k, { x: bx0 + 0.45, z: rz0 + 1.5, yaw: Math.PI });   // at the bench's end
    D.paperStacks(k, bx0 + 0.45, 0.9, rz0 + 2.9, 2);
  });
  k.box(bx0 + 0.3, 0.33, rz0 + 1.95, bx0 + 0.6, 0.48, rz0 + 2.3, tint(M.steel, '#3a4a3a'), { occlude: false });               // the cash box
  FS.fsIOUs(k, bx0 + 0.45, 0.48, rz0 + 2.1);   // foreshadow: the rubber-banded IOUs in the cash box
  k.marker('stash', bx0 + 0.45, 0.4, rz0 + 2.1, 'club cash box under the bench (Marcus keeps it here)');
  k.slot('marcus', bx0 + 0.45, 0, rz0 + 1.5, 0, { pose: 'sit', seat: 0.46 });
  k.marker('hide', bx1 - 0.6, 0, rz1 - 1.9, 'behind the coal bunker');
  D.workLight(k, bx0 + 0.6, rz0 + 2.2, H, 1.6, 2.0);
  P.bareBulb(k, bcx + 0.4, bcz - bL / 2 - 0.3, H, 0.7); // a dim caged bulb over the gauge end: the boiler reads, the bench corner stays in shadow
  D.litter(k, bx0 + 0.2, rz0 + 0.2, bx1 - 0.2, rz1 - 0.2, 0, 14);
  k.use(lobby);
}

/**
 * The old coal door (M11: where the club's money sits). Low, cast iron, two leaves in a riveted frame under a brick arch,
 * painted over with the wall more than once and rusted through the paint; the hasp is wired. Set in the wall at z = z0, facing +z.
 */
function coalDoor(k: Kit, cx: number, z0: number) {
  const IRON = tint(M.steel, '#3e342c', { wear: 1 }), RUST = tint(M.steel, '#96522a', { wear: 1 }), OLD = tint(M.paintGrey, '#8b8c70', { wear: 1 }), BR = tint(M.brick, '#7a4a3a', { wear: 1 });
  const W = 0.41, Y0 = 0.16, Y1 = 0.94, zf = z0 + 0.004, face = zf + 0.05;
  k.box(cx - W - 0.16, 0, z0, cx + W + 0.16, Y0 - 0.03, z0 + 0.1, tint(M.concrete, '#6a655a'), { collide: 'cover' });                         // the stone sill it stands on
  for (const e of [-1, 1]) for (let y = Y0 - 0.03, q = 0; y < Y1; y += 0.076, q++) k.box(cx + e * (W + 0.13) - (q % 2 ? 0.075 : 0.055), y, zf, cx + e * (W + 0.13) + (q % 2 ? 0.055 : 0.075), y + 0.066, zf + 0.022, BR, { occlude: false });   // toothed brick jambs
  for (let q = -6; q <= 6; q++) { const a = q * 0.085, r = 1.1, y = Y1 + 0.13 - r + Math.cos(a) * r; k.obox(cx + Math.sin(a) * r * 0.98, y, zf + 0.013, 0.034, 0.085, 0.013, 0, BR, { occlude: false }); }   // a flat arch of bricks on end
  k.box(cx - W - 0.05, Y0 - 0.03, zf, cx + W + 0.05, Y0 + 0.03, face + 0.01, IRON, { occlude: false }); k.box(cx - W - 0.05, Y1 - 0.02, zf, cx + W + 0.05, Y1 + 0.04, face + 0.01, IRON, { occlude: false });
  for (const e of [-1, 1]) k.box(cx + e * (W + 0.02) - 0.03, Y0, zf, cx + e * (W + 0.02) + 0.03, Y1, face + 0.01, IRON, { occlude: false });
  k.box(cx - W, Y0, zf, cx + W, Y1, zf + 0.006, M.black, { occlude: false });                                                         // the dark behind the crack
  for (const e of [-1, 1]) { const a = cx + e * 0.006, b = cx + e * (W - 0.012);
    k.box(Math.min(a, b), Y0 + 0.034, zf, Math.max(a, b), Y1 - 0.024, face - 0.012, OLD, { occlude: false });                                 // the leaf
    for (const y of [Y0 + 0.17, Y1 - 0.18]) { k.box(Math.min(cx + e * 0.07, b), y - 0.022, face - 0.012, Math.max(cx + e * 0.07, b), y + 0.022, face - 0.003, RUST, { occlude: false }); k.cyl(cx + e * (W - 0.004), y - 0.045, face + 0.008, 0.014, 0.09, IRON, 8); for (const t of [0.12, 0.22, 0.32]) k.bbox(cx + e * t, y, face, 0.009, 0.009, 0.006, 0, IRON, 0.005); }   // strap hinges
    for (const t of [0.05, 0.36]) k.box(cx + e * t - 0.012, Y0 + 0.04, face - 0.012, cx + e * t + 0.012, Y1 - 0.03, face - 0.006, OLD, { occlude: false }); }
  for (const [x, y] of [[-W - 0.02, 0.3], [-W - 0.02, 0.55], [-W - 0.02, 0.8], [W + 0.02, 0.3], [W + 0.02, 0.55], [W + 0.02, 0.8], [-0.25, Y1 + 0.01], [0, Y1 + 0.01], [0.25, Y1 + 0.01], [-0.25, Y0], [0, Y0], [0.25, Y0]]) k.bbox(cx + x, y, face + 0.013, 0.012, 0.012, 0.007, 0, RUST, 0.006);   // rivets
  k.box(cx - 0.09, 0.545, face - 0.004, cx + 0.1, 0.575, face + 0.006, IRON, { occlude: false }); k.tube([cx + 0.03, 0.53, face + 0.012], [cx + 0.03, 0.59, face + 0.012], 0.011, IRON, 6); k.tube([cx + 0.03, 0.59, face + 0.014], [cx + 0.055, 0.5, face + 0.016], 0.003, RUST, 4);   // the hasp, its staple and a twist of wire
  const flake: [number, number, number, number][] = [[-0.28, 0.24, 0.09, 0.05], [0.27, 0.27, 0.1, 0.07], [-0.12, 0.4, 0.05, 0.08], [0.2, 0.66, 0.07, 0.05], [-0.3, 0.68, 0.05, 0.07]];
  for (const [x, y, rx, ry] of flake) k.wallBlob(face - 0.0105, 1, cx + x, y, rx, ry, RUST, 0.45, 12, undefined, 'z');                               // rust through the paint
  k.marker('prop', cx, 0, z0 + 0.45, 'old coal door (painted shut)', { yaw: Math.PI });
}

/**
 * The trunk room off the foot of the back stairs: where a residential hotel keeps what its guests left behind, and the linen.
 * The back stairs scenes (M11, M23, the side pieces) play here: the middle is clear, three metres across, with three places to
 * stand. Its rolls are its own, so nothing built after it moves.
 */
function trunkRoom(k: Kit, svc: number, sx0: number, sz0: number, H: number) {
  const a = k.rng as unknown as { s: number }, b = k.wr as unknown as { s: number }, keep = [a.s, b.s], pv = k.cur;
  const x1 = sx0 - 0.12, x0 = x1 - 4.1, z0 = sz0 + 0.05, z1 = sz0 + 3.45, d0 = sz0 + 1.0, d1 = sz0 + 2.5, WALL = tint(M.plasterGreen, '#8f927c', { wear: 0.95 });
  const cell = k.cell('arden_trunk_room', [x0, 0, z0, sx0, H, z1], 0); k.unitOf(cell, 'interior.arden_back_stairs'); k.use(cell);
  k.portalRect(svc, cell, sx0, d1, sx0, d0, 0, 2.2);
  k.room(x0, z0, x1, z1, 0, H, { floor: M.concrete, wall: WALL, ceiling: M.ceilingPlaster }, { x1: [{ s0: d0 - z0, s1: d1 - z0, y0: 0, y1: 2.2 }] }, { collide: true });
  for (const [p, q] of [[d0 - 0.07, d0], [d1, d1 + 0.07]]) k.box(x1 - 0.03, 0, p, sx0 + 0.03, 2.27, q, M.woodDark, { occlude: false }); k.box(x1 - 0.03, 2.2, d0 - 0.07, sx0 + 0.03, 2.27, d1 + 0.07, M.woodDark, { occlude: false }); k.box(x1, -0.02, d0, sx0, 0.004, d1, tint(M.concrete, '#4a463e'), { collide: true });
  // along the far wall, trunks and suitcases with their tags, two high; linen shelves on the back wall; a laundry cart by the opening
  const T = ['#3a2a1e', '#2a3440', '#4a2a1e', '#51452c', '#23231f'], BR = tint(M.chrome, '#a08a50');
  const trunk = (cx: number, y: number, cz: number, w: number, h: number, d: number, m: Mat) => {   // w along z, d out from the wall
    k.box(cx - d / 2, y, cz - w / 2, cx + d / 2, y + h, cz + w / 2, m, { collide: y < 0.1 ? 'cover' : false });
    for (const e of [-1, 1]) { k.box(cx - d / 2 - 0.006, y, cz + e * (w / 2 - 0.03) - 0.03, cx + d / 2 + 0.006, y + h + 0.006, cz + e * (w / 2 - 0.03) + 0.03, tint(M.woodDark, '#5a4024'), { occlude: false }); k.box(cx + d / 2, y + h * 0.62, cz + e * w * 0.2 - 0.025, cx + d / 2 + 0.014, y + h * 0.62 + 0.06, cz + e * w * 0.2 + 0.025, BR, { occlude: false }); }
    k.box(cx + d / 2, y + h * 0.7, cz - w / 2, cx + d / 2 + 0.004, y + h * 0.71, cz + w / 2, M.black, { occlude: false }); k.box(cx + d / 2 + 0.004, y + h * 0.3, cz - 0.05, cx + d / 2 + 0.008, y + h * 0.3 + 0.07, cz + 0.05, tint(M.paper, '#d8c89a'), { occlude: false });
  };
  for (let z = z0 + 0.1, q = 0; z < z1 - 0.7; q++) { const w = [0.95, 0.8, 1.05][q % 3], h = [0.56, 0.5, 0.6][q % 3]; if (z + w > z1 - 0.1) break; trunk(x0 + 0.32, 0, z + w / 2, w, h, 0.54, tint(M.vinylBrown, T[q % 5], { wear: 0.8 })); trunk(x0 + 0.28, h + 0.006, z + w / 2 + 0.04, w * 0.72, 0.24, 0.42, tint(M.vinylBrown, T[(q + 2) % 5], { wear: 0.8 })); if (q !== 1) trunk(x0 + 0.27, h + 0.252, z + w / 2, w * 0.56, 0.17, 0.36, tint(M.fabricBrown, T[(q + 3) % 5], { wear: 0.8 })); z += w + 0.06; }
  P.shelves(k, { x: x1 - 2.45, z: z1 - 0.46, yaw: 0 }, 2.0, { goods: 'folded', h: 2.0, levels: 5, d: 0.42 });
  { const cx = x1 - 0.5, cz = z0 + 0.42; k.box(cx - 0.42, 0.16, cz - 0.3, cx + 0.42, 0.78, cz + 0.3, tint(M.fabricCamel, '#b8a888', { wear: 0.9 }), { collide: 'cover' }); k.box(cx - 0.44, 0.76, cz - 0.32, cx + 0.44, 0.8, cz + 0.32, tint(M.steel, '#6a6c68'), { occlude: false }); k.bbox(cx, 0.84, cz, 0.36, 0.12, 0.24, 0.1, tint(M.enamelWhite, '#cfc8b8'), 0.08); for (const sx of [-1, 1]) for (const sz of [-1, 1]) k.cyl(cx + sx * 0.34, 0, cz + sz * 0.22, 0.03, 0.16, M.black, 8); }
  P.bareBulb(k, (x0 + x1) / 2 + 0.3, (z0 + z1) / 2, H, 3.4); k.artSlot('notice', (x0 + x1) / 2 - 0.62, 1.6, z0 + 0.012, 0.36, 0.28, 0, 1);
  coalDoor(k, (x0 + x1) / 2 + 0.18, z0);
  const mx = (x0 + x1) / 2 + 0.35, mz = (z0 + z1) / 2 - 0.1;
  k.slot('back_stairs_a', mx - 0.55, 0, mz, Math.PI / 2); k.slot('back_stairs_b', mx + 0.55, 0, mz + 0.1, -Math.PI / 2); k.slot('back_stairs_c', mx, 0, mz - 0.7, 0);   // empty unless a scene fills them
  k.use(pv); [a.s, b.s] = keep;
}
