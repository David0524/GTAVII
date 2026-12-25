/**
 * Rain on the park (vegetation stream, 2026-12-24): how wet it is, and what water does to leaves, bark, turf and paving.
 * Only ever darker and shinier, never tinted; dry costs one multiply by 1.
 *
 * Works alone: without a source it follows worldClock.weather with the street's own timing (soaked in ~90 s, dry in ~15 min).
 * The weather stream connects its exact state and its reflective floor in one place, before the park loads:
 *   setWetSource(() => ({ wet: weather.wet, rain: weather.rain }));   setWetFloor(wetFloor);  // src/render/wetSurfaces.ts
 * ?vegwet=0..1 holds a wetness (with rain, for boards).
 */
import * as THREE from 'three/webgpu';
import { Fn, If, float, vec3, mix, smoothstep, mx_noise_float, positionWorld, dot, pow, max, positionView, normalize, abs, attribute, sin, fract, positionLocal, cameraPosition, uv, varying, cameraViewMatrix, vec4 } from 'three/tsl';
import { frameUniform } from '../render/frameUniform';
import { worldClock } from '../world/Clock';
import { heightAt, CURB_HEIGHT } from '../shared/terrain';
import { vegUniforms } from './TreeKit';
import type { QualityName } from '../render/textureTiers';

/* eslint-disable @typescript-eslint/no-explicit-any */
export const vegWet = { wet: frameUniform(0), rain: frameUniform(0) };
let source: (() => { wet: number; rain: number }) | null = null;
export const setWetSource = (fn: typeof source) => { source = fn; };
/** `film` 0..1: where the shiny film lies thin (soil, block tops); `pool` 0..1: standing water, a true mirror (nodes, both optional) */
export interface FloorWet { drink: number; gloss: number; mirror?: number; film?: any; pool?: any }
type Floor = (m: any, o: FloorWet) => unknown;
let floor: Floor | null = null;
export const setWetFloor = (fn: Floor | null) => { floor = fn; };
const held = typeof location !== 'undefined' ? new URLSearchParams(location.search).get('vegwet') : null;
let booted = false;
export function updateWet(dt: number) {
  const w = vegWet.wet as unknown as { value: number }, r = vegWet.rain as unknown as { value: number };
  if (held !== null) { w.value = Number(held); r.value = Number(held) > 0 ? 0.7 : 0; return; }
  if (source) { const s = source(); w.value = s.wet; r.value = s.rain; return; }
  const on = worldClock.weather === 'rain';
  if (!booted) { booted = true; w.value = on ? 1 : 0; r.value = on ? 0.7 : 0; return; } // a game or save that starts in the rain starts wet
  r.value += ((on ? 0.7 : 0) - r.value) * Math.min(1, dt / 5); w.value = on ? Math.min(1, w.value + dt / 90) : Math.max(0, w.value - dt / 900);
}

const k = () => smoothstep(0, 0.6, vegWet.wet as any) as any;
/** colour factor: 1 dry, `drink` soaked */
export const soak = (drink: number, amount: any = float(1)): any => mix(float(1), float(drink), k().mul(amount));
/** bark: rain runs down the furrows, so it wets in upright streaks. Returns the wet share 0..1 */
export const barkWet = (): any => k().mul(smoothstep(-0.5, 0.3, mx_noise_float(vec3(positionWorld.x.mul(7), positionWorld.y.mul(0.7), positionWorld.z.mul(7)))).mul(0.5).add(0.5));
/** a film of water mirrors the sky (Lambert has no shine of its own): add to emissive. n: the blade's own face, view space.
 *  dry: the share a dry leaf's own waxy skin keeps (planes and elms are glossy above). Water's Fresnel (2% face on), and only where the mirrored ray goes up: seen from below, a leaf mirrors other leaves */
export const leafShine = (n: any, dry = 0): any => {
  // (max: a face-on normal can come out a hair over 1 long, and a negative base is not a number: black specks in the crowns)
  const v = normalize(positionView), up = cameraViewMatrix.mul(vec4(0, 1, 0, 0)).xyz, f = pow(float(1).sub(abs(dot(n, v))).max(0), 5).mul(0.16).add(0.02);
  const r = v.sub(n.mul(dot(n, v).mul(2)));
  return (vegUniforms.skyColor as any).mul(f.mul(smoothstep(0.1, 0.8, dot(r, up))).mul(dry ? k().max(dry) : k()).mul(0.32));
};
/** Standing water where the ground lies low, 0..1. `relief`: a function (run only while wet) giving the ground's height, about -0.5..0.5
 *  with most of it within 0.2 of 0; the waterline climbs with the wetness and falls slowly after the rain, so the deepest hollows dry last */
