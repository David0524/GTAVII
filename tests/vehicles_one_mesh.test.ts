import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three/webgpu';
import { MODELS } from '../src/vehicles/models';
import { getAsset, variantOf } from '../src/vehicles/assets';
import { addDamageMorphs, DMG_P } from '../src/vehicles/gen/morphs';
import { createMaterialSet, MAX_PARTS } from '../src/vehicles/gen/materials';
import { staticSetOptions } from '../src/vehicles/staticCar';
import { joinParts, modelParts } from '../src/vehicles/oneMesh';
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
      const j = joinParts(parts, set, false), tris = parts.reduce((a, [, p]) => a + p.groups.reduce((b, gr) => b + gr.count, 0), 0);
      assert.equal(j.geo.index!.count, tris, `${spec.id}: every triangle`);
      if (q === 'high') assert.ok(j.geo.groups.length <= 7, `${spec.id}: ${j.geo.groups.length} draws`);
      // walk the source triangles again: each must turn up in its material's group with its part, look and place
      const cursor = new Map(j.geo.groups.map((x) => [x.materialIndex!, x.start]));
      const car = P(j.geo, 'vcar'), pos = P(j.geo, 'position');
      let bad = 0;
      parts.forEach(([, p, wheel], pi) => {
        for (const gr of p.groups) {
          const slot = gr.materialIndex! + (wheel ? set.bins.length / 2 : 0), src = P(p, 'position');
          let o = cursor.get(set.bins[slot])!;
          for (let k = gr.start; k < gr.start + gr.count; k++) {
            const a = p.index!.getX(k), b = j.geo.index!.getX(o++);
            if (car.getX(b) !== pi || car.getY(b) !== set.looks[slot] || src.getX(a) !== pos.getX(b) || src.getY(a) !== pos.getY(b) || src.getZ(a) !== pos.getZ(b)) bad++;
          }
          cursor.set(set.bins[slot], o);
        }
      });
      assert.equal(bad, 0, `${spec.id} ${q}`);
    }
  }
});

test('a joined physics car stays inside WebGPU\'s eight vertex buffers, zones and all', () => {
  const spec = MODELS.find((m) => m.id === 'bancroft_cab')!, v = variantOf(spec, 3), g = getAsset(spec, v).lod0;
  addDamageMorphs(g.body, g, 1);
  const j = joinParts(modelParts(g), createMaterialSet('high', staticSetOptions(spec, v, g)).joined, true);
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
