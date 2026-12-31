/**
 * Varelas & Co. (content/interiors.json interior.varelas_office + child interior.varelas_vault), W 30th St, 6th-7th
 * Aves, north side: a furrier's loft building in the fur district, 1974. Grade LIVED-IN at the office, WORN in the vault.
 *   Ground: a loading dock to W 30th St (roll-up door, dock plate, hand trucks), the cold-storage vault behind a
 *   steel vault door (racks of stored coats in garment bags, tagged; cold blue light), the compressor room (two
 *   motor-compressor sets, pipework, a gauge board, the hum), and the freight elevator.
 *   Penthouse (top floor): the cutting floor (cutting tables, fur-sewing machines, dress forms, rolling racks under
 *   skylight fluorescents) with Nick's office and Eleni's glass office on a raised platform at the back looking over it.
 * Gameplay: the vault door (locked; key.varelas.vault), the burglary of the stored coats (burglary + stash markers),
 * Nick's desk, Eleni's office, the elevator from the dock to the penthouse.
 */
import { M, Pat, tint, type Mat } from '../../kit/materials';
import * as P from '../../kit/props';
import * as D from '../../kit/dress';
import { type GenCtx, WALL_T, PARTY, fitRect, coarse } from '../common';
import { coreFacade, stairTower } from '../vertical';
import { towerLayout } from '../../layout';
/** M18 "The count": the vault at 3 AM with the furs gone (UI, content/cutscenes) */
const COUNT = 'cine.m18_the_count';

const LOFT_WALL = tint(M.brickPainted, '#c8bea4');
const VAULT_WALL = tint(M.plasterBlue, '#9aa8b0');

