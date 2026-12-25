/**
 * Story-critical side rooms brought to the hand-dressed level (oversight, 2026-12-02: "purpose fill, not a sprinkle").
 * Each is a dense, purpose-specific dressing pass over its Tier B base (or its own base for the Teletrack), with repeated
 * stock generated procedurally into the cell's merged mesh, so density costs vertices, not draw calls.
 *   Teletrack (OTB parlor): tote boards, TV odds monitors, grilled betting windows, standing ledges and high tables,
 *     ashtray stands, ankle-deep discarded tickets, overflowing bins, smoke.
 *   Dukes' garage: a two-post lift (vehicle slot for the vehicles system), a parts wall, a bench with a vice, an air
 *     compressor and hose reel, an engine hoist, a creeper, drip pans, a tyre rack.
 *   Krause Hardware: rope coils and chain on wall pegs, pails hung from the ceiling, ladders, a paint-can pyramid,
 *     a rake and shovel rack, a pegboard of tools behind the counter.
 *   Daily Ticker night bureau: wire teletypes spilling paper, bundled papers, the photo wall, a light table, file cabinets.
 */
import { M, type Mat, tint } from '../../kit/materials';
import type { Kit } from '../../kit/Kit';
import * as P from '../../kit/props';
import { bb } from '../../kit/propsGap';
import * as D from '../../kit/dress';
import { type GenCtx } from '../common';
import { shopShell, shopLights, backRoom } from '../common';

type Box = [number, number, number, number, number, number];
const lowN = (k: Kit, n: number) => (k.low ? Math.max(1, Math.round(n * 0.5)) : n);
const PAPER = ['#efe8d4', '#e8e0c8', '#f2ecd8', '#dcd2b4', '#f0e6a8', '#d8e4ec'];
function slips(k: Kit, x0: number, z0: number, x1: number, z1: number, y: number, n: number) {
  for (let q = 0; q < lowN(k, n); q++) { const x = k.wr.range(x0, x1), z = k.wr.range(z0, z1), w = k.wr.range(0.04, 0.09); bb(k, { x, z, yaw: k.wr.range(0, Math.PI) }, -w, y + 0.0015 + (q % 4) * 0.0012, -w * 0.45, w, y + 0.003 + (q % 4) * 0.0012, w * 0.45, tint(M.paper, k.wr.pick(PAPER)), 0.0005); }
}

// ---------------------------------------------------------------- office base (no shop shelving)
/** Shell, lights and back room for office-type side rooms (bail bonds, bureaus, telegraph): the generic-shop base put
 *  grocery shelving down their walls. Their furniture comes from the content dressing and the office set. */
export function genOfficeBase(c: GenCtx) {
  // per-room wall finish (oversight: the same brick in four rooms read as copy-paste): painted plaster in a period colour,
  // glazed tile, painted-over brick or panelling, each with its own tint and wear
  const r = c.r, hue = r.pick(['#c8c0a0', '#a8b4a0', '#c8b490', '#b0b8b8', '#d0c4a8', '#9aa890']);
  const wall = r.pick([tint(M.plasterCream, hue, { wear: r.range(0.2, 0.7) }), tint(M.plasterGreen, '#9aa890', { wear: r.range(0.3, 0.7) }), tint(M.brickPainted, hue, { wear: r.range(0.3, 0.8) }), tint(M.panelingLight, '#7a5a3a', { wear: r.range(0.2, 0.5) }), tint(M.subway, '#d8d4c4', { wear: r.range(0.3, 0.6) })]);
  const s = shopShell(c, c.unit.kind, { wall, floor: r.pick([tint(M.lino, '#5a5a4a'), M.linoGreen, tint(M.planksWorn, '#6a5a48'), tint(M.checkerBW, '#b8b0a0')]) });
  shopLights(c, s, { kind: c.r.chance(0.6) ? 'fluor' : 'globe' });
  backRoom(c, s, 'office');
}

