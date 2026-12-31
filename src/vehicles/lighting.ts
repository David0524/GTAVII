import * as THREE from 'three/webgpu';
import { additiveLight, shadeInHaze, glowInHaze } from '../render/additive';
import { lightLeft } from '../render/haze';
import { onGround } from './groundQuad';
import { setCabinDaylight, type Quality } from './gen/materials';
import { texture, uv, materialReference, uniform, positionWorld, mx_noise_float, mx_fractal_noise_float, smoothstep, float, vec3, vec2, sin, time, vec4 } from 'three/tsl';
import { frameUniform } from '../render/frameUniform';

/**
 * Ground contact and car light, the two things VISUAL_BAR.md rejects vehicles for:
 *  - a soft contact shadow under every car (footprint + darker blobs under each tyre), baked
 *    per model into a small texture, laid on the ground plane under the wheels;
 *  - headlights and brake lamps that cast light: a small pool of real SpotLights / PointLights
 *    handed to the nearest cars each frame (fixed count, so no shader recompiles), and cheap
 *    additive light pools on the ground for every other car with its lamps on.
 */

export interface Footprint { halfW: number; minZ: number; maxZ: number; wheels: { x: number; z: number; r: number; w: number }[];
  /** Height (m) of a load floor carried clear of the road (trucks); absent for bodies whose sills hang near it. */
  lift?: number }
export interface ShadowBake { tex: THREE.DataTexture; w: number; l: number; cz: number }

const bakes = new Map<string, ShadowBake>();
const sstep = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

/** The load floor's height of a truck that carries one well above the road (Footprint.lift). */
export function floorLift(m: { cargo?: readonly { y0: number }[] }): number | undefined {
  const y = m.cargo?.[0]?.y0;
  return y !== undefined && y > 0.8 ? y : undefined;
}
/** Share of the sky a floor of half width `a` at height `h` hides from a point `x` off its middle (cosine weighted). */
const hidden = (x: number, a: number, h: number) => 0.5 * ((a - x) / Math.hypot(a - x, h) + (a + x) / Math.hypot(a + x, h));

/** Contact-shadow texture for a footprint (cached by key). Alpha only; drawn black. */
export function shadowBake(key: string, f: Footprint): ShadowBake { const it = shadowBakeSteps(key, f); for (;;) { const r = it.next(); if (r.done) return r.value; } }
/** The same, a few rows a step. */
export function* shadowBakeSteps(key: string, f: Footprint): Generator<void, ShadowBake> {
  let b = bakes.get(key);
  if (b) return b;
  const len = f.maxZ - f.minZ;
  const w = f.halfW * 2 + 0.9, l = len + 1.0, cz = (f.minZ + f.maxZ) / 2;
  // (traffic's bakes share an array of 48-wide layers: trafficDecals.ts)
  const W = key.startsWith('traffic:') ? 48 : 96, H = Math.min((W * 16) / 3, Math.max(64, Math.round((l / w) * W)));
  const data = new Uint8Array(W * H * 4);
  // rounded-rect footprint to the sills: near black under the car, a quick edge where the sill hangs 20 cm over the
  // road, then a faint wide skirt
  const hx = f.halfW * 0.94, hz = len * 0.44, rr = Math.min(0.5, f.halfW * 0.5);
  for (let j = 0; j < H; j++) { if (j % 24 === 23) yield; for (let i = 0; i < W; i++) {
    const x = ((i + 0.5) / W - 0.5) * w, z = cz + (0.5 - (j + 0.5) / H) * l;
    const qx = Math.abs(x) - (hx - rr), qz = Math.abs(z - cz) - (hz - rr);
    const d = Math.hypot(Math.max(qx, 0), Math.max(qz, 0)) + Math.min(Math.max(qx, qz), 0) - rr;
    const end = 0.3 * sstep(-0.5, 0.2, qz - rr); // the bumpers hang higher than the sills: a softer edge at the ends
    let a = Math.max(0.95 * (1 - sstep(-0.3 - end * 1.6, 0.14 + end * 0.5, d)), 0.42 * (1 - sstep(-0.2, 0.44, d)));
    if (f.lift) { // a high floor hides part of the sky, with a wide soft edge; as a car's footprint it read as a black block beside the truck
      const u = Math.min(1, (w / 2 - Math.abs(x)) / 0.35), v = Math.min(1, (l / 2 - Math.abs(z - cz)) / 0.35);
      a = hidden(x, f.halfW * 0.96, f.lift) * hidden(z - cz, len / 2, f.lift) * sstep(0, 1, u) * sstep(0, 1, v);
    }
    // tyres: black where the tread meets the road, the edge a couple of centimetres wide, then a short halo
    for (const wh of f.wheels) {
      const dx = (x - wh.x) / (wh.w * 0.5 + 0.12), dz = (z - wh.z) / (wh.r * 0.55 + 0.1);
      if (Math.abs(dx) > 1.4 || Math.abs(dz) > 1.4) continue; // out of its halo
      const e = Math.hypot(dx, dz);
      const core = Math.max(Math.abs(x - wh.x) - wh.w * 0.42, Math.abs(z - wh.z) - wh.r * 0.24);
      a = Math.max(a, 0.75 * (1 - sstep(0.4, 1.4, e)), 1 - sstep(-0.03, 0.06, core));
    }
    const k = (j * W + i) * 4;
    data[k] = data[k + 1] = data[k + 2] = 255; data[k + 3] = Math.round(a * 255);
  } }
  const tex = new THREE.DataTexture(data, W, H, THREE.RGBAFormat);
  tex.magFilter = THREE.LinearFilter; tex.minFilter = THREE.LinearMipmapLinearFilter; tex.generateMipmaps = true;
  tex.needsUpdate = true;
  b = { tex, w, l, cz };
  bakes.set(key, b);
  return b;
}

