/**
 * A small wonder (narrative/WONDERS.md, 9): a bolt of green silk comes down on a rope from a fourth-floor window on W 38th and opens on the way, ten yards of it
 * out over the traffic; then it is hauled in again. One strip, one draw, 60 x 7 points moved on the processor, and nothing at all while it isn't out.
 *   const silk = new FallingSilk(); scene.add(silk.root); silk.start({ x, y, z, out: [ox, oz] });   // the sill, and the way the wall faces
 *   silk.update(dt, wind);  silk.out  // wind 0..1; sim's cars slow while it is out
 * The cloth cannot stretch: its middle line is walked from the sill step by step, each step the same length, only its direction swings in the wind.
 */
import * as THREE from 'three/webgpu'; import { SHADOW_ONLY_LAYER } from '../../render/warmup';

export const YARDS = 9.14, WIDE = 0.91, DROP = 2.1, HANG = 24, HAUL = 9, LOWEST = 3.4;
const SEG = 60, ACROSS = 6;
const smooth = (a: number, b: number, v: number) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
/** how much is out of the window, m, and whether the end still hangs from its core */
export function lengthOut(t: number): number { return t < 0 ? 0 : t < DROP ? YARDS * Math.pow(t / DROP, 1.7) : t < DROP + HANG ? YARDS : YARDS * (1 - smooth(DROP + HANG, DROP + HANG + HAUL, t)); }
/** the middle line: `n` + 1 points [out from the wall, height over the sill (negative), sideways], evenly `L / n` apart */
export function middle(t: number, wind: number, n = SEG, L = lengthOut(t)): [number, number, number][] {
  const free = smooth(DROP, DROP + 1.6, t) * (1 - 0.5 * smooth(DROP + HANG, DROP + HANG + HAUL, t)), gust = wind * (0.72 + 0.28 * Math.sin(t * 0.83) * Math.sin(t * 0.31 + 1)), ds = L / n, pts: [number, number, number][] = [[0.12, 0.02, 0]];
  for (let i = 1; i <= n; i++) {
    const s = ((i - 0.5) / n) * L, f = s / YARDS;
    // from straight down: the wind leans it out, more toward the light end; two waves run down it and grow as they go
    const lean = 0.16 + free * gust * (0.35 + 0.75 * f) + (0.05 + 0.34 * free * gust) * f * Math.sin(s * 1.35 - t * 3.1) + 0.16 * free * f * f * Math.sin(s * 3.3 - t * 6.4 + 0.7), side = free * (0.12 + 0.3 * gust) * Math.sin(s * 0.55 - t * 1.25) * (0.3 + f) + 0.04 * Math.sin(t * 0.9);
    const c = Math.cos(side), p = pts[i - 1]; pts.push([p[0] + Math.sin(lean) * c * ds, p[1] - Math.cos(lean) * c * ds, p[2] + Math.sin(side) * ds]);
  }
  return pts;
}

