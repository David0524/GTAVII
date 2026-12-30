/**
 * Content heroes (narrative side interiors, content/interiors.json): each is a Tier B kind generator for the shell and the
 * period basics, plus its own signature dressing and story markers from the content's `contains` list. Placed by the
 * resolver from narrative's address like every hero. Built with the same kit; lighting comes with the PBR foundation.
 * Imports go to the kind modules directly (not gen/registry) to avoid an import cycle.
 */
import { genVelvetMoon } from './velvetMoon';
import { M, tint } from '../../kit/materials';
import type { Kit } from '../../kit/Kit';
import * as P from '../../kit/props';
import * as G from '../../kit/propsGap';
import { type GenCtx, WALL_T } from '../common';
import { genDiner, genBar } from '../food';
import * as R from '../retail';
import * as Hl from '../halls';
import { genLoft } from '../vertical';
import { dressSet, type SetKind } from '../../kit/sets';
import { FOOD_SPOTS } from '../../foodSpots';
import * as SR from './storyRooms';
import * as FS from './foreshadow';

type Box = [number, number, number, number, number, number];
type Dress = (k: Kit, b: Box, c: GenCtx) => void;
/** Just inside the front glass (the main box can start at z 0 while the facade wall stands at WALL_T). */
const fz = (b: Box) => Math.max(b[2], WALL_T) + 0.14;
/** A spot on the shop window beside the door (unit-local x), clamped inside the room. */
const win = (c: GenCtx, b: Box, off: number) => Math.max(b[0] + 0.5, Math.min(b[3] - 0.5, c.unit.door.t + (c.unit.door.t + off > b[3] - 0.5 || c.unit.door.t + off < b[0] + 0.5 ? -off : off)));
/** Main sales/work cell: 'shop', else the largest ground-level cell. */
function mainBox(k: Kit): Box {
  const shop = k.cells.find((cc) => cc.name === 'shop');
  if (shop) return shop.box as Box;
  let best = k.cells[0], ba = 0;
  for (const cc of k.cells) { const b = cc.box, a = (b[3] - b[0]) * (b[5] - b[2]); if (!cc.outdoor && b[4] - b[1] < 6 && a > ba) { ba = a; best = cc; } }
  return best.box as Box;
}
const at = (k: Kit, b: Box, fn: () => void) => k.at(b[1], fn);
/** A framed board on the back wall (z1) at height y: chalkboards, results boards, mugshot boards. */
function board(k: Kit, b: Box, x: number, y: number, w: number, h: number, face = M.black, use: 'notice' | 'sign' | 'photo' = 'notice') {
  const z = b[5] - 0.03;
  k.box(x - w / 2 - 0.04, b[1] + y - h / 2 - 0.04, z - 0.01, x + w / 2 + 0.04, b[1] + y + h / 2 + 0.04, z, M.woodDark, { occlude: false });
  k.box(x - w / 2, b[1] + y - h / 2, z - 0.015, x + w / 2, b[1] + y + h / 2, z - 0.01, face, { occlude: false });
  k.artSlot(use, x, b[1] + y, z - 0.02, w, h, 0, -1);
}
/** Steel floor safe in a back corner. */
function safe(k: Kit, x: number, y: number, z: number, label: string) {
  k.bbox(x, y + 0.45, z, 0.35, 0.45, 0.35, 0, tint(M.paintDarkGreen, '#2a3428'), 0.03, { collide: 'cover' });
  k.cyl(x, y + 0.5, z - 0.36, 0.08, 0.02, M.chrome, 12);
  k.marker('safe', x, y + 0.45, z - 0.5, label);
}