// ---------------------------------------------------------------- Teletrack (own base)
export function genTeletrack(c: GenCtx) {
  const { k } = c; const s = shopShell(c, c.unit.kind, { floor: tint(M.lino, '#6a5e4a'), wall: tint(M.plasterYellow, '#b8a878', { wear: 0.7 }) }); shopLights(c, s, { kind: 'fluor', intensity: 1.6 });
  k.haze = 0.03;                                                                     // cigarette smoke over the floor
  const W = s.x1 - s.x0, Dd = s.z1 - s.z0, H = s.H;
  // tote boards high on both side walls: black boards, rows of white result plates, a lit header, art slots for the race cards
  for (const [x, nx] of [[s.x0 + 0.03, 1], [s.x1 - 0.03, -1]] as [number, number][]) {
    const z0 = s.z0 + 2.2, z1 = s.z1 - 1.6, len = z1 - z0; if (len < 2) continue;
    k.box(Math.min(x, x + nx * 0.05), 1.9, z0, Math.max(x, x + nx * 0.05), Math.min(H - 0.3, 3.3), z1, tint(M.black, '#14181a'), { occlude: false });
    for (let row = 0; row < 6; row++) for (let col = 0; col < Math.floor(len / 0.22); col++) { if (k.wr.chance(0.25)) continue; const zz = z0 + 0.1 + col * 0.22, yy = 2.0 + row * 0.2; k.box(Math.min(x, x + nx * 0.06), yy, zz, Math.max(x, x + nx * 0.06), yy + 0.12, zz + 0.16, tint(M.paper, '#e8e4d8', { e: 0.15 }), { occlude: false }); }
    k.artSlot('sign', x + nx * 0.065, Math.min(H - 0.35, 3.15), (z0 + z1) / 2, Math.min(3, len), 0.18, nx, 0);
    // standing ledge under each board, with pencils on chains, form stacks and ashtrays
    k.box(Math.min(x, x + nx * 0.32), 1.08, z0, Math.max(x, x + nx * 0.32), 1.12, z1, M.woodDark, { collide: true });
    for (let zz = z0 + 0.3; zz < z1; zz += 0.9) { D.paperStacks(k, x + nx * 0.18, 1.12, zz, 1); if (k.wr.chance(0.6)) k.cyl(x + nx * 0.2, 1.12, zz + 0.4, 0.05, 0.015, M.glass, 8); k.tube([x + nx * 0.05, 1.3, zz + 0.2], [x + nx * 0.22, 1.12, zz + 0.25], 0.003, M.steel, 3); }
    slips(k, Math.min(x, x + nx * 1.4), z0, Math.max(x, x + nx * 1.4), z1, 0, 120);   // drifts of tickets under the ledges
  }
  // TV odds monitors on ceiling brackets over the windows
  for (let q = 0; q < Math.min(4, Math.floor(W / 1.8)); q++) {
    const x = s.x0 + 1.0 + q * 1.8, z = s.z1 - 1.6, y = H - 0.75;
    k.tube([x, H, z], [x, y + 0.42, z], 0.02, M.steel, 5);
    bb(k, { x, z, yaw: Math.PI }, -0.3, y, -0.25, 0.3, y + 0.42, 0.25, tint(M.paintGrey, '#3a3a3a'), 0.02);
    k.box(x - 0.24, y + 0.06, z - 0.26, x + 0.24, y + 0.36, z - 0.25, tint(M.tvGlow, '#a8c8b8', { e: 0.9 }), { occlude: false });
    k.light(x, y + 0.2, z - 0.6, [0.7, 0.85, 0.8], 0.25, 'neon');
  }
  // grilles over the betting windows (the content dressing adds the glass, counter and clerks)
  for (let x = s.x0 + 0.25; x < s.x1 - 0.25; x += 0.09) k.tube([x, 1.06, s.z1 - 0.995], [x, 2.1, s.z1 - 0.995], 0.006, M.steel, 4);
  // high round tables mid-floor, ashtray stands, overflowing bins, the form rack by the door
  k.at(0, () => {
    for (let z = s.z0 + 3.2; z < s.z1 - 3.0; z += 2.6) for (const fx of W > 5.5 ? [0.36, 0.64] : [0.5]) {
      const x = s.x0 + W * fx;
      k.cyl(x, 0, z, 0.22, 0.03, M.steel, 10); k.cyl(x, 0.03, z, 0.035, 1.05, M.chrome, 8); k.cyl(x, 1.08, z, 0.38, 0.03, tint(M.formicaCream, '#c8b890'), 14, { collide: true });
      D.paperStacks(k, x + 0.1, 1.11, z, 1); k.cyl(x - 0.15, 1.11, z + 0.1, 0.05, 0.015, M.glass, 8);
    }
    for (let q = 0; q < lowN(k, 5); q++) { const x = k.wr.range(s.x0 + 1, s.x1 - 1), z = k.wr.range(s.z0 + 2.5, s.z1 - 2.5); k.cyl(x, 0, z, 0.15, 0.02, M.black, 10); k.cyl(x, 0.02, z, 0.02, 0.62, M.chrome, 6); k.cyl(x, 0.64, z, 0.14, 0.05, M.chrome, 10); }
    for (const [x, z] of [[s.x0 + 0.5, s.z0 + 2.0], [s.x1 - 0.5, s.z0 + 2.0], [s.x0 + W / 2, s.z1 - 2.6]] as [number, number][]) { k.cyl(x, 0, z, 0.2, 0.55, tint(M.steel, '#5a5a52'), 10, { top: false, collide: true }); slips(k, x - 0.18, z - 0.18, x + 0.18, z + 0.18, 0.55, 14); slips(k, x - 0.5, z - 0.5, x + 0.5, z + 0.5, 0, 16); }
    bb(k, { x: s.doorX + 1.3, z: s.z0 + 0.4, yaw: 0 }, -0.4, 0.9, -0.12, 0.4, 1.7, 0.12, M.woodDark, 0.01);
    for (let q = 0; q < 12; q++) { const x = s.doorX + 1.0 + (q % 4) * 0.18, y = 0.95 + Math.floor(q / 4) * 0.25; bb(k, { x, z: s.z0 + 0.27, yaw: 0 }, -0.07, y, -0.01, 0.07, y + 0.12, 0.01, tint(M.paper, '#efe6c8'), 0.001); }
  });
  slips(k, s.x0 + 0.3, s.z0 + 1.2, s.x1 - 0.3, s.z1 - 1.2, 0, 220);                    // the floor: tickets everywhere
  k.artSlot('notice', s.x0 + 0.04, 1.6, s.z0 + 1.4, 0.3, 0.4, 1, 0);                    // NO SMOKING (ignored)
  P.wallClock(k, s.x0 + W / 2, H - 0.4, s.z1 - 0.03, 0, -1);
  k.slot('bettor', s.x0 + 0.5, 0, s.z0 + 3.0, -Math.PI / 2); k.slot('bettor', s.x1 - 0.5, 0, s.z0 + 4.2, Math.PI / 2); k.slot('bettor', s.x0 + W * 0.36, 0, s.z0 + 3.6, 0);
  void Dd; backRoom(c, s, 'office');
}

