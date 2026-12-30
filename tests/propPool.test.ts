import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three/webgpu';
import { Kit, frame } from '../src/world/exteriors/kit';
import { PROP_BUILDERS } from '../src/world/exteriors/props';
import { WORK_BUILDERS } from '../src/world/streets/workKit';
import { FLOWER_BUILDERS } from '../src/world/streets/flowerKit';
import { LITTER_BUILDERS } from '../src/world/streets/litterKit';
import { PRODUCE_BUILDERS } from '../src/world/streets/produceKit';
import { foldFar, StreetFurniture } from '../src/world/StreetFurniture';
import { FarSet, farTable, NearPool, SHORT, unpackNormal, type Model } from '../src/world/streets/propPool';

const all = { ...PROP_BUILDERS, ...WORK_BUILDERS, ...FLOWER_BUILDERS, ...PRODUCE_BUILDERS, ...LITTER_BUILDERS } as Record<string, (k: Kit, lod: 0 | 1 | 2, seed?: number) => void>;
const far = (t: string): Model => { const k = new Kit(); k.f = frame(0, 0, 0, 1, 0, 0, 1); all[t](k, 2, 0); return foldFar(t, k.finish()).paint!; };

test('far table: every corner keeps its place, color and normal', () => {
  const ms = ['hydrant', 'meter', 'bags', 'flowerpails'].map(far), t = farTable(ms); assert.equal(t.data.length, t.width * t.height * 4);
  ms.forEach((m, k) => { const { start, corners } = t.at[k]; assert.equal(corners, m.index.length);
    for (let c = 0; c < corners; c++) { const o = (start + c) * 8, i = m.index[c] * 3; for (let e = 0; e < 3; e++) { assert.equal(t.data[o + e], m.position[i + e]); assert.equal(t.data[o + 4 + e], m.color![i + e]); }
      const n = unpackNormal(t.data[o + 3]), l = Math.hypot(m.normal[i], m.normal[i + 1], m.normal[i + 2]); assert.ok((n[0] * m.normal[i] + n[1] * m.normal[i + 1] + n[2] * m.normal[i + 2]) / l > 0.99, `${n} against ${[...m.normal.slice(i, i + 3)]}`); } });
});

test('pools: a slot is written once for what stands in it, what no longer fits is refused, nothing left over shows', () => {
  const m = far('hydrant'), p = new NearPool('t', [m, far('meter')], new THREE.MeshBasicMaterial(), 3), at = (x: number) => ({ x, y: 0, z: 0, yaw: 0 });
  let writes = 0; const set = p.mesh.setMatrixAt.bind(p.mesh); p.mesh.setMatrixAt = (...a: Parameters<typeof set>) => { writes++; return set(...a); };
  const fill = (n: number) => { p.begin(); const ok = Array.from({ length: n }, (_, i) => p.put(i % 2, i, at(i))); p.end(); return ok; };
  assert.deepEqual(fill(4), [true, true, true, false]); assert.equal(writes, 3); fill(3); assert.equal(writes, 3);
  fill(1); assert.deepEqual([0, 1, 2].map((i) => p.mesh.getVisibleAt(i)), [true, false, false]); fill(0); assert.equal(p.mesh.visible, false);
  const f = new FarSet('f', [far('meter'), far('newsstand')], 2); f.begin(); assert.ok(f.put(0, at(1)) && f.put(0, at(2)) && f.put(1, at(3)) && !f.put(0, at(4))); f.end();
  assert.deepEqual(f.meshes.map((q) => (q.geometry as THREE.InstancedBufferGeometry).instanceCount), [2, 1]); assert.ok(far('meter').index.length <= SHORT * 3 && far('newsstand').index.length > SHORT * 3);
});

test('the furniture round the start: at most 15 draws in the picture and 10 in the shadow, all of it still there', async () => {
  const fs = await import('node:fs'), F = new StreetFurniture({ name: 'high' } as never) as any;
  F.data = JSON.parse(fs.readFileSync('public/data/furniture.json', 'utf8')); for (const f of ['curbtrash', 'shopwork', 'busstops']) F.data.items.push(...JSON.parse(fs.readFileSync(`public/data/${f}.json`, 'utf8')));
  const mat = (k: string) => { const m = new THREE.MeshStandardMaterial(); m.name = k; return m; };
  await F.useKits({ lod: 0, material: async (k: string) => mat(k), materialWith: async (k: string) => mat(k) });
  for (const [x, z, minutes] of [[60, -110, 840], [-560, -436, 420], [-300, -820, 840], [-600, -1500, 840]]) {
    F.setTime(minutes); F.redo(); F.update(1, new THREE.Vector3(x, 1.7, z)); const on = F.root.children.filter((o: THREE.Object3D) => o.visible && (o as THREE.Mesh).isMesh && o.name !== 'signBlades') as THREE.Mesh[];
    const seen = on.filter((o) => o.layers.mask & 1), shade = on.filter((o) => o.castShadow); assert.ok(seen.length <= 13 /* the sign poles and blades are the other two */, `${x},${z}: ${seen.map((o) => o.name)}`); assert.ok(shade.length <= 4, `${shade.map((o) => o.name)}`);
    // every kind in reach stands somewhere: near pool or far set
    const want = F.data.items.filter(([t, a, b]: [string, number, number]) => t !== 'subway' && all[t] && (minutes < 570 || !t.startsWith('flower')) && Math.abs(a - x) <= (['callbox', 'payphone', 'mailbox', 'meter', 'newsstand', 'trash', 'busstop', 'hydrant'].includes(t) ? 380 : 130) && Math.abs(b - z) <= (['callbox', 'payphone', 'mailbox', 'meter', 'newsstand', 'trash', 'busstop', 'hydrant'].includes(t) ? 380 : 130)).length;
    const nearIds = new Set<number>(); for (const p of F.pools.values()) for (let i = 0; i < p.n; i++) nearIds.add(Math.floor(p.held[i] / 4096)); assert.equal(nearIds.size + F.farSet.count, want);
  }
});

test('High draws the full model within a few meters and the lighter one past that, Low neither', async () => {
  const mat = (k: string) => { const m = new THREE.MeshStandardMaterial(); m.name = k; return m; };
  const steps = async (lod: 0 | 1 | 2) => {
    const F = new StreetFurniture({ name: 'high' } as never) as any; F.data = { items: [['trashcan', 5, 0, 0], ['trashcan', 18, 0, 0], ['trashcan', 40, 0, 0]], signals: [], signs: [] };
    await F.useKits({ lod, material: async (k: string) => mat(k), materialWith: async (k: string) => mat(k) }); F.update(1, new THREE.Vector3(0, 1.7, 0));
    const p = F.pools.get('paint'), of = (i: number) => { for (let n = 0; n < p.n; n++) if (Math.floor(p.held[n] / 4096) === i) return p.held[n] % 4096; return -1; };
    return [0, 1, 2].map((i) => { const m = of(i); return m < 0 ? 'far' : [...F.nearParts].find(([, l]: [string, [string, number][]]) => l.some(([k, q]) => k === 'paint' && q === m))![0].split('.')[1]; }).join();
  };
  assert.equal(await steps(0), '0,0,1'); assert.equal(await steps(1), '0,1,far'); assert.equal(await steps(2), '2,2,far');
});
