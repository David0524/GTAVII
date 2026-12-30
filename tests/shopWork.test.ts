import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { readChunk } from '../src/shared/chunkFormat';
import { Kit, frame } from '../src/world/exteriors/kit';
import { WORK, WORK_BUILDERS, workPosts } from '../src/world/streets/workKit';
import { FLORA, FLOWERS, FLOWER_BUILDERS, marketOpen } from '../src/world/streets/flowerKit';
import { HEAP, PRODUCE, PRODUCE_BUILDERS, produce, STAND, stallOpen, GEAR, HEAP_FROM, PLAIN_FROM, PLAIN_STEP } from '../src/world/streets/produceKit';
import { litter } from '../src/world/streets/litterKit';
import { HEAPS, HEAP_D, HEAP_W } from '../src/world/streets/produceHeap';
import { foldFar } from '../src/world/StreetFurniture';

const make = (t: string, lod: 0 | 1 | 2, seed: number) => { const k = new Kit(); k.f = frame(0, 0, 0, 1, 0, 0, 1); WORK_BUILDERS[t](k, lod, seed); return k.finish(); };
const span = (a: ReturnType<typeof make>, ax: number) => { const v = Object.values(a).flatMap((q) => [...q!.position].filter((_, i) => i % 3 === ax)); return [Math.min(...v), Math.max(...v)]; };

test('goods by the doors stand on the ground, inside the footprint they were placed with, and get lighter with distance', () => {
  for (const t of Object.keys(WORK)) for (const seed of [0, 1, 3]) {
    const n = [0, 1, 2].map((l) => Object.values(make(t, l as 0, seed)).reduce((s, q) => s + q!.index.length / 3, 0));
    for (const l of [0, 1, 2] as const) {
      const a = make(t, l, seed), [y0, y1] = span(a, 1), [x0, x1] = span(a, 0), [z0, z1] = span(a, 2);
      assert.ok(y0 >= -0.001 && y0 < 0.03, `${t} ${seed} step ${l} foot ${y0}`); assert.ok(y1 < 1.45, `${t} top ${y1}`);
      assert.ok(Math.max(-x0, x1) <= WORK[t].half + 0.08, `${t} ${seed} width ${x0} ${x1}`); assert.ok(z0 >= -WORK[t].deep / 2 - 0.06 && z1 <= WORK[t].deep / 2 + 0.06, `${t} ${seed} depth ${z0} ${z1}`);
    }
    assert.ok(n[0] >= n[1] && n[1] >= n[2] && n[0] < 1500 && n[1] < 960 && n[2] <= 220, `${t} ${n}`);
    // every face looks the way its normals say: a skin wound the wrong way shows its inside
    for (const q of Object.values(make(t, 1, seed))) { const P = q!.position, N = q!.normal; let bad = 0; for (let i = 0; i < q!.index.length; i += 3) { const [a, b, c] = [q!.index[i] * 3, q!.index[i + 1] * 3, q!.index[i + 2] * 3], u = [0, 1, 2].map((e) => P[b + e] - P[a + e]), v = [0, 1, 2].map((e) => P[c + e] - P[a + e]), g = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]]; if (Math.hypot(...g) > 1e-7 && g[0] * N[a] + g[1] * N[a + 1] + g[2] * N[a + 2] < 0) bad++; } assert.ok(bad < q!.index.length / 3 * 0.04, `${t} ${seed}: ${bad} faces against their normals`); } assert.deepEqual(Object.keys(foldFar(t, make(t, 2, 0))), ['paint']);
  }
});

test('placed goods: known kinds, none in another, the Corwin door clear', () => {
  const L = JSON.parse(fs.readFileSync('public/data/shopwork.json', 'utf8')) as [string, number, number, number][];
  assert.ok(L.length > 40);
  const hangs = (t: string) => t === 'stallawning' || t === 'stallscale'; // overhead
  L.forEach(([t, x, z], i) => {
    assert.ok(WORK[t] || FLOWERS[t] || PRODUCE[t] || t === 'litter' || t === 'trashcan' || t === 'bundles' || t === 'crates' || t === 'trash', t); assert.ok(Math.hypot(x + 282.1, z + 675.1) >= 5);
    for (const [u, a, b] of L.slice(i + 1)) assert.ok(hangs(t) || hangs(u) ||Math.hypot(a - x, b - z) > (t === 'litter' || u === 'litter' ? 0.25 : 0.55), `${t} ${x},${z} in ${u}`);
  });
});