// ---------------------------------------------------------------- Dukes' garage (over genGarage)
export function dressDukes(k: Kit, b: Box) {
  const y0 = b[1], W = b[3] - b[0], Dd = b[5] - b[2], H = b[4] - b[1];
  k.at(y0, () => {
    // two-post lift in the second bay, arms out, raised; the car is a vehicle slot the vehicles system fills (sedan, wheels off)
    const lx = b[0] + Math.min(W - 2.5, 6.0), lz = b[2] + Dd * 0.55, lift = 1.55;
    for (const sx of [-1.45, 1.45]) {
      bb(k, { x: lx + sx, z: lz, yaw: 0 }, -0.16, 0, -0.16, 0.16, Math.min(H - 0.3, 3.6), 0.16, tint(M.paintRed, '#a02818'), 0.015, { collide: true });
      bb(k, { x: lx + sx, z: lz, yaw: 0 }, -0.3, 0, -0.3, 0.3, 0.02, 0.3, M.steel, 0.005);
      for (const dz of [-0.9, 0.9]) k.tube([lx + sx, lift, lz], [lx + sx * 0.45, lift, lz + dz], 0.045, tint(M.steel, '#4a4a46'), 6);
      bb(k, { x: lx + sx, z: lz, yaw: 0 }, -0.2, lift - 0.12, -0.2, 0.2, lift + 0.1, 0.2, tint(M.steel, '#3a3a36'), 0.01);
    }
    k.box(lx - 1.45, Math.min(H - 0.35, 3.55), lz - 0.06, lx + 1.45, Math.min(H - 0.3, 3.6), lz + 0.06, tint(M.paintRed, '#a02818'), { occlude: false });   // overhead tie bar
    k.slot('vehicle_on_lift', lx, lift + 0.1, lz, 0);
    k.collider({ c: [lx, lift + 0.75, lz], h: [0.95, 0.65, 2.4], yaw: 0, cover: false });   // the car's volume on the lift (keeps islands and players' heads out)
    k.marker('prop', lx, lift, lz, 'two-post lift (car up, wheels off; vehicles system fills the slot)');
    k.cyl(lx, 0.002, lz + 0.3, 0.42, 0.06, tint(M.black, '#2a2622'), 14);                // drip pan
    k.cyl(lx, 0.06, lz + 0.3, 0.38, 0.002, tint(M.black, '#0e0c0a'), 14);
    bb(k, { x: lx + 0.6, z: lz + 1.6, yaw: 0.3 }, -0.25, 0.06, -0.5, 0.25, 0.12, 0.5, tint(M.paintRed, '#7a2a1a'), 0.02);   // creeper
    for (const [cx, cz] of [[-0.18, -0.4], [0.18, -0.4], [-0.18, 0.4], [0.18, 0.4]]) k.cyl(lx + 0.6 + cx, 0, lz + 1.6 + cz, 0.03, 0.06, M.rubber, 6);
    // parts wall: full-height steel shelving down the x1 wall, boxed parts, fan belts and hoses hung above
    const pl = Math.max(1.5, Math.min(Dd * 0.55 - 2.4, 6));
    P.shelves(k, { x: b[3] - 0.5, z: b[5] - 2.4, yaw: Math.PI / 2 }, pl, { goods: 'boxes', h: 2.4, d: 0.45, levels: 6, mat: tint(M.steel, '#4a5a4a') });
    for (let q = 0; q < lowN(k, 10); q++) { const z = b[5] - 2.6 - q * (pl / 10); k.cyl(b[3] - 0.08, 2.75, z, 0.16, 0.02, M.rubber, 12); }
    // bench with vice along the x0 back wall, pegboard and drop light over it
    const bz = b[5] - 0.45, bx = b[0] + 1.6;
    bb(k, { x: bx, z: bz, yaw: 0 }, -1.2, 0, -0.35, 1.2, 0.9, 0.35, tint(M.woodDark, '#3a2e22'), 0.02, { collide: 'cover' });
    k.model('bench_vice', bx + 0.9, 0.99, bz - 0.25, Math.PI);                                   // CC0 bench vice
    k.model('tool_chest', bx + 1.6, 0, bz - 0.1, Math.PI); k.collider({ c: [bx + 1.6, 0.33, bz - 0.1], h: [0.36, 0.33, 0.21], yaw: 0, cover: true });
    for (let q = 0; q < 2; q++) k.model('jerrycan', b[3] - 0.3, 0, b[2] + Dd * 0.42 + 0.8 + q * 0.2, Math.PI / 2);
    k.box(bx - 1.1, 1.1, b[5] - 0.03, bx + 1.1, 2.1, b[5] - 0.015, tint(M.wood, '#8a6a48'), { occlude: false });
    for (let q = 0; q < lowN(k, 16); q++) { const x = bx - 1.0 + (q % 8) * 0.26, y = 1.2 + Math.floor(q / 8) * 0.45; k.box(x, y, b[5] - 0.05, x + 0.03, y + k.wr.range(0.15, 0.32), b[5] - 0.03, k.wr.pick([M.steel, M.chrome, M.paintRed, M.black]), { occlude: false }); }
    D.workLight(k, bx, bz - 0.2, H, Math.max(0.8, H - 2.1), 1.8);
    D.paperStacks(k, bx - 0.8, 0.9, bz, 2);
    // air compressor and hose reel by the bench; engine hoist; tyre rack
    const ax = b[3] - 0.45, az = b[2] + Dd * 0.42;                                       // air compressor on the x1 wall, hose reel above
    k.tube([ax, 0.35, az - 0.5], [ax, 0.35, az + 0.5], 0.26, tint(M.paintRed, '#8a2a1a'), 12);
    bb(k, { x: ax, z: az, yaw: 0 }, -0.18, 0.6, -0.25, 0.18, 0.95, 0.25, tint(M.paintGrey, '#3a3a3a'), 0.02);
    k.collider({ c: [ax, 0.45, az], h: [0.3, 0.45, 0.6], yaw: 0, cover: true });
    k.tube([b[3] - 0.08, 1.8, az - 0.06], [b[3] - 0.2, 1.8, az - 0.06], 0.18, M.rubber, 12);
    const hx = b[0] + 1.6, hz = b[2] + Dd * 0.75;                                       // A-frame engine hoist
    k.tube([hx - 0.5, 0, hz], [hx, 2.2, hz], 0.05, tint(M.paintRed, '#a02818'), 6); k.tube([hx + 0.5, 0, hz], [hx, 2.2, hz], 0.05, tint(M.paintRed, '#a02818'), 6);
    k.tube([hx, 2.2, hz], [hx + 1.2, 2.0, hz], 0.045, tint(M.paintRed, '#a02818'), 6); k.tube([hx + 1.2, 2.0, hz], [hx + 1.2, 1.3, hz], 0.008, M.steel, 4);
    k.collider({ c: [hx, 1.1, hz], h: [0.55, 1.1, 0.2], yaw: 0, cover: false });
    for (let q = 0; q < lowN(k, 8); q++) { const tz = b[2] + Dd * 0.4 + 0.1 + q * 0.2; k.model('old_tyre', b[0] + 0.32, 0.34, tz, Math.PI / 2 + k.wr.range(-0.08, 0.08)); }   // CC0 tyres standing in the rack
    k.collider({ c: [b[0] + 0.32, 0.34, b[2] + Dd * 0.4 + lowN(k, 8) * 0.1], h: [0.12, 0.34, lowN(k, 8) * 0.1 + 0.1], yaw: 0, cover: true });
    k.box(b[0] + 0.02, 0.0, b[2] + Dd * 0.4 - 0.1, b[0] + 0.32, 0.04, b[2] + Dd * 0.4 + lowN(k, 8) * 0.28, M.steel, { collide: true });
    // grease on the floor around the bays: rags, cans, a floor jack
    for (let q = 0; q < lowN(k, 8); q++) { const x = k.wr.range(b[0] + 2, b[3] - 2), z = k.wr.range(b[2] + Dd * 0.4, b[5] - 1.5); bb(k, { x, z, yaw: k.wr.range(0, 3) }, -0.12, 0.001, -0.08, 0.12, 0.02, 0.08, tint(M.fabricCamel, '#8a6a3a'), 0.01); }
    for (let q = 0; q < lowN(k, 6); q++) k.cyl(k.wr.range(b[0] + 2, b[3] - 2), 0, k.wr.range(b[2] + Dd * 0.45, b[5] - 1.5), 0.06, 0.16, tint(M.steel, k.wr.pick(['#8a2a1a', '#2a4a2a', '#c8a020'])), 8);
    bb(k, { x: lx - 2.2, z: lz + 1.2, yaw: 1.2 }, -0.15, 0, -0.5, 0.15, 0.18, 0.5, tint(M.paintRed, '#902418'), 0.02, { collide: true });
  });
}

