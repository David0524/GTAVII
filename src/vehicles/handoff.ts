/**
 * Traffic -> physics hand-off (engine ask 2).
 *
 * Traffic is drawn as instanced proxies with no physics body. When gameplay damages one (a tyre shot,
 * glass, the engine, or a collision over the threshold), the hand-off spawns a full physics Vehicle with
 * the same model, variant, wear and pose. The car keeps the instance's speed and the hit is applied to
 * it. The driver brakes and puts the hazards on. The sim stops driving that agent while it's promoted.
 * When the car is far from the camera and unseen for a while, it's demoted: the Vehicle is disposed and
 * the sim gets back its pose and a save (damage, flats) to resume or despawn the agent.
 *
 *   const handoff = new TrafficHandoff(world, scene, factory);
 *   gameplay:  handoff.tyreShot({ vehicleId: 'traffic:42', wheel: 1, source: 'player' }, sim.vehicles);
 *              handoff.hit('traffic:42', { type: 'bullet', point, source }, sim.vehicles);
 *              handoff.contact(42, impulse, point, sim.vehicles, 'player');
 *   frame:     renderer.setInstances(handoff.filter(sim.vehicles), cam);   // promoted cars aren't drawn twice
 *              for (const d of handoff.update(dt, camera)) sim.resumeVehicle(d);
 *   sim:       skip agents where handoff.isPromoted(id) (or listen to onPromote).
 *
 * Promoted vehicles have id 'traffic:<simId>', so attacker ids and events stay the same before and after.
 */
import * as THREE from 'three/webgpu';
import type RAPIER from '@dimforge/rapier3d-compat';
import type { Vehicle, Hit, VehicleInit } from './Vehicle';
import type { VehicleSave } from './state';
import type { TrafficVehicleView, VehicleClass } from '../shared/traffic';
import { MODEL_BY_ID } from './models';

type Pose = { x: number; y: number; z: number; yaw: number };
export interface HandoffFactory {
  spawn(world: RAPIER.World, scene: THREE.Object3D, modelId: string, pose: Pose, variant?: number, init?: VehicleInit): Vehicle;
  resolve(vclass: VehicleClass, variant: number): { modelId: string; paint: string };
}
export interface HandoffOptions {
  /** Demote only beyond this distance from the camera (m). Default 90. */
  demoteDistance?: number;
  /** ...and after this long unseen and nearly stopped (s). Default 4. */
  demoteAfter?: number;
  /** Beyond this (m) a car in view is too small to notice its swap back to a proxy. Default 220. */
  seenRange?: number;
  /** Most promoted cars at once; the farthest is demoted early past this. Default 8. */
  maxLive?: number;
  /** A collision promotes when impulse / mass exceeds this (m/s of delta-v). Default 1.6, the onset of damage. */
  contactDv?: number;
  /** The traffic renderer: its proxy is cut at once when the physics car appears (no double image). */
  renderer?: { cut(ids: Iterable<number>): void };
  /** Called when an agent is promoted (the sim should stop driving it). */
  onPromote?: (simId: number, vehicle: Vehicle) => void;
}
export interface DemotedVehicle {
  simId: number; vclass: VehicleClass; variant: number;
  x: number; y: number; z: number; yaw: number; speed: number;
  /** Damage, flats, glass, wear: pass to factory.restore if the car is promoted again or parked. */
  save: VehicleSave;
  /** Wrecked or burnt out: the sim should leave it parked or despawn it rather than drive it on. */
  wrecked: boolean;
}

interface Live { v: Vehicle; vclass: VehicleClass; variant: number; unseen: number; driven: boolean; kept: boolean }

const _frustum = new THREE.Frustum(), _pm = new THREE.Matrix4(), _sph = new THREE.Sphere(), _box = new THREE.Box3();

export function parseTrafficId(id: string): number | null {
  const m = /^traffic:(\d+)$/.exec(id);
  return m ? Number(m[1]) : null;
}

export class TrafficHandoff {
  readonly live = new Map<number, Live>();
  /** demoted early by the cap; handed back on the next update() */
  private pending: DemotedVehicle[] = [];
  constructor(readonly world: RAPIER.World, readonly scene: THREE.Object3D, readonly factory: HandoffFactory, readonly o: HandoffOptions = {}) {}