export function genVarelasCo(c: GenCtx) {
  const { k, unit: u, r } = c;
  const L = towerLayout(u, c.b);
  const x0 = PARTY, zl = L.zs - 0.15, H = 4.2;
  const rc = fitRect(c.ring, [x0, WALL_T, L.x0 - 0.2, WALL_T + 4], [x0, WALL_T, L.x0 - 0.2, 26], [], 0.3);
  const zEnd = Math.max(zl, rc[3] > 0 ? rc[3] : zl);
  // ------------------------------------------------ ground: dock and receiving
  const dock = k.cell('vco_dock', [x0, 0, WALL_T, u.w - PARTY, H, zl], 0);
  coreFacade(c, dock, { ...L, fh: H }, LOFT_WALL, M.steel, tint(M.steel, '#6a6a62'), false);
  coarse(k, 2.2, () => k.room(x0, WALL_T, u.w - PARTY, zl, 0, H, { floor: M.concrete, wall: LOFT_WALL, ceiling: tint(M.concrete, '#8a867c') }, {}, { skip: ['z0', 'z1'] }));   // Low: coarse shell
  k.box(x0 + 0.4, 0, WALL_T + 0.2, x0 + 2.6, 0.02, WALL_T + 1.4, tint(M.steel, '#7a7a72'), { occlude: false });          // dock plate
  // hand trucks parked by the dock plate (these were the unexplained red poles in v2), a bolt cart waiting for the elevator,
  // and the delivery queue: cartons stacked along the west wall with claim labels
  k.at(0, () => {
    D.handTruck(k, { x: x0 + 3.3, z: WALL_T + 1.9, yaw: 0.15 }); D.handTruck(k, { x: x0 + 4.1, z: WALL_T + 2.0, yaw: -0.1 });
    D.boltCart(k, { x: Math.max(x0 + 1.2, L.x0 - 1.6) + 1.6, z: zl - 1.2, yaw: 0.1 });
    D.cartonQueue(k, { x: x0 + 0.05, z: zl - 2.3, yaw: Math.PI / 2 }, 4.2);
  });
  k.at(0, () => { P.desk(k, { x: u.w - PARTY - 1.2, z: WALL_T + 1.4, yaw: Math.PI / 2 }, 1.2, 0.6, M.steel); P.fileCabinet(k, { x: u.w - PARTY - 0.35, z: WALL_T + 2.8, yaw: Math.PI / 2 }); });
  // dock clutter: pallets of cartons, crates, the platform scale, litter
  k.at(0, () => { D.pallet(k, x0 + 1.2, 0, WALL_T + 3.2, 0.1); D.pallet(k, x0 + 2.6, 0, WALL_T + 3.4, -0.05); D.pallet(k, x0 + 1.4, 0, WALL_T + 4.6, 0.2, false); D.crate(k, x0 + 4.2, 0, WALL_T + 3.6); D.crate(k, x0 + 4.3, 0.48, WALL_T + 3.6, 0.5); D.platformScale(k, { x: u.w - PARTY - 2.6, z: WALL_T + 3.4, yaw: 0 }); D.timeClock(k, { x: u.w - PARTY - 0.02, z: WALL_T + 4.6, yaw: Math.PI / 2 }, false); D.fireBuckets(k, { x: x0 + 0.02, z: zl - 1.6, yaw: -Math.PI / 2 }, 3); });
  D.litter(k, x0 + 0.3, WALL_T + 0.3, u.w - PARTY - 0.3, zl - 0.3, 0, 18);
  D.ceilingPipes(k, x0, WALL_T, u.w - PARTY, zl, H);
  k.slot('receiving_clerk', u.w - PARTY - 1.7, 0, WALL_T + 1.4, Math.PI / 2);
  k.marker('service', u.w - PARTY - 1.8, 0, WALL_T + 0.9, 'receiving (storage claims)');
  for (let x = x0 + 1.5; x < u.w; x += 3) P.fluorescent(k, x, (WALL_T + zl) / 2, H, 1.22, 2.6, 0, r.chance(0.15) ? 1 : 0);
  k.marker('spawn', u.door.t, 0, WALL_T + 1.5, 'Varelas & Co. loading dock');
  // ------------------------------------------------ freight elevator (dock -> penthouse) and the stair
  const top = L.floors - 1;
  const ex = Math.max(x0 + 1.2, L.x0 - 1.6);
  P.elevatorDoors(k, { x: ex, z: zl - 0.02, yaw: 0 }, 1.6, 2.4, tint(M.steel, '#6a6a62'), true);
  k.elevator('freight', ex, zl + 1.0, [0, top * L.fh], { w: 2.0, d: 1.9, yaw: 0, labels: ['DOCK', 'PH'], panel: tint(M.steel, '#5a5a52') });
  const stairs = coarse(k, 2.2, () => stairTower(c, L, dock, [top]));   // Low: 17 floors of fire stair, coarse walls
  // ------------------------------------------------ the vault (behind the dock, x0 side) and the compressor room
  const vx0 = x0 + 0.2, vx1 = Math.max(vx0 + 3.5, vx0 + (ex - 1.2 - vx0) * 0.6), vz0 = zl + 0.2, vz1 = Math.max(vz0 + 4, zEnd - 0.2); // vault 60%, compressor room the rest
  k.wall(L.x0, zl, x0, zl, 0, H, LOFT_WALL, 1, [{ s0: L.x0 - (vx0 + 1.9), s1: L.x0 - (vx0 + 0.7), y0: 0, y1: 2.1, depth: 0.45 }]);
  // vault door: a thick steel slab on big hinges, a wheel and bolts, painted maker's plate (art slot); stands ajar
  const vd = k.cell('vco_vault', [vx0, 0, vz0, vx1, 3.0, vz1], 0); k.unitOf(vd, 'interior.varelas_vault');   // child unit: inside() reports it as `unit`
  k.portalRect(dock, vd, vx0 + 0.7, zl, vx0 + 1.9, zl, 0, 2.1);
  k.post('loading dock', vx0 + 1.3, zl - 0.9, 0); // M15 disguise variant: Wurtz's man outside the vault door, facing out of the dock to the street (narrative "yaw 90" = that intent)
  k.door(`${u.id}:vault`, vx0 + 0.7, 0, zl + 0.15, 1.2, 2.1, 0, 1, { locked: true, cellA: dock, cellB: vd, mat: tint(M.steel, '#8a8a82'), key: 'key.varelas.vault' });
  k.use(dock);
  k.cyl(vx0 + 1.3, 1.05, zl - 0.06, 0.25, 0.03, M.chrome, 12);
  k.artSlot('sign', vx0 + 1.3, 2.35, zl - 0.03, 0.9, 0.22, 0, -1);
  k.use(vd);
  coarse(k, 2.2, () => k.room(vx0, vz0, vx1, vz1, 0, 3.0, { floor: tint(M.concrete, '#7a8080'), wall: VAULT_WALL, ceiling: tint(M.concrete, '#8a9096') }, { z0: [{ s0: 0.5, s1: 1.7, y0: 0, y1: 2.1, depth: 0.45 }], x1: Math.min(ex - 1.2, vx1 + 3.15) - vx1 - 0.15 > 1.8 ? [{ s0: 0.5, s1: 1.4, y0: 0, y1: 2.05 }] : [] }));   // Low: coarse shell; x1: the compressor room's doorway
  // rails of stored furs: hangers, shoulders, fur sheen, half in garment bags with claim tags (dressing kit)
  // three long rails run down the vault (frame x -> +z), two working aisles between them, broken every ~3 m for cross-aisles
  k.at(0, () => { const xs = [vx0 + 0.45, (vx0 + vx1) / 2, vx1 - 0.45]; for (const rx of xs) for (let z = vz0 + 2.6, q = 0; z < vz1 - 1.2; z += 3.4, q++) { const len = Math.min(2.8, vz1 - 0.6 - z), full = () => D.coatRail(k, { x: rx, z, yaw: -Math.PI / 2 }, len, { fur: true, bagChance: 0.45, fill: 0.92 });
    if (rx === xs[0] || q > 1) { full(); continue; }
    // M18 "The count": these four are bare that night, a few hangers left and one ticket on the floor
    k.variant(`m18_furs${rx.toFixed(1)}${q}`, { none: [COUNT] }, full); k.collider({ c: [rx, 0.9, z + len / 2], h: [0.3, 0.9, len / 2], yaw: 0, cover: true });
    k.variant(`m18_bare${rx.toFixed(1)}${q}`, { all: [COUNT] }, () => { for (const e of [z, z + len]) { k.tube([rx, 0, e], [rx, 1.8, e], 0.02, M.chrome, 6); k.cyl(rx, 0, e, 0.18, 0.03, M.steel, 6); } k.tube([rx, 1.75, z], [rx, 1.75, z + len], 0.016, M.chrome, 6);
      for (const [t, w] of q ? [[0.31, 0.4], [0.35, -0.3]] : [[0.18, 0.15], [0.62, -0.5], [0.66, 0.2], [0.9, 0.9]]) { const hz = z + len * t, cx2 = Math.cos(w) * 0.2, cz2 = Math.sin(w) * 0.2, WD = tint(M.wood, '#a07848'); k.tube([rx, 1.766, hz], [rx, 1.7, hz], 0.003, M.steel, 4); k.tube([rx, 1.7, hz], [rx - cx2, 1.64, hz - cz2], 0.008, WD, 4); k.tube([rx, 1.7, hz], [rx + cx2, 1.64, hz + cz2], 0.008, WD, 4); k.tube([rx - cx2, 1.64, hz - cz2], [rx + cx2, 1.64, hz + cz2], 0.005, WD, 4); }
      k.obox(rx + 0.32, 0.003, z + len * 0.55, 0.035, 0.0015, 0.055, 0.7, tint(M.paper, '#d8b868'), { occlude: false }); }); } });
  // that night the tubes are out and one bare bulb burns by the door, over meltwater
  { const cell = k.cells[vd] as { screenLit?: boolean; darkWhen?: { when: { all: string[] }; spill: [number, number, number] } }, bx = 1.58, bz = vz0 + 2.75; cell.screenLit = true; cell.darkWhen = { when: { all: [COUNT] }, spill: [1.35, 1.0, 0.62] };
    k.light(bx, 2.12, bz, [1, 1, 1], 1.7, 'bulb', undefined, 3, true); k.lights[k.lights.length - 1].screen = true;
    k.variant('m18_bulb', { all: [COUNT] }, () => { k.tube([bx, 3.0, bz], [bx, 2.3, bz], 0.006, M.black, 4); k.cyl(bx, 2.22, bz, 0.022, 0.08, M.black, 8); k.cyl(bx, 2.12, bz, 0.034, 0.1, tint(M.bulb, '#ffe2b0', { e: 70 }), 10);   // (its glow is scaled down with the dark lamps)
      for (const [px, pz, R] of [[vx0 + 1.55, vz0 + 1.35, 0.72], [vx0 + 2.1, vz0 + 2.0, 0.42], [vx0 + 1.05, vz0 + 0.75, 0.34]]) k.quad([px - R, 0.006, pz - R], [2 * R, 0, 0], [0, 0, 2 * R], [0, 1, 0], { c: [1, 1, 1], pat: Pat.Puddle, p: R, wear: 0 } as Mat, { glass: true, tess: 99, uv0: [-R, -R] }); });
    for (const c of k.cells) if (c.variant?.of === vd) c.screenLit = true; }
  for (let z = vz0 + 1.0; z < vz1 - 0.6; z += 2.2) P.fluorescent(k, (vx0 + vx1) / 2, z, 3.0, 1.22, 1.6, 0);
  k.light((vx0 + vx1) / 2, 2.6, (vz0 + vz1) / 2, [0.7, 0.85, 1.0], 0.9, 'neon');           // the cold blue
  k.marker('burglary', (vx0 + vx1) / 2, 0, (vz0 + vz1) / 2, 'stored coats (customers\' furs, tagged)');
  k.marker('stash', vx1 - 0.4, 0, vz1 - 0.4, 'the unlisted rack at the back');
  k.marker('hide', vx0 + 0.4, 0, vz1 - 0.4, 'between the coat racks');
  // places for scenes only (M14, M15, M18): between the racks, inside the door on either side
  k.slot('vault_racks', vx0 + (vx1 - vx0) * 0.31, 0, vz0 + 3.4, Math.PI); k.slot('vault_door', vx0 + 2.35, 0, vz0 + 1.9, -Math.PI / 2); k.slot('vault_door_second', vx0 + 0.45, 0, vz0 + 1.9, Math.PI / 2);
  // compressor room, beside the vault
  const cx0 = vx1 + 0.15, cx1 = Math.min(ex - 1.2, cx0 + 3.0);
  if (cx1 - cx0 > 1.8) {
    const cr = k.cell('vco_compressor', [cx0, 0, vz0, cx1, 3.0, vz1], 0); k.unitOf(cr, 'interior.varelas_vault');   // part of the vault for scenes (M15 o4)
    k.portalRect(vd, cr, vx1, vz0 + 0.5, vx1, vz0 + 1.4, 0, 2.05);
    k.room(cx0, vz0, cx1, vz1, 0, 3.0, { floor: M.concrete, wall: tint(M.paintGrey, '#6a6a62'), ceiling: tint(M.concrete, '#5a5650') }, { x0: [{ s0: (vz1 - vz0) - 1.4, s1: (vz1 - vz0) - 0.5, y0: 0, y1: 2.05 }] });
    k.use(vd); k.door(`${u.id}:compressor`, vx1 - 0.05, 0, vz0 + 0.5, 0.9, 2.05, -Math.PI / 2, -1, { cellA: vd, cellB: cr, mat: tint(M.steel, '#5a5a52') });
    k.use(cr);
    for (let q = 0; q < 2; q++) {
      const mz = vz0 + 1.2 + q * 1.8, mx = (cx0 + cx1) / 2;
      k.box(mx - 0.6, 0, mz - 0.4, mx + 0.6, 0.15, mz + 0.4, M.concrete, { collide: true });
      k.tube([mx - 0.5, 0.5, mz], [mx + 0.1, 0.5, mz], 0.3, tint(M.paintDarkGreen, '#3a5040'), 12);          // motor
      k.bbox(mx + 0.4, 0.55, mz, 0.25, 0.4, 0.3, 0, tint(M.paintGrey, '#5a5a52'), 0.03);                        // compressor head
      k.tube([mx + 0.4, 0.95, mz], [mx + 0.4, 2.8, mz], 0.05, M.chrome, 8);
      k.collider({ c: [mx, 0.55, mz], h: [0.65, 0.55, 0.4], yaw: 0, cover: true });
    }
    k.box(cx1 - 0.04, 1.2, vz0 + 0.6, cx1 - 0.02, 2.0, vz0 + 1.8, M.black, { occlude: false });
    for (let q = 0; q < 4; q++) k.cyl(cx1 - 0.06, 1.4 + (q % 2) * 0.35, vz0 + 0.9 + Math.floor(q / 2) * 0.5, 0.08, 0.03, M.chrome, 10);
    k.slot('vault_compressor', cx0 + 0.4, 0, vz0 + 2.2, Math.PI / 2);
    k.marker('prop', cx1 - 0.5, 1.6, vz0 + 1.2, 'compressor gauge board (sabotage: the vault warms)');
    P.bareBulb(k, (cx0 + cx1) / 2, (vz0 + vz1) / 2, 3.0, 1.4);
  }
  // ------------------------------------------------ penthouse: the cutting floor and the offices
  const y0 = top * L.fh, Hp = Math.min(3.6, L.fh - 0.2);
  const ph = k.cell('vco_cutting_floor', [x0, y0, WALL_T, L.x0 - 0.2, y0 + Hp, zEnd], top);
  k.portalRect(stairs[top], ph, L.x0 + 0.2, zl, L.x0 + 1.1, zl, y0, y0 + 2.1);
  coarse(k, 2.2, () => k.room(x0, WALL_T, L.x0 - 0.2, zEnd, y0, y0 + Hp, { floor: tint(M.planks, '#7a6448'), wall: LOFT_WALL, ceiling: tint(M.ceilingPlaster, '#d8d0bc') }, { x1: [{ s0: zl - WALL_T, s1: zl - WALL_T + 0.9, y0, y1: y0 + 2.1 }] }));   // Low: coarse shell
  k.box(x0, y0 - 0.25, WALL_T, L.x0 - 0.2, y0, zEnd, M.concrete, { collide: true, faces: 0b000100 });
  k.at(y0, () => P.elevatorDoors(k, { x: ex, z: zl - 0.02, yaw: 0 }, 1.6, 2.4, tint(M.steel, '#6a6a62'), true));
  { const xr = Math.min(ex + 1.25, L.x0 - 0.2);   // the shaft front the indicator and call button hang on, open at the doors
    k.box(ex - 1.25, y0, zl, ex - 0.95, y0 + Hp, zl + 0.12, LOFT_WALL, { collide: true }); k.box(ex + 0.95, y0, zl, xr, y0 + Hp, zl + 0.12, LOFT_WALL, { collide: true });
    k.box(ex - 0.95, y0 + 2.58, zl, ex + 0.95, y0 + Hp, zl + 0.12, LOFT_WALL, { collide: true }); }
  const pz = Math.max(WALL_T + 5, zEnd - 4.2);                                                                // the office platform
  k.at(y0, () => {
    for (let q = 0; q < 2; q++) P.cuttingTable(k, { x: x0 + 1.2 + q * 2.4, z: WALL_T + 1.2, yaw: -Math.PI / 2 }, Math.min(5, pz - WALL_T - 2));
    for (let x = x0 + 5.6; x < L.x0 - 1.4; x += 1.3) P.sewingMachine(k, { x, z: WALL_T + 0.9, yaw: Math.PI });
    for (let q = 0; q < 4; q++) D.coatRail(k, { x: x0 + 5.0 + (q % 2) * 2, z: WALL_T + 3 + Math.floor(q / 2) * 1.6, yaw: 0 }, 1.5, { fur: true, bagChance: 0.2, fill: 0.8 });
    for (let q = 0; q < 2; q++) D.cuttingTableTop(k, { x: x0 + 1.2 + q * 2.4, z: WALL_T + 1.2, yaw: -Math.PI / 2 }, Math.min(5, pz - WALL_T - 2), 0.92);
    D.steamPress(k, { x: L.x0 - 1.0, z: pz - 1.4, yaw: Math.PI });
    P.shelves(k, { x: L.x0 - 0.5, z: WALL_T + 3.5, yaw: Math.PI / 2 }, 2.2, { h: 1.9, d: 0.6, levels: 3, goods: 'folded' });
    D.fabricBolts(k, { x: L.x0 - 0.8, z: WALL_T + 3.5, yaw: Math.PI / 2 }, 2.0, 1.95);
    D.fireBuckets(k, { x: x0 + 0.02, z: pz - 2.2, yaw: -Math.PI / 2 }, 3);
    D.timeClock(k, { x: L.x0 - 0.22, z: zl - 1.0, yaw: Math.PI / 2 }); D.timeCardRack(k, { x: L.x0 - 0.22, z: zl - 1.7, yaw: Math.PI / 2 });
    D.boltCart(k, { x: x0 + 5.6, z: pz - 1.2, yaw: 0.2 }); D.boltCart(k, { x: x0 + 7.0, z: pz - 1.5, yaw: -0.15 });
    D.scrapBin(k, x0 + 2.4, WALL_T + 0.6); D.scrapBin(k, x0 + 4.8, pz - 0.7);
    D.scraps(k, x0 + 0.4, WALL_T + 0.5, x0 + 4.4, pz - 0.8, 0, 40);
    // sewing rows down the middle: paired machines facing each other, a chair at each, a hanging lamp line, scraps under
    for (let z = WALL_T + 6.4; z < pz - 2.6; z += 2.6) for (let x = x0 + 5.2; x < L.x0 - 1.4; x += 1.25) for (const [dz, yw] of [[-0.35, 0], [0.35, Math.PI]] as [number, number][]) {
      P.sewingMachine(k, { x, z: z + dz, yaw: yw });
      if (k.wr.chance(0.85)) { const cx = x + k.wr.range(-0.1, 0.1), cz = z + dz * 2.6, cy = yw + Math.PI + k.wr.range(-0.4, 0.4);
        if (k.low) { k.obox(cx, 0.23, cz, 0.2, 0.23, 0.2, cy, M.wood); k.obox(cx - Math.sin(cy) * 0.18, 0.68, cz - Math.cos(cy) * 0.18, 0.19, 0.22, 0.02, cy, M.wood); }   // Low: seat block and back
        else P.chair(k, { x: cx, z: cz, yaw: cy }, M.wood); }
    }
    D.scraps(k, x0 + 5.0, WALL_T + 5.6, L.x0 - 1.2, pz - 2.2, 0, 30);
  });
  k.at(y0, () => { for (let q = 0; q < 3; q++) P.dressForm(k, x0 + 0.6 + q * 0.6, pz - 1.0); });   // (they stood 17 floors down, black in the vault)
  k.slot('cutter', x0 + 2.4, y0, WALL_T + 2.4, -Math.PI / 2);   // in the aisle between the tables, at the first one
  k.slot('fur_sewer', x0 + 5.6, y0, WALL_T + 1.5, 0);
  for (let z = WALL_T + 1.5; z < pz; z += 2.6) for (let x = x0 + 1.5; x < L.x0 - 0.5; x += 3) P.fluorescent(k, x, z, y0 + Hp, 1.22, 2.6, 0);
  D.ceilingPipes(k, x0, WALL_T, L.x0 - 0.2, pz, y0 + Hp);
  D.litter(k, x0 + 0.3, WALL_T + 0.3, L.x0 - 0.5, pz - 0.3, y0, 20);
  // the raised platform: two steps up, half-glazed fronts, Nick's office (x0 side) and Eleni's glass office
  const pw = L.x0 - 0.2 - x0, mid = x0 + pw * 0.55;
  k.box(x0, y0, pz, L.x0 - 0.2, y0 + 0.36, zEnd, tint(M.planks, '#6a5438'), { collide: true });
  k.stair(mid + 1.1, pz - 0.6, 0, 1, 1.0, y0, y0 + 0.36, M.planks, { run: 0.3, rail: 'none' });
  // the way in: up the two steps into Eleni's office (open doorway in the glass front), Nick's through a door in the partition
  k.box(mid + 0.05, y0 + 2.46, pz - 0.05, mid + 1.15, y0 + Hp, pz + 0.05, LOFT_WALL); k.box(mid + 1.09, y0 + 0.36, pz - 0.05, mid + 1.15, y0 + 2.46, pz + 0.05, M.paneling, { occlude: false });
  for (const [a, b] of [[x0, mid - 0.05], [mid + 1.15, L.x0 - 0.2]]) {
    k.box(a, y0 + 0.36, pz - 0.05, b, y0 + 1.3, pz + 0.05, M.paneling, { collide: true });
    k.box(a, y0 + 1.3, pz - 0.01, b, y0 + 2.6, pz + 0.01, M.glass, { glass: true, occlude: false });
    k.box(a, y0 + 2.6, pz - 0.05, b, y0 + Hp, pz + 0.05, LOFT_WALL);
  }
  k.box(mid - 0.05, y0 + 0.36, pz - 0.05, mid + 0.05, y0 + Hp, pz + 0.2, M.paneling, { collide: true }); k.box(mid - 0.05, y0 + 0.36, pz + 1.1, mid + 0.05, y0 + Hp, zEnd, M.paneling, { collide: true }); k.box(mid - 0.05, y0 + 2.46, pz + 0.2, mid + 0.05, y0 + Hp, pz + 1.1, M.paneling);
  k.door(`${u.id}:nick_office`, mid, y0 + 0.36, pz + 0.2, 0.9, 2.1, -Math.PI / 2, 1, { cellA: ph, cellB: ph, glazed: true, mat: M.paneling });
  k.at(y0 + 0.36, () => {
    P.desk(k, { x: (x0 + mid) / 2, z: pz + 2.0, yaw: Math.PI }, 1.6, 0.8, M.woodDark);   // the knee hole toward the chair, the front to the door
    P.armchair(k, { x: (x0 + mid) / 2, z: pz + 2.4, yaw: 0 }, M.vinylBrown);
    P.fileCabinet(k, { x: x0 + 0.35, z: zEnd - 0.4, yaw: 0 });
    P.desk(k, { x: (mid + L.x0 - 0.2) / 2, z: pz + 1.85, yaw: Math.PI }, 1.3, 0.7, M.steel);
    P.chromeChair(k, { x: (mid + L.x0 - 0.2) / 2, z: pz + 2.2, yaw: 0 }, M.vinylGreen);
  });
  k.slot('nick_desk', (x0 + mid) / 2, y0 + 0.36, pz + 2.4, Math.PI, { pose: 'sit', seat: 0.47 });   // y0 + 0.36 is the platform's floor
  k.slot('eleni_desk', (mid + L.x0 - 0.2) / 2, y0 + 0.36, pz + 2.2, Math.PI, { pose: 'sit', seat: 0.5 });
  k.slot('beside_eleni', L.x0 - 0.75, y0 + 0.36, pz + 1.7, Math.PI);   // Yiannis, M18: 'beside her' put him in the doorway to Nick's office, the jamb across his face
  k.marker('prop', (x0 + mid) / 2, y0 + 1.15, pz + 1.6, "Nick's desk (the ledger, the phone)");
  k.marker('prop', (mid + L.x0 - 0.2) / 2, y0 + 1.1, pz + 1.5, "Eleni's glass office");
  k.marker('burglary', x0 + 0.35, y0 + 0.36, zEnd - 0.4, 'office files (the books)');
  k.artSlot('photo', x0 + 0.03, y0 + 1.9, pz + 2.0, 0.5, 0.35, 1, 0);
  P.pendant(k, (x0 + mid) / 2, pz + 1.8, y0 + Hp, 0.8, 1.8, M.enamelGreen);
  P.pendant(k, (mid + L.x0 - 0.2) / 2, pz + 1.8, y0 + Hp, 0.8, 1.8, M.enamelCream);
  k.use(dock);
}
