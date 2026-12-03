/**
 * A park carriage (ours, generated): an open four-wheeler of the kind that worked Central Park South in the
 * 1970s. A low "boat" body hung on elliptic springs, a passenger seat for two under a folding leather hood
 * (calash), a raised driver's box with a curved leather dash, a carriage lamp each side of the box, wooden
 * spoked wheels with iron tyres, a fifth-wheel turntable at the front, and shafts that ride in the horse's
 * shaft tugs. No maker's design is copied: the proportions are generic to the type.
 *
 *   const c = new Carriage({ seed: 3 });
 *   scene.add(c.object);
 *   c.hitch(horse);                     // a Horse with tack 'carriage': shafts on its tugs, traces to the singletree
 *   each frame, after horse.update:  c.update(dt);
 *   c.anchors()                         // driver's seat, passenger seats, step (world), for characters
 *
 * Kinematics: the shafts are held by the tugs, so the front axle turns with the horse; the body pivots on the
 * fifth wheel and its rear axle trails it (a trailer). The horse moves; the carriage follows. Wheels spin with
 * the distance rolled. Physics (Rapier collisions, a runaway) comes later.
 */
import * as THREE from 'three/webgpu';
import { color, float, vec3, mix, smoothstep, positionLocal, length, bumpMap, mx_noise_float, mx_fractal_noise_float, mx_worley_noise_float, positionView } from 'three/tsl';
import type { Horse } from '../horse/Horse';
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type N = any;

/** front and rear wheel radius, wheelbase, track (m) */
export const CARRIAGE_DIMS = { rf: 0.44, rr: 0.57, wb: 1.78, trackF: 1.2, trackR: 1.34 };

export interface CarriageLivery { body: number; wheels: number; trim: number; seat: number; hood: number }
const LIVERIES: CarriageLivery[] = [
  { body: 0x12302a, wheels: 0xc9a227, trim: 0xd8c48a, seat: 0x5a1420, hood: 0x15130f }, // deep green, primrose wheels
  { body: 0x16151a, wheels: 0x8a1c18, trim: 0xc8a050, seat: 0x6a1a24, hood: 0x121010 }, // black, carmine wheels
  { body: 0x3a0f16, wheels: 0x16151a, trim: 0xc8a050, seat: 0x2a3a5a, hood: 0x141210 }, // claret, black wheels, blue cloth
  { body: 0xe8e2d4, wheels: 0xe8e2d4, trim: 0xc8a050, seat: 0x7a1a24, hood: 0x16130f }, // white wedding carriage
];

type Slot = 'paint' | 'wheel' | 'iron' | 'brass' | 'leather' | 'cloth' | 'glass' | 'wood';

/** Accumulates transformed geometries per material slot, then merges each slot into one geometry. */
class Acc {
  private parts = new Map<Slot, THREE.BufferGeometry[]>();
  add(slot: Slot, g: THREE.BufferGeometry, m?: THREE.Matrix4) {
    const q = g.index ? g.toNonIndexed() : g.clone();
    q.deleteAttribute('uv');
    if (m) q.applyMatrix4(m);
    if (!q.getAttribute('normal')) q.computeVertexNormals();
    (this.parts.get(slot) ?? this.parts.set(slot, []).get(slot)!).push(q);
    g.dispose();
  }
  build(mats: Record<Slot, THREE.Material>, parent: THREE.Object3D) {
    for (const [slot, gs] of this.parts) {
      let n = 0; for (const g of gs) n += g.getAttribute('position').count;
      const pos = new Float32Array(n * 3), nrm = new Float32Array(n * 3);
      let o = 0;
      for (const g of gs) { pos.set(g.getAttribute('position').array as Float32Array, o * 3); nrm.set(g.getAttribute('normal').array as Float32Array, o * 3); o += g.getAttribute('position').count; g.dispose(); }
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('normal', new THREE.BufferAttribute(nrm, 3));
      const mesh = new THREE.Mesh(geo, mats[slot]); mesh.castShadow = true; mesh.receiveShadow = true;
      parent.add(mesh);
    }
    this.parts.clear();
  }
}

const M4 = () => new THREE.Matrix4();
const T = (x: number, y: number, z: number) => M4().makeTranslation(x, y, z);
const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
/** a tube through points (Catmull-Rom), optionally tapering */
function tube(pts: THREE.Vector3[], r: number, seg = 24, radial = 8, closed = false) {
  return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, closed, 'centripetal'), seg, r, radial, closed);
}
/** a box from its centre and size, then rotated */
function box(sx: number, sy: number, sz: number) { return new THREE.BoxGeometry(sx, sy, sz); }

