import * as THREE from 'three/webgpu';
import RAPIER from '../rapier';
import { createMaterialSet, type MaterialSet, type Quality } from '../gen/materials';
import { FadeLOD } from '../fadeLod';
import { Emitter } from '../effects';
import { vehicleOfCollider, Vehicle } from '../Vehicle';
import { MODEL_BY_ID } from '../models';
import { getAsset, variantOf } from '../assets';
import { sMid } from '../gen/spec';
import { shadowBake, groundPlane, shadowMaterial, glowTexture, additiveMaterial, groundLightLevel } from '../lighting';
import { GROUPS, G, groups } from '../../shared/physicsGroups';
import { VENDOR_SPECS, GOODS, buildDressedProp, dressSpec, dressKey, umbrellaOf, type VendorPropId, type VendorPropSpec, type GoodsKind, type VendorDressing } from './vendorModels';
import { brandFor, type VendorBrand } from './brands';
import { vendorArtUrl, vendorArtTexture, goreLayout, goreGeometry } from './vendorArt';

/**
 * One entry of sim.vendorViews (sim, claude/nice-sagan-2jh4m2). `id` is the stall instance
 * (what cartHit reports); `prop` is the prop kind. State 'arriving' / 'leaving' = being pushed.
 */
export interface VendorView {
  id: string;
  /** A cart or stand prop, or a vending vehicle model id ('van_coffee', 'scoop'): spawned as a parked vehicle. */
  prop: VendorPropId | string;
  cartX: number; cartZ: number; cartYaw: number;
  open: boolean;
  umbrella: boolean;
  variant: number;
  state: string;
  /** Story dressing (foreshadow.json): half cart, sewn umbrella, second apron, dented body. */
  dress?: VendorDressing;
}
/** A view whose prop is a cart or stand (not a vending vehicle). */
type CartView = VendorView & { prop: VendorPropId };
export interface CartHitEvent { id: string; prop: VendorPropId; by: string | null; byVehicle?: string; speed: number }
export interface CartTippedEvent { id: string; prop: VendorPropId; position: THREE.Vector3 }
/** A shoved (not tipped) cart came to rest somewhere new: sim moves its queue (vendorCartMoved). */
export interface CartMovedEvent { id: string; prop: VendorPropId; x: number; z: number; yaw: number }
type EventMap = { cartHit: CartHitEvent; tipped: CartTippedEvent; spill: { id: string; count: number }; cartMoved: CartMovedEvent };

const LOD_DIST: Record<Quality, number> = { low: 18, medium: 30, high: 40, ultra: 55 };
const MAX_GOODS = 240;
const GOODS_LIFE = 60;
const _v = new THREE.Vector3(), _q = new THREE.Quaternion(), _m = new THREE.Matrix4(), _s = new THREE.Vector3();

interface Item {
  view: CartView;
  spec: VendorPropSpec;
  body: RAPIER.RigidBody;
  collider: RAPIER.Collider;
  object: THREE.Group;
  lod: FadeLOD;
  meshes: THREE.Mesh[];
  mats: MaterialSet;
  panels: THREE.Mesh[];
  panelTex: THREE.CanvasTexture | null;
  shadow: THREE.Mesh;
  shadowMat: THREE.MeshBasicNodeMaterial;
  /** Practical light (hot-dog and nut carts had a bare bulb): emissive bulb + ground glow. */
  bulb: { mesh: THREE.Mesh; mat: THREE.MeshStandardNodeMaterial; glow: THREE.Mesh; glowMat: THREE.MeshBasicNodeMaterial } | null;
  steam: Emitter | null;
  geoKey: string;
  brand: VendorBrand;
  umbrellaText: THREE.Mesh | null;
  /** Narrative's painted umbrella gores over the stripe canopy (only when the art is in art/vendors). */
  canopy: THREE.Mesh | null;
  stripes: number;
  kinematic: boolean;
  /** Hit by something: stop following the sim until righted or a new push cycle begins. */
  hitLock: boolean;
  tipped: boolean;
  spilled: number;
  lastMoving: boolean;
  hitCooldown: number;
  /** Last rest position reported (cartMoved) or placed by the sim. */
  rest: { x: number; z: number; yaw: number };
  restT: number;
  groundY: number;
}
interface Good { kind: GoodsKind; body: RAPIER.RigidBody; age: number }

/**
 * Street-vendor props as physics objects: pushable, knock-over, goods spill as debris.
 *   const props = factory.createVendorProps(world, scene);
 *   per frame: props.sync(sim.vendorViews); world.step(); props.update(dt);
 *   props.on('cartHit', (e) => gameplay.cartHit(e));  sim cartRighted -> props.right(id)
 */
