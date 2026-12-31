/**
 * Street lighting (TIME.md lighting groups; streetlight pass 2026-12-03). Poles are placed along the real centrelines:
 * davit mast arms with cobra-head fixtures.
 *
 * Summer 1974: mercury vapour (blue-green white) everywhere but Sixth Avenue, whose own lamps are high-pressure sodium (probable;
 * docs/research/buildings/NIGHT_WHITES.md, decided by oversight Dec 30). Herald and Greeley Square, W 32nd to W 35th, stay mercury.
 *
 * Light: real lights are too costly at 2,000+ fixtures. Each fixture is a lamp in the lamp field (src/world/lampField.ts):
 * world materials sum the four nearest per fragment with a cobra-head distribution, so the street, curbs, facades and
 * furniture are lit as surfaces, not covered by an additive disc. What's visible here is the fixture itself:
 *   - an emissive refractor bowl under the housing;
 *   - a camera-facing glare billboard (bloom does the rest).
 * The poles are streets/poleKit's lamp in three distance steps (streets/poleSet): at most three draws and one shadow
 * caster, plus one draw each for the bowls and the glare. Fixtures switch on in a wave at dusk (per-fixture jitter, shared with the field).
 */
import { squareBulbs, squareLampsOwn } from './streets/squareLamp';
import * as THREE from 'three/webgpu';
import { attribute, cameraProjectionMatrix, cameraViewMatrix, exp, float, length, positionGeometry, smoothstep, uv, vec2, vec4, vec3, max, clamp } from 'three/tsl';
import type { StreetRec } from '../ui/Minimap';
import { heightAt, CURB_HEIGHT } from '../shared/terrain';
import { inModelled } from '../shared/geo';
import type { Lamp } from './lampField';
import { MERCURY_RGB, SODIUM_RGB, lampUniforms } from '../render/lampLight';
import { additiveLight } from '../render/additive';
import { buildLampPole, HEAD_OUT, HEAD_Y } from './streets/poleKit';
import { PoleSet, poleMatrices } from './streets/poleSet';
import { FIELDS } from './streets/roadFields';
import { islandDistance } from './streets/islands';
import { inNorth } from './streets/northGround';
import { frameUniform } from '../render/frameUniform';
type FNode = THREE.Node<'float'>;

export const streetLightUniforms = { lightsOn: frameUniform(0), /** how much of a lamp's glare the eye sees against the sky: hardly any before sunset (weather) */ dark: frameUniform(1) };

const AVENUE = /Avenue|Broadway|^(East|West) (14|23|34|42)(st|nd|rd|th) Street/;
/** Sixth Avenue's own lamps, but for the two squares between W 32nd and W 35th: never both kinds in one block */
const sodiumAt = (street: string, z: number) => street === '6th Avenue' && (z > -744 || z < -992);

function jitterOf(i: number) { let x = Math.imul(i ^ 0x9e3779b9, 0x85ebca6b); x ^= x >>> 13; x = Math.imul(x, 0xc2b2ae35); x ^= x >>> 16; return (x >>> 0) / 4294967296; }

export interface StreetLightPole { x: number; y: number; z: number; yaw: number; sodium: boolean }