/** A carriage wheel about the x axis: hub, dished spokes, felloe and iron tyre; centred on the origin. */
function wheel(acc: Acc, m: THREE.Matrix4, r: number, spokes: number, side: number) {
  const fw = 0.05, fd = 0.06; // felloe width (along the axle) and depth
  // felloe: a ring of rectangular section (lathe of a rectangle about x)
  const fel = new THREE.LatheGeometry([new THREE.Vector2(r - 0.012 - fd, -fw / 2), new THREE.Vector2(r - 0.012, -fw / 2), new THREE.Vector2(r - 0.012, fw / 2), new THREE.Vector2(r - 0.012 - fd, fw / 2), new THREE.Vector2(r - 0.012 - fd, -fw / 2)], 64);
  const toX = M4().makeRotationZ(-Math.PI / 2);
  acc.add('wheel', fel, m.clone().multiply(toX));
  // iron tyre, slightly rounded
  const tyre = new THREE.LatheGeometry([new THREE.Vector2(r - 0.012, -fw / 2 - 0.002), new THREE.Vector2(r - 0.002, -fw / 2 + 0.004), new THREE.Vector2(r, 0), new THREE.Vector2(r - 0.002, fw / 2 - 0.004), new THREE.Vector2(r - 0.012, fw / 2 + 0.002)], 64);
  acc.add('iron', tyre, m.clone().multiply(toX));
  // hub: a turned barrel with an iron band each end and a nut cap outboard
  const hub: THREE.Vector2[] = [];
  const hl = 0.2, hr = 0.065;
  for (let i = 0; i <= 10; i++) { const t = i / 10; hub.push(new THREE.Vector2(hr * (0.75 + 0.25 * Math.sin(Math.PI * t)), (t - 0.5) * hl)); }
  acc.add('wheel', new THREE.LatheGeometry(hub, 20), m.clone().multiply(toX));
  for (const e of [-1, 1]) acc.add('iron', new THREE.CylinderGeometry(hr * 0.8, hr * 0.8, 0.02, 20).rotateZ(Math.PI / 2).translate(e * hl * 0.48, 0, 0), m);
  acc.add('brass', new THREE.CylinderGeometry(0.035, 0.045, 0.05, 16).rotateZ(Math.PI / 2).translate(side * (hl / 2 + 0.02), 0, 0), m);
  // spokes: tapered, dished outward a little (the hub sits inboard of the rim plane)
  const dish = 0.035 * side;
  for (let i = 0; i < spokes; i++) {
    const a = (i / spokes) * Math.PI * 2;
    const len = r - 0.012 - fd - hr * 0.9;
    const g = new THREE.CylinderGeometry(0.011, 0.017, len, 6);
    g.scale(1, 1, 1.6); // oval section, deeper fore-and-aft
    g.translate(0, hr * 0.9 + len / 2, 0);
    const tilt = Math.atan2(dish, len);
    const sm = M4().makeRotationX(a).multiply(M4().makeRotationZ(-tilt)).premultiply(T(-dish * 0.5, 0, 0));
    acc.add('wheel', g, m.clone().multiply(sm));
  }
}

/** an elliptic (double leaf) spring along `axis` ('x' or 'z'), centred at c, of length L and opening h */
function ellipticSpring(acc: Acc, c: THREE.Vector3, L: number, h: number, axis: 'x' | 'z', leaves = 4) {
  for (const s of [-1, 1]) for (let l = 0; l < leaves; l++) {
    const len = L * (1 - l * 0.17), pts: THREE.Vector3[] = [];
    for (let i = 0; i <= 10; i++) {
      const t = i / 10 - 0.5, y = s * (h / 2 - l * 0.008) * (1 - 4 * t * t) ;
      pts.push(axis === 'z' ? V(c.x, c.y + y, c.z + t * len) : V(c.x + t * len, c.y + y, c.z));
    }
    const g = tube(pts, 0.006, 16, 4);
    g.scale(axis === 'z' ? 3.5 : 1, 1, axis === 'x' ? 3.5 : 1);
    // scaling about the origin moved it: put it back over c
    const off = axis === 'z' ? V(c.x * (1 - 3.5), 0, 0) : V(0, 0, c.z * (1 - 3.5));
    acc.add('iron', g, T(off.x, off.y, off.z));
  }
}

/**
 * Weathering for a working carriage (procedural, in each mesh's own frame: the body's is the ground under the
 * fifth wheel, a wheel's is its hub, so mud stays on the rim as it turns): road dirt rising up the lower panels,
 * polish swirls and scratches in the varnish, wood grain, creased leather, tarnished brass, dull iron.
 */
