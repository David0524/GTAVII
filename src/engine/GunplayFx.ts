/**
 * Live-scene gunplay and street FX for gameplay events (gameplay's own test scene draws stand-ins; the game had none):
 *  - 'shot': muzzle flash (billboard, one frame or two) and a short-lived point light; a tracer on some rounds only
 *    (1974 ball ammunition has no tracer compound: a faint streak reads as the round's path without a laser show).
 *  - 'impact': a puff by surface (masonry dust, wood splinters, sparks off metal, glitter off glass, a spurt of dirt)
 *    and a bullet hole decal on static surfaces (not cars, which move: vehicles own their holes).
 *  - 'hit' (bullets): a small dark spray; a kill leaves a slow-spreading pool. Restrained: no gibs, no fountains.
 *  - g.fire.fires: flame tongues, embers and smoke scaled by the fire's radius, and a flickering light.
 *  - 'geyser' (a knocked-over hydrant): a water column with spray and a mist fall-off while it runs.
 *
 * Budgets: one instanced quad mesh each for alpha particles, additive particles and decals; a fixed pool of point
 * lights created up front (a light count change recompiles every material under WebGPU). Quality: Low has no lights
 * and half the particles.
 */
import * as THREE from 'three/webgpu';
import { additiveLight } from '../render/additive';
import { instancedBufferAttribute, uv, smoothstep, float, vec3, mix, uniform, sin } from 'three/tsl';
type Quality = 'low' | 'medium' | 'high' | 'ultra';

type V3 = readonly number[];
interface GameplayFxLike {
  on(t: string, cb: (e: never) => void): unknown;
  droppedGuns?: { id: string; weapon: string; x: number; z: number }[];
  fire?: { fires: Map<string, { id: string; x: number; z: number; radius: number; fuel: number }> };
}

const SURF: Record<string, { dust: number; chip: number; n: number; spark?: boolean; glass?: boolean; hole: boolean }> = {
  concrete: { dust: 0x9c978c, chip: 0xb5afa3, n: 7, hole: true },
  brick: { dust: 0x8a5a44, chip: 0xa46c52, n: 7, hole: true },
  wood: { dust: 0x8a6a46, chip: 0xb08c5e, n: 5, hole: true },
  metal: { dust: 0x6a6660, chip: 0x8a8680, n: 2, spark: true, hole: true },
  car: { dust: 0x6a6660, chip: 0x8a8680, n: 2, spark: true, hole: false },
  glass: { dust: 0xcfe0e8, chip: 0xdfeaf0, n: 9, glass: true, hole: false },
  dirt: { dust: 0x6e5a42, chip: 0x7e6a50, n: 8, hole: false },
  asphalt: { dust: 0x55524c, chip: 0x6a665e, n: 6, hole: true },
  flesh: { dust: 0x4a0c0a, chip: 0x4a0c0a, n: 0, hole: false },
};
const surfOf = (m: string) => /glass/.test(m) ? SURF.glass : /car|vehicle/.test(m) ? SURF.car : /metal|steel|iron/.test(m) ? SURF.metal : /wood/.test(m) ? SURF.wood
  : /dirt|soil|grass/.test(m) ? SURF.dirt : /asphalt|road/.test(m) ? SURF.asphalt : /concrete|stone|sidewalk/.test(m) ? SURF.concrete : /flesh|body/.test(m) ? SURF.flesh : SURF.brick;