export class VendorProps {
  readonly object = new THREE.Group();
  private items = new Map<string, Item>();
  private goods: Good[] = [];
  private goodsMeshes = new Map<GoodsKind, THREE.InstancedMesh>();
  private geoCache = new Map<string, THREE.BufferGeometry>();
  private listeners = new Map<keyof EventMap, Set<(e: never) => void>>();
  private t = 0;

  constructor(private world: RAPIER.World, private scene: THREE.Object3D, readonly quality: Quality) {
    this.object.name = 'vendor-props';
    scene.add(this.object);
  }

  on<K extends keyof EventMap>(type: K, cb: (e: EventMap[K]) => void) {
    let s = this.listeners.get(type); if (!s) this.listeners.set(type, (s = new Set()));
    s.add(cb as (e: never) => void);
    return () => s!.delete(cb as (e: never) => void);
  }
  private emit<K extends keyof EventMap>(type: K, e: EventMap[K]) { this.listeners.get(type)?.forEach((cb) => (cb as (x: EventMap[K]) => void)(e)); }

  /** Told every frame about each cart: `on` is what its wares lie on (null: closed, tipped over, half a cart, or gone). The food is drawn by src/food/CartFood.ts. */
  wares: ((id: string, prop: VendorPropId, on: THREE.Object3D | null, umbrella: ReturnType<typeof umbrellaOf>) => void) | null = null;

  get count() { return this.items.size; }
  /** goods lying about on this ground are gone (a film is made there) */
  sweep(on: (x: number, z: number) => boolean) { this.goods = this.goods.filter((g) => { const p = g.body.translation(); if (!on(p.x, p.z)) return true; this.world.removeRigidBody(g.body); return false; }); }
  get liveGoods() { return this.goods.length; }

  // ------------------------------------------------------------------ sim sync
  /** Create / update / remove props from the sim's views (call before world.step). */
  /** Vending vehicles (coffee van, ice-cream truck) parked at their pitch: real parked vehicles. */
  private vans = new Map<string, Vehicle>();
  sync(views: readonly VendorView[]) {
    const seen = new Set<string>();
    for (const v of views) {
      if (!VENDOR_SPECS[v.prop as VendorPropId]) {
        const spec = MODEL_BY_ID.get(v.prop);
        if (!spec) continue;
        seen.add(v.id);
        if (!this.vans.has(v.id)) {
          const va = variantOf(spec, v.variant);
          const van = new Vehicle(this.world, this.scene, getAsset(spec, va), va, { x: v.cartX, y: this.ground(v.cartX, v.cartZ) + 0.1, z: v.cartZ, yaw: v.cartYaw }, this.quality, { id: `vendor:${v.id}`, running: false });
          van.setParked(true);
          this.vans.set(v.id, van);
        }
        continue;
      }
      seen.add(v.id);
      let it = this.items.get(v.id);
      if (!it) it = this.create(v as CartView);
      it.view = v as CartView;
      this.refreshVisuals(it);
      const moving = v.state === 'arriving' || v.state === 'leaving';
      if (moving && !it.lastMoving) it.hitLock = false; // a new push cycle: follow the sim again
      it.lastMoving = moving;
      if (it.spec.fixed) continue;
      if (moving && !it.hitLock) {
        if (!it.kinematic) this.setKinematic(it, true);
        it.groundY = this.ground(v.cartX, v.cartZ);
        _q.setFromAxisAngle(_v.set(0, 1, 0), v.cartYaw);
        it.body.setNextKinematicTranslation({ x: v.cartX, y: it.groundY, z: v.cartZ });
        it.rest = { x: v.cartX, z: v.cartZ, yaw: v.cartYaw };
        it.body.setNextKinematicRotation({ x: _q.x, y: _q.y, z: _q.z, w: _q.w });
      } else if (it.kinematic) this.setKinematic(it, false); // parked: a dynamic body at rest
    }
    for (const [id, it] of this.items) if (!seen.has(id)) { this.destroy(it); this.items.delete(id); }
    for (const [id, van] of this.vans) if (!seen.has(id)) { van.dispose(); this.vans.delete(id); }
  }

