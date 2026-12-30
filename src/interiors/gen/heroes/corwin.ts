/**
 * Tier A: the Hotel Corwin (content/interiors.json interior.corwin_lobby, with children floor 11,
 * basement and Teddy's room 9F from content/homes.json). An SRO in a 1909 eleven-storey
 * building on W 31st St: grade WORN. Hand-directed on top of the kit.
 *
 * contains (lobby): desk behind glass, mailboxes, room-key board, lobby chairs, elevator, desk phone
 * contains (floor 11): corridor, room 1104 (Odessa), room 1112 (Hollis), shared bathroom, window to the Empire Estate Building
 * 9F portrait: footlocker table, face-down academy photo, expired hack licence in the mirror,
 *              Saint Christopher on a nail, broken window AC with a towel, Carmen's tupperware, hot plate and one pan
 */
import { M, Pat, tint, type Mat } from '../../kit/materials';
import * as P from '../../kit/props';
import * as DM from '../../kit/domestic';
import * as SG from '../../kit/soft';
import * as DR from '../../kit/dress';
import * as G from '../../kit/propsGap';
import type { Kit } from '../../kit/Kit';
import { type GenCtx, WALL_T, PARTY, fitRect, bayWindowSpans, floorWindowY } from '../common';
import { coreFacade, stairTower } from '../vertical';
import { towerLayout } from '../../layout';
import * as FS from './foreshadow';
import * as S70 from '../../kit/seventies';
import { buildCorwinShaft } from './corwinShaft';
import { smokeStain, smokeAbove } from '../../kit/wear';
import { wallGrime, wornLane, waterStreaks } from './pennDress';
import { shadeArtCards } from '../../kit/artShade';

/** The Empire Estate Building (content/landmarks.json name; world.json hero position) for the 11th-floor window. */
const ESB = { x: -131.4, z: -861.1 };
const NICOTINE = tint(M.plasterCream, '#b0a58c');   // aged cream (HDR look review: the old #ad9564 read as yellow paint once the film grade was off)
const HALL_WALL = tint(M.dadoHall, '#a29881');
/** The lobby's own paint over the dark stained wainscot: an aged cream, smoked but not yellow (oversight's HDR look review; it was oxblood #6a3a28). */
const LOBBY_WALL = tint(M.plasterCream, '#b8ad96');