/** Flat plane in XZ (+Y up), uv v=1 at the front (-Z). */
export function groundPlane(w: number, l: number, cz = 0): THREE.BufferGeometry {
  const g = new THREE.PlaneGeometry(w, l);
  g.rotateX(-Math.PI / 2);
  g.translate(0, 0, cz);
  return g;
}

export function shadowMaterial(tex: THREE.Texture): THREE.MeshBasicNodeMaterial {
  return shadeInHaze(onGround(new THREE.MeshBasicNodeMaterial({
    color: 0x000000, map: tex, transparent: true, depthWrite: false, fog: false,
  })));
}

// ------------------------------------------------------------------ light pools (ground decals)
let poolTex: THREE.DataTexture | null = null;
let glowTex: THREE.DataTexture | null = null;
/**
 * Low-beam pattern on the road, radial: light falls off with distance from the lamps (rounded
 * near the bumper and far out, never a straight-edged wedge), within a soft cone that hugs the
 * car's width close in and opens ahead; two lamp hot spots merge a few metres out.
 * Texture space: u across (quad POOL_W m wide), v from the bumper (0) to 16 m ahead (1).
 */
const POOL_W = 12;
export function headPoolTexture(): THREE.DataTexture {
  if (poolTex) return poolTex;
  const W = 96, H = 128, data = new Uint8Array(W * H * 4);
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
    const u = (i + 0.5) / W - 0.5, v = (j + 0.5) / H;
    const x = u * POOL_W, z = v * 16 + 0.6; // metres from a point just behind the bumper
    // US low beam: the pattern leans to the kerb (right, +x: the car faces -z) and reaches
    // further on that side, so the cone axis skews ~4 deg right and the right half is longer
    const xs = x - z * 0.07, kerb = 1 - 0.18 * sstep(-1.6, 1.6, x); // (a step at the middle drew a straight line up the road)
    const r = Math.hypot(xs * 1.6, z * kerb); // a little narrower than round
    // the spill opens from the car's own width, a point 2.6 m behind the bumper, and starts at its feet: from a point
    // at the bumper it lit nothing for the first 4 m, and a car at the curb seemed to throw no light
    const ang = Math.atan2(Math.abs(xs), z + 2.6);
    // a sealed beam has no edge at its side: a core as wide as the car's own path, and a weak wide spill (seen from the side, a cone that
    // ended within a meter was a line on the road)
    const cone = 0.82 * Math.exp(-((ang / 0.3) ** 2)) + 0.18 * (1 - sstep(0.3, 1.15, ang));
    const radial = sstep(1.6, 5.6, z) * 1.25 * (1 - sstep(5, 14.5, r)) / (1 + (r / 9) ** 2);
    let hot = 0;
    for (const lx of [-0.6, 0.8]) { const rh = Math.hypot((xs - lx) * 2.2, z - 4.2); hot += Math.exp(-((rh / 3.2) ** 2)) * 0.35; }
    // fades across the whole half width: a fade over the last half meter only drew the quad's side as a straight line
    const edge = (1 - sstep(0.08, 0.5, Math.abs(u))) * (1 - sstep(0.8, 1, v));
    const a = (1 - Math.exp(-1.7 * (radial * cone + hot * cone * 0.6 * sstep(1.6, 5.6, z)))) * edge; // soft shoulder, no clipped plateau
    const k = (j * W + i) * 4;
    data[k] = data[k + 1] = data[k + 2] = Math.round(a * 255); data[k + 3] = 255;
  }
  poolTex = new THREE.DataTexture(data, W, H, THREE.RGBAFormat);
  // no mipmaps: at grazing angles the small mips average the whole pattern into a flat value
  // that fills the quad to its edges (a hard-edged warm rectangle on the road at distance).
  // The pattern is smooth, so plain linear filtering doesn't shimmer.
  poolTex.wrapS = poolTex.wrapT = THREE.ClampToEdgeWrapping;
  poolTex.magFilter = THREE.LinearFilter; poolTex.minFilter = THREE.LinearFilter; poolTex.generateMipmaps = false; poolTex.needsUpdate = true;
  return poolTex;
}
/** Round soft glow (brake / tail lamps on the road). */
export function glowTexture(): THREE.DataTexture {
  if (glowTex) return glowTex;
  const N = 32, data = new Uint8Array(N * N * 4);
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
    const r = Math.hypot((i + 0.5) / N - 0.5, (j + 0.5) / N - 0.5) * 2;
    const a = Math.max(0, 1 - r) ** 2;
    const k = (j * N + i) * 4;
    data[k] = data[k + 1] = data[k + 2] = Math.round(a * 255); data[k + 3] = 255;
  }
  glowTex = new THREE.DataTexture(data, N, N, THREE.RGBAFormat);
  glowTex.magFilter = THREE.LinearFilter; glowTex.minFilter = THREE.LinearFilter; glowTex.needsUpdate = true;
  return glowTex;
}
/**
 * Two rear lamps on the road: a soft pool behind each, starting under the bumper and stretching back, laid out on
 * rearPoolQuad.
 */
