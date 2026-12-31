/**
 * A 1974 haircut (public/characters/hair/<cut>.bin, tools/faces/build-grooms.ts) on an ICT head: every point of every lock lies at
 * its own offset from a scalp point, so the cut takes the head's shape and the hairline stays where it was drawn. One draw; the
 * locks come shuffled, so the first n of them are a thinner version of the same cut (`share`: 1 close up, less farther off).
 */
import { halfTexture } from '../heads/rocketbox';
import { own, type Look } from '../render/perObject';
import * as THREE from 'three/webgpu';
import { attribute, float, mix, smoothstep, texture, uniform, uv, vec3, vec4, floor, cameraViewMatrix, modelWorldMatrix, fract, sin } from 'three/tsl';
import { readContainer } from '../format';
import { HairNodeMaterial } from '../render/hairLighting';
import type { HeadAsset } from '../heads/rocketbox';
import { linkOf, type Shapes } from './FaceRig';
import { JOINT_INDEX as JI } from '../rig';

export interface Groom { name: string; cards: number; scale: number; cap: number; seg: Uint8Array; col: Uint8Array; wt: Uint8Array; on: Uint16Array; o: Int16Array; n: Int8Array; w: Uint8Array }
const cuts = new Map<string, Promise<Groom>>(), ready = new Map<string, Groom>();
let sheet: THREE.Texture | null = null;
export const readyGroom = (id: string) => ready.get(id) ?? null;
let half = false; /** Low: the sheet at half size */ export const setGroomHalf = (on: boolean) => { half = on; };
export function loadGroom(base: string, id: string): Promise<Groom> {
  let p = cuts.get(id); if (p) return p;
  p = (async () => {
    if (!sheet) { sheet = half ? await halfTexture(`${base}hair_groom.png`) : await new THREE.TextureLoader().loadAsync(`${base}hair_groom.png`); sheet.colorSpace = THREE.NoColorSpace; sheet.anisotropy = 8; sheet.generateMipmaps = true; sheet.wrapS = sheet.wrapT = THREE.ClampToEdgeWrapping; sheet.name = 'hair:groom'; }
    const c = readContainer(await (await fetch(`${base}hair/${id}.bin`)).arrayBuffer()), B = (k: string) => c.blobs.get(k) as any;
    const g: Groom = { ...c.meta, seg: B('seg'), col: B('col'), wt: B('wt'), on: B('on'), o: B('o'), n: B('n'), w: B('w') }; ready.set(id, g); return g;
  })().catch((e) => { cuts.delete(id); throw e; });
  cuts.set(id, p); return p;
}
/** several growths as one (brows with a moustache): one draw */
export function joinGrooms(l: Groom[]): Groom {
  if (l.length === 1) return l[0]; const scale = Math.max(...l.map((g) => g.scale)), cat = <T extends Uint8Array | Uint16Array | Int8Array | Int16Array>(k: (g: Groom) => T): T => { const a = l.map(k), r = new (a[0].constructor as any)(a.reduce((s, x) => s + x.length, 0)); let o = 0; for (const x of a) { r.set(x, o); o += x.length; } return r; };
  return { name: l.map((g) => g.name).join('+'), cards: l.reduce((s, g) => s + g.cards, 0), scale, cap: l[0].cap, seg: cat((g) => g.seg), col: cat((g) => g.col), wt: cat((g) => g.wt), on: cat((g) => g.on), o: cat((g) => Int16Array.from(g.o, (x) => Math.round((x * g.scale) / scale))), n: cat((g) => g.n), w: cat((g) => g.w) };
}
const lin = (h: string) => [1, 3, 5].map((i) => { const c = parseInt(h.slice(i, i + 2), 16) / 255; return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; });
/** hair never reflects less than about this (black hair is a very dark brown), nor a white sheet's 0.85 */
const natural = (c: number[]) => c.map((x, i) => Math.min(0.5, Math.max([0.0085, 0.0065, 0.0055][i], x)));
export interface GroomLook { colour: string; grey: number; gloss?: number; curly?: number; /** no hair here (a scar): [x, half width, slant] on the shared head, metres */ gap?: [number, number, number] }
const lookOf = (k: GroomLook): Look => ({ hair: new THREE.Vector3(...(natural(lin(k.colour)) as [number, number, number])), grey: k.grey, rough: 0.34 + 0.3 * (k.curly ?? 0), spec: 0.55 + 0.6 * (k.gloss ?? 0) });
let shared: HairNodeMaterial | null = null;
/** one for everybody's grown hair: colour, grey, gloss and curl come from the mesh (userData.look) */
export const groomKind = () => (sheet ? material() : null); // (the warm-up's: its graph is built round the sheet, so not before that is in)
function material() {
  if (shared) return shared;
  const m = new HairNodeMaterial({ side: THREE.DoubleSide }), t = texture(sheet!, uv()), a = attribute('gm', 'vec4'); // gm: along the lock, over the scalp, the lock's own number, hairline weight
  const c = own('hair', new THREE.Vector3(0.05, 0.035, 0.025)), g = uniform(new THREE.Vector3(0.36, 0.35, 0.335)), grey = own('grey', 0);
  // grey comes hair by hair: a share of the strands is white, the rest keep their colour
  const pick = fract(sin(a.z.mul(91.7).add(floor(uv().x.mul(8 * 26)).mul(12.9))).mul(437.5)), isGrey = smoothstep(grey.add(0.03), grey.sub(0.03), pick).mul(grey.mul(25).min(1));
  const tone = mix(float(0.62), float(1.3), t.r).mul(mix(float(0.88), float(1.12), a.z)).mul(mix(float(0.7), float(1), t.g)), root = mix(float(0.5), float(1), smoothstep(0, 0.3, a.x)), deep = mix(float(0.45), float(1), smoothstep(0.0, 0.55, a.y));
  m.colorNode = vec4(mix(c, mix(c, g, grey.mul(0.6).add(0.4)), isGrey).mul(tone).mul(root.max(0.35)).mul(deep), 1);
  const side = float(1).sub(attribute('tangent', 'vec4').w.abs()); // (a card shows part of a painted lock, so its strands keep a hair's width; its cut sides are thinned strand by strand)
  m.opacityNode = t.a.mul(smoothstep(0, 0.04, a.x).mul(0.4).add(0.6)).mul(smoothstep(0, 0.4, side.add(t.r.sub(0.5).mul(0.5)))); m.alphaToCoverage = true;
  // (an alphaTest beside alphaToCoverage makes three turn all alpha just over the test solid: hairs came out as hard black chips. Found by the hair chat)
  m.alphaTest = 0; (m as any).maskNode = (m.opacityNode as any).greaterThan(0.02); (m as any).maskShadowNode = (m.opacityNode as any).greaterThan(0.4);
  m.hairWeightNode = float(1); m.hairTangentNode = cameraViewMatrix.mul(modelWorldMatrix).mul(vec4(attribute('tangent', 'vec4').xyz, 0)).xyz.normalize();
  m.hairDepthNode = float(1).sub(a.y).mul(0.7); m.hairDensityNode = float(1); m.hairRoughnessNode = own('rough', 0.34); m.hairSpecularNode = own('spec', 0.55).mul(mix(float(0.6), float(1.3), t.r)); m.hairShiftNode = float(0.035).add(t.r.sub(0.5).mul(0.12));
  m.roughness = 0.7; m.metalness = 0; void vec3; return (shared = m);
}
/** headPos: the head as it was fitted to this body (before its face moves), lift included */
export function groomMesh(g: Groom, S: Shapes, h: HeadAsset, headPos: ArrayLike<number>, scale: number, look: GroomLook, skeleton: THREE.Skeleton, bind: THREE.Matrix4, share = 1): THREE.SkinnedMesh {
  const L = linkOf(h, S), k = g.scale * scale, cards = Math.max(1, Math.round(g.cards * share)); let np = 0; for (let c = 0; c < cards; c++) np += g.seg[c];
  // where this head has no such vertex (cut away under the neck): the neutral head laid eye to eye
  const lm = h.meta.landmarks; let e0 = 0; void lm; const eye = [0, 0, 0], eb = [0, 0, 0]; for (let q = 21451; q < 24591; q++) { const v = L.first[q]; if (v < 0) continue; for (let i = 0; i < 3; i++) { eye[i] += headPos[v * 3 + i]; eb[i] += S.base[q * 3 + i]; } e0++; }
  const browY = eb[1] / e0 + 0.02;
  const P = new Float32Array(np * 6), N = new Float32Array(np * 6), U = new Float32Array(np * 4), M = new Float32Array(np * 8), T = new Float32Array(np * 8), I: number[] = [], pt = new Float32Array(48), thin = g.seg[0] <= 5 ? 1 : Math.min(1.7, 1 / Math.sqrt(share)); let i = 0, v = 0;
  for (let c = 0; c < cards; c++) {
    if (look.gap && Math.abs(S.base[g.on[i] * 3] - look.gap[0] - (S.base[g.on[i] * 3 + 1] - browY) * look.gap[2]) < look.gap[1]) { i += g.seg[c]; continue; }
    const n = g.seg[c], r = ((c * 0.61803) % 1), ua = 0.06 + 0.46 * ((c * 0.7548) % 1), u0 = (g.col[c] + ua) / 8, u1 = (g.col[c] + ua + 0.42) / 8, flip = r > 0.5;
    for (let j = 0; j < n; j++) { const q = g.on[i + j], hv = L.first[q]; for (let a = 0; a < 3; a++) pt[j * 3 + a] = (hv >= 0 ? headPos[hv * 3 + a] : (S.base[q * 3 + a] - eb[a] / e0) * scale + eye[a] / e0) + g.o[(i + j) * 3 + a] * k; }
    for (let j = 0; j < n; j++) {
      const a = Math.max(0, j - 1) * 3, b = Math.min(n - 1, j + 1) * 3; let tx = pt[b] - pt[a], ty = pt[b + 1] - pt[a + 1], tz = pt[b + 2] - pt[a + 2]; const tl = Math.hypot(tx, ty, tz) || 1; tx /= tl; ty /= tl; tz /= tl;
      const nx = g.n[(i + j) * 3] / 127, ny = g.n[(i + j) * 3 + 1] / 127, nzz = g.n[(i + j) * 3 + 2] / 127, tw = (r - 0.5) * 0.9, x = ty * nzz - tz * ny, y = tz * nx - tx * nzz, z = tx * ny - ty * nx, xl = Math.hypot(x, y, z) || 1, w = (g.w[i + j] / 1e4) * scale * 0.5 * thin;
      const ox = (x / xl) * Math.cos(tw) + nx * Math.sin(tw), oy = (y / xl) * Math.cos(tw) + ny * Math.sin(tw), oz = (z / xl) * Math.cos(tw) + nzz * Math.sin(tw), t = j / (n - 1), o = g.o, over = Math.min(1, Math.hypot(o[(i + j) * 3], o[(i + j) * 3 + 1], o[(i + j) * 3 + 2]) * g.scale / 0.012);
      for (const s of [-1, 1]) { P.set([pt[j * 3] + ox * w * s, pt[j * 3 + 1] + oy * w * s, pt[j * 3 + 2] + oz * w * s], v * 3); const e = 0.35 * s, m = [nx + ox * e, ny + oy * e, nzz + oz * e], ml = Math.hypot(m[0], m[1], m[2]) || 1; N.set([m[0] / ml, m[1] / ml, m[2] / ml], v * 3); U.set([(s < 0) !== flip ? u0 : u1, 1 - (0.01 + 0.97 * t)], v * 2); M.set([t, over, r, g.wt[c] / 255], v * 4); T.set([tx, ty, tz, s], v * 4); v++; }
      if (j) I.push(v - 4, v - 3, v - 2, v - 2, v - 3, v - 1);
    }
    i += n;
  }
  const geo = new THREE.BufferGeometry(), set = (k2: string, a: Float32Array, z: number) => geo.setAttribute(k2, new THREE.BufferAttribute(a, z)); set('position', P, 3); set('normal', N, 3); set('uv', U, 2); set('gm', M, 4); set('tangent', T, 4);
  const si = new Uint16Array(np * 8), sw = new Float32Array(np * 8); for (let q = 0; q < v; q++) { si[q * 4] = JI.Head; sw[q * 4] = 1; } geo.setAttribute('skinIndex', new THREE.BufferAttribute(si, 4)); set('skinWeight', sw, 4);
  geo.setIndex(new THREE.BufferAttribute(v < 65536 ? Uint16Array.from(I) : Uint32Array.from(I), 1)); geo.computeBoundingSphere();
  const m = new THREE.SkinnedMesh(geo, material()); m.userData.look = lookOf(look); m.bind(skeleton, bind); m.frustumCulled = false; m.castShadow = m.receiveShadow = true; m.name = 'groom'; return m;
}