const placed = new WeakMap<StreetRec[], StreetLightPole[]>();
/** pole positions along the centrelines (pure; also the lamp field's source). One that would stand in a crossing street slides along its own curb past the corner */
export function placeStreetLights(streets: StreetRec[]): StreetLightPole[] {
  const had = placed.get(streets); if (had) return had;
  const pts: StreetLightPole[] = [];
  const segs = [...streets.filter((s) => !(s as StreetRec & { g?: number }).g), ...FIELDS].flatMap((s) => Array.from({ length: s.p.length / 2 - 1 }, (_, i) => ({ ax: s.p[2 * i], az: s.p[2 * i + 1], dx: s.p[2 * i + 2] - s.p[2 * i], dz: s.p[2 * i + 3] - s.p[2 * i + 1], h: s.w / 2 })));
  /** meters to the nearest roadway's edge, below 0 on it; anything past 5 m is 5 */
  const edge = (x: number, z: number, list: typeof segs) => { let d = 5; for (const q of list) { const R = q.h + 5; if (x < Math.min(q.ax, q.ax + q.dx) - R || x > Math.max(q.ax, q.ax + q.dx) + R || z < Math.min(q.az, q.az + q.dz) - R || z > Math.max(q.az, q.az + q.dz) + R) continue; const t = Math.min(1, Math.max(0, ((x - q.ax) * q.dx + (z - q.az) * q.dz) / (q.dx * q.dx + q.dz * q.dz || 1))); d = Math.min(d, Math.hypot(x - q.ax - q.dx * t, z - q.az - q.dz * t) - q.h); } return d; }, fields = segs.length - FIELDS.reduce((n, f) => n + f.p.length / 2 - 1, 0), plain = segs.slice(0, fields), road = (x: number, z: number) => edge(x, z, plain), curb = (x: number, z: number) => Math.max(edge(x, z, segs), -islandDistance(x, z));
  for (const s of streets) {
    if (!s.n || (s as StreetRec & { g?: number }).g) continue; // no lamps on the viaduct or in tunnels (Park Ave bug)
    const avenue = AVENUE.test(s.n);
    const spacing = avenue ? 27 : 34, off = s.w / 2 + 0.55;
    let carry = spacing / 2, side = 1;
    for (let k = 2; k < s.p.length; k += 2) {
      const ax = s.p[k - 2], az = s.p[k - 1], bx = s.p[k], bz = s.p[k + 1];
      const dx = bx - ax, dz = bz - az, L = Math.hypot(dx, dz); if (L < 1) continue;
      const ux = dx / L, uz = dz / L, nx = -uz, nz = ux;
      for (let t = carry; t < L; t += spacing) {
        let x = ax + ux * t + nx * off * side, z = az + uz * t + nz * off * side;
        if ((!inModelled(x, z) && !inNorth(x, z)) || squareLampsOwn(x, z)) { side = -side; continue; }
        if (curb(x, z) < 0.25) {
          // out of the crossing and 2.6 m on, past the corner's own signal and sign; free along those meters means it is back at its curb
          const free = (m: number) => curb(x + ux * m, z + uz * m) > 0.45, to = [1, -1].flatMap((g) => { for (let m = 1; m < 24; m += 0.5) if (free(m * g)) return free((m + 2.6) * g) ? [(m + 2.6) * g] : []; return []; }).sort((a, b) => Math.abs(a) - Math.abs(b)).find((m) => pts.every((q) => Math.hypot(q.x - x - ux * m, q.z - z - uz * m) > 4));
          // on open asphalt beside its own street (streets/roadFields.ts): straight out to where that ends
          const out = to === undefined && FIELDS.length && road(x, z) >= 0.25 ? Array.from({ length: 80 }, (_, i) => 0.5 + i * 0.5).find((m) => curb(x + nx * side * m, z + nz * side * m) > 0.5 && pts.every((q) => Math.hypot(q.x - x - nx * side * m, q.z - z - nz * side * m) > 12)) : undefined;
          if (out !== undefined) { x += nx * side * out; z += nz * side * out; }
          else if (to === undefined) { side = -side; carry = t + spacing - L; continue; } // a street that lies wholly in a wider one's roadway
          else { x += ux * to; z += uz * to; }
        }
        // arm points back over the roadway
        pts.push({ x, y: heightAt(x, z) + CURB_HEIGHT, z, yaw: Math.atan2(nx * side, nz * side), sodium: sodiumAt(s.n, z) });
        side = -side;
        carry = t + spacing - L;
      }
      if (carry < 0) carry = spacing / 2;
    }
  }
  const own = pts.filter((p) => !squareLampsOwn(p.x, p.z)); placed.set(streets, own); return own; // one that slid there
}

/** the lamp field's lamps: head positions, arm direction, kind, switch-on jitter (index-aligned with the poles) */
export function lampsOf(poles: StreetLightPole[]): Lamp[] {
  return poles.map((p, i) => {
    const ax = -Math.sin(p.yaw), az = -Math.cos(p.yaw);
    return { x: p.x + ax * HEAD_OUT, y: p.y + HEAD_Y, z: p.z + az * HEAD_OUT, ax, az, kind: p.sodium ? 1 : 0, jitter: jitterOf(i) };
  });
}

/** poles within this distance of the camera cast shadows, as far as the mid step reaches (?poleshadow=<m>, 0 = none) */
export let POLE_SHADOW_R = 200;
export function setPoleShadowRadius(r: number) { POLE_SHADOW_R = r; }
/** `poleCells`: the shadow casters (one mesh now) */
export type StreetLightsGroup = THREE.Group & { userData: { count: number; lamps: Lamp[]; poleCells: THREE.InstancedMesh[]; poles: PoleSet } };
/** per frame: the poles' distance steps and shadow casters follow the camera (streets/poleSet: twice a second) */
export function updateStreetLightShadows(g: StreetLightsGroup, cam: THREE.Vector3, dt = 1 / 60) { (g.userData.nearBowls as ((c: THREE.Vector3) => void) | undefined)?.(cam); g.userData.poles.update(cam, dt, POLE_SHADOW_R); }