const rearTex: (THREE.DataTexture | null)[] = [null, null];
/** `running`: plain tail lamps, 5 to 8 cd each: a trace of red within half a meter of the bumper. Brake lamps carry further. */
export function rearPoolTexture(running = false): THREE.DataTexture {
  const was = rearTex[running ? 1 : 0]; if (was) return was;
  const W = 48, H = 64, f = new Float32Array(W * H), data = new Uint8Array(W * H * 4);
  let top = 0;
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
    const x = ((i + 0.5) / W - 0.5) * 5.6, z = (1 - (j + 0.5) / H) * REAR_L - REAR_UNDER; // v = 1 at the bumper end
    let e = 0;
    // each lamp: up to its peak ~1 m behind the bumper, then a long soft tail that widens until the two run together. Seen
    // from a car length back the road foreshortens ten to one: the old 1 m patch read as a red bar painted on it
    const along = running ? sstep(-0.35, 0.5, z) * Math.exp(-Math.max(0, z - 0.5) / 0.8) : sstep(-0.35, 1.1, z) * Math.exp(-Math.max(0, z - 1.1) / 1.1);
    for (const lx of [-0.72, 0.72]) e += Math.exp(-(((x - lx) / ((running ? 0.36 : 0.5) + 0.2 * Math.max(0, z))) ** 2)) * along;
    const u = Math.abs((i + 0.5) / W - 0.5), v = (j + 0.5) / H;
    f[j * W + i] = e * (1 - sstep(0.15, 0.49, u)) * sstep(0.01, 0.5, v);
    top = Math.max(top, f[j * W + i]);
  }
  for (let k = 0; k < f.length; k++) { data[k * 4] = data[k * 4 + 1] = data[k * 4 + 2] = Math.round((f[k] / top) * 255); data[k * 4 + 3] = 255; }
  const t = new THREE.DataTexture(data, W, H, THREE.RGBAFormat);
  t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearFilter; t.needsUpdate = true;
  return (rearTex[running ? 1 : 0] = t);
}
const REAR_L = 7, REAR_UNDER = 0.35;
/** The rear pool's quad (car space): from just under the bumper back; the lamps sit 0.72 m either side of the middle. */
export function rearPoolGeometry(maxZ: number, halfW: number) { const q = rearPoolQuad(maxZ, halfW); return groundPlane(q.w, q.l, q.cz); }
export function rearPoolQuad(maxZ: number, halfW: number) { return { w: halfW > 0.5 ? halfW * 2 + 3.7 : 1.8, l: REAR_L, cz: maxZ - REAR_UNDER + REAR_L / 2 }; }
export function additiveMaterial(tex: THREE.Texture, col: number): THREE.MeshBasicNodeMaterial {
  return glowInHaze(additiveLight(onGround(new THREE.MeshBasicNodeMaterial({
    color: col, map: tex, transparent: true, depthWrite: false, fog: false,
  }))));
}
/**
 * A light pool on the road: result = added + dst x (1 + a little). What is added is the beam on bare asphalt, in the scene's own units, so
 * pools of many cars add up as light does; the small gain (carried in alpha) lets lane paint give back more of it.
 */