export function genCorwin(c: GenCtx) {
  const { k, unit: u, r } = c;
  const H = 4.2;
  const L = towerLayout(u, c.b);
  const x0 = PARTY, x1 = u.w - PARTY, zl = L.zs - 0.15;
  const lobby = k.cell('corwin_lobby', [x0, 0, WALL_T, x1, H, zl], 0);
  k.fillOf(lobby, 0.1, 3); const artStart = k.art.length;   // photoreal pass (ref NARA 552647): dim between the pools, the desk lamp and the bowls carry the room
  coreFacade(c, lobby, { ...L, fh: H }, LOBBY_WALL, tint(M.chrome, '#8a7a5a'), M.woodDark, true);
  k.room(x0, WALL_T, x1, zl, 0, H, { floor: tint(M.hexWhite, '#c9bfa6'), wall: LOBBY_WALL, ceiling: tint(M.tin, '#a0957d', { wear: 1.6 }), wallZ1: LOBBY_WALL }, {}, { skip: ['z0', 'z1'] });
  // back wall left of the stair tower (the tower draws its own front)
  k.wall(L.x0, zl, x0, zl, 0, H, LOBBY_WALL, 1, [{ s0: L.x0 - (x0 + 1.4), s1: L.x0 - (x0 + 0.45), y0: 0, y1: 2.1 }]);   // the basement door (M19: down to Gus, the pit)
  // Reference: Aberdeen Hotel lobby, 17 W 32nd St (Gottscho-Schleisner 1941, loc_gs_2018738643/-644), one block north.
  // Period grammar kept: desk as a recessed window in the side wall with pigeonholes behind, square columns down the room,
  // shallow bowl pendants, patterned carpet on a terrazzo border, sofas and lamp tables along the wall, framed pictures,
  // a mailbox bank with a clock on the back wall. 1974 (worn grade): carpet threadbare, one bowl dead, a wire grille added
  // to the desk window, vinyl patched, pictures gone from one hook.
  // the partition starts at the facade, so it must clear the street door's opening (engine bug report: it stood 0.18 m
  // inside the 1.6 m doorway and caught players entering off-centre)
  const cx = Math.min(x1 - 1.6, Math.max(Math.min(L.x0 - 0.5, x1 - 2.4), u.door.t + u.door.w / 2 + 0.26)), cz0 = WALL_T + 1.4, cz1 = Math.min(zl - 1.2, cz0 + 3.2);
  // the clerk's room behind a full-height partition; the desk window opens in it (counter 1.05, opening to 2.25)
  const deskOps = [{ s0: cz0 + 0.4 - WALL_T, s1: cz1 - 0.4 - WALL_T, y0: 1.05, y1: 2.25, depth: 0.15 }];
  k.wall(cx, WALL_T, cx, zl, 0, H, LOBBY_WALL, -1, deskOps);               // clerk-room face (+x)
  k.wall(cx - 0.15, zl, cx - 0.15, WALL_T, 0, H, LOBBY_WALL, -1, [{ s0: zl - (cz1 - 0.4), s1: zl - (cz0 + 0.4), y0: 1.05, y1: 2.25 }]);
  k.box(cx - 0.4, 1.0, cz0 + 0.35, cx + 0.15, 1.05, cz1 - 0.35, M.woodDark, { collide: true });           // counter shelf
  k.box(cx - 0.15, 0, cz0 + 0.4, cx, 1.0, cz1 - 0.4, M.paneling, { collide: true });
  for (let z = cz0 + 0.5; z < cz1 - 0.45; z += k.low ? 0.18 : 0.09) k.box(cx - 0.17, 1.05, z - 0.006, cx - 0.155, 2.25, z + 0.006, tint(M.steel, '#5a5a50'), { occlude: false }); // 1970s wire grille
  k.collider({ c: [cx - 0.16, 1.65, (cz0 + cz1) / 2], h: [0.02, 0.6, (cz1 - cz0) / 2 - 0.4], yaw: 0 });
  { const mz = (cz0 + cz1) / 2, BRZ = tint(M.chrome, '#6a5030');   // v2: the pass-through, a bronze-framed dished tray under the grille, worn bright where coins slide
    k.box(cx - 0.26, 1.05, mz - 0.2, cx - 0.06, 1.058, mz + 0.2, tint(M.black, '#1a1410'), { occlude: false });
    for (const dz of [-0.2, 0.2]) k.box(cx - 0.26, 1.05, mz + dz - 0.012, cx - 0.06, 1.075, mz + dz + 0.012, BRZ, { occlude: false });
    k.box(cx - 0.27, 1.05, mz - 0.2, cx - 0.25, 1.075, mz + 0.2, BRZ, { occlude: false });
    k.box(cx - 0.2, 1.058, mz - 0.1, cx - 0.1, 1.0585, mz + 0.1, tint(M.chrome, '#c8a868'), { occlude: false });
    for (let q = 0; q < 3; q++) k.cyl(cx - 0.17 + q * 0.03, 1.058, mz - 0.05 + q * 0.04, 0.012, 0.002, tint(M.chrome, '#b0a890'), 10); }
  // pigeonholes + key board on the clerk room's back wall, seen through the window
  const kb = { x: x1 - 0.02, z: (cz0 + cz1) / 2, yaw: Math.PI / 2 };
  P.pbox(k, kb, -1.3, 1.0, -0.02, 1.3, 2.6, 0.02, M.woodDark, { occlude: false });
  if (k.low) { for (let row = 0; row <= 11; row++) P.pbox(k, kb, -1.27, 1.03 + row * 0.14, -0.06, 1.27, 1.05 + row * 0.14, -0.02, M.woodDark, { occlude: false }); for (let col = 0; col <= 12; col++) P.pbox(k, kb, -1.27 + col * 0.21, 1.03, -0.06, -1.25 + col * 0.21, 2.59, -0.02, M.woodDark, { occlude: false }); P.pbox(k, kb, -1.25, 1.05, -0.03, 1.25, 2.57, -0.02, M.black, { occlude: false }); for (let q = 0; q < 132; q++) if (r.chance(0.55)) r.chance(0.6); }   // Low: a slat grid (draws the High tags' rolls so every later roll, locks included, matches High) over a dark back (same read at phone scale)
  else for (let row = 0; row < 11; row++) for (let col = 0; col < 12; col++) { P.pbox(k, kb, -1.25 + col * 0.21, 1.05 + row * 0.14, -0.06, -1.06 + col * 0.21, 1.17 + row * 0.14, -0.02, M.black, { occlude: false }); if (r.chance(0.55)) P.pbox(k, kb, -1.2 + col * 0.21, 1.07 + row * 0.14, -0.065, -1.12 + col * 0.21, 1.13 + row * 0.14, -0.06, r.chance(0.6) ? tint(M.chrome, '#b08a4a') : M.paper, { occlude: false }); }
  // v2 density (oversight: "a pigeonhole stuffed with mail"): letters, postcards and folded notices standing in the cells,
  // a bundle with a rubber band here and there; local hash (High's key-tag rolls above are untouched)
  if (!k.low) for (let row = 0; row < 11; row++) for (let col = 0; col < 12; col++) {
    const h = Math.sin(row * 12.9898 + col * 78.233) * 43758.5453, v = h - Math.floor(h); if (v > 0.42) continue;
    const xa = -1.24 + col * 0.21, ya = 1.052 + row * 0.14, n = v < 0.12 ? 3 : v < 0.25 ? 2 : 1;
    for (let q = 0; q < n; q++) P.pbox(k, kb, xa + 0.015 + q * 0.012, ya, -0.055 + q * 0.004, xa + 0.15 - q * 0.01, ya + 0.075 + ((v * 7 + q) % 1) * 0.03, -0.052 + q * 0.004, tint(M.paper, ['#e8e0cc', '#d8ccb0', '#c8d0d8', '#e0c8a8'][(row + col + q) % 4]), { occlude: false });
  }
  FS.fsHighLinePrint(k, x1 - 0.03, 1.75, Math.min(cz1 - 0.4, (cz0 + cz1) / 2 + 1.75), -1, 0);   // after side.high_line: the freight-train print beside the pigeonholes
  // v5: the counter top is scarred with cigarette burns where Manny parks them; his ashtray; the slips in the pigeonholes
  // are where the phone messages wait (UI's phone slips read them)
  for (let q = 0; q < (k.low ? 4 : 9); q++) { const bz = cz0 + 0.5 + ((q * 0.618) % 1) * (cz1 - cz0 - 1.0), bx = cx - 0.33 + ((q * 0.381) % 1) * 0.4; k.box(bx - 0.018, 1.0505, bz - 0.008, bx + 0.018, 1.0512, bz + 0.008, tint(M.black, '#1a120c'), { occlude: false }); }
  k.cyl(cx - 0.3, 1.05, cz1 - 0.6, 0.06, 0.025, tint(M.glass, '#6a5a3a'), 10); k.box(cx - 0.28, 1.075, cz1 - 0.61, cx - 0.2, 1.085, cz1 - 0.59, tint(M.paper, '#e8e0d0'), { occlude: false });
  k.marker('prop', x1 - 0.3, 1.8, (cz0 + cz1) / 2, 'message slips in the pigeonholes (UI phone slips)');
  { const px = cx + 0.21, pz = cz0 + 0.61, PH = tint(M.black, '#141210');   // v2: a black rotary desk phone, handset in the cradle
    G.bb(k, { x: px, z: pz, yaw: 0 }, -0.1, 1.05, -0.11, 0.1, 1.12, 0.11, PH, 0.03);
    G.bb(k, { x: px - 0.02, z: pz, yaw: 0 }, -0.06, 1.12, -0.09, 0.07, 1.15, 0.09, PH, 0.02);
    k.cyl(px - 0.09, 1.075, pz, 0.055, 0.008, tint(M.chrome, '#d8d4c8'), 18); k.cyl(px - 0.092, 1.083, pz, 0.018, 0.004, tint(M.paper, '#f0ead8'), 12);
    for (let q = 0; q < 10; q++) { const a = 0.6 + q * 0.5; k.cyl(px - 0.093, 1.0835, pz + Math.sin(a) * 0.036, 0.008, 0.002, tint(M.black, '#0a0a0a'), 6); }
    k.tube([px + 0.02, 1.17, pz - 0.11], [px + 0.02, 1.17, pz + 0.11], 0.016, PH, 8);
    for (const e of [-0.11, 0.11]) G.bb(k, { x: px + 0.02, z: pz + e, yaw: 0 }, -0.035, 1.145, -0.03, 0.035, 1.19, 0.03, PH, 0.015);
    k.tube([px + 0.1, 1.09, pz], [px + 0.25, 0.9, pz + 0.05], 0.004, PH, 4); }
  { const lx = cx - 0.2, lz = cz0 + 1.1;   // v2: the register open on the counter, two ruled pages on an oxblood cloth binding, a pen in the gutter
    k.box(lx - 0.17, 1.05, lz - 0.24, lx + 0.17, 1.058, lz + 0.24, tint(M.paper, '#5a1a14'), { occlude: false });
    for (const sz of [-1, 1]) G.bb(k, { x: lx, z: lz + sz * 0.115, yaw: 0 }, -0.155, 1.058, -0.11, 0.155, 1.068 + (sz > 0 ? 0.004 : 0), 0.11, tint(M.paper, '#e8dcc0'), 0.006);
    k.artSlot('notice', lx, 1.0705, lz, 0.28, 0.42, 0, 0, undefined, undefined, 'int.corwin.notice', { yaw: -Math.PI / 2 }); { const a = k.art[k.art.length - 1]; if (a) a.text = 'REGISTER|412 WALSH  PD|509 KOVACS  PD|618 BREEN|714 ODOM  PD|806 RUIZ|1104 SAKS|1112 HOLLIS  PD'; }
    k.tube([lx - 0.1, 1.072, lz], [lx + 0.1, 1.072, lz + 0.02], 0.005, tint(M.black, '#202020'), 6); }
  { const bx = cx - 0.25, bz = cz1 - 0.6;   // v2: a nickel desk bell, the dome on a black base, its plunger
    k.cyl(bx, 1.05, bz, 0.055, 0.014, tint(M.black, '#181410'), 16); k.cyl(bx, 1.064, bz, 0.048, 0.036, tint(M.chrome, '#c8b890'), 16, { r1: 0.014 });
    k.cyl(bx, 1.1, bz, 0.005, 0.015, tint(M.chrome, '#c8b890'), 6); k.cyl(bx, 1.115, bz, 0.01, 0.005, tint(M.chrome, '#c8b890'), 8); }
  // photoreal pass v2 (oversight: walls were "large flat planes with blotchy procedural smudges"): on each long lobby wall
  // an oxblood-painted wainscot to 1.1 m, its rails still dark stained (oversight, HDR review: cream above, the oxblood kept as the lower band; panels between stiles, a real chair rail and skirting, proud of the plaster), the
  // nicotine gradient darkening toward the ceiling, and peeling paint high up where the steam pipes sweat. Local hashes only
  const wainscotX = (wx: number, nx: number, za: number, zb: number, skips: [number, number][]) => {
    const PAN = tint(M.paintBrown, '#5c3026'), RAIL = tint(M.woodDark, '#2a170e'), at = (d: number) => wx + nx * d;
    const bx = (d0: number, d1: number, y0: number, y1: number, z0: number, z1: number, m: typeof PAN) => k.box(Math.min(at(d0), at(d1)), y0, z0, Math.max(at(d0), at(d1)), y1, z1, m, { occlude: false });
    const runs: [number, number][] = []; let z = za;
    for (const [s0, s1] of [...skips].sort((p, q) => p[0] - q[0])) { if (s0 > z) runs.push([z, s0]); z = Math.max(z, s1); }
    if (z < zb) runs.push([z, zb]);
    for (const [r0, r1] of runs) {
      if (r1 - r0 < 0.3) continue;
      bx(0, 0.018, 0.14, 1.06, r0, r1, PAN);                                   // the boards
      bx(0, 0.032, 0.0, 0.15, r0, r1, RAIL); bx(0, 0.04, 0.13, 0.16, r0, r1, RAIL);   // skirting and its cap
      bx(0, 0.045, 1.06, 1.1, r0, r1, RAIL); bx(0, 0.035, 1.1, 1.13, r0, r1, RAIL);   // chair rail, two-step moulding
      const n = Math.max(1, Math.round((r1 - r0) / 0.85)), pw = (r1 - r0) / n;
      for (let i = 0; i <= n; i++) bx(0, 0.03, 0.16, 1.06, r0 + i * pw - 0.035, r0 + i * pw + 0.035, RAIL);   // stiles
      bx(0, 0.026, 0.16, 0.24, r0, r1, RAIL); bx(0, 0.026, 0.98, 1.06, r0, r1, RAIL);   // bottom and top rails framing the panels
    }
    smokeStain(k, wx, za, wx, zb, nx, 0, 2.1, H - 0.02);                       // the nicotine gradient toward the ceiling
  };
  const peelX = (wx: number, nx: number, z: number, y: number, w: number, h: number) => k.quad([wx + nx * 0.004, y - h / 2, z - (nx > 0 ? -w / 2 : w / 2)], [0, 0, nx > 0 ? -w : w], [0, h, 0], [nx, 0, 0], { c: [1, 1, 1], pat: Pat.Peel, p: w / 2, wear: 0, e: h / 2 } as Mat, { glass: true, tess: 99, uv0: [-w / 2, -h / 2] });
  wainscotX(x0, 1, WALL_T + 0.05, zl - 0.05, []);
  wainscotX(cx - 0.15, -1, WALL_T + 0.05, zl - 0.05, [[cz0 + 0.25, cz1 - 0.25], [zl - 1.5, zl]]);   // not under the desk window (its own counter front) or behind the radiator
  for (const [wx, nx, z, y, w, h] of [[x0, 1, WALL_T + 4.0, 3.5, 0.32, 0.22], [x0, 1, zl - 2.9, 3.7, 0.45, 0.25], [cx - 0.15, -1, zl - 2.2, 3.75, 0.38, 0.2]] as number[][]) peelX(wx, nx, z, y, w, h);
  // photoreal pass step 2 (ref NARA 552647, the 1972 residential-hotel desk): a dark stained, panelled counter front under
  // the window with a scuffed kick plate; through the window, a small TV glowing on the clerk's table and a calendar by the
  // pigeonholes; taped notices either side of the window
  { const fx = cx - 0.15, WD = tint(M.woodDark, '#3a2416'), WL = tint(M.woodDark, '#4e3220'), za = cz0 + 0.3, zb = cz1 - 0.3, n = 3, pw = (zb - za) / n;
    k.box(fx - 0.05, 0.0, za, fx - 0.004, 1.03, zb, WD, { occlude: false });
    for (let i = 0; i < n; i++) { const z0 = za + i * pw + 0.09, z1 = za + (i + 1) * pw - 0.09; k.box(fx - 0.065, 0.22, z0, fx - 0.05, 0.92, z1, WL, { occlude: false }); k.box(fx - 0.07, 0.25, z0 + 0.03, fx - 0.065, 0.89, z1 - 0.03, WD, { occlude: false }); }
    k.box(fx - 0.07, 0.0, za, fx - 0.05, 0.12, zb, tint(M.black, '#1a1410'), { occlude: false });   // kick plate, scuffed by shoes
    for (let i = 0; i < 7; i++) { const z = za + 0.2 + ((i * 0.618) % 1) * (zb - za - 0.4); k.box(fx - 0.072, 0.03, z, fx - 0.07, 0.1, z + 0.05 + (i % 3) * 0.03, tint(M.chrome, '#6a6458'), { occlude: false }); }
    // the clerk's TV: a small portable on a side table, screen toward the window, its blue flicker on the room
    const tx = x1 - 0.55, tz = cz1 - 0.45;
    k.box(tx - 0.3, 0, tz - 0.3, tx + 0.3, 0.72, tz + 0.3, tint(M.wood, '#5a3a22'), { collide: 'cover' });
    G.bb(k, { x: tx, z: tz, yaw: Math.PI / 2 }, -0.21, 0.72, -0.16, 0.21, 1.0, 0.15, tint(M.enamelWhite, '#b8b09c'), 0.035);   // v2: rounded portable cabinet
    G.bb(k, { x: tx - 0.17, z: tz - 0.03, yaw: Math.PI / 2 }, -0.13, 0.75, -0.012, 0.13, 0.96, 0.012, tint(M.black, '#1a1a1a'), 0.02);   // the screen bezel
    G.bb(k, { x: tx - 0.182, z: tz - 0.03, yaw: Math.PI / 2 }, -0.115, 0.765, -0.006, 0.115, 0.945, 0.006, tint(M.bulb, '#a8b8d8', { e: 1.1 }), 0.03);   // the bulged tube face
    for (const dy of [0.9, 0.82]) k.cyl(tx - 0.17, dy, tz + 0.13, 0.018, 0.02, tint(M.black, '#222'), 10);   // channel and volume dials (axis vertical: knobs read as discs)
    for (let q = 0; q < 4; q++) k.box(tx - 0.172, 0.77 + q * 0.02, tz + 0.1, tx - 0.166, 0.772 + q * 0.02, tz + 0.15, tint(M.black, '#333'), { occlude: false });   // speaker slots
    k.tube([tx, 1.0, tz - 0.08], [tx + 0.05, 1.22, tz - 0.2], 0.004, M.chrome, 4); k.tube([tx, 1.0, tz + 0.08], [tx + 0.05, 1.22, tz + 0.2], 0.004, M.chrome, 4);
    k.light(tx - 0.6, 0.95, tz, [0.62, 0.72, 1.0], 0.9, 'bulb', 1, undefined, true);   // v3: the set's blue flicker on the clerk's room
    k.artSlot('notice', x1 - 0.025, 1.55, cz1 - 0.12, 0.2, 0.3, -1, 0, undefined, undefined, 'int.corwin.notice'); { const a = k.art[k.art.length - 1]; if (a) a.text = 'JUNE 1974| S  M  T  W  T  F  S|                   1| 2  3  4  5  6  7  8| 9 10 11 12 13 14 15|16 17 18 19 20 21 22|23 24 25 26 27 28 29|30'; }
    for (const [zz, t] of [[cz0 + 0.05, 'NO VISITORS|AFTER 10 PM|THE MANAGEMENT'], [cz1 + 0.12, 'NO COOKING|IN ROOMS|NO HOT PLATES|THE MANAGEMENT']] as [number, string][]) {
      k.artSlot('notice', fx - 0.012, 1.6, zz, 0.21, 0.28, -1, 0, undefined, undefined, 'int.corwin.notice'); const a = k.art[k.art.length - 1]; if (a) a.text = t; }
    // v2 density (oversight: "triple the paper and signage around the desk"): a band of taped notices over the window, more
    // down both sides, and two brand cards (registered names) on the partition past the desk
    const papers: [number, number, number, number, string][] = [
      [cz0 + 0.7, 2.45, 0.22, 0.16, 'CHECK OUT|11 AM'], [cz0 + 1.2, 2.5, 0.2, 0.26, 'NO PETS|NO EXCEPTIONS'], [(cz0 + cz1) / 2, 2.48, 0.5, 0.18, 'ALL RENTS PAYABLE IN ADVANCE'],
      [cz1 - 1.1, 2.47, 0.21, 0.27, 'KEYS|MUST BE LEFT|AT DESK'], [cz1 - 0.6, 2.52, 0.22, 0.16, 'NO|CREDIT'], [cz0 + 0.05, 1.28, 0.2, 0.16, 'MAIL|PICKED UP|BY 10 AM'],
      [cz0 + 0.07, 2.0, 0.2, 0.25, 'NO GUESTS|UPSTAIRS'], [cz1 + 0.1, 1.28, 0.22, 0.17, 'PAY PHONE|IN LOBBY'], [cz1 + 0.16, 2.02, 0.2, 0.26, 'FIRE EXIT|REAR STAIRS'],
      [cz1 + 0.55, 1.55, 0.2, 0.25, 'LOST|KEY $2'], [cz1 + 0.6, 1.9, 0.22, 0.16, 'NO|LOITERING'],
    ];
    for (const [zz, y, w, h, t] of papers) { k.artSlot('notice', fx - 0.012 - (y < 2.3 ? 0 : 0.001), y, zz, w, h, -1, 0, undefined, undefined, 'int.corwin.notice'); const a = k.art[k.art.length - 1]; if (a) a.text = t; }
    for (const [zz, t] of [[cz1 + 1.3, 'CHOCK NERVES|Heavenly coffee for frayed nerves|cup'], [cz1 + 1.95, 'SHUFFLER BEER|For when you\'re having more than you should|bottle']] as [number, string][]) {
      k.box(fx - 0.012, 1.3, zz - 0.25, fx - 0.004, 2.05, zz + 0.25, tint(M.black, '#1a1410'), { occlude: false });
      k.artSlot('poster', fx - 0.014, 1.675, zz, 0.46, 0.71, -1, 0, undefined, undefined, 'int.corwin.poster_faded'); const a = k.art[k.art.length - 1]; if (a) a.text = t; }
  }
  // photoreal pass: the desk's key light, a banker's lamp with a green glass shade on the lobby side of the counter
  { const lx = cx - 0.2, lz = cz0 + 1.75, BR = tint(M.chrome, '#a88450');
    if (!k.low) S70.bankersLamp(k, lx, 1.05, lz, -1); else {
    k.cyl(lx, 1.05, lz, 0.07, 0.02, BR, 12); k.cyl(lx, 1.07, lz, 0.008, 0.28, BR, 6);
    k.box(lx - 0.03, 1.33, lz - 0.17, lx + 0.03, 1.35, lz + 0.17, BR, { occlude: false });
    k.box(lx - 0.075, 1.28, lz - 0.16, lx + 0.02, 1.34, lz + 0.16, tint(M.bulb, '#3a7a4a', { e: 0.35 }), { occlude: false }); }   // the green shade, lit through
    k.light(lx - 0.15, 1.24, lz, P.TUNGSTEN, 1.9, 'bulb', undefined, undefined, true);   // v2: the ref's warm-red key
    // WS9's desk frames (M1 o6): both faces read muddy at the window. The lamp's light coming back up off the open register
    // and the counter, at face height on each side of the grille
    k.light(cx + 0.45, 1.5, (cz0 + cz1) / 2, P.TUNGSTEN, 1.5, 'bulb', undefined, undefined, true); k.light(cx - 0.55, 1.45, (cz0 + cz1) / 2, P.TUNGSTEN, 0.9, 'bulb', undefined, undefined, true);
    k.light(lx - 0.02, 1.27, lz, P.TUNGSTEN, 4.2, 'shade', undefined, 3, true); }   // v3: its tight bright pool on the counter, falling off down the panelled front
  k.slot('staff_desk_clerk', (cx + x1) / 2, 0, (cz0 + cz1) / 2, -Math.PI / 2, { prio: 1, tag: 'reading' });
  k.marker('shop', cx - 1.2, 0, (cz0 + cz1) / 2, 'front desk (rooms by the week)');
  k.marker('register', cx + 0.3, 1.1, cz1 - 0.6, 'cash drawer');
  k.marker('payphone', cx + 0.2, 1.1, cz0 + 0.6, 'desk phone');
  // floor: terrazzo border with a patterned carpet field, worn through on the traffic line
  // one surface: the path from the door to the elevators is worn into the pattern (carpet variant 2: u = 0 on the path)
  k.quad([x0 + 0.5, 0.006, WALL_T + 0.6], [cx - x0 - 1.1, 0, 0], [0, 0, zl - WALL_T - 1.1], [0, 1, 0], { ...tint(M.carpetRed, '#6a3a2c', { wear: 0.5 }), p: 2.5 } as Mat, { uv0: [x0 + 0.5 - u.door.t, 0] });
  wornLane(k, u.door.t + 0.2, (cz0 + cz1) / 2, cx - 0.5, (cz0 + cz1) / 2, 1.3, 0.0062);
  // the border: two courses of black mosaic, one along the wall, one along the carpet; the carpet's bound edge, trodden dark, with dirt in the joint
  if (!k.low) { const BLK = tint(M.hexWhite, '#2e2a26', { wear: 0.8 }), BIND = tint(M.carpetRed, '#3a1d16', { wear: 0.9 }), X0 = x0 + 0.5, X1 = cx - 0.6, Z0 = WALL_T + 0.6, Z1 = zl - 0.5, up: [number, number, number] = [0, 1, 0], strip = (ax: number, az: number, bx: number, bz: number, y: number, m: Mat) => k.quad([ax, y, az], [bx - ax, 0, 0], [0, 0, bz - az], up, m);
    for (const [ax, az, bx, bz] of [[x0 + 0.1, Z0 - 0.3, x0 + 0.17, Z1 + 0.3], [cx - 0.3, Z0 - 0.3, cx - 0.23, Z1 + 0.3], [x0 + 0.17, Z1 + 0.23, cx - 0.3, Z1 + 0.3], [X0 - 0.11, Z0, X0 - 0.06, Z1], [X1 + 0.06, Z0, X1 + 0.11, Z1]]) strip(ax, az, bx, bz, 0.0016, BLK);
    for (const [ax, bx] of [[X0 - 0.004, X0 + 0.035], [X1 - 0.035, X1 + 0.004]]) strip(ax, Z0, bx, Z1, 0.0075, BIND); for (const [az, bz] of [[Z0 - 0.004, Z0 + 0.035], [Z1 - 0.035, Z1 + 0.004]]) strip(X0, az, X1, bz, 0.0075, BIND);
    wornLane(k, X1 + 0.12, WALL_T + 0.8, X1 + 0.12, zl - 0.7, 0.34, 0.0026); wornLane(k, X0 - 0.1, WALL_T + 1.2, X0 - 0.1, zl - 1.0, 0.24, 0.0026); }
  // skirting and a dado rail all round the lobby (period plasterwork; the reference's wall bands)
  for (const [ax, az, bx, bz, nx, nz] of [[x0, WALL_T, x0, zl, 1, 0], [x0, zl, L.x0 - 0.15, zl, 0, -1], [cx - 0.15, zl, cx - 0.15, WALL_T, -1, 0]] as number[][]) {
    k.baseboard(ax, az, bx, bz, nx, nz, M.woodDark, 0.2);
    const Lw = Math.hypot(bx - ax, bz - az), dx = (bx - ax) / Lw, dz = (bz - az) / Lw;
    k.quad([ax + nx * 0.025, 0.95, az + nz * 0.025], [dx * Lw, 0, dz * Lw], [0, 0.06, 0], [nx, 0, nz], M.woodDark);
    k.quad([ax + nx * 0.025, 1.01, az + nz * 0.025], [dx * Lw, 0, dz * Lw], [-nx * 0.025, 0, -nz * 0.025], [0, 1, 0], M.woodDark);
  }
  // square columns down the room (Aberdeen), painted, scuffed at the base
  const colX = (x0 + cx) / 2 + 0.6;
  for (const z of [WALL_T + 2.4, WALL_T + 5.6]) if (z < zl - 1) {   // v3: chipped corners down to the old cream coat, a scuffed paint band over the base
    for (let q = 0; q < 7; q++) { const hq = Math.sin(z * 9.1 + q * 4.7) * 43758.5; const v = hq - Math.floor(hq), sx = q % 2 ? 1 : -1, sz = q % 4 < 2 ? 1 : -1, y = 0.4 + v * 2.2, hh = 0.04 + v * 0.1;
      { const xa = colX + sx * 0.278, xb = colX + sx * 0.283, za = z + sz * 0.266, zb = z + sz * 0.283; k.box(Math.min(xa, xb), y, Math.min(za, zb), Math.max(xa, xb), y + hh * 0.6, Math.max(za, zb), tint(M.plasterCream, '#8e7656'), { occlude: false }); } }
    for (const [ax, az] of [[0, 1], [0, -1], [1, 0], [-1, 0]]) { const xa = colX + (ax ? ax * 0.283 : -0.27), xb = colX + (ax ? ax * 0.287 : 0.27), za = z + (az ? az * 0.283 : -0.27), zb = z + (az ? az * 0.287 : 0.27);
      k.box(Math.min(xa, xb), 0.2, Math.min(za, zb), Math.max(xa, xb), 0.42, Math.max(za, zb), tint(LOBBY_WALL, '#8d8067'), { occlude: false }); }
    k.box(colX - 0.28, 0, z - 0.28, colX + 0.28, H, z + 0.28, LOBBY_WALL, { collide: 'cover' }); k.box(colX - 0.3, 0, z - 0.3, colX + 0.3, 0.2, z + 0.3, M.woodDark, { occlude: false }); k.box(colX - 0.2845, 0.2, z - 0.2845, colX + 0.2845, 1.1, z + 0.2845, tint(M.paintBrown, '#5c3026'), { occlude: false }); k.box(colX - 0.292, 1.1, z - 0.292, colX + 0.292, 1.125, z + 0.292, tint(M.woodDark, '#2a170e'), { occlude: false }); }
  // the first column, the one you walk in on: a switch on its conduit, the tenants' notice, tape left from older ones, and forty years of
  // luggage and shoulders at hip height
  if (!k.low) { const zf = WALL_T + 2.4 - 0.28, BR = tint(M.chrome, '#8f7a4c'), PIPE = tint(LOBBY_WALL, '#a99e86'), xs = colX - 0.15;
    k.tube([xs, 1.36, zf - 0.012], [xs, H, zf - 0.012], 0.0095, PIPE, 8); for (const y of [1.7, 2.6, 3.5]) k.box(xs - 0.022, y, zf - 0.016, xs + 0.022, y + 0.018, zf, PIPE, { occlude: false });
    k.bbox(xs, 1.3, zf - 0.013, 0.04, 0.062, 0.013, 0, PIPE, 0.005, { occlude: false }); k.bbox(xs, 1.3, zf - 0.028, 0.035, 0.057, 0.003, 0, BR, 0.002, { occlude: false }); for (const [y, m] of [[1.322, M.black], [1.278, tint(M.enamelWhite, '#d8cfb4')]] as [number, Mat][]) k.tube([xs, y, zf - 0.03], [xs, y, zf - 0.036], 0.009, m, 10);
    S70.paper(k, 'corwin.notice_30days', colX + 0.1, 1.62, zf, 0, -1, { when: { all: ['flag.vacate_notices'] } });   // (from M7 on)
    for (const [x, y, w, a2] of [[colX + 0.02, 1.9, 0.035, 0.3], [colX + 0.2, 1.93, 0.03, -0.5], [colX - 0.02, 1.52, 0.028, 1.2]]) k.quad([x, y, zf - 0.0012], [w * Math.cos(a2), w * Math.sin(a2), 0], [-0.013 * Math.sin(a2), 0.013 * Math.cos(a2), 0], [0, 0, -1], tint(M.paper, '#a58a55'));
    for (let q = 0; q < 26; q++) { const h = (n: number) => { const v = Math.sin(q * 12.9 + n * 78.2) * 43758.5; return v - Math.floor(v); }, side = q % 3, y = 0.55 + h(1) * 0.75, l = 0.03 + h(2) * 0.13, t = 0.0016 + h(3) * 0.004, u = -0.25 + h(4) * (0.5 - l), dy = (h(5) - 0.5) * 0.03, c = y > 1.13 ? tint(LOBBY_WALL, h(6) < 0.6 ? '#7d7059' : '#c9bfa8') : tint(M.paintBrown, h(6) < 0.55 ? '#8a5a48' : '#3a1d17'), o = y > 1.13 ? 0.2812 : 0.2858, zc = WALL_T + 2.4;   // scrapes: pale where the paint went, dark where rubber stayed
      if (side === 0) k.quad([colX + u, y, zc - o], [l, dy, 0], [0, t, 0], [0, 0, -1], c); else { const sx = side === 1 ? 1 : -1; k.quad([colX + sx * o, y, zc + u], [0, dy, l], [0, t, 0], [sx, 0, 0], c); } } }
  // sofas + lamp tables along the left wall, framed pictures above (art slots), one empty hook
  for (let q = 0; q < 2; q++) {
    const z = WALL_T + 2.4 + q * 2.6; if (z > zl - 1.4) break;
    r.pick([0, 1]);   // the old fabric pick's roll, kept so later rolls hold
    const VIN = tint(M.vinylBrown, q ? '#4a1c14' : '#3e1a12');   // v2: cracked oxblood vinyl (Ultra: the leather_worn scan)
    P.sofa(k, { x: x0 + 0.5, z, yaw: -Math.PI / 2 }, 1.8, VIN);
    // tape patches over the splits on the back cushions (frame z 0.178 is their front face), a crack across one
    for (const [lx, ly, w, hh] of [[-0.45, 0.66, 0.16, 0.05], [0.32, 0.58, 0.05, 0.18], [0.36, 0.7, 0.14, 0.04]] as number[][]) P.pbox(k, { x: x0 + 0.5, z, yaw: -Math.PI / 2 }, lx - w / 2, ly - hh / 2, 0.172, lx + w / 2, ly + hh / 2, 0.178, tint(M.paper, '#8a7a5a'), { occlude: false });
    P.pbox(k, { x: x0 + 0.5, z, yaw: -Math.PI / 2 }, -0.1, 0.72, 0.174, 0.12, 0.726, 0.178, tint(M.black, '#120806'), { occlude: false });
    k.box(x0 + 0.1, 0, z + 1.05, x0 + 0.6, 0.6, z + 1.5, M.woodDark, { collide: 'cover' });
    if (k.low) {
    k.cyl(x0 + 0.35, 0.6, z + 1.27, 0.06, 0.4, M.woodDark, 8); k.cyl(x0 + 0.35, 1.0, z + 1.27, 0.2, 0.25, q === 0 ? tint(M.bulb, '#f0cc94', { e: 0.75 }) : tint(M.bulb, '#b89a70', { e: 0.2 }), 12, { r1: 0.13 });   // v3: the shade glows with its bulb
    k.light(x0 + 0.35, 1.15, z + 1.27, P.TUNGSTEN, q === 0 ? 0.9 : 0.25, 'bulb', q === 1 ? 1 : 0);
    } else S70.shadeLamp(k, x0 + 0.35, 0.6, z + 1.27, tint(M.porcelain, q ? '#4e5a48' : '#7a3a26'), q === 0 ? 1 : 0.35, q === 0 ? 1.25 : 0.35, { flicker: q === 1 ? 1 : 0 });
    if (q === 0 && !k.low) S70.framed(k, x0 + 0.002, 1.85, z, 0.84, 0.66, 1, 0, undefined, 'int.corwin_lobby_picture');
    else if (q === 0) { k.box(x0 + 0.01, 1.5, z - 0.4, x0 + 0.04, 2.2, z + 0.4, tint(M.wood, '#8a6a3a'), { occlude: false }); k.box(x0 + 0.04, 1.56, z - 0.34, x0 + 0.045, 2.14, z + 0.34, tint(M.fabricOlive, '#7a8a6a'), { occlude: false }); k.artSlot('photo', x0 + 0.046, 1.85, z, 0.68, 0.58, 1, 0, undefined, undefined, 'int.corwin_lobby_picture'); }
    else if (!k.low) { k.tube([x0, 2.07, z], [x0 + 0.02, 2.08, z], 0.0025, M.steel, 5); S70.paper(k, 'corwin.notice_chairs', x0, 1.72, z + 0.02, 1, 0); }   // the ghost of a picture, its nail, a house notice on it
    else k.box(x0 + 0.01, 1.55, z - 0.3, x0 + 0.015, 2.1, z + 0.3, tint(LOBBY_WALL, '#ccc3ae'), { occlude: false }); // paler patch where a picture hung
  }
  // photoreal pass step 3 (ref NARA 552647: the old man at the scarred table under the notices): a square oak table against
  // the left wall past the sofas, two spindle-back chairs, an ashtray, a folded paper and a coffee cup; a resident's seat
  if (zl - 1.2 > WALL_T + 8.2) {
    const tx = x0 + 0.62, tz = Math.min(zl - 2.2, WALL_T + 8.8), OAK = tint(M.wood, '#6a4a2c'), SCAR = tint(M.wood, '#8a6a46'), CH = tint(M.wood, '#4e3420');
    G.bb(k, { x: tx, z: tz, yaw: 0 }, -0.4, 0.72, -0.4, 0.4, 0.76, 0.4, OAK, 0.015, { collide: 'cover' });   // v2: eased edges
    k.box(tx - 0.36, 0.64, tz - 0.36, tx + 0.36, 0.72, tz + 0.36, tint(OAK, '#5a3c22'), { occlude: false });   // apron
    for (const [a, b] of [[-0.33, -0.33], [0.33, -0.33], [-0.33, 0.33], [0.33, 0.33]]) { k.cyl(tx + a, 0, tz + b, 0.022, 0.64, OAK, 10, { r1: 0.03 }); k.cyl(tx + a, 0.32, tz + b, 0.032, 0.05, OAK, 10); }   // turned legs
    for (let i = 0; i < 5; i++) k.box(tx - 0.3 + i * 0.13, 0.7605, tz - 0.28 + ((i * 0.618) % 1) * 0.5, tx - 0.22 + i * 0.13, 0.7608, tz - 0.27 + ((i * 0.618) % 1) * 0.5, SCAR, { occlude: false });   // scratches in the varnish
    k.cyl(tx + 0.12, 0.76, tz - 0.15, 0.06, 0.02, tint(M.glass, '#7a6a4a'), 10);   // glass ashtray
    k.box(tx - 0.25, 0.76, tz - 0.05, tx + 0.05, 0.768, tz + 0.18, tint(M.newsprint, '#d4ccb6'), { occlude: false });   // the folded evening paper
    k.cyl(tx + 0.18, 0.76, tz + 0.2, 0.04, 0.09, tint(M.enamelWhite, '#e8e0d0'), 10);   // coffee cup
    for (let q = 0; q < 3; q++) k.obox(tx - 0.1 + q * 0.03, 0.772 + q * 0.006, tz + 0.05 - q * 0.02, 0.15, 0.003, 0.2, 0.2 + q * 0.35, tint(M.newsprint, ['#d8d0bc', '#cfc6b0', '#e0d8c4'][q]));   // v2: the day's papers, read and dropped
    const chair = (cx2: number, cz2: number, fx: number, fz: number) => {
      k.bbox(cx2, 0.445, cz2, 0.21, 0.015, 0.21, 0, CH, 0.009, { collide: 'cover' });
      for (const [a, b] of [[-0.18, -0.18], [0.18, -0.18], [-0.18, 0.18], [0.18, 0.18]]) k.cyl(cx2 + a, 0, cz2 + b, 0.013, 0.43, CH, 9, { r1: 0.02, occlude: false });
      const bx = cx2 - fx * 0.2, bz = cz2 - fz * 0.2, px = Math.abs(fz), pz = Math.abs(fx);   // the back, opposite the facing
      for (const s2 of [-0.18, -0.06, 0.06, 0.18]) k.cyl(bx + px * s2, 0.46, bz + pz * s2, 0.011, 0.44, CH, 8, { occlude: false });
      k.bbox(bx, 0.91, bz, px * 0.21 + 0.016, 0.032, pz * 0.21 + 0.016, 0, CH, 0.01, { occlude: false });
    };
    // v3 (ref 552647: the one strong pool is the lit table): a green enamel pendant low over it, its tight pool on the top
    k.cyl(tx, 1.86, tz, 0.006, H - 1.86, M.black, 4, { top: false }); k.cyl(tx, 1.7, tz, 0.26, 0.16, tint(M.enamelWhite, '#2e5a3a'), 16, { r1: 0.05 });
    k.cyl(tx, 1.69, tz, 0.24, 0.006, tint(M.bulb, '#ffe0a8', { e: 1.6 }), 16);
    k.light(tx, 1.62, tz, P.TUNGSTEN, 1.9, 'shade', undefined, 3, true);
    chair(tx + 0.62, tz, -1, 0); chair(tx, tz - 0.68, 0, 1);
    k.slot('resident_tenant', tx + 0.62, 0, tz, -Math.PI / 2, { pose: 'sit', seat: 0.46, tag: 'reading', prio: 2 });
    // step 4: the residents' cork board over the table (ref 552647's papered wall): a framed board, notices pinned askew
    k.box(x0, 1.3, tz - 0.6, x0 + 0.03, 2.05, tz + 0.6, tint(M.woodDark, '#3a2616'), { occlude: false });
    k.box(x0 + 0.03, 1.33, tz - 0.57, x0 + 0.04, 2.02, tz + 0.57, tint(M.fabricBrown, '#9a7448'), { occlude: false });
    for (const [dz, y, t] of [[-0.36, 1.78, 'ROOM WANTED|WEEKLY|ASK DESK'], [-0.02, 1.84, 'LOST CAT|GREY TABBY|RM 806'], [0.32, 1.72, 'TV REPAIR|CHEAP|ASK MANNY'], [0.05, 1.5, 'LAUNDRY|BASEMENT|TUES ONLY'], [-0.42, 1.5, 'FOR SALE|HOT PLATE|$3'], [0.4, 1.46, 'BINGO|ST MICHAELS|THURS 7PM'], [-0.2, 1.62, 'RIDE TO|JERSEY|SAT AM'], [0.2, 1.9, 'WORK|DAY LABOR|6 AM PIER 76'], [-0.3, 1.94, 'NO|SOLICITING'], [0.45, 1.86, 'ROOMMATE|WANTED|RM 1003']] as [number, number, string][]) {
      k.artSlot('notice', x0 + 0.044, y, tz + dz, 0.16, 0.2, 1, 0, undefined, undefined, 'int.corwin.notice'); const a = k.art[k.art.length - 1]; if (a) a.text = t; }
  }
  // NPC occupancy: residents killing time on the two lobby sofas (they face the room, +x) and in the window armchairs
  for (let q = 0; q < 2; q++) { const z = WALL_T + 2.4 + q * 2.6; if (z > zl - 1.4) break; for (const dz of [-0.45, 0.45]) k.slot('resident_lobby', x0 + 0.55, 0, z + dz, Math.PI / 2, { seat: 0.45, pose: 'sit', tag: q ? 'reading' : 'smoking' }); }
  k.slot('resident_lobby', x0 + 1.3, 0, WALL_T + 0.75, Math.PI * 0.8, { pose: 'sit', seat: 0.45 }); k.slot('resident_lobby', x0 + 2.5, 0, WALL_T + 0.8, -Math.PI * 0.8, { pose: 'sit', seat: 0.45 });
  // two worn armchairs by the street window, angled at each other (UI m30 'lobby chair': permanent lobby furniture)
  P.armchair(k, { x: x0 + 1.3, z: WALL_T + 0.75, yaw: Math.PI * 0.8 }, tint(M.fabricRust, '#6a3a2a'));
  P.armchair(k, { x: x0 + 2.5, z: WALL_T + 0.8, yaw: -Math.PI * 0.8 }, tint(M.fabricOlive, '#4a5238'));
  k.marker('wait', x0 + 1.3, 0.42, WALL_T + 0.75, 'armchair by the street window');
  // cutscene set dressing (UI shots/cine): shown only while the scene's flag is set (Interiors.setWorldState flag())
  // M2 (UI re-film: "the card on the desk ledge beside the crullers"): a bakery box open on the lobby side of the desk ledge,
  // three crullers in waxed paper, the string cut; shown only while the scene's flag is set
  k.variant('cine_m02_crullers', { all: ['cine.m02_crullers'] }, () => {
    const bx = cx - 0.29, bz = Math.min(cz1 - 0.6, Math.max(cz0 + 0.6, 3.36));
    k.box(bx - 0.1, 1.05, bz - 0.14, bx + 0.1, 1.13, bz + 0.14, tint(M.paper, '#f2ece0'), { occlude: false });   // the box
    k.box(bx - 0.095, 1.125, bz - 0.135, bx + 0.095, 1.128, bz + 0.135, tint(M.paper, '#e8e0cc'), { occlude: false });   // waxed paper
    k.box(bx + 0.1, 1.13, bz - 0.14, bx + 0.104, 1.4, bz + 0.14, tint(M.paper, '#f2ece0'), { occlude: false });   // the lid, up against the grille
    for (let q = 0; q < 3; q++) { const z = bz - 0.08 + q * 0.08; k.cyl(bx - 0.02 + (q % 2) * 0.03, 1.128, z, 0.04, 0.025, tint(M.wood, '#b8803a'), 10); k.cyl(bx - 0.02 + (q % 2) * 0.03, 1.152, z, 0.034, 0.004, tint(M.paper, '#f4ecdc'), 10); }   // crullers, a glaze on each
    k.box(bx - 0.1, 1.05, bz + 0.16, bx + 0.02, 1.052, bz + 0.24, tint(M.paper, '#f4f0e4'), { occlude: false });   // the card beside them
  });
  k.variant('cine_m22_broadcast', { all: ['cine.m22_lobby'] }, () => {         // M22 The Address: residents in rows facing the desk, Hollis's radio on the counter
    for (let row = 0; row < (k.low ? 2 : 3); row++) for (let q = 0; q < 3; q++) P.foldingChair(k, { x: cx - 2.0 - row * 0.9, z: (cz0 + cz1) / 2 - 0.9 + q * 0.9 + (row % 2) * 0.12, yaw: -Math.PI / 2 + (q - 1) * 0.12 });
    P.tableRadio(k, cx - 0.25, 1.05, (cz0 + cz1) / 2 + 0.5, Math.PI / 2);
  });
  k.marker('wait', x0 + 0.5, 0.42, WALL_T + 2.8, 'lobby sofa');
  // what a residential hotel's lobby gathers (oversight, 24 Dec): keys behind the desk, a cigarette machine, papers, ash stands, bags waiting for a
  // cab, prints on the long wall, caps on the columns. Local rolls only: the kit's streams end where they began
  if (!k.low) { const wr = k.wr as unknown as { s: number }, s0 = wr.s, face = cx - 0.15;
    S70.keyRack(k, { x: x1 - 0.004, z: cz1 + 0.62, yaw: Math.PI / 2 }, 1.2, 9, 6);
    P.cigaretteMachine(k, { x: face - 0.29, z: zl - 3.1, yaw: Math.PI / 2 }); S70.ashStand(k, face - 0.2, zl - 3.62);
    S70.newsRack(k, { x: face - 0.2, z: cz1 + 2.75, yaw: Math.PI / 2 }); S70.ashStand(k, x0 + 1.9, WALL_T + 1.18);
    S70.suitcase(k, { x: face - 0.17, z: cz1 + 0.55, yaw: Math.PI / 2 + 0.06 }, 0.62, 0.42, 0.18, undefined, { straps: true }); S70.suitcase(k, { x: face - 0.36, z: cz1 + 0.62, yaw: Math.PI / 2 - 0.12 }, 0.48, 0.33, 0.15, tint(M.vinylBrown, '#2f3a3c', { p: 1 }));
    for (const [z, y, w, h] of [[zl - 4.25, 1.85, 0.5, 0.62], [zl - 2.0, 1.95, 0.62, 0.48]]) S70.framed(k, face - 0.002, y, z, w, h, -1, 0);
    for (const z of [WALL_T + 2.4, WALL_T + 5.6]) if (z < zl - 1) for (const [y0, y1, e] of [[H - 0.34, H - 0.31, 0.3], [H - 0.16, H - 0.09, 0.31], [H - 0.09, H, 0.345]]) k.bbox(colX, (y0 + y1) / 2, z, e, (y1 - y0) / 2, e, 0, LOBBY_WALL, 0.008, { occlude: false });
    wr.s = s0; }
  { const ux = colX, uz = WALL_T + 4.0, UB = tint(M.steel, '#4a4840');   // v2: a dented steel sand urn: flared foot, body, a chrome bowl of grey sand and butts
    k.cyl(ux, 0, uz, 0.19, 0.04, UB, 16, { collide: true }); k.cyl(ux, 0.04, uz, 0.15, 0.6, UB, 16, { r1: 0.13 }); k.cyl(ux + 0.12, 0.3, uz + 0.04, 0.035, 0.12, tint(M.steel, '#3a3830'), 8);
    k.cyl(ux, 0.64, uz, 0.17, 0.05, tint(M.chrome, '#a8a498'), 16, { r1: 0.15 }); k.cyl(ux, 0.68, uz, 0.15, 0.008, tint(M.concrete, '#7a766a'), 16);
    for (let q = 0; q < 6; q++) { const a = q * 1.7; k.cyl(ux + Math.cos(a) * 0.08, 0.688, uz + Math.sin(a) * 0.08, 0.005, 0.03, tint(M.paper, q % 2 ? '#e8e0d0' : '#c8a070'), 5); } }
  // mailbox bank on the back wall with a wall clock above (Aberdeen), left of the elevator
  const ex = Math.max(x0 + 2.4, L.x0 - 1.6);
  // between the basement door (x0 + 0.45 to 1.4) and the elevator's frame
  const mx = x0 + 1.5, cols = Math.max(4, Math.min(12, Math.floor((ex - 0.72 - 0.06 - mx) / 0.14)));
  P.mailboxes(k, { x: mx, z: zl - 0.02, yaw: 0 }, cols, 6);
  S70.paper(k, 'corwin.notice_sale', mx + 0.24, 1.62, zl - 0.034, 0, -1, { when: { none: ['flag.vacate_notices'] } });   // the sale, taped over the boxes until M7: Bernard reads it aloud there (M2)
  k.slot('corwin_mailboxes', mx + cols * 0.07, 0, zl - 0.7, 0); k.slot('corwin_elevator', ex, 0, zl - 0.85, 0);   // scenes only (M2, M7): at his box, waiting for the car
  FS.fsPostcard(k, mx + 0.095 + (cols - 3) * 0.14, 1.04 + 4 * 0.16 + 0.02, zl - 0.025);   // foreshadow: Hollis's postcard, box 11B
  FS.fsDeskRequests(k, cx - 0.14, 1.06, (cz0 + cz1) / 2);   // foreshadow: the desk bell and the room list on the blotter
  P.wallClock(k, mx + cols * 0.07 + 0.03, 2.75, zl - 0.02, 0, -1);
  // elevator: brass gate look, floor dial; it works (engine Elevators.ts), serving the lobby, 9 and the top floor
  P.elevatorDoors(k, { x: ex, z: zl - 0.02, yaw: 0 }, 1.1, 2.25, tint(M.chrome, '#7a6a42'));
  for (let q = 0; q < 9; q++) k.box(ex - 0.5 + q * 0.125, 0.05, zl - 0.09, ex - 0.49 + q * 0.125, 2.2, zl - 0.07, tint(M.chrome, '#7a6a42'), { occlude: false });
  if (k.low) k.box(ex - 0.15, 1.3, zl - 0.1, ex + 0.15, 1.5, zl - 0.095, M.sign, { occlude: false }); else { k.box(ex - 0.12, 1.52, zl - 0.098, ex + 0.12, 1.6, zl - 0.094, M.woodDark, { occlude: false }); S70.numberPlate(k, ex, 1.56, zl - 0.098, 0, -1, 'ELEVATOR', 0.22, 0.062); }
  // light: shallow bowl pendants (one dead), a bare tube in the clerk's room that flickers
  const bowl = (x: number, z: number, I: number) => { k.cyl(x, H - 0.75, z, 0.008, 0.75, M.black, 4, { top: false }); k.cyl(x, H - 0.85, z, 0.12, 0.1, tint(M.chrome, '#b0a080'), 14, { r1: 0.48 }); if (I > 0) { k.cyl(x, H - 0.76, z, 0.44, 0.005, tint(M.bulb, '#ffe0b0', { e: 1.2 }), 14); k.light(x, H - 0.55, z, [1, 0.72, 0.46], I, 'neon'); k.light(x, H - 1.3, z, P.TUNGSTEN, I * 0.45, 'bulb'); } }; // uplighter: washes the ceiling, a little spills down
  bowl(colX - 0.4, WALL_T + 1.2, 2.4); bowl(colX - 0.4, WALL_T + 4.0, 0); bowl(colX - 0.4, WALL_T + 7.0, 2.0); if (zl - 1.4 > WALL_T + 8.5) bowl(colX - 0.4, zl - 1.4, 2.2);   // photoreal pass: tired 60 W bowls, pools not wash
  P.fluorescent(k, (cx + x1) / 2, (cz0 + cz1) / 2, H, 1.22, 2.0, Math.PI / 2, 1);
  // worn-grade storytelling (SRO, 1974): a bare tube screwed up beside the dead bowl; taped notices; burns; a dead palm; payphone
  P.fluorescent(k, colX + 0.5, WALL_T + 4.0, H, 1.22, 2.6, 0, 0);
  const notice = (x: number, y: number, z: number, nx: number, nz: number, w: number, h: number, id: string) => {
    k.box(x - (nz ? w / 2 : 0.002), y - h / 2, z - (nx ? w / 2 : 0.002), x + (nz ? w / 2 : 0.002), y + h / 2, z + (nx ? w / 2 : 0.002), tint(M.paper, '#e8dcc0'), { occlude: false });
    for (const [ox, oy] of [[-1, 1], [1, 1]]) k.box(x + (nz ? ox * w / 2 * 0.9 : 0) - 0.02, y + oy * h / 2 * 0.95 - 0.012, z + (nx ? ox * w / 2 * 0.9 : 0) - 0.02, x + (nz ? ox * w / 2 * 0.9 : 0) + 0.02, y + oy * h / 2 * 0.95 + 0.012, z + (nx ? ox * w / 2 * 0.9 : 0) + 0.02, tint(M.paper, '#c8c0a0'), { occlude: false });
    k.artSlot('notice', x + nx * 0.004, y, z + nz * 0.004, w, h, nx, nz, undefined, undefined, `int.corwin_notice_${id === 'rent_due' ? 'rent' : id}`);   // narrative's ingested notices (c422ac6e)
  };
  notice(cx - 0.155 - 0.004, 2.45, (cz0 + cz1) / 2, -1, 0, 0.3, 0.22, 'no_visitors');   // NO VISITORS AFTER 11 P.M. (text via narrative's prompt queue)
  notice(cx - 0.15 - 0.072 - 0.004, 0.75, cz0 + 0.6, -1, 0, 0.22, 0.28, 'rent_due');   // on the panelled counter front (photoreal pass)            // RENT DUE MONDAYS IN ADVANCE
  for (let q = 0; q < 14; q++) { const bx = r.range(x0 + 0.8, cx - 0.8), bz = r.range(WALL_T + 0.8, zl - 0.8), br = r.range(0.015, 0.035); k.cyl(bx, 0.0136, bz, br, 0.001, M.black, 6); } // cigarette burns
  // dead potted palm by the door: brown fronds drooping over a cracked pot
  const px = x0 + 0.5, pz = WALL_T + 0.7;
  k.cyl(px, 0, pz, 0.24, 0.45, tint(M.steel, '#6a5a44'), 10, { collide: true, r1: 0.28 });
  for (let q = 0; q < 6; q++) { const a2 = q * 1.05 + r.range(-0.2, 0.2); k.tube([px, 0.45, pz], [px + Math.cos(a2) * 0.45, r.range(0.55, 0.9), pz + Math.sin(a2) * 0.45], 0.012, tint(M.paper, '#6a5030'), 4); }
  G.wallPayphone(k, { x: x0 + 0.02, z: zl - 1.9, yaw: -Math.PI / 2 }, 'lobby payphone');
  S70.paper(k, 'corwin.phone_card', x0 + 0.002, 1.62, zl - 1.55, 1, 0); S70.paper(k, 'corwin.notice_mail', mx + cols * 0.07 + 0.03, 1.5, zl - 0.034, 0, -1);
  S70.paper(k, 'corwin.desk_bell', cx - 0.22, 1.0495, cz1 - 0.42, 0, 0, { flat: -Math.PI / 2 - 0.15 }); S70.paper(k, 'corwin.desk_rates', x1 - 0.004, 1.75, cz0 + 0.12, -1, 0); S70.paper(k, 'corwin.notice_fans', L.x0 + 0.02 - 0.32, 1.6, zl - 0.004, 0, -1);
  P.radiator(k, { x: cx - 0.17, z: zl - 0.9, yaw: Math.PI / 2 }, 0.9);
  k.marker('spawn', u.door.t, 0, WALL_T + 1.4, 'Corwin lobby');
  shadeArtCards(k, artStart, [x0 - 0.5, -0.5, WALL_T - 0.5, x1 + 0.5, H + 0.5, zl + 0.5]);   // v3: paper takes the room's light (kit/artShade.ts)
  // --- the stair to every floor; floors 9 (index 8) and 11 (index 10) are open
  const top = L.floors - 1, nine = Math.min(8, top - 1);
  // phone tier (oversight P0, 9 Dec): the eleven stair compartments, the shaft and the upper halls repeat floor after floor,
  // so on Low their big planes take a coarser baked-light grid. Same vertices at every edge and corner; colliders,
  // doors, treads and markers are untouched (the M1 climb is the same geometry, just fewer interior subdivisions)
  const tess0 = k.tess; if (k.low) k.tess = 2.2;
  const stairs = stairTower(c, L, lobby, [2, 4, nine, top]);   // 3 (index 2): the rent_day corridor; 5 (index 4): the condemned rear hall out of the machine room
  // the elevator works (engine Elevators.ts): lobby, 9 and the top floor; doors on each served corridor's back wall
  // M19 (narrative content/flags.json): Prentiss cuts the power; dead from M19 o1 until Teddy restores it in o2b. The stalled
  // car hangs at 3 in the shaft (the shaft climb); the lobby shows the OUT OF ORDER card while dead (art slot below)
  k.elevator('elevator', ex, zl + 0.75, [0, nine * L.fh, top * L.fh], { w: 1.4, d: 1.3, yaw: 0, labels: ['L', '9', `${L.floors}`], deadWhen: { all: ['flag.corwin_power_cut'], none: ['flag.corwin_power_restored'] }, deadY: 2 * L.fh - 2.4 });   // stalled between 2 and 3: its roof at the floor-3 sill
  // M19 o2b: the basement, the shaft climb and the machine room (corwinShaft.ts)
  buildCorwinShaft({ k, x0, zl, ex, fh: L.fh, roofY: L.floors * L.fh - 0.5, lobby, stairCellF5: stairs[4], towerDoorX: [L.x0 + 0.2, L.x0 + 1.1], uid: u.id });
  k.use(lobby);
  k.artSlot('notice', ex + 0.95, 1.5, zl - 0.03, 0.25, 0.32, 0, -1, 'elevator', undefined, 'int.corwin_notice_elevator'); k.art[k.art.length - 1].when = { all: ['flag.corwin_power_cut'], none: ['flag.corwin_power_restored'] }; // ELEVATOR OUT OF ORDER USE STAIRS: shown only while deadWhen holds (UI/engine reads the mover state)
  // rent_day foreshadow (narrative 2 Dec): rent notices (RENT DUE MONDAY, not eviction) slid under the doors along 3, one torn in half on the stair landing
  corridor(c, L, stairs[2], 2, '3', [], false, (rooms, y0, cz0, cz1) => FS.fsRentNotices(k, rooms.filter((_, i) => i % 3 !== 1).map((q) => ({ x: q.door + r.range(-0.2, 0.2), z: q.front ? cz0 + 0.12 : cz1 - 0.12, yaw: r.range(-0.4, 0.4) })), y0));
  k.use(stairs[2]); FS.fsRentTorn(k, L.x0 + 0.65, 2 * L.fh, L.zs + 0.35);
  corridor(c, L, stairs[nine], nine, '9', [{ label: '9F', open: true, dress: teddy }]);
  corridor(c, L, stairs[top], top, `${L.floors}`, [{ label: `${L.floors}04`, open: true, dress: (kk, rc, y) => tenant(kk, rc, y, 'Odessa') }, { label: `${L.floors}12`, open: true, dress: (kk, rc, y) => tenant(kk, rc, y, 'Hollis') }], true);
  k.tess = tess0;
  // child units (content/interiors.json parent = interior.corwin_lobby): inside() reports these ids as `unit` (engine 9 Dec:
  // Teddy's home check and audio's room tone key on interior.corwin_9f, not the cell name room_9F)
  k.cells.forEach((cc, i) => {
    if (cc.variant) return;
    if (cc.name === 'room_9F') k.unitOf(i, 'interior.corwin_9f');
    else if (cc.level === top && !cc.name.startsWith('fire_stair')) k.unitOf(i, 'interior.corwin_floor11');
    else if (cc.name === 'interior.corwin_basement') k.unitOf(i, 'interior.corwin_basement');
  });
  k.use(lobby);
}

