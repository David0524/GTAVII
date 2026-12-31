// a tile that waits for its new fronts shows plain houses, but never without the street under them
import { test } from 'node:test'; import assert from 'node:assert/strict'; import * as THREE from 'three/webgpu';
const { World } = await import('../src/world/World');
const tile = () => { const lod0 = new THREE.Group(), named = (n: string) => { const m = new THREE.Mesh(); m.name = n; return m; }; for (const n of ['buildings', 'ground', 'props', 'detail', 'spill', 'marquee', 'plugs', 'curbs', 'streetDecals']) lod0.add(named(n)); lod0.visible = false; const lod1 = named('lod1'); lod1.visible = false; return { group: new THREE.Group(), lod0, lod1, lod: -1 }; };
const setLod = (World.prototype as unknown as { setLod(c: unknown, lod: number, under?: boolean): void }).setLod;
const shown = (c: ReturnType<typeof tile>) => [...(c.lod0.visible ? c.lod0.children.filter((o) => o.visible).map((o) => o.name) : []), ...(c.lod1.visible ? ['lod1'] : [])];
test('waiting for fronts: shells on the real ground; then the whole tile; then far off, shells alone', () => {
  const c = tile(); setLod(c, 1, true); assert.deepEqual(shown(c), ['ground', 'props', 'curbs', 'streetDecals', 'lod1']); assert.equal(c.lod, 1, 'the fronts still see a tile that is not at full detail');
  setLod(c, 0); assert.deepEqual(shown(c), ['buildings', 'ground', 'props', 'detail', 'spill', 'marquee', 'plugs', 'curbs', 'streetDecals']);
  setLod(c, 1, true); setLod(c, 1); assert.deepEqual(shown(c), ['lod1']); setLod(c, 0); assert.equal(shown(c).length, 9, 'nothing stays hidden');
});