export function lightingPoolMaterial(tex: THREE.Texture): THREE.MeshBasicNodeMaterial {
  const m = new THREE.MeshBasicNodeMaterial({
    color: 0xffffff, map: tex, transparent: true, depthWrite: false, fog: false,
  });
  m.blending = THREE.CustomBlending;
  const k: any = texture(tex, uv()).r; // eslint-disable-line @typescript-eslint/no-explicit-any
  // the color through its own reference: three's materialColor is a vec4 with the map already in it
  const gain: any = materialReference('color', 'color'); // eslint-disable-line @typescript-eslint/no-explicit-any
  m.colorNode = gain.mul(k).mul(ROAD_ADD);
  m.opacityNode = k.mul(gain.r).mul(PAINT_SHARE).add(1); // a gain on the road multiplied with every car: three pools made it 33 times brighter, white as snow
  m.blendEquation = THREE.AddEquation; m.blendSrc = THREE.OneFactor; m.blendDst = THREE.SrcAlphaFactor;
  m.blendEquationAlpha = THREE.AddEquation; m.blendSrcAlpha = THREE.ZeroFactor; m.blendDstAlpha = THREE.OneFactor;
  // haze: both the light added (color) and the gain on the road (alpha, 1 = none) fade with the air in front
  m.fog = true;
  /* eslint-disable-next-line @typescript-eslint/no-explicit-any */
  (m as any).setupFog = (_b: any, out: any) => { const k: any = lightLeft.node, o: any = vec4(out); return k ? vec4(o.rgb.mul(k), o.a.sub(1).mul(k).add(1)) : out; };
  return onGround(m);
}
/** A low beam's light on the road where it is strongest: 0.6 in the scene's units, a quarter of what the road gets under a street lamp (lampLight.ts), times asphalt's 0.09 / pi */
const ROAD_ADD = 0.6 * 0.09 / Math.PI;
/** what is paler than asphalt (paint, steel plates) gives back a little more */
const PAINT_SHARE = 0.12;
/** Head pool geometry, local to the car: starts at the front bumper (minZ), runs 16 m ahead. */
export function headPoolGeometry(minZ: number, halfW: number): THREE.BufferGeometry {
  const q = headPoolQuad(minZ, halfW);
  return groundPlane(q.w, q.l, q.cz);
}
export function headPoolQuad(minZ: number, halfW: number) { const l = 16; return { w: Math.max(8.25, halfW * 2 * 6), l, cz: minZ - l / 2 + 0.2 }; }