/** win: the room's window span in x and its sill y, and which wall it is on (z0 facade or z1 airshaft) */
type Dress = (k: Kit, rc: [number, number, number, number], y0: number, win?: { x0: number; x1: number; sill: number; wall: 'z0' | 'z1' }) => void;
/** SRO corridor on floor f off the stair door: rooms both sides, numbered; listed rooms open and dressed. */
function corridor(c: GenCtx, L: ReturnType<typeof towerLayout>, stairCell: number, f: number, floorLabel: string, open: { label: string; open: boolean; dress: Dress }[], bathAndView = false, extra?: (rooms: { door: number; front: boolean }[], y0: number, cz0: number, cz1: number) => void) {
  const { k, unit: u, r } = c;
  const y0 = f * L.fh, H = Math.min(3.0, L.fh - 0.25);
  const dx0 = L.x0 + 0.2;
  const cz1 = L.zs - 0.15, cz0 = cz1 - 1.6;
  // corridor runs from the stair door along -x as far as the footprint allows
  const rc = fitRect(c.ring, [dx0 - 1, cz0, L.x1, cz1], [-30, cz0, L.x1, cz1], [], 0.3);
  const cx0 = rc[0];
  const cell = k.cell(`floor${floorLabel}_corridor`, [cx0, y0, cz0, L.x1, y0 + H, cz1], f);
  k.portalRect(stairCell, cell, dx0, cz1, dx0 + 0.9, cz1, y0, y0 + 2.1);
  // the elevator's doors on this floor (same x as the lobby's; the corridor's back wall is the lobby back-wall plane)
  const exE = Math.max(PARTY + 2.4, L.x0 - 1.6);
  k.at(y0, () => P.elevatorDoors(k, { x: exE, z: cz1 - 0.02, yaw: 0 }, 1.1, 2.25, tint(M.chrome, '#7a6a42')));
  // rooms in front (z < cz0) and behind (z > cz1, left of the stair tower), 3.0 m wide
  // the view window: back wall (local +z) when the tower lies more inward than sideways, else the corridor end wall
  const esbLx0 = (ESB.x - u.ox) * u.ux + (ESB.z - u.oz) * u.uz, esbLz0 = (ESB.x - u.ox) * u.nx + (ESB.z - u.oz) * u.nz;
  const viewBack = bathAndView && esbLz0 > Math.abs(esbLx0) * 0.6;
  // measured (docs/interiors/corwin_sightline.txt): the tower's upper shaft clears the neighbours only from the north face's
  // west half; the Broadway (east) end is blocked by taller neighbours. So the bay sits at the corridor end away from Broadway.
  const bayAtLeft = esbLx0 > 0;
  type Room = { label: string; rc: [number, number, number, number]; front: boolean; door: number };
  const rooms: Room[] = [];
  let n = 1;
  const front = fitRect(c.ring, [cx0, cz0 - 3, L.x1, cz0], [cx0, WALL_T, L.x1, cz0], [], 0.25);
  for (let x = front[2]; x - 2.9 >= front[0]; x -= 3.0) rooms.push({ label: `${floorLabel}${String(n++).padStart(2, '0')}`, rc: [x - 3.0 + 0.06, Math.max(WALL_T, front[1]), x - 0.06, cz0], front: true, door: x - 1.0 });
  const back = fitRect(c.ring, [cx0, cz1, L.x0 - 0.3, cz1 + 2.5], [cx0, cz1, L.x0 - 0.3, cz1 + 4.0], [], 0.25);
  const bx0 = back[0] + (viewBack && bayAtLeft ? 1.8 : 0), bx1 = back[2] - (viewBack && !bayAtLeft ? 1.8 : 0);
  if (back[3] - back[1] > 2.4) for (let x = bx0; x + 2.9 <= bx1; x += 3.0) rooms.push({ label: `${floorLabel}${String(n++).padStart(2, '0')}`, rc: [x + 0.06, cz1, x + 3.0 - 0.06, back[3]], front: false, door: x + 1.0 });
  // assign the story labels: requested labels replace the generic ones (9F is a letter on the 9th floor)
  for (let q = 0; q < open.length && q < rooms.length; q++) {
    // numbered labels take their number's slot; letter rooms (9F) are the cheap airshaft rooms at the back when there are any
    const firstBack = rooms.findIndex((rm) => !rm.front);
    const want = open[q].label; const at = /\d{2}$/.test(want) ? Math.min(rooms.length - 1, Math.max(0, parseInt(want.slice(-2), 10) - 1)) : firstBack >= 0 ? firstBack : Math.min(rooms.length - 1, 5);
    const free = (i: number) => !open.slice(0, q).some((o) => o.label === rooms[i].label);
    let i = at; while (!free(i) && i > 0) i--;
    rooms[i].label = want;
  }
  const bath = bathAndView && rooms.length > 3 ? [...rooms].reverse().find((q) => !open.some((o) => o.label === q.label)) ?? null : null;
  if (bath) bath.label = 'BATH';
  // corridor shell: walls with door openings on both sides
  const opsFront = rooms.filter((q) => q.front).map((q) => ({ s0: q.door - 0.45 - cx0, s1: q.door + 0.45 - cx0, y0, y1: y0 + 2.05, depth: 0.12 }));
  const opsBack = rooms.filter((q) => !q.front).map((q) => ({ s0: L.x1 - (q.door + 0.45), s1: L.x1 - (q.door - 0.45), y0, y1: y0 + 2.05, depth: 0.12 }));
  opsBack.push({ s0: L.x1 - (dx0 + 0.9), s1: L.x1 - dx0, y0, y1: y0 + 2.1, depth: 0 });
  const viewOps: { s0: number; s1: number; y0: number; y1: number }[] = [];
  // the corridor-end window: on the end wall that faces the Empire State (local x direction)
  const esbLx = (ESB.x - u.ox) * u.ux + (ESB.z - u.oz) * u.uz;
  const viewAtLeft = esbLx < 0;
  if (bathAndView && !viewBack) viewOps.push({ s0: 0.2, s1: 1.4, y0: y0 + 0.75, y1: y0 + 2.45 });
  // back-wall bay: a 1.5 m window in the corridor's back wall at the end nearest the tower
  const bayX0 = bayAtLeft ? cx0 + 0.15 : Math.max(cx0 + 0.15, exE - 0.9 - 1.65), bayX1 = bayX0 + 1.5;   // clear of the elevator shaft (exE +- 0.85): the passage used to run through it
  if (viewBack) opsBack.push({ s0: L.x1 - bayX1, s1: L.x1 - bayX0, y0, y1: y0 + 2.45, depth: 0.12 });
  k.floor(cx0, cz0, L.x1, cz1, y0, tint(M.lino, '#6a5a44'));
  k.box(cx0, y0 - 0.25, cz0, L.x1, y0, cz1, M.concrete, { collide: true, faces: 0b000100 });
  k.ceiling(cx0, cz0, L.x1, cz1, y0 + H, M.ceilingPlaster);
  k.wall(cx0, cz0, L.x1, cz0, y0, y0 + H, HALL_WALL, 1, opsFront);
  k.wall(L.x1, cz1, cx0, cz1, y0, y0 + H, HALL_WALL, 1, opsBack);
  k.wall(cx0, cz1, cx0, cz0, y0, y0 + H, HALL_WALL, 1, viewAtLeft ? viewOps : []);
  k.wall(L.x1, cz0, L.x1, cz1, y0, y0 + H, HALL_WALL, 1, viewAtLeft ? [] : viewOps);
  // v4: the corridor walls get the layered trim room() walls carry (rail, cornice, outlets, vent, a riser in the worn ones)
  k.trimEdge(cx0, cz0, L.x1, cz0, y0, y0 + H, opsFront, HALL_WALL, undefined, true);
  k.trimEdge(L.x1, cz1, cx0, cz1, y0, y0 + H, opsBack, HALL_WALL, undefined, false);
  k.trimEdge(cx0, cz1, cx0, cz0, y0, y0 + H, viewAtLeft ? viewOps : [], HALL_WALL, undefined, false);
  k.trimEdge(L.x1, cz0, L.x1, cz1, y0, y0 + H, viewAtLeft ? [] : viewOps, HALL_WALL, undefined, false);
  // corridor dressing (oversight queue: the corridors were bare planes): one piece in each wall gap between doors, cycling
  // radiator / framed notice / fire-hose cabinet / extinguisher / butt can / folding chair; papers and milk at some doors;
  // a lit EXIT over the stair door
  { const cr = k.rng, gapsOf = (xs: number[]) => { const d = [cx0 - 0.45, ...xs.sort((p, q) => p - q), L.x1 + 0.45], out: [number, number][] = []; for (let i = 0; i + 1 < d.length; i++) { const g0 = d[i] + 0.55, g1 = d[i + 1] - 0.55; if (g1 - g0 > 0.9) out.push([g0, g1]); } return out; };
    const front = gapsOf(rooms.filter((q) => q.front).map((q) => q.door)), backG = gapsOf([...rooms.filter((q) => !q.front).map((q) => q.door), dx0 + 0.45, ...(viewBack ? [(bayX0 + bayX1) / 2] : [])]);
    let n2 = 0;
    for (const [gaps, wz, side] of [[front, cz0, 1], [backG, cz1, -1]] as [[number, number][], number, number][]) for (const [g0, g1] of gaps) {
      const gx = (g0 + g1) / 2, yaw = side > 0 ? Math.PI : 0, kind = n2++ % 6, fz = wz + side * 0.02;
      k.at(y0, () => {
        if (kind === 0) P.radiator(k, { x: gx, z: wz + side * 0.12, yaw }, Math.min(1.0, g1 - g0 - 0.2));
        else if (kind === 2) { k.box(gx - 0.3, 1.0, Math.min(fz, fz + side * 0.2), gx + 0.3, 1.8, Math.max(fz, fz + side * 0.2), tint(M.paintRed, '#a82a20'), { occlude: false }); k.box(gx - 0.26, 1.04, Math.min(wz + side * 0.22, wz + side * 0.225), gx + 0.26, 1.76, Math.max(wz + side * 0.22, wz + side * 0.225), tint(M.glass, '#c8d0c8'), { glass: true, occlude: false }); k.tube([gx, 1.4, wz + side * 0.05], [gx, 1.4, wz + side * 0.18], 0.2, tint(M.paintRed, '#c8b890'), 14); }
        else if (kind === 3 && !k.low) S70.extinguisher(k, { x: gx, z: wz, yaw });
        else if (kind === 3) { k.cyl(gx, 0.85, wz + side * 0.1, 0.08, 0.48, tint(M.paintRed, '#b02018'), 10); k.cyl(gx, 1.33, wz + side * 0.1, 0.03, 0.08, M.black, 6); k.box(gx - 0.05, 1.1, Math.min(fz, fz + side * 0.02), gx + 0.05, 1.2, Math.max(fz, fz + side * 0.02), M.steel, { occlude: false }); }
        else if (kind === 4) { k.cyl(gx, 0, wz + side * 0.25, 0.13, 0.04, M.steel, 10); k.cyl(gx, 0.04, wz + side * 0.25, 0.04, 0.6, M.steel, 8); k.cyl(gx, 0.64, wz + side * 0.25, 0.14, 0.05, M.steel, 12, { r1: 0.11 }); }
        else if (kind === 5) P.foldingChair(k, { x: gx, z: wz + side * 0.35, yaw });
      });
      if (kind === 1) { k.box(gx - 0.32, y0 + 1.3, Math.min(fz, fz + side * 0.015), gx + 0.32, y0 + 1.85, Math.max(fz, fz + side * 0.015), tint(M.woodDark, '#5a3a24'), { occlude: false }); if (k.low) k.artSlot('notice', gx, y0 + 1.575, wz + side * 0.04, 0.56, 0.47, 0, side); else { k.box(gx - 0.29, y0 + 1.33, Math.min(wz + side * 0.035, wz + side * 0.039), gx + 0.29, y0 + 1.82, Math.max(wz + side * 0.035, wz + side * 0.039), tint(M.fabricBrown, '#8a6a44'), { occlude: false }); const top = floorLabel === '11'; S70.paper(k, top ? 'corwin.notice_fire' : 'corwin.notice_fans', gx - 0.14, y0 + 1.58, wz + side * 0.036, 0, side); S70.paper(k, 'corwin.notice_water', gx + 0.13, y0 + 1.56, wz + side * 0.036, 0, side); } }
    }
    for (const q of rooms) if (q.front ? cr.chance(0.35) : cr.chance(0.25)) { const pz = q.front ? cz0 + 0.3 : cz1 - 0.3; k.box(q.door - 0.18, y0 + 0.001, pz - 0.12, q.door + 0.12, y0 + 0.03, pz + 0.12, tint(M.paper, '#d8d0b8'), { occlude: false }); if (cr.chance(0.4)) k.cyl(q.door + 0.25, y0, pz, 0.04, 0.22, tint(M.glass, '#f0f0ea'), 8); }
    // v5: a worn runner down the middle (faded red, bare to the weave in a lane, frayed ends), a transom over every door
    // (pebbled glass in a dark frame, the number painted on it), a smudge on the wall over each radiator where a century of
    // shoulders and knuckles knocked for heat
    { const rz0 = cz0 + 0.38, rz1 = cz1 - 0.38, rx0 = cx0 + 0.35, rx1 = L.x1 - 0.35, RUN = tint(M.carpetRed, '#5a2420');
      const BRD = tint(M.carpetRed, '#8a6a3a'), up: [number, number, number] = [0, 1, 0];   // top faces only: an 8 mm runner shows no sides
      k.quad([rx0, y0 + 0.008, rz0], [rx1 - rx0, 0, 0], [0, 0, rz1 - rz0], up, RUN);
      for (const zb of [rz0 + 0.04, rz1 - 0.07]) k.quad([rx0, y0 + 0.0095, zb], [rx1 - rx0, 0, 0], [0, 0, 0.03], up, BRD);   // the border stripes
      wornLane(k, rx0 + 0.2, (rz0 + rz1) / 2, rx1 - 0.2, (rz0 + rz1) / 2, 0.32, y0 + 0.0098);
      if (!k.low) for (const ex of [rx0, rx1]) for (let q = 0; q < 5; q++) { const zq = rz0 + 0.05 + q * (rz1 - rz0 - 0.1) / 4, sg = ex === rx0 ? -1 : 1; k.box(Math.min(ex, ex + sg * 0.04), y0, zq - 0.006, Math.max(ex, ex + sg * 0.04), y0 + 0.004, zq + 0.006, tint(M.carpetRed, '#a08a6a'), { occlude: false }); }   // fringe
      for (const q of rooms) { const wz = q.front ? cz0 : cz1, sd = q.front ? 1 : -1, fq = (x0: number, x1: number, ya: number, yb: number, d: number, m: Mat) => k.quad([sd > 0 ? x0 : x1, ya, wz + sd * d], [(x1 - x0) * sd, 0, 0], [0, yb - ya, 0], [0, 0, sd], m, { tess: 99 });   // flat faces on the wall plane
        fq(q.door - 0.5, q.door + 0.5, y0 + 2.05, y0 + 2.48, 0.006, tint(M.woodDark, '#3a2618'));
        fq(q.door - 0.42, q.door + 0.42, y0 + 2.12, y0 + 2.42, 0.009, tint(M.glass, q.label === '9F' ? '#e8c890' : '#b8b8a8', { e: q.label === '9F' ? 0.35 : 0.06 }));   // his is lit
        }   // gilt numerals
      for (const [gaps, wz, side] of [[front, cz0, 1], [backG, cz1, -1]] as [[number, number][], number, number][]) gaps.forEach(([g0, g1], i) => { if ((i + (side < 0 ? front.length : 0)) % 6 === 0) smokeAbove(k, (g0 + g1) / 2, wz, 0, side, y0 + 0.65, y0 + 1.5, 0.7); });
    }
    k.box(dx0 + 0.18, y0 + 2.18, cz1 - 0.08, dx0 + 0.72, y0 + 2.38, cz1 - 0.02, tint(M.steel, '#3a3a36'), { occlude: false });
    k.box(dx0 + 0.21, y0 + 2.21, cz1 - 0.085, dx0 + 0.69, y0 + 2.35, cz1 - 0.08, tint(M.bulb, '#ff3020', { e: 2.6 }), { occlude: false });
    k.light(dx0 + 0.45, y0 + 2.1, cz1 - 0.35, [1.0, 0.22, 0.16], 0.55, 'neon');
  }
  if (viewBack) {
    // a short passage north from the corridor to the exterior wall, window at its end
    const pr = fitRect(c.ring, [bayX0, cz1, bayX1, cz1 + 0.5], [bayX0, cz1, bayX1, cz1 + 24], [], 0.15);
    const pz1 = Math.max(cz1 + 0.6, pr[3]);
    const pc = k.cell(`floor${floorLabel}_view`, [bayX0, y0, cz1, bayX1, y0 + H, pz1], f);
    k.portalRect(cell, pc, bayX1, cz1, bayX0, cz1, y0, y0 + 2.45);
    k.room(bayX0, cz1, bayX1, pz1, y0, y0 + H, { floor: tint(M.lino, '#6a5a44'), wall: HALL_WALL, ceiling: M.ceilingPlaster }, { z0: [{ s0: 0, s1: 1.5, y0, y1: y0 + 2.45 }], z1: [{ s0: 0.15, s1: 1.35, y0: y0 + 0.75, y1: y0 + 2.45, depth: 0.25 }] });
    k.portalRect(pc, -1, bayX1 - 0.15, pz1, bayX0 + 0.15, pz1, y0 + 0.75, y0 + 2.45);
    k.box(bayX0 + 0.15, y0 + 0.75, pz1 + 0.12, bayX1 - 0.15, y0 + 2.45, pz1 + 0.13, M.pane, { glass: true, occlude: false });
    k.box(bayX0 + 0.1, y0 + 0.72, pz1 - 0.2, bayX1 - 0.1, y0 + 0.76, pz1 + 0.1, M.woodDark, { occlude: false });
    k.box((bayX0 + bayX1) / 2 - 0.02, y0 + 0.75, pz1 + 0.1, (bayX0 + bayX1) / 2 + 0.02, y0 + 2.45, pz1 + 0.14, M.enamelCream, { occlude: false });
    k.at(y0, () => P.radiator(k, { x: bayX0 + 0.3, z: pz1 - 0.2, yaw: 0 }, 0.9));
    P.bareBulb(k, (bayX0 + bayX1) / 2, (cz1 + pz1) / 2, y0 + H, 0.8);
    k.marker('prop', (bayX0 + bayX1) / 2, y0, pz1 - 0.5, 'window to the Empire Estate Building');
    k.marker('wait', (bayX0 + bayX1) / 2, y0, pz1 - 0.5, 'the window at the end of the hall');
    k.use(cell);
  } else if (bathAndView) {
    const wx = viewAtLeft ? cx0 : L.x1, sgn = viewAtLeft ? 1 : -1;
    k.portalRect(cell, -1, wx, cz0 + 0.2, wx, cz0 + 1.4, y0 + 0.75, y0 + 2.45);
    k.box(wx - 0.01, y0 + 0.75, cz0 + 0.2, wx + 0.01, y0 + 2.45, cz0 + 1.4, M.pane, { glass: true, occlude: false });
    k.box(wx + sgn * 0.02, y0 + 0.78, cz0 + 0.3, wx + sgn * 0.25, y0 + 0.82, cz0 + 1.3, M.woodDark, { occlude: false });
    k.marker('prop', wx + sgn * 0.6, y0, cz0 + 0.8, 'window to the Empire Estate Building');
    k.marker('wait', wx + sgn * 0.6, y0, cz0 + 0.8, 'the window at the end of the hall');
  }
  for (let x = cx0 + 1.5; x < L.x1; x += 4) P.bareBulb(k, x, (cz0 + cz1) / 2, y0 + H, r.chance(0.2) ? 0.3 : 1.3);
  P.globeLight(k, (cx0 + L.x1) / 2 + 0.7, (cz0 + cz1) / 2, y0 + H, 1.8);   // oversight: one more pool partway down the corridor
  k.at(y0, () => G.wallPayphone(k, { x: L.x1 - 0.02, z: (cz0 + cz1) / 2, yaw: Math.PI / 2 }, `hall phone, floor ${floorLabel}`));
  k.marker('hide', cx0 + 0.4, y0, cz1 - 0.3, 'linen closet');
  k.marker('stash', cx0 + 0.3, y0 + 2.6, cz0 + 0.3, 'loose ceiling tile');
  // v4 art pass (9 Dec, M1/M2 floors): a worn lane down the runner from the stair door, nicotine under the ceiling, a dirt
  // band and water streaks on both long walls, the house notices taped up by the stair door and halfway along
  k.use(cell);
  wornLane(k, dx0 + 0.45, (cz0 + cz1) / 2, cx0 + 0.6, (cz0 + cz1) / 2, 0.75, y0);
  grime(k, cx0, cz0, L.x1, cz0, 0, 1, y0, y0 + H, 5); grime(k, L.x1, cz1, cx0, cz1, 0, -1, y0, y0 + H, 5);
  k.artSlot('notice', dx0 + 1.6, y0 + 1.55, cz1 - 0.006, 0.28, 0.36, 0, -1, undefined, undefined, 'int.corwin_notice_rules');       // HOUSE RULES (narrative copy)
  k.artSlot('notice', (cx0 + L.x1) / 2 - 1.5, y0 + 1.5, cz0 + 0.006, 0.3, 0.22, 0, 1, undefined, undefined, 'int.corwin_notice_bath');   // BATH ON THIS FLOOR (narrative copy)
  if (bathAndView && !k.low) { const b = rooms.find((q) => q.label === 'BATH'); if (b) S70.paper(k, 'corwin.f11_ladies', b.door + (b.front ? 0.66 : -0.66), y0 + 1.6, b.front ? cz0 + 0.004 : cz1 - 0.004, 0, b.front ? 1 : -1); }
  // M2 (narrative 3c748339): Mr. Hollis's worn armchair, out in the hall by his door for the breeze, back to the wall on the
  // blind side of the door (the way past stays 0.75 m). It stays for the whole game, also after he dies in M19
  { const h = rooms.find((q) => q.front && q.label === `${floorLabel}12`);
    const wr = k.wr as unknown as { s: number }, s0 = wr.s;   // the chair's wear rolls are its own: the rooms after it keep theirs
    if (h && open.some((o) => o.label === h.label)) {
      const ax = h.door - 1.02, az = cz0 + 0.46, FAB = tint(M.fabricBrown, '#8a6a48'), BARE = tint(M.fabricBrown, '#a07c56'), up: [number, number, number] = [0, 1, 0];
      k.at(y0, () => P.armchair(k, { x: ax, z: az, yaw: Math.PI }, FAB));
      for (const s of [-1, 1]) k.quad([ax + s * 0.335 - 0.035, y0 + 0.676, az + 0.08], [0.07, 0, 0], [0, 0, 0.2], up, BARE, { tess: 99 });   // arms rubbed to the weave
      k.quad([ax - 0.17, y0 + 0.485, az - 0.08], [0.33, 0, 0], [0, 0, 0.3], up, tint(M.fabricBrown, '#70543a'), { tess: 99 });
      // the two men who try to carry it off (M2): one at each side of it, facing it; empty unless a scene fills them
      for (const [n, e] of [['mover_one', -1], ['mover_two', 1]] as [string, number][]) k.slot(n, ax + e * 0.78, y0, az + 0.3, -e * Math.PI / 2);
    }
    wr.s = s0; }
  // doors and rooms
  for (const q of rooms) {
    const story = open.find((o) => o.label === q.label);
    const isOpen = !!story || (q === bath);
    const hx = q.front ? q.door + 0.45 : q.door - 0.45, hz = q.front ? cz0 + 0.03 : cz1 - 0.03;
    k.door(`${u.id}:room${q.label}`, hx, y0, hz, 0.9, 2.05, q.front ? Math.PI : 0, q.front ? -1 : -1, { locked: !isOpen, cellA: cell, cellB: -1, mat: tint(M.paintBrown, '#5a3a2a'), key: `key.corwin.${q.label}` });
    // Teddy's new locks on eleven, once he has seen the surcharge list (M4): a bright cylinder over the worn one, raw wood round the fresh hole.
    // On the doors that stay shut; the few that open would leave theirs hanging in the air
    if (!isOpen && q.label.startsWith('11')) k.variant(`new_lock_${q.label}`, { all: ['flag.saw_surcharge'] }, () => { const lx = hx + (q.front ? -0.805 : 0.805), s1 = q.front ? 1 : -1, f = hz + s1 * 0.045, y = y0 + 1.24;
      k.tube([lx, y, f], [lx, y, f + s1 * 0.0025], 0.034, tint(M.woodLight, '#c49a66'), 12); k.tube([lx, y, f], [lx, y, f + s1 * 0.013], 0.023, tint(M.chrome, '#d8b04c'), 14); k.box(lx - 0.0015, y - 0.009, f + s1 * 0.013 - 0.0008, lx + 0.0015, y + 0.009, f + s1 * 0.013 + 0.0008, M.black, { occlude: false }); });
    if (!k.low) S70.numberPlate(k, q.door, y0 + 2.2, q.front ? cz0 + 0.012 : cz1 - 0.012, 0, q.front ? 1 : -1, q.label);
    else k.box(q.door - 0.1, y0 + 2.12, (q.front ? cz0 + 0.015 : cz1 - 0.015) - 0.005, q.door + 0.1, y0 + 2.22, (q.front ? cz0 + 0.015 : cz1 - 0.015) + 0.005, tint(M.chrome, '#b08a4a'), { occlude: false });
    if (!isOpen) continue;
    // deep front strips (the Corwin's front zone runs ~10 m from facade to corridor): SRO rooms are about 3 x 3.8 m,
    // so the room keeps the facade window and a 1 m private passage runs from the corridor door to it
    let dz = q.front ? q.rc[3] : q.rc[1];
    if (q.front && q.rc[3] - q.rc[1] > 4.6) {
      const roomZ1 = q.rc[1] + 3.8, px0 = q.door - 0.5, px1 = q.door + 0.5;
      const pcell = k.cell(`passage_${q.label}`, [px0, y0, roomZ1, px1, y0 + H, q.rc[3]], f);
      k.room(px0, roomZ1, px1, q.rc[3], y0, y0 + H, { floor: tint(M.planksWorn, '#4a3424'), wall: NICOTINE, ceiling: M.ceilingPlaster }, {}, { skip: ['z0', 'z1'] });
      k.portalRect(cell, pcell, q.door - 0.45, q.rc[3], q.door + 0.45, q.rc[3], y0, y0 + 2.05);
      P.bareBulb(k, q.door, (roomZ1 + q.rc[3]) / 2, y0 + H, 0.5);
      q.rc = [q.rc[0], q.rc[1], q.rc[2], roomZ1];
      dz = roomZ1;
      k.use(cell);
      const rcell0 = k.cell(`room_${q.label}`, [q.rc[0], y0, q.rc[1], q.rc[2], y0 + H, q.rc[3]], f);
      k.portalRect(pcell, rcell0, q.door - 0.45, dz, q.door + 0.45, dz, y0, y0 + 2.05);
    }
    const rcell = q.front && k.cells[k.cur]?.name === `room_${q.label}` ? k.cur : k.cell(`room_${q.label}`, [q.rc[0], y0, q.rc[1], q.rc[2], y0 + H, q.rc[3]], f);
    if (dz === (q.front ? q.rc[3] : q.rc[1]) && !k.cells.some((cc) => cc.name === `passage_${q.label}`)) k.portalRect(cell, rcell, q.door - 0.45, dz, q.door + 0.45, dz, y0, y0 + 2.05);
    const roomOps = { s0: q.front ? q.door - 0.45 - q.rc[0] : q.rc[2] - (q.door + 0.45), s1: q.front ? q.door + 0.45 - q.rc[0] : q.rc[2] - (q.door - 0.45), y0, y1: y0 + 2.05 };
    const atFacade = q.front && q.rc[1] <= WALL_T + 0.3;
    const bw = bayWindowSpans(c, q.rc[0], q.rc[2])[0] ?? [q.rc[0] + 1.0, q.rc[0] + 2.0]; const [wy0, wy1] = floorWindowY(c, f);
    const win = { s0: bw[0] - q.rc[0], s1: bw[1] - q.rc[0], y0: Math.max(y0 + 0.3, wy0), y1: Math.min(y0 + H - 0.2, wy1) };
    if (q === bath) {
      k.room(q.rc[0], q.rc[1], q.rc[2], q.rc[3], y0, y0 + H, { floor: M.hexWhite, wall: M.subway, ceiling: M.ceilingPlaster }, q.front ? { z1: [{ ...roomOps, s0: q.rc[2] - (q.door + 0.45), s1: q.rc[2] - (q.door - 0.45) }] } : { z0: [roomOps] });
      bathroom(k, q.rc, y0);
    } else {
      // front rooms: door in the z1 wall (runs from x1 to x0), window in z0 (facade); back rooms: door in z0, airshaft window in z1
      const ops = q.front ? { z1: [{ ...roomOps, s0: q.rc[2] - (q.door + 0.45), s1: q.rc[2] - (q.door - 0.45) }], ...(atFacade ? { z0: [win] } : {}) } : { z0: [roomOps], z1: [{ s0: (q.rc[2] - q.rc[0]) - 2.0, s1: (q.rc[2] - q.rc[0]) - 1.0, y0: win.y0, y1: win.y1 }] };
      k.room(q.rc[0], q.rc[1], q.rc[2], q.rc[3], y0, y0 + H, { floor: tint(M.planksWorn, '#4a3424'), wall: r.pick([NICOTINE, tint(M.wallpaper, '#a59a84'), tint(M.plasterGreen, '#969b8e')]), ceiling: M.ceilingPlaster }, ops);
      if (atFacade) { k.portalRect(rcell, -1, q.rc[0] + win.s0, q.rc[1], q.rc[0] + win.s1, q.rc[1], win.y0, win.y1); k.box(q.rc[0] + win.s0, win.y0, q.rc[1] - 0.02, q.rc[0] + win.s1, win.y1, q.rc[1] - 0.01, M.pane, { glass: true, occlude: false }); }
      if (!q.front) { const wx0 = q.rc[2] - 2.0, wx1 = q.rc[2] - 1.0; k.portalRect(rcell, -1, wx0, q.rc[3], wx1, q.rc[3], win.y0, win.y1); k.box(wx0, win.y0, q.rc[3] + 0.01, wx1, win.y1, q.rc[3] + 0.02, M.pane, { glass: true, occlude: false }); }   // v5: the airshaft window carries daylight, the night glow and the sun patch
      story!.dress(k, q.rc, y0, q.front ? (atFacade ? { x0: q.rc[0] + win.s0, x1: q.rc[0] + win.s1, sill: win.y0, wall: 'z0' } : undefined) : { x0: q.rc[2] - 2.0, x1: q.rc[2] - 1.0, sill: win.y0, wall: 'z1' });
      sroDress(k, q.rc, y0, H, q.front ? (atFacade ? { x0: q.rc[0] + win.s0, x1: q.rc[0] + win.s1, top: win.y1, z: q.rc[1], nz: 1 } : undefined) : { x0: q.rc[2] - 2.0, x1: q.rc[2] - 1.0, top: win.y1, z: q.rc[3], nz: -1 }, q.front ? { z: q.rc[3], x: q.door } : { z: q.rc[1], x: q.door });
    }
    // the bathroom gets a porcelain ceiling fixture and a mirror sconce (white tile reads cold and bright, not murky)
    if (q === bath) { P.globeLight(k, (q.rc[0] + q.rc[2]) / 2, (q.rc[1] + q.rc[3]) / 2, y0 + H, 2.4); k.light(q.rc[0] + 0.5, y0 + 1.9, q.rc[1] + 0.25, [1, 0.92, 0.8], 0.9, 'bulb'); }
    else P.bareBulb(k, (q.rc[0] + q.rc[2]) / 2, (q.rc[1] + q.rc[3]) / 2, y0 + H, q.label === '9F' ? 0.12 : 1.35);   // v5.1: 9F's ceiling bulb is off; his fringed lamp is the key
    k.use(cell);
  }
  if (extra) { k.use(cell); extra(rooms, y0, cz0, cz1); }
  k.use(stairCell);
}

