/**
 * Dressing sets (oversight quality pass, step 2): reusable, instanced-from-primitives clutter layers by category, applied
 * on top of a Tier B base generator or a hero. Each set works in a cell box (local frame, b = [x0,y0,z0,x1,y1,z1]):
 *   - a wall layer that never collides (calendars, notices, clocks, conduit, frames, pinned paper, art slots);
 *   - floor items only where the floor is free (checked against the colliders the base generator already placed);
 *   - floor grime (stains, litter) scaled by condition grade (k.grade 0 = derelict .. 4 = pristine).
 * Sets: office, shop, bar, workshop, residential, transit. Phone budget: Low halves counts (lowN).
 * Everything is CC0-free procedural geometry: no brands, period 1974 (rotary phones, steel desks, enamel signs).
 */
import { bentwoodChair } from './cafe';
import { foodHere } from '../foodSpots';
import type { Kit } from './Kit';
import { M, type Mat, tint } from './materials';
import * as P from './props';
import { bb } from './propsGap';
import * as D from './dress';

export type Box = [number, number, number, number, number, number];
/** Ambient parody brands for posters and ads (content/brands.json, narrative 81c98073); real places keep real names. */
export const AMBIENT = ['brand.cola_coma', 'brand.pep_up', 'brand.marlbrawl', 'brand.ghoul', 'brand.shafter', 'brand.rhinegilt', 'brand.nadines', 'brand.hoarder_hart', 'brand.chock_nerves', 'brand.ny_tomes', 'brand.mercys', 'brand.fumbels', 'brand.pan_amity', 'brand.komodo_color'];
export type SetKind = 'office' | 'shop' | 'bar' | 'workshop' | 'residential' | 'transit';
const lowN = (k: Kit, n: number) => (k.low ? Math.max(1, Math.round(n * 0.5)) : n);

/** Is a disc of radius r at (x, z) clear of every collider footprint (conservative, ignores yaw) and inside b? */
export function freeAt(k: Kit, b: Box, x: number, z: number, r: number): boolean {
  if (x - r < b[0] + 0.02 || x + r > b[3] - 0.02 || z - r < b[2] + 0.02 || z + r > b[5] - 0.02) return false;
  // the street door's path (validator doorway rule): the leaf's width plus a 0.35 m capsule margin each side, 1.3 m deep
  for (const d of k.doors) {
    if (/:back$/.test(d.id)) { const ux = Math.cos(d.yaw), uz = -Math.sin(d.yaw), dx = x - d.hinge[0] - ux * d.w / 2, dz = z - d.hinge[2] - uz * d.w / 2; if (Math.abs(dx * ux + dz * uz) < d.w / 2 + 0.2 + r && Math.abs(dz * ux - dx * uz) < 0.9 + r) return false; continue; }   // the way into the back room
    if (!d.street) continue;
    const ux = Math.cos(d.yaw), uz = -Math.sin(d.yaw), mx = d.hinge[0] + ux * d.w / 2, mz = d.hinge[2] + uz * d.w / 2;
    const dx = x - mx, dz = z - mz, along = Math.abs(dx * ux + dz * uz), across = Math.abs(-dx * uz + dz * ux);
    if (along < d.w / 2 + 0.35 + r && across < 1.3 + r) return false;
  }
  for (const c of k.colliders) {
    if (c.c[1] + c.h[1] < b[1] + 0.05 || c.c[1] - c.h[1] > b[1] + 1.9) continue;   // other floors / ceiling stuff
    const cs = Math.abs(Math.cos(c.yaw)), sn = Math.abs(Math.sin(c.yaw));
    const ex = cs * c.h[0] + sn * c.h[2], ez = sn * c.h[0] + cs * c.h[2];          // rotated footprint AABB (walls stay thin)
    if (Math.abs(c.c[0] - x) < ex + r && Math.abs(c.c[2] - z) < ez + r) return false;
  }
  return true;
}
/** Up to `tries` random free spots hugging the walls (within 0.6 m of one), for floor dressing that belongs at the edge. */
function wallSpots(k: Kit, b: Box, r: number, n: number, tries = 40): [number, number, number][] {
  const out: [number, number, number][] = [];
  for (let t = 0; t < tries && out.length < n; t++) {
    const side = k.wr.int(0, 3), u = k.wr.range(0.1, 0.9);
    const x = side === 0 ? b[0] + r + 0.16 : side === 1 ? b[3] - r - 0.16 : b[0] + u * (b[3] - b[0]);
    const z = side === 2 ? b[2] + r + 0.16 : side === 3 ? b[5] - r - 0.16 : b[2] + u * (b[5] - b[2]);
    if (side === 2 && z - b[2] < 1.2 && u > 0.3 && u < 0.7) continue;                 // keep the street door clear
    if (!freeAt(k, b, x, z, r)) continue;
    const yaw = side === 0 ? -Math.PI / 2 : side === 1 ? Math.PI / 2 : side === 2 ? Math.PI : 0;  // facing into the room
    out.push([x, z, yaw]); k.collider({ c: [x, b[1] + 0.4 - k.oy, z], h: [r, 0.4, r], yaw: 0, cover: false });
  }
  return out;
}