// ---------------------------------------------------------------- Krause Hardware (over genHardware)
export function dressKrause(k: Kit, b: Box) {
  const y0 = b[1], W = b[3] - b[0], Dd = b[5] - b[2], H = b[4] - b[1];
  k.at(y0, () => {
    // rope coils and chain on pegs high on the x0 wall
    for (let q = 0; q < lowN(k, 6); q++) { const z = b[2] + 2.0 + q * 0.55; k.tube([b[0] + 0.05, 2.75, z], [b[0] + 0.2, 2.75, z], 0.01, M.steel, 4); k.tube([b[0] + 0.12, 2.6, z - 0.04], [b[0] + 0.12, 2.6, z + 0.04], 0.16, q % 3 === 2 ? tint(M.steel, '#5a5a52') : tint(M.fabricCamel, '#b89a60'), 10); }
    // galvanised pails and watering cans hung from the ceiling on a wire
    for (let q = 0; q < lowN(k, 8); q++) { const x = b[0] + 1.0 + (q % 4) * Math.max(0.5, (W - 2) / 4), z = b[2] + 1.6 + Math.floor(q / 4) * 0.7; k.tube([x, H, z], [x, H - 0.55, z], 0.003, M.steel, 3); k.cyl(x, H - 0.85, z, 0.13, 0.28, tint(M.steel, '#9a9a92'), 10, { top: false, r1: 0.11 }); }
    // ladders leaning by the door wall, a rake/shovel rack, the paint-can pyramid, a broom bin
    for (let q = 0; q < 2; q++) k.model('ladder', b[3] - 0.6 - q * 0.65, 0, b[2] + 0.7, Math.PI + k.wr.range(-0.15, 0.15));   // CC0 wooden step ladders for sale
    k.collider({ c: [b[3] - 0.75, 1.2, b[2] + 0.7], h: [0.5, 1.2, 0.35], yaw: 0, cover: false });
    const rx = b[0] + 0.4, rz = b[2] + 1.2;
    for (let q = 0; q < lowN(k, 8); q++) { const z = rz + q * 0.12; k.tube([rx, 0.05, z], [rx + 0.12, 1.55, z], 0.014, M.woodLight, 4); bb(k, { x: rx, z, yaw: 0 }, -0.12, 0.0, -0.02, 0.12, 0.25, 0.02, q % 2 ? M.steel : tint(M.steel, '#5a5a52'), 0.004); }
    const px = b[0] + W / 2 + 0.8, pz = b[2] + 2.1; let lvl = 0;                      // paint-can pyramid on a pallet (behind the doorway: validator doorway rule)
    for (let n = 4; n > 0; n--, lvl++) for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) k.cyl(px + (i - (n - 1) / 2) * 0.2, 0.1 + lvl * 0.19, pz + (j - (n - 1) / 2) * 0.2, 0.085, 0.18, tint(M.steel, k.wr.pick(['#b8b8b0', '#c8c0a8'])), 10);
    D.pallet(k, px, 0, pz, 0, false);
    for (let q = 0; q < 6; q++) k.model('oil_tin', b[0] + 1.2 + q * 0.14, 1.05, b[5] - 2.6, k.wr.range(0, 6.28));   // oil tins on the counter end
    k.artSlot('sign', px, 1.2, pz - 0.45, 0.4, 0.25, 0, -1);
    // pegboard wall behind the counter: hammers, saws, wrenches outlines
    const kz = b[5] - 0.02;
    k.box(b[0] + 0.4, 1.2, kz - 0.015, b[3] - 0.4, 2.6, kz, tint(M.wood, '#a08058'), { occlude: false });
    for (let q = 0; q < lowN(k, 30); q++) { const x = b[0] + 0.5 + (q % 15) * ((W - 1) / 15), y = 1.3 + Math.floor(q / 15) * 0.6; const t = q % 3; if (t === 0) bb(k, { x, z: kz - 0.03, yaw: 0 }, -0.015, y, -0.01, 0.015, y + 0.3, 0.01, M.woodLight, 0.002); else if (t === 1) bb(k, { x, z: kz - 0.03, yaw: 0 }, -0.08, y + 0.1, -0.004, 0.08, y + 0.35, 0.004, M.steel, 0.002); else bb(k, { x, z: kz - 0.03, yaw: 0 }, -0.012, y, -0.008, 0.012, y + 0.22, 0.008, M.chrome, 0.002); }
    void Dd;
  });
}

