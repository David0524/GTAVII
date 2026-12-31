// People step down from and up to the drawn curb at every end of every crosswalk (a fixed 0.9 m from the end sank them into the sidewalk for a step at 1,209 of 1,222 ends).
import fs from 'node:fs'; import { test } from 'node:test'; import assert from 'node:assert/strict';
import { readLaneGraph, WalkKind } from '../src/sim/laneFormat'; import { Network } from '../src/sim/network'; import { placeOnEdge } from '../src/sim/peds'; 
import { GroundKind, readChunk } from '../src/shared/chunkFormat';

const buf = (f: string) => new Uint8Array(fs.readFileSync(f)).buffer as ArrayBuffer, SIZE = JSON.parse(fs.readFileSync('public/data/world.json', 'utf8')).chunkSize as number;
const inRing = (x: number, z: number, r: ArrayLike<number>) => { let s = false; for (let i = 0, n = r.length / 2, j = n - 1; i < n; j = i++) { const a = r[2 * i + 1], b = r[2 * j + 1]; if (a > z !== b > z && x < ((r[2 * j] - r[2 * i]) * (z - a)) / (b - a) + r[2 * i]) s = !s; } return s; };
const chunks = new Map<string, ReturnType<typeof readChunk> | null>();
/** in the roadway as drawn */
const wet = (x: number, z: number) => {
  const i = Math.floor(x / SIZE), j = Math.floor(z / SIZE), k = `${i}_${j}`; if (!chunks.has(k)) { const f = `public/data/chunks/${k}.bin`; chunks.set(k, fs.existsSync(f) ? readChunk(buf(f)) : null); }
  const c = chunks.get(k), lx = x - (i + 0.5) * SIZE, lz = z - (j + 0.5) * SIZE; return !!c && c.ground.some((g) => g.kind === GroundKind.Road && inRing(lx, lz, g.rings[0]) && !g.rings.slice(1).some((h) => inRing(lx, lz, h)));
};

test('feet are on the ground at every crosswalk end, up and down', () => {
  const g = readLaneGraph(buf('public/data/lanes.bin')), net = new Network(g), S = { net } as any; let ends = 0, steps = 0, off = 0, worst = ''; const bad = new Set<string>();
  g.walkEdges.forEach((e, i) => {
    if (e.kind !== WalkKind.Crosswalk) return; const L = net.walkLen[i];
    for (const end of [0, 1]) for (const [k, lat] of [-1.5, -1.1, -0.7, -0.3, 0, 0.3, 0.7, 1.1, 1.5].entries()) for (const dir of [1, -1]) {
      if (!k && dir > 0) ends++; if (dir < 0 && k !== 4) continue;
      for (let d = 0.05; d < Math.min(L / 2, 5); d += 0.05) {
        const s = end ? L - d : d, p: any = { edge: i, s, lat, dir, x: 0, z: 0, px: 0, pz: 0, y: 0, yaw: 0, lodN: 1 }; placeOnEdge(S, p); steps++;
        const here = wet(p.x, p.z);
        if (Math.abs(p.y - (here ? 0 : 0.15)) > 0.02 && ![0, 1, 2, 3, 4, 5, 6, 7].some((q) => wet(p.x + 0.07 * Math.cos(q * Math.PI / 4), p.z + 0.07 * Math.sin(q * Math.PI / 4)) !== here)) { // (not on the curb itself, 7 cm either way)
          off++; const fresh = !bad.has(`${i}/${end}`); bad.add(`${i}/${end}`); if (fresh && bad.size < 30) worst += ` ${i}/${end} lat ${lat} d ${d.toFixed(2)} (${p.x.toFixed(1)}, ${p.z.toFixed(1)})`; }
      }
    }
  });
  console.log(`${ends} ends, ${steps} steps, ${off} off the ground at ${bad.size} ends`); assert.ok(ends > 1200); assert.equal(bad.size, 0, worst);
});