// ---------------------------------------------------------------- the shared wall and floor layers
/** Wall layer: a calendar (art slot), a clock, pinned notices, a conduit run with a junction box; all non-colliding. */
export function wallLayer(k: Kit, b: Box, o: { calendar?: boolean; clock?: boolean; notices?: number; conduit?: boolean; calendarBrand?: string } = {}) {
  const y0 = b[1], H = b[4] - b[1];
  const back = b[5] - 0.02;
  if (o.calendar ?? true) {
    const x = k.wr.range(b[0] + 0.6, b[3] - 0.6);
    k.box(x - 0.17, y0 + 1.35, back - 0.006, x + 0.17, y0 + 1.85, back, tint(M.paper, '#e8e0cc'), { occlude: false });
    k.artSlot('calendar', x, y0 + 1.7, back - 0.008, 0.3, 0.26, 0, -1, undefined, o.calendarBrand);   // giveaway calendars carried a supplier's brand
  }
  if (o.clock ?? true) P.wallClock(k, k.wr.range(b[0] + 0.6, b[3] - 0.6), y0 + Math.min(2.4, H - 0.5), back, 0, -1);
  for (let q = 0; q < lowN(k, o.notices ?? 3); q++) {                                  // pinned notices on a side wall
    const left = k.wr.chance(0.5), z = k.wr.range(b[2] + 1.0, b[5] - 0.6), y = y0 + k.wr.range(1.2, 1.8), w = k.wr.range(0.15, 0.24), h = w * 1.3;
    const x = left ? b[0] + 0.012 : b[3] - 0.012, s = left ? 1 : -1;
    k.box(Math.min(x, x + s * 0.004), y, z - w / 2, Math.max(x, x + s * 0.004), y + h, z + w / 2, tint(M.paper, k.wr.pick(['#e8e0c8', '#f0e8a0', '#d8e0e8', '#f0d0c0'])), { occlude: false });
  }
  if (o.conduit ?? true) {                                                             // electrical conduit along the back wall top
    const y = y0 + H - 0.25;
    k.tube([b[0] + 0.1, y, back - 0.03], [b[3] - 0.1, y, back - 0.03], 0.012, tint(M.steel, '#8a8a82'), 5);
    const jx = k.wr.range(b[0] + 0.5, b[3] - 0.5);
    k.box(jx - 0.06, y - 0.06, back - 0.05, jx + 0.06, y + 0.06, back, tint(M.steel, '#7a7a72'), { occlude: false });
    k.tube([jx, y - 0.06, back - 0.03], [jx, y0 + 1.2, back - 0.03], 0.01, tint(M.steel, '#8a8a82'), 5);
    k.box(jx - 0.04, y0 + 1.12, back - 0.03, jx + 0.04, y0 + 1.24, back, M.enamelCream, { occlude: false }); // switch plate
  }
}
/** Floor grime by grade: dark stains and litter (more when derelict), cigarette butts near the door. */
export function grime(k: Kit, b: Box, scale = 1) {
  const g = k.grade, n = Math.round([26, 16, 9, 4, 1][g] * scale);
  D.litter(k, b[0] + 0.3, b[2] + 0.3, b[3] - 0.3, b[5] - 0.3, b[1], n);
  for (let q = 0; q < 0 * lowN(k, Math.round([6, 4, 2, 1, 0][g] * scale)); q++) {   // stains off: with an unlit baked floor they read as holes; return with decals on the PBR path
    const x = k.wr.range(b[0] + 0.5, b[3] - 0.5), z = k.wr.range(b[2] + 0.5, b[5] - 0.5), s = k.wr.range(0.15, 0.4);
    k.cyl(x, b[1] + 0.001, z, s, 0.001, tint(M.concrete, '#4a4234'), 9);   // a water/grease ring: mid-tone so it reads as a stain, not a hole
  }
  for (let q = 0; q < lowN(k, [10, 6, 3, 1, 0][g]); q++) { const x = k.wr.range(b[0] + 0.8, b[3] - 0.8), z = b[2] + k.wr.range(0.2, 1.4); k.box(x, b[1] + 0.001, z, x + 0.03, b[1] + 0.009, z + 0.008, tint(M.paper, '#e8dcc0'), { occlude: false }); }
}

