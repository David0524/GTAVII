/**
 * Places the way over the roofs behind the Hotel Arden (gen/heroes/ardenRoofs.ts, M8) in the index: the stair hall's door on W 39th at x -936.9 in
 * building 1296, the shop beside it a little narrower, and the two old units of building 522 out (one stood across the shaft, the other in the
 * wing's stair). Belongs in the merge that brings exteriors' Garment District fronts in; can be run again without harm. Then run clearHeroes.ts,
 * bakeCuts.ts (opens the old shells along the route) and doorsOpen.ts.
 *   npx tsx tools/interiors/m8Roofs.ts
 */
import fs from 'node:fs';
import path from 'node:path';
import { GONE, type WireIndex } from '../../src/interiors/indexFormat';
import { decodeTerrain } from '../../src/shared/terrain';
import { M8 } from '../../src/interiors/gen/heroes/ardenRoofs';
const D = path.resolve(import.meta.dirname, '../../public/data'), F = path.join(D, 'interiors/index.json'), raw = fs.readFileSync(F, 'utf8'), I = JSON.parse(raw) as WireIndex, ID = 'interior.arden_roofs';
const units = (id: number) => (I.b.find((b) => (b as unknown[])[0] === id) as unknown[])[14] as (number | string)[][], tb = fs.readFileSync(path.join(D, 'terrain.bin')), T = decodeTerrain(tb.buffer.slice(tb.byteOffset, tb.byteOffset + tb.byteLength) as ArrayBuffer);
const h = (x: number, z: number) => { const fx = (x - T.minX) / T.cell, fz = (z - T.minZ) / T.cell, i = Math.floor(fx), j = Math.floor(fz), a = fx - i, b = fz - j, k = j * T.nx + i; return ((T.h[k] * (1 - a) + T.h[k + 1] * a) * (1 - b) + (T.h[k + T.nx] * (1 - a) + T.h[k + T.nx + 1] * a) * b) / 100; };
for (const u of units(522)) u[11] = (u[11] as number) | GONE;
const on = units(1296); let shop = 0; for (const u of on) if (Math.abs((u[2] as number) - M8.front) < 0.2 && u[13] !== ID && !((u[11] as number) & GONE)) { u[4] = Math.min(u[4] as number, 4.72); u[6] = Math.min(u[6] as number, 3.6); shop++; }
if (!on.some((u) => u[13] === ID)) on.push([I.kinds.indexOf('hero'), Math.round((M8.door - 1) * 100) / 100, M8.front, 0, 2, 33.4, 1, 0.95, 0, Math.round((h(M8.door, M8.front - 0.4) + 0.165) * 100) / 100, I.streets.indexOf('West 39th Street'), 4, 1296039, ID, 0, 1]);
fs.writeFileSync(F, JSON.stringify(I) + (raw.endsWith('\n') ? '\n' : '')); console.log(`${ID}: door ${M8.door}, ${M8.front}, floor ${on.find((u) => u[13] === ID)![9]}; ${shop} shop beside it, 522 emptied`);