// ------------------------------------------------------------------ real lights
/** Anything that can borrow a real light from the pool. Positions/dirs in world space. */
export interface LightCandidate {
  key: string;
  /** Headlamp centre and the point the beam aims at (null when headlights are off). */
  head: { pos: THREE.Vector3; target: THREE.Vector3 } | null;
  /** Rear lamp glow position (null when no brake/tail light is on). */
  rear: { pos: THREE.Vector3; brake: boolean; reverse?: boolean } | null;
  /** Dome lamp inside the cabin (a door open, or switched on): a small warm fill. */
  dome?: { pos: THREE.Vector3; scale?: number } | null;
  /** Instrument panel lit (player's car only): a faint green spill on the cowl and the driver. */
  dash?: { pos: THREE.Vector3 } | null;
  /** Rotating beacon (police / ambulance / fire): position, colour and the beam's current heading (rad). */
  beacon?: { pos: THREE.Vector3; color: number; angle: number } | null;
  dist2: number;
  priority?: number;
}

export const LIGHT_BUDGET: Record<Quality, { spots: number; glows: number; beacons: number; domes: number }> = {
  // real spots: the player plus the ~3 nearest lit cars at most; everyone else keeps the decal pool.
  // Forward shading evaluates every pooled light on every lit fragment whatever its range, so the
  // count (fixed per tier, never changing at runtime) is the cost, not the range.
  low: { spots: 1, glows: 1, beacons: 0, domes: 0 }, medium: { spots: 2, glows: 2, beacons: 1, domes: 1 }, high: { spots: 4, glows: 4, beacons: 2, domes: 2 }, ultra: { spots: 4, glows: 4, beacons: 2, domes: 2 },
};

/**
 * Fixed pool of SpotLights (headlights) and PointLights (brake glow). Lights never enter or leave
 * the scene: unused ones sit at intensity 0, so the light count (and every shader) stays stable.
 */
export class CarLightPool {
  readonly object = new THREE.Group();
  /**
   * Candela-ish intensities at full night. The scene's sun is not physically scaled, so real car
   * lights are faded with daylight too (off at noon, full at night) via setGroundLightLevel.
   */
  headIntensity = 19;
  // one point light per car can't be two lamps: it only tints what is close behind (a body, a wall, a bumper); the
  // two-lamp pool on the road is the rear decal's (oversight: one hot round spot under the truck)
  brakeIntensity = 0.5;
  tailIntensity = 0.06;
  reverseIntensity = 2.2;
  domeIntensity = 3;
  dashIntensity = 0.04;
  private spots: THREE.SpotLight[] = [];
  private glows: THREE.PointLight[] = [];
  private domes: THREE.PointLight[] = [];
  /** Sweeping beacon beams: a narrow spot that turns with the beacon, plus a soft point fill. */
  private beacons: { spot: THREE.SpotLight; fill: THREE.PointLight }[] = [];
  beaconIntensity = 160;
  beaconFill = 2.5;
  /** Keys that got a real headlight / rear glow this frame (the head pool on the road stays; it is the road's light). */
  readonly litHead = new Set<string>();
  readonly litRear = new Set<string>();

  constructor(scene: THREE.Object3D, quality: Quality, shadowsOnFirst = false) {
    this.object.name = 'vehicle-lights';
    const b = LIGHT_BUDGET[quality];
    for (let i = 0; i < b.spots; i++) {
      // distance 0 (no cutoff, inverse-square only): a finite cutoff left these spots lighting
      // nothing in the node renderer, so the player's headlamps glowed but threw no pool.
      // A narrow cone, soft all the way out and level at lamp height: it lights what stands in the beam. The road's
      // own light is the painted pool (headPoolTexture), which starts wide; a cone aimed at the road began as a point
      // beside the car and spread like fog.
      const s = new THREE.SpotLight(0xfff0d0, 0, 0, 0.27, 1, 1.2);
      s.castShadow = shadowsOnFirst && i === 0;
      if (s.castShadow) { s.shadow.mapSize.set(512, 512); s.shadow.camera.near = 0.3; s.shadow.bias = -0.0008; }
      this.object.add(s, s.target);
      this.spots.push(s);
    }
    for (let i = 0; i < b.glows; i++) {
      const p = new THREE.PointLight(0xff2a10, 0, 5, 2);
      this.object.add(p);
      this.glows.push(p);
    }
    for (let i = 0; i < b.domes; i++) {
      const p = new THREE.PointLight(0xffe0b0, 0, 3, 2);
      this.object.add(p);
      this.domes.push(p);
    }
    for (let i = 0; i < b.beacons; i++) {
      const spot = new THREE.SpotLight(0xff2010, 0, 0, 0.32, 0.55, 1.6);
      const fill = new THREE.PointLight(0xff2010, 0, 9, 2);
      this.object.add(spot, spot.target, fill);
      this.beacons.push({ spot, fill });
    }
    scene.add(this.object);
  }

