import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { readChunk } from '../src/shared/chunkFormat';
import { heightAt, setTerrainData } from '../src/shared/terrain';
import { groundMesh } from '../src/world/meshBuilder';
import { HATCHES, buildDressing, COVER_LAYERS, groundSurface, type Avoid, type Mark } from '../src/world/streets/dressing';
import { edgeOpenings, setOpeningsIndex, unitFloorsIn } from '../src/world/openings';
import { decodeIndex } from '../src/interiors/indexFormat';
import { coversNear, dropCovers, setCovers } from '../src/world/streets/covers';
import { STEAM_VENTS } from '../src/world/steamVents';

const bytes = (f: string) => new Uint8Array(fs.readFileSync(f)).buffer as ArrayBuffer, json = (f: string) => JSON.parse(fs.readFileSync(f, 'utf8'));
setTerrainData(bytes('public/data/terrain.bin')); setOpeningsIndex(decodeIndex(json('public/data/interiors/index.json'), () => undefined).buildings);
const world = json('public/data/world.json'), streets = json('public/data/streets.json'), S = world.chunkSize as number;
const furn = json('public/data/furniture.json').items as [string, number, number, number][], avoid: Avoid[] = furn.map(([, x, z]) => ({ x, z, r: 0.35 }));
const marks: Mark[] = [...furn, ...(json('public/data/curbtrash.json') as typeof furn)].flatMap(([kind, x, z]) => (['hydrant', 'busstop', 'bags', 'trashcan'].includes(kind) ? [{ x, z, kind: kind as Mark['kind'] }] : []));
const all = (world.chunks as { key: string; i: number; j: number }[]).map((c) => { const ox = (c.i + 0.5) * S, oz = (c.j + 0.5) * S, data = readChunk(bytes(`public/data/chunks/${c.key}.bin`)); const hf = (x: number, z: number) => heightAt(ox + x, oz + z), ground = groundMesh(data, S, hf, unitFloorsIn(ox - S / 2, oz - S / 2, ox + S / 2, oz + S / 2), ox, oz); return { c, ox, oz, data, ground, d: buildDressing(data, S, (x, z) => heightAt(ox + x, oz + z), ox, oz, { streets, avoid, marks, ground, vents: STEAM_VENTS.filter((v) => v.kind === 'manhole'), openings: edgeOpenings }) }; });

test('dressing: finite, facing up, on the ground, within budget', () => {
  const by: Record<string, number> = {}; let sunk = 0, high = 0, quads = 0, curb = 0, decals = 0, worst = 0, where = '';
  for (const { d, c, ground } of all) {
    const surf = groundSurface(ground);
    for (const a of [d.curb.position, d.curb.normal, d.curb.facade!, d.decals.position, d.decals.uv, d.decals.color]) assert.ok(a.every(Number.isFinite), c.key);
    const p = d.decals.position, ix = d.decals.index; curb += d.curb.index.length / 3; decals += ix.length / 3; { const n = (ix.length + d.curb.index.length) / 3; if (n > worst) { worst = n; where = c.key; } }
    for (let k = 0; k < ix.length; k += 3) { const [a, b, e] = [ix[k] * 3, ix[k + 1] * 3, ix[k + 2] * 3], up = (p[b + 2] - p[a + 2]) * (p[e] - p[a]) - (p[b] - p[a]) * (p[e + 2] - p[a + 2]); assert.ok(up > 0, `${c.key}: a decal faces down`); }
    // the middle of every piece against the drawn ground: neither buried nor floating
    for (let k = 0; k < p.length; k += 12) { const [x, y, z] = [0, 1, 2].map((q) => (p[k + q] + p[k + 3 + q] + p[k + 6 + q] + p[k + 9 + q]) / 4), hs = [surf(x, z, false), surf(x, z, true)].filter((h) => h !== undefined).map((h) => y - h!); if (!hs.length) continue; const h = hs.reduce((a, b) => (Math.abs(b) < Math.abs(a) ? b : a)); quads++; const l = COVER_LAYERS[d.decals.decal[(k / 3) * 4]]; if (h < -0.003) { sunk++; by[l] = (by[l] ?? 0) + 1; } if (h > 0.02) { high++; by[l + ' high'] = (by[l + ' high'] ?? 0) + 1; } }
  }
  console.log(`${quads} pieces: ${sunk} 3 mm or more below the ground in the middle, ${high} over 2 cm above it`, by); assert.ok(sunk < quads * 0.01 && high < quads * 0.002);
  console.log(`city: ${curb} curb and ${decals} decal triangles, at most ${worst} in one chunk, ${where}`); assert.ok(worst < 31000 /* 29,000 until the seams round every repair and the rings round the covers, asked for by oversight on 31 December */, `${worst} triangles in chunk ${where}`);
});

