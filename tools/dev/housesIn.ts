/** The city's houses in a rectangle, with outline: npx tsx tools/dev/housesIn.ts <x0> <z0> <x1> <z1> [data dir] */
import fs from 'node:fs'; import { readChunk } from '../../src/shared/chunkFormat';
const [x0, z0, x1, z1] = process.argv.slice(2, 6).map(Number), dir = (process.argv[6] ?? 'public/data') + '/chunks/';
for (const f of fs.readdirSync(dir)) {
  const b = fs.readFileSync(dir + f), [i, j] = f.replace('.bin', '').split('_').map(Number), c = readChunk(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) as ArrayBuffer);
  for (const h of c.buildings) {
    const r = [...h.rings[0]].map((v, k) => +(v + ((k % 2 ? j : i) + 0.5) * 200).toFixed(1)), xs = r.filter((_, k) => k % 2 === 0), zs = r.filter((_, k) => k % 2);
    if (Math.max(...xs) > x0 && Math.min(...xs) < x1 && Math.max(...zs) > z0 && Math.min(...zs) < z1) console.log(h.id, `${h.minHeight.toFixed(1)}..${h.height.toFixed(1)} m, ${h.floors} fl, ${h.year}`, r.join(' '));
  }
}
