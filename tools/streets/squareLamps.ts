/** Lamps along the inner walks of Madison Square Park, one step off the walk, so that no walk is more than about 24 m from a lamp.
 *    npx tsx tools/streets/squareLamps.ts      ->  appends to "lamps" in public/data/parks.json; run again it finds nothing to add
 *  Evidence: the Type B post was made for the city's park walks about 1911 and stayed their usual lamp (forgotten-ny.com/2009/04/
 *  lampposts-by-the-letter-r-henry-bacons-types-a-through-g). No picture of this park's inner walks in the 1970s was found, so where
 *  each post stands is our own choice. The walks are vegetation's (public/vegetation/walks.bin, 1 m cells). */
import fs from 'node:fs';
const F = 'public/data/parks.json', P = JSON.parse(fs.readFileSync(F, 'utf8')) as Record<'lamps' | 'trees' | 'benches', number[][]>, REACH = 24, box = (x: number, z: number) => x > -40 && x < 200 && z > -290 && z < -20;
const b = fs.readFileSync('public/vegetation/walks.bin'), W = new Set<string>(), cells: [number, number][] = [];
for (let k = 0, o = 4; k < b.readUInt32LE(0); k++) {
  const x0 = b.readFloatLE(o), z0 = b.readFloatLE(o + 4), w = b.readUInt16LE(o + 8), h = b.readUInt16LE(o + 10); o += 12;
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const x = Math.floor(x0 + i), z = Math.floor(z0 + j); if (b[o + j * w + i] > 127 && box(x, z) && !W.has(`${x},${z}`)) { W.add(`${x},${z}`); cells.push([x + 0.5, z + 0.5]); } }
  o += w * h;
}
cells.sort((a, c) => a[0] - c[0] || a[1] - c[1]);
const D = (a: number[], c: number[]) => Math.hypot(a[0] - c[0], a[1] - c[1]), trees = P.trees.filter((t) => box(t[0], t[1])), benches = P.benches.filter((t) => box(t[0], t[1])), lamps = P.lamps.filter((t) => box(t[0], t[1])), added: number[][] = [];
const beside = [...new Set(cells.flatMap(([x, z]) => [[1, 0], [-1, 0], [0, 1], [0, -1]].map(([a, c]) => `${x + a},${z + c}`)))].map((s) => s.split(',').map(Number)).filter(([x, z]) => !W.has(`${x - 0.5},${z - 0.5}`) && trees.every((t) => D([x, z], t) > 2.2) && benches.every((t) => D([x, z], t) > 1.5));
const near = cells.map((c) => Math.min(...lamps.map((l) => D(c, l))));
for (;;) {
  let i = 0; for (let k = 1; k < near.length; k++) if (near[k] > near[i]) i = k; if (!(near[i] > REACH)) break;
  const open = beside.filter((q) => D(q, cells[i]) < 8 && [...lamps, ...added].every((l) => D(q, l) > REACH * 0.95)); if (!open.length) { near[i] = 0; continue; }
  const gain = (q: number[]) => cells.reduce((n, c, k) => n + (near[k] > REACH * 0.6 && D(q, c) < REACH * 0.6 ? 1 : 0), 0), best = open.map((q) => ({ q, g: gain(q) })).reduce((a, c) => (c.g > a.g ? c : a)).q;
  added.push(best); cells.forEach((c, k) => { near[k] = Math.min(near[k], D(c, best)); });
}
P.lamps.push(...added); fs.writeFileSync(F, JSON.stringify(P)); console.log(`${added.length} lamps added, ${P.lamps.length} in all parks:`, JSON.stringify(added));
