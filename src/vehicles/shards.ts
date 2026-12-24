import * as THREE from 'three/webgpu';

/**
 * Safety-glass shards from shattered panes: small tumbling chips, one InstancedMesh per scene.
 * Ballistic (no physics bodies): they fall, bounce once on the ground under the car, settle and
 * glint, then fade after `life` seconds. Tempered side glass bursts into many cubes; laminated
 * windscreens shed few (the plastic layer holds them).
 */
const MAX = 600;
interface Shard { p: THREE.Vector3; v: THREE.Vector3; r: THREE.Euler; w: THREE.Vector3; s: number; ground: number; age: number; resting: boolean; chrome: boolean; c: number }
/** What an impact sheds: clear and faintly green glass, amber and red lens, chrome trim slivers. */
export interface DebrisMix { glass: number; lens: number; chrome: number }
const GLASS = [0xd8e4e0, 0xc4d8cc, 0xa9c8b4, 0xe6ecea];
const LENS = [0xd8861c, 0xe09a2a, 0xb4201a, 0x9c1612, 0xece6d8];

const systems = new WeakMap<THREE.Object3D, ShardSystem>();
export function shardsFor(scene: THREE.Object3D): ShardSystem {
  let s = systems.get(scene);
  if (!s) { s = new ShardSystem(scene); systems.set(scene, s); }
  return s;
}

/**
 * One pair of materials for every pool (the warm-up room's and each scene's): their node builds are made once, in
 * the warm-up, and kept (pinned), not again on the first crash in play (PERF Low car-enter).
 */
let mats: { glass: THREE.MeshStandardNodeMaterial; chrome: THREE.MeshStandardNodeMaterial } | null = null;
function shardMats() {
  if (!mats) {
    mats = {
      glass: new THREE.MeshStandardNodeMaterial({ color: 0xffffff, roughness: 0.03, metalness: 0, transparent: true, opacity: 0.8, depthWrite: false, envMapIntensity: 1.6 }),
      chrome: new THREE.MeshStandardNodeMaterial({ color: 0xd6d4cf, roughness: 0.18, metalness: 1 }),
    };
    for (const m of Object.values(mats)) m.userData.pinBuilds = true;
  }
  return mats;
}
export class ShardSystem {
  private mesh: THREE.InstancedMesh;
  private chromeMesh: THREE.InstancedMesh;
  private list: Shard[] = [];
  life = 45;
  private _m = new THREE.Matrix4(); private _q = new THREE.Quaternion(); private _s = new THREE.Vector3(); private _c = new THREE.Color();

  constructor(scene: THREE.Object3D) {
    // glass and lens bits: thin irregular chips, near-mirror smooth so they catch the light,
    // coloured per instance (clear, green-edged, amber, red)
    const geo = new THREE.TetrahedronGeometry(1, 0);
    geo.scale(1, 0.25, 1);
    const mat = shardMats().glass;
    this.mesh = new THREE.InstancedMesh(geo, mat, MAX);
    this.mesh.count = 0; this.mesh.frustumCulled = false; this.mesh.name = 'glass-shards';
    this.mesh.setColorAt(0, this._c.setHex(0xffffff));
    scene.add(this.mesh);
    // chrome trim slivers: long thin strips
    const sg = new THREE.BoxGeometry(1, 0.12, 5);
    this.chromeMesh = new THREE.InstancedMesh(sg, shardMats().chrome, 80);
    this.chromeMesh.count = 0; this.chromeMesh.frustumCulled = false; this.chromeMesh.name = 'chrome-slivers';
    scene.add(this.chromeMesh);
  }