test('dressing: every curb face looks out of its slab', () => {
  for (const { d, c } of all.slice(0, 40)) { const p = d.curb.position, n = d.curb.normal, ix = d.curb.index; let bad = 0; for (let k = 0; k < ix.length; k += 3) { const [a, b, e] = [ix[k] * 3, ix[k + 1] * 3, ix[k + 2] * 3], u = [0, 1, 2].map((q) => p[b + q] - p[a + q]), v = [0, 1, 2].map((q) => p[e + q] - p[a + q]); if ((u[1] * v[2] - u[2] * v[1]) * n[a] + (u[2] * v[0] - u[0] * v[2]) * n[a + 1] + (u[0] * v[1] - u[1] * v[0]) * n[a + 2] < -1e-9) bad++; } assert.ok(bad <= ix.length / 3 * 0.01, `${c.key}: ${bad} of ${ix.length / 3}`); }
});

test('dressing: cellar doors, vault lights, gratings and covers keep off doors and furniture', () => {
  const solid = new Set([0, 1, 2, 3, 4, 5, 9, 11]); let n = 0;
  for (const { d, c, data, ox, oz } of all) { const near = avoid.filter((a) => Math.abs(a.x - ox) < S / 2 + 3 && Math.abs(a.z - oz) < S / 2 + 3);
    for (let v = 0; v < d.decals.decal.length / 4; v += 4) { const l = d.decals.decal[4 * v]; if (!solid.has(l)) continue; const P = d.decals.position; let x = 0, z = 0; for (let q = 0; q < 4; q++) { x += P[3 * (v + q)] / 4; z += P[3 * (v + q) + 2] / 4; } n++;
      for (const a of near) assert.ok(Math.hypot(a.x - x - ox, a.z - z - oz) > a.r, `${c.key}: ${COVER_LAYERS[l]} under furniture at ${a.x}, ${a.z}`);
      if (l === 3 || l === 4) for (const q of data.doors) { const s = Math.abs((x - q.x) * Math.cos(q.yaw) - (z - q.z) * Math.sin(q.yaw)), o = Math.hypot(x - q.x, z - q.z); assert.ok(o > 1.9 || s > q.width / 2 - 0.05, `${c.key}: ${COVER_LAYERS[l]} before a door at ${q.x + ox}, ${q.z + oz}`); } } }
  console.log(`${n} pieces checked`);
});

test('the cover list for sound is the covers that are drawn', () => {
  let n = 0; for (const { d, c, ox, oz } of all) { const P = d.decals.position, D = d.decals.decal, drawn: [number, number][] = [];
    for (let v = 0; v < D.length / 4; v += 4) { if (D[4 * v] > 1) continue; let x = ox, z = oz; for (let q = 0; q < 4; q++) { x += P[3 * (v + q)] / 4; z += P[3 * (v + q) + 2] / 4; } drawn.push([x, z]); }
    assert.equal(d.covers.length, drawn.length * 2, c.key); setCovers(c.key, d.covers); n += drawn.length;
    for (const [x, z] of drawn) assert.ok(coversNear(x, z, 0.05).length >= 1, `${c.key}: ${x}, ${z}`); dropCovers(c.key); if (drawn.length) assert.equal(coversNear(drawn[0][0], drawn[0][1], 0.01).length, 0); }
  console.log(`${n} covers in the city`); assert.ok(n > 1000);
});

test('the cellar hatches a source names are there, before their own house', () => {
  for (const [hx, hz] of HATCHES) assert.ok(all.some(({ d, ox, oz }) => { const D = d.decals.decal, P = d.decals.position; for (let v = 0; v < D.length / 4; v += 4) if (D[4 * v] === 3 && Math.hypot(P[3 * v] + ox - hx, P[3 * v + 2] + oz - hz) < 9) return true; return false; }), `${hx},${hz}`);
});