const DRESS: Record<string, Dress> = {
  // Teletrack: betting windows behind glass, the race-results board, pencils on chains, discarded tickets
  'interior.teletrack': (k, b) => {
    const W = b[3] - b[0];
    for (let q = 0; q < Math.min(5, Math.floor(W / 1.3)); q++) { const x = b[0] + 0.8 + q * 1.3; k.box(x - 0.55, b[1] + 1.05, b[5] - 1.0, x + 0.55, b[1] + 2.1, b[5] - 0.99, M.glass, { glass: true, occlude: false }); k.slot('mutuel_clerk', x, b[1], b[5] - 0.5, Math.PI); }
    at(k, b, () => P.counter(k, { x: b[0] + 0.2, z: b[5] - 1.3, yaw: 0 }, W - 0.4, { top: M.formicaCream, front: M.paneling, h: 1.05 }));
    board(k, b, (b[0] + b[3]) / 2, 2.6, Math.min(4, W - 1), 0.9, tint(M.black, '#1a2018'), 'sign');
    k.marker('register', b[0] + 1.0, b[1] + 1.05, b[5] - 1.15, 'betting windows');
    for (let q = 0; q < 40; q++) { const x = b[0] + 0.3 + k.wr.range(0, W - 0.6), z = b[2] + 0.5 + k.wr.range(0, b[5] - b[2] - 2.2); k.box(x, b[1] + 0.002, z, x + 0.06, b[1] + 0.004, z + 0.03, M.paper, { occlude: false }); }
    for (let q = 0; q < 3; q++) { const x = b[0] + 0.5; at(k, b, () => G.bb(k, { x, z: b[2] + 1.5 + q * 1.4, yaw: Math.PI / 2 }, -0.5, 0.95, -0.15, 0.5, 1.0, 0.15, M.woodDark, 0.01)); }
    k.marker('prop', b[0] + 0.5, b[1] + 1.0, b[2] + 1.5, 'pencils on chains');
  },
  // Moss Barbers: three chairs (the barber kind), the pole, a radio, Zeke's scissors
  'interior.moss_barbers': (k, b, c) => {
    FS.fsSign(k, 'practice_chair', 'before', win(c, b, 1.3), b[1] + 1.3, fz(b), 0.42, 0.28, 0, -1);   // CHAIR FOR RENT · AFTER HOURS · ASK SAL
    k.box(b[3] - 0.6, b[1] + 1.4, b[2] + 0.4, b[3] - 0.45, b[1] + 1.65, b[2] + 0.6, M.woodDark);
    k.marker('prop', b[3] - 0.5, b[1] + 1.5, b[2] + 0.5, 'radio (the ballgame)');
    k.marker('stash', b[0] + 1.0, b[1] + 0.95, b[5] - 0.4, "Zeke's scissors");
  },
  // Corner Pocket Billiards: the pool-hall kind plus the rack of cues and the chalkboard of debts
  'interior.corner_pocket': (k, b) => {
    board(k, b, b[0] + 1.6, 1.7, 1.8, 1.0, tint(M.black, '#20281e'));
    k.marker('prop', b[0] + 1.6, b[1] + 1.7, b[5] - 0.3, 'chalkboard of debts');
  },
  // Abend Bail Bonds: the desk, the board of skips (mugshots), a safe
  'interior.abend_bail': (k, b, c) => {
    FS.fsMugshots(k, 'skip_board', win(c, b, 1.7), b[1] + 1.55, fz(b), -1);
    SR.dressBail(k, b);
    at(k, b, () => { P.desk(k, { x: (b[0] + b[3]) / 2, z: b[5] - 1.6, yaw: 0 }, 1.5, 0.75, M.woodDark); P.chair(k, { x: (b[0] + b[3]) / 2, z: b[5] - 0.9, yaw: Math.PI }); P.fileCabinet(k, { x: b[3] - 0.35, z: b[5] - 0.4, yaw: Math.PI }); });
    board(k, b, b[0] + 1.4, 1.6, 1.8, 1.1, tint(M.paper, '#c8bc9a'), 'photo');
    k.marker('prop', b[0] + 1.4, b[1] + 1.6, b[5] - 0.3, 'the board of skips');
    safe(k, b[0] + 0.5, b[1], b[5] - 0.5, 'bondsman\'s safe');
    k.slot('bondsman', (b[0] + b[3]) / 2, b[1], b[5] - 0.9, Math.PI); k.slot('clerk', (b[0] + b[3]) / 2 - 1.35, b[1], b[5] - 0.9, Math.PI, ['10:00', '02:00']);   // a clerk while the door is open (sim)
  },
  // Marty Glass: radio-repair counter up front; the back room's shelves of "goods" and a scale
  'interior.marty_back_room': (k, b, c) => {
    FS.fsSign(k, 'fence_wants', 'before', win(c, b, 1.3), b[1] + 0.95, fz(b), 0.3, 0.2, 0, -1, '#f2ecd8');   // BUYING: RADIOS, CAMERAS, FURS. ASK MARTY.
    for (let q = 0; q < 6; q++) k.bbox(b[0] + 0.6 + q * 0.45, b[1] + 1.12, b[2] + 1.4, 0.18, 0.11, 0.14, 0, q % 2 ? M.woodDark : tint(M.wood, '#7a5a3a'), 0.02);
    k.marker('prop', b[0] + 1.6, b[1] + 1.1, b[2] + 1.4, 'radios on the repair counter');
    k.marker('stash', b[3] - 0.6, b[1], b[5] - 0.6, "back-room shelves of 'goods'");
    k.bbox(b[3] - 1.2, b[1] + 0.95, b[5] - 0.5, 0.15, 0.08, 0.12, 0, M.chrome, 0.02);
    k.marker('prop', b[3] - 1.2, b[1] + 1.0, b[5] - 0.5, 'a scale');
  },
  // Krause Hardware: key-cutting machine, fans, crowbars, bins of nails
  'interior.krause_hardware': (k, b) => {
    SR.dressKrause(k, b);
    k.bbox(b[0] + 1.0, b[1] + 1.12, b[5] - 1.0, 0.18, 0.12, 0.14, 0, tint(M.paintGrey, '#5a5a6a'), 0.02);
    k.shop = 'shop.krause_hardware'; k.marker('service', b[0] + 1.0, b[1], b[5] - 1.6, 'key cutting', { yaw: 0, shop: 'shop.krause_hardware' });   // the customer's spot, facing the counter
    for (let q = 0; q < 4; q++) { const x = b[3] - 0.5 - q * 0.45; k.cyl(x, b[1], b[2] + 1.2, 0.18, 0.35, tint(M.steel, '#6a6a62'), 10, { collide: true }); }
    k.marker('prop', b[3] - 1.2, b[1] + 0.35, b[2] + 1.2, 'bins of nails');
    k.marker('stash', b[3] - 0.4, b[1] + 1.2, b[5] - 0.4, 'crowbars on the pegboard');
  },
  // Dukes' garage: three bays, the weekly chalk list, parts on shelves
  'interior.dukes_garage': (k, b) => {
    FS.fsChopList(k, b[0] + 3.4, b[1] + 1.6, b[5] - 0.035, -1);
    SR.dressDukes(k, b);
    board(k, b, b[0] + 1.4, 1.6, 1.6, 1.0, tint(M.black, '#20281e'));
    k.marker('prop', b[0] + 1.4, b[1] + 1.6, b[5] - 0.3, 'the weekly chalk list');
    at(k, b, () => P.shelves(k, { x: b[3] - 0.35, z: b[2] + 1.0, yaw: Math.PI / 2 }, Math.min(5, b[5] - b[2] - 2), { goods: 'hardware', h: 2.0 }));
  },
  // Hack License Bureau: counters with thick glass, the forms rack, a broken numbered-ticket machine
  'interior.taxi_bureau': (k, b, c) => {
    FS.fsSign(k, 'hack_license', 'before', win(c, b, 0.75), b[1] + 1.5, fz(b), 0.54, 0.36, 0, -1);   // HACK LICENSES · FORMS 1–7 · BRING EVERYTHING
    SR.dressTaxi(k, b);
    const W = b[3] - b[0];
    at(k, b, () => P.counter(k, { x: b[0] + 0.3, z: b[5] - 2.0, yaw: 0 }, W - 0.6, { top: M.formicaCream, front: tint(M.paintGrey, '#7a7a72'), h: 1.05 }));
    for (let x = b[0] + 0.5; x < b[3] - 0.6; x += 1.5) { k.box(x, b[1] + 1.05, b[5] - 2.0, x + 1.2, b[1] + 2.2, b[5] - 1.98, M.glass, { glass: true, occlude: false }); k.slot('clerk', x + 0.6, b[1], b[5] - 1.4, Math.PI); }
    k.bbox(b[0] + 0.4, b[1] + 1.2, b[2] + 1.0, 0.15, 0.2, 0.12, 0, M.paintRed, 0.02);
    k.marker('prop', b[0] + 0.4, b[1] + 1.2, b[2] + 1.0, 'numbered-ticket machine (always broken)');
    at(k, b, () => { for (let z = b[2] + 2; z < b[5] - 3; z += 1.2) P.bench(k, { x: c.unit.door.t + 1.0, z, yaw: 0 }, Math.min(3, b[3] - c.unit.door.t - 1.3), M.woodLight); });   // to one side: the way from the door to the windows stays open
    k.marker('service', (b[0] + b[3]) / 2, b[1], b[5] - 2.6, 'hack license windows');
    k.artSlot('poster', b[3] - 0.03, b[1] + 1.6, b[2] + 2.0, 0.7, 1.0, -1, 0, undefined, undefined, 'int.taxi_bureau.poster_cab'); k.art[k.art.length - 1].text = 'STALEMATE CAB|Nobody\'s moving, Mac|cab';   // (brand.checkmate_cab, renamed)
  },
  // Daily Ticker night bureau: the photo desk, the darkroom (red safelight), police-radio scanner, a pneumatic tube
  'interior.ticker_bureau': (k, b) => {
    SR.dressTicker(k, b);
    at(k, b, () => { P.desk(k, { x: b[0] + 1.2, z: b[2] + 1.6, yaw: 0 }, 1.5, 0.75, M.steel); P.desk(k, { x: b[0] + 3.2, z: b[2] + 1.6, yaw: 0 }, 1.5, 0.75, M.steel); });
    const dx0 = b[3] - 2.2, dz0 = b[5] - 2.4;
    // darkroom enclosure: painted board walls (not a black slab), a door with a red 'in use' lamp over it, a sign slot
    const DR = tint(M.paintGrey, '#6a6458', { wear: 0.5 });
    k.box(dx0 - 0.05, b[1], dz0, dx0, b[1] + 2.6, b[5], DR, { collide: true });
    k.box(dx0, b[1], dz0 - 0.05, b[3], b[1] + 2.6, dz0, DR, { collide: true });
    k.box(dx0, b[1] + 2.6, dz0 - 0.05, b[3], b[1] + 2.66, b[5], tint(M.woodDark, '#4a3424'), { occlude: false });
    k.box(dx0 + 0.5, b[1], dz0 - 0.07, dx0 + 1.3, b[1] + 2.05, dz0 - 0.05, tint(M.paintBrown, '#3a2a1e'), { occlude: false });          // door
    k.box(dx0 + 1.18, b[1] + 1.0, dz0 - 0.1, dx0 + 1.22, b[1] + 1.08, dz0 - 0.07, M.chrome, { occlude: false });
    k.cyl(dx0 + 0.9, b[1] + 2.18, dz0 - 0.1, 0.05, 0.08, tint(M.neonRed, '#ff2a1a', { e: 1.2 }), 8);
    k.artSlot('sign', dx0 + 0.9, b[1] + 1.75, dz0 - 0.075, 0.4, 0.12, 0, -1);
    for (let q = 0; q < 6; q++) k.box(dx0 + 1.5 + q * 0.12, b[1] + 1.2 + (q % 2) * 0.25, dz0 - 0.06, dx0 + 1.6 + q * 0.12, b[1] + 1.35 + (q % 2) * 0.25, dz0 - 0.05, tint(M.paper, '#dcd8d0'), { occlude: false });   // contact sheets pinned outside
    k.light(b[3] - 1.1, b[1] + 2.2, b[5] - 1.2, [1, 0.12, 0.08], 0.6, 'neon');
    k.marker('prop', b[3] - 1.1, b[1] + 1.0, b[5] - 1.2, 'darkroom (red safelight; prints in the trays)');
    k.bbox(b[0] + 0.4, b[1] + 1.0, b[5] - 0.4, 0.2, 0.12, 0.15, 0, M.black, 0.02);
    k.marker('prop', b[0] + 0.4, b[1] + 1.0, b[5] - 0.4, 'police-radio scanner');
    k.tube([b[0] + 2.4, b[1] + 1.0, b[5] - 0.1], [b[0] + 2.4, b[1] + 3.0, b[5] - 0.1], 0.06, tint(M.chrome, '#9a8458'), 10);
    k.marker('prop', b[0] + 2.4, b[1] + 1.1, b[5] - 0.2, 'pneumatic tube');
    k.slot('night_photo_editor', b[0] + 1.2, b[1], b[2] + 2.2, Math.PI);
    k.artSlot('sign', (b[0] + b[3]) / 2, b[1] + 2.5, b[5] - 0.03, 1.6, 0.4, 0, -1, undefined, 'brand.daily_ticker');   // the paper's masthead over the bureau
  },
  // Telegraph office (Atlas Wire style, a different branch): counter, message pads, messenger bench, bicycles
  'interior.telegraph_office': (k, b, c) => {
    FS.fsSign(k, 'telegrams', 'before', win(c, b, 1.6), b[1] + 1.35, fz(b), 0.63, 0.42, 0, -1);   // MESSENGERS WANTED · BICYCLE PROVIDED
    SR.dressTelegraph(k, b);
    const W = b[3] - b[0];
    at(k, b, () => { P.counter(k, { x: b[0] + 0.4, z: b[5] - 1.6, yaw: 0 }, W - 0.8, { top: M.woodDark, front: M.paneling, h: 1.05 }); P.bench(k, { x: b[0] + 0.4, z: b[2] + 1.5, yaw: -Math.PI / 2 }, 2.4, M.woodLight); });
    for (let q = 0; q < 2; q++) { const z = b[2] + 1.0 + q * 0.8; k.tube([b[3] - 0.3, b[1] + 0.35, z], [b[3] - 1.4, b[1] + 0.35, z], 0.33, tint(M.black, '#1a1a1a'), 10); } // bicycles as wheels-in-profile proxies
    k.marker('prop', b[3] - 0.8, b[1] + 0.4, b[2] + 1.4, 'messenger bicycles');
    k.marker('service', (b[0] + b[3]) / 2, b[1], b[5] - 2.2, 'telegram counter (message pads)');
    k.slot('messenger', b[0] + 0.5, b[1], b[2] + 2.0, Math.PI / 2, { pose: 'sit', seat: 0.47 });
    k.artSlot('sign', (b[0] + b[3]) / 2, b[1] + 2.4, b[5] - 0.03, 1.8, 0.45, 0, -1, undefined, 'brand.western_reunion');
  },
  // Beauty shop: two old chairs, papered window
  'interior.beauty_shop': (k, b) => {
    k.box(b[0] + 0.2, b[1] + 0.6, b[2] + 0.07, b[3] - 0.2, b[1] + 2.2, b[2] + 0.08, tint(M.paper, '#c8b890'), { occlude: false });
    k.marker('prop', (b[0] + b[3]) / 2, b[1] + 1.4, b[2] + 0.2, 'papered window');
    // a shampoo sink at the front (UI m31), backed by the papered window
    const sx = b[0] + 0.55, sz = b[2] + 0.75;
    k.box(sx - 0.3, b[1], sz - 0.25, sx + 0.3, b[1] + 0.8, sz + 0.25, tint(M.enamelWhite, '#d8d0c0'), { collide: 'cover' });
    k.cyl(sx, b[1] + 0.8, sz, 0.24, 0.12, tint(M.enamelWhite, '#ece8e0'), 14, { r1: 0.2 });
    k.tube([sx, b[1] + 0.92, sz + 0.22], [sx, b[1] + 1.05, sz + 0.12], 0.012, M.chrome, 5);
    k.slots.splice(0, k.slots.length, ...k.slots.filter((q) => !/^(beautician|customer_chair)$/.test(q.role)));   // closed: nobody works or sits here
    // vacant until Delphine's lease (M31): FOR LEASE on the paper, dust sheets over two chairs and a dryer hood
    k.variant('beauty_vacant', { quest: 'mission.lease', show: 'before' }, () => {
      k.artSlot('sign', (b[0] + b[3]) / 2, b[1] + 1.5, b[2] + 0.065, 0.8, 0.5, 0, -1, undefined, undefined, 'int.beauty_for_lease');
      const SHEET = tint(M.paper, '#e4ddcc');
      for (const [x, z] of [[b[3] - 0.9, b[2] + 2.2], [b[3] - 0.9, b[2] + 3.3]]) {
        k.loft([0, 0.5, 0.95, 1.05].map((y, i) => Array.from({ length: 10 }, (_, j) => { const a2 = (j / 10) * Math.PI * 2, rr = [0.42, 0.36, 0.3, 0.08][i]; return [x + Math.cos(a2) * rr, b[1] + y, z - Math.sin(a2) * rr * 1.1] as [number, number, number]; })), SHEET, { capEnd: true });
      }
      const hx = b[0] + 0.9, hz = b[2] + 3.0;
      k.loft([0, 0.1, 1.0, 1.45, 1.6].map((y, i) => Array.from({ length: 10 }, (_, j) => { const a2 = (j / 10) * Math.PI * 2, rr = [0.36, 0.3, 0.2, 0.34, 0.06][i]; return [hx + Math.cos(a2) * rr, b[1] + y, hz - Math.sin(a2) * rr] as [number, number, number]; })), SHEET, { capEnd: true });
    });
  },
  // Carriers' garage: truck bays and a glass dispatch booth
  'interior.carriers_garage': (k, b) => {
    const x = b[3] - 1.4, z = b[2] + 1.6;
    Hl.boothWalls(k, x - 1.0, z - 1.0, x + 1.0, z + 1.0, M.paneling, b[1]);
    k.box(x - 1.0, b[1] + 1.0, z - 1.0, x + 1.0, b[1] + 2.3, z - 0.98, M.glass, { glass: true, occlude: false });
    // (a painted roof on four posts: in dark walnut, hung on nothing, its underside read as a hole in the garage's ceiling, M24)
    k.box(x - 1.02, b[1] + 2.3, z - 1.02, x + 1.02, b[1] + 2.4, z + 1.02, tint(M.plasterCream, '#cfc6a8'), { collide: true });
    for (const [px, pz] of [[-0.99, -0.99], [0.93, -0.99], [-0.99, 0.93], [0.93, 0.93]]) k.box(x + px, b[1] + 1.0, z + pz, x + px + 0.06, b[1] + 2.3, z + pz + 0.06, M.paintGrey, { occlude: false });
    k.slot('dispatcher', x, b[1], z, Math.PI);
    k.marker('service', x, b[1], z - 1.5, 'glass dispatch booth');
    // "See that board? Every truck, every block, in my chalk" (M24): on the wall behind him, a grid of blocks, a line of chalk in most of them, one eraser on the ledge
    { const wx = b[3] - 0.012, y = b[1] + 1.12, z0 = b[2] + 0.75, z1 = b[2] + 3.15, H = 1.12, CH = tint(M.paper, '#dcdcd2'), t = (y0: number, y1: number, a: number, c: number, m = CH) => k.box(wx - 0.022, y0, a, wx - 0.018, y1, c, m, { occlude: false });
      k.box(wx - 0.018, y, z0, wx, y + H, z1, tint(M.black, '#1d2a23'), { occlude: false });
      for (const [a, c, u, v] of [[z0 - 0.04, z1 + 0.04, y - 0.04, y], [z0 - 0.04, z1 + 0.04, y + H, y + H + 0.04], [z0 - 0.04, z0, y, y + H], [z1, z1 + 0.04, y, y + H]]) k.box(wx - 0.03, u, a, wx, v, c, M.woodDark, { occlude: false });
      for (let q = 1; q < 8; q++) t(y + 0.02, y + H - 0.02, z0 + q * 0.3 - 0.003, z0 + q * 0.3 + 0.003); for (let q = 1; q < 7; q++) t(y + q * 0.16 - 0.003, y + q * 0.16 + 0.003, z0 + 0.02, z1 - 0.02);
      for (let r = 0; r < 7; r++) for (let q = 0; q < 8; q++) { const n = (r * 5 + q * 7) % 9; if (n > 6) continue; const a = z0 + q * 0.3 + 0.04, h = y + r * 0.16 + 0.06; t(h, h + 0.035, a, a + 0.05); t(h, h + 0.035, a + 0.07, a + 0.085 + n * 0.018); if (n % 3 === 0) t(h + 0.055, h + 0.07, a, a + 0.16); }
      k.box(wx - 0.08, y - 0.06, z0 + 0.2, wx, y - 0.045, z1 - 0.2, M.woodDark, { occlude: false }); k.box(wx - 0.07, y - 0.045, z1 - 0.75, wx - 0.02, y - 0.01, z1 - 0.6, tint(M.fabricCamel, '#6b6458'), { occlude: false }); }
  },
  // Kallis salon (fur showroom): Kallis's desk
  'interior.kallis_salon': (k, b) => {
    at(k, b, () => { P.desk(k, { x: b[3] - 1.2, z: b[5] - 1.95, yaw: 0 }, 1.4, 0.7, M.woodDark); P.chair(k, { x: b[3] - 0.7, z: b[5] - 0.6, yaw: 0.25 }); });
    k.slot('kallis', b[3] - 1.35, b[1], b[5] - 0.75, Math.PI);   // behind the desk, facing the room and the street door
    k.marker('prop', b[3] - 1.2, b[1] + 0.8, b[5] - 1.6, "Kallis's desk");
  },
  // Iron Gate: Nick's table is the last booth of the row (gen/food.ts booth row: 1.85 m booths from 1.9 m inside the front),
  // he sits on its far side, facing the street door. M20 has him in a booth here on the house phone
  'interior.iron_gate': (k, b) => { let z = b[2] + 1.9; while (z + 1.85 * 2 < b[5] - 0.5) z += 1.85; const x = b[3] - 0.6; k.marker('wait', x, b[1] + 0.5, z + 0.36, "Nick's table (the corner booth)"); k.slot('nick_varelas', x, b[1], z + 1.85 - 0.36, Math.PI, { pose: 'sit', seat: 0.5 }); k.slot('nick_guest', x, b[1], z + 0.36, 0, { pose: 'sit', seat: 0.5 }); /* across from him: Lisle in M21, Teddy in M29 (narrative); empty unless a scene fills it */ },
  // Herald Square lunch counter (U-shaped counter: the diner kind's counter run)
  'interior.herald_lunch_counter': (k, b) => { k.marker('prop', (b[0] + b[3]) / 2, b[1] + 1.0, (b[2] + b[5]) / 2, 'U-shaped counter (the fur salon is one floor up)');
    // M12: Ruth on the second stool from the end, Teddy beside her (Delphine photographs the two); empty unless a scene fills them
    const st = k.stools, n = st.length; if (n > 3) for (const [role, q] of [['ruth_calloway', st[n - 2]], ['teddy_arce', st[n - 3]]] as const) k.slot(role, q[0], b[1], q[1], q[2], { pose: 'sit', seat: q[3] }); },
  // Hanyang House: dining room and the back room for the kye meetings
  'interior.hanyang_house': (k, b) => { k.marker('wait', b[3] - 1.2, b[1] + 0.5, b[5] - 0.8, 'back room (kye meetings)');
    // the back room: Mrs. Baek's table for the kye, four chairs, and the gray steel cabinet with the ledger at her elbow (M23, M31)
    const bi = k.cells.findIndex((c) => c.name === 'back'); if (bi < 0) return; const prev = k.cur, B = k.cells[bi].box, y = B[1], tx = B[0] + 1.75, tz = (B[2] + B[5]) / 2; k.use(bi);
    P.table(k, { x: tx, z: tz, yaw: 0 }, 1.1, 0.75, tint(M.formicaCream, '#c9c2b0'));
    for (const [dx, dz, a] of [[-0.86, 0, Math.PI / 2], [0.86, 0, -Math.PI / 2], [0.1, -0.72, 0], [0.1, 0.72, Math.PI]]) P.chair(k, { x: tx + dx, z: tz + dz, yaw: a + Math.PI }, M.wood);
    P.fileCabinet(k, { x: B[0] + 0.69, z: tz + 0.85, yaw: -Math.PI / 2 }); k.bbox(tx - 0.2, y + 0.77, tz + 0.05, 0.16, 0.02, 0.11, 0.1, tint(M.paper, '#3c2a22'), 0.004);
    k.slot('mi_sook_baek', tx - 0.86, y, tz, Math.PI / 2, { pose: 'sit', seat: 0.46 }); k.slot('kye_guest', tx + 0.86, y, tz, -Math.PI / 2, { pose: 'sit', seat: 0.46 });
    k.marker('prop', B[0] + 0.3, y + 1.0, tz + 0.85, 'the steel cabinet (the kye ledger)'); k.use(prev); },
  // Shamrock Rail (8th Ave bar): the bar kind; Royal Cafeteria: the diner kind (self-service line marker)
  'interior.shamrock_rail': (k, b) => { k.artSlot('sign', (b[0] + b[3]) / 2, b[1] + 2.6, b[5] - 0.05, 1.4, 0.35, 0, -1); },
  'interior.royal_cafeteria': (k, b) => { k.shop = 'shop.royal_cafeteria'; k.marker('service', (b[0] + b[3]) / 2, b[1], b[5] - 1.5, 'cafeteria line (trays, steam table)', { yaw: 0, shop: 'shop.royal_cafeteria' });
    // two window tables kept for scenes: Delphine with coffee and pie (M9), Tina (M11); empty unless a scene fills them
    k.slot('delphine_moore', b[3] - 0.6, b[1], b[2] + 2.26, 0, { pose: 'sit', seat: 0.5 }); k.slot('tina_mercado', b[3] - 0.6, b[1], b[2] + 4.11, 0, { pose: 'sit', seat: 0.5 }); },
};