// ---------------------------------------------------------------- Daily Ticker night bureau (over the office set)
export function dressTicker(k: Kit, b: Box) {
  const y0 = b[1], W = b[3] - b[0], Dd = b[5] - b[2];
  k.at(y0, () => {
    // wire teletypes along the x1 wall, each spilling a long tongue of paper to the floor
    for (let q = 0; q < Math.min(3, Math.floor((Dd - 4) / 1.4)); q++) {
      const x = b[3] - 0.5, z = b[2] + 2.0 + q * 1.4, f = { x, z, yaw: Math.PI / 2 };
      bb(k, f, -0.4, 0, -0.3, 0.4, 0.95, 0.3, tint(M.paintGrey, '#6a6a5e'), 0.03, { collide: 'cover' });
      bb(k, f, -0.35, 0.95, -0.25, 0.35, 1.15, 0.2, tint(M.paintGrey, '#5a5a50'), 0.04);
      k.tube([x - 0.15, 1.12, z - 0.3], [x - 0.15, 1.12, z + 0.3], 0.07, tint(M.paper, '#f0ead8'), 10);
      k.quad([x - 0.3, 1.1, z - 0.28], [0, 0, 0.56], [-0.5, -1.09, 0], [-0.9, 0.4, 0], tint(M.paper, '#efe9d6'));    // paper tongue to the floor
      bb(k, { x: x - 0.95, z, yaw: Math.PI / 2 }, -0.28, 0.0, -0.4, 0.28, 0.02, 0.4, tint(M.paper, '#ece4cc'), 0.002);
      k.marker('prop', x, 1.0, z, q === 0 ? 'wire teletype (the story comes in here)' : 'wire teletype');
    }
    // bundles of tied papers stacked by the door, the photo wall, the light table, the file cabinets
    for (let q = 0; q < lowN(k, 6); q++) { const x = b[0] + 0.5 + (q % 3) * 0.5, z = b[2] + 1.5 + Math.floor(q / 3) * 0.45, h = 0.28; let y = 0; for (let s = 0; s < k.wr.int(2, 4); s++) { bb(k, { x, z, yaw: k.wr.range(-0.1, 0.1) }, -0.22, y, -0.17, 0.22, y + h, 0.17, M.newsprint, 0.01, { collide: s === 0 ? 'cover' : undefined }); k.box(x - 0.225, y + h * 0.4, z - 0.01, x + 0.225, y + h * 0.45, z + 0.01, tint(M.paper, '#b89a60'), { occlude: false }); y += h; } }
    for (let q = 0; q < lowN(k, 18); q++) { const x = b[0] + 1.0 + (q % 6) * Math.min(0.5, (W - 2) / 6), y = 1.3 + Math.floor(q / 6) * 0.32; k.box(x, y, b[5] - 0.035, x + 0.25, y + 0.2, b[5] - 0.025, tint(M.paper, k.wr.pick(['#d8d4cc', '#c8c4bc', '#e8e4dc'])), { occlude: false }); }
    k.artSlot('photo', b[0] + 1.0 + Math.min(1.5, (W - 2) / 2), 1.75, b[5] - 0.04, Math.min(3, W - 2), 1.0, 0, -1);
    const tx = b[0] + W * 0.5, tz = b[5] - 1.6;                                         // light table: lit glass top
    bb(k, { x: tx, z: tz, yaw: 0 }, -0.6, 0, -0.4, 0.6, 0.9, 0.4, tint(M.paintGrey, '#5a5a52'), 0.02, { collide: 'cover' });
    k.box(tx - 0.55, 0.9, tz - 0.35, tx + 0.55, 0.92, tz + 0.35, tint(M.enamelWhite, '#f0f4f0', { e: 0.8 }), { occlude: false });
    for (let q = 0; q < 5; q++) k.box(tx - 0.45 + q * 0.18, 0.921, tz - 0.2, tx - 0.33 + q * 0.18, 0.923, tz + 0.15, tint(M.black, '#3a3020'), { occlude: false });   // negative strips
    k.light(tx, 1.1, tz, [0.9, 0.95, 1.0], 0.5, 'neon');
    for (let q = 0; q < Math.min(4, Math.floor((W - 1) / 0.5)); q++) P.fileCabinet(k, { x: b[0] + 1.85 + q * 0.5, z: b[5] - 0.35, yaw: Math.PI });   // clear of the back-room door
    D.litter(k, b[0] + 0.3, b[2] + 0.5, b[3] - 0.3, b[5] - 0.5, 0, 30);
  });
}
export type { Mat };

