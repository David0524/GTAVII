import * as THREE from 'three/webgpu';
import RAPIER from '../rapier';
import { GeoBuilder, type V3 } from '../gen/builder';
import { createMaterialSet, type MaterialSet, type Quality } from '../gen/materials';
import { sMid } from '../gen/spec';
import { FLAT_STAKE } from '../gen/body';
import { vehicleOfCollider, type Vehicle } from '../Vehicle';
import { GROUPS, G, groups } from '../../shared/physicsGroups';

/**
 * Heavy street props for the side quests (narrative/SIDE_AUDIT.md, content/foreshadow.json):
 *
 *   piano         upright piano (230 kg) on casters; `tarp: true` drapes it in a lashed canvas tarp
 *                 (Four Pianos foreshadow). Hoist it up a facade on a block and tackle, let the
 *                 frayed rope snap, and it falls: `smashed` when it lands hard.
 *   garment_rack  Garment District rolling rack (Runaway Rack): four casters, one with a broken
 *                 lock. Tied to a pole with string it waits; cut or snap the string on a slope and
 *                 it runs away (rolls downhill, veers, knocks people over: `hit`).
 *   bundle        a wire-tied bundle of the Ticker's bulldog edition (Bulldog Scoop): drop them
 *                 from a moving truck (`dropBundles`); `landed` when each hits the ground.
 *   rope_coil     a coil of frayed rope (dressing for the stake-bed's tailgate).
 *
 * All generated like the cars (car material slots, one geometry per kind), all original shapes.
 *
 *   const sp = factory.createStreetProps(world, scene);
 *   const id = sp.spawnOnDeck('piano', truck, { tarp: true });        // rides on a stake bed
 *   const r = sp.spawn('garment_rack', { x, z, yaw }); sp.tie(r, poleTop, 0.6);
 *   per frame after world.step(): sp.update(dt)
 *   sp.on('loose' | 'hit' | 'landed' | 'smashed' | 'ropeSnapped', cb)
 */
export type StreetPropKind = 'piano' | 'garment_rack' | 'bundle' | 'rope_coil';
export interface StreetPropOptions { tarp?: boolean; variant?: number; brokenLock?: boolean; frayed?: boolean }
export interface Pose { x: number; y?: number; z: number; yaw?: number }

type EventMap = {
  loose: { id: string; kind: StreetPropKind };
  hit: { id: string; kind: StreetPropKind; by: string | null; byVehicle?: string; speed: number };
  landed: { id: string; kind: StreetPropKind; speed: number; x: number; z: number };
  smashed: { id: string; kind: StreetPropKind; speed: number; x: number; z: number };
  ropeSnapped: { id: string; kind: StreetPropKind; height: number };
};

interface Dim { w: number; l: number; h: number; mass: number }
const DIM: Record<StreetPropKind, Dim> = {
  piano: { w: 1.52, l: 0.64, h: 1.3, mass: 230 },
  garment_rack: { w: 1.5, l: 0.6, h: 1.72, mass: 34 },
  bundle: { w: 0.42, l: 0.32, h: 0.26, mass: 11 },
  rope_coil: { w: 0.5, l: 0.5, h: 0.12, mass: 6 },
};
const ROPE = 0x9a8a62;