/** id -> base generator, placement width and grade. */
export const CONTENT_HEROES: Record<string, { base: (c: GenCtx) => void; width: number; cond: number; minFloors?: number }> = {
  'interior.teletrack': { base: SR.genTeletrack, width: 8, cond: 1 },
  'interior.moss_barbers': { base: (c) => R.genBarber(c, false), width: 6, cond: 2 },
  'interior.corner_pocket': { base: (c) => Hl.genUpstairs(c, 'pool_hall'), width: 7, cond: 1, minFloors: 2 },
  'interior.abend_bail': { base: SR.genOfficeBase, width: 6, cond: 1 },
  'interior.marty_back_room': { base: R.genPawn, width: 6, cond: 1 },
  'interior.krause_hardware': { base: R.genHardware, width: 7, cond: 2 },
  'interior.dukes_garage': { base: Hl.genGarage, width: 12, cond: 1 },
  'interior.taxi_bureau': { base: SR.genOfficeBase, width: 9, cond: 1 },
  'interior.ticker_bureau': { base: SR.genOfficeBase, width: 8, cond: 2 },
  'interior.telegraph_office': { base: SR.genOfficeBase, width: 7, cond: 2 },
  'interior.velvet_moon_lobby': { base: genVelvetMoon, width: 10, cond: 0 },   // lobby, auditorium (child), projection booth
  'interior.beauty_shop': { base: (c) => R.genBarber(c, true), width: 5, cond: 1 },
  'interior.carriers_garage': { base: Hl.genGarage, width: 12, cond: 1 },
  'interior.kallis_salon': { base: (c) => R.genClothing(c, 'fur_showroom'), width: 8, cond: 3 },
  'interior.iron_gate': { base: (c) => genDiner(c, false), width: 8, cond: 2 },
  'interior.herald_lunch_counter': { base: (c) => genDiner(c, false), width: 8, cond: 2 },
  'interior.hanyang_house': { base: (c) => genDiner(c, false), width: 7, cond: 3 },
  'interior.shamrock_rail': { base: genBar, width: 7, cond: 1 },
  'interior.royal_cafeteria': { base: (c) => genDiner(c, true), width: 9, cond: 2 },
  'interior.feld_loft': { base: genLoft, width: 10, cond: 1, minFloors: 6 },
};

