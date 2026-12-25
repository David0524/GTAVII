/**
 * Street lighting (TIME.md lighting groups; streetlight pass 2026-12-03). Poles are placed along the real centrelines:
 * davit mast arms with cobra-head fixtures.
 *
 * 1974 mix: mercury vapour (blue-green white) on most streets. Some avenues were already converted to high-pressure
 * sodium, chosen per avenue so a whole avenue reads one colour, as a conversion contract would leave it.
 *
 * Light: real lights are too costly at 2,000+ fixtures. Each fixture is a lamp in the lamp field (src/world/lampField.ts):
 * world materials sum the four nearest per fragment with a cobra-head distribution, so the street, curbs, facades and
 * furniture are lit as surfaces, not covered by an additive disc. What's visible here is the fixture itself:
 *   - an emissive refractor bowl under the housing;
 *   - a camera-facing glare billboard (bloom does the rest).
 * Three draw calls. Fixtures switch on in a wave at dusk (per-fixture jitter, shared with the field).
 */
import * as THREE from 'three/webgpu';
import { attribute, cameraProjectionMatrix, cameraViewMatrix, exp, float, length, positionGeometry, smoothstep, uv, vec2, vec4, vec3, max, clamp } from 'three/tsl';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import type { StreetRec } from '../ui/Minimap';
import { heightAt, CURB_HEIGHT } from '../shared/terrain';
import { inModelled } from '../shared/geo';
import type { Lamp } from './lampField';
import { MERCURY_RGB, SODIUM_RGB, lampUniforms } from '../render/lampLight';
import { SHADOW_ONLY_LAYER } from '../render/warmup';
import { frameUniform } from '../render/frameUniform';

export const streetLightUniforms = { lightsOn: frameUniform(0) };

const AVENUE = /Avenue|Broadway|^(East|West) (14|23|34|42)(st|nd|rd|th) Street/;
/** share of the avenues already converted to sodium by 1974 (whole avenues, by name) */
const SODIUM_SHARE = 0.35;
/** the bowl's height above the pole base, and its reach out over the road */
const HEAD_Y = 8.38, HEAD_OUT = 2.45;

function strHash(t: string) { let h = 2166136261; for (let i = 0; i < t.length; i++) h = Math.imul(h ^ t.charCodeAt(i), 16777619); return (h >>> 0) / 4294967296; }
function jitterOf(i: number) { let x = Math.imul(i ^ 0x9e3779b9, 0x85ebca6b); x ^= x >>> 13; x = Math.imul(x, 0xc2b2ae35); x ^= x >>> 16; return (x >>> 0) / 4294967296; }

export interface StreetLightPole { x: number; y: number; z: number; yaw: number; sodium: boolean }

/** pole positions along the centrelines (pure; also the lamp field's source) */
export function placeStreetLights(streets: StreetRec[]): StreetLightPole[] {
  const pts: StreetLightPole[] = [];
  for (const s of streets) {
    if (!s.n || (s as StreetRec & { g?: number }).g) continue; // no lamps on the viaduct or in tunnels (Park Ave bug)
    const avenue = AVENUE.test(s.n);
    const sodium = avenue && strHash(s.n) < SODIUM_SHARE;
    const spacing = avenue ? 27 : 34, off = s.w / 2 + 0.55;
    let carry = spacing / 2, side = 1;
    for (let k = 2; k < s.p.length; k += 2) {
      const ax = s.p[k - 2], az = s.p[k - 1], bx = s.p[k], bz = s.p[k + 1];
      const dx = bx - ax, dz = bz - az, L = Math.hypot(dx, dz); if (L < 1) continue;
      const ux = dx / L, uz = dz / L, nx = -uz, nz = ux;
      for (let t = carry; t < L; t += spacing) {
        const x = ax + ux * t + nx * off * side, z = az + uz * t + nz * off * side;
        if (!inModelled(x, z)) { side = -side; continue; }
        // arm points back over the roadway
        pts.push({ x, y: heightAt(x, z) + CURB_HEIGHT, z, yaw: Math.atan2(nx * side, nz * side), sodium });
        side = -side;
        carry = t + spacing - L;
      }
      if (carry < 0) carry = spacing / 2;
    }
  }
  return pts;
}

/** the lamp field's lamps: head positions, arm direction, kind, switch-on jitter (index-aligned with the poles) */
export function lampsOf(poles: StreetLightPole[]): Lamp[] {
  return poles.map((p, i) => {
    const ax = -Math.sin(p.yaw), az = -Math.cos(p.yaw);
    return { x: p.x + ax * HEAD_OUT, y: p.y + HEAD_Y, z: p.z + az * HEAD_OUT, ax, az, kind: p.sodium ? 1 : 0, jitter: jitterOf(i) };
  });
}