// ---------------------------------------------------------------------------------- geometry
function buildPiano(lod: 0 | 1, tarp: boolean): THREE.BufferGeometry {
  const b = new GeoBuilder();
  const { w, l, h } = DIM.piano;
  if (tarp) {
    // canvas tarp: a slightly loose shroud with a sagging top, folds at the corners, a skirt
    // bunched on the deck, and three lashings of rope around it
    const t = 0.05, rows: V3[][] = [];
    const n = lod === 0 ? 6 : 2;
    for (let i = 0; i <= n; i++) {
      const y = (i / n) * (h + 0.06), bulge = Math.sin((i / n) * Math.PI) * 0.03 + (i === 0 ? 0.06 : 0);
      const hx = w / 2 + t + bulge, hz = l / 2 + t + bulge, c = 0.06;
      rows.push([[hx - c, y, -hz], [hx, y, -hz + c], [hx, y, hz - c], [hx - c, y, hz], [-hx + c, y, hz], [-hx, y, hz - c], [-hx, y, -hz + c], [-hx + c, y, -hz]]);
    }
    b.grid(rows, 'vinyl', { closeJ: true, inside: [0, h / 2, 0] });
    const top = rows[rows.length - 1].map(([x, y, z]) => [x * 0.98, y - 0.03, z * 0.98] as V3);
    b.cap(top, 'vinyl', [0, 1, 0]);
    if (lod === 0) for (const sx of [-1, 1]) for (const sz of [-1, 1]) b.box('vinyl', sx * (w / 2 + 0.04), h * 0.5, sz * (l / 2 + 0.06), 0.04, h * 0.8, 0.05, sx * sz * 0.6); // corner folds
    for (const y of [0.25, 0.7, 1.12]) {
      const hx = w / 2 + 0.085, hz = l / 2 + 0.085;
      b.tubePath('seat', [[-hx, y, -hz], [hx, y + 0.02, -hz], [hx, y + 0.03, hz], [-hx, y + 0.01, hz], [-hx, y, -hz]], 0.012, 5);
    }
    // a corner of the tarp flipped up: the dark case and a caster show (it IS a piano)
    b.box('paint', -w / 2 + 0.12, 0.13, l / 2 + 0.02, 0.22, 0.2, 0.02);
    b.box('chrome', -w / 2 + 0.12, 0.03, l / 2 - 0.08, 0.05, 0.06, 0.05);
    return b.build();
  }
  // case: sides (cheeks), top lid, front board, keybed with keys, toe blocks, pedals, casters
  b.box('paint', 0, h / 2 + 0.04, -0.04, w, h - 0.08, l - 0.22);          // back case
  for (const sx of [-1, 1]) b.box('paint', sx * (w / 2 - 0.03), h / 2, 0.0, 0.06, h, l - 0.04);  // cheeks
  b.box('paint', 0, h + 0.015, -0.02, w + 0.02, 0.03, l - 0.12);          // lid
  b.box('paint', 0, 0.98, 0.13, w - 0.12, 0.5, 0.03);                      // upper front board
  if (lod === 0) b.box('chrome', 0, 1.0, 0.15, 0.5, 0.18, 0.01);           // music shelf rail
  b.box('paint', 0, 0.68, 0.18, w - 0.12, 0.06, 0.26);                     // keybed
  b.box('white', 0, 0.715, 0.24, w - 0.2, 0.02, 0.14);                     // white keys
  if (lod === 0) for (let k = 0; k < 36; k++) { const o = k % 5; if (o === 2) continue; b.box('trim', -w / 2 + 0.16 + k * ((w - 0.32) / 36), 0.735, 0.21, 0.012, 0.02, 0.08); }
  b.box('paint', 0, 0.76, 0.17, w - 0.12, 0.02, 0.06, 0, -0.2);            // fallboard (open)
  b.box('paint', 0, 0.3, 0.12, w - 0.12, 0.6, 0.03);                       // lower front board
  for (const sx of [-1, 1]) {
    b.box('paint', sx * (w / 2 - 0.05), 0.4, 0.3, 0.06, 0.06, 0.22);       // keybed arms
    b.add('paint', new THREE.CylinderGeometry(0.03, 0.025, 0.58, lod === 0 ? 10 : 5), new THREE.Matrix4().makeTranslation(sx * (w / 2 - 0.05), 0.31, 0.38)); // turned legs
    b.box('paint', sx * (w / 2 - 0.05), 0.02, 0.24, 0.07, 0.04, 0.42);     // toe blocks
  }
  for (let k = 0; k < 2; k++) b.box('chrome', -0.06 + k * 0.12, 0.08, 0.2, 0.04, 0.015, 0.1);  // pedals
  for (const sx of [-1, 1]) for (const z of [-0.2, 0.38]) b.add('chrome', new THREE.SphereGeometry(0.03, 8, 6), new THREE.Matrix4().makeTranslation(sx * (w / 2 - 0.06), 0.03, z));
  return b.build();
}

function buildRack(lod: 0 | 1, variant: number, brokenLock: boolean): THREE.BufferGeometry {
  const b = new GeoBuilder();
  const { w, l, h } = DIM.garment_rack;
  const seg = lod === 0 ? 8 : 4;
  for (const sx of [-1, 1]) {
    b.tubePath('chrome', [[sx * (w / 2 - 0.05), 0.1, 0], [sx * (w / 2 - 0.05), h, 0]], 0.016, seg); // upright
    b.tubePath('chrome', [[sx * (w / 2 - 0.05), 0.1, -l / 2 + 0.04], [sx * (w / 2 - 0.05), 0.1, l / 2 - 0.04]], 0.016, seg); // foot
    for (const sz of [-1, 1]) {
      const cx = sx * (w / 2 - 0.05), cz = sz * (l / 2 - 0.05);
      b.box('trim', cx, 0.075, cz, 0.03, 0.05, 0.03);
      b.add('rubber', new THREE.CylinderGeometry(0.04, 0.04, 0.025, lod === 0 ? 12 : 6).rotateZ(Math.PI / 2), new THREE.Matrix4().makeTranslation(cx, 0.04, cz));
      // wheel locks: red tabs; the broken one hangs off at an angle
      const broken = brokenLock && sx > 0 && sz > 0;
      if (lod === 0) b.box('taillamp', cx + (broken ? 0.03 : 0.0), broken ? 0.03 : 0.07, cz + 0.045, 0.02, 0.012, 0.04, 0, broken ? -0.9 : 0);
    }
  }
  b.tubePath('chrome', [[-w / 2 + 0.05, h, 0], [w / 2 - 0.05, h, 0]], 0.014, seg); // hanging rail
  b.tubePath('chrome', [[-w / 2 + 0.05, 0.1, 0], [w / 2 - 0.05, 0.1, 0]], 0.012, seg); // base bar
  // garments on hangers: coats and dresses in the four paint slots, slightly swung
  const slots = ['paint', 'paint2', 'roof', 'vinyl'] as const;
  const n = lod === 0 ? 14 : 6;
  for (let i = 0; i < n; i++) {
    const x = -w / 2 + 0.16 + (i * (w - 0.32)) / (n - 1);
    const len = 0.95 + ((i * 7 + variant) % 5) * 0.08, sw = ((i * 13 + variant * 3) % 7 - 3) * 0.03;
    if (lod === 0) b.tubePath('chrome', [[x - 0.012, h, 0], [x, h + 0.05, 0], [x + 0.012, h, 0]], 0.004, 3);
    b.box(slots[(i + variant) % 4], x, h - 0.06 - len / 2, sw * 0.5, 0.05, len, 0.46, 0, sw); // garment
    if (lod === 0) b.box(slots[(i + variant) % 4], x, h - 0.08, 0, 0.06, 0.06, 0.5); // shoulders
  }
  // dry-cleaner plastic over the last three (glass slot reads as film)
  if (lod === 0) b.box('glass', w / 2 - 0.3, h - 0.55, 0, 0.3, 1.0, 0.54);
  return b.build();
}