/** Dressing-kit category per content hero (kit/sets.ts): wall layer, free-floor clutter and grade grime. */
const SET_OF: Record<string, SetKind> = {
  'interior.teletrack': 'transit', 'interior.moss_barbers': 'shop', 'interior.corner_pocket': 'bar', 'interior.abend_bail': 'office',
  'interior.marty_back_room': 'shop', 'interior.krause_hardware': 'shop', 'interior.dukes_garage': 'workshop', 'interior.taxi_bureau': 'office',
  'interior.ticker_bureau': 'office', 'interior.telegraph_office': 'office', 'interior.beauty_shop': 'shop',
  'interior.carriers_garage': 'workshop', 'interior.kallis_salon': 'shop', 'interior.iron_gate': 'bar', 'interior.herald_lunch_counter': 'bar',
  'interior.hanyang_house': 'bar', 'interior.shamrock_rail': 'bar', 'interior.royal_cafeteria': 'bar', 'interior.feld_loft': 'workshop',
};

/** Side rooms too deep to dress densely: the accessible zone ends here (metres from the front), behind a locked staff door. */
const CLOSE_AT: Record<string, number> = { 'interior.abend_bail': 8.5, 'interior.telegraph_office': 9.5, 'interior.beauty_shop': 8, 'interior.moss_barbers': 9, 'interior.kallis_salon': 10, 'interior.taxi_bureau': 11 };