// ---------------------------------------------------------------- category sets
/** Office: file boxes, a wastebasket, a coat rack, a water cooler, a corkboard; papers on any desk-height surface. */
export function officeSet(k: Kit, b: Box) {
  wallLayer(k, b, { notices: 5 });
  const corkX = k.wr.range(b[0] + 0.9, b[3] - 0.9);
  k.box(corkX - 0.5, b[1] + 1.2, b[5] - 0.035, corkX + 0.5, b[1] + 1.9, b[5] - 0.02, tint(M.wood, '#a07a50'), { occlude: false });
  for (let q = 0; q < lowN(k, 7); q++) { const x = corkX + k.wr.range(-0.4, 0.3), y = b[1] + k.wr.range(1.25, 1.7); k.box(x, y, b[5] - 0.04, x + 0.12, y + 0.16, b[5] - 0.035, tint(M.paper, k.wr.pick(['#f0ead8', '#f0e8a0', '#e0e8f0'])), { occlude: false }); }
  k.at(b[1], () => {
    for (const [x, z] of wallSpots(k, b, 0.3, lowN(k, 3))) { let y = 0; for (let q = 0; q < k.wr.int(1, 3); q++) { bb(k, { x, z, yaw: k.wr.range(-0.1, 0.1) }, -0.22, y, -0.16, 0.22, y + 0.26, 0.16, tint(M.paper, '#b89a70'), 0.01); y += 0.26; } }
    for (const [x, z] of wallSpots(k, b, 0.2, 1)) k.cyl(x, 0, z, 0.15, 0.36, tint(M.steel, '#5a5a52'), 10, { top: false });
    for (const [x, z] of wallSpots(k, b, 0.25, 1)) P.coatRack(k, x, z);
    for (const [x, z, yaw] of wallSpots(k, b, 0.25, 1)) { bb(k, { x, z, yaw }, -0.16, 0, -0.16, 0.16, 0.95, 0.16, M.enamelCream, 0.02, { collide: 'cover' }); k.cyl(x, 0.95, z, 0.13, 0.42, tint(M.glass, '#9ab0c0'), 10); }
  });
  surfacePapers(k, b);
  grime(k, b, 0.6);
}
/** Shop: stock cartons in a corner, a broom, a stool behind the counter line, hand-lettered price cards on the walls. */
export function shopSet(k: Kit, b: Box) {
  wallLayer(k, b, { notices: 2, calendarBrand: k.wr.pick(['brand.cola_coma', 'brand.pep_up']) });
  { const x = k.wr.range(b[0] + 0.8, b[3] - 0.8), y = b[1] + 2.25, z = b[5] - 0.025;                  // enamelled tin soda sign over the counter line
    k.box(x - 0.4, y - 0.18, z - 0.008, x + 0.4, y + 0.18, z, tint(M.paintRed, '#b81e18'), { occlude: false });
    k.artSlot('sign', x, y, z - 0.01, 0.76, 0.32, 0, -1, undefined, k.wr.pick(['brand.cola_coma', 'brand.pep_up'])); }
  for (let q = 0; q < lowN(k, 5); q++) {                                              // price cards, red on white
    const left = k.wr.chance(0.5), z = k.wr.range(b[2] + 0.8, b[5] - 0.8), y = b[1] + k.wr.range(1.9, 2.3), x = left ? b[0] + 0.012 : b[3] - 0.016;
    k.box(x, y, z - 0.14, x + 0.004, y + 0.12, z + 0.14, tint(M.paper, '#f4f0e0'), { occlude: false });
    k.box(x + (left ? 0.004 : -0.002), y + 0.03, z - 0.1, x + (left ? 0.006 : 0), y + 0.08, z + 0.06, tint(M.paintRed, '#a82018'), { occlude: false });
  }
  k.at(b[1], () => {
    for (const [x, z] of wallSpots(k, b, 0.3, lowN(k, 3))) { let y = 0; for (let q = 0; q < k.wr.int(1, 3); q++) { const s = k.wr.range(0.35, 0.5); bb(k, { x, z, yaw: k.wr.range(-0.15, 0.15) }, -s / 2, y, -s / 2, s / 2, y + s * 0.7, s / 2, tint(M.paper, k.wr.pick(['#a08060', '#8a6a48', '#b89a70'])), 0.008); y += s * 0.7; } }
    for (const [x, z] of wallSpots(k, b, 0.12, 1)) { k.tube([x, 0.02, z], [x + 0.08, 1.35, z + 0.05], 0.012, M.woodLight, 5); bb(k, { x, z, yaw: 0 }, -0.15, 0, -0.03, 0.15, 0.12, 0.03, tint(M.fabricCamel, '#8a7448'), 0.01); }
  });
  grime(k, b, 0.8);
}
/** Bar: coat hooks, a cigarette machine if there is wall, wall frames, a letter board, ashtrays on free table surfaces. */
export function barSet(k: Kit, b: Box) {
  wallLayer(k, b, { calendar: true, notices: 1, conduit: false, calendarBrand: k.wr.pick(['brand.shafter', 'brand.rhinegilt']) });
  { const z = k.wr.range(b[2] + 1.5, b[5] - 1.5), y = b[1] + 2.0, x = b[3] - 0.03;                       // lit beer sign on the side wall
    k.box(x - 0.02, y - 0.22, z - 0.38, x, y + 0.22, z + 0.38, tint(M.neonPink, '#ffd890', { e: 0.6 }), { occlude: false });
    k.artSlot('sign', x - 0.025, y, z, 0.72, 0.4, -1, 0, undefined, k.wr.pick(['brand.shafter', 'brand.rhinegilt']));
    k.light(x - 0.3, y, z, [1.0, 0.75, 0.45], 0.35, 'neon'); }
  D.wallFrames(k, { x: b[3] - 0.02, z: b[5] - 1.4, yaw: Math.PI / 2 }, Math.min(2.6, b[5] - b[2] - 2), b[1] + 1.7, 3);
  if (!k.stools.some((s) => s[0] < (b[0] + b[3]) / 2)) for (let q = 0; q < lowN(k, 5); q++) { const z = b[2] + 0.8 + q * 0.3; k.tube([b[0] + 0.01, b[1] + 1.7, z], [b[0] + 0.08, b[1] + 1.75, z], 0.008, tint(M.chrome, '#9a8458'), 4); }   // coat hooks by the door
  k.at(b[1], () => { for (const [x, z, yaw] of wallSpots(k, b, 0.38, 1)) P.cigaretteMachine(k, { x, z, yaw }); });
  grime(k, b, 1);
}
/** Workshop / garage: oil drums, a tyre stack, a workbench with a vise, a pegboard of tools, oil stains, rags. */
export function workshopSet(k: Kit, b: Box) {
  wallLayer(k, b, { calendar: true, notices: 2, calendarBrand: k.wr.pick(['brand.moribund', 'brand.ex_oh']) });
  { const x = k.wr.range(b[0] + 1.0, b[3] - 1.0), y = b[1] + 2.4, z = b[5] - 0.025;
    k.box(x - 0.45, y - 0.3, z - 0.008, x + 0.45, y + 0.3, z, tint(M.enamelWhite, '#e8e0c8'), { occlude: false });
    k.artSlot('sign', x, y, z - 0.01, 0.86, 0.56, 0, -1, undefined, k.wr.pick(['brand.moribund', 'brand.ex_oh'])); }
  const px = k.wr.range(b[0] + 1.0, b[3] - 1.4);                                      // pegboard with tool outlines
  k.box(px - 0.6, b[1] + 1.1, b[5] - 0.03, px + 0.6, b[1] + 1.9, b[5] - 0.015, tint(M.wood, '#8a6a48'), { occlude: false });
  for (let q = 0; q < lowN(k, 9); q++) { const x = px - 0.5 + (q % 5) * 0.24, y = b[1] + 1.25 + Math.floor(q / 5) * 0.32; k.box(x, y, b[5] - 0.05, x + 0.03, y + k.wr.range(0.15, 0.28), b[5] - 0.03, k.wr.pick([M.steel, M.paintRed, M.black, M.chrome]), { occlude: false }); }
  k.at(b[1], () => {
    const wb: [number, number] = [px, b[5] - 0.4];
    const bench = freeAt(k, b, wb[0], wb[1], 0.35);
    if (bench) { D.workLight(k, wb[0], wb[1] - 0.1, b[4] - b[1], Math.max(0.6, b[4] - b[1] - 2.2), 1.8); bb(k, { x: wb[0], z: wb[1], yaw: 0 }, -0.8, 0, -0.32, 0.8, 0.9, 0.32, tint(M.woodDark, '#4a3a2a'), 0.02, { collide: 'cover' }); bb(k, { x: wb[0] + 0.6, z: wb[1] - 0.25, yaw: 0 }, -0.08, 0.9, -0.08, 0.08, 1.05, 0.08, tint(M.paintGrey, '#3a4a5a'), 0.01); }
    for (const [x, z, yaw] of wallSpots(k, b, 0.5, 1)) { k.model('steel_rack', x, 0, z, yaw); k.collider({ c: [x, 0.9, z], h: [0.5, 0.9, 0.25], yaw, cover: true }); }   // CC0 steel shelving (Poly Haven)
    if (bench) k.model('toolbox', wb[0] - 0.4, 0.9, wb[1] - 0.05, k.wr.range(-0.3, 0.3));
    for (const [x, z] of wallSpots(k, b, 0.34, lowN(k, 3))) { k.model('oil_drum', x, 0, z, k.wr.range(0, 6.28)); k.collider({ c: [x, 0.46, z], h: [0.32, 0.46, 0.32], yaw: 0, cover: true }); }   // CC0 steel drums
    for (const [x, z, yaw] of wallSpots(k, b, 0.4, 1)) { const n = k.wr.int(2, 4); for (let q = 0; q < n; q++) { const [tx, tz] = P.toWorld({ x, z, yaw }, (q - (n - 1) / 2) * 0.18, 0); k.model('old_tyre', tx, 0.3, tz, yaw + Math.PI / 2 + k.wr.range(-0.1, 0.1)); } k.collider({ c: [x, 0.3, z], h: [0.4, 0.3, 0.32], yaw, cover: true }); }   // CC0 tyres standing in a row
  });
  for (let q = 0; q < 0; q++) { const x = k.wr.range(b[0] + 1, b[3] - 1), z = k.wr.range(b[2] + 1, b[5] - 1), s = k.wr.range(0.2, 0.45); k.cyl(x, b[1] + 0.001, z, s, 0.001, tint(M.concrete, '#55503f'), 10); }   // oil stains: off (read as manholes on the baked floor), back with decals on the PBR path
  grime(k, b, 0.8);
}
/** Residential: a radiator, a rug, framed photos, a lamp, a laundry line of shirts on a chair back. */
export function residentialSet(k: Kit, b: Box) {
  wallLayer(k, b, { calendar: true, clock: k.wr.chance(0.5), notices: 0, conduit: false });
  D.wallFrames(k, { x: b[0] + 0.02, z: (b[2] + b[5]) / 2, yaw: -Math.PI / 2 }, Math.min(2, b[5] - b[2] - 1), 1.6, 3);
  k.at(b[1], () => { for (const [x, z, yaw] of wallSpots(k, b, 0.3, 1)) P.radiator(k, { x, z, yaw }, 0.8); for (const [x, z, yaw] of wallSpots(k, b, 0.3, 1)) k.model('suitcase', x, 0, z, yaw); for (const [x, z, yaw] of wallSpots(k, b, 0.3, 1)) ccChair(k, x, z, yaw); });
  const rx = (b[0] + b[3]) / 2, rz = (b[2] + b[5]) / 2;
  bb(k, { x: rx, z: rz, yaw: 0 }, -Math.min(1.2, (b[3] - b[0]) / 3), b[1] + 0.001, -Math.min(0.8, (b[5] - b[2]) / 3), Math.min(1.2, (b[3] - b[0]) / 3), b[1] + 0.008, Math.min(0.8, (b[5] - b[2]) / 3), k.wr.pick([M.carpetRed, M.carpetGreen, M.fabricPlaid]), 0.002);
  grime(k, b, 0.5);
}
/** Transit: newspapers and gum on the floor, a trash can, posters (art slots), a route map board. */
export function transitSet(k: Kit, b: Box) {
  for (let q = 0; q < lowN(k, 3); q++) { const z = k.wr.range(b[2] + 1, b[5] - 1); k.artSlot('poster', b[0] + 0.03, b[1] + 1.5, z, 0.7, 1.0, 1, 0, undefined, k.wr.pick(AMBIENT)); k.box(b[0] + 0.01, b[1] + 0.98, z - 0.38, b[0] + 0.025, b[1] + 2.02, z + 0.38, tint(M.steel, '#5a5a52'), { occlude: false }); }
  k.at(b[1], () => { for (const [x, z] of wallSpots(k, b, 0.25, lowN(k, 2))) P.trashCan(k, x, z); });
  transitFloor(k, b);
}
/** Transit floor only (platforms with open track edges): gum, newspapers, grime. */
export function transitFloor(k: Kit, b: Box) {
  for (let q = 0; q < lowN(k, 14); q++) { const x = k.wr.range(b[0] + 0.3, b[3] - 0.3), z = k.wr.range(b[2] + 0.3, b[5] - 0.3); k.cyl(x, b[1] + 0.001, z, 0.012, 0.002, tint(M.black, '#3a3630'), 5); }   // gum spots
  for (let q = 0; q < lowN(k, 5); q++) { const x = k.wr.range(b[0] + 0.5, b[3] - 0.5), z = k.wr.range(b[2] + 0.5, b[5] - 0.5); bb(k, { x, z, yaw: k.wr.range(0, 3) }, -0.14, b[1] + 0.001, -0.1, 0.14, b[1] + 0.006, 0.1, M.newsprint, 0.001); }   // tabloid folded, not a broadsheet
  grime(k, b, 1.2);
}
/** A CC0 painted wooden chair (Poly Haven, two mismatched designs) with its collider. */
export function ccChair(k: Kit, x: number, z: number, yaw: number) {
  k.model(k.wr.chance(0.5) ? 'kitchen_chair' : 'kitchen_chair_b', x, 0, z, yaw);
  k.collider({ c: [x, 0.45, z], h: [0.22, 0.45, 0.22], yaw, cover: false });
}
/** Green-shaded banker's lamp: a brass base and stem, the glass shade, a small 'shade' pool on the desk. */
export function deskLamp(k: Kit, x: number, y: number, z: number) {
  k.cyl(x, y, z, 0.07, 0.02, tint(M.chrome, '#9a8458'), 10);
  k.cyl(x, y + 0.02, z, 0.01, 0.3, tint(M.chrome, '#9a8458'), 6);
  k.cyl(x, y + 0.3, z + 0.06, 0.11, 0.07, tint(M.enamelGreen, '#1e5a32', { e: 0.25 }), 10, { r1: 0.05 });
  k.light(x, y + 0.29, z + 0.06, [1.0, 0.82, 0.55], 0.5, 'shade');
}
/** Papers, an ashtray, a phone on desk-height collider tops (0.7-0.8 m) inside the box. */
function surfacePapers(k: Kit, b: Box) {
  let lamps = 0;
  for (const c of k.colliders) {
    const top = c.c[1] + c.h[1] - b[1];
    if (top < 0.7 || top > 0.82 || c.h[0] < 0.4 || c.h[2] < 0.25) continue;
    if (c.c[0] < b[0] || c.c[0] > b[3] || c.c[2] < b[2] || c.c[2] > b[5]) continue;
    if (!k.wr.chance(0.8)) continue;
    D.paperStacks(k, c.c[0] + k.wr.range(-0.2, 0.2), c.c[1] + c.h[1], c.c[2] + k.wr.range(-0.1, 0.1), k.wr.int(1, 3));
    if (k.wr.chance(0.6)) k.cyl(c.c[0] + c.h[0] * 0.6, c.c[1] + c.h[1], c.c[2], 0.06, 0.02, M.glass, 8);
    if (lamps < 3) { lamps++; deskLamp(k, c.c[0] - c.h[0] * 0.55, c.c[1] + c.h[1], c.c[2] - c.h[2] * 0.3); }
  }
}
const SETS: Record<SetKind, (k: Kit, b: Box) => void> = { office: officeSet, shop: shopSet, bar: barSet, workshop: workshopSet, residential: residentialSet, transit: transitSet };
/**
 * Mid-floor pass: the big Tier B shells leave the middle empty. Walk a grid over the free floor (keeping a 2 m entrance
 * zone and a 1.2 m aisle) and place the category's island where a 0.9 m disc is clear: desk clusters (office), shelving
 * islands (shop), tables with chairs (bar), engine stands and parts carts (workshop), benches (transit). Capped by area.
 */