/** A rolling rack to look at only, without a body (engine/Burden.ts pushes it along with somebody). Its length is x. */
export function rackMesh(quality: Quality, variant = 0): THREE.Mesh {
  const v = variant % 4, mats = createMaterialSet(quality, { ...rackPaint(v), metallic: false, dirt: 0.35, seat: ROPE });
  const mesh = new THREE.Mesh(buildRack(0, v, false), mats.array); mesh.castShadow = mesh.receiveShadow = true; mesh.name = 'pushed rack'; return mesh;
}
const rackPaint = (v: number) => ({ paint: [0x2a2a30, 0x6a2a2a, 0x3a4a6a, 0x8a7a5a][v], paint2: [0xb83a3a, 0xd8c8a0, 0x2a5a3a, 0x4a3a5a][v], roof: [0x7a6a5a, 0x1a1a1a, 0xc8b890, 0x9a3a5a][v], vinyl: [0xc8c0b0, 0x5a6a4a, 0x8a5a3a, 0x2a3a5a][v] });

function buildBundle(lod: 0 | 1): THREE.BufferGeometry {
  const b = new GeoBuilder();
  const { w, l, h } = DIM.bundle;
  b.box('white', 0, h / 2, 0, w, h, l);                                  // folded papers
  if (lod === 0) for (let k = 0; k < 6; k++) b.box('interior', 0, 0.02 + k * 0.042, l / 2 + 0.001, w - 0.01, 0.003, 0.002); // edges of the folds
  b.box('trim', 0, h + 0.001, -l / 2 + 0.07, w * 0.8, 0.002, 0.06);    // masthead on the top copy
  for (const x of [-0.12, 0.12]) {                                        // two wire ties
    b.box('chrome', x, h + 0.004, 0, 0.006, 0.006, l + 0.01);
    b.box('chrome', x, h / 2, l / 2 + 0.004, 0.006, h, 0.006);
    b.box('chrome', x, h / 2, -l / 2 - 0.004, 0.006, h, 0.006);
    b.box('chrome', x, -0.002, 0, 0.006, 0.006, l + 0.01);
  }
  return b.build();
}

function buildCoil(lod: 0 | 1, frayed: boolean): THREE.BufferGeometry {
  const b = new GeoBuilder();
  const loops = lod === 0 ? 5 : 2;
  for (let k = 0; k < loops; k++) b.add('seat', new THREE.TorusGeometry(0.2 - k * 0.012, 0.016, 6, lod === 0 ? 24 : 10).rotateX(Math.PI / 2), new THREE.Matrix4().makeTranslation((k % 2) * 0.01, 0.016 + k * 0.022, (k % 3) * 0.008));
  b.tubePath('seat', [[0.2, 0.03, 0], [0.32, 0.02, 0.08], [0.42, 0.016, 0.06]], 0.016, 6); // tail
  if (frayed && lod === 0) for (let k = 0; k < 6; k++) { const a = (k / 6) * 1.2 - 0.6; b.tubePath('seat', [[0.42, 0.016, 0.06], [0.42 + Math.cos(a) * 0.08, 0.016 + (k % 2) * 0.01, 0.06 + Math.sin(a) * 0.08]], 0.004, 3); }
  return b.build();
}