  isPromoted(simId: number) { return this.live.has(simId); }
  vehicleOf(simId: number) { return this.live.get(simId)?.v ?? null; }
  /** The views the traffic renderer should still draw (promoted ones are real cars now). */
  filter<T extends { id: number }>(views: readonly T[]): T[] { return this.live.size ? views.filter((v) => !this.live.has(v.id)) : views as T[]; }

  /** Spawn the physics car for a traffic agent (no hit). Returns the existing car if already promoted. */
  promote(view: TrafficVehicleView, save?: VehicleSave): Vehicle {
    const had = this.live.get(view.id);
    if (had) return had.v;
    const { modelId } = this.factory.resolve(view.vclass, view.variant);
    const init: VehicleInit = { id: 'traffic:' + view.id, running: true };
    if (save && save.modelId === modelId) init.save = save;
    const v = this.factory.spawn(this.world, this.scene, modelId, { x: view.x, y: view.y + 0.05, z: view.z, yaw: view.yaw }, view.variant, init);
    // carry the instance's speed (the car's front is -z)
    const s = view.speed ?? 0;
    v.body.setLinvel({ x: -Math.sin(view.yaw) * s, y: 0, z: -Math.cos(view.yaw) * s }, true);
    // the driver: stops, hazards on (gameplay can take the car over: setInput, theft, etc.)
    v.setInput({ throttle: 0, brake: s > 8 ? 0.55 : 0.8, steer: 0, handbrake: false });
    v.setLights({ hazard: true, head: (view.lights & 1) !== 0, roof: (view.lights & 64) !== 0, offDuty: (view.lights & 256) !== 0 });
    this.live.set(view.id, { v, vclass: view.vclass, variant: view.variant, unseen: 0, driven: true, kept: false });
    this.o.renderer?.cut([view.id]);
    this.trim();
    this.o.onPromote?.(view.id, v);
    return v;
  }

  /**
   * Stop driving a promoted car's input (the player or a script takes it: theft, a chase AI). The hand-off
   * still demotes it when far and unseen unless gameplay keeps it with `keep`.
   */
  release(simId: number) { const e = this.live.get(simId); if (e) e.driven = false; }
  /** Keep a promoted car (the player stole it, a mission needs it): never demoted, input left alone. */
  keep(simId: number) { const e = this.live.get(simId); if (!e) return null; e.kept = true; e.driven = false; return e.v; }
  /** Hand a kept car to gameplay for good once the sim has despawned the agent (this stops tracking it; it isn't disposed). */
  forget(simId: number) { const e = this.live.get(simId); this.live.delete(simId); return e?.v ?? null; }

  /** A gameplay hit on 'traffic:<simId>' (bullet, fire, impact). Promotes the car, then applies the hit. */
  hit(vehicleId: string, hit: Hit, views: readonly TrafficVehicleView[]) {
    const v = this.take(vehicleId, views);
    if (!v) return null;
    return { vehicle: v, ...v.applyHit(hit) };
  }

  /** Gameplay's `tyreShot { vehicleId: 'traffic:<simId>', wheel }`: the wheel index as in vehicle.physics.wheels (0 FL, 1 FR, 2 RL, 3 RR...). */
  tyreShot(e: { vehicleId: string; wheel: number; source?: string | null }, views: readonly TrafficVehicleView[]) {
    const v = this.take(e.vehicleId, views);
    if (!v) return null;
    const w = v.physics.wheels[e.wheel];
    if (!w) return { vehicle: v, component: null };
    // a bullet into the tyre's outer sidewall at hub height
    v.object.updateMatrixWorld();
    const p = v.object.localToWorld(new THREE.Vector3(w.hp.x + Math.sign(w.hp.x || 1) * 0.02, w.hp.y - w.len, w.hp.z));
    return { vehicle: v, ...v.applyHit({ type: 'bullet', point: { x: p.x, y: p.y, z: p.z }, source: e.source ?? null }) };
  }