  /** After world.step(): contacts -> hits, tip-over, spilled goods, visuals. */
  update(dt: number) {
    this.t += dt;
    for (const van of this.vans.values()) van.update(dt);
    for (const it of this.items.values()) {
      it.hitCooldown -= dt;
      this.detectHits(it);
      // tipped over: spill everything once
      const r = it.body.rotation();
      _q.set(r.x, r.y, r.z, r.w);
      const up = _v.set(0, 1, 0).applyQuaternion(_q).y;
      if (!it.tipped && up < 0.55 && !it.spec.fixed) {
        it.tipped = true;
        this.spill(it, 1);
        const p = it.body.translation();
        this.emit('tipped', { id: it.view.id, prop: it.view.prop, position: new THREE.Vector3(p.x, p.y, p.z) });
      }
      // a shoved cart that stayed upright and came to rest somewhere new: tell the sim
      const p = it.body.translation();
      if (it.hitLock && !it.tipped && !it.spec.fixed) {
        const lv = it.body.linvel();
        it.restT = Math.hypot(lv.x, lv.y, lv.z) < 0.05 ? it.restT + dt : 0;
        if (it.restT > 0.5 && Math.hypot(p.x - it.rest.x, p.z - it.rest.z) > 0.25) {
          const f = _s.set(0, 0, 1).applyQuaternion(_q);
          const yaw = Math.atan2(f.x, f.z);
          it.rest = { x: p.x, z: p.z, yaw };
          this.emit('cartMoved', { id: it.view.id, prop: it.view.prop, x: p.x, z: p.z, yaw });
        }
      }
      // visuals follow the body
      it.object.position.set(p.x, p.y, p.z);
      it.object.quaternion.copy(_q);
      this.wares?.(it.view.id, it.view.prop, it.view.open && !it.tipped && !it.view.dress?.half ? it.object : null, it.view.umbrella ? umbrellaOf(VENDOR_SPECS[it.view.prop], it.view.dress) : null);
      // contact shadow on the ground under the prop, faded when it is lifted or on its side
      const yaw = Math.atan2(2 * (_q.w * _q.y + _q.x * _q.z), 1 - 2 * (_q.y * _q.y + _q.z * _q.z));
      it.shadow.position.set(p.x, it.groundY + 0.012, p.z);
      it.shadow.rotation.set(0, yaw, 0);
      it.shadowMat.opacity = Math.max(0, Math.min(1, (up - 0.3) / 0.6)) * Math.max(0, 1 - (p.y - it.groundY) / 1.5);
      if (it.bulb) {
        // lit after dark while the stall is open and standing (the bulb dies when it tips over)
        const night = groundLightLevel();
        const on = it.view.open && !it.tipped ? night : 0;
        it.bulb.mat.emissiveIntensity = on * 6;
        it.bulb.glow.visible = on > 0.02;
        it.bulb.glow.position.set(p.x, it.groundY + 0.014, p.z);
        it.bulb.glowMat.color.setRGB(1.0, 0.72, 0.4).multiplyScalar(0.42 * on);
      }
      if (it.steam) {
        const hot = it.view.open && !it.tipped;
        const sp = it.object.localToWorld(_v.set(0, it.spec.h + (it.view.prop === 'cart_nuts' ? 0.1 : 0.02), it.view.prop === 'cart_nuts' ? -0.38 : Math.random() < 0.5 ? -0.35 : 0.05));
        it.steam.update(dt, sp, hot ? 7 : 0, new THREE.Vector3());
      }
    }
    // goods: write instances, fade and remove old ones
    const counts = new Map<GoodsKind, number>();
    this.goods = this.goods.filter((g) => {
      g.age += dt;
      if (g.age > GOODS_LIFE) { this.world.removeRigidBody(g.body); return false; }
      return true;
    });
    for (const g of this.goods) {
      const mesh = this.goodsMesh(g.kind);
      const i = counts.get(g.kind) ?? 0;
      counts.set(g.kind, i + 1);
      const t = g.body.translation(), q = g.body.rotation();
      const k = g.age > GOODS_LIFE - 1 ? Math.max(0.01, GOODS_LIFE - g.age) : 1;
      _m.compose(_v.set(t.x, t.y, t.z), _q.set(q.x, q.y, q.z, q.w), _s.set(k, k, k));
      mesh.setMatrixAt(i, _m);
    }
    for (const [kind, mesh] of this.goodsMeshes) { mesh.count = counts.get(kind) ?? 0; mesh.instanceMatrix.needsUpdate = true; }
  }

  /** A character shoves a prop (from = where they stand). Above ~1.5 m/s it counts as a hit. */
  shove(id: string, from: { x: number; z: number }, impulse: number, byId: string | null = null) {
    const it = this.items.get(id);
    if (!it || it.spec.fixed) return;
    const p = it.body.translation();
    const d = _v.set(p.x - from.x, 0, p.z - from.z).normalize();
    if (it.kinematic) this.setKinematic(it, false);
    it.hitLock = true;
    it.body.applyImpulseAtPoint({ x: d.x * impulse, y: 0, z: d.z * impulse }, { x: p.x, y: p.y + it.spec.h * 0.75, z: p.z }, true);
    const speed = impulse / it.spec.mass;
    if (speed > 1.5) {
      this.emit('cartHit', { id, prop: it.view.prop, by: byId, speed });
      if (speed > 3) this.spill(it, 0.4);
    }
  }