/** Rooms whose floor is the trade itself (chairs, showroom): no mid-floor islands. */
const NO_MID = new Set(['interior.telegraph_office', 'interior.taxi_bureau', 'interior.abend_bail', 'interior.moss_barbers', 'interior.beauty_shop', 'interior.kallis_salon', 'interior.krause_hardware', 'interior.marty_back_room']);

/** Rooms whose back is staff only: the bondsman's, the hack bureau's and the telegraph counter, the betting windows. */
const CLOSED_BACK = new Set(['interior.abend_bail', 'interior.taxi_bureau', 'interior.telegraph_office', 'interior.teletrack']);

/** Generator for every content hero: base kind, then the signature dressing in the main cell. */
export function genContentHero(c: GenCtx) {
  const id = c.unit.hero ?? '', spec = CONTENT_HEROES[id];
  if (!spec) return R.genGenericShop(c);
  spec.base(c);
  const d = DRESS[id];
  const set = SET_OF[id];
  if (d || set) {
    let b = mainBox(c.k); const prev = c.k.cur; const ci = c.k.cells.findIndex((cc) => cc.box === (b as unknown)); if (ci >= 0) c.k.use(ci);
    const cut = CLOSE_AT[id];
    if (cut && b[5] - b[2] > cut + 2.5) {   // shrink the accessible zone: a partition with a locked staff door, the deep end closed
      const zc = b[2] + cut, k = c.k, wm = M.plasterCream, dx0 = b[0] + (b[3] - b[0]) * 0.7;
      const op = [{ s0: b[3] - (dx0 + 0.9), s1: b[3] - dx0, y0: 0, y1: 2.1 }];
      k.wall(b[3], zc, b[0], zc, b[1], b[4], wm, 1, op, { collide: true });
      k.trimEdge(b[3], zc, b[0], zc, b[1], b[4], op, wm, undefined, false);
      k.door(`${c.unit.id}:staff`, dx0, b[1], zc - 0.04, 0.9, 2.1, 0, 1, { locked: true, cellA: ci, cellB: -1, mat: tint(M.paintBrown, '#4a3a2a') });
      k.artSlot('notice', dx0 + 0.45, b[1] + 1.55, zc - 0.03, 0.22, 0.14, 0, -1);   // EMPLOYEES ONLY
      b = [b[0], b[1], b[2], b[3], b[4], zc] as Box;
    }
    // behind a public counter or a closed partition: nobody gets to the back room, so nothing there is offered to them
    if (CLOSED_BACK.has(id)) for (let q = c.k.markers.length - 1; q >= 0; q--) if (/^(office safe|back room)$/.test(c.k.markers[q].name ?? '')) c.k.markers.splice(q, 1);
    if (d) d(c.k, b, c);
    if (set) dressSet(c.k, set, b, !NO_MID.has(id));   // the category layer after the signature props, so its floor items avoid them
    c.k.use(prev);
  }
  if (id === 'interior.herald_lunch_counter') c.k.cells.forEach((q, i) => { if (q.name === 'shop') c.k.lampDayOf(i, 0.45); });   // globes turned half down once the street gives light
  (FOOD_SPOTS[id] ?? []).forEach((s, q) => c.k.marker('food', s.x, s.y, s.z, `place ${q + 1}, ${s.w} x ${s.d} m free`, { yaw: s.yaw }));
}