// ---------------------------------------------------------------- telegraph office and taxi bureau (public-counter rooms)
/** Telegraph office: stand-up writing ledges with telegram blanks down both walls, a pigeonhole sorting wall behind the
 *  counter, a rate board, a bench of messengers' caps. */
export function dressTelegraph(k: Kit, b: Box) {
  const y0 = b[1], W = b[3] - b[0], Dd = b[5] - b[2];
  k.at(y0, () => {
    for (const [x, nx] of [[b[0] + 0.02, 1], [b[3] - 0.02, -1]] as [number, number][]) {
      const z0 = b[2] + 1.6, z1 = b[5] - 2.4; if (z1 - z0 < 1) continue;
      k.box(Math.min(x, x + nx * 0.4), 1.05, z0, Math.max(x, x + nx * 0.4), 1.09, z1, M.woodDark, { collide: true });
      k.box(Math.min(x, x + nx * 0.03), 1.09, z0, Math.max(x, x + nx * 0.03), 1.5, z1, tint(M.woodDark, '#4a3424'), { occlude: false });
      for (let z = z0 + 0.3; z < z1 - 0.2; z += 0.75) { D.paperStacks(k, x + nx * 0.2, 1.09, z, 1); k.tube([x + nx * 0.05, 1.25, z + 0.25], [x + nx * 0.25, 1.09, z + 0.3], 0.003, M.steel, 3); bb(k, { x: x + nx * 0.02, z: z + 0.1, yaw: 0 }, -0.01, 1.2, -0.12, 0.01, 1.45, 0.12, tint(M.paper, '#efe6c8'), 0.001); }
      slips(k, Math.min(x, x + nx * 0.9), z0, Math.max(x, x + nx * 0.9), z1, 0, 30);
    }
    const pz = b[5] - 0.04;                                                            // pigeonholes behind the counter
    k.box(b[0] + 0.5, 1.2, pz - 0.3, b[3] - 0.5, 2.4, pz, tint(M.woodDark, '#5a4030'), { collide: true });
    for (let q = 0; q < lowN(k, 40); q++) { const cx = b[0] + 0.6 + (q % 10) * ((W - 1.2) / 10), cy = 1.25 + Math.floor(q / 10) * 0.29; k.box(cx, cy, pz - 0.31, cx + (W - 1.2) / 10 - 0.03, cy + 0.26, pz - 0.29, tint(M.black, '#1a140e'), { occlude: false }); if (k.wr.chance(0.6)) k.box(cx + 0.02, cy, pz - 0.33, cx + 0.12, cy + 0.14, pz - 0.3, tint(M.paper, '#efe8d0'), { occlude: false }); }
    k.box(b[0] + 0.6, 2.5, pz - 0.02, b[0] + 1.8, 3.1, pz, tint(M.black, '#20281e'), { occlude: false });
    k.artSlot('sign', b[0] + 1.2, 2.8, pz - 0.025, 1.1, 0.55, 0, -1, undefined, 'brand.western_reunion');   // the rate board
    for (let q = 0; q < 3; q++) k.cyl(b[0] + 0.8 + q * 0.35, 0.47, b[2] + 1.8, 0.1, 0.06, tint(M.fabricDenim, '#2a3048'), 10);   // messengers' caps on the bench
    void Dd;
  });
}
/** Hack License Bureau: a forms rack, notices and regulations on the walls, ashtray stands, queue rails at the windows. */
export function dressTaxi(k: Kit, b: Box) {
  const y0 = b[1], W = b[3] - b[0];
  k.at(y0, () => {
    for (let x = b[0] + 0.6; x < b[3] - 0.6; x += 1.5) { k.cyl(x, 0, b[5] - 2.8, 0.12, 0.02, M.steel, 8); k.cyl(x, 0.02, b[5] - 2.8, 0.025, 0.95, M.chrome, 6); }
    k.tube([b[0] + 0.6, 0.95, b[5] - 2.8], [b[3] - 0.6, 0.95, b[5] - 2.8], 0.015, tint(M.vinylRed, '#7a1a14'), 5);
    const fx = b[0] + 0.03;
    k.box(fx, 0.9, b[2] + 1.6, fx + 0.25, 1.7, b[2] + 2.6, M.woodDark, { collide: true });
    for (let q = 0; q < 12; q++) { const z = b[2] + 1.65 + (q % 4) * 0.24, y = 0.95 + Math.floor(q / 4) * 0.25; k.box(fx + 0.02, y, z, fx + 0.24, y + 0.18, z + 0.2, tint(M.paper, k.wr.pick(['#efe6c8', '#f0e8a8', '#d8e4ec'])), { occlude: false }); }
    for (let q = 0; q < lowN(k, 10); q++) { const left = q % 2 === 0, x = left ? b[0] + 0.015 : b[3] - 0.019, z = b[2] + 1.0 + Math.floor(q / 2) * 1.2, y = 1.3 + (q % 3) * 0.2; k.box(x, y, z, x + 0.004, y + 0.3, z + 0.22, tint(M.paper, '#ece6d4'), { occlude: false }); }
    for (let q = 0; q < 3; q++) { const x = b[0] + 1.0 + q * (W - 2) / 2, z = b[2] + 2.0; k.cyl(x, 0, z, 0.15, 0.02, M.black, 10); k.cyl(x, 0.02, z, 0.02, 0.62, M.chrome, 6); k.cyl(x, 0.64, z, 0.14, 0.05, M.chrome, 10); }
    slips(k, b[0] + 0.4, b[2] + 1.0, b[3] - 0.4, b[5] - 3.0, 0, 50);
    // dispatcher's cage in the x1 front corner: wire mesh on a counter, the radio set and mic, the chalk call board
    const cx0 = b[3] - 2.0, cz0 = b[2] + 1.2, cz1 = b[2] + 3.2;
    k.box(cx0, 0, cz0, cx0 + 0.05, 1.0, cz1, tint(M.paintGrey, '#5a5a52'), { collide: true });
    k.box(cx0, 0, cz1 - 0.05, b[3], 1.0, cz1, tint(M.paintGrey, '#5a5a52'), { collide: true });
    for (let z = cz0; z < cz1; z += 0.06) k.tube([cx0 + 0.02, 1.0, z], [cx0 + 0.02, 2.3, z], 0.003, M.steel, 3);
    for (let x = cx0; x < b[3]; x += 0.06) k.tube([x, 1.0, cz1 - 0.02], [x, 2.3, cz1 - 0.02], 0.003, M.steel, 3);
    k.box(cx0, 2.3, cz0, b[3], 2.34, cz1, M.steel, { occlude: false });
    bb(k, { x: b[3] - 0.5, z: cz0 + 0.9, yaw: Math.PI / 2 }, -0.3, 0.75, -0.2, 0.3, 1.0, 0.2, tint(M.paintGrey, '#3a3a36'), 0.02);   // radio set
    for (let q = 0; q < 4; q++) k.cyl(b[3] - 0.69, 0.88, cz0 + 0.7 + q * 0.12, 0.02, 0.02, M.chrome, 6);
    k.tube([b[3] - 0.6, 1.0, cz0 + 1.3], [b[3] - 0.7, 1.25, cz0 + 1.35], 0.008, M.black, 4); k.cyl(b[3] - 0.7, 1.25, cz0 + 1.35, 0.03, 0.06, M.black, 6);
    k.box(b[3] - 0.03, 1.2, cz0 + 0.1, b[3] - 0.015, 2.1, cz1 - 0.2, tint(M.black, '#1e2620'), { occlude: false });
    for (let q = 0; q < 14; q++) { const z = cz0 + 0.2 + (q % 7) * 0.24, y = 1.3 + Math.floor(q / 7) * 0.4; k.box(b[3] - 0.035, y, z, b[3] - 0.03, y + 0.05, z + 0.16, tint(M.paper, '#e8e4dc'), { occlude: false }); }
    k.slot('dispatcher', b[3] - 0.9, 0, cz0 + 1.0, -Math.PI / 2);
    // lockers along the x0 wall past the forms rack, a coffee urn on a cart
    for (let q = 0; q < 5; q++) { const z = b[2] + 3.2 + q * 0.42; bb(k, { x: b[0] + 0.25, z, yaw: -Math.PI / 2 }, -0.2, 0, -0.22, 0.2, 1.85, 0.22, tint(M.paintGrey, '#5a6a5a', { wear: 0.6 }), 0.01, { collide: q === 0 ? 'cover' : undefined }); for (let v = 0; v < 3; v++) k.box(b[0] + 0.46, 1.4 + v * 0.04, z - 0.12, b[0] + 0.47, 1.42 + v * 0.04, z + 0.12, tint(M.black, '#2a2a28'), { occlude: false }); }
    k.collider({ c: [b[0] + 0.25, 0.92, b[2] + 3.2 + 0.84], h: [0.22, 0.92, 1.05], yaw: 0, cover: true });
    const ux = b[3] - 0.5, uz = b[2] + 3.0;   // the water cooler against the right wall (it stood in the doorway)
    bb(k, { x: ux, z: uz, yaw: 0 }, -0.35, 0, -0.25, 0.35, 0.8, 0.25, M.steel, 0.02, { collide: 'cover' });
    k.cyl(ux - 0.12, 0.8, uz, 0.13, 0.42, M.chrome, 12); k.cyl(ux - 0.12, 1.22, uz, 0.06, 0.05, M.black, 8);
    for (let q = 0; q < 6; q++) k.cyl(ux + 0.12 + (q % 3) * 0.07, 0.8 + Math.floor(q / 3) * 0.1, uz - 0.05, 0.03, 0.09, M.enamelWhite, 8);
  });
}
/** Abend Bail Bonds: a grilled counter across the room, wanted posters, a waiting bench, a water cooler. */
export function dressBail(k: Kit, b: Box) {
  const y0 = b[1], W = b[3] - b[0];
  k.at(y0, () => {
    const gz = b[5] - 2.6;                                                             // counter with a grille above it, a pass slot
    bb(k, { x: (b[0] + b[3]) / 2, z: gz, yaw: 0 }, -W / 2 + 0.6, 0, -0.25, W / 2 - 0.9, 1.05, 0.25, tint(M.woodDark, '#4a3424'), 0.02, { collide: true });
    for (let x = b[0] + 0.65; x < b[3] - 0.95; x += 0.07) k.tube([x, 1.05, gz], [x, 2.25, gz], 0.004, M.steel, 3);
    k.box(b[0] + 0.6, 2.25, gz - 0.03, b[3] - 0.9, 2.3, gz + 0.03, M.steel, { occlude: false });
    k.box(b[0] + W / 2 - 0.2, 1.05, gz - 0.27, b[0] + W / 2 + 0.2, 1.08, gz + 0.27, M.chrome, { occlude: false });
    for (let q = 0; q < lowN(k, 8); q++) { const x = b[0] + 0.012, z = b[2] + 1.2 + (q % 4) * 0.5, y = 1.3 + Math.floor(q / 4) * 0.45; k.box(x, y, z, x + 0.004, y + 0.38, z + 0.28, tint(M.paper, '#e8e0c4'), { occlude: false }); k.box(x + 0.004, y + 0.12, z + 0.06, x + 0.006, y + 0.3, z + 0.22, tint(M.paper, '#8a8478'), { occlude: false }); }
    k.artSlot('poster', b[0] + 0.02, 1.75, b[2] + 2.0, 1.8, 1.0, 1, 0);
    P.bench(k, { x: b[3] - 0.35, z: b[2] + 1.4, yaw: -Math.PI / 2 }, Math.min(2.6, gz - b[2] - 2.0), M.woodDark);
    k.slot('waiting', b[3] - 0.4, 0, b[2] + 2.0, -Math.PI / 2, { pose: 'sit', seat: 0.47 });
    slips(k, b[0] + 0.4, b[2] + 1.0, b[3] - 0.4, gz - 0.4, 0, 25);
  });
}