  /** Knocked over by someone on foot: it goes down on its side, away from `from`, and its goods spill. */
  tip(id: string, from: { x: number; z: number }, byId: string | null = null) {
    const it = this.items.get(id);
    if (!it || it.spec.fixed || it.tipped) return;
    const p = it.body.translation(), d = new THREE.Vector3(p.x - from.x, 0, p.z - from.z).normalize();
    if (it.kinematic) this.setKinematic(it, false);
    it.hitLock = true; it.hitCooldown = 0.6;
    this.roll(it, d, 0.75); // enough for the widest stand; from about 0.9 the narrow carts roll on past their side
    this.emit('cartHit', { id, prop: it.view.prop, by: byId, speed: 4.5 });
    this.spill(it, 0.4);
  }

  /** Roll a cart about its own long axis, toward the side `dir` pushes it. */
  private roll(it: Item, dir: THREE.Vector3, k: number) {
    const r = it.body.rotation();
    _q.set(r.x, r.y, r.z, r.w);
    const ax = _s.set(0, 0, 1).applyQuaternion(_q); // long axis (world)
    const sgn = Math.sign(new THREE.Vector3(1, 0, 0).applyQuaternion(_q).dot(dir)) || (Math.random() < 0.5 ? -1 : 1);
    const t = it.spec.mass * it.spec.h * k * 2.6 * -sgn;
    it.body.applyTorqueImpulse({ x: ax.x * t, y: (Math.random() - 0.5) * 20, z: ax.z * t }, true);
  }

  /** The vendor stood it back up (sim cartRighted): upright, at rest, goods restocked. */
  right(id: string) {
    const it = this.items.get(id);
    if (!it || it.spec.fixed) return;
    const r = it.body.rotation();
    _q.set(r.x, r.y, r.z, r.w);
    const f = _v.set(0, 0, 1).applyQuaternion(_q);
    const yaw = Math.atan2(f.x, f.z);
    const p = it.body.translation();
    it.groundY = this.ground(p.x, p.z);
    _q.setFromAxisAngle(_v.set(0, 1, 0), yaw);
    it.body.setTranslation({ x: p.x, y: it.groundY, z: p.z }, true);
    it.body.setRotation({ x: _q.x, y: _q.y, z: _q.z, w: _q.w }, true);
    it.body.setLinvel({ x: 0, y: 0, z: 0 }, true); it.body.setAngvel({ x: 0, y: 0, z: 0 }, true);
    it.tipped = false; it.spilled = 0; it.hitLock = false;
  }

  /** Character anchors in world space: where the vendor stands, the queue, the push handle. */
  /** The parked vending vehicle for a view id (doors, damage, lights), if it is one. */
  vehicle(id: string) { return this.vans.get(id) ?? null; }
  anchors(id: string) {
    const van = this.vans.get(id);
    if (van) {
      // vendor stands on the box floor at the serving hatch (+x side), the queue on the kerb outside it
      const spec = van.asset.spec, box = spec.cargo?.find((c) => c.kind === 'box');
      const mid = sMid(spec), z = box ? box.s0 + 0.5 + 0.65 - mid : 0, floor = box ? box.y0 : 0.8, hw = box ? box.hw : spec.W / 2;
      van.object.updateMatrixWorld();
      const W = (x: number, y: number, zz: number) => van.object.localToWorld(new THREE.Vector3(x, y, zz));
      const facing = (x: number) => { const a = W(0, 0, 0), b2 = W(x, 0, 0); return Math.atan2(b2.x - a.x, b2.z - a.z); };
      return { vendor: W(hw - 0.45, floor, z), vendorYaw: facing(1), queue: [0.7, 1.4, 2.1].map((d) => W(hw + d, 0, z)), queueYaw: facing(-1), handle: null, pushYaw: 0, counterY: floor + 0.65 };
    }
    const it = this.items.get(id);
    if (!it) return null;
    const { w, l } = it.spec;
    it.object.updateMatrixWorld();
    const W = (x: number, y: number, z: number) => it.object.localToWorld(new THREE.Vector3(x, y, z));
    const facing = (x: number, z: number) => { const a = W(0, 0, 0), b2 = W(x, 0, z); return Math.atan2(b2.x - a.x, b2.z - a.z); };
    return {
      vendor: W(-w / 2 - 0.45, 0, 0), vendorYaw: facing(1, 0),
      queue: [0.6, 1.3, 2.0].map((d) => W(w / 2 + d, 0, 0)), queueYaw: facing(-1, 0),
      handle: W(0, 0.95, l / 2 + 0.12), pushYaw: facing(0, -1),
    };
  }