/** Art pass v2 (3 Dec): what every lived-in SRO room has on top of its story dressing, kept to the walls and the free
 *  strip beside the bed so it never fights the story props: a picture rail, a shelf over the bed (canned goods, a jar of
 *  coffee, paperbacks, an alarm clock), coat hooks with a coat, a curtain on a wire, a rag rug, a cardboard suitcase,
 *  empties by the bed, a calendar. Skips anything within a metre of the door. */
function sroDress(k: Kit, rc: [number, number, number, number], y0: number, H: number, win: { x0: number; x1: number; top: number; z: number; nz: number } | undefined, door: { x: number; z: number }) {
  const [x0, z0, x1, z1] = rc, r = k.rng, D2 = (x: number, z: number) => Math.hypot(x - door.x, z - door.z) > 1.0;
  DM.railRound(k, rc, y0 + 2.15, tint(M.woodDark, '#5a3a24'));
  // the shelf on the x0 wall over the bed
  const sz0 = z0 + 0.5, sz1 = Math.min(z1 - 0.8, sz0 + 0.9);
  if (sz1 - sz0 > 0.5 && D2(x0, (sz0 + sz1) / 2)) {
    k.box(x0, y0 + 1.6, sz0, x0 + 0.22, y0 + 1.625, sz1, tint(M.wood, '#7a5a3a'), { occlude: false });
    for (const bz of [sz0 + 0.1, sz1 - 0.1]) k.box(x0, y0 + 1.45, bz - 0.01, x0 + 0.18, y0 + 1.6, bz + 0.01, tint(M.steel, '#3a3a36'), { occlude: false });
    let z = sz0 + 0.06;
    for (let q = 0; q < 3; q++, z += 0.1) k.cyl(x0 + 0.1, y0 + 1.625, z, 0.038, 0.11, tint(M.paintRed, r.pick(['#c83a2a', '#e8c040', '#3a6ac8', '#e8e0d0'])), 8);
    k.cyl(x0 + 0.1, y0 + 1.625, z + 0.02, 0.05, 0.14, tint(M.glass, '#4a3020'), 10); z += 0.14;
    for (let q = 0; q < 4 && z < sz1 - 0.12; q++, z += 0.035) k.box(x0 + 0.04, y0 + 1.625, z, x0 + 0.17, y0 + 1.8 + (q % 2) * 0.02, z + 0.03, tint(M.paper, r.pick(['#c84a2a', '#2a5a8a', '#e8d870', '#3a3a3a'])), { occlude: false });
    if (z < sz1 - 0.1) { k.cyl(x0 + 0.1, y0 + 1.625, z + 0.06, 0.045, 0.08, tint(M.chrome, '#c8c0a8'), 10); }
  }
  // coat hooks on the x1 wall toward the window end, with a coat
  { const hz = z0 + 0.5; if (D2(x1, hz) && hz + 0.5 < z1 - 1.3) { k.box(x1 - 0.025, y0 + 1.7, hz, x1, y0 + 1.78, hz + 0.6, tint(M.wood, '#7a5a3a'), { occlude: false }); for (let q = 0; q < 3; q++) k.tube([x1 - 0.02, y0 + 1.74, hz + 0.1 + q * 0.2], [x1 - 0.1, y0 + 1.76, hz + 0.1 + q * 0.2], 0.008, M.chrome, 4); DR.hangingCoat(k, x1 - 0.13, y0 + 1.75, hz + 0.3, Math.PI / 2); } }   // on the hook tips (validator: it hung 8 cm off them)
  // a curtain on a wire over the window
  if (win) { const zc = win.z + win.nz * 0.06; k.tube([win.x0 - 0.15, win.top + 0.08, zc], [win.x1 + 0.15, win.top + 0.08, zc], 0.004, M.steel, 4); k.box(win.x0 - 0.15, win.top - 0.9, Math.min(zc, zc + win.nz * 0.02), win.x0 + 0.25, win.top + 0.06, Math.max(zc, zc + win.nz * 0.02), tint(M.paper, r.pick(['#d8c8a0', '#c8b8a8', '#a8b8a0'])), { occlude: false }); }
  k.at(y0, () => {
    k.box(x0 + 1.08, 0.004, z0 + 0.7, x0 + 1.7, 0.012, z0 + 1.7, tint(M.fabricRust, r.pick(['#8a5a4a', '#5a6a7a', '#7a6a4a'])), { occlude: false });   // rag rug
    if (D2(x0 + 1.3, z0 + 0.4)) { k.bbox(x0 + 1.3, 0.22, z0 + 0.32, 0.3, 0.2, 0.09, 0, tint(M.paper, '#8a6a4a'), 0.015, { collide: 'cover' }); k.box(x0 + 1.22, 0.42, z0 + 0.3, x0 + 1.38, 0.45, z0 + 0.34, M.black, { occlude: false }); }   // cardboard suitcase
    for (let q = 0; q < r.int(1, 4); q++) k.cyl(x0 + 1.1 + q * 0.08, 0, z0 + 2.2 + (q % 2) * 0.06, 0.035, 0.24, tint(M.glass, r.pick(['#3a6a3a', '#6a4a2a'])), 8);   // empties
  });
  DM.wallCalendar(k, x1 - 0.01, y0 + 1.5, Math.min(z1 - 1.4, z0 + 1.6), -1, 0, r.pick(['#c8783a', '#5a8ab8', '#8a5a9a']));
  // v4: grime on the walls, nicotine at the ceiling, a lane worn from the door to the bed
  grime(k, x0, z0, x0, z1, 1, 0, y0, y0 + H, 2); grime(k, x1, z1, x1, z0, -1, 0, y0, y0 + H, 2);
  wornLane(k, door.x, door.z, x0 + 1.15, (z0 + z1) / 2, 0.55, y0);
}
/** Nicotine under the ceiling plus the dirt band and water streaks, on an axis-aligned wall with outward normal (nx, nz). */
function grime(k: Kit, ax: number, az: number, bx: number, bz: number, nx: number, nz: number, y0: number, y1: number, streaks: number) {
  smokeStain(k, ax, az, bx, bz, nx, nz, y1 - 1.4, y1 - 0.02);
  if (!k.low) wallGrime(k, ax, az, bx, bz, nx, nz, y0, y1, streaks);   // Low (phone budget, Corwin at the line): the decal only
}

