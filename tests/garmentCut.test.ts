// nothing of a neighbour's shell may go with ours, and nothing of ours may stay
import fs from 'node:fs'; import { test } from 'node:test'; import assert from 'node:assert/strict';
import { readChunk } from '../src/shared/chunkFormat'; import { buildChunk } from '../src/world/meshBuilder'; import { cutPolys } from '../src/world/heroCut'; import { heroCuts } from '../src/world/ExteriorHeroes'; import { setTerrainData, heightAt } from '../src/shared/terrain'; import { HERO_BUILDINGS, HERO_GROUPS } from '../src/world/exteriors/buildings'; import { TENDERLOIN_SETBACKS } from '../src/world/exteriors/tenderloin/setbacks';
setTerrainData(fs.readFileSync('public/data/terrain.bin').buffer as ArrayBuffer); const S = 200;
// every tile, not one district's: a front outside the searched tiles would never be checked
const CHUNKS = fs.readdirSync('public/data/chunks').filter((f) => /^-?\d+_-?\d+\.bin$/.test(f)), read = new Map<string, ReturnType<typeof readChunk>>();
const chunk = (f: string) => { let d = read.get(f); if (!d) read.set(f, d = readChunk(new Uint8Array(fs.readFileSync(`public/data/chunks/${f}`)).buffer)); return d; };
for (const c of heroCuts().filter((q) => q.polys)) test(c.id, () => {
  const id = HERO_BUILDINGS[HERO_GROUPS[c.id][0]].gameId, mine = new Set([...HERO_GROUPS[c.id].map((q) => HERO_BUILDINGS[q].gameId), ...(TENDERLOIN_SETBACKS.find((q) => q.id === id)?.parts ?? [])]); let seen = 0; // a tower the map cuts into slices is one building here, and a group may replace several houses (St. Francis: church, school, friary)
  for (const f of CHUNKS) { const [i, j] = f.split('_').map((q) => parseInt(q, 10)), data = chunk(f); if (!data.buildings.some((b) => b.id === id)) continue; const ox = (i + .5) * S, oz = (j + .5) * S;
    const mk = (keep: (b: any) => boolean) => buildChunk({ ...data, buildings: data.buildings.filter(keep) }, S, (x, z) => heightAt(ox + x, oz + z), ox, { oz } as any).buildings;
    const polys = c.polys!.map((p) => ({ h: p.h, ring: p.ring.map((v, k) => v - (k % 2 ? oz : ox)) })), up = (m: any, r: number[]) => { let n = 0; for (let t = 0; t < r.length; t += 3) { const [a, b, d] = [r[t], r[t + 1], r[t + 2]].map((q) => [m.position[q * 3], m.position[q * 3 + 2]]); if (Math.abs((b[0] - a[0]) * (d[1] - a[1]) - (d[0] - a[0]) * (b[1] - a[1])) > 2) n++; } return n; };
    // of a group's houses those stand to go that lie inside a cut's outline; the others only get new fronts and keep their shells (183 to 189 Ninth Avenue: one house replaced, three refronted)
    const inside = (r: number[], x: number, z: number) => { let k = false; for (let a = 0, b = r.length - 2; a < r.length; b = a, a += 2) if (r[a + 1] > z !== r[b + 1] > z && x < ((r[b] - r[a]) * (z - r[a + 1])) / (r[b + 1] - r[a + 1]) + r[a]) k = !k; return k; };
    const gone = (b: any) => { const r = b.rings[0] as number[]; let x = 0, z = 0; for (let k = 0; k < r.length; k += 2) { x += r[k]; z += r[k + 1]; } x /= r.length / 2; z /= r.length / 2; return b.id === id || polys.some((p) => inside(p.ring, x, z)); };
    const own = mk((b) => mine.has(b.id) && gone(b)), others = mk((b) => !mine.has(b.id)), a = cutPolys(own, polys), o = cutPolys(others, polys);
    seen++; console.log(`# ${c.id} own cut ${a.removed.length / 3} of ${own.index.length / 3}; neighbours' roofs cut ${up(others, o.removed)}, walls on the lot line ${o.removed.length / 3 - up(others, o.removed)}`);
    assert.equal(up(others, o.removed), 0); assert.ok(a.removed.length > 0.8 * own.index.length, 'most of the shell goes'); }
  assert.ok(seen);
});
