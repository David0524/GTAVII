/** M8's roofs behind the Hotel Arden as exact boxes in world metres, for engine's collision: npx tsx tools/exteriors/garment_chase.ts -> docs/exteriors/m8_collision.json */
import fs from 'node:fs'; import { heightAt, setTerrainData } from '../../src/shared/terrain'; import { AREA_BUILDINGS as A } from '../../src/world/exteriors/garment'; import { CHASE as C, LOW_ROOF, WING_H } from '../../src/world/exteriors/garment/arden';
setTerrainData(fs.readFileSync('public/data/terrain.bin').buffer as ArrayBuffer);
const base = (id: string) => { const p = A[id].seat!; return p.reduce((n, q) => n + heightAt(q[0], q[1]), 0) / p.length + 0.15; }, w = base('arden_wing'), l = base('arden_roofthings'), r = (v: number) => +v.toFixed(3);
const box = (name: string, x: number[], y: number[], z: number[], note?: string) => ({ name, min: [r(x[0]), r(y[0]), r(z[0])], max: [r(x[1]), r(y[1]), r(z[1])], ...(note ? { note } : {}) }), low = l + LOW_ROOF, deck = low + C.platform.h, D = -4;
const boxes = [
  box('wing_front', [-933, -927.03], [D, w + WING_H], [-1297.78, -1283.11], 'the Arden\'s rear wing on W 39th; roof to walk on'), box('wing_back', [-933, -923.82], [D, w + WING_H], [-1283.11, -1264.38]), box('wing_side', [-923.82, -910.08], [D, w + WING_H], [-1283.11, -1267.51]),
  box('low_roof', [-942.6, -934.99], [D, low], [-1297.79, -1264.39], 'building 1296\'s low part on W 39th; the roof she lands on'),
  box('bulkhead', C.bulkhead.x, [low, low + C.bulkhead.h], C.bulkhead.z), box('tank_deck', C.platform.x, [deck - 0.16, deck], C.platform.z, 'steel platform to climb on; open underneath'),
  ...[0, 1].flatMap((i) => [0, 1].map((j) => { const x = i ? C.platform.x[1] - 0.12 : C.platform.x[0] + 0.12, z = j ? C.platform.z[1] - 0.12 : C.platform.z[0] + 0.12; return box(`tank_leg_${i}${j}`, [x - 0.08, x + 0.08], [low, deck], [z - 0.08, z + 0.08]); })),
  box('tank', [C.tank.x - 1.2, C.tank.x + 1.2], [deck, deck + C.tank.h + 0.95], [C.tank.z - 1.2, C.tank.z + 1.2], 'a drum of radius 1.35, as a box'),
];
fs.writeFileSync('docs/exteriors/m8_collision.json', JSON.stringify({ note: 'World x, y, z in metres, y as the game draws it (ground included). Replaces building 522 whole, and the part of building 1296 north of z -1264.39; the rest of 1296 keeps its steps from garment_massing.json. The gap between x -934.99 and -933 stays open from the pavement up: the shaft.', roofs: { wing: r(w + WING_H), low: r(low) }, boxes }, null, 1) + '\n'); console.log(boxes.map((b) => `${b.name} ${b.min} ${b.max}`).join('\n'));