test('everything placed on the sidewalk is on a sidewalk, not in a house or the road', () => {
  const S = JSON.parse(fs.readFileSync('public/data/world.json', 'utf8')).chunkSize as number, cache = new Map<string, ReturnType<typeof readChunk>>();
  const inRing = (x: number, z: number, r: ArrayLike<number>) => { let s = false; for (let i = 0, n = r.length / 2, j = n - 1; i < n; j = i++) { const a = r[2 * i + 1], b = r[2 * j + 1]; if (a > z !== b > z && x < ((r[2 * j] - r[2 * i]) * (z - a)) / (b - a) + r[2 * i]) s = !s; } return s; };
  const bad: string[] = []; let n = 0;
  for (const f of ['shopwork.json', 'curbtrash.json', 'busstops.json']) for (const [t, x, z] of JSON.parse(fs.readFileSync(`public/data/${f}`, 'utf8')) as [string, number, number, number][]) {
    const i = Math.floor(x / S), j = Math.floor(z / S), k = `${i}_${j}`; if (!cache.has(k)) cache.set(k, readChunk(new Uint8Array(fs.readFileSync(`public/data/chunks/${k}.bin`)).buffer)); const c = cache.get(k)!, lx = x - (i + 0.5) * S, lz = z - (j + 0.5) * S; n++;
    if (c.buildings.some((b) => inRing(lx, lz, b.rings[0])) || !c.ground.some((g) => (g.kind === 1 || g.kind === 4) && inRing(lx, lz, g.rings[0]) && !g.rings.slice(1).some((r) => inRing(lx, lz, r)))) bad.push(`${f} ${t} ${x}, ${z}`);
  }
  assert.equal(bad.length, 0, `${bad.length} of ${n}: ${bad.slice(0, 5).join(' | ')}`);
});

test('goods are solid where they stand, turned with them, and light trash is not', () => {
  const at = workPosts([['stack', 10, 20, Math.PI / 2], ['bales', 0, 0, 0], ['bags', 5, 5, 0]], () => 1);
  assert.equal(at.length, 6); // three posts each, none for the bags
  // a kit's x axis turned by yaw a quarter turn runs along z
  assert.ok(at.slice(0, 3).every((p) => Math.abs(p.x - 10) < 1e-9 && Math.abs(p.z - 20) <= 0.361)); assert.ok(at.every((p) => p.y === 1 && p.r + 0.02 < 0.27));
});

test('flower market: every stand inside its footprint, on the ground, lighter with distance, its picture inside one square; out from 4:00 to 9:30', () => {
  for (const t of Object.keys(FLOWERS)) for (const seed of [0, 1, 2]) {
    const n = [0, 1, 2].map((lod) => { const k = new Kit(); k.f = frame(0, 0, 0, 1, 0, 0, 1); FLOWER_BUILDERS[t](k, lod as 0, seed); const a = k.finish(); let tris = 0;
      for (const [key, q] of Object.entries(a)) { tris += q!.index.length / 3; const P = q!.position; for (let i = 0; i < P.length; i += 3) { assert.ok([P[i], P[i + 1], P[i + 2], q!.normal[i]].every(Number.isFinite)); assert.ok(P[i + 1] > -0.03 && P[i + 1] < 1.75, `${t} y ${P[i + 1]}`); assert.ok(Math.abs(P[i]) < FLOWERS[t].half + 0.6 /* the gap kept to a door */ && Math.abs(P[i + 2]) < 0.95, `${t} ${lod} at ${P[i]}, ${P[i + 2]}`); const l = Math.hypot(q!.normal[i], q!.normal[i + 1], q!.normal[i + 2]); assert.ok(l > 0.5, `${t} ${key} normal ${l}`); }
        if (key === FLORA) for (let i = 0; i < q!.index.length; i += 3) { const c = [0, 1, 2].map((v) => { const j = q!.index[i + v] * 2; return `${Math.floor(q!.uv[j] * 4)},${Math.floor(q!.uv[j + 1] * 2)}`; }); assert.equal(new Set(c).size, 1, `${t}: a face runs over two squares of the picture`); } }
      if (lod === 2) { assert.ok(!a[FLORA]); assert.deepEqual(Object.keys(foldFar(t, a)), ['paint']); } return tris; });
    assert.ok(n[0] >= n[1] && n[1] > n[2] && n[1] < 2400 && n[0] < 3600 && n[2] < 420, `${t} ${n}`);
  }
  assert.ok(!marketOpen(239) && marketOpen(240) && marketOpen(569) && !marketOpen(570) && marketOpen(1440 + 300));
});

