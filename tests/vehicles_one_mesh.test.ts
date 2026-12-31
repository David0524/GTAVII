import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three/webgpu';
import { MODELS } from '../src/vehicles/models';
import { getAsset, variantOf } from '../src/vehicles/assets';
import { addDamageMorphs, DMG_P } from '../src/vehicles/gen/morphs';
import { createMaterialSet } from '../src/vehicles/gen/materials';
import { MAX_PARTS, modelParts, slotJoin } from '../src/vehicles/gen/join';
import { staticSetOptions } from '../src/vehicles/staticCar';
import { dress } from '../src/vehicles/oneMesh';
import { packModel, unpackModel } from '../src/vehicles/geoTransfer';
import { heroStep } from '../src/vehicles/Vehicle';
import { packRects } from '../src/vehicles/signSheet';

// no page here: the scanned textures and dial faces are blank
(globalThis as Record<string, unknown>).document ??= { createElementNS: () => ({ addEventListener() {}, removeEventListener() {} }), createElement: () => ({ getContext: () => new Proxy({}, { get: (_t, k) => (k === 'measureText' ? () => ({ width: 1 }) : k === 'createLinearGradient' || k === 'createRadialGradient' ? () => ({ addColorStop() {} }) : () => undefined), set: () => true }) }) };

const P = (g: THREE.BufferGeometry, name: string) => g.getAttribute(name) as THREE.BufferAttribute;

test('every model joins into one mesh: all its triangles, the right part and look on each vertex, few draws', () => {
  for (const spec of MODELS) {
    const v = variantOf(spec, 3), g = getAsset(spec, v).lod0;
    for (const q of ['low', 'high'] as const) {
      const set = createMaterialSet(q, staticSetOptions(spec, v, g)).joined;
      const parts = modelParts(g);
      assert.ok(parts.length <= MAX_PARTS, `${spec.id}: ${parts.length} parts`);
      const j = dress(slotJoin(parts, false), set, g.body), tris = parts.reduce((a, [, p]) => a + p.groups.reduce((b, gr) => b + gr.count, 0), 0);
      assert.equal(j.geo.index!.count, tris, `${spec.id}: every triangle`);
      if (q === 'high') assert.ok(j.geo.groups.length <= 7, `${spec.id}: ${j.geo.groups.length} draws`);
      // every source triangle, with its part, look and place, drawn by the right material: compare as sorted lists
      const car = P(j.geo, 'vcar'), pos = P(j.geo, 'position'), want: string[] = [], got: string[] = [];
      const tri = (a: THREE.BufferAttribute, i: number[]) => i.map((v) => `${a.getX(v)},${a.getY(v)},${a.getZ(v)}`).join(' ');
      parts.forEach(([, p, wheel], pi) => {
        for (const gr of p.groups) {
          const slot = gr.materialIndex! + (wheel ? set.bins.length / 2 : 0), ix = p.index!;
          for (let k = gr.start; k < gr.start + gr.count; k += 3) want.push(`${set.bins[slot]}|${pi}|${set.looks[slot]}|${tri(P(p, 'position'), [ix.getX(k), ix.getX(k + 1), ix.getX(k + 2)])}`);
        }
      });
      let bad = 0;
      for (const gr of j.geo.groups) for (let k = gr.start; k < gr.start + gr.count; k += 3) {
        const i = [0, 1, 2].map((c) => j.geo.index!.getX(k + c));
        if (i.some((v) => car.getX(v) !== car.getX(i[0]) || car.getY(v) !== car.getY(i[0]))) bad++;
        got.push(`${gr.materialIndex}|${car.getX(i[0])}|${car.getY(i[0])}|${tri(pos, i)}`);
      }
      want.sort(); got.sort();
      for (let k = 0; k < want.length; k++) if (want[k] !== got[k]) bad++;
      assert.equal(bad, 0, `${spec.id} ${q}`);
    }
  }
});

