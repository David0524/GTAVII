// nothing of a neighbour's shell may go with ours, and nothing of ours may stay
import fs from 'node:fs'; import { test } from 'node:test'; import assert from 'node:assert/strict';
import { readChunk } from '../src/shared/chunkFormat'; import { buildChunk } from '../src/world/meshBuilder'; import { cutPolys } from '../src/world/heroCut'; import { heroCuts } from '../src/world/ExteriorHeroes'; import { setTerrainData, heightAt } from '../src/shared/terrain'; import { HERO_BUILDINGS, HERO_GROUPS } from '../src/world/exteriors/buildings'; import { TENDERLOIN_SETBACKS } from '../src/world/exteriors/tenderloin/setbacks'; import { GARMENT_SETBACKS } from '../src/world/exteriors/garment/setbacks';
setTerrainData(fs.readFileSync('public/data/terrain.bin').buffer as ArrayBuffer); const S = 200;
/** a tower the map cuts into slices is one building here */
// a measured tower is several pieces in the map, one id each (engine 9.4.6: tools/pipeline/massing/ids.txt)
const IDS = 'tools/pipeline/massing/ids.txt', PARTS = new Map((fs.existsSync(IDS) ? fs.readFileSync(IDS, 'utf8').split('\n') : []).filter(Boolean).map((l): [number, number[]] => [parseInt(l, 10), [...l.matchAll(/ (\d+)(?=,|$)/g)].map((m) => +m[1])]));
const FRONTED = new Set(Object.values(HERO_BUILDINGS).map((b) => b.gameId));
const SLICES = (id: number) => [...(TENDERLOIN_SETBACKS.find((q) => q.id === id)?.parts ?? []), ...(GARMENT_SETBACKS.find((q) => q.id === id)?.slices ?? []), ...(PARTS.get(id) ?? []).filter((q) => q === id || !FRONTED.has(q)) /* (a piece with a front of its own is a house of its own: 42nd and Seventh, Eighth and W 43rd) */];
for (const c of heroCuts().filter((q) => q.polys)) test(c.id, () => {
  // one building may be several records of the map (the Hotel McAlpin is seven): all that share its address are its own, everything else is a neighbour
  const parts = HERO_GROUPS[c.id].map((q) => HERO_BUILDINGS[q]), first = parts.find((q) => q.cut) ?? parts[0], id = first.gameId, family = new Set([...parts.map((q) => q.gameId) /* buildings swapped together are no neighbors of each other */, ...SLICES(id!), ...Object.values(HERO_BUILDINGS).filter((b) => b.gameId === id || (first.address && b.address === first.address)).map((b) => b.gameId)]); let seen = 0;
  const xs = c.polys!.flatMap((p) => p.ring.filter((_, k) => !(k % 2))), zs = c.polys!.flatMap((p) => p.ring.filter((_, k) => k % 2)), at = (v: number) => Math.floor(v / S);
  for (let i = at(Math.min(...xs)) - 1; i <= at(Math.max(...xs)) + 1; i++) for (let j = at(Math.min(...zs)) - 1; j <= at(Math.max(...zs)) + 1; j++) { if (!fs.existsSync(`public/data/chunks/${i}_${j}.bin`)) continue; const data = readChunk(new Uint8Array(fs.readFileSync(`public/data/chunks/${i}_${j}.bin`)).buffer as ArrayBuffer) /* (a copy: small files share Node's pooled buffer) */; if (!data.buildings.some((b) => b.id === id)) continue; const ox = (i + .5) * S, oz = (j + .5) * S;
    // a record whose middle lies inside our outline is a slice or an upper part of our own building, not a neighbor
    const upper = (b: any) => { const r = b.rings[0], n = r.length / 2; let x = ox, z = oz, inside = false; for (let k = 0; k < n; k++) { x += r[k * 2] / n; z += r[k * 2 + 1] / n; } for (const { ring: q } of c.polys!) { let on = false; for (let a = 0, e = q.length - 2; a < q.length; e = a, a += 2) if (q[a + 1] > z !== q[e + 1] > z && x < ((q[e] - q[a]) * (z - q[a + 1])) / (q[e + 1] - q[a + 1]) + q[a]) on = !on; inside ||= on; } return inside; };
    const mk = (keep: (b: any) => boolean) => buildChunk({ ...data, buildings: data.buildings.filter(keep) }, S, (x, z) => heightAt(ox + x, oz + z), ox, { oz } as any).buildings;
    const polys = c.polys!.map((p) => ({ h: p.h, ring: p.ring.map((v, k) => v - (k % 2 ? oz : ox)) })), up = (m: any, r: number[]) => { let n = 0; for (let t = 0; t < r.length; t += 3) { const [a, b, d] = [r[t], r[t + 1], r[t + 2]].map((q) => [m.position[q * 3], m.position[q * 3 + 2]]); if (Math.abs((b[0] - a[0]) * (d[1] - a[1]) - (d[0] - a[0]) * (b[1] - a[1])) > 2) n++; } return n; };
    const own = mk((b) => b.id === id || SLICES(id!).includes(b.id)), others = mk((b) => !family.has(b.id) && !upper(b)), a = cutPolys(own, polys), o = cutPolys(others, polys);
    seen++; console.log(`# ${c.id} own cut ${a.removed.length / 3} of ${own.index.length / 3}; neighbours' roofs cut ${up(others, o.removed)}, walls on the lot line ${o.removed.length / 3 - up(others, o.removed)}`);
    assert.equal(up(others, o.removed), 0); assert.ok(a.removed.length > 0.8 * own.index.length, 'most of the shell goes'); }
  assert.ok(seen);
});
