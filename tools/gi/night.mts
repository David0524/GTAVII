/** Where the night light on a wall comes from, by height above the ground: the game's own bake file, each light alone.
 *    npx tsx tools/gi/night.mts [x z nx nz]     default: 23rd St prow of the Flatiron, facing north-west */
import fs from 'node:fs';
import { LightFile } from '../../src/render/gi/unpack';
import { atlasOf, relight, sampleAtlas, type GiLight } from '../../src/render/gi/relight';
const a = process.argv.slice(2).map(Number), [x, z, nx, nz] = a.length === 4 ? a : [-4.6, -10, -1, 0];
const f = fs.readFileSync('public/data/gi/madison.bin'), file = await LightFile.open(f.buffer.slice(f.byteOffset, f.byteOffset + f.byteLength) as ArrayBuffer, 1380), h = file.header, rec = file.rec;
const at = atlasOf(h.grids), S = [0.143, 0.15, 0.165].map((v) => v * 0.45) as [number, number, number], Z: [number, number, number] = [0, 0, 0], base: GiLight = { sky: Z, fill: Z, ground: Z, sun: Z, minutes: 1380, lamps: 0, skyFade: 0.9 };
const sets: [string, GiLight][] = [['sky', { ...base, sky: S }], ['lamps', { ...base, lamps: 1 }], ['inside fill', { ...base, fill: [0.143, 0.15, 0.165], ground: [0.23, 0.218, 0.18] }], ['none', base]];
console.log('height m '.padEnd(14) + [4, 9, 20, 40, 60, 80].map((y) => String(y).padEnd(22)).join(''));
for (const [n, L] of sets) { const t = new Uint8Array(at.width * at.height * at.depth * 4); relight(h, rec, at, L, t); console.log(n.padEnd(14) + [4, 9, 20, 40, 60, 80].map((y) => { const l = y < 7 ? 0 : 1, d = [0.55, 1.6][l]; return sampleAtlas(h, at, t, l, [x + nx * d, y, z + nz * d], [nx, 0, nz]).map((v) => v.toFixed(3)).join(' ').padEnd(22); }).join('')); }