test('a joined physics car stays inside WebGPU\'s eight vertex buffers, zones and all', () => {
  const spec = MODELS.find((m) => m.id === 'bancroft_cab')!, v = variantOf(spec, 3), g = getAsset(spec, v).lod0;
  addDamageMorphs(g.body, g, 1);
  const j = dress(slotJoin(modelParts(g), true), createMaterialSet('high', staticSetOptions(spec, v, g)).joined, g.body);
  const buffers = new Set(Object.values(j.geo.attributes).map((a) => (a as THREE.InterleavedBufferAttribute).data ?? a));
  assert.ok(buffers.size <= 8, `${buffers.size} buffers`);
  const a = P(g.body, DMG_P[0]), b = j.geo.getAttribute(DMG_P[0]);
  for (let i = 0; i < a.count; i += 97) assert.equal(a.getZ(i), b.getZ(i));
});

test('sign canvases never overlap on the sheet', () => {
  const sizes = [[1024, 128], [512, 256], [256, 128], [256, 256], [2048, 256], [640, 290], [256, 80]].map(([w, h]) => ({ w, h })), p = packRects(sizes);
  p.at.forEach((a, i) => {
    assert.ok(a.x >= 0 && a.y >= 0 && a.x + a.w <= p.w && a.y + a.h <= p.h);
    p.at.forEach((b, k) => { if (k > i) assert.ok(a.x + a.w <= b.x || b.x + b.w <= a.x || a.y + a.h <= b.y || b.y + b.h <= a.y, `${i} over ${k}`); });
  });
});

test('a model packed with its join comes back the same, its parts views into the one copy', () => {
  const spec = MODELS.find((m) => m.id === 'bancroft')!, v = variantOf(spec, 5), g = getAsset(spec, v).lod0;
  for (const p of [g.body, g.hood!, ...g.doors.map((d) => d.geo)]) addDamageMorphs(p, g, 1);
  const back = unpackModel(packModel(g, slotJoin(modelParts(g), true)).packed), a = modelParts(g), b = modelParts(back);
  a.forEach(([name, x], i) => {
    for (const n of ['position', 'normal', 'uv', ...(x.getAttribute(DMG_P[1]) ? [DMG_P[1]] : [])]) {
      const s = x.getAttribute(n), t = b[i][1].getAttribute(n); let bad = s.count === t.count ? 0 : 1;
      for (let k = 0; k < s.count; k++) if (s.getX(k) !== t.getX(k) || s.getY(k) !== t.getY(k)) bad++;
      assert.equal(bad, 0, `${name} ${n}`);
    }
    assert.deepEqual([...x.index!.array.slice(0, 300)], [...b[i][1].index!.array.slice(0, 300)]);
  });
  assert.equal(new Set(b.map(([, x]) => (x.getAttribute('position').array as Float32Array).buffer)).size, 1);
});

test('hero steps: full beside the car, standard to 15 m, none beyond, no flicker at an edge', () => {
  assert.deepEqual([3, 6.5, 12, 16, 40].map((d) => heroStep(d, null)), ['near', 'mid', 'mid', null, null]);
  assert.equal(heroStep(6.5, 'near'), 'near'); assert.equal(heroStep(16, 'mid'), 'mid'); assert.equal(heroStep(17.5, 'mid'), null);
});

test('a dent, a repair and a mesh swap all reach the drawn mesh', async () => {
  const RAPIER = (await import('../src/vehicles/rapier')).default; await RAPIER.init();
  const { Vehicle } = await import('../src/vehicles/Vehicle');
  const world = new RAPIER.World({ x: 0, y: -9.8, z: 0 }), scene = new THREE.Scene(), spec = MODELS.find((m) => m.id === 'bancroft')!;
  const seed = [...Array(40).keys()].find((s) => variantOf(spec, s).wear.dents > 0)!;
  const car = new Vehicle(world, scene, getAsset(spec, variantOf(spec, seed)), variantOf(spec, seed), { x: 0, y: 1, z: 0, yaw: 0 }, 'high');
  const look = () => {
    scene.updateMatrixWorld(true);
    let m!: THREE.Mesh; car.object.traverse((o) => { if (o.name === 'car') m = o as THREE.Mesh; });
    const body = (car as unknown as { bodyMesh: THREE.Mesh }).bodyMesh.geometry.getAttribute('position'), p = m.geometry.getAttribute('position');
    let off = 0; for (let i = 0; i < body.count; i++) if (body.getX(i) !== p.getX(i) || body.getY(i) !== p.getY(i) || body.getZ(i) !== p.getZ(i)) off++;
    return { off, n: body.count };
  };
  assert.equal(look().off, 0, 'the dings it spawned with');
  const c = car as unknown as { queueDent(d: object): void };
  c.queueDent({ x: 0.9, y: 0.6, z: 0, amount: 0.2, radius: 0.5, seed: 1 });
  while (car.stepDents()) look();
  assert.equal(look().off, 0, 'a new dent');
  const before = look().n; const { getHeroModel } = await import('../src/vehicles/assets'); getHeroModel(spec, variantOf(spec, seed));
  car.setHero(true, true); assert.ok(look().off > 0 || look().n !== before); // still the old mesh: its dents are not on the new one yet
  while (car.stepDents()) look();
  assert.equal(look().off, 0, 'the hero mesh, dents and all');
  car.repair(); assert.equal(look().off, 0, 'repaired');
  car.dispose();
});