test('fruit stand: inside its footprint, lighter with distance, every heap inside its own picture and looking at the buyer; a way in between the runs; by day only', () => {
  assert.equal(atob(HEAPS).length, 12 * HEAP_W * HEAP_D);
  for (const seed of [0, 1, 2]) {
    const n = [0, 1, 2].map((lod) => { const k = new Kit(); k.f = frame(0, 0, 0, 1, 0, 0, 1); produce(k, lod as 0, seed); const a = k.finish(); let tris = 0;
      for (const [key, q] of Object.entries(a)) { const P = q!.position, N = q!.normal, U = q!.uv, I = q!.index; tris += I.length / 3;
        if (key !== 'contactdark' /* the dark round its foot */) for (let i = 0; i < P.length; i += 3) assert.ok(Math.abs(P[i]) <= PRODUCE.produce.half && P[i + 1] >= 0 && P[i + 1] < 1.45 && P[i + 2] < (P[i + 1] < 0.3 ? 1.1 /* what rolled off it, the box it is filled from */ : 0.62) && P[i + 2] > -PRODUCE.produce.deep / 2 - 0.05, `${lod} ${key}: ${P.slice(i, i + 3)}`);
        if (key === HEAP) for (let i = 0; i < I.length; i += 3) { const v = [0, 1, 2].map((e) => I[i + e]), cell = new Set(v.map((j) => { const y = (1 - U[j * 2 + 1]) * 2048; return y < 1024 ? `${Math.floor(U[j * 2] * 4)},${Math.floor(y / 341)}` : y < 1344 ? `board ${Math.floor((y - 1024) / 80)}` : y < 1744 ? `label ${Math.floor(U[j * 2] * 2048 / 292)},${Math.floor((y - 1344) / 200)}` : `card ${Math.floor(U[j * 2] * 2048 / 204)},${Math.floor((y - 1744) / 140)}`; })); assert.equal(cell.size, 1);
          const e = (j: number, c: number) => P[v[j] * 3 + c] - P[v[0] * 3 + c], up = [0, 1, 2].reduce((t, c) => t + (e(1, (c + 1) % 3) * e(2, (c + 2) % 3) - e(1, (c + 2) % 3) * e(2, (c + 1) % 3)) * N[v[0] * 3 + c], 0); assert.ok(up > 0); } }
      if (lod === 2) assert.deepEqual(Object.keys(foldFar('produce', a)), ['paint']); return tris; });
    assert.ok(n[0] < 33000 && n[1] < 4600 && n[2] < 300, String(n));
  }
  const z = STAND.map((p) => p[1]).sort((a, b) => a - b), gaps = z.slice(1).map((v, i) => v - z[i] - 2 * PRODUCE.produce.half).filter((g) => g > 0.05); assert.equal(gaps.length, 2); assert.ok(gaps.every((g) => g > 1.5));
  assert.ok(!stallOpen(419) && stallOpen(420) && stallOpen(1169) && !stallOpen(1170));
});

test('litter with a body: flat to the ground, ankle high, light, grayer than fresh paper', () => {
  for (const seed of [0, 1, 2, 3, 4, 5]) { const n = [0, 1, 2].map((lod) => { const k = new Kit(); k.f = frame(0, 0, 0, 1, 0, 0, 1); litter(k, lod as 0, seed); let tris = 0; for (const [key, q] of Object.entries(k.finish())) { tris += q!.index.length / 3; for (let i = 0; i < q!.position.length; i += 3) { assert.ok(q!.position[i + 1] >= 0 && q!.position[i + 1] < 0.16, `${key} ${q!.position[i + 1]}`); if (key === 'papers') assert.ok(q!.color[i] < 0.9); } } return tris; }); assert.ok(n[0] >= n[1] && n[1] > n[2] && n[0] < 1900 && n[1] < 800 && n[2] < 60, `${seed}: ${n}`); }
});