// ---------------------------------------------------------------------------------- runtime
interface Item {
  id: string; kind: StreetPropKind; dim: Dim;
  body: RAPIER.RigidBody; colliders: RAPIER.Collider[];
  mesh: THREE.Mesh; mats: MaterialSet;
  airborne: boolean; minY: number; hitCooldown: number; smashed: boolean;
  tie: { anchor: RAPIER.RigidBody; joint: RAPIER.ImpulseJoint; at: THREE.Vector3; line: THREE.Mesh[]; local: V3; length: number } | null;
  hoist: Hoist | null;
  locked: boolean; brokenLock: boolean;
}
interface Hoist {
  top: THREE.Vector3; haul: THREE.Vector3; length: number;
  anchor: RAPIER.RigidBody; joint: RAPIER.ImpulseJoint | null;
  upper: THREE.Mesh; lower: THREE.Mesh; falls: THREE.Mesh[]; slings: THREE.Mesh[]; hauling: THREE.Mesh[];
  snapped: boolean; frayed: boolean;
}

const _v = new THREE.Vector3(), _w = new THREE.Vector3(), _d = new THREE.Vector3(), _q = new THREE.Quaternion(), _up = new THREE.Vector3(0, 1, 0);

export class StreetProps {
  readonly object = new THREE.Group();
  private items = new Map<string, Item>();
  private geo = new Map<string, THREE.BufferGeometry>();
  private listeners = new Map<keyof EventMap, Set<(e: never) => void>>();
  private ropeMat = new THREE.MeshStandardNodeMaterial({ color: ROPE, roughness: 0.9 });
  private stringMat = new THREE.MeshStandardNodeMaterial({ color: 0xd8d0b8, roughness: 0.9 });
  private blockMat = new THREE.MeshStandardNodeMaterial({ color: 0x5a4028, roughness: 0.7 });
  private ropeGeo = new THREE.CylinderGeometry(1, 1, 1, 6).translate(0, 0.5, 0);
  private debris: { body: RAPIER.RigidBody; mesh: THREE.Mesh; age: number }[] = [];
  private seq = 0;

  constructor(private world: RAPIER.World, scene: THREE.Object3D, readonly quality: Quality) {
    this.object.name = 'street-props';
    scene.add(this.object);
  }

  on<K extends keyof EventMap>(type: K, cb: (e: EventMap[K]) => void) {
    let s = this.listeners.get(type); if (!s) this.listeners.set(type, (s = new Set()));
    s.add(cb as (e: never) => void);
    return () => s!.delete(cb as (e: never) => void);
  }
  private emit<K extends keyof EventMap>(type: K, e: EventMap[K]) { this.listeners.get(type)?.forEach((cb) => (cb as (x: EventMap[K]) => void)(e)); }

  get count() { return this.items.size; }
  body(id: string) { return this.items.get(id)?.body ?? null; }
  object3d(id: string) { return this.items.get(id)?.mesh ?? null; }