function weather(m: Record<Slot, THREE.Material>, L: CarriageLivery) {
  const p = positionLocal as N, fbm = (q: N, o = 3) => (mx_fractal_noise_float(q, o) as N).mul(0.5).add(0.5);
  const near = (a: number, b: number) => smoothstep(float(b), float(a), (positionView as N).z.negate()) as N;
  const dust = color(0x6e6352), mud = color(0x4e4234);
  // paint: road dirt from the sills up, patchy; swirls and fine scratches in the clearcoat; a faint orange peel
  {
    const pm = m.paint as THREE.MeshPhysicalNodeMaterial;
    const dirt = (smoothstep(float(1.15), float(0.55), p.y) as N).mul(fbm(p.mul(3.2)).mul(1.2).add(0.25)).clamp(0, 1);
    pm.colorNode = mix(color(L.body), dust, dirt.mul(0.7)) as N;
    const swirl = (mx_noise_float(p.mul(vec3(38, 38, 38))) as N).abs();
    pm.roughnessNode = float(0.3).add(swirl.mul(0.1)).add(dirt.mul(0.45)).clamp(0.2, 0.9) as N;
    pm.clearcoatRoughnessNode = float(0.08).add(swirl.mul(0.14)).add(dirt.mul(0.5)) as N;
    pm.normalNode = bumpMap((mx_noise_float(p.mul(55)) as N).mul(0.00035).mul(near(0.4, 4))) as N;
  }
  // wheels: mud thickening toward the rim, grime round the hub (radius in the hub's frame)
  {
    const wm = m.wheel as THREE.MeshPhysicalNodeMaterial;
    const r = length(vec3(0, p.y, p.z)) as N;
    const rim = (smoothstep(float(0.16), float(0.42), r) as N).mul(fbm(p.mul(9)).mul(0.9).add(0.45)).clamp(0, 1);
    const hub = smoothstep(float(0.12), float(0.06), r) as N;
    wm.colorNode = mix(mix(color(L.wheels), mud, rim.mul(0.85)), color(0x2a241c), hub.mul(0.5)) as N;
    wm.roughnessNode = float(0.36).add(rim.mul(0.5)).add(hub.mul(0.2)).clamp(0.2, 0.95) as N;
    wm.clearcoatNode = float(0.7).mul(float(1).sub(rim)) as N;
  }
  // wood (shafts, footboard, whip): grain along the length, a varnish that has worn on the shafts' tops
  {
    const wd = m.wood as THREE.MeshPhysicalNodeMaterial;
    const grain = (mx_noise_float(p.mul(vec3(70, 70, 3.5))) as N).mul(0.5).add(0.5);
    const fig = (mx_noise_float(p.mul(vec3(9, 9, 0.8))) as N).mul(0.5).add(0.5);
    wd.colorNode = color(0x4a2e1a).mul(grain.mul(0.28).add(0.82).mul(fig.mul(0.2).add(0.9))) as N;
    wd.roughnessNode = float(0.42).add(grain.mul(0.15)).add(fbm(p.mul(6)).mul(0.15)) as N;
    wd.normalNode = bumpMap(grain.mul(0.0006).mul(near(0.4, 5))) as N;
  }
  // leather (hood, dash, fenders): creases (cells), the raised parts rubbed lighter and glossier
  {
    const lm = m.leather as THREE.MeshPhysicalNodeMaterial;
    const cr = (mx_worley_noise_float(p.mul(22)) as N).clamp(0, 1);
    const rub = fbm(p.mul(4.5));
    lm.colorNode = color(L.hood).mul(rub.mul(0.35).add(0.85)).add(vec3(0.012, 0.01, 0.008).mul(cr)) as N;
    lm.roughnessNode = float(0.62).sub(rub.mul(0.18)).add(cr.mul(0.12)) as N;
    lm.normalNode = bumpMap(cr.mul(0.0008).mul(near(0.4, 5))) as N;
  }
  // cloth: a little fading and pile variation
  { const cm = m.cloth as THREE.MeshPhysicalNodeMaterial; cm.colorNode = color(L.seat).mul(fbm(p.mul(14)).mul(0.18).add(0.9)) as N; }
  // iron: dull, rust bloom in patches
  {
    const im = m.iron as THREE.MeshStandardNodeMaterial, rust = (smoothstep(float(0.62), float(0.8), fbm(p.mul(7), 4)) as N);
    im.colorNode = mix(color(0x1a1a1a), color(0x4a2a18), rust.mul(0.6)) as N;
    im.roughnessNode = float(0.5).add(fbm(p.mul(20)).mul(0.2)).add(rust.mul(0.25)) as N;
    im.metalnessNode = float(0.6).sub(rust.mul(0.45)) as N;
  }
  // brass: polished where hands go, tarnished brown-green elsewhere
  {
    const bm = m.brass as THREE.MeshStandardNodeMaterial, tar = smoothstep(float(0.45), float(0.75), fbm(p.mul(11))) as N;
    bm.colorNode = mix(color(L.trim), color(0x6a5a32), tar.mul(0.55)) as N;
    bm.roughnessNode = float(0.22).add(tar.mul(0.3)) as N;
  }
}

/** the fifth wheel's turn limit either way (rad): about 37 degrees */
export const FIFTH_WHEEL_LOCK = 0.65;
export const SHAFT_R = 0.024;
/** shafts' half-spread at the couplings on the front axle (m) */
export const SHAFT_X0 = 0.58;
/**
 * A shaft's centreline (shafts-group frame: origin at the couplings, -z forward), from the coupling to the tip.
 * Nearly straight: it flares out just behind the tug, so the hip and stifle stay inside it at every gait
 * phase, and keeps the tug's height past the quarters before dropping to the axle.
 */
export function shaftCenterline(tx: number, ty: number, D: number, s: number, cy = 0.82, cz = -0.3): [number, number, number][] {
  const L = D + cz, out: [number, number, number][] = [];
  for (let i = 0; i <= 8; i++) {
    const f = 1 - i / 8; // 1 at the coupling, 0 at the tug
    out.push([s * (tx + (SHAFT_X0 - tx) * Math.pow(f, 0.6)), (ty - cy) * (1 - Math.pow(f, 1.8)), -L * (1 - f)]);
  }
  out.push([s * (tx - 0.025), ty - cy - 0.03, -L - 0.55]);
  return out;
}

export interface CarriageOptions { seed?: number; livery?: number; hood?: 'up' | 'down' }

export class Carriage {
  readonly object = new THREE.Group();
  /** the front axle, turntable, shafts and singletree: turns with the horse about the fifth wheel (origin) */
  readonly front = new THREE.Group();
  /** the shafts and singletree: pitch about the shaft couplings to follow the tugs up and down */
  readonly shafts = new THREE.Group();
  readonly body = new THREE.Group();
  private wheelsF: THREE.Group[] = [];
  private wheelsR: THREE.Group[] = [];
  private mats: THREE.Material[] = [];
  horse: Horse | null = null;
  private rear = new THREE.Vector3();
  private kp = new THREE.Vector3();
  private spinF = 0; private spinR = 0;
  private tug = { x: 0.3, y: 1.2, z: -0.3 }; // the horse's shaft tugs, in its own frame (set on hitch)
  private D = 2.0;   // horizontal distance tug → fifth wheel
  readonly livery: CarriageLivery;
  /** the shafts' coupling axis (front-group frame) */
  private couple = new THREE.Vector3(0, 0.6, -0.3);
  private bob = 0;
  private shaftLen = 0;
  heightAt: (x: number, z: number) => number = () => 0;