function bathroom(k: Kit, rc: [number, number, number, number], y0: number) {
  const [x0, z0, x1, z1] = rc;
  k.at(y0, () => G.clawfootTub(k, { x: x0 + 0.95, z: z1 - 0.45, yaw: 0 }));
  for (let q = 0; q < 2; q++) { const x = x1 - 0.5 - q * 0.9; k.box(x - 0.42, y0, z0 + 0.1, x - 0.4, y0 + 1.9, z0 + 1.3, M.paintGrey, { occlude: false }); k.at(y0, () => G.highTankToilet(k, { x, z: z0 + 0.4, yaw: Math.PI })); }
  k.at(y0, () => P.sink(k, { x: x0 + 0.5, z: z0 + 0.35, yaw: Math.PI }));
  P.mirror(k, { x: x0 + 0.5, z: z0 + 0.02, yaw: Math.PI }, 0.45, 0.6, y0 + 1.2);
  k.marker('hide', x1 - 0.5, y0, z0 + 0.6, 'toilet stall');
}

/** A tenant's room: iron bed, sink, dresser, chair, hot plate; named for markers. */
function tenant(k: Kit, rc: [number, number, number, number], y0: number, who: string) {
  const [x0, z0, x1, z1] = rc, r = k.rng;
  const spread = r.pick([M.fabricRust, M.fabricOlive, tint(M.fabricCamel, '#9a8a6a')]);
  k.at(y0, () => {
    P.bed(k, { x: x0 + 0.55, z: z0 + 0.3, yaw: 0 }, 0.95, Math.min(1.95, z1 - z0 - 1.4), spread);
    P.sink(k, { x: x1 - 0.35, z: z1 - 0.9, yaw: Math.PI / 2 });
    P.dresser(k, { x: x1 - 0.55, z: z0 + 0.35, yaw: Math.PI }, 0.9);
    P.chair(k, { x: x0 + 1.8, z: z1 - 1.2, yaw: 0 });
  });
  k.marker('prop', (x0 + x1) / 2, y0, (z0 + z1) / 2, `${who}'s room`);
  k.marker('burglary', x1 - 0.55, y0, z0 + 0.6, `${who}'s dresser`);
  k.slot(`resident_${who.toLowerCase()}`, x0 + 1.8, y0, z1 - 1.2, Math.PI);
  if (who === 'Hollis') {
    k.slot('hollis_bed', x0 + 0.86, y0, z0 + 1.3, Math.PI / 2, { pose: 'sit', seat: 0.5 });   // on the edge of his bed, facing the room (M2 o4); empty unless a scene fills it
    // M19, from the main switch on until the wake: he lies in it, the blanket drawn up (the bed was empty while they closed his eyes)
    k.variant('hollis_in_bed', { all: ['flag.corwin_power_restored'], none: ['flag.hollis_dead'] }, () => { const bx = x0 + 0.53, bz = z0 + 0.3, W = tint(M.fabricOlive, '#6a6450');
      k.bbox(bx, y0 + 0.64, bz + 0.2, 0.12, 0.09, 0.13, 0.15, W, 0.07); k.bbox(bx, y0 + 0.62, bz + 0.62, 0.25, 0.11, 0.33, 0, W, 0.09); k.bbox(bx, y0 + 0.6, bz + 1.15, 0.2, 0.08, 0.36, 0.04, W, 0.07); k.bbox(bx + 0.02, y0 + 0.62, bz + 1.55, 0.13, 0.1, 0.09, 0, W, 0.06); });
    P.tableRadio(k, x1 - 0.62, y0 + 0.95, z0 + 0.3, Math.PI); k.marker('prop', x1 - 0.6, y0 + 1.0, z0 + 0.3, "Hollis's radio");
    // UI M2 s4 (narrative 3c748339: postcards pinned to the wall, no mirror): two loose rows over the dresser, a few askew,
    // a gap where one has come down onto the dresser top
    const mx = x1 - 0.55, my = y0 + 1.22, wz = z0 + 0.012;
    const PIC = ['#4a7aa8', '#c8963a', '#3a7a5a', '#b84a3a', '#5a8ab8', '#d8b860', '#6a5a8a'];
    const cards: [number, number][] = [[-0.36, 0.42], [-0.19, 0.45], [-0.02, 0.41], [0.15, 0.46], [0.32, 0.42], [-0.33, 0.24], [-0.17, 0.27], [0.17, 0.25], [0.34, 0.22], [-0.24, 0.07], [-0.06, 0.09], [0.24, 0.05]];
    cards.forEach(([dx, dy], q) => { if (k.low && q % 2) return; const cx2 = mx + dx, cy = my + dy, wide = q % 3 !== 1, hw = wide ? 0.07 : 0.045, hh = wide ? 0.045 : 0.07;
      k.box(cx2 - hw, cy - hh, wz, cx2 + hw, cy + hh, wz + 0.002, tint(M.paper, '#ece0c4'), { occlude: false });
      k.box(cx2 - hw + 0.008, cy - hh + 0.008, wz + 0.002, cx2 + hw - 0.008, cy + hh - 0.008, wz + 0.003, tint(M.paper, PIC[q % PIC.length]), { occlude: false });
      if (!k.low) k.box(cx2 - 0.004, cy + hh - 0.014, wz + 0.003, cx2 + 0.004, cy + hh - 0.006, wz + 0.008, tint(M.paintRed, '#c83028'), { occlude: false }); });   // the pin
    k.box(mx + 0.12, y0 + 0.951, z0 + 0.12, mx + 0.26, y0 + 0.953, z0 + 0.21, tint(M.paper, '#ece0c4'), { occlude: false });
  }
}