  dispose() {
    for (const van of this.vans.values()) van.dispose();
    this.vans.clear();
    for (const it of this.items.values()) this.destroy(it);
    this.items.clear();
    for (const g of this.goods) this.world.removeRigidBody(g.body);
    this.goods = [];
    for (const m of this.goodsMeshes.values()) { m.geometry.dispose(); (m.material as THREE.Material).dispose(); }
    for (const g of this.geoCache.values()) g.dispose();
    this.object.removeFromParent();
  }

  // ------------------------------------------------------------------ internals
  /** The land's height at a point, where the ground is not near 0 (the city's hills, an awning or a deck overhead). */
  landAt: ((x: number, z: number) => number) | null = null;
  private ground(x: number, z: number): number {
    const land = this.landAt?.(x, z), top = land === undefined ? 6 : land + 1;
    const hit = this.world.castRay(new RAPIER.Ray({ x, y: top, z }, { x: 0, y: -1, z: 0 }), land === undefined ? 12 : 3, true, undefined, groups(0xffff, G.WORLD));
    return hit ? top - hit.timeOfImpact : land ?? 0;
  }

  private geometry(spec: VendorPropSpec, lod: 0 | 1, open: boolean, umbrella: boolean, stripes = 1, dress?: VendorDressing) {
    const key = `${spec.id}|${lod}|${open ? 1 : 0}|${umbrella ? 1 : 0}|${stripes}|${dressKey(dress)}`;
    let g = this.geoCache.get(key);
    if (!g) {
      g = buildDressedProp(spec, lod, open, umbrella, stripes, dress);
      this.geoCache.set(key, g);
    }
    return { g, key };
  }