/** the round bowl shows within this (m, plus the 3 m the camera may move before it is looked at again), on at most this many lamps */
const BOWL_NEAR = 33, BOWL_CAP = 32;
/** how much of the way from the eye to its lamp the glare stands: half a meter short of it. Everything in view space is multiplied by this, never the depth alone. For the shader and for numbers (tests) */
export function glareScale(depth: FNode): FNode; export function glareScale(depth: number): number;
export function glareScale(depth: FNode | number) { return typeof depth === 'number' ? 1 - 0.5 / Math.max(depth, 1) : float(1).sub(float(0.5).div(max(depth, 1))); }
/** the round bowl's plain stand-in, lying wholly inside it */
export function farBowlGeometry(): THREE.BufferGeometry { return new THREE.SphereGeometry(0.97, 5, 2, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2).scale(0.165, 0.11, 0.36).translate(0, HEAD_Y + 0.1, -HEAD_OUT); }
export function buildStreetLights(streets: StreetRec[]): StreetLightsGroup {
  const pts = placeStreetLights(streets);
  const lamps = lampsOf(pts);
  const n = pts.length;
  const g = new THREE.Group() as StreetLightsGroup; g.name = 'streetLights';

  const poles = new PoleSet('streetLights', buildLampPole(), poleMatrices(pts), 700);

  // the refractor bowl: a prismatic glass dome hanging under the housing, glowing when lit (bright enough to bloom)
  const bowlGeo = new THREE.SphereGeometry(1, 14, 6, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2).scale(0.165, 0.11, 0.36).translate(0, HEAD_Y + 0.1, -HEAD_OUT);
  const lampColor = attribute('lampColor', 'vec3'), jit = attribute('lampJitter', 'float');
  const on = smoothstep(jit.mul(0.35), jit.mul(0.35).add(0.08), streetLightUniforms.lightsOn);
  const bowlMat = new THREE.MeshStandardNodeMaterial({ color: 0x8a8f8c, roughness: 0.25, metalness: 0 });
  bowlMat.emissiveNode = vec3(lampColor).mul(on).mul(14.0);
  // every lamp has a plain bowl of 15 triangles (it was 154, on every lamp in the city); the few within BOWL_NEAR get the round one over
  // it, which hides it: the plain one is cut from the same shape a little smaller, so nothing changes hands and nothing pops
  const bowls = new THREE.InstancedMesh(farBowlGeometry(), bowlMat, n);
  const round = new THREE.InstancedMesh(bowlGeo, bowlMat, BOWL_CAP); round.name = 'streetLights:bowls near'; round.count = 0; round.frustumCulled = false;

  // glare: a camera-facing quad at the bowl, a tight core and a soft wide halo; grows a little with distance so far
  // lamps still read as points of light down the avenue
  const glareGeo = new THREE.PlaneGeometry(1, 1);
  const gPos = attribute('glarePos', 'vec3');
  const glareMat = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }); additiveLight(glareMat);
  const view = cameraViewMatrix.mul(vec4(gPos, 1));
  const dist = max(view.z.negate(), 0.1);
  const size = float(1.6).add(dist.mul(0.012));
  // half a meter nearer, out of its own bowl, ALONG the line of sight: moved in depth alone it slid off its lens, up to 26 cm away from the picture's middle (until 30 December 2026)
  const near = glareScale(view.z.negate());
  glareMat.vertexNode = cameraProjectionMatrix.mul(vec4(view.xy.add(positionGeometry.xy.mul(size)).mul(near), view.z.mul(near), 1));
  const r = length(uv().sub(vec2(0.5, 0.5))).mul(2);
  const glow = exp(r.mul(r).mul(-28)).add(exp(r.mul(r).mul(-5)).mul(0.22)).mul(clamp(float(1).sub(r), 0, 1));
  glareMat.colorNode = vec3(lampColor).mul(glow).mul(on).mul(1.6).mul(streetLightUniforms.dark);
  // Times Square's two-arm posts (streets/squareLamp.ts, built elsewhere) have the same glare, after the others'
  const own = squareBulbs().map((l, i) => ({ x: l.x, y: heightAt(l.x, l.z) + CURB_HEIGHT + l.up, z: l.z, jitter: 0.1 + i * 0.17 })), N = n + own.length;
  const glare = new THREE.InstancedMesh(glareGeo, glareMat, N);

  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), one = new THREE.Vector3(1, 1, 1), p = new THREE.Vector3();
  const colors = new Float32Array(n * 3), jitters = new Float32Array(n), gp = new Float32Array(N * 3), glareColors = new Float32Array(N * 3), glareJitters = new Float32Array(N);
  pts.forEach((pt, i) => {
    q.setFromAxisAngle(up, pt.yaw); p.set(pt.x, pt.y, pt.z);
    m.compose(p, q, one);
    bowls.setMatrixAt(i, m); glare.setMatrixAt(i, m);
    const c = pt.sodium ? SODIUM_RGB : MERCURY_RGB; colors.set([c.r, c.g, c.b], i * 3);
    jitters[i] = lamps[i].jitter;
    gp.set([lamps[i].x, lamps[i].y + 0.045, lamps[i].z], i * 3); // the middle of the bowl
  });
  own.forEach((l, i) => { glare.setMatrixAt(n + i, m.makeTranslation(l.x, l.y, l.z)); glareColors.set([MERCURY_RGB.r, MERCURY_RGB.g, MERCURY_RGB.b], (n + i) * 3); glareJitters[n + i] = l.jitter; gp.set([l.x, l.y, l.z], (n + i) * 3); });
  glareColors.set(colors); glareJitters.set(jitters);
  for (const [mesh, c, j] of [[bowls, colors, jitters], [glare, glareColors, glareJitters]] as const) {
    mesh.geometry.setAttribute('lampColor', new THREE.InstancedBufferAttribute(c, 3));
    mesh.geometry.setAttribute('lampJitter', new THREE.InstancedBufferAttribute(j, 1));
  }
  glare.geometry.setAttribute('glarePos', new THREE.InstancedBufferAttribute(gp, 3));
  for (const mesh of [bowls, glare]) { mesh.instanceMatrix.needsUpdate = true; mesh.computeBoundingSphere(); mesh.frustumCulled = false; }
  glare.renderOrder = 3;
  const rc = new THREE.InstancedBufferAttribute(new Float32Array(BOWL_CAP * 3), 3), rj = new THREE.InstancedBufferAttribute(new Float32Array(BOWL_CAP), 1);
  round.geometry.setAttribute('lampColor', rc); round.geometry.setAttribute('lampJitter', rj);
  let bx = 1e9, bz = 1e9;
  g.userData.nearBowls = (cam: THREE.Vector3) => {
    if (Math.abs(cam.x - bx) < 3 && Math.abs(cam.z - bz) < 3) return; bx = cam.x; bz = cam.z; let k = 0;
    for (let i = 0; i < n && k < BOWL_CAP; i++) { const dx = lamps[i].x - bx, dz = lamps[i].z - bz; if (dx * dx + dz * dz > BOWL_NEAR * BOWL_NEAR) continue; bowls.getMatrixAt(i, m); round.setMatrixAt(k, m); rc.setXYZ(k, colors[i * 3], colors[i * 3 + 1], colors[i * 3 + 2]); rj.setX(k++, jitters[i]); }
    round.count = k; round.instanceMatrix.needsUpdate = rc.needsUpdate = rj.needsUpdate = true;
  };
  bowls.name = 'streetLights:bowls'; glare.name = 'streetLights:glare';
  g.add(poles.root, bowls, round, glare);
  g.userData.count = n;
  g.userData.poleCells = [poles.caster];
  g.userData.poles = poles;
  g.userData.lamps = lamps;
  /** heads and glare of these lamps take their jitter from `lamps` again (PowerGrid) */
  g.userData.jitters = (ids: readonly number[], all: readonly Lamp[] = lamps) => { for (const i of ids) if (i < n) jitters[i] = glareJitters[i] = lamps[i].jitter; else { const k = own.findIndex((l) => l.x === all[i]?.x && l.z === all[i].z); if (k >= 0) glareJitters[n + k] = all[i].jitter; } for (const mesh of [bowls, glare]) mesh.geometry.attributes.lampJitter.needsUpdate = true; };
  return g;
}

/** the street lights and the lamp field share one switch */
export function setStreetLightsOn(v: number) { streetLightUniforms.lightsOn.value = v; lampUniforms.on.value = v; }