/** pole, davit arm and cobra-head housing in the pole's frame (arm along −z) */
function fixtureGeometry() {
  const parts: THREE.BufferGeometry[] = [];
  const strip = (g: THREE.BufferGeometry) => { g.deleteAttribute('uv'); return g.index ? g.toNonIndexed() : g; };
  parts.push(new THREE.CylinderGeometry(0.075, 0.12, 8.1, 8).translate(0, 4.05, 0));    // octagonal tapered pole
  parts.push(new THREE.CylinderGeometry(0.15, 0.17, 0.5, 8).translate(0, 0.25, 0));    // base collar
  // davit: up and out in three straight pieces, ending at the housing's back
  const seg = (a: THREE.Vector3, b: THREE.Vector3, r: number) => {
    const d = b.clone().sub(a), g = new THREE.CylinderGeometry(r, r, d.length(), 6);
    g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.clone().normalize()));
    return g.translate((a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2);
  };
  const p0 = new THREE.Vector3(0, 8.0, 0), p1 = new THREE.Vector3(0, 8.45, -0.35), p2 = new THREE.Vector3(0, 8.62, -1.0), p3 = new THREE.Vector3(0, 8.58, -2.05);
  parts.push(seg(p0, p1, 0.06), seg(p1, p2, 0.055), seg(p2, p3, 0.05));
  // cobra head: a long flattened teardrop housing
  parts.push(new THREE.SphereGeometry(1, 14, 8).scale(0.2, 0.1, 0.44).translate(0, HEAD_Y + 0.14, -HEAD_OUT));
  return mergeGeometries(parts.map(strip));
}

const POLE_CELL = 200, POLE_DRAW_CELL = 1200;
/** cells within this distance of the camera cast pole shadows (?poleshadow=<m>, 0 = none) */
export let POLE_SHADOW_R = 200;
export function setPoleShadowRadius(r: number) { POLE_SHADOW_R = r; }
export type StreetLightsGroup = THREE.Group & { userData: { count: number; lamps: Lamp[]; poleCells: THREE.InstancedMesh[] } };
const _box = new THREE.Box3();
/** per frame: only pole cells near the camera cast (cheap: a box distance per cell) */
export function updateStreetLightShadows(g: StreetLightsGroup, cam: THREE.Vector3) {
  for (const c of g.userData.poleCells) {
    if (!c.boundingBox) continue;
    c.castShadow = POLE_SHADOW_R > 0 && _box.copy(c.boundingBox).distanceToPoint(cam) < POLE_SHADOW_R;
  }
}