  /**
   * A collision with a traffic proxy (the engine's proxy colliders or the player's contact report).
   * Below the damage threshold nothing happens (the sim's agent just reacts); above it the car is promoted
   * and the impact is applied at `point`.
   */
  contact(simId: number, impulse: number, point: { x: number; y: number; z: number }, views: readonly TrafficVehicleView[], source: string | null = null) {
    const view = views.find((x) => x.id === simId);
    if (!view && !this.live.has(simId)) return null;
    const live = this.live.get(simId);
    const mass = live ? live.v.physics.mass : MODEL_BY_ID.get(this.factory.resolve(view!.vclass, view!.variant).modelId)?.physics.mass ?? 1800;
    if (!live && impulse / mass < (this.o.contactDv ?? 1.6)) return null;
    const v = live?.v ?? this.promote(view!);
    return { vehicle: v, ...v.applyHit({ type: 'impact', point, impulse, source }) };
  }

  private take(vehicleId: string, views: readonly TrafficVehicleView[]) {
    const id = parseTrafficId(vehicleId);
    if (id === null) return null;
    const live = this.live.get(id);
    if (live) return live.v;
    const view = views.find((x) => x.id === id);
    return view ? this.promote(view) : null;
  }

  /**
   * Each frame, after the cars' own update. Returns the cars demoted this frame (far, unseen, nearly
   * stopped for `demoteAfter` s, or the farthest when over `maxLive`).
   */
  update(dt: number, camera: THREE.Camera): DemotedVehicle[] {
    const out: DemotedVehicle[] = this.pending; this.pending = [];
    if (!this.live.size) return out;
    camera.updateMatrixWorld();
    _frustum.setFromProjectionMatrix(_pm.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse));
    const cam = camera.getWorldPosition(new THREE.Vector3());
    const far = this.o.demoteDistance ?? 90, after = this.o.demoteAfter ?? 4;
    for (const [id, e] of this.live) {
      const p = e.v.object.position;
      // the shaken driver: brake to a stop, then hold the handbrake (holding the brake alone would select reverse)
      if (e.driven) {
        const s = Math.abs(e.v.speed);
        e.v.setInput(s > 0.6 ? { throttle: 0, brake: s > 8 ? 0.55 : 0.8, steer: 0, handbrake: false } : { throttle: 0, brake: 0, steer: 0, handbrake: true });
      }
      _box.setFromObject(e.v.object); _box.getBoundingSphere(_sph);
      const dist = p.distanceTo(cam);
      const seen = dist < (this.o.seenRange ?? 220) && _frustum.intersectsSphere(_sph);
      const away = dist > far;
      e.unseen = !e.kept && !seen && away && Math.abs(e.v.speed) < 1 ? e.unseen + dt : 0;
      if (e.unseen >= after) out.push(this.demote(id));
    }
    return out;
  }

  /** Dispose the physics car and hand the agent back to the sim. */
  demote(simId: number): DemotedVehicle {
    const e = this.live.get(simId)!;
    const v = e.v, p = v.object.position;
    const fwd = new THREE.Vector3(0, 0, -1).applyQuaternion(v.object.quaternion);
    const d: DemotedVehicle = {
      simId, vclass: e.vclass, variant: e.variant,
      x: p.x, y: p.y, z: p.z, yaw: Math.atan2(-fwd.x, -fwd.z), speed: Math.abs(v.speed),
      save: v.serialize(), wrecked: v.stage === 'destroyed' || v.stage === 'burning',
    };
    v.dispose();
    this.live.delete(simId);
    return d;
  }

  /** Over the cap, demote the farthest from the newest (the one just hit stays). */
  private trim() {
    const max = this.o.maxLive ?? 8;
    while (this.live.size > max) {
      const all = [...this.live.entries()], newest = all[all.length - 1][1].v.object.position;
      let worst = -1, wd = -1;
      for (const [id, e] of all.slice(0, -1)) { if (e.kept) continue; const d = e.v.object.position.distanceTo(newest); if (d > wd) { wd = d; worst = id; } }
      if (worst < 0) break;
      this.pending.push(this.demote(worst));
    }
  }

  dispose() { for (const e of this.live.values()) e.v.dispose(); this.live.clear(); }
}