  constructor(readonly o: CarriageOptions = {}) {
    const seed = o.seed ?? 1;
    this.livery = LIVERIES[(o.livery ?? seed) % LIVERIES.length];
    const L = this.livery;
    const mats: Record<Slot, THREE.Material> = {
      paint: new THREE.MeshPhysicalNodeMaterial({ color: L.body, roughness: 0.32, metalness: 0, clearcoat: 1, clearcoatRoughness: 0.12 }),
      wheel: new THREE.MeshPhysicalNodeMaterial({ color: L.wheels, roughness: 0.38, metalness: 0, clearcoat: 0.7, clearcoatRoughness: 0.2 }),
      wood: new THREE.MeshPhysicalNodeMaterial({ color: 0x4a2e1a, roughness: 0.45, metalness: 0, clearcoat: 0.6, clearcoatRoughness: 0.25 }),
      iron: new THREE.MeshStandardNodeMaterial({ color: 0x1a1a1a, roughness: 0.55, metalness: 0.6 }),
      brass: new THREE.MeshStandardNodeMaterial({ color: L.trim, roughness: 0.25, metalness: 1 }),
      leather: new THREE.MeshPhysicalNodeMaterial({ color: L.hood, roughness: 0.45, metalness: 0, sheen: 0.2, side: THREE.DoubleSide }),
      cloth: new THREE.MeshPhysicalNodeMaterial({ color: L.seat, roughness: 0.85, metalness: 0, sheen: 0.6, sheenRoughness: 0.5, sheenColor: new THREE.Color(L.seat).multiplyScalar(1.6) }),
      glass: new THREE.MeshPhysicalNodeMaterial({ color: 0xfff4dc, roughness: 0.05, metalness: 0, transparent: true, opacity: 0.35, emissive: 0x000000 }),
    };
    weather(mats, L);
    this.mats = Object.values(mats);
    const { rf, rr, wb, trackF, trackR } = CARRIAGE_DIMS;

    // ---------------------------------------------------------------- body (sprung): origin at the fifth wheel, on the ground
    const acc = new Acc();
    const W = 0.5; // half width of the body
    // side panels: a boat profile — low footwell between the box and the seat, sweeping up to the seat's arm
    const profileTop = (z: number) => z < 0.55 ? 1.12 : z < 1.25 ? 1.12 - (z - 0.55) * 0.3 : Math.min(1.3, 0.91 + (z - 1.25) * 0.7);
    const profileBot = (z: number) => z < 0.55 ? 0.92 : z < 0.75 ? 0.92 - (z - 0.55) * 1.4 : z < 1.45 ? 0.64 : 0.64 + (z - 1.45) * 0.45;
    const z0 = 0.5, z1 = 2.18;
    for (const s of [-1, 1]) {
      const n = 36, pos: number[] = [], idx: number[] = [];
      for (let i = 0; i <= n; i++) {
        const z = z0 + (i / n) * (z1 - z0);
        const bulge = 0.025 * Math.sin(Math.PI * (i / n));
        for (const [y, inn] of [[profileBot(z), 0], [profileTop(z), 0], [profileTop(z), 1], [profileBot(z), 1]] as const) pos.push(s * (W + bulge - inn * 0.03), y, z);
      }
      for (let i = 0; i < n; i++) for (let j = 0; j < 4; j++) {
        const a = i * 4 + j, b = i * 4 + ((j + 1) % 4), c = a + 4, d = b + 4;
        if (s > 0) idx.push(a, c, b, b, c, d); else idx.push(a, b, c, b, d, c);
      }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
      acc.add('paint', g);
      // a fine line along the panel's top and a moulding along its waist
      const top: THREE.Vector3[] = [], waist: THREE.Vector3[] = [];
      for (let i = 0; i <= 16; i++) { const z = z0 + 0.02 + (i / 16) * (z1 - z0 - 0.04); top.push(V(s * (W + 0.02 + 0.02 * Math.sin(Math.PI * i / 16)), profileTop(z) + 0.008, z)); waist.push(V(s * (W + 0.028 + 0.025 * Math.sin(Math.PI * i / 16)), (profileTop(z) + profileBot(z)) / 2 + 0.02, z)); }
      acc.add('brass', tube(top, 0.009, 48, 5));
      acc.add('brass', tube(waist, 0.004, 48, 4));
    }
    // floor, front board (under the box) and back panel
    acc.add('paint', box(2 * W, 0.03, 0.75), T(0, 0.65, 1.1));
    acc.add('paint', box(2 * W, 0.5, 0.03), T(0, 0.88, 0.5));
    acc.add('paint', box(2 * W - 0.02, 0.55, 0.03), T(0, 1.0, 2.17));
    // passenger seat: a box with a tufted cushion and a buttoned, rolled back
    acc.add('paint', box(2 * W - 0.04, 0.3, 0.5), T(0, 0.83, 1.88));
    const cushion = new THREE.BoxGeometry(2 * W - 0.06, 0.12, 0.52, 10, 1, 6);
    { const p = cushion.getAttribute('position'); for (let i = 0; i < p.count; i++) { const y = p.getY(i); if (y > 0) p.setY(i, y + 0.02 * Math.cos(p.getX(i) * 9) * Math.cos(p.getZ(i) * 11)); } cushion.computeVertexNormals(); }
    acc.add('cloth', cushion, T(0, 1.04, 1.85));
    const back = new THREE.BoxGeometry(2 * W - 0.06, 0.48, 0.1, 10, 6, 1);
    { const p = back.getAttribute('position'); for (let i = 0; i < p.count; i++) { const z = p.getZ(i); if (z < 0) p.setZ(i, z - 0.02 * Math.abs(Math.cos(p.getX(i) * 10) * Math.cos(p.getY(i) * 12))); } back.computeVertexNormals(); }
    acc.add('cloth', back, M4().makeRotationX(-0.22).premultiply(T(0, 1.32, 2.1)));
    acc.add('cloth', tube([V(-W + 0.03, 1.56, 2.16), V(0, 1.58, 2.17), V(W - 0.03, 1.56, 2.16)], 0.045, 12, 10));
    // footwell carpet
    acc.add('cloth', box(2 * W - 0.06, 0.012, 0.6), T(0, 0.672, 1.05));
    // ---- the driver's box: an iron frame up from the front of the body, a cushioned seat, a curved dash, footboard
    const bz0 = 0.02, bz1 = 0.42, by = 1.52;
    acc.add('paint', box(1.0, 0.36, bz1 - bz0), T(0, by - 0.2, (bz0 + bz1) / 2));
    for (const s of [-1, 1]) for (const z of [bz0 + 0.04, bz1 - 0.04]) acc.add('iron', tube([V(s * 0.42, 0.9, z + 0.05), V(s * 0.44, 1.15, z), V(s * 0.45, by - 0.36, z)], 0.014, 8, 6));
    const dseat = new THREE.BoxGeometry(1.02, 0.1, 0.44, 8, 1, 4);
    { const p = dseat.getAttribute('position'); for (let i = 0; i < p.count; i++) if (p.getY(i) > 0) p.setY(i, p.getY(i) + 0.015 * Math.cos(p.getX(i) * 8)); dseat.computeVertexNormals(); }
    acc.add('cloth', dseat, T(0, by + 0.04, (bz0 + bz1) / 2 + 0.02));
    // driver's seat rail (brass) round the back and sides
    acc.add('brass', tube([V(-0.5, by + 0.1, bz0 + 0.06), V(-0.5, by + 0.22, bz1 - 0.02), V(0, by + 0.25, bz1 + 0.02), V(0.5, by + 0.22, bz1 - 0.02), V(0.5, by + 0.1, bz0 + 0.06)], 0.01, 40, 6));
    // footboard and the dash: a leather panel in an iron frame curving up and forward
    acc.add('wood', box(1.04, 0.025, 0.42), T(0, 1.1, -0.25));
    for (const s of [-1, 1]) {
      acc.add('iron', tube([V(s * 0.5, 1.1, -0.02), V(s * 0.5, 1.1, -0.46)], 0.012, 4, 6));
      // a stay from the front board up under the footboard's leading edge
      acc.add('iron', tube([V(s * 0.45, 0.9, 0.5), V(s * 0.47, 0.98, 0.1), V(s * 0.5, 1.09, -0.42)], 0.011, 10, 6));
    }
    {
      const n = 12, m = 10, pos: number[] = [], idx: number[] = [];
      for (let i = 0; i <= n; i++) for (let j = 0; j <= m; j++) {
        const t = i / n, x = (j / m - 0.5) * 1.0;
        pos.push(x * (1 + 0.06 * t), 1.1 + t * 0.58, -0.46 - 0.16 * Math.sin(t * Math.PI * 0.6) + 0.04 * t * t);
      }
      for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const a = i * (m + 1) + j, b = a + m + 1; idx.push(a, b, a + 1, a + 1, b, b + 1); }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
      acc.add('leather', g);
      const rim: THREE.Vector3[] = [];
      for (let j = 0; j <= 10; j++) { const x = (j / 10 - 0.5) * 1.06; rim.push(V(x, 1.68 + 0.02 * Math.cos((j / 10 - 0.5) * 3), -0.58)); }
      acc.add('iron', tube([V(-0.5, 1.1, -0.46), V(-0.52, 1.4, -0.6), ...rim, V(0.52, 1.4, -0.6), V(0.5, 1.1, -0.46)], 0.01, 60, 6));
    }
    // whip socket (brass) at the right of the dash
    acc.add('brass', new THREE.CylinderGeometry(0.018, 0.014, 0.18, 10), T(0.48, 1.62, -0.05));
    acc.add('wood', tube([V(0.48, 1.7, -0.05), V(0.5, 2.3, 0.05), V(0.56, 2.9, 0.25)], 0.006, 12, 5));
    // carriage lamps on brackets either side of the box: square lanterns, glass sides, brass tops and a chimney
    const lamp = (s: number) => {
      const c = V(s * 0.6, 1.5, 0.1);
      acc.add('iron', tube([V(s * 0.45, 1.36, 0.12), V(s * 0.56, 1.37, 0.11), V(c.x, c.y - 0.12, c.z)], 0.01, 8, 5));
      acc.add('paint', box(0.11, 0.025, 0.11), T(c.x, c.y - 0.11, c.z));
      for (const [dx, dz] of [[0, -0.05], [0, 0.05], [-0.05, 0], [0.05, 0]] as const) acc.add('glass', box(dz ? 0.1 : 0.004, 0.17, dz ? 0.004 : 0.1), T(c.x + dx, c.y, c.z + dz));
      for (const [dx, dz] of [[-0.052, -0.052], [0.052, -0.052], [-0.052, 0.052], [0.052, 0.052]]) acc.add('brass', box(0.012, 0.18, 0.012), T(c.x + dx, c.y, c.z + dz));
      acc.add('brass', new THREE.ConeGeometry(0.085, 0.07, 4, 1).rotateY(Math.PI / 4), T(c.x, c.y + 0.12, c.z));
      acc.add('brass', new THREE.CylinderGeometry(0.018, 0.022, 0.07, 10), T(c.x, c.y + 0.18, c.z));
      acc.add('brass', new THREE.SphereGeometry(0.022, 10, 6), T(c.x, c.y + 0.23, c.z));
    };
    lamp(-1); lamp(1);
    // steps: an iron step plate hung from the body each side, ahead of the rear wheel
    for (const s of [-1, 1]) {
      acc.add('iron', tube([V(s * 0.5, 0.66, 1.12), V(s * 0.6, 0.5, 1.1), V(s * 0.64, 0.38, 1.1)], 0.01, 8, 5));
      acc.add('iron', box(0.14, 0.012, 0.2), T(s * 0.66, 0.37, 1.1));
    }
    // ---- calash hood over the passenger seat: black leather on four bows, closed quarters at the sides
    if ((o.hood ?? 'up') === 'up') {
      const prof = (p: number) => V(0, 1.22 + 0.66 * Math.sin(p), 2.16 - 0.56 * (1 - Math.cos(p)));
      const pMax = 0.74 * Math.PI, n = 18, m = 14, pos: number[] = [], idx: number[] = [];
      for (let i = 0; i <= n; i++) for (let j = 0; j <= m; j++) {
        const pr = prof((i / n) * pMax), x = (j / m - 0.5) * 2 * (W + 0.02);
        // the leather sags a little between the bows
        const sag = 0.012 * Math.abs(Math.sin((i / n) * Math.PI * 3));
        pos.push(x, pr.y - sag * 0.6, pr.z + sag * 0.3);
      }
      for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const a = i * (m + 1) + j, b = a + m + 1; idx.push(a, b, a + 1, a + 1, b, b + 1); }
      let g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
      acc.add('leather', g);
      // quarters: fans from the hood's pivot to the profile, the rear two-thirds closed
      for (const s of [-1, 1]) {
        const piv = V(s * (W + 0.02), 1.22, 1.82), qp: number[] = [], qi: number[] = [];
        qp.push(piv.x, piv.y, piv.z);
        for (let i = 0; i <= 12; i++) { const pr = prof((i / 12) * pMax * 0.68); qp.push(s * (W + 0.02), pr.y, pr.z); if (i) qi.push(0, i, i + 1); }
        g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(qp, 3)); g.setIndex(qi); g.computeVertexNormals();
        acc.add('leather', g);
      }
      // bows, the front valance's brass edge, and the landau irons (S-shaped joints) at the sides
      for (const f of [0.0, 0.33, 0.66, 1.0]) {
        const pr = prof(f * pMax), pts: THREE.Vector3[] = [];
        for (let j = 0; j <= 8; j++) pts.push(V((j / 8 - 0.5) * 2 * (W + 0.035), pr.y + 0.012, pr.z + (f === 1 ? -0.01 : 0)));
        acc.add(f === 1 ? 'brass' : 'leather', tube(pts, f === 1 ? 0.009 : 0.012, 16, 5));
      }
      for (const s of [-1, 1]) {
        const a = prof(pMax * 0.66), b = prof(pMax);
        acc.add('brass', tube([V(s * (W + 0.04), 1.24, 1.82), V(s * (W + 0.05), (a.y + 1.24) / 2 + 0.05, (a.z + 1.82) / 2 - 0.05), V(s * (W + 0.045), a.y - 0.02, a.z)], 0.008, 12, 5));
        acc.add('iron', tube([V(s * (W + 0.045), a.y - 0.02, a.z), V(s * (W + 0.04), b.y - 0.05, b.z + 0.02)], 0.007, 6, 5));
        acc.add('brass', new THREE.SphereGeometry(0.02, 10, 6), T(s * (W + 0.05), 1.24, 1.82));
      }
    } else {
      // folded down behind the seat: a bundle of leather over the bows
      acc.add('leather', tube([V(-W, 1.4, 2.22), V(0, 1.44, 2.26), V(W, 1.4, 2.22)], 0.09, 12, 12));
    }
    // ---- undercarriage on the body: rear axle springs and the perch (reach) to the turntable
    ellipticSpring(acc, V(-0.44, rr + 0.12, wb), 0.85, 0.16, 'z');
    ellipticSpring(acc, V(0.44, rr + 0.12, wb), 0.85, 0.16, 'z');
    acc.add('iron', tube([V(0, 0.86, 0.0), V(0, 0.7, 0.6), V(0, 0.62, 1.2), V(0, rr + 0.02, wb)], 0.02, 24, 6));
    // the upper half of the fifth wheel (on the body)
    acc.add('iron', new THREE.TorusGeometry(0.3, 0.012, 6, 40).rotateX(Math.PI / 2), T(0, 0.9, 0));
    acc.build(mats, this.body);
    this.object.add(this.body);

    // ---------------------------------------------------------------- rear axle and wheels (on the body frame)
    const ra = new Acc();
    ra.add('iron', new THREE.CylinderGeometry(0.025, 0.025, trackR - 0.1, 10).rotateZ(Math.PI / 2), T(0, rr, wb));
    ra.add('wood', box(trackR - 0.25, 0.06, 0.08), T(0, rr + 0.06, wb));
    ra.build(mats, this.body);
    for (const s of [-1, 1]) {
      const g = new THREE.Group(); g.position.set(s * trackR / 2, rr, wb);
      const wa = new Acc(); wheel(wa, M4(), rr, 14, s); wa.build(mats, g);
      this.body.add(g); this.wheelsR.push(g);
    }

    // ---------------------------------------------------------------- front: turntable, axle, springs, wheels, shafts
    const fa = new Acc();
    fa.add('iron', new THREE.TorusGeometry(0.3, 0.012, 6, 40).rotateX(Math.PI / 2), T(0, 0.875, 0));
    fa.add('wood', box(trackF - 0.3, 0.07, 0.1), T(0, 0.83, 0));
    fa.add('iron', new THREE.CylinderGeometry(0.025, 0.025, trackF - 0.1, 10).rotateZ(Math.PI / 2), T(0, rf, 0));
    ellipticSpring(fa, V(0, rf + 0.17, 0), 0.95, 0.26, 'x');
    // fenders (mudguards) over the front wheels: curved leather on iron stays
    for (const s of [-1, 1]) {
      const pts: THREE.Vector3[] = [];
      for (let i = 0; i <= 10; i++) { const a = -0.25 + (i / 10) * 1.6; pts.push(V(s * trackF / 2, rf + Math.sin(a + 0.6) * (rf + 0.08), Math.cos(a + 0.6) * (rf + 0.08) * -1)); }
      const g = tube(pts, 0.004, 24, 4); g.scale(1, 1, 1);
      const strip = new THREE.BufferGeometry();
      { const pos: number[] = [], idx: number[] = []; pts.forEach((p, i) => { pos.push(p.x - 0.07, p.y, p.z, p.x + 0.07, p.y, p.z); if (i) { const a = (i - 1) * 2; idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); } }); strip.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); strip.setIndex(idx); strip.computeVertexNormals(); }
      fa.add('leather', strip); fa.add('iron', g);
      fa.add('iron', tube([V(s * trackF / 2, rf + 0.1, 0), V(s * (trackF / 2 - 0.1), 0.85, 0)], 0.008, 4, 4));
    }
    fa.build(mats, this.front);
    for (const s of [-1, 1]) {
      const g = new THREE.Group(); g.position.set(s * trackF / 2, rf, 0);
      const wa = new Acc(); wheel(wa, M4(), rf, 12, s); wa.build(mats, g);
      this.front.add(g); this.wheelsF.push(g);
    }
    this.object.add(this.front);
    this.front.add(this.shafts);
    this.object.traverse((c) => { (c as THREE.Mesh).frustumCulled = true; });
  }

  /** (Re)build the shafts and singletree to meet the hitched horse's tugs. */
  private buildShafts() {
    for (const c of [...this.shafts.children]) { this.shafts.remove(c); (c as THREE.Mesh).geometry?.dispose(); }
    const mats = this.mats, wood = mats[2], iron = mats[3], brass = mats[4];
    const acc = new Acc();
    const tx = this.tug.x, ty = this.tug.y, D = this.D;
    const cz = -0.3, cy = 0.82;
    this.couple.set(0, cy, cz);
    // the shafts run in the shafts group frame, which pivots about the coupling (its origin)
    const shaftPts = (s: number) => shaftCenterline(tx, ty, D, s, cy, cz).map((p) => V(p[0], p[1], p[2]));
    for (const s of [-1, 1]) {
      const pts = shaftPts(s);
      acc.add('wood', tube(pts, SHAFT_R, 48, 8));
      // brass tip caps and the iron tug stop (the shaft's stop that bears on the tug)
      const tip = pts[pts.length - 1], tugP = pts[pts.length - 2];
      acc.add('brass', new THREE.SphereGeometry(0.03, 10, 6), T(tip.x, tip.y, tip.z));
      acc.add('iron', new THREE.CylinderGeometry(0.03, 0.03, 0.03, 10).rotateX(Math.PI / 2), T(tugP.x, tugP.y, tugP.z + 0.08));
      // the iron coupling plate at the axle
      acc.add('iron', box(0.06, 0.06, 0.14), T(pts[0].x, pts[0].y, pts[0].z));
    }
    // the cross bar joining the shafts ahead of the axle, and the singletree on it (where the traces hook on)
    acc.add('wood', tube([V(-SHAFT_X0 + 0.02, 0.0, -0.2), V(0, 0.03, -0.24), V(SHAFT_X0 - 0.02, 0.0, -0.2)], 0.028, 10, 8));
    acc.add('wood', tube([V(-0.36, 0.03, -0.36), V(0, 0.05, -0.37), V(0.36, 0.03, -0.36)], 0.025, 10, 8));
    for (const s of [-1, 1]) acc.add('iron', new THREE.TorusGeometry(0.02, 0.005, 5, 10).rotateY(Math.PI / 2), T(s * 0.37, 0.03, -0.36));
    acc.add('iron', box(0.04, 0.04, 0.12), T(0, 0.045, -0.31));
    acc.build({ paint: mats[0], wheel: mats[1], wood, iron, brass, leather: mats[5], cloth: mats[6], glass: mats[7] }, this.shafts);
    this.shafts.position.copy(this.couple);
    this.shaftLen = D + cz;
  }

  /** Put the carriage behind a carriage-harnessed horse, its shafts in the tugs. */
  hitch(h: Horse) {
    this.horse = h;
    h.object.updateMatrixWorld(true);
    const a = h.anchors() as Record<string, THREE.Vector3 | null>;
    if (!a.tugL || !a.tugR) throw new Error('Carriage.hitch: the horse has no carriage harness (tack: "carriage")');
    const l = h.object.worldToLocal(a.tugL.clone()), r = h.object.worldToLocal(a.tugR.clone());
    this.tug = { x: Math.abs(l.x - r.x) / 2 + 0.03, y: (l.y + r.y) / 2, z: (l.z + r.z) / 2 };
    // the fifth wheel well behind the hind legs (they reach ~0.95 m behind the bone origin at a trot)
    this.D = 1.95 - this.tug.z;
    this.buildShafts();
    // start straight behind the horse
    const y = h.object.rotation.y, f = V(-Math.sin(y), 0, -Math.cos(y));
    const tm = h.object.localToWorld(V(0, this.tug.y, this.tug.z));
    this.kp.set(tm.x - f.x * this.D, 0, tm.z - f.z * this.D);
    this.rear.copy(this.kp).addScaledVector(f, -CARRIAGE_DIMS.wb);
    this.update(0);
  }

  update(dt: number) {
    const h = this.horse;
    if (!h) return;
    h.object.updateMatrixWorld(true);
    const hy = h.object.rotation.y, f = V(-Math.sin(hy), 0, -Math.cos(hy));
    const a = h.anchors() as Record<string, THREE.Vector3 | null>;
    const tm = a.tugL && a.tugR ? a.tugL.clone().add(a.tugR).multiplyScalar(0.5) : h.object.localToWorld(V(0, this.tug.y, this.tug.z));
    // the shafts are held by the tugs: the turntable sits D behind them along the horse's heading
    const kp = V(tm.x - f.x * this.D, 0, tm.z - f.z * this.D);
    const moveF = kp.clone().sub(this.kp);
    this.kp.copy(kp);
    // the rear axle trails the turntable at the wheelbase
    const d = kp.clone().sub(this.rear); d.y = 0;
    if (d.lengthSq() < 1e-8) d.copy(f);
    d.normalize();
    // the fifth wheel's lock: the front axle turns at most FIFTH_WHEEL_LOCK either way under the body. Past it
    // the body is dragged round with the shafts (the rear wheels scrub) instead of swinging into the horse.
    {
      let rel0 = hy - Math.atan2(-d.x, -d.z); while (rel0 > Math.PI) rel0 -= 2 * Math.PI; while (rel0 < -Math.PI) rel0 += 2 * Math.PI;
      if (Math.abs(rel0) > FIFTH_WHEEL_LOCK) { const by0 = hy - Math.sign(rel0) * FIFTH_WHEEL_LOCK; d.set(-Math.sin(by0), 0, -Math.cos(by0)); }
    }
    const newRear = kp.clone().addScaledVector(d, -CARRIAGE_DIMS.wb);
    const moveR = newRear.clone().sub(this.rear);
    this.rear.copy(newRear);
    const by = Math.atan2(-d.x, -d.z);
    const gy = this.heightAt(kp.x, kp.z);
    this.object.position.set(kp.x, gy, kp.z);
    this.object.rotation.set(0, by, 0);
    let rel = hy - by; while (rel > Math.PI) rel -= 2 * Math.PI; while (rel < -Math.PI) rel += 2 * Math.PI;
    this.front.rotation.y = rel;
    // the shafts pitch about their couplings to meet the tugs as the horse's back rises and falls
    const tugLocalY = tm.y - gy - this.couple.y;
    this.shafts.rotation.x = Math.atan2(tugLocalY, this.shaftLen) - Math.atan2(this.tug.y - this.couple.y, this.shaftLen);
    // wheels roll with the distance each axle moved along its own heading
    const fwdF = V(-Math.sin(hy), 0, -Math.cos(hy)), fwdR = d;
    this.spinF -= moveF.dot(fwdF) / CARRIAGE_DIMS.rf;
    this.spinR -= moveR.dot(fwdR) / CARRIAGE_DIMS.rr;
    for (const w of this.wheelsF) w.rotation.x = this.spinF;
    for (const w of this.wheelsR) w.rotation.x = this.spinR;
    // the body rides its springs: a small pitch and heave from the horse's gait through the shafts
    if (dt > 0) this.bob += dt;
    const sp = moveF.length() / Math.max(dt, 1e-3);
    const heave = Math.min(1, sp / 3) * 0.006 * Math.sin(this.bob * 2 * Math.PI * (sp > 2.2 ? 2.6 : 1.8));
    this.body.position.y = heave;
    this.body.rotation.x = this.shafts.rotation.x * 0.15;
    this.object.updateMatrixWorld(true);
    // harness: the traces run back to the singletree's ends; the reins to the driver's hands
    const st = (s: number) => this.shafts.localToWorld(V(s * 0.37, 0.03, -0.36));
    h.traceTo = [st(-1), st(1)];
    h.reinsTo = this.body.localToWorld(V(0, 1.82, -0.12));
  }

  /** Seats, the step and the driver's foot points, world space (for characters): the driver sits on the box
   *  (setSeat(driver, { hip: true })), two passengers under the hood. */
  anchors() {
    const w = (x: number, y: number, z: number) => this.body.localToWorld(V(x, y, z));
    const seat = (x: number, y: number, z: number) => new THREE.Matrix4().makeRotationY(this.object.rotation.y + Math.PI).setPosition(w(x, y, z));
    return {
      driver: seat(0, 1.6, 0.24), passengers: [seat(-0.24, 1.1, 1.86), seat(0.24, 1.1, 1.86)],
      stepL: w(-0.66, 0.38, 1.1), stepR: w(0.66, 0.38, 1.1), reins: w(0, 1.82, -0.12),
      // the driver's feet on the footboard (heels a little apart, toes forward), for characters' foot IK
      driverFootL: w(-0.16, 1.113, -0.3), driverFootR: w(0.16, 1.113, -0.3),
    };
  }

  dispose() {
    this.object.removeFromParent();
    this.object.traverse((c) => { const m = c as THREE.Mesh; if (m.isMesh) m.geometry.dispose(); });
    for (const m of this.mats) m.dispose();
    if (this.horse) { this.horse.traceTo = null; this.horse.reinsTo = null; }
  }
}