export function buildStreetLights(streets: StreetRec[]): StreetLightsGroup {
  const pts = placeStreetLights(streets);
  const lamps = lampsOf(pts);
  const n = pts.length;
  const g = new THREE.Group() as StreetLightsGroup; g.name = 'streetLights';

  const poleMat = new THREE.MeshStandardMaterial({ color: 0x3a3f37, roughness: 0.62, metalness: 0.35 });
  // poles in POLE_CELL cells, each its own culled InstancedMesh (exteriors' wu_facade probe 2026-12-17: one city-wide
  // unculled mesh put every pole into every cascade, ~700k caster tris). Cells past POLE_SHADOW_R stop casting
  // (updateStreetLightShadows): a 0.2 m pole there is under a texel of the far cascades
  const poleGeo = fixtureGeometry();
  const cellPts = new Map<string, number[]>();
  pts.forEach((pt, i) => { const k = `${Math.floor(pt.x / POLE_CELL)},${Math.floor(pt.z / POLE_CELL)}`; let a = cellPts.get(k); if (!a) cellPts.set(k, a = []); a.push(i); });
  const poleCells: THREE.InstancedMesh[] = [], poleDraws: THREE.InstancedMesh[] = [];
  for (const idx of cellPts.values()) {
    const c = new THREE.InstancedMesh(poleGeo, poleMat, idx.length);
    c.name = 'streetLights:pole-shadows'; c.userData.idx = idx; c.castShadow = true; c.layers.set(SHADOW_ONLY_LAYER);
    poleCells.push(c);
  }
  // the picture draws them in far bigger cells: drawn per shadow cell they were 81 main-pass draws up the avenue (PERF 5c1504a4)
  const drawPts = new Map<string, number[]>();
  pts.forEach((pt, i) => { const k = `${Math.floor(pt.x / POLE_DRAW_CELL)},${Math.floor(pt.z / POLE_DRAW_CELL)}`; let a = drawPts.get(k); if (!a) drawPts.set(k, a = []); a.push(i); });
  for (const idx of drawPts.values()) {
    const c = new THREE.InstancedMesh(poleGeo, poleMat, idx.length);
    c.name = 'streetLights:poles'; c.userData.idx = idx; c.castShadow = false;
    poleDraws.push(c);
  }

  // the refractor bowl: a prismatic glass dome hanging under the housing, glowing when lit (bright enough to bloom)
  const bowlGeo = new THREE.SphereGeometry(1, 14, 6, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2).scale(0.165, 0.11, 0.36).translate(0, HEAD_Y + 0.1, -HEAD_OUT);
  const lampColor = attribute('lampColor', 'vec3'), jit = attribute('lampJitter', 'float');
  const on = smoothstep(jit.mul(0.35), jit.mul(0.35).add(0.08), streetLightUniforms.lightsOn);
  const bowlMat = new THREE.MeshStandardNodeMaterial({ color: 0x8a8f8c, roughness: 0.25, metalness: 0 });
  bowlMat.emissiveNode = vec3(lampColor).mul(on).mul(14.0);
  const bowls = new THREE.InstancedMesh(bowlGeo, bowlMat, n);

  // glare: a camera-facing quad at the bowl, a tight core and a soft wide halo; grows a little with distance so far
  // lamps still read as points of light down the avenue
  const glareGeo = new THREE.PlaneGeometry(1, 1);
  const gPos = attribute('glarePos', 'vec3');
  const glareMat = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending });
  const view = cameraViewMatrix.mul(vec4(gPos, 1));
  const dist = max(view.z.negate(), 0.1);
  const size = float(1.6).add(dist.mul(0.012));
  glareMat.vertexNode = cameraProjectionMatrix.mul(vec4(view.xy.add(positionGeometry.xy.mul(size)), view.z.add(0.5), 1));
  const r = length(uv().sub(vec2(0.5, 0.5))).mul(2);
  const glow = exp(r.mul(r).mul(-28)).add(exp(r.mul(r).mul(-5)).mul(0.22)).mul(clamp(float(1).sub(r), 0, 1));
  glareMat.colorNode = vec3(lampColor).mul(glow).mul(on).mul(1.6);
  const glare = new THREE.InstancedMesh(glareGeo, glareMat, n);

  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), one = new THREE.Vector3(1, 1, 1), p = new THREE.Vector3();
  const colors = new Float32Array(n * 3), jitters = new Float32Array(n), gp = new Float32Array(n * 3);
  pts.forEach((pt, i) => {
    q.setFromAxisAngle(up, pt.yaw); p.set(pt.x, pt.y, pt.z);
    m.compose(p, q, one);
    bowls.setMatrixAt(i, m); glare.setMatrixAt(i, m);
    const c = pt.sodium ? SODIUM_RGB : MERCURY_RGB; colors.set([c.r, c.g, c.b], i * 3);
    jitters[i] = lamps[i].jitter;
    gp.set([lamps[i].x, lamps[i].y + 0.02, lamps[i].z], i * 3);
  });
  for (const mesh of [bowls, glare]) {
    mesh.geometry.setAttribute('lampColor', new THREE.InstancedBufferAttribute(colors, 3));
    mesh.geometry.setAttribute('lampJitter', new THREE.InstancedBufferAttribute(jitters, 1));
  }
  glare.geometry.setAttribute('glarePos', new THREE.InstancedBufferAttribute(gp, 3));
  for (const mesh of [bowls, glare]) { mesh.instanceMatrix.needsUpdate = true; mesh.computeBoundingSphere(); mesh.frustumCulled = false; }
  for (const c of [...poleCells, ...poleDraws]) {
    (c.userData.idx as number[]).forEach((i, j) => { const pt = pts[i]; q.setFromAxisAngle(up, pt.yaw); p.set(pt.x, pt.y, pt.z); c.setMatrixAt(j, m.compose(p, q, one)); });
    c.instanceMatrix.needsUpdate = true; c.computeBoundingSphere(); c.computeBoundingBox();
  }
  glare.renderOrder = 3;
  g.add(...poleCells, ...poleDraws, bowls, glare);
  g.userData.count = n;
  g.userData.poleCells = poleCells;
  g.userData.lamps = lamps;
  /** heads and glare of these lamps take their jitter from `lamps` again (PowerGrid) */
  g.userData.jitters = (ids: readonly number[]) => { for (const i of ids) if (i < n) jitters[i] = lamps[i].jitter; for (const mesh of [bowls, glare]) mesh.geometry.attributes.lampJitter.needsUpdate = true; };
  return g;
}

/** the street lights and the lamp field share one switch */
export function setStreetLightsOn(v: number) { streetLightUniforms.lightsOn.value = v; lampUniforms.on.value = v; }
