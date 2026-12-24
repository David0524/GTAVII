// nothing of a neighbour's shell may go with ours, and nothing of ours may stay
import fs from 'node:fs'; import { test } from 'node:test'; import assert from 'node:assert/strict';
import { readChunk } from '../src/shared/chunkFormat'; import { buildChunk } from '../src/world/meshBuilder'; import { cutPolys } from '../src/world/heroCut'; import { heroCuts } from '../src/world/ExteriorHeroes'; import { setTerrainData, heightAt } from '../src/shared/terrain'; import { HERO_BUILDINGS, HERO_GROUPS } from '../src/world/exteriors/buildings';
setTerrainData(fs.readFileSync('public/data/terrain.bin').buffer as ArrayBuffer); const S = 200;
for (const c of heroCuts().filter((q) => q.polys)) test(c.id, () => {
  const id = HERO_BUILDINGS[HERO_GROUPS[c.id][0]].gameId; let seen = 0;
  const at = (k: 0 | 1, f: (...n: number[]) => number) => Math.floor(f(...c.polys!.flatMap((p) => p.ring.filter((_, q) => q % 2 === k))) / S); // the chunks its own outline lies in, wherever in the city that is
  for (let i = at(0, Math.min) - 1; i <= at(0, Math.max) + 1; i++) for (let j = at(1, Math.min) - 1; j <= at(1, Math.max) + 1; j++) { if (!fs.existsSync(`public/data/chunks/${i}_${j}.bin`)) continue; const data = readChunk(new Uint8Array(fs.readFileSync(`public/data/chunks/${i}_${j}.bin`)).buffer as ArrayBuffer) /* (a copy: small files share node's buffer pool) */; if (!data.buildings.some((b) => b.id === id)) continue; const ox = (i + .5) * S, oz = (j + .5) * S;
    const mk = (keep: (b: any) => boolean) => buildChunk({ ...data, buildings: data.buildings.filter(keep) }, S, (x, z) => heightAt(ox + x, oz + z), ox, { oz } as any).buildings;
    const polys = c.polys!.map((p) => ({ h: p.h, ring: p.ring.map((v, k) => v - (k % 2 ? oz : ox)) })), up = (m: any, r: number[]) => { let n = 0; for (let t = 0; t < r.length; t += 3) { const [a, b, d] = [r[t], r[t + 1], r[t + 2]].map((q) => [m.position[q * 3], m.position[q * 3 + 2]]); if (Math.abs((b[0] - a[0]) * (d[1] - a[1]) - (d[0] - a[0]) * (b[1] - a[1])) > 2) n++; } return n; };
    // the map cuts some towers into slices with ids of their own: one whose middle lies inside our outline is a part of this house, not a neighbor
    const inside = (g: number[], x: number, z: number) => { let v = false; for (let p = 0, q = g.length - 2; p < g.length; q = p, p += 2) if (g[p + 1] > z !== g[q + 1] > z && x < ((g[q] - g[p]) * (z - g[p + 1])) / (g[q + 1] - g[p + 1]) + g[p]) v = !v; return v; };
    const slice = (b: any) => { const g = b.rings[0], n = g.length / 2; let x = 0, z = 0; for (let k = 0; k < g.length; k += 2) { x += g[k] / n; z += g[k + 1] / n; } return polys.some((p) => inside(p.ring, x, z)); };
    const own = mk((b) => b.id === id), others = mk((b) => b.id !== id && !slice(b)), a = cutPolys(own, polys), o = cutPolys(others, polys);
    seen++; console.log(`# ${c.id} own cut ${a.removed.length / 3} of ${own.index.length / 3}; neighbours' roofs cut ${up(others, o.removed)}, walls on the lot line ${o.removed.length / 3 - up(others, o.removed)}`);
    assert.equal(up(others, o.removed), 0); assert.ok(a.removed.length > 0.8 * own.index.length, 'most of the shell goes'); }
  assert.ok(seen);
});