  get budget() { return { spots: this.spots.length, glows: this.glows.length, beacons: this.beacons.length, domes: this.domes.length }; }

  /** Hand the lights to the nearest candidates (priority first, e.g. the player). */
  assign(cands: LightCandidate[]) {
    this.litHead.clear(); this.litRear.clear();
    const order = cands.slice().sort((a, b) => (b.priority ?? 0) - (a.priority ?? 0) || a.dist2 - b.dist2);
    let si = 0, gi = 0, bi = 0;
    // beacons: the nearest flashing rigs sweep the street (also a little by day)
    const level = Math.max(0.3, groundLightLevel());
    for (const c of order) {
      if (!c.beacon || bi >= this.beacons.length) continue;
      const { spot, fill } = this.beacons[bi++];
      const p = c.beacon.pos, a = c.beacon.angle;
      spot.position.copy(p); spot.target.position.set(p.x + Math.cos(a) * 10, p.y - 3.2, p.z + Math.sin(a) * 10);
      spot.color.setHex(c.beacon.color); fill.color.setHex(c.beacon.color);
      spot.intensity = this.beaconIntensity * level;
      fill.position.copy(p); fill.intensity = this.beaconFill * level * (0.6 + 0.4 * Math.abs(Math.sin(a * 2)));
    }
    for (; bi < this.beacons.length; bi++) { this.beacons[bi].spot.intensity = 0; this.beacons[bi].fill.intensity = 0; }
    for (const c of order) {
      if (c.head && si < this.spots.length) {
        const s = this.spots[si++];
        s.position.copy(c.head.pos); s.target.position.copy(c.head.target);
        s.intensity = this.headIntensity * groundLightLevel();
        this.litHead.add(c.key);
      }
      if (c.rear && gi < this.glows.length) {
        const p = this.glows[gi++];
        p.position.copy(c.rear.pos);
        // reversing: the white reverse lamps outshine the red tail glow
        p.color.setHex(c.rear.reverse ? 0xfff2e0 : 0xff2a10);
        p.intensity = (c.rear.reverse ? this.reverseIntensity : c.rear.brake ? this.brakeIntensity : this.tailIntensity) * groundLightLevel();
        if (c.rear.reverse) this.litRear.add(c.key); // red lamps keep their road decal
      }
      if (si >= this.spots.length && gi >= this.glows.length) break;
    }
    // dome lamps: the nearest cars with a door open (a dim warm fill; by day it barely shows)
    let di = 0;
    for (const c of order) {
      if (!c.dome || di >= this.domes.length) continue;
      const p = this.domes[di++];
      p.position.copy(c.dome.pos); p.color.setHex(0xffe0b0); p.intensity = this.domeIntensity * (c.dome.scale ?? 1) * (0.25 + 0.75 * groundLightLevel());
    }
    // a spare dome slot lights the player's instrument spill (only seen from the driver's seat)
    for (const c of order) {
      if (!c.dash || di >= this.domes.length) continue;
      const p = this.domes[di++];
      p.position.copy(c.dash.pos); p.color.setHex(0x9fe8c0); p.intensity = this.dashIntensity * groundLightLevel();
      break;
    }
    for (; di < this.domes.length; di++) this.domes[di].intensity = 0;
    for (; si < this.spots.length; si++) this.spots[si].intensity = 0;
    for (; gi < this.glows.length; gi++) this.glows[gi].intensity = 0;
  }