export const pools = (relief: () => any): any => Fn(() => {
  const w: any = float(0).toVar();
  If((vegWet.wet as any).greaterThan(0.25), () => { w.assign(smoothstep(-0.012, 0.022, float(-0.42).add((vegWet.wet as any).mul(0.23)).sub(relief()))); });
  return w;
})();
/** paving and turf underfoot. Call before a fill that is built from colorNode */
export function wetGround(m: any, o: FloorWet) {
  if (floor) { floor(m, o); return; }
  const patchy = k().mul(mx_noise_float(vec3(positionWorld.x.mul(0.9), 2.2, positionWorld.z.mul(0.9))).mul(0.25).add(0.9)).min(1);
  m.colorNode = vec3(m.colorNode.rgb ?? m.colorNode).mul(mix(float(1), float(o.drink), patchy));
  if (o.gloss && m.roughnessNode) m.roughnessNode = max(float(m.roughnessNode).sub(patchy.mul(o.gloss)), 0.12);
  if (o.pool && m.roughnessNode) m.roughnessNode = mix(m.roughnessNode, float(0.06), o.pool);
}

/** Drops falling off the crowns: in rain, and for as long after as the leaves are soaked. One draw, only while wet. */
export class Drips {
  readonly mesh: THREE.Mesh; private n: number; private a: THREE.InstancedBufferAttribute; private t = 0;
  constructor(quality: QualityName) {
    this.n = { ultra: 420, high: 320, medium: 200, low: 90 }[quality];
    const g = new THREE.InstancedBufferGeometry(), q = new THREE.PlaneGeometry(1, 1); g.setIndex(q.index); g.setAttribute('position', q.attributes.position); g.setAttribute('uv', q.attributes.uv);
    this.a = new THREE.InstancedBufferAttribute(new Float32Array(this.n * 4), 4); g.setAttribute('iDrip', this.a); g.instanceCount = 0;
    const m = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide }), d = attribute('iDrip', 'vec4') as any;
    // x, z, ground, height it leaves the leaf. A drop hangs, then falls; its own clock comes from where it stands
    const seed = fract(d.x.mul(12.989).add(d.y.mul(78.233))), clock = fract((vegUniforms.time as any).mul(seed.mul(0.25).add(0.3)).add(seed.mul(17))), fall = clock.sub(0.45).max(0).div(0.55);
    const y = d.z.add(d.w.mul(float(1).sub(fall.mul(fall)))), speed = fall.mul(0.13).add(0.012);
    const right = normalize(vec3(cameraPosition.z.sub(d.y), 0, d.x.sub(cameraPosition.x)));
    m.positionNode = vec3(d.x, y, d.y).add(right.mul(positionLocal.x.mul(0.006))).add(vec3(0, positionLocal.y.mul(speed), 0));
    m.colorNode = (vegUniforms.skyColor as any).mul(0.8);
    m.opacityNode = varying(smoothstep(0.02, 0.4, vegWet.wet as any).mul(smoothstep(22, 9, positionWorld.sub(cameraPosition).length()))).mul(sin(uv().y.mul(Math.PI))).mul(0.5);
    this.mesh = new THREE.Mesh(g, m); this.mesh.name = 'vegetation:drips'; this.mesh.frustumCulled = false; this.mesh.visible = false; this.mesh.renderOrder = 3;
  }
  update(dt: number, cam: THREE.Vector3, trees: { x: number; z: number; y: number; s: number; cr: number; dead: boolean }[]) {
    if ((vegWet.wet as unknown as { value: number }).value < 0.02) { this.mesh.visible = false; return; }
    if ((this.t -= dt) > 0) return; this.t = 1;
    const near = trees.filter((t) => !t.dead && Math.hypot(t.x - cam.x, t.z - cam.z) < 18 + t.cr); let n = 0;
    // fixed places under each crown, so a refill does not make drops jump
    const each = near.length ? Math.ceil(this.n / near.length) : 0;
    for (const t of near) for (let i = 0; i < each && n < this.n; i++) {
      const u = Math.abs(Math.sin((i + 1) * 12.9898 + t.x * 3.1) * 43758.5453) % 1, v = Math.abs(Math.sin((i + 1) * 78.233 + t.z * 1.7) * 12543.853) % 1, r = Math.sqrt(u) * t.cr, x = t.x + Math.cos(v * 6.283) * r, z = t.z + Math.sin(v * 6.283) * r;
      this.a.setXYZW(n++, x, z, heightAt(x, z) + CURB_HEIGHT, 4.5 + 3 * v);
    }
    (this.mesh.geometry as THREE.InstancedBufferGeometry).instanceCount = n; this.a.needsUpdate = true; this.mesh.visible = n > 0;
  }
}
