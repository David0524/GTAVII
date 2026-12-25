/**
 * Shared one-off car materials (share tiers): decals, plates, the horn badge, bullet holes and the contact shadow
 * were one material per car, so every new car cost node builds for them (PERF Low car-enter: ~6 of 19 setups).
 * Here each is one material for all cars; the texture (and the few numbers) a mesh draws with is its own, read per
 * drawn object: a texture node's value is set per render object, and three gives every render object its own
 * texture binding (objectGroup), so cars never see each other's lettering.
 */
import { shadeInHaze } from '../../render/additive';
import * as THREE from 'three/webgpu';
import { texture, uniform, vec4, float, color } from 'three/tsl';

type N = any; // eslint-disable-line @typescript-eslint/no-explicit-any

const texOf = new WeakMap<THREE.Object3D, THREE.Texture>();
const alias = new WeakMap<THREE.Object3D, THREE.Object3D>();
const src = (o: THREE.Object3D) => alias.get(o) ?? o;
/** `copy` (a clone: LOD1's decals) draws with whatever `original` is bound to, now and later. */
export function linkObj(copy: THREE.Object3D, original: THREE.Object3D) { alias.set(copy, src(original)); }
/** The texture `o` draws with (not in userData: Object3D.clone JSON-copies userData). */
export function bindTex(o: THREE.Object3D, t: THREE.Texture) { texOf.set(o, t); }
/** The texture bound to `o`, and whether `o` is a copy that draws with another mesh's (linkObj). */
export const boundTex = (o: THREE.Object3D) => texOf.get(o);
export const isLinked = (o: THREE.Object3D) => alias.has(o);
/** Per-object numbers (emissive level, opacity) live in userData, which clone copies (plain numbers). */
export function bindNum(o: THREE.Object3D, key: 'objEmis' | 'objOpacity', v: number) { o.userData[key] = v; }

let blank: THREE.DataTexture | null = null;
function fallback() {
  if (!blank) {
    blank = new THREE.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1);
    blank.colorSpace = THREE.SRGBColorSpace; blank.needsUpdate = true;
  }
  return blank;
}
/** A texture node that samples the drawn object's own bound texture (bindTex). */
export function objTextureNode(): N { return objTexture(); }
function objTexture(): N {
  const fb = fallback();
  return texture(fb).onObjectUpdate(({ object }: { object?: THREE.Object3D | null }) => (object && texOf.get(src(object))) ?? fb);
}
const objNum = (key: 'objEmis' | 'objOpacity', d: number): N =>
  uniform(d).onObjectUpdate(({ object }: { object?: THREE.Object3D | null }) => (object ? (src(object).userData[key] as number | undefined) : undefined) ?? d);

const made = new Map<string, THREE.Material>();
function once<T extends THREE.Material>(key: string, f: () => T): T {
  let m = made.get(key) as T | undefined;
  if (!m) { m = f(); m.name = `veh-shared-${key}`; m.userData.pinBuilds = true; made.set(key, m); }
  return m;
}

/** Decal lettering: `emissive` decals (lit signs) are opaque and glow by the mesh's objEmis; the rest blend. */
export function sharedDecalMaterial(emissive: boolean) {
  return once(emissive ? 'decal-lit' : 'decal', () => {
    const m = new THREE.MeshStandardNodeMaterial({ transparent: !emissive, roughness: emissive ? 0.5 : 0.4, metalness: 0, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, depthWrite: emissive });
    const t = objTexture();
    m.colorNode = t;
    if (emissive) m.emissiveNode = t.rgb.mul(objNum('objEmis', 0));
    return m;
  });
}
export function sharedPlateMaterial() {
  return once('plate', () => {
    const m = new THREE.MeshStandardNodeMaterial({ roughness: 0.45, metalness: 0.2, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
    m.colorNode = objTexture();
    return m;
  });
}
export function sharedBadgeMaterial() {
  return once('badge', () => {
    const m = new THREE.MeshStandardNodeMaterial({ roughness: 0.35, metalness: 0.3, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
    m.colorNode = objTexture();
    return m;
  });
}
export function sharedHolesMaterial() {
  return once('holes', () => new THREE.MeshBasicNodeMaterial({ color: 0x0c0a09, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 }));
}
/** The baked contact shadow: black, alpha from the mesh's own bake times its objOpacity (lift, roll). */
export function sharedShadowMaterial() {
  return once('shadow', () => {
    const m = shadeInHaze(new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, fog: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 }));
    m.colorNode = vec4(0, 0, 0, objTexture().a);
    m.opacityNode = float(objNum('objOpacity', 1));
    return m;
  });
}
/** A police beacon's red dome: glows by the mesh's objEmis (the flash). */
export function sharedBeaconMaterial() {
  return once('beacon', () => {
    const m = new THREE.MeshStandardNodeMaterial({ color: 0x8a0e0a, roughness: 0.2 });
    m.emissiveNode = color(0xff2010).mul(objNum('objEmis', 0.1));
    return m;
  });
}
/** Every shared material, for warm-ups that want their programs built up front. */
export function sharedOneOffMaterials(): THREE.Material[] {
  return [sharedDecalMaterial(false), sharedDecalMaterial(true), sharedPlateMaterial(), sharedBadgeMaterial(), sharedHolesMaterial(), sharedShadowMaterial(), sharedBeaconMaterial()];
}