export class FallingSilk {
  readonly root = new THREE.Group();
  out = false;
  private t = -1; private cloth: THREE.Mesh | null = null; private core!: THREE.Mesh; private rope!: THREE.Mesh; private shade!: THREE.Mesh;
  /** toward the sun, length 1; whoever runs it keeps this current */ readonly sun = new THREE.Vector3(0.4, 0.8, 0.45);
  private from = { x: 0, y: 0, z: 0, out: [0, 1] as [number, number], ground: 0 };
  constructor() { this.root.name = 'fallingSilk'; this.root.visible = false; }
  /** x, y, z: the middle of the sill; out: the way the wall faces; ground: the sidewalk's height under it */
  start(at: { x: number; y: number; z: number; out: [number, number]; ground?: number }) {
    if (!this.cloth) this.build(); const l = Math.hypot(...at.out) || 1; this.from = { x: at.x, y: at.y, z: at.z, out: [at.out[0] / l, at.out[1] / l], ground: at.ground ?? at.y - 12.5 }; this.t = 0; this.out = this.root.visible = true; this.lay(0, 0);
  }
  stop() { this.out = this.root.visible = false; this.t = -1; }
  update(dt: number, wind = 0.5) { if (!this.out) return; this.t += Math.min(dt, 0.1); if (this.t > DROP + HANG + HAUL) return this.stop(); this.lay(this.t, Math.min(1, Math.max(0, wind))); }
  /** for pictures: as it is `t` seconds after the start */
  show(t: number, wind = 0.5) { this.t = t; this.lay(t, wind); }
  private build() {
    const g = new THREE.BufferGeometry(), n = (SEG + 1) * (ACROSS + 1), uv = new Float32Array(n * 2), idx: number[] = [], w = ACROSS + 1;
    for (let i = 0; i <= SEG; i++) for (let j = 0; j <= ACROSS; j++) { uv.set([j / ACROSS, i / SEG], (i * w + j) * 2); if (i < SEG && j < ACROSS) { const a = i * w + j; idx.push(a, a + w, a + 1, a + 1, a + w, a + w + 1); } }
    const pos = new THREE.BufferAttribute(new Float32Array(n * 3), 3); pos.setUsage(THREE.DynamicDrawUsage); g.setAttribute('position', pos); g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(n * 3), 3)); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); g.setIndex(idx);
    const silk = new THREE.MeshPhysicalNodeMaterial({ color: new THREE.Color().setRGB(0.035, 0.25, 0.115), roughness: 0.42, side: THREE.DoubleSide, sheen: 0.6, sheenRoughness: 0.35, sheenColor: new THREE.Color().setRGB(0.3, 0.6, 0.4) }); silk.name = 'silk';
    this.cloth = new THREE.Mesh(g, silk); this.cloth.receiveShadow = true; this.cloth.frustumCulled = false;
    // the same strip a hand's breadth further from the sun throws the shadow: thrown by itself, it striped itself
    this.shade = new THREE.Mesh(g, silk); this.shade.castShadow = true; this.shade.frustumCulled = false; this.shade.layers.set(SHADOW_ONLY_LAYER); this.root.add(this.shade);
    this.core = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, WIDE + 0.06, 14), new THREE.MeshStandardNodeMaterial({ color: new THREE.Color().setRGB(0.05, 0.25, 0.125), roughness: 0.6 })); this.core.castShadow = true;
    this.rope = new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.011, 1, 5), new THREE.MeshStandardNodeMaterial({ color: new THREE.Color().setRGB(0.3, 0.24, 0.15), roughness: 0.95 })); this.root.add(this.cloth, this.core, this.rope);
  }
  private lay(t: number, wind: number) {
    this.shade.position.copy(this.sun).multiplyScalar(-0.18);
    const { x, y, z, out: [ox, oz], ground } = this.from, L = Math.max(0.02, lengthOut(t)), M = middle(t, wind, SEG, L), P = this.cloth!.geometry.attributes.position as THREE.BufferAttribute, free = smooth(DROP, DROP + 1.6, t), W = (a: number, b: number, c: number): [number, number, number] => [x + ox * a - oz * c, Math.max(ground + LOWEST, y + b), z + oz * a + ox * c];
    for (let i = 0; i <= SEG; i++) { const m = M[i], a = M[Math.max(0, i - 1)], b = M[Math.min(SEG, i + 1)], da = b[0] - a[0], db = b[1] - a[1], l = Math.hypot(da, db) || 1, f = (i / SEG) * (L / YARDS), curl = free * (0.10 + 0.10 * Math.sin(f * 9 - t * 2.3)) * (0.2 + f), twist = free * 0.5 * f * Math.sin(f * 4 - t * 1.6);
      for (let j = 0; j <= ACROSS; j++) { const q = (j / ACROSS - 0.5) * 2, half = (WIDE / 2) * (1 - 0.12 * free * f), lift = curl * (q * q - 0.35) + 0.035 * free * Math.sin(q * 5 + f * 26 - t * 4) * f + Math.sin(twist) * q * half; // across: a shallow trough, small ripples, a slow twist
        P.setXYZ(i * (ACROSS + 1) + j, ...W(m[0] - (db / l) * lift, m[1] + (da / l) * lift, m[2] + q * half * Math.cos(twist))); } }
    P.needsUpdate = true; this.cloth!.geometry.computeVertexNormals(); (this.cloth!.geometry.attributes.normal as THREE.BufferAttribute).needsUpdate = true;
    // the core: fat with cloth at the sill, bare board when all of it is off; the men below take it, and it is gone from the rope when the hauling starts
    const down = t < DROP ? L : L + (y - ground - 1.1 - YARDS) * smooth(DROP, DROP + 3.2, t), r = Math.sqrt(0.03 ** 2 + (0.105 ** 2 - 0.03 ** 2) * (1 - Math.min(1, L / YARDS))), end = M[SEG], c = t < DROP ? W(end[0] + r, end[1] - r, end[2]) : [x + ox * 0.45, y - down, z + oz * 0.45] as [number, number, number];
    this.core.visible = this.rope.visible = t < DROP + 7; this.core.scale.set(r, 1, r); this.core.position.set(...c); this.core.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(-oz, 0, ox));
    const top = new THREE.Vector3(x + ox * 0.5, y + 0.85, z + oz * 0.5), v = new THREE.Vector3(...c).sub(top), len = v.length(); this.rope.scale.set(1, len, 1); this.rope.position.copy(top).addScaledVector(v, 0.5); this.rope.quaternion.setFromUnitVectors(new THREE.Vector3(0, -1, 0), v.normalize());
  }
}
