/**
 * The warm-up's people, one triangle for each program: every kind of material a person can wear, on every vertex layout it is
 * drawn with (warmLayouts.json). Nine whole people stood for them before: built, dressed and fitted in 6 to 9 s for 13 programs.
 * The list is read off real people, not typed: tools/characters/warmLayouts.ts builds them (and says how many bones and which
 * attributes each mesh has); tests/warmMeshes.test.ts fails when the code has moved on, and `--write` brings the list up to date.
 */
import * as THREE from 'three/webgpu';
import { characterMaterial, hairMaterial } from './materials';
import { headMaterial } from '../heads/rocketbox';
import { garmentMaterial, type GarmentAsset } from '../build/rbGarment';
import { groomKind } from '../face/groom';
import LAYOUTS from './warmLayouts.json';

/** an attribute: name, numbers a vertex, its buffer, where it starts there, that buffer's numbers a vertex, 1: whole numbers (Uint16) */
export type Attr = [name: string, size: number, buffer: number, offset: number, stride: number, whole: 0 | 1];
export interface Layout { kind: string; bones: number; attrs: Attr[] }

/** every kind there is, by the name the list uses; null: cannot be drawn yet (its picture is not in) */
export function warmKinds(px: THREE.Texture): Map<string, () => THREE.Material | null> {
  const out = new Map<string, () => THREE.Material | null>([['body', characterMaterial], ['hair', () => hairMaterial()], ['groom', groomKind]]), bit = [0, 1];
  for (const hung of bit) for (const n of bit) for (const r of bit) out.set(`cloth ${hung}${n}${r}`, () => garmentMaterial({ meta: { id: 'warmup', kind: 'mh' }, fab: [0], slot: [0], hung: hung ? [0] : undefined, maps: { c: px, n: n ? px : null, r: r ? px : null } } as unknown as GarmentAsset));
  for (const p of bit) for (const o of bit) for (const b of bit) for (const s of bit) for (const a of bit) out.set(`head ${p}${o}${b}${s}${a}`, () => headMaterial({ meta: { packed: !!p }, color: px, normal: px, opacity: o ? px : null } as unknown as Parameters<typeof headMaterial>[0], !!b, !!s, !!a));
  return out;
}
/** how a mesh is laid out, in the list's words */
export function layoutOf(kind: string, m: THREE.Mesh): Layout {
  const bufs: unknown[] = [];
  return { kind, bones: (m as THREE.SkinnedMesh).skeleton?.bones.length ?? 0, attrs: Object.entries(m.geometry.attributes).map(([k, a]) => {
    const i = a as THREE.InterleavedBufferAttribute, b = i.data ?? a; if (!bufs.includes(b)) bufs.push(b);
    return [k, a.itemSize, bufs.indexOf(b), i.offset ?? 0, i.data?.stride ?? a.itemSize, (a.array as unknown) instanceof Uint16Array ? 1 : 0];
  }) };
}
/** one triangle with that layout */
export function layoutTriangle(l: Layout): THREE.BufferGeometry {
  const g = new THREE.BufferGeometry(), bufs = new Map<number, THREE.InterleavedBuffer>();
  for (const [name, size, buffer, offset, stride, whole] of l.attrs) {
    if (stride === size && !offset) { g.setAttribute(name, new THREE.BufferAttribute(whole ? new Uint16Array(3 * size) : new Float32Array(3 * size), size)); continue; }
    let b = bufs.get(buffer); if (!b) bufs.set(buffer, b = new THREE.InterleavedBuffer(whole ? new Uint16Array(3 * stride) : new Float32Array(3 * stride), stride));
    g.setAttribute(name, new THREE.InterleavedBufferAttribute(b, size, offset));
  }
  const p = g.getAttribute('position'), n = g.getAttribute('normal'), w = g.getAttribute('skinWeight'), t = g.getAttribute('tangent');
  p.setXYZ(1, 0.01, 0, 0); p.setXYZ(2, 0, 0.01, 0); for (let i = 0; i < 3; i++) { n?.setXYZ(i, 0, 0, 1); w?.setX(i, 1); if (t) { t.setX(i, 1); t.setW(i, 1); } }
  g.setIndex([0, 1, 2]); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 0.02); return g;
}
/** the triangles; px: a 1x1 picture for every map (same graph, same program); low: Low dresses people in our own pieces, no kits and no photographed heads */
export function warmMeshes(px: THREE.Texture, low = false, layouts = LAYOUTS as unknown as Layout[]): THREE.SkinnedMesh[] {
  const kinds = warmKinds(px), skeletons = new Map<number, THREE.Skeleton>(), out: THREE.SkinnedMesh[] = [];
  for (const l of layouts) {
    if (low && !/^(body|hair)$/.test(l.kind)) continue;
    const mat = kinds.get(l.kind)?.(); if (!mat) continue;
    let sk = skeletons.get(l.bones); if (!sk) skeletons.set(l.bones, sk = new THREE.Skeleton(Array.from({ length: l.bones }, () => new THREE.Bone())));
    const m = new THREE.SkinnedMesh(layoutTriangle(l), mat); m.bind(sk, new THREE.Matrix4()); m.name = `character:warm ${l.kind}`; m.castShadow = m.receiveShadow = true; m.frustumCulled = false; m.userData.maps = { c: px, n: px, r: px, o: px };
    out.push(m);
  }
  return out;
}
