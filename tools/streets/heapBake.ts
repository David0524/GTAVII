/** The stand's piles of single fruit (src/world/streets/fruitPile.ts), each crate's full one, as triangles for tools/streets/heapBake.py, which draws them from above: the crate's heap from ten meters on is
 *  then the same pile that is seen near by.    npx tsx tools/streets/heapBake.ts <out folder>   ->  heap_<kind>.json */
import fs from 'node:fs'; import { CELLS, forBaking } from '../../src/world/streets/fruitPile'; import { BOX } from '../../src/world/streets/produceKit';
CELLS.forEach((_, kind) => { const m = forBaking(kind, BOX.w, BOX.d, BOX.h), f = (v: number) => +v.toFixed(5); fs.writeFileSync(`${process.argv[2]}/heap_${kind}.json`, JSON.stringify({ w: BOX.w, d: BOX.d, p: m.p.flat().map(f), n: m.n.flat().map(f), uv: m.uv.map(f), c: m.c.map(f), idx: m.idx })); });