/** Instanced camera-facing quads with per-instance rgba (alpha particles or additive glow). */
class Quads {
  readonly mesh: THREE.InstancedMesh;
  private col: THREE.InstancedBufferAttribute;
  private live = 0;
  readonly p: { x: number; y: number; z: number; vx: number; vy: number; vz: number; life: number; age: number; size: number; grow: number; grav: number; drag: number; r: number; g: number; b: number; a: number; stretch: number }[] = [];
  constructor(readonly max: number, additive: boolean, dim: any | null) {
    const geo = new THREE.PlaneGeometry(1, 1);
    this.col = new THREE.InstancedBufferAttribute(new Float32Array(max * 4), 4); this.col.setUsage(THREE.DynamicDrawUsage);
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const c = instancedBufferAttribute(this.col) as any;
    const d = uv().sub(0.5).length();
    const mat = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false });
    mat.colorNode = dim ? c.xyz.mul(dim) : c.xyz;
    mat.opacityNode = c.w.mul(smoothstep(float(0.5), float(additive ? 0.05 : 0.18), d));
    if (additive) additiveLight(mat);
    mat.fog = true;
    this.mesh = new THREE.InstancedMesh(geo, mat, max);
    this.mesh.frustumCulled = false; this.mesh.renderOrder = additive ? 3 : 2; this.mesh.count = 0;
    this.mesh.name = additive ? 'fx-glow' : 'fx-dust';
  }
  add(o: Partial<Quads['p'][number]> & { x: number; y: number; z: number; color: number }) {
    if (this.p.length >= this.max) this.p.shift();
    const c = new THREE.Color(o.color);
    this.p.push({ vx: 0, vy: 0, vz: 0, life: 0.6, age: 0, size: 0.1, grow: 0, grav: 0, drag: 0, a: 1, stretch: 0, ...o, r: c.r, g: c.g, b: c.b });
  }
  update(dt: number, cam: THREE.Camera) {
    const m = new THREE.Matrix4(), s = new THREE.Vector3(), pos = new THREE.Vector3(), q = cam.quaternion;
    let n = 0;
    for (let i = this.p.length - 1; i >= 0; i--) {
      const p = this.p[i];
      p.age += dt;
      if (p.age >= p.life) { this.p.splice(i, 1); continue; }
      const k = Math.exp(-p.drag * dt);
      p.vx *= k; p.vz *= k; p.vy = p.vy * k - p.grav * dt;
      p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt;
    }
    const arr = this.col.array as Float32Array;
    for (const p of this.p) {
      const t = p.age / p.life, sz = p.size * (1 + p.grow * t);
      s.set(sz, sz * (1 + p.stretch), sz);
      m.compose(pos.set(p.x, p.y, p.z), q, s);
      this.mesh.setMatrixAt(n, m);
      const fade = t < 0.1 ? t / 0.1 : 1 - (t - 0.1) / 0.9;
      arr[n * 4] = p.r; arr[n * 4 + 1] = p.g; arr[n * 4 + 2] = p.b; arr[n * 4 + 3] = p.a * Math.max(0, fade);
      n++;
    }
    this.live = n; this.mesh.count = n;
    if (n) { this.mesh.instanceMatrix.needsUpdate = true; this.col.needsUpdate = true; }
  }
  get count() { return this.live; }
}

/** Oriented decals in a ring buffer (bullet holes, blood pools that spread). */
class Decals {
  readonly mesh: THREE.InstancedMesh;
  private col: THREE.InstancedBufferAttribute;
  private items: { m: THREE.Matrix4; pos: THREE.Vector3; q: THREE.Quaternion; size: number; target: number; r: number; g: number; b: number; a: number }[] = [];
  private head = 0;
  constructor(readonly max: number, dim: any) {
    this.col = new THREE.InstancedBufferAttribute(new Float32Array(max * 4), 4);
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const c = instancedBufferAttribute(this.col) as any;
    const p = uv().sub(0.5), d = p.length();
    // a ragged edge (angular wobble) so a pool or a chip halo isn't a perfect disc
    const ang = p.y.atan(p.x), rag = sin(ang.mul(7)).mul(0.03).add(sin(ang.mul(13)).mul(0.02));
    const edge = smoothstep(float(0.5), float(0.38), d.add(rag));
    // bullet holes: a dark core inside a lighter chip halo (colour = the halo; the core is near-black)
    const core = smoothstep(float(0.2), float(0.12), d);
    const mat = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
    mat.colorNode = mix(c.xyz, vec3(0.03, 0.028, 0.025), core).mul(dim);
    mat.opacityNode = c.w.mul(edge);
    this.mesh = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1), mat, max);
    this.mesh.frustumCulled = false; this.mesh.count = 0; this.mesh.renderOrder = 1; this.mesh.name = 'fx-decals';
  }
  add(at: V3, normal: THREE.Vector3, size: number, color: number, alpha: number, grow = 0) {
    const c = new THREE.Color(color);
    const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), normal);
    q.multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 0, 1), Math.random() * Math.PI * 2));
    const pos = new THREE.Vector3(at[0], at[1], at[2]).addScaledVector(normal, 0.004);
    const it = { m: new THREE.Matrix4(), pos, q, size: grow ? size * 0.15 : size, target: size, r: c.r, g: c.g, b: c.b, a: alpha };
    if (this.items.length < this.max) this.items.push(it); else { this.items[this.head] = it; this.head = (this.head + 1) % this.max; }
    this.write();
  }
  private write() {
    const arr = this.col.array as Float32Array, s = new THREE.Vector3();
    this.items.forEach((it, i) => {
      it.m.compose(it.pos, it.q, s.setScalar(it.size)); this.mesh.setMatrixAt(i, it.m);
      arr[i * 4] = it.r; arr[i * 4 + 1] = it.g; arr[i * 4 + 2] = it.b; arr[i * 4 + 3] = it.a;
    });
    this.mesh.count = this.items.length; this.mesh.instanceMatrix.needsUpdate = true; this.col.needsUpdate = true;
  }
  update(dt: number) {
    let dirty = false;
    for (const it of this.items) if (it.size < it.target) { it.size = Math.min(it.target, it.size + dt * it.target * 0.12); dirty = true; }
    if (dirty) this.write();
  }
  get count() { return this.items.length; }
}

