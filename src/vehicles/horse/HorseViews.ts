/**
 * Renders the sim's horses (wildlife views with `species: 'horse'`: loose horses for "The Runaway from
 * the Garden", any carriage horse that bolts) and keeps a Horse per view id, with LOD by distance.
 *
 *   const horses = new HorseViews(scene, { quality, tackOf: (v) => 'halter', leadHand: (id) => hand });
 *   each frame: horses.sync(wildlifeViews, dt, camera.position);
 *
 * View fields used: id, species, x, y, z, yaw, speed, state (stand | graze | walk | trot | bolt | eat | led),
 * variant (seeds the coat). Poses are eased toward each new view so a 10 Hz sim reads smoothly.
 */
import * as THREE from 'three/webgpu';
import { Horse } from './Horse';
import type { HorseState } from './gait';
import type { TackKind } from './tack';
import type { HorseLod } from './body';
import type { Quality } from '../gen/materials';

export interface HorseViewLike { id: number; species: string; x: number; y: number; z: number; yaw: number; speed: number; state: string; variant: number }

export interface HorseViewsOptions {
  quality?: Quality;
  /** tack per view (default: a halter, as a loose horse) */
  tackOf?: (v: HorseViewLike) => TackKind;
  /** the leader's hand (world) for a horse being led, if known */
  leadHand?: (id: number) => THREE.Vector3 | null;
  /** LOD distances (m): hero, near, mid; beyond the last, the far mesh; hidden past `hide` */
  lodAt?: [number, number, number];
  hide?: number;
}

const STATES = new Set(['stand', 'graze', 'walk', 'trot', 'bolt', 'eat', 'led', 'soothe', 'look']);
/** gameplay's names for the same beats */
const ALIAS: Record<string, string> = { soothed: 'soothe', lookBack: 'look', look_back: 'look', nose: 'eat', herded: 'walk' };

export class HorseViews {
  readonly horses = new Map<number, { h: Horse; seen: boolean; x: number; z: number; y: number; yaw: number }>();
  constructor(readonly scene: THREE.Object3D, readonly o: HorseViewsOptions = {}) {}

  sync(views: readonly HorseViewLike[], dt: number, cam?: THREE.Vector3) {
    for (const e of this.horses.values()) e.seen = false;
    const q = this.o.quality ?? 'high';
    const [d0, d1, d2] = this.o.lodAt ?? [q === 'low' ? 0 : 9, 22, 50];
    for (const v of views) {
      if (v.species !== 'horse') continue;
      let e = this.horses.get(v.id);
      if (!e) {
        const h = new Horse({ seed: (v.variant * 7919 + v.id) >>> 0, tack: this.o.tackOf?.(v) ?? 'halter', quality: q, lod: 3, async: true });
        this.scene.add(h.object);
        e = { h, seen: true, x: v.x, z: v.z, y: v.y, yaw: v.yaw };
        this.horses.set(v.id, e);
      }
      e.seen = true;
      // ease toward the view (the sim may tick slower than the frame)
      const k = dt > 0 ? 1 - Math.exp(-dt * 10) : 1;
      e.x += (v.x - e.x) * k; e.z += (v.z - e.z) * k; e.y += (v.y - e.y) * k;
      let dy = v.yaw - e.yaw; while (dy > Math.PI) dy -= 2 * Math.PI; while (dy < -Math.PI) dy += 2 * Math.PI;
      e.yaw += dy * k;
      e.h.setPose(e.x, e.y, e.z, e.yaw);
      const dist = cam ? Math.hypot(cam.x - e.x, cam.y - e.y, cam.z - e.z) : 30;
      const hide = this.o.hide ?? 160;
      e.h.hidden = dist >= hide;
      e.h.object.visible = !e.h.hidden && e.h.ready;
      if (e.h.hidden) continue;
      const lod: HorseLod = dist < d0 ? 0 : dist < d1 ? 1 : dist < d2 ? 2 : 3;
      if (lod !== e.h.currentLod) e.h.setLod(lod);
      const sv = ALIAS[v.state] ?? v.state;
      const state = (STATES.has(sv) ? sv : 'stand') as HorseState;
      e.h.leadTo = state === 'led' ? this.o.leadHand?.(v.id) ?? null : null;
      e.h.update(dt, { speed: v.speed, state });
    }
    for (const [id, e] of this.horses) if (!e.seen) { e.h.dispose(); this.horses.delete(id); }
  }

  dispose() { for (const e of this.horses.values()) e.h.dispose(); this.horses.clear(); }
}