  private create(v: CartView): Item {
    const base = VENDOR_SPECS[v.prop], d = v.dress;
    const spec = dressSpec(base, d);
    const brand = brandFor(v.prop, v.variant);
    // umbrella / awning stripes in the brand's colours (Narrative's umbrellaLook)
    const st = brand.stripes ?? [spec.canvas[v.variant % spec.canvas.length]];
    // sewn umbrella: this brand's two colours on one half (vinyl, paint2), the other's on the other (roof, white)
    const other = d?.sewnWith !== undefined ? brandFor(v.prop, d.sewnWith).stripes ?? [0x1f4fa0] : null;
    const bv = d?.bodyVariant ?? v.variant;
    const mats = createMaterialSet(this.quality, {
      paint: spec.paint[bv % spec.paint.length], paint2: other ? st[1] ?? spec.paint2 : spec.paint2,
      roof: other ? other[0] : st.length >= 3 ? st[2] : st[1] ?? 0xf0ece0, metallic: false,
      vinyl: st[0], dirt: d?.dented ? 0.85 : 0.35 + (bv % 3) * 0.1, seat: 0x6a1a1a,
    });
    const object = new THREE.Group();
    object.name = `vendor:${v.prop}`;
    const lod = new FadeLOD();
    const nStripes = Math.min(3, st.length);
    const l0 = new THREE.Mesh(this.geometry(base, 0, v.open, v.umbrella, nStripes, d).g, mats.array);
    const l1 = new THREE.Mesh(this.geometry(base, 1, v.open, v.umbrella, nStripes, d).g, mats.array);
    l0.castShadow = l1.castShadow = true; l0.receiveShadow = true;
    lod.addLevel(l0, 0); lod.addLevel(l1, LOD_DIST[this.quality]); lod.addLevel(new THREE.Object3D(), LOD_DIST[this.quality] * 4);
    object.add(lod);
    this.object.add(object);
    // brand panels on both long sides
    const panels: THREE.Mesh[] = [];
    let panelTex: THREE.CanvasTexture | null = null;
    if (spec.panel) {
      panelTex = new THREE.CanvasTexture(drawBrand(brand.lines, spec.paint2));
      panelTex.colorSpace = THREE.SRGBColorSpace; panelTex.anisotropy = 4;
      const pm = new THREE.MeshStandardNodeMaterial({ map: panelTex, roughness: 0.55, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
      // Narrative's painted panel (1536×512) replaces the canvas once loaded; a half cart shows its half
      const art = vendorArtUrl(brand.id, 'cart');
      if (art) void vendorArtTexture(art).then((t0) => {
        if (!this.items.has(v.id) || this.items.get(v.id)!.panels[0]?.material !== pm) return;
        const t = d?.half ? t0.clone() : t0;
        if (d?.half) { t.repeat.set(0.5, 1); t.offset.set(d.half === 'front' ? 0 : 0.5, 0); t.needsUpdate = true; }
        pm.map = t; pm.needsUpdate = true;
      }).catch(() => undefined);
      for (const sx of [1, -1]) {
        if (sx < 0 && (v.prop === 'stand_news' || v.prop.startsWith('stand_'))) continue;
        const m = new THREE.Mesh(new THREE.PlaneGeometry(spec.panel.w, spec.panel.h), pm);
        const [px, py, pz] = spec.panel.pos;
        m.position.set(px * sx, py, pz);
        m.rotation.y = sx > 0 ? Math.PI / 2 : -Math.PI / 2;
        object.add(m); panels.push(m);
      }
    }
    // umbrella valance lettering (Narrative's umbrella text, or the dressing's): a ring on the 8 flaps
    const ut = d?.umbrellaText ?? brand.umbrellaText, uo = umbrellaOf(base, d);
    let umbrellaText: THREE.Mesh | null = null;
    if (ut && uo && v.umbrella) {
      const tex = new THREE.CanvasTexture(drawValance(ut));
      tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
      const um = new THREE.MeshStandardNodeMaterial({ map: tex, transparent: true, roughness: 0.8, depthWrite: false });
      umbrellaText = new THREE.Mesh(new THREE.CylinderGeometry(uo.r * 1.012, uo.r * 1.012, 0.12, 8, 1, true), um);
      umbrellaText.position.set(uo.x, uo.top - 0.38 - 0.07, uo.z);
      umbrellaText.name = 'umbrella-text';
      object.add(umbrellaText);
    }
    // painted gores (Narrative's vendor.<brand>.umbrella), one material per gore; gores without art keep the stripes
    let canopy: THREE.Mesh | null = null;
    if (uo) {
      const other = d?.sewnWith !== undefined ? brandFor(v.prop, d.sewnWith).id : null;
      const layout = goreLayout(brand.id, other, d?.sewnWith !== undefined);
      if (layout.some(Boolean)) {
        const hidden = new THREE.MeshBasicNodeMaterial({ visible: false });
        const mats = layout.map((url) => {
          if (!url) return hidden;
          const m = new THREE.MeshStandardNodeMaterial({ color: 0xffffff, roughness: 0.85, visible: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 });
          void vendorArtTexture(url).then((t) => { m.map = t; m.visible = true; m.needsUpdate = true; }).catch(() => undefined);
          return m;
        });
        canopy = new THREE.Mesh(goreGeometry(uo.x, uo.z, uo.top, uo.r), mats);
        canopy.name = 'umbrella-gores'; canopy.visible = v.umbrella; canopy.castShadow = false; canopy.receiveShadow = true;
        object.add(canopy);
      }
    }
    // contact shadow (world space, follows the body on the ground)
    const bake = shadowBake('vendor:' + spec.id, { halfW: spec.w / 2, minZ: -spec.l / 2, maxZ: spec.l / 2, wheels: [] });
    const shadowMat = shadowMaterial(bake.tex);
    const shadow = new THREE.Mesh(groundPlane(bake.w, bake.l, bake.cz), shadowMat);
    shadow.renderOrder = -1;
    this.object.add(shadow);
    // physics
    const gy = this.ground(v.cartX, v.cartZ);
    _q.setFromAxisAngle(_v.set(0, 1, 0), v.cartYaw);
    const bd = (spec.fixed ? RAPIER.RigidBodyDesc.fixed() : RAPIER.RigidBodyDesc.dynamic().setLinearDamping(0.4).setAngularDamping(0.6).setCanSleep(true))
      .setTranslation(v.cartX, gy, v.cartZ).setRotation({ x: _q.x, y: _q.y, z: _q.z, w: _q.w });
    const body = this.world.createRigidBody(bd);
    const cd = RAPIER.ColliderDesc.cuboid(spec.w / 2, spec.h / 2, spec.l / 2).setTranslation(0, spec.h / 2, 0)
      .setFriction(spec.wheeled ? 0.25 : 0.7).setRestitution(0.05).setCollisionGroups(GROUPS.prop)
      .setActiveEvents(RAPIER.ActiveEvents.COLLISION_EVENTS);
    if (!spec.fixed) cd.setMass(spec.mass);
    const collider = this.world.createCollider(cd, body);
    const steam = ['cart_hot_dog', 'cart_nuts', 'cart_coffee'].includes(v.prop) ? new Emitter(this.scene, 'steam', 14) : null;
    let bulb: Item['bulb'] = null;
    if (v.prop === 'cart_hot_dog' || v.prop === 'cart_nuts') {
      const mat = new THREE.MeshStandardNodeMaterial({ color: 0xfff2d0, emissive: 0xffc070, emissiveIntensity: 0, roughness: 0.2 });
      const mesh = new THREE.Mesh(new THREE.SphereGeometry(0.035, 10, 8), mat);
      // under the umbrella on its pole (hot dog), on the chimney bracket (nuts); a cord up to it
      mesh.position.set(v.prop === 'cart_hot_dog' ? -spec.w / 2 + 0.22 : 0.0, v.prop === 'cart_hot_dog' ? 1.78 : 1.5, v.prop === 'cart_hot_dog' ? 0 : -0.38);
      const cord = new THREE.Mesh(new THREE.CylinderGeometry(0.004, 0.004, 0.25, 4), new THREE.MeshStandardNodeMaterial({ color: 0x111111 }));
      cord.position.set(0, 0.14, 0); mesh.add(cord);
      object.add(mesh);
      const glowMat = additiveMaterial(glowTexture(), 0x000000);
      const glow = new THREE.Mesh(groundPlane(4.4, 4.4, 0), glowMat);
      glow.renderOrder = -1; glow.visible = false;
      this.object.add(glow);
      bulb = { mesh, mat, glow, glowMat };
    }
    const it: Item = {
      view: v, spec, body, collider, object, lod, meshes: [l0, l1], mats, panels, panelTex, shadow, shadowMat, steam, bulb,
      geoKey: `${v.open}|${v.umbrella}|${dressKey(d)}`, brand, umbrellaText, canopy, stripes: nStripes, rest: { x: v.cartX, z: v.cartZ, yaw: v.cartYaw }, restT: 0, kinematic: false, hitLock: false, tipped: false, spilled: 0, lastMoving: false, hitCooldown: 0, groundY: gy,
    };
    this.items.set(v.id, it);
    return it;
  }

  private refreshVisuals(it: Item) {
    const key = `${it.view.open}|${it.view.umbrella}|${dressKey(it.view.dress)}`;
    if (key === it.geoKey) return;
    it.geoKey = key;
    const base = VENDOR_SPECS[it.view.prop];
    it.meshes[0].geometry = this.geometry(base, 0, it.view.open, it.view.umbrella, it.stripes, it.view.dress).g;
    it.meshes[1].geometry = this.geometry(base, 1, it.view.open, it.view.umbrella, it.stripes, it.view.dress).g;
    if (it.umbrellaText) it.umbrellaText.visible = it.view.umbrella;
    if (it.canopy) it.canopy.visible = it.view.umbrella;
  }

  private setKinematic(it: Item, on: boolean) {
    it.kinematic = on;
    it.body.setBodyType(on ? RAPIER.RigidBodyType.KinematicPositionBased : RAPIER.RigidBodyType.Dynamic, true);
  }

  private detectHits(it: Item) {
    if (it.hitCooldown > 0) return;
    this.world.contactPairsWith(it.collider, (other) => {
      if (it.hitCooldown > 0) return;
      const veh = vehicleOfCollider(other);
      if (!veh) return;
      const vl = veh.body.linvel(), cl = it.body.linvel();
      const speed = Math.hypot(vl.x - cl.x, vl.y - cl.y, vl.z - cl.z);
      if (speed < 1.0) return;
      it.hitCooldown = 0.6;
      this.emit('cartHit', { id: it.view.id, prop: it.view.prop, by: veh.driverId, byVehicle: veh.id, speed });
      if (it.spec.fixed) { this.spill(it, Math.min(1, speed / 8)); return; }
      const wasKinematic = it.kinematic;
      if (wasKinematic) this.setKinematic(it, false);
      it.hitLock = true;
      // the car saw a kinematic (immovable) cart this step: hand over its momentum as an impulse,
      // applied high so the cart tips rather than slides
      const p = it.body.translation();
      const share = Math.min(1, veh.physics.mass / (veh.physics.mass + it.spec.mass)) * 1.3;
      const j = it.spec.mass * speed * (wasKinematic ? share : 0.35);
      _v.set(vl.x - cl.x, 0, vl.z - cl.z).normalize();
      it.body.applyImpulseAtPoint({ x: _v.x * j, y: j * 0.15, z: _v.z * j }, { x: p.x, y: p.y + it.spec.h * 0.8, z: p.z }, true);
      // a bumper at hood height catches a tall, narrow cart above its centre of mass. Carts fall
      // over sideways (across their narrow base), so roll it about its own long axis, toward the
      // side the impact pushes it (stronger the faster the hit); hits below ~10 mph only shove
      if (speed > 4.5) {
        this.roll(it, _v, Math.min(1.6, speed / 5));
      }
      if (speed > 3) this.spill(it, Math.min(1, speed / 10));
    });
  }

  /** Throw a fraction of the prop's goods off it as small dynamic bodies. */
  private spill(it: Item, frac: number) {
    const total = it.spec.goods.reduce((s, g) => s + g.n, 0);
    const want = Math.round(total * frac) - it.spilled;
    if (want <= 0) return;
    let n = 0;
    const lv = it.body.linvel();
    it.object.updateMatrixWorld();
    for (const g of it.spec.goods) {
      const k = Math.max(1, Math.round((g.n / total) * want));
      for (let i = 0; i < k && n < want; i++, n++) {
        if (this.goods.length >= MAX_GOODS) { const old = this.goods.shift()!; this.world.removeRigidBody(old.body); }
        const def = GOODS[g.kind];
        const lp = _v.set(g.at[0] + (Math.random() - 0.5) * 2 * g.spread[0], g.at[1] + 0.05, g.at[2] + (Math.random() - 0.5) * 2 * g.spread[1]);
        const wp = it.object.localToWorld(lp);
        const body = this.world.createRigidBody(RAPIER.RigidBodyDesc.dynamic().setTranslation(wp.x, wp.y, wp.z)
          .setLinvel(lv.x * 0.8 + (Math.random() - 0.5) * 2.4, 1 + Math.random() * 2, lv.z * 0.8 + (Math.random() - 0.5) * 2.4)
          .setAngvel({ x: (Math.random() - 0.5) * 10, y: (Math.random() - 0.5) * 10, z: (Math.random() - 0.5) * 10 })
          .setLinearDamping(0.2).setAngularDamping(0.8).setCanSleep(true));
        this.world.createCollider(RAPIER.ColliderDesc.cuboid(...def.half).setMass(def.mass).setFriction(0.8).setRestitution(0.15)
          .setCollisionGroups(groups(G.PROP, G.WORLD | G.PROP | G.VEHICLE)), body);
        this.goods.push({ kind: g.kind, body, age: 0 });
      }
    }
    it.spilled += n;
    if (n) this.emit('spill', { id: it.view.id, count: n });
  }

  private goodsMesh(kind: GoodsKind) {
    let m = this.goodsMeshes.get(kind);
    if (!m) {
      const def = GOODS[kind];
      m = new THREE.InstancedMesh(def.geo(), new THREE.MeshStandardNodeMaterial({ color: def.color, roughness: 0.6 }), MAX_GOODS);
      m.count = 0; m.castShadow = true; m.frustumCulled = false; m.name = `goods:${kind}`;
      this.object.add(m);
      this.goodsMeshes.set(kind, m);
    }
    return m;
  }

  private destroy(it: Item) {
    this.wares?.(it.view.id, it.view.prop, null, null);
    this.world.removeRigidBody(it.body);
    it.object.removeFromParent(); it.shadow.removeFromParent();
    it.shadow.geometry.dispose(); it.shadowMat.dispose();
    it.mats.dispose(); it.panelTex?.dispose();
    if (it.umbrellaText) { it.umbrellaText.geometry.dispose(); const um = it.umbrellaText.material as THREE.MeshStandardNodeMaterial; um.map?.dispose(); um.dispose(); }
    for (const p of it.panels) { p.geometry.dispose(); (p.material as THREE.Material).dispose(); }
    if (it.canopy) { it.canopy.geometry.dispose(); for (const m of it.canopy.material as THREE.Material[]) m.dispose(); }
    it.steam?.dispose();
    if (it.bulb) { it.bulb.mesh.geometry.dispose(); it.bulb.mat.dispose(); it.bulb.glow.removeFromParent(); it.bulb.glow.geometry.dispose(); it.bulb.glowMat.dispose(); }
  }
}

/** Invented brand panel: two lines of hand-painted-sign lettering on the accent colour. */
function drawBrand(lines: string[], accent: number): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = 512; c.height = 160;
  const g = c.getContext('2d')!;
  const col = '#' + accent.toString(16).padStart(6, '0');
  g.fillStyle = '#f0e8d4'; g.fillRect(0, 0, 512, 160);
  g.strokeStyle = col; g.lineWidth = 10; g.strokeRect(6, 6, 500, 148);
  g.fillStyle = col; g.textAlign = 'center'; g.textBaseline = 'middle';
  const [a, b] = lines;
  g.font = `bold ${b ? 64 : 84}px "T74 Heros Cn", "Arial Narrow", Impact, sans-serif`;
  g.fillText(a, 256, b ? 58 : 82, 480);
  if (b) { g.font = '600 30px "Libre Franklin", Helvetica, Arial, sans-serif'; g.fillStyle = '#2a2420'; g.fillText(b, 256, 120, 470); }
  return c;
}

/** Valance lettering: the text twice around the ring (each half faces one way), hand-painted look. */
function drawValance(text: string): HTMLCanvasElement {
  const c = document.createElement('canvas'); c.width = 2048; c.height = 96;
  const g = c.getContext('2d')!;
  g.clearRect(0, 0, c.width, c.height);
  g.fillStyle = '#f4efe2'; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.font = `700 58px "T74 Heros Cn", "Arial Narrow", Arial, sans-serif`;
  g.shadowColor = 'rgba(0,0,0,0.55)'; g.shadowBlur = 3;
  for (const cx of [512, 1536]) g.fillText(text, cx, 50, 960);
  return c;
}