test('a bumper knocked off and drawn on its own leaves this car and the next one whole', async () => {
  const RAPIER = (await import('../src/vehicles/rapier')).default; await RAPIER.init();
  const { Vehicle } = await import('../src/vehicles/Vehicle'), { packVertexBuffers } = await import('../src/render/vertexBuffers');
  const world = new RAPIER.World({ x: 0, y: -9.8, z: 0 }), scene = new THREE.Scene(), spec = MODELS.find((m) => m.id === 'bancroft')!, v = variantOf(spec, [...Array(60).keys()].find((k) => !variantOf(spec, k).wear.dents)!), asset = getAsset(spec, v);
  const make = (x: number) => new Vehicle(world, scene, asset, v, { x, y: 1, z: 0, yaw: 0 }, 'low');
  const reach = (car: { object: THREE.Object3D }) => {
    scene.updateMatrixWorld(true); let m!: THREE.Mesh; car.object.traverse((o) => { if (o.name === 'car') m = o as THREE.Mesh; });
    const p = m.geometry.getAttribute('position'); let r = 0; for (let i = 0; i < p.count; i++) r = Math.max(r, Math.abs(p.getX(i)), p.getY(i)); return r;
  };
  const car = make(0), whole = reach(car);
  car.dent({ x: 0.9, y: 1.6, z: 0 }, 0.1); while (car.stepDents()) reach(car);
  const loose = (c: typeof car) => { assert.ok(c.detachPart('bumperF')); assert.ok(c.detachWheel(0)); for (const d of (c as unknown as { partDebris: { mesh: THREE.Mesh }[] }).partDebris) packVertexBuffers(d.mesh.geometry, 1); };
  loose(car); assert.ok(reach(car) < whole + 0.45, `the car itself: ${reach(car).toFixed(2)} m`);
  const fresh = make(5); loose(fresh); assert.ok(reach(fresh) < whole + 0.01, `never dented: ${reach(fresh).toFixed(2)} m`);
  const next = make(10); assert.ok(reach(next) < whole + 0.01, `the next car: ${reach(next).toFixed(2)} m`);
  for (const [n, g] of modelParts(asset.lod0)) assert.ok(!(g.getAttribute('position') as THREE.InterleavedBufferAttribute).isInterleavedBufferAttribute, `the model's own ${n} is untouched`);
  car.repair(); assert.ok(reach(car) < whole + 0.01); for (const c of [car, fresh, next]) c.dispose();
});

test('from the second distance step on, every model is one draw', () => {
  for (const q of ['medium', 'high', 'ultra'] as const) for (const spec of MODELS) {
    const v = variantOf(spec, 3), g = getAsset(spec, v).lod1, set = createMaterialSet(q, staticSetOptions(spec, v, g)).joinedFar;
    assert.ok(set, q);
    const j = dress(slotJoin(modelParts(g), false), set!, g.body);
    assert.deepEqual(j.geo.groups.map((x) => x.materialIndex), [0], `${spec.id} ${q}: ${j.geo.groups.map((x) => set!.mats[x.materialIndex!].name)}`);
    assert.equal((set!.mats[0] as THREE.Material).transparent, false);
  }
});