  dispose() {
    for (const s of this.spots) { s.dispose(); }
    for (const p of this.glows) p.dispose();
    for (const p of this.domes) p.dispose();
    for (const b of this.beacons) { b.spot.dispose(); b.fill.dispose(); }
    this.object.removeFromParent();
  }
}

// ------------------------------------------------------------------ shared ground-light materials
let gl: { head: THREE.MeshBasicNodeMaterial; brake: THREE.MeshBasicNodeMaterial; tail: THREE.MeshBasicNodeMaterial; night: number } | null = null;
/** At full night the pool's hot spot multiplies the road by 1 + 2.2: lit asphalt, not a painted sheet. */
const HEAD_POOL_GAIN = 0.85;
const HEAD_COL = new THREE.Color(0xffe6b8), BRAKE_COL = new THREE.Color(0xff2810), TAIL_COL = new THREE.Color(0xb01808);
/** Shared additive materials for the cheap pools; scaled by setGroundLightLevel(night). */
export function groundLightMats() {
  if (!gl) {
    gl = { head: lightingPoolMaterial(headPoolTexture()), brake: additiveMaterial(rearPoolTexture(), 0xffffff), tail: additiveMaterial(rearPoolTexture(true), 0xffffff), night: -1 };
    setGroundLightLevel(0);
  }
  return gl;
}
/** The red behind brake and tail lamps. A wet road scatters less of it back (it mirrors the lamps instead). */
function tintRear() {
  if (!gl) return;
  const k = Math.max(0, gl.night) * (1 - 0.5 * wetness);
  gl.brake.color.copy(BRAKE_COL).multiplyScalar(0.024 * k); gl.tail.color.copy(TAIL_COL).multiplyScalar(0.012 * k);
}
/** 0 = daylight (pools off), 1 = full night. The engine's time of day should drive this. */
export function setGroundLightLevel(night: number) {
  const m = groundLightMats();
  if (m.night === night) return;
  m.night = night; tintRear();
  setCabinDaylight(1 - night * 0.85);
  m.head.color.copy(HEAD_COL).multiplyScalar(HEAD_POOL_GAIN * night); // (lightingPoolMaterial)
}
export function groundLightLevel() { return groundLightMats().night; }

/** Something that can be lit: a simulated Vehicle (or a two-wheeler later). */
export interface Lightable {
  lightCandidate(cam: THREE.Vector3, out?: LightCandidate): LightCandidate | null;
  /** Hide the cheap ground pools of lamps that got a real light this frame. */
  setRealLights(head: boolean, rear: boolean): void;
  /** Wet-road reflections of the lamps, streaked toward the viewer (optional). */
  updateReflections?(cam: THREE.Vector3, wet: number): void;
}

// ------------------------------------------------------------------ wet-road light streaks
let wetness = 0;
/** Road wetness 0..1 (the engine's weather drives this): lamps streak on wet asphalt toward the viewer. */
export function setRoadWetness(w: number) { const v = Math.max(0, Math.min(1, w)); if (Math.abs(v - wetness) > 0.01 || (v !== wetness && (v === 0 || v === 1))) { wetness = v; tintRear(); } }
export function roadWetness() { return wetness; }
let streakMats: { head: THREE.MeshBasicNodeMaterial; tail: THREE.MeshBasicNodeMaterial; brake: THREE.MeshBasicNodeMaterial } | null = null;
let streakTex: THREE.DataTexture | null = null;
/** A long soft streak: bright at the lamp end, fading along its length, soft across. */
function streakTexture() {
  if (streakTex) return streakTex;
  const W = 64, H = 256, d = new Uint8Array(W * H * 4);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const u = (x + 0.5) / W - 0.5, v = (y + 0.5) / H;
    // soft across, bright near the lamp, a gentle ripple along (wet asphalt breaks it up a little)
    const a = Math.exp(-(u * u) / 0.018) * Math.pow(1 - v, 1.8) * (0.85 + 0.15 * Math.sin(v * 31 + Math.sin(v * 7) * 2));
    const i = (y * W + x) * 4; d[i] = d[i + 1] = d[i + 2] = Math.round(255 * Math.max(0, Math.min(1, a))); d[i + 3] = 255;
  }
  streakTex = new THREE.DataTexture(d, W, H); streakTex.magFilter = THREE.LinearFilter; streakTex.minFilter = THREE.LinearFilter; streakTex.needsUpdate = true;
  return streakTex;
}
/**
 * Streak shading: wet asphalt breaks a reflection up. Over the soft streak texture:
 *  - dry patches (low-frequency world-space noise, and the engine's wet mask where given) cut it into
 *    broken segments;
 *  - a shimmer that scrolls with time and a ripple across the length make it flicker like real
 *    reflections on a moving water film.
 */