  /**
   * Burst `n` pieces from a world point; `out` is the outward normal, `vel` the car's velocity.
   * Without `mix` it is all glass (a shattered pane). About a third of an impact's pieces drop
   * almost straight down and clump under the contact point; the rest scatter.
   */
  burst(at: THREE.Vector3, out: THREE.Vector3, vel: { x: number; y: number; z: number }, ground: number, n: number, spread = 0.35, size = 1, mix?: DebrisMix) {
    const m = mix ?? { glass: 1, lens: 0, chrome: 0 }, tot = m.glass + m.lens + m.chrome;
    let chromeN = this.list.filter((x) => x.chrome).length;
    for (let i = 0; i < n; i++) {
      if (this.list.length >= MAX) this.list.shift();
      const pick = Math.random() * tot;
      let chrome = pick >= m.glass + m.lens && chromeN < 80;
      const lens = !chrome && pick >= m.glass;
      if (chrome) chromeN++;
      const clump = mix && Math.random() < 0.35;
      const sp = clump ? 0.1 + Math.random() * 0.4 : 0.6 + Math.random() * 1.8;
      const p = at.clone().add(new THREE.Vector3((Math.random() - 0.5) * spread * 2, (Math.random() - 0.5) * spread, (Math.random() - 0.5) * spread * 2).multiplyScalar(clump ? 0.4 : 1));
      const jit = clump ? 0.3 : 1.2;
      const v = new THREE.Vector3(vel.x, vel.y, vel.z).multiplyScalar(clump ? 0.2 : 1).addScaledVector(out, sp).add(new THREE.Vector3((Math.random() - 0.5) * jit, Math.random() * jit, (Math.random() - 0.5) * jit));
      // sizes skew small: mostly 3-8 mm crumbs, a few 15-20 mm pieces
      const r = Math.random();
      const s = (chrome ? 0.004 + r * 0.004 : 0.003 + r * r * 0.014) * size;
      const pal = lens ? LENS : GLASS;
      this.list.push({ p, v, r: new THREE.Euler(Math.random() * 6, Math.random() * 6, Math.random() * 6), w: new THREE.Vector3((Math.random() - 0.5) * 20, (Math.random() - 0.5) * 20, (Math.random() - 0.5) * 20), s, ground, age: 0, resting: false, chrome, c: pal[(Math.random() * pal.length) | 0] });
    }
  }

  private driver: object | null = null;
  /** Every vehicle calls this each step; only one (the first live caller) advances the shards. */
  step(dt: number, who: object) {
    if (!this.driver) this.driver = who;
    if (who === this.driver) this.update(dt);
  }
  /** A vehicle going away hands the stepping to the next caller. */
  release(who: object) { if (this.driver === who) this.driver = null; }

  update(dt: number) {
    let k = 0, kc = 0;
    this.list = this.list.filter((sh) => (sh.age += dt) < this.life);
    for (const sh of this.list) {
      if (!sh.resting) {
        sh.v.y -= 9.81 * dt;
        sh.p.addScaledVector(sh.v, dt);
        sh.r.x += sh.w.x * dt; sh.r.y += sh.w.y * dt; sh.r.z += sh.w.z * dt;
        if (sh.p.y < sh.ground + 0.004) {
          sh.p.y = sh.ground + 0.004;
          if (Math.abs(sh.v.y) > 1) { sh.v.y *= -0.25; sh.v.x *= 0.5; sh.v.z *= 0.5; sh.w.multiplyScalar(0.4); }
          else { sh.resting = true; sh.r.x = 0; sh.r.z = 0; }
        }
      }
      const fade = sh.age > this.life - 2 ? (this.life - sh.age) / 2 : 1;
      this._m.compose(sh.p, this._q.setFromEuler(sh.r), this._s.setScalar(sh.s * fade));
      if (sh.chrome) this.chromeMesh.setMatrixAt(kc++, this._m);
      else { this.mesh.setMatrixAt(k, this._m); this.mesh.setColorAt(k, this._c.setHex(sh.c)); k++; }
    }
    this.mesh.count = k; this.chromeMesh.count = kc;
    if (k) { this.mesh.instanceMatrix.needsUpdate = true; if (this.mesh.instanceColor) this.mesh.instanceColor.needsUpdate = true; }
    if (kc) this.chromeMesh.instanceMatrix.needsUpdate = true;
  }

  get count() { return this.list.length; }
}