export function midFloor(k: Kit, kind: SetKind, b: Box) {
  if (kind === 'residential') return;
  const W = b[3] - b[0], Dp = b[5] - b[2], cap = lowN(k, Math.max(1, Math.min(kind === 'workshop' ? 2 : 6, Math.floor((W * Dp) / 14))));
  const step = kind === 'shop' ? 2.6 : 2.3, spots: [number, number][] = [];
  for (let z = b[2] + (kind === 'workshop' ? Math.max(2.4, Dp * 0.55) : 2.4); z < b[5] - 1.3; z += step)   // garages: keep the bay lanes by the door clear
    for (let x = b[0] + 1.4; x < b[3] - 1.3; x += step) spots.push([x + k.wr.range(-0.2, 0.2), z + k.wr.range(-0.2, 0.2)]);
  let n = 0;
  k.at(b[1], () => {
    const sd = k.doors.find((d) => d.street && Math.abs(Math.cos(d.yaw)) > 0.9);
    for (const [x, z] of spots) {
      if (n >= cap) break;
      if (sd && Math.hypot(sd.hinge[0] - x, sd.hinge[2] - z) < 6 && Math.abs(x - sd.hinge[0] - Math.cos(sd.yaw) * sd.w / 2) < 1.45 && z - sd.hinge[2] < 4.6) continue;   // nothing straight ahead of the street door (walked in the game: a table stopped you two steps in)
      if (!freeAt(k, b, x, z, 0.9) || Math.abs(x - (b[0] + b[3]) / 2) < 0.6 && W < 6) continue;   // narrow rooms: keep the centre aisle
      n++;
      const f = { x, z, yaw: k.wr.pick([0, Math.PI]) + k.wr.range(-0.08, 0.08) };
      if (kind === 'office') {
        P.desk(k, f, 1.4, 0.7, k.wr.pick([M.steel, M.woodDark, tint(M.steel, '#5a6a5a')]), true);
        const [cx, cz] = P.toWorld(f, 0, 1.05); P.chair(k, { x: cx, z: cz, yaw: f.yaw + Math.PI + k.wr.range(-0.4, 0.4) }, M.woodDark, M.vinylBrown);
        if (k.wr.chance(0.6)) { const [lx, lz] = P.toWorld(f, -0.5, 0.2); deskLamp(k, lx, 0.76, lz); }
        const [qx, qz] = P.toWorld(f, k.wr.range(0, 0.4), 0.35); D.paperStacks(k, qx, 0.76, qz, k.wr.int(1, 3));
      } else if (kind === 'shop') {
        P.shelves(k, { x: x - 0.9, z, yaw: f.yaw }, 1.8, { h: 1.4, d: 0.5, levels: 3, goods: k.wr.pick(['boxes', 'cans', 'mixed', 'hardware']) as never });
      } else if (kind === 'bar') {
        P.table(k, f, 0.7, 0.7, tint(M.woodDark, '#4a3424'), 0.74, M.black);
        if (!foodHere(k.id, x, z, 0.06)) k.cyl(x, 0.74, z, 0.06, 0.02, M.glass, 8);
        for (const a of [0, Math.PI / 2, Math.PI, -Math.PI / 2]) { if (k.wr.chance(0.3)) continue; const [cx, cz] = P.toWorld(f, Math.sin(a) * 0.55, -Math.cos(a) * 0.55); k.wr.next(); bentwoodChair(k, { x: cx, z: cz, yaw: f.yaw + Math.PI - a + k.wr.range(-0.3, 0.3) }); }
      } else if (kind === 'workshop') {
        bb(k, f, -0.35, 0, -0.25, 0.35, 0.55, 0.25, tint(M.paintGrey, '#3a4a5a'), 0.02, { collide: 'cover' });       // engine stand
        bb(k, f, -0.3, 0.55, -0.22, 0.3, 0.95, 0.22, tint(M.steel, '#3a3a36'), 0.04);                                   // the engine block
        for (const sx of [-0.18, 0.18]) k.cyl(...(P.toWorld(f, sx, 0) as [number, number]).flatMap((v, i) => (i === 0 ? [v, 0.95] : [v])) as [number, number, number], 0.07, 0.12, tint(M.steel, '#4a4a46'), 8);
        const [px, pz] = P.toWorld(f, 0.9, 0.3); bb(k, { x: px, z: pz, yaw: f.yaw }, -0.3, 0.1, -0.2, 0.3, 0.75, 0.2, M.paintRed, 0.02, { collide: 'cover' }); D.paperStacks(k, px, 0.75, pz, 1);
      } else if (kind === 'transit') {
        P.bench(k, f, 1.8, tint(M.wood, '#5a4430'));
      }
    }
  });
}
/** Apply a set to a box (the entry point heroes and Tier B kinds call): edges and walls, then the mid-floor islands. */
export function dressSet(k: Kit, kind: SetKind, b: Box, mid = true) { SETS[kind](k, b); if (mid) midFloor(k, kind, b); }
export type { Mat };