  // ------------------------------------------------------------------ spawning
  spawn(kind: StreetPropKind, pose: Pose, o: StreetPropOptions = {}, id = `${kind}${++this.seq}`): string {
    const dim = DIM[kind];
    const variant = o.variant ?? this.seq;
    const key = `${kind}|${o.tarp ? 1 : 0}|${kind === 'garment_rack' ? variant % 4 : 0}|${o.brokenLock ? 1 : 0}|${o.frayed ? 1 : 0}`;
    let g = this.geo.get(key);
    if (!g) {
      g = kind === 'piano' ? buildPiano(0, !!o.tarp) : kind === 'garment_rack' ? buildRack(0, variant % 4, !!o.brokenLock) : kind === 'bundle' ? buildBundle(0) : buildCoil(0, !!o.frayed);
      this.geo.set(key, g);
    }
    const mats = createMaterialSet(this.quality, {
      paint: kind === 'piano' ? 0x2a1810 : kind === 'garment_rack' ? [0x2a2a30, 0x6a2a2a, 0x3a4a6a, 0x8a7a5a][variant % 4] : 0xe8e2d0,
      paint2: kind === 'garment_rack' ? [0xb83a3a, 0xd8c8a0, 0x2a5a3a, 0x4a3a5a][variant % 4] : 0x8a2b20,
      roof: kind === 'garment_rack' ? [0x7a6a5a, 0x1a1a1a, 0xc8b890, 0x9a3a5a][variant % 4] : 0x2a2a2a,
      vinyl: kind === 'piano' ? 0x6e6a4e : kind === 'garment_rack' ? [0xc8c0b0, 0x5a6a4a, 0x8a5a3a, 0x2a3a5a][variant % 4] : 0x2a2a2a,
      metallic: false, dirt: kind === 'bundle' ? 0.1 : 0.35, seat: ROPE,
    });
    const mesh = new THREE.Mesh(g, mats.array);
    mesh.castShadow = true; mesh.receiveShadow = true; mesh.name = `street:${id}`;
    this.object.add(mesh);
    const y = pose.y ?? this.ground(pose.x, pose.z);
    _q.setFromAxisAngle(_up, pose.yaw ?? 0);
    const body = this.world.createRigidBody(RAPIER.RigidBodyDesc.dynamic().setTranslation(pose.x, y + 0.002, pose.z).setRotation({ x: _q.x, y: _q.y, z: _q.z, w: _q.w })
      .setLinearDamping(kind === 'garment_rack' ? 0.05 : 0.2).setAngularDamping(kind === 'garment_rack' ? 0.3 : 0.6).setCanSleep(true).setCcdEnabled(kind === 'bundle'));
    const colliders: RAPIER.Collider[] = [];
    const mk = (cd: RAPIER.ColliderDesc) => { const c = this.world.createCollider(cd.setCollisionGroups(GROUPS.prop).setActiveEvents(RAPIER.ActiveEvents.COLLISION_EVENTS), body); colliders.push(c); return c; };
    if (kind === 'garment_rack') {
      // garments + frame as one box above the casters; four ball casters carry it. Locked casters
      // grip (high friction); unlocked (or the broken one) roll (near-frictionless)
      mk(RAPIER.ColliderDesc.cuboid(dim.w / 2, (dim.h - 0.12) / 2, 0.24).setTranslation(0, 0.12 + (dim.h - 0.12) / 2, 0).setMass(dim.mass * 0.8).setFriction(0.5));
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) mk(RAPIER.ColliderDesc.ball(0.04).setTranslation(sx * (dim.w / 2 - 0.05), 0.04, sz * (dim.l / 2 - 0.05)).setMass(dim.mass * 0.05).setFriction(0.9).setFrictionCombineRule(RAPIER.CoefficientCombineRule.Min));
    } else {
      mk(RAPIER.ColliderDesc.cuboid(dim.w / 2, dim.h / 2, dim.l / 2).setTranslation(0, dim.h / 2, 0).setMass(dim.mass).setFriction(kind === 'piano' ? 0.55 : 0.7).setRestitution(kind === 'bundle' ? 0.1 : 0.02));
    }
    const it: Item = { id, kind, dim, body, colliders, mesh, mats, airborne: false, minY: y, hitCooldown: 0, smashed: false, tie: null, hoist: null, locked: true, brokenLock: !!o.brokenLock };
    this.items.set(id, it);
    if (kind === 'garment_rack') this.setLocked(id, true);
    this.sync(it);
    return id;
  }

  /** Put a prop on a vehicle's flatbed (stake bed): `along` 0 = headboard .. 1 = tailgate. */
  spawnOnDeck(kind: StreetPropKind, vehicle: Vehicle, o: StreetPropOptions = {}, along = 0.35, across = 0, yaw = 0): string {
    const spec = vehicle.asset.spec;
    const deck = spec.cargo?.find((c) => c.kind === 'flatbed');
    if (!deck) throw new Error(`${spec.id} has no flatbed`);
    const mid = sMid(spec);
    const dim = DIM[kind];
    const s = deck.s0 + 0.12 + dim.l / 2 + along * (deck.s1 - deck.s0 - 0.24 - dim.l);
    vehicle.object.updateMatrixWorld();
    const p = vehicle.object.localToWorld(_v.set(across, deck.y1 + 0.01, s - mid));
    const vYaw = new THREE.Euler().setFromQuaternion(vehicle.object.getWorldQuaternion(_q), 'YXZ').y;
    return this.spawn(kind, { x: p.x, y: p.y, z: p.z, yaw: vYaw + yaw }, o);
  }

  /** Top of a flatbed's stake side, world space (for lashing ropes or rope coil placement). */
  deckHeight(vehicle: Vehicle) { const d = vehicle.asset.spec.cargo?.find((c) => c.kind === 'flatbed'); return d ? d.y1 + FLAT_STAKE : null; }

  /**
   * Drop `n` bulldog bundles off the back of a (moving) truck: they leave the tail at the truck's
   * speed, tumble and skid. Returns the bundle ids; each fires `landed` on first ground contact.
   */
  dropBundles(vehicle: Vehicle, n = 3): string[] {
    const g = vehicle.asset.lod0;
    vehicle.object.updateMatrixWorld();
    const lv = vehicle.body.linvel();
    const out: string[] = [];
    const yaw = new THREE.Euler().setFromQuaternion(vehicle.object.getWorldQuaternion(_q), 'YXZ').y;
    for (let i = 0; i < n; i++) {
      const p = vehicle.object.localToWorld(_v.set((i - (n - 1) / 2) * 0.35, 1.3 + (i % 2) * 0.1, g.maxZ + 0.35));
      const id = this.spawn('bundle', { x: p.x, y: p.y, z: p.z, yaw: yaw + (Math.random() - 0.5) * 0.6 });
      const b = this.items.get(id)!.body;
      const back = _w.set(0, 0, 1).applyQuaternion(vehicle.object.getWorldQuaternion(_q));
      b.setLinvel({ x: lv.x + back.x * 1.5 + (Math.random() - 0.5), y: 0.8 + Math.random(), z: lv.z + back.z * 1.5 + (Math.random() - 0.5) }, true);
      b.setAngvel({ x: (Math.random() - 0.5) * 6, y: (Math.random() - 0.5) * 4, z: (Math.random() - 0.5) * 6 }, true);
      this.items.get(id)!.airborne = true;
      out.push(id);
    }
    return out;
  }

  // ------------------------------------------------------------------ garment rack: locks and the string
  /** Wheel locks on (grip) or off (roll). A rack with a broken lock always rolls on that caster. */
  setLocked(id: string, on: boolean) {
    const it = this.items.get(id); if (!it || it.kind !== 'garment_rack') return;
    it.locked = on;
    it.colliders.slice(1).forEach((c, k) => c.setFriction(on && !(it.brokenLock && k === 3) ? 0.9 : 0.004));
    it.body.wakeUp();
  }

  /** Tie the prop to a fixed point (a pole) with string of `length` m. */
  tie(id: string, at: { x: number; y: number; z: number }, length: number) {
    const it = this.items.get(id); if (!it) return;
    this.untie(it, false);
    const anchor = this.world.createRigidBody(RAPIER.RigidBodyDesc.fixed().setTranslation(at.x, at.y, at.z));
    const local: V3 = it.kind === 'garment_rack' ? [it.dim.w / 2 - 0.05, 0.9, 0] : [0, it.dim.h * 0.8, 0];
    const joint = this.world.createImpulseJoint(RAPIER.JointData.rope(length, { x: 0, y: 0, z: 0 }, { x: local[0], y: local[1], z: local[2] }), anchor, it.body, true);
    const line = Array.from({ length: 8 }, () => { const m = new THREE.Mesh(this.ropeGeo, this.stringMat); this.object.add(m); return m; });
    it.tie = { anchor, joint, at: new THREE.Vector3(at.x, at.y, at.z), line, local, length };
  }
  /** Cut (or snap) the string: the prop is loose (`loose`). */
  cut(id: string) { const it = this.items.get(id); if (it) this.untie(it, true); }
  private untie(it: Item, emit: boolean) {
    if (!it.tie) return;
    this.world.removeImpulseJoint(it.tie.joint, true);
    this.world.removeRigidBody(it.tie.anchor);
    for (const m of it.tie.line) m.removeFromParent();
    it.tie = null;
    it.body.wakeUp();
    if (emit) this.emit('loose', { id: it.id, kind: it.kind });
  }

  // ------------------------------------------------------------------ piano: block and tackle
  /**
   * Hang a prop from a block and tackle: the upper block at `top` (a beam over a window), the
   * hauling line running down to `haul` (where the men pull). `length` = rope from the upper block
   * to the sling point; shorten it with setHoistLength to lift. `frayed` ropes can snap.
   */
  hoist(id: string, top: { x: number; y: number; z: number }, haul: { x: number; y: number; z: number }, length: number, frayed = true) {
    const it = this.items.get(id); if (!it) return;
    this.dropHoist(it);
    const anchor = this.world.createRigidBody(RAPIER.RigidBodyDesc.fixed().setTranslation(top.x, top.y, top.z));
    const mkRope = () => { const m = new THREE.Mesh(this.ropeGeo, this.ropeMat); m.castShadow = true; this.object.add(m); return m; };
    const block = (s: number) => {
      const g = new THREE.BoxGeometry(0.12 * s, 0.28 * s, 0.1 * s);
      const m = new THREE.Mesh(g, this.blockMat); m.castShadow = true; this.object.add(m);
      const hook = new THREE.Mesh(new THREE.TorusGeometry(0.035 * s, 0.01 * s, 5, 10, Math.PI * 1.4), this.blockMat);
      hook.position.y = -0.18 * s; m.add(hook);
      return m;
    };
    it.hoist = { top: new THREE.Vector3(top.x, top.y, top.z), haul: new THREE.Vector3(haul.x, haul.y, haul.z), length, anchor, joint: null, upper: block(1.2), lower: block(1), falls: [mkRope(), mkRope(), mkRope(), mkRope()], slings: [mkRope(), mkRope(), mkRope(), mkRope()], hauling: Array.from({ length: 10 }, mkRope), snapped: false, frayed };
    it.hoist.upper.position.copy(it.hoist.top);
    this.setHoistLength(id, length);
  }
  setHoistLength(id: string, length: number) {
    const it = this.items.get(id); const h = it?.hoist; if (!it || !h || h.snapped) return;
    h.length = Math.max(0.6, length);
    if (h.joint) this.world.removeImpulseJoint(h.joint, true);
    h.joint = this.world.createImpulseJoint(RAPIER.JointData.rope(h.length, { x: 0, y: 0, z: 0 }, { x: 0, y: it.dim.h + 0.45, z: 0 }), h.anchor, it.body, true);
    it.body.wakeUp();
  }
  hoistLength(id: string) { return this.items.get(id)?.hoist?.length ?? null; }
  /** The frayed rope parts: the load drops (`ropeSnapped`, then `smashed` / `landed`). */
  snapRope(id: string) {
    const it = this.items.get(id); const h = it?.hoist; if (!it || !h || h.snapped) return;
    if (h.joint) this.world.removeImpulseJoint(h.joint, true);
    h.joint = null; h.snapped = true;
    it.airborne = true; it.minY = Infinity;
    it.body.wakeUp();
    this.emit('ropeSnapped', { id, kind: it.kind, height: it.body.translation().y - this.ground(it.body.translation().x, it.body.translation().z) });
  }
  private dropHoist(it: Item) {
    const h = it.hoist; if (!h) return;
    if (h.joint) this.world.removeImpulseJoint(h.joint, true);
    this.world.removeRigidBody(h.anchor);
    for (const m of [h.upper, h.lower, ...h.falls, ...h.slings, ...h.hauling]) m.removeFromParent();
    it.hoist = null;
  }

  remove(id: string) {
    const it = this.items.get(id); if (!it) return;
    this.untie(it, false); this.dropHoist(it);
    this.world.removeRigidBody(it.body);
    it.mesh.removeFromParent(); it.mats.dispose();
    this.items.delete(id);
  }

  // ------------------------------------------------------------------ per frame
  update(dt: number) {
    for (const it of this.items.values()) {
      it.hitCooldown -= dt;
      this.sync(it);
      const p = it.body.translation(), lv = it.body.linvel();
      // landing: first ground contact after a drop / fall
      if (it.airborne) {
        let touched = false;
        for (const c of it.colliders) this.world.contactPairsWith(c, (o) => { if (!vehicleOfCollider(o) && (o.collisionGroups() >>> 16 & G.WORLD) && this.touching(c, o)) touched = true; });
        if (touched) {
          it.airborne = false;
          const speed = Math.hypot(lv.x, lv.y, lv.z) + Math.max(0, -this.lastVy(it));
          if (it.kind === 'piano' && speed > 5 && !it.smashed) this.smash(it, speed);
          else this.emit('landed', { id: it.id, kind: it.kind, speed, x: p.x, z: p.z });
        }
      }
      (it as Item & { vy?: number }).vy = lv.y;
      // hits on people / cars (runaway rack, swinging piano)
      if (it.hitCooldown <= 0) for (const c of it.colliders) this.world.contactPairsWith(c, (o) => {
        if (it.hitCooldown > 0) return;
        const veh = vehicleOfCollider(o);
        const og = o.collisionGroups() >>> 16;
        if (!veh && !(og & (G.NPC | G.PLAYER))) return;
        if (!this.touching(c, o)) return;
        const ov = veh ? veh.body.linvel() : { x: 0, y: 0, z: 0 };
        const speed = Math.hypot(lv.x - ov.x, lv.z - ov.z);
        if (speed < 1.2) return;
        it.hitCooldown = 0.6;
        this.emit('hit', { id: it.id, kind: it.kind, by: veh?.driverId ?? null, byVehicle: veh?.id, speed });
      });
    }
    for (const d of this.debris) {
      d.age += dt;
      const t = d.body.translation(), r = d.body.rotation();
      d.mesh.position.set(t.x, t.y, t.z); d.mesh.quaternion.set(r.x, r.y, r.z, r.w);
    }
    this.debris = this.debris.filter((d) => { if (d.age < 90) return true; this.world.removeRigidBody(d.body); d.mesh.removeFromParent(); d.mesh.geometry.dispose(); return false; });
  }
  /** A real contact (manifold points), not just overlapping bounding boxes. */
  private touching(a: RAPIER.Collider, b: RAPIER.Collider) {
    let n = 0;
    this.world.contactPair(a, b, (m) => { n += m.numContacts(); });
    return n > 0;
  }
  private lastVy(it: Item) { return (it as Item & { vy?: number }).vy ?? 0; }

  private smash(it: Item, speed: number) {
    it.smashed = true;
    const p = it.body.translation();
    this.emit('smashed', { id: it.id, kind: it.kind, speed, x: p.x, z: p.z });
    // the case bursts: boards, keys and a few strings' worth of splinters
    const wood = it.mats.array[0];
    for (let k = 0; k < 18; k++) {
      const white = k % 3 === 0;
      const sx = white ? 0.024 : 0.05 + Math.random() * 0.25, sy = white ? 0.02 : 0.02, sz = white ? 0.14 : 0.1 + Math.random() * 0.5;
      const body = this.world.createRigidBody(RAPIER.RigidBodyDesc.dynamic().setTranslation(p.x + (Math.random() - 0.5) * 1.2, p.y + 0.3 + Math.random() * 0.8, p.z + (Math.random() - 0.5) * 0.6)
        .setLinvel((Math.random() - 0.5) * 5, 1.5 + Math.random() * 3, (Math.random() - 0.5) * 5).setAngvel({ x: Math.random() * 10, y: Math.random() * 10, z: Math.random() * 10 }).setCanSleep(true));
      this.world.createCollider(RAPIER.ColliderDesc.cuboid(sx / 2, sy / 2, sz / 2).setMass(white ? 0.05 : 1.5).setFriction(0.8).setCollisionGroups(groups(G.PROP, G.WORLD | G.PROP | G.VEHICLE)), body);
      const mesh = new THREE.Mesh(new THREE.BoxGeometry(sx, sy, sz), white ? new THREE.MeshStandardNodeMaterial({ color: 0xeee8d8, roughness: 0.4 }) : wood);
      mesh.castShadow = true;
      this.object.add(mesh);
      this.debris.push({ body, mesh, age: 0 });
    }
    // the rest of it settles low and broken: squash the case, knock it over a little
    it.mesh.scale.set(1.04, 0.72, 1.08);
    it.body.applyTorqueImpulse({ x: (Math.random() - 0.5) * 120, y: 0, z: (Math.random() - 0.5) * 220 }, true);
  }

  private sync(it: Item) {
    const t = it.body.translation(), r = it.body.rotation();
    it.mesh.position.set(t.x, t.y, t.z);
    it.mesh.quaternion.set(r.x, r.y, r.z, r.w);
    if (it.tie) {
      it.mesh.updateMatrixWorld();
      const a = it.mesh.localToWorld(_v.set(...it.tie.local));
      // string hangs in a shallow curve when slack (taut at full length)
      const dist = a.distanceTo(it.tie.at), slack = Math.max(0, it.tie.length - dist);
      this.curve(it.tie.line, it.tie.at, a, Math.sqrt((3 * Math.max(dist, 0.05) * slack) / 8), 0.003);
    }
    const h = it.hoist;
    if (h) {
      it.mesh.updateMatrixWorld();
      const sling = it.mesh.localToWorld(_v.set(0, it.dim.h + 0.45, 0)).clone();
      h.lower.visible = !h.snapped;
      h.lower.position.copy(sling).add(_w.set(0, 0.14, 0));
      h.lower.quaternion.identity();
      // four falls of the tackle between the blocks (or a frayed tail hanging from the top when snapped)
      for (let k = 0; k < 4; k++) {
        const ox = (k - 1.5) * 0.025;
        const a = _w.set(h.top.x + ox, h.top.y - 0.14, h.top.z);
        if (h.snapped) this.segment(h.falls[k], a, a.clone().add(new THREE.Vector3(ox, -0.6 - k * 0.15, 0)), 0.009);
        else this.segment(h.falls[k], a, sling.clone().add(new THREE.Vector3(ox, 0.28, 0)), 0.009);
      }
      for (let k = 0; k < 4; k++) {
        const corner = it.mesh.localToWorld(new THREE.Vector3((k & 1 ? 1 : -1) * (it.dim.w / 2 - 0.05), it.dim.h, (k & 2 ? 1 : -1) * (it.dim.l / 2 - 0.05)));
        h.slings[k].visible = !h.snapped || k < 2;
        this.segment(h.slings[k], h.snapped ? corner.clone().add(new THREE.Vector3(0, 0.4, 0)) : sling, corner, 0.01);
      }
      // the hauling line: the men hold it with a little slack, so it bellies out between block and hands
      const ht = new THREE.Vector3(h.top.x + 0.06, h.top.y, h.top.z);
      this.curve(h.hauling, ht, h.haul, 0.025 * Math.hypot(h.haul.x - ht.x, h.haul.z - ht.z) + 0.05, 0.01);
    }
  }

  /** A rope hanging between two points as a chain of segments along a parabola sagging `sag` m at mid-span. */
  private curve(chain: THREE.Mesh[], a: THREE.Vector3, b: THREE.Vector3, sag: number, r: number) {
    const n = chain.length, p = (t: number, out: THREE.Vector3) => out.lerpVectors(a, b, t).add(_up.clone().multiplyScalar(-4 * sag * t * (1 - t)));
    const p0 = new THREE.Vector3(), p1 = new THREE.Vector3();
    for (let i = 0; i < n; i++) { p(i / n, p0); p((i + 1) / n, p1); this.segment(chain[i], p0, p1, r); }
  }
  /** Stretch a unit rope cylinder between two points. */
  private segment(m: THREE.Mesh, a: THREE.Vector3, b: THREE.Vector3, r: number) {
    const d = _d.copy(b).sub(a), len = d.length();
    m.position.copy(a);
    m.quaternion.setFromUnitVectors(_up, len > 1e-6 ? d.divideScalar(len) : _up);
    m.scale.set(r, len, r);
  }

  private ground(x: number, z: number): number {
    const hit = this.world.castRay(new RAPIER.Ray({ x, y: 30, z }, { x: 0, y: -1, z: 0 }), 60, true, undefined, groups(0xffff, G.WORLD));
    return hit ? 30 - hit.timeOfImpact : 0;
  }

  dispose() {
    for (const id of [...this.items.keys()]) this.remove(id);
    for (const d of this.debris) { this.world.removeRigidBody(d.body); d.mesh.geometry.dispose(); }
    this.debris = [];
    for (const g of this.geo.values()) g.dispose();
    this.ropeGeo.dispose(); this.ropeMat.dispose(); this.stringMat.dispose(); this.blockMat.dispose();
    this.object.removeFromParent();
  }
}