/* eslint-disable @typescript-eslint/no-explicit-any */
const streakCols = new WeakMap<THREE.Material, any>();
function streakMaterial(hex: number) {
  const m = additiveMaterial(streakTexture(), 0xffffff);
  const col: any = uniform(new THREE.Color(hex));
  const w: any = positionWorld;
  const base: any = (texture(streakTexture(), uv()) as any).rgb;
  const wetPatch: any = smoothstep(float(0.26), float(0.48), (mx_fractal_noise_float(vec3(w.x.mul(0.45), float(0), w.z.mul(0.45)), 2) as any).mul(0.5).add(0.5).add(wetBias as any));
  const shimmer: any = (mx_noise_float(vec3(w.x.mul(2.6), w.z.mul(2.6), (time as any).mul(0.9))) as any).mul(0.5).add(0.5);
  const ripple: any = (sin((uv() as any).y.mul(46).sub((time as any).mul(3.1)).add((mx_noise_float(vec2(w.x.mul(5), w.z.mul(5))) as any).mul(3))) as any).mul(0.25).add(0.75);
  const breakup: any = wetPatch.mul(float(0.35).add(shimmer.mul(0.9))).mul(ripple);
  m.colorNode = base.mul(col).mul(breakup);
  streakCols.set(m, col);
  return m;
}
/** Bias for the procedural dry-patch mask: 0 = typical wet street, +0.5 = soaked (no dry patches), -0.5 = drying. */
const wetBias = frameUniform(0);
export function setStreakWetBias(b: number) { (wetBias as unknown as { value: number }).value = b; }
export function streakMaterials() {
  if (!streakMats) streakMats = { head: streakMaterial(0xffe2b0), tail: streakMaterial(0x9a1408), brake: streakMaterial(0xff2810) };
  return streakMats;
}
/**
 * The engine's wetness / puddle mask (0 dry .. 1 standing water) at a world point. When set,
 * streaks only appear where the road is wet: each lamp's streak is shortened to the wet run ahead
 * of it and dimmed by the wetness under it.
 */
let wetMask: ((x: number, z: number) => number) | null = null;
export function setWetMask(fn: ((x: number, z: number) => number) | null) { wetMask = fn; }
export function wetAt(x: number, z: number) { return wetMask ? wetMask(x, z) : 1; }
/** Unit streak geometry: lying on the ground, width 1 along x, length 1 from z = 0 to z = 1. */
export const streakGeometry = (() => { let g: THREE.BufferGeometry | null = null; return () => (g ??= new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2).translate(0, 0, 0.5)); })();
/** One call per frame: hand out the real lights, then let every car hide the pools it no longer needs. */
export function updateCarLights(pool: CarLightPool, cars: readonly Lightable[], cam: THREE.Vector3, extra: LightCandidate[] = []) {
  const mine = cars.map((c) => c.lightCandidate(cam));
  const cands = mine.filter((k): k is LightCandidate => !!k).concat(extra);
  pool.assign(cands);
  // streak brightness: wet roads at night (shared materials, one update per frame)
  const sm = streakMaterials(), lvl = wetness * groundLightLevel();
  streakCols.get(sm.head).value.setHex(0xffe2b0).multiplyScalar(0.55 * lvl); streakCols.get(sm.tail).value.setHex(0x9a1408).multiplyScalar(0.5 * lvl); streakCols.get(sm.brake).value.setHex(0xff2810).multiplyScalar(0.7 * lvl);
  cars.forEach((c, i) => { const k = mine[i]; c.setRealLights(!!k && pool.litHead.has(k.key), !!k && pool.litRear.has(k.key)); c.updateReflections?.(cam, lvl); });
}