test('fruit stand: awning and scale hang clear of the heads that pass under them; all of it wound as its normals say', () => {
  for (const [t, build] of Object.entries(PRODUCE_BUILDERS)) for (const lod of [0, 1, 2]) { const k = new Kit(); k.f = frame(0, 0, 0, 1, 0, 0, 1); build(k, lod as 0, 1); let bad = 0, all = 0, front = 9; for (const q of Object.values(k.finish())) { const P = q!.position, N = q!.normal, I = q!.index; if (t === 'stallawning') for (let i = 0; i < P.length; i += 3) front = Math.min(front, P[i + 1]);
    for (let i = 0; i < I.length; i += 3) { all++; const [a, b, c] = [I[i] * 3, I[i + 1] * 3, I[i + 2] * 3], u = [0, 1, 2].map((e) => P[b + e] - P[a + e]), v = [0, 1, 2].map((e) => P[c + e] - P[a + e]), g = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]]; if (Math.hypot(...g) > 1e-8 && g[0] * N[a] + g[1] * N[a + 1] + g[2] * N[a + 2] < 0) bad++; } }
    assert.ok(bad <= all * 0.03, `${t} lod ${lod}: ${bad} of ${all}`); assert.ok(front > 2.05, `${front}`); }
});

test('street crates: every kind stands on the ground inside its footprint, faces look the way they are wound, few triangles', () => {
  for (let seed = 0; seed < 6; seed++) {
    const n = [0, 1, 2].map((lod) => { const k = new Kit(); k.f = frame(0, 0, 0, 1, 0, 0, 1); PRODUCE_BUILDERS.crates(k, lod as 0, seed); const a = k.finish(); let tris = 0, low = 9;
      for (const [key, q] of Object.entries(a)) { const P = q!.position, N = q!.normal, I = q!.index; tris += I.length / 3;
        for (let i = 0; i < P.length; i += 3) { low = Math.min(low, P[i + 1]); assert.ok(Math.hypot(P[i], P[i + 2]) < 0.36 && P[i + 1] < 0.8, `${seed} ${lod} ${key}: ${P.slice(i, i + 3)}`); }
        for (let i = 0; i < I.length; i += 3) { const v = [I[i], I[i + 1], I[i + 2]], e = (j: number, c: number) => P[v[j] * 3 + c] - P[v[0] * 3 + c], up = [0, 1, 2].reduce((t, c) => t + (e(1, (c + 1) % 3) * e(2, (c + 2) % 3) - e(1, (c + 2) % 3) * e(2, (c + 1) % 3)) * N[v[0] * 3 + c], 0); assert.ok(up > 0, `seed ${seed} lod ${lod} ${key}: a face looks the wrong way`); } }
      assert.ok(low > -0.012 && low < 0.012, `seed ${seed} lod ${lod}: lowest ${low}`); return tris; });
    assert.ok(n[0] < 900 && n[1] < 400 && n[2] < 60, `${seed}: ${n}`);
  }
});

test("fruit stand: the whole of it within the triangles it was given on High: 150,000 from 3 m, 80,000 from 10 m", () => {
  const all = [...STAND.map(([x, z], i): [string, number, number, number] => ['produce', x, z, i]), ...GEAR.map(([t, x, z]): [string, number, number, number] => [t, x, z, 0])], memo = new Map<string, number>();
  const cost = (t: string, lod: number, seed: number) => { const key = `${t}.${lod}.${seed}`; if (!memo.has(key)) { const k = new Kit(); k.f = frame(0, 0, 0, 1, 0, 0, 1); PRODUCE_BUILDERS[t](k, lod as 0, seed); memo.set(key, Object.values(k.finish()).reduce((n, a) => n + a!.index.length / 3, 0)); } return memo.get(key)!; };
  for (const [x, z, most] of [[-1167.6, -1406.3, 150000], [-1167.6, -1398.6, 150000], [-1160.2, -1406.3, 80000]]) {
    const n = all.reduce((sum, [t, X, Z, seed]) => { const d = Math.hypot(X - x, Z - z), many = t === 'produce' || t === 'stalllitter'; return sum + cost(t, many ? (d < PLAIN_FROM ? 0 : d < HEAP_FROM ? PLAIN_STEP : 1) : d < 12 ? 0 : 1, seed); }, 0);
    assert.ok(n <= most, `${n} of ${most} from ${x}, ${z}`);
  }
});
