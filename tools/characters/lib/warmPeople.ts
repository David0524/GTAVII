/**
 * Real people built in Node (no browser, no pictures: every image is 1x1), to read off which material meets which vertex layout.
 * Nobody here is drawn; tools/characters/warmLayouts.ts and tests/warmMeshes.test.ts use it.
 */
import fs from 'node:fs';
import path from 'node:path';
import * as THREE from 'three/webgpu';
import { layoutOf, warmKinds, type Layout } from '../../../src/characters/render/warmMeshes';

const root = path.resolve(import.meta.dirname, '../../..'), G = globalThis as Record<string, any>;
function standIns() {
  G.fetch = async (u: unknown) => { const f = path.join(root, 'public', String(u).split('?')[0]); return fs.existsSync(f) ? new Response(fs.readFileSync(f)) : new Response('', { status: 404 }); };
  const ctx = new Proxy({}, { get: (_t, k) => (k === 'getImageData' || k === 'createImageData' ? (a: number, b: number, c = 1, d = 1) => ({ data: new Uint8ClampedArray((k === 'getImageData' ? c * d : a * b) * 4) }) : k === 'measureText' ? () => ({ width: 1 }) : /create.*Gradient/.test(String(k)) ? () => ({ addColorStop() {} }) : () => undefined), set: () => true });
  class Img { width = 1; height = 1; private l: Record<string, (() => void) | undefined> = {}; addEventListener(k: string, f: () => void) { this.l[k] = f; } removeEventListener() {} set src(_: string) { setTimeout(() => this.l.load?.call(this), 0); } }
  const el = (_: string, n = _) => (n === 'img' ? new Img() : { width: 1, height: 1, style: {}, getContext: () => ctx });
  G.Image = Img; G.document = { createElement: el, createElementNS: el }; G.OffscreenCanvas = class { width = 1; height = 1; getContext() { return ctx; } }; G.createImageBitmap = async () => ({ width: 1, height: 1, close() {} });
}
/** what is drawn on `peds` passers-by, two leads, every `every`th of the named cast, a policeman and a nurse, in High's detail; others: meshes of no kind in the list, by name */
export async function peopleLayouts(peds: number, every = 1, quality = 'high'): Promise<{ layouts: Layout[]; others: Set<string> }> {
  standIns(); const { createCharacterFactory } = await import('../../../src/characters/index');
  const px = new THREE.DataTexture(new Uint8Array(4), 1, 1), f = await createCharacterFactory({ quality, baseUrl: '/' } as never), kinds = warmKinds(px), had = new Map<THREE.Material, string>();
  const name = () => { for (const [k, make] of kinds) { const m = make(); if (m && !had.has(m)) had.set(m, k); } }; name(); // before anybody: the people then wear these very materials
  const seen = new Map<string, Layout>(), others = new Set<string>();
  const meet = async (d: Record<string, unknown>) => { const g = new THREE.Group(), c = await f.spawnAsync(g, d as never); name(); g.traverse((o) => { const m = o as THREE.Mesh; if (!m.isMesh || !(m as unknown as THREE.SkinnedMesh).isSkinnedMesh) return; const k = had.get(m.material as THREE.Material); if (!k) { others.add(m.name); return; } const l = layoutOf(k, m); seen.set(JSON.stringify(l), l); }); c.dispose(); };
  for (const hero of ['char.teddy_arce', 'char.delphine_moore']) { await f.ensureCastHeads?.([hero]); await meet({ seed: 74, hero }); }
  // everyone on narrative's sheets, one of each head they wear: photographed or built, with cards, on dark skin...
  const read = (n: string) => JSON.parse(fs.readFileSync(path.join(root, 'content', n), 'utf8')), rows = [...fs.readdirSync(path.join(root, 'content/cast')).filter((n) => n.endsWith('.json')).flatMap((n) => read(`cast/${n}`)), ...['cast_service.json', 'cast_side.json'].flatMap((n) => read(n).characters ?? [])] as { id: string }[];
  await f.registerCast(rows as never);
  for (const [i, r] of rows.entries()) if (i % every === 0) { await f.ensureCastHeads?.([r.id]); await meet({ seed: 20 + i, hero: r.id }); }
  await meet({ seed: 16, archetype: 'npc.beat_cop' }); await meet({ seed: 18, archetype: 'npc.occupant.staff_nurse' });
  for (let i = 0; i < peds; i++) await meet({ seed: 1000 + i * 37 });
  return { layouts: [...seen.values()].sort((a, b) => (JSON.stringify(a) < JSON.stringify(b) ? -1 : 1)), others };
}