/** Teddy Arce, room 9F (content/homes.json portrait; act 1 state). Eight by ten, window onto an airshaft. */
function teddy(k: Kit, rc: [number, number, number, number], y0: number, win?: { x0: number; x1: number; sill: number; wall: 'z0' | 'z1' }) {
  const [x0, z0, x1, z1] = rc;
  const bedL = Math.min(1.95, z1 - z0 - 1.3), CHEN = tint(M.fabricOlive, '#efe3c4');   // v5: a cream chenille spread (the army blanket under it)
  k.at(y0, () => P.bed(k, { x: x0 + 0.55, z: z0 + 0.25, yaw: 0 }, 0.95, bedL, CHEN));
  // the spread hangs over both long sides and sags into the middle of the mattress (a shallow trough where he sleeps)
  for (const sx of [-1, 1]) k.box(x0 + 0.55 + sx * 0.462 - 0.006, y0 + 0.3, z0 + 0.75, x0 + 0.55 + sx * 0.462 + 0.006, y0 + 0.557, z0 + 0.25 + bedL - 0.02, CHEN, { occlude: false });
  k.box(x0 + 0.088, y0 + 0.552, z0 + 0.75, x0 + 1.012, y0 + 0.557, z0 + 0.25 + bedL - 0.02, CHEN, { occlude: false });   // the spread over the whole top
  k.box(x0 + 0.3, y0 + 0.5575, z0 + 1.1, x0 + 0.8, y0 + 0.559, z0 + 0.25 + bedL - 0.4, tint(M.fabricOlive, '#ddd0b0'), { occlude: false });   // the trough, a shade darker
  if (!k.low) for (let q = 0; q < 14; q++) k.box(x0 + 0.08 + (q % 2) * 0.935, y0 + 0.27, z0 + 0.8 + Math.floor(q / 2) * ((bedL - 0.6) / 7), x0 + 0.085 + (q % 2) * 0.935, y0 + 0.31, z0 + 0.82 + Math.floor(q / 2) * ((bedL - 0.6) / 7), CHEN, { occlude: false });   // the fringe tufts
  k.at(y0, () => SG.turnDown(k, { x: x0 + 0.55, z: z0 + 0.25, yaw: 0 }, 0.95, 0.5, '#e4dfcc'));
  // v5.1 (oversight: "the chenille and sag don't read"): the tufted rows down the spread, raised ridges and shadowed
  // grooves (top faces only); a dent in the pillow where his head goes
  { const up: [number, number, number] = [0, 1, 0], za = z0 + 0.8, zb = z0 + 0.25 + bedL - 0.06, pitch = k.low ? 0.16 : 0.08;
    for (let x = x0 + 0.13; x < x0 + 0.98; x += pitch) { k.quad([x, y0 + 0.5605, za], [0.014, 0, 0], [0, 0, zb - za], up, tint(M.fabricOlive, '#fbf2dc'), { tess: 0.6 }); k.quad([x + pitch / 2, y0 + 0.5603, za], [0.01, 0, 0], [0, 0, zb - za], up, tint(M.fabricOlive, '#b8ab8c'), { tess: 0.6 }); }
    k.quad([x0 + 0.4, y0 + 0.6515, z0 + 0.36], [0.3, 0, 0], [0, 0, 0.22], up, tint(M.enamelWhite, '#a89c80'), { tess: 99 }); }
  k.lampDayOf(k.cur, 0.06, { tint: [0.97, 1, 1.05] }).fillOf(k.cur, 0.55, 7);   // morning: a cool, flat airshaft daylight (oversight: ~60-70% of the night's brightness, no pool)   // his lamps are off by day (the airshaft light only); at night the fringed lamp is the key and the rest falls dark   // the sheet turned back over the army blanket, a pillow
  // army footlocker as a table, with the nightstick inside (act 1)
  const fx = x0 + 1.6, fz = z1 - 0.9;
  k.box(fx - 0.45, y0, fz - 0.25, fx + 0.45, y0 + 0.42, fz + 0.25, tint(M.paintDarkGreen, '#3a4a32'), { collide: 'cover' });
  // v5.1 (oversight: "give it a reason"): it reads as an army footlocker: a darker lid band, brass corner caps and hasp,
  // the stencilled name and serial on the front, his photo standing in a frame on the lid
  k.box(fx - 0.455, y0 + 0.34, fz - 0.255, fx + 0.455, y0 + 0.42, fz + 0.255, tint(M.paintDarkGreen, '#2e3a28'), { occlude: false });
  for (const [cx, cz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]] as [number, number][]) { k.box(fx + cx * 0.455 - 0.035, y0 + 0.37, fz + cz * 0.255 - 0.035, fx + cx * 0.455 + 0.035, y0 + 0.425, fz + cz * 0.255 + 0.035, tint(M.chrome, '#a08040'), { occlude: false }); if (!k.low) k.box(fx + cx * 0.455 - 0.035, y0, fz + cz * 0.255 - 0.035, fx + cx * 0.455 + 0.035, y0 + 0.05, fz + cz * 0.255 + 0.035, tint(M.chrome, '#a08040'), { occlude: false }); }
  k.box(fx - 0.04, y0 + 0.28, fz + 0.255, fx + 0.04, y0 + 0.38, fz + 0.27, tint(M.chrome, '#a08040'), { occlude: false });   // the hasp
  k.box(fx - 0.3, y0 + 0.19, fz + 0.2555, fx + 0.3, y0 + 0.235, fz + 0.257, tint(M.paper, '#e8e4d8'), { occlude: false });   // stencil: the name
  k.box(fx - 0.2, y0 + 0.12, fz + 0.2555, fx + 0.2, y0 + 0.15, fz + 0.257, tint(M.paper, '#e8e4d8'), { occlude: false });   // and the serial
  // his academy class photo, standing in a frame on the lid (it lay flat on a sheet of paper and read as a box on the floor)
  k.box(fx - 0.38, y0 + 0.42, fz - 0.1, fx - 0.12, y0 + 0.63, fz - 0.08, tint(M.woodDark, '#2a1a10'), { occlude: false });
  k.box(fx - 0.26, y0 + 0.42, fz - 0.2, fx - 0.24, y0 + 0.44, fz - 0.1, tint(M.woodDark, '#2a1a10'), { occlude: false });   // its easel leg
  k.artSlot('photo', fx - 0.25, y0 + 0.525, fz - 0.078, 0.22, 0.17, 0, 1, undefined, undefined, 'int.teddy_academy_photo');
  k.artSlot('calendar', x0 + 0.03, y0 + 1.5, z0 + 2.0, 0.3, 0.45, 1, 0, undefined, undefined, 'int.teddy_calendar');   // KRAUSE HARDWARE · JULY 1974
  k.marker('stash', fx, y0 + 0.2, fz, 'footlocker (nightstick, act 1)');
  // a slat-back kitchen chair pulled up to the footlocker (CC0 model, Poly Haven painted_wooden_chair_01)
  // v5.1: on the bed side (it stood in the doorway view, clipping the lens), and built from kit geometry so the baked room
  // light (lamp off by day, on at night) lights it: the CC0 glTF chair caught the city's sun and sky through the walls
  { const cf = { x: fx - 0.75, z: fz - 0.15, yaw: Math.PI / 2 - 0.25 }, CP = tint(M.enamelCream, '#d8ccb0'), CS = tint(M.wood, '#8a6a48');
    k.at(y0, () => {
      for (const [lx, lz] of [[-0.19, -0.19], [0.19, -0.19], [-0.19, 0.19], [0.19, 0.19]]) P.pbox(k, cf, lx - 0.018, 0, lz - 0.018, lx + 0.018, 0.44, lz + 0.018, CP, { occlude: false });
      P.pbox(k, cf, -0.21, 0.44, -0.21, 0.21, 0.47, 0.21, CS, { occlude: false });
      for (const lx of [-0.19, 0.19]) P.pbox(k, cf, lx - 0.018, 0.47, 0.172, lx + 0.018, 0.93, 0.208, CP, { occlude: false });   // back posts
      P.pbox(k, cf, -0.2, 0.84, 0.175, 0.2, 0.92, 0.205, CP, { occlude: false });   // top rail
      for (const lx of [-0.09, 0, 0.09]) P.pbox(k, cf, lx - 0.014, 0.5, 0.182, lx + 0.014, 0.84, 0.198, CP, { occlude: false });   // slats
      if (!k.low) for (const lz of [-0.19, 0.19]) P.pbox(k, cf, -0.19, 0.16, lz - 0.008, 0.19, 0.18, lz + 0.008, CP, { occlude: false });   // stretchers
    });
    k.collider({ c: [cf.x, y0 + 0.25, cf.z], h: [0.22, 0.25, 0.22], yaw: cf.yaw, breakable: 'chair' }); }
  // mirror with the expired hack licence tucked in it, Saint Christopher on a nail
  P.mirror(k, { x: x1 - 0.02, z: z1 - 1.0, yaw: Math.PI / 2 }, 0.4, 0.55, y0 + 1.3);
  k.box(x1 - 0.045, y0 + 1.33, z1 - 1.12, x1 - 0.04, y0 + 1.43, z1 - 0.98, tint(M.paper, '#d8c86a'), { occlude: false });
  k.box(x0 + 0.02, y0 + 1.6, z0 + 1.2, x0 + 0.03, y0 + 1.66, z0 + 1.26, tint(M.chrome, '#b08a4a'), { occlude: false });
  // broken window AC with a towel in it, on the airshaft window sill
  if (win) {
    const zw = win.wall === 'z0' ? z0 : z1, dir = win.wall === 'z0' ? 1 : -1, aw = Math.min(0.75, win.x1 - win.x0 - 0.1), ax0 = (win.x0 + win.x1) / 2 - aw / 2, ax1 = ax0 + aw;   // centred in the sash (it stood in the corner camera at the window's edge)
    G.windowAC(k, ax0, ax1, win.sill, zw, M.enamelCream, dir);
    // the Corwin's own broken vertical neon (HOT  CO WIN) just outside: red, blinking all night (content/homes.json)
    if (win.wall === 'z0') k.light((win.x0 + win.x1) / 2 + 0.6, win.sill + 1.0, zw - dir * 0.6, [1, 0.22, 0.15], 0.9, 'neon', 2);
    const tz = zw + dir * 0.37; k.box(ax0 + 0.1, win.sill + 0.25, Math.min(tz, tz + dir * 0.03), ax1 - 0.1, win.sill + 0.37, Math.max(tz, tz + dir * 0.03), tint(M.fabricRust, '#c9a24a'), { occlude: false }); // the towel
    // v5: the roller shade half drawn, its pull ring; the radiator under the sill with paint flaking off onto the boards;
    // the hotel sign's red neon and the city's glow spilling in at night (from outside the window, through it)
    const wTop = win.sill + 1.25, sz = zw + dir * 0.05, mid = win.sill + 0.62;
    k.box(win.x0 - 0.05, wTop, Math.min(sz, sz + dir * 0.05), win.x1 + 0.05, wTop + 0.06, Math.max(sz, sz + dir * 0.05), tint(M.paper, '#e4dcc4'), { occlude: false });
    k.box(win.x0 - 0.03, mid, Math.min(sz, sz + dir * 0.004), win.x1 + 0.03, wTop, Math.max(sz, sz + dir * 0.004), tint(M.paper, '#e8dcb8', { e: 0.12 }), { occlude: false });
    k.cyl((win.x0 + win.x1) / 2, mid - 0.12, sz + dir * 0.003, 0.012, 0.12, tint(M.chrome, '#a08a5a'), 5);
    if (win.sill - y0 > 0.8) { const rl = Math.min(0.8, win.x1 - win.x0); k.at(y0, () => P.radiator(k, { x: (win.x0 + win.x1) / 2 + rl / 2, z: zw + dir * 0.03, yaw: dir > 0 ? 0 : Math.PI }, rl));
      for (let q = 0; q < 6; q++) k.box((win.x0 + win.x1) / 2 - 0.35 + q * 0.13, y0 + 0.001, zw + dir * (0.28 + (q % 3) * 0.05), (win.x0 + win.x1) / 2 - 0.33 + q * 0.13, y0 + 0.003, zw + dir * (0.3 + (q % 3) * 0.05), tint(M.enamelCream, '#e0d8c0'), { occlude: false }); }   // paint chips
    k.light((win.x0 + win.x1) / 2 - 0.4, win.sill + 1.4, zw - dir * 0.9, [1, 0.24, 0.16], 0.8, 'neon', 2);   // the CORWIN sign's red, blinking
    // v5.1: its red wash on the wall around the window, softly pulsing, at night only (Pat.NeonWash fades out by day); High
    if (!k.low) { const ww = 2.4, wh = 2.0, wx = (win.x0 + win.x1) / 2 - ww / 2, wy = win.sill - 0.5, wz = zw + dir * 0.006;
      k.quad([dir > 0 ? wx : wx + ww, wy, wz], [dir > 0 ? ww : -ww, 0, 0], [0, wh, 0], [0, 0, dir], { c: [1, 1, 1], pat: Pat.NeonWash, p: ww, wear: 0, e: wh } as Mat, { glass: true, tess: 99 }); }
    k.light((win.x0 + win.x1) / 2, win.sill + 1.0, zw - dir * 1.4, [0.55, 0.62, 0.85], 0.35, 'bulb');        // the city's sodium-and-sky glow down the shaft
  }
  // v5: wallpaper seams down the long walls, a brown water stain spreading from the ceiling corner over the window
  for (const [wx, nx] of [[x0, 1], [x1, -1]] as [number, number][]) for (let z = z0 + 0.4; z < z1 - 0.2; z += 0.53) k.quad([wx + nx * 0.002, y0 + 1.1, z], [0, 1.8, 0], [0, 0, 0.0025 * nx], [nx, 0, 0], tint(M.wallpaper, '#a89e8b'), { tess: 99 });
  waterStreaks(k, x1, -1, z1 - 1.2, z1 - 0.3, y0 + 2.95, k.low ? 1 : 2);
  smokeStain(k, x1, z1 - 1.6, x1, z1, -1, 0, y0 + 2.3, y0 + 3.0);
  // v5: a scarred dresser (it was a shelf): Carmen's tupperware (washed, never returned), the hot plate, the percolator,
  // a fringed lamp on the corner
  const DW = tint(M.woodDark, '#4a3020'), dy = y0 + 0.85;
  k.box(x1 - 0.95, y0, z0 + 0.05, x1 - 0.05, dy, z0 + 0.5, DW, { collide: 'cover' });
  for (let q = 0; q < 3; q++) { const ya = y0 + 0.08 + q * 0.25; k.box(x1 - 0.92, ya, z0 + 0.5, x1 - 0.08, ya + 0.22, z0 + 0.515, tint(M.woodDark, q === 1 ? '#5a3a24' : '#523422'), { occlude: false }); if (!k.low) for (const kx of [-0.25, 0.25]) k.cyl(x1 - 0.5 + kx, ya + 0.1, z0 + 0.52, 0.015, 0.02, tint(M.chrome, '#a08a5a'), 6); }
  k.box(x1 - 0.85, dy, z0 + 0.1, x1 - 0.6, dy + 0.07, z0 + 0.3, tint(M.enamelWhite, '#d8d0b0'));
  k.box(x1 - 0.5, dy, z0 + 0.1, x1 - 0.2, dy + 0.06, z0 + 0.35, M.black);   // the hot plate
  k.cyl(x1 - 0.35, dy + 0.06, z0 + 0.22, 0.09, 0.006, tint(M.paintRed, '#6a2a1a'), 10);   // its coil
  k.cyl(x1 - 0.13, dy, z0 + 0.42, 0.06, 0.24, tint(M.chrome, '#c0c0b8'), 10, { r1: 0.05 });   // the percolator
  k.cyl(x1 - 0.13, dy + 0.24, z0 + 0.42, 0.02, 0.04, tint(M.glass, '#c8a060'), 6);
  k.box(x1 - 0.21, dy + 0.06, z0 + 0.41, x1 - 0.19, dy + 0.2, z0 + 0.43, M.black, { occlude: false });
  { const lx = x1 - 0.85, lz = z0 + 0.4; k.cyl(lx, dy, lz, 0.06, 0.03, tint(M.chrome, '#a08a5a'), 8); k.cyl(lx, dy + 0.03, lz, 0.012, 0.3, tint(M.chrome, '#a08a5a'), 5);
    k.cyl(lx, dy + 0.3, lz, 0.13, 0.16, tint(M.fabricRust, '#c89a60', { e: 0.25 }), 10, { r1: 0.08, top: false }); k.cyl(lx, dy + 0.27, lz, 0.135, 0.03, tint(M.fabricRust, '#8a5a30'), 10, { top: false });   // the shade and its fringe
    k.light(lx, dy + 0.36, lz, P.TUNGSTEN, 1.25, 'bulb'); }   // the key light at night
  k.marker('bed', x0 + 1.0, y0 + 0.55, z0 + 1.2, "Teddy's bed (save / sleep)");
  k.marker('wardrobe', x1 - 0.4, y0, z0 + 1.2, 'nail and hanger rail');
  k.marker('prop', x1 - 0.35, dy + 0.07, z0 + 0.22, 'hot plate (food)');
  k.marker('spawn', (x0 + x1) / 2, y0, z1 - 0.6, 'home: Corwin 9F');
}
export type { Mat };
