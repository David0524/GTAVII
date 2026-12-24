/** Grown hair (docs/HAIR_PROGRESS.md): who has which haircut, and the skinned mesh for a head. */
import * as THREE from 'three/webgpu';
import { Scalp, type HeadSurface } from './scalp';
import { groomSteps, type Groom } from './groom';
import { STYLES, type StyleId } from './styles';
import { groomMaterial, type HairLook } from './material';
export { loadHairAtlas, setHairHashed } from './material';

export interface HairSheet { style: StyleId; color: string; /** share of grey strands, 0..1 */ grey?: number; greyColor?: string; front?: number; shine?: number }
/** the pilots; ?oldhair draws the hair as it was */
const CAST: Record<string, HairSheet> = {
  'char.mi_sook_baek': { style: 'perm', color: '#141010', grey: 0.03 },
  'char.delphine_moore': { style: 'crop', color: '#141010' },
  'char.nick_varelas': { style: 'back', color: '#3b3734', grey: 0.72, greyColor: '#a9a6a1' },
  'char.bernard_ostrow': { style: 'fringe', color: '#8f8b84', grey: 0.85, greyColor: '#dedad2' },
};
const OLD = typeof location !== 'undefined' && /[?&]oldhair/.test(location.search);
export function hairSheet(hero: string | undefined): HairSheet | null { return OLD || !hero ? null : CAST[hero] ?? CAST[`char.${hero}`] ?? (hero === 'delphine' ? CAST['char.delphine_moore'] : hero === 'nick' ? CAST['char.nick_varelas'] : null); }

const lin = (h: string) => new THREE.Vector3(...([1, 3, 5].map((i) => { const c = parseInt(h.slice(i, i + 2), 16) / 255; return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; }) as [number, number, number]));
export interface HairOpts { seed: number; detail?: number; skeleton: THREE.Skeleton; bindMatrix: THREE.Matrix4; headJ: number; neckJ: number; press?: (pos: Float32Array) => void }

/** builds in slices (slice.ts): the caller drives it a few ms a frame */
export function* hairMeshSteps(head: HeadSurface, sheet: HairSheet, o: HairOpts): Generator<void, THREE.SkinnedMesh> {
  const sc = new Scalp(head); yield;
  const st = STYLES[sheet.style](); if (sheet.front) st.front = (st.front ?? 0) + sheet.front;
  const g: Groom = yield* groomSteps(sc, st, { seed: o.seed, detail: o.detail }); yield;
  o.press?.(g.position);
  const n = g.vertexCount, sj = new Uint16Array(n * 4), sw = new Float32Array(n * 4);
  // the head carries it; under the ears it eases onto the neck
  for (let v = 0; v < n; v++) { const k = Math.min(0.45, Math.max(0, (sc.eyeY - 0.055 - g.position[v * 3 + 1]) / 0.12)); sj[v * 4] = o.headJ; sj[v * 4 + 1] = o.neckJ; sw[v * 4] = 1 - k; sw[v * 4 + 1] = k; }
  const tan = new Float32Array(n * 4); for (let v = 0; v < n; v++) { for (let c = 0; c < 3; c++) tan[v * 4 + c] = g.tangent[v * 3 + c]; tan[v * 4 + 3] = 1; }
  const geo = new THREE.BufferGeometry(), at = (k: string, a: Float32Array | Uint16Array, s: number) => geo.setAttribute(k, new THREE.BufferAttribute(a, s));
  at('position', g.position, 3); at('normal', g.normal, 3); at('uv', g.uv, 2); at('tangent', tan, 4); at('hA', g.hA, 4); at('skinIndex', sj, 4); at('skinWeight', sw, 4);
  geo.setIndex(new THREE.BufferAttribute(n < 65536 ? Uint16Array.from(g.index) : g.index, 1)); geo.computeBoundingSphere();
  const m = new THREE.SkinnedMesh(geo, groomMaterial()); m.bind(o.skeleton, o.bindMatrix); m.name = 'hairGroom'; m.frustumCulled = false; m.castShadow = true; m.receiveShadow = true;
  const look: HairLook = { color: lin(sheet.color), greyColor: lin(sheet.greyColor ?? '#b4b0aa'), look: new THREE.Vector4(sheet.grey ?? 0, sheet.shine ?? st.shine, st.coil, 0) };
  m.userData.hair = look;
  return m;
}
