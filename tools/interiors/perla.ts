/**
 * Two buildings in Chelsea follow exteriors 7's fronts: No. 288 Eighth Avenue (1933) loses its generated unit and gets La Perla de Cantón
 * (gen/heroes/perla.ts); the Hotel Chelsea (3752) loses the lobby door that stood behind its restaurant (nobody enters it in the story).
 * Belongs in the merge that brings claude/exteriors-chelsea-74; can be run again without harm.
 *   npx tsx tools/interiors/perla.ts
 */
import fs from 'node:fs';
import path from 'node:path';
import { GONE, type WireIndex } from '../../src/interiors/indexFormat';
import { decodeTerrain } from '../../src/shared/terrain';
import { PERLA } from '../../src/interiors/gen/heroes/perla';
const D = path.resolve(import.meta.dirname, '../../public/data'), F = path.join(D, 'interiors/index.json'), raw = fs.readFileSync(F, 'utf8'), I = JSON.parse(raw) as WireIndex, ID = 'interior.perla_canton';
const row = (id: number) => I.b.find((b) => (b as unknown[])[0] === id) as unknown[], tb = fs.readFileSync(path.join(D, 'terrain.bin')), T = decodeTerrain(tb.buffer.slice(tb.byteOffset, tb.byteOffset + tb.byteLength) as ArrayBuffer);
const h = (x: number, z: number) => { const fx = (x - T.minX) / T.cell, fz = (z - T.minZ) / T.cell, i = Math.floor(fx), j = Math.floor(fz), a = fx - i, b = fz - j, k = j * T.nx + i; return ((T.h[k] * (1 - a) + T.h[k + 1] * a) * (1 - b) + (T.h[k + T.nx] * (1 - a) + T.h[k + T.nx + 1] * a) * b) / 100; };
const us = row(1933)[14] as (number | string)[][]; for (const u of us) if (u[13] !== ID) u[11] = (u[11] as number) | GONE;
const L = PERLA.z1 - PERLA.z0, y = Math.round((h(PERLA.x - 0.4, (PERLA.z0 + PERLA.z1) / 2) + 0.165) * 100) / 100;
if (!us.some((u) => u[13] === ID)) us.push([I.kinds.indexOf('hero'), PERLA.x, PERLA.z1, -1.5708, L, PERLA.deep, L - PERLA.stools[2], 0.95, 0, y, I.streets.indexOf('8th Avenue'), 3, 1933288, ID, 0, 1]);
row(3752)[16] = [];
fs.writeFileSync(F, JSON.stringify(I) + (raw.endsWith('\n') ? '\n' : '')); console.log(`${ID}: floor ${y}; the Hotel Chelsea's old door is out`);