/** The FX light pool (Low: none). The engine adds it to the scene at boot, before any warm pass, at intensity 0 and
 *  never hidden: lights joining later change the scene's light set, and every lit program in view re-keys and relinks
 *  (vehicles 2026-12-10: 21 links, 17-19 s at the first carjack on High, from these two lights). */
export function gunplayLights(parent: THREE.Object3D, q: Quality): THREE.PointLight[] {
  const n = q === 'ultra' || q === 'high' ? 2 : q === 'medium' ? 1 : 0, out: THREE.PointLight[] = [];
  for (let i = 0; i < n; i++) { const l = new THREE.PointLight(0xffb060, 0, 9, 2); l.castShadow = false; l.name = `gunplay-fx-light-${i}`; parent.add(l); out.push(l); }
  return out;
}

export function createGunplayFx(o: { lights?: THREE.PointLight[]; scene: THREE.Scene; camera: () => THREE.Camera; gameplay: GameplayFxLike; quality: Quality; ground: (x: number, z: number) => number; daylight: () => number }) {
  const g = o.gameplay, q = o.quality, low = q === 'low';
  const group = new THREE.Group(); group.name = 'gunplay-fx'; o.scene.add(group);
  /** unlit particles and decals follow the light: full at noon, dim at night (lit FX — flash, sparks, flames — don't) */
  const dim = uniform(1);
  const dust = new Quads(low ? 256 : 640, false, dim), glow = new Quads(low ? 128 : 320, true, null), decals = new Decals(low ? 96 : 192, dim);
  group.add(dust.mesh, glow.mesh, decals.mesh);

  // light pool: muzzle flashes take priority, fires use what's idle
  const lights: { l: THREE.PointLight; t: number; peak: number; fire: string | null }[] = [];
  // the engine's boot pool when given (gunplayLights: in the scene before the first warm pass), else made here
  for (const l of o.lights ?? gunplayLights(group, q)) lights.push({ l, t: 0, peak: 0, fire: null });
  const flashLight = (at: V3, peak: number) => {
    const s = lights.find((x) => x.t <= 0 && !x.fire) ?? lights.find((x) => x.t <= 0) ?? lights[0];
    if (!s) return;
    s.fire = null; s.t = 0.06; s.peak = peak; s.l.color.setHex(0xffb060); s.l.distance = 9; s.l.position.set(at[0], at[1], at[2]);
  };

  // tracer streaks: 1 px additive line segments, 5 m long, flying at 220 m/s
  const TR = 16, trPos = new Float32Array(TR * 6), trGeo = new THREE.BufferGeometry();
  trGeo.setAttribute('position', new THREE.BufferAttribute(trPos, 3).setUsage(THREE.DynamicDrawUsage));
  const trMat = new THREE.LineBasicNodeMaterial({ color: 0xffd8a0, transparent: true, opacity: 0.55, depthWrite: false }); additiveLight(trMat);
  const trLines = new THREE.LineSegments(trGeo, trMat); trLines.frustumCulled = false; trLines.name = 'fx-tracers'; group.add(trLines);
  const tracers: { o: THREE.Vector3; d: THREE.Vector3; s: number; life: number }[] = [];
  const updTracers = (dt: number) => {
    let n = 0;
    for (let i = tracers.length - 1; i >= 0; i--) { const tr = tracers[i]; tr.life -= dt; tr.s += 220 * dt; if (tr.life <= 0 || i < tracers.length - TR) tracers.splice(i, 1); }
    for (const tr of tracers) {
      const a = tr.s, b = Math.max(0, tr.s - 5);
      trPos.set([tr.o.x + tr.d.x * a, tr.o.y + tr.d.y * a, tr.o.z + tr.d.z * a, tr.o.x + tr.d.x * b, tr.o.y + tr.d.y * b, tr.o.z + tr.d.z * b], n * 6); n++;
    }
    trGeo.setDrawRange(0, n * 2); (trGeo.attributes.position as THREE.BufferAttribute).needsUpdate = true; trLines.visible = n > 0;
  };
  let shotN = 0;
  const lastDir = new THREE.Vector3(0, 0, -1);
  g.on('shot', ((e: { origin: V3; dir: V3; weapon: string; jammed?: boolean; player?: boolean; shooter?: string }) => {
    if (e.jammed) return;
    lastDir.set(e.dir[0], e.dir[1], e.dir[2]).normalize();
    const shotgun = /shotgun|pump|coach|sawn/.test(e.weapon);
    const mz = [e.origin[0] + lastDir.x * 0.45, e.origin[1] + lastDir.y * 0.45, e.origin[2] + lastDir.z * 0.45];
    // the flash: a hot core and a wider orange bloom, plus a sideways jet along the barrel
    glow.add({ x: mz[0], y: mz[1], z: mz[2], color: 0xfff0c0, size: shotgun ? 0.32 : 0.22, life: 0.045, a: 1 });
    glow.add({ x: mz[0], y: mz[1], z: mz[2], color: 0xff8a30, size: shotgun ? 0.6 : 0.42, life: 0.06, a: 0.7 });
    glow.add({ x: mz[0] + lastDir.x * 0.12, y: mz[1] + lastDir.y * 0.12, z: mz[2] + lastDir.z * 0.12, color: 0xffb050, size: 0.18, life: 0.04, a: 0.8 });
    // a wisp of gunsmoke drifting off the muzzle
    for (let i = 0; i < (low ? 1 : 3); i++) dust.add({ x: mz[0], y: mz[1], z: mz[2], color: 0xa8a49c, size: 0.12, grow: 4, life: 1.2 + Math.random() * 0.6, a: 0.28, vx: lastDir.x * 0.8 + (Math.random() - 0.5) * 0.3, vy: 0.25 + Math.random() * 0.2, vz: lastDir.z * 0.8 + (Math.random() - 0.5) * 0.3, drag: 2.2 });
    flashLight(mz, shotgun ? 60 : 38);
    // tracers, sparingly: one round in four for automatic fire and the odd pistol round, none for shotguns
    shotN++;
    if (!shotgun && shotN % 4 === 0) tracers.push({ o: new THREE.Vector3(mz[0], mz[1], mz[2]), d: lastDir.clone(), s: 2, life: 0.12 });
  }) as never);

  const nrm = new THREE.Vector3();
  g.on('impact', ((e: { point: V3; material: string; id?: string; normal?: V3 }) => {
    const s = surfOf(e.material || '');
    const [x, y, z] = e.point;
    // surface normal: gameplay's when it sends one; else the ground (an impact at ground height) or back along the shot
    if (e.normal) nrm.set(e.normal[0], e.normal[1], e.normal[2]).normalize();
    else if (y - o.ground(x, z) < 0.06) nrm.set(0, 1, 0);
    else nrm.set(-lastDir.x, 0, -lastDir.z).normalize();
    const n = low ? Math.ceil(s.n / 2) : s.n;
    for (let i = 0; i < n; i++) {
      const sp = 1.2 + Math.random() * 2.2;
      const vx = nrm.x * sp + (Math.random() - 0.5) * 1.6, vy = nrm.y * sp + Math.random() * 1.4, vz = nrm.z * sp + (Math.random() - 0.5) * 1.6;
      if (s.glass) glow.add({ x, y, z, color: 0xcfe6f0, size: 0.02, life: 0.7, a: 0.6, vx, vy, vz, grav: 9.8 });
      else dust.add({ x, y, z, color: i % 2 ? s.dust : s.chip, size: i % 3 === 0 ? 0.03 : 0.07, grow: i % 3 === 0 ? 0 : 3, life: i % 3 === 0 ? 0.6 : 0.9 + Math.random() * 0.5, a: i % 3 === 0 ? 0.9 : 0.45, vx, vy, vz, grav: i % 3 === 0 ? 9.8 : 0.6, drag: i % 3 === 0 ? 0.5 : 3.5 });
    }
    if (s.spark) for (let i = 0; i < (low ? 3 : 7); i++) glow.add({ x, y, z, color: 0xffb860, size: 0.025, life: 0.18 + Math.random() * 0.2, vx: nrm.x * 4 + (Math.random() - 0.5) * 6, vy: nrm.y * 4 + Math.random() * 3, vz: nrm.z * 4 + (Math.random() - 0.5) * 6, grav: 9.8 });
    const onCar = /^(traffic|parked|veh|car)[:.]/.test(e.id ?? '');
    if (s.hole && !onCar) decals.add(e.point, nrm, 0.07 + Math.random() * 0.03, s.chip, 0.85);
  }) as never);

  g.on('hit', ((e: { point?: V3; melee?: string; blocked?: boolean; damage?: number; killed?: boolean; dir?: V3; target?: string }) => {
    if (e.blocked || !e.point || !(e.damage! > 0)) return;
    const [x, y, z] = e.point, d = e.dir ?? [0, 0, 0];
    if (!e.melee) for (let i = 0; i < (low ? 3 : 6); i++) dust.add({ x, y, z, color: i % 2 ? 0x5a0c0a : 0x3e0806, size: 0.03 + Math.random() * 0.03, life: 0.35 + Math.random() * 0.25, a: 0.85, vx: d[0] * 2 + (Math.random() - 0.5) * 1.2, vy: 0.4 + Math.random() * 0.8, vz: d[2] * 2 + (Math.random() - 0.5) * 1.2, grav: 9.8, drag: 1 });
    if (e.killed && !e.melee) {
      const gy = o.ground(x + d[0] * 0.5, z + (d[2] ?? 0) * 0.5);
      decals.add([x + d[0] * 0.5, gy + 0.01, z + (d[2] ?? 0) * 0.5], new THREE.Vector3(0, 1, 0), 0.9 + Math.random() * 0.4, 0x3a0605, 0.8, 1);
    }
  }) as never);

  // hydrant geysers while they run
  const geysers = new Map<string, V3>();
  g.on('geyser', ((e: { id: string; at: V3; on: boolean }) => { if (e.on) geysers.set(e.id, e.at); else geysers.delete(e.id); }) as never);

  // dropped guns are drawn by GroundItems (with every other pickup)

  let emitT = 0, t = 0;
  /** shared warm-up (render/warmup.ts; perf 2026-12-10: fx-decals linked in 451 ms on first sight in the Low intro): one
   *  proxy per FX material, same geometry, material and object type as the live meshes, so the pipelines are built
   *  under the veil. Returns the disposer. */
  const warmup = (wg: THREE.Group) => {
    const made: THREE.Object3D[] = [];
    for (const m of [dust.mesh, glow.mesh, decals.mesh]) { const p = new THREE.InstancedMesh(m.geometry, m.material, 1); p.name = `${m.name || 'fx'}-warm`; p.frustumCulled = false; p.renderOrder = m.renderOrder; made.push(p); }
    const lg = new THREE.BufferGeometry(); lg.setAttribute('position', new THREE.BufferAttribute(new Float32Array([0, 0, 0, 0, 1, 0]), 3));
    const ln = new THREE.LineSegments(lg, trMat); ln.frustumCulled = false; made.push(ln);
    wg.add(...made);
    return () => { for (const o of made) o.removeFromParent(); lg.dispose(); };
  };
  return {
    object: group,
    warmup,
    get counts() { return { dust: dust.count, glow: glow.count, decals: decals.count, geysers: geysers.size, fires: g.fire?.fires.size ?? 0 }; },
    update(dt: number) {
      t += dt;
      dim.value = 0.25 + 0.75 * Math.max(0, Math.min(1, o.daylight()));
      // emitters at ~30 Hz
      emitT += dt;
      const tick = emitT >= 1 / 30; if (tick) emitT = 0;
      if (tick) {
        for (const at of geysers.values()) {
          const [x, y, z] = at;
          for (let i = 0; i < (low ? 5 : 12); i++) dust.add({ x: x + (Math.random() - 0.5) * 0.12, y: y + 0.5, z: z + (Math.random() - 0.5) * 0.12, color: i % 3 ? 0xd6e2e8 : 0xb8c8d2, size: 0.07 + Math.random() * 0.05, grow: 3, stretch: 0.8, life: 1.0 + Math.random() * 0.3, a: 0.55, vx: (Math.random() - 0.5) * 0.7, vy: 6.8 + Math.random() * 1.6, vz: (Math.random() - 0.5) * 0.7, grav: 9.8, drag: 0.35 });
          // splash where it comes down
          if (!low) for (let i = 0; i < 3; i++) { const a = Math.random() * Math.PI * 2; dust.add({ x: x + Math.cos(a) * 1.2, y: o.ground(x, z) + 0.05, z: z + Math.sin(a) * 1.2, color: 0xd6e2e8, size: 0.12, grow: 2, life: 0.5, a: 0.4, vx: Math.cos(a) * 1.5, vy: 1.2, vz: Math.sin(a) * 1.5, grav: 9.8 }); }
          if (!low) dust.add({ x: x + (Math.random() - 0.5) * 2, y: y + 0.2, z: z + (Math.random() - 0.5) * 2, color: 0xd0dce2, size: 0.4, grow: 1.5, life: 1.4, a: 0.16, vy: 0.3, drag: 1 });
        }
        if (g.fire) for (const f of g.fire.fires.values()) {
          const y = o.ground(f.x, f.z), r = Math.max(0.4, f.radius);
          const n = Math.min(low ? 5 : 12, Math.ceil(r * 5));
          for (let i = 0; i < n; i++) {
            // tongues: tall billboards that rise, narrow and cool from yellow-white at the base to deep orange
            const a = Math.random() * Math.PI * 2, rr = Math.sqrt(Math.random()) * r * 0.75, hot = Math.random() < 0.35;
            glow.add({ x: f.x + Math.cos(a) * rr, y: y + 0.15 + Math.random() * 0.2, z: f.z + Math.sin(a) * rr, color: hot ? 0xffd27a : Math.random() < 0.6 ? 0xff7a1c : 0xe0501a, size: (hot ? 0.22 : 0.3) + Math.random() * 0.25 * r, stretch: 1.05, grow: -0.6, life: 0.45 + Math.random() * 0.45, a: hot ? 0.9 : 0.6, vy: 1.8 + Math.random() * 1.6 * Math.sqrt(r), vx: (Math.random() - 0.5) * 0.5, vz: (Math.random() - 0.5) * 0.5, drag: 0.8 });
          }
          // the glowing bed of the fire
          glow.add({ x: f.x, y: y + 0.08, z: f.z, color: 0xff9a3a, size: r * 1.6, life: 0.12, a: 0.35 });
          if (Math.random() < 0.5) dust.add({ x: f.x + (Math.random() - 0.5) * r, y: y + 1.2 * r, z: f.z + (Math.random() - 0.5) * r, color: 0x2a2724, size: 0.6 * r, grow: 3, life: 3.5, a: 0.4, vy: 1.4, vx: 0.3, drag: 0.3 });
          if (!low && Math.random() < 0.3) glow.add({ x: f.x, y: y + 0.5, z: f.z, color: 0xffa040, size: 0.03, life: 1.4, vy: 2.5 + Math.random() * 2, vx: (Math.random() - 0.5) * 1.5, vz: (Math.random() - 0.5) * 1.5, drag: 0.6 });
        }
      }
      // lights: flashes decay; an idle light goes to the nearest fire, flickering
      const cam = o.camera();
      const fires = g.fire ? [...g.fire.fires.values()] : [];
      for (const s of lights) {
        if (s.t > 0) { s.t -= dt; s.l.intensity = s.t > 0 ? s.peak * (s.t / 0.06) : 0; continue; }
        const f = fires.sort((a, b) => Math.hypot(a.x - cam.position.x, a.z - cam.position.z) - Math.hypot(b.x - cam.position.x, b.z - cam.position.z)).find((x) => !lights.some((o2) => o2 !== s && o2.fire === x.id));
        if (f) {
          s.fire = f.id; s.l.color.setHex(0xff8a30); s.l.distance = 14 + f.radius * 4;
          s.l.position.set(f.x, o.ground(f.x, f.z) + 1.2, f.z);
          s.l.intensity = (20 + f.radius * 14) * (0.8 + 0.2 * Math.sin(t * 23) * Math.sin(t * 7.3));
        } else { s.fire = null; s.l.intensity = 0; }
      }
      dust.update(dt, cam); glow.update(dt, cam); decals.update(dt); updTracers(dt);
    },
    dispose() { group.removeFromParent(); },
  };
}
