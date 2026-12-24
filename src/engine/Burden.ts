/**
 * What the lead of a delivery has with him, to be seen: Feld's rolling rack pushed ahead of him, a sample bag in each hand. M4 said "Racks to the
 * store dock" and "Sample bags to W 29th St" and nobody had anything. Out of doors and on foot only; gone once it is delivered.
 * A rack is drawn, not simulated: it swings round behind the push like the heavy thing it is and turns aside from a wall, but people do not go round it.
 */
import * as THREE from 'three/webgpu';
import type { Ray } from './sceneFrame';

export type Load = 'rack' | 'bags';
const LOADS: Record<string, Load> = { 'item.feld_sample_racks': 'rack', 'item.feld_sample_bags': 'bags' };
interface Step { type: string; item?: string; target?: string }
/** what he has at this step, and who else pushes one: the man he follows with the same racks (the step before their delivery) */
export function loadAt(steps: readonly Step[], i: number): { lead: Load | null; other: string | null } {
  const o = steps[i], next = steps[i + 1]; if (o?.type === 'deliver') return { lead: LOADS[o.item ?? ''] ?? null, other: null };
  return o?.type === 'follow' && next?.type === 'deliver' && LOADS[next.item ?? ''] === 'rack' ? { lead: 'rack', other: o.target ?? null } : { lead: null, other: null };
}

/** from the man to the middle of the rack, pushed by its end: his fists (0.29 m ahead, tests/burden.test.ts) on the upright, 0.7 m from its middle */
export const REACH = 0.36 + 0.7;
const TURN = 3.2, wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));
/** which way the rack points: straight ahead, or the least turned aside that has room for it; null: no room at all */
export function rackWay(ray: Ray, x: number, y: number, z: number, yaw: number): number | null {
  for (const k of [0, 0.35, -0.35, 0.7, -0.7, 1.1, -1.1, 1.5, -1.5]) { const s = Math.sin(yaw + k), c = Math.cos(yaw + k); if ([0.3, 1.2].every((h) => ray(x, y + h, z, s, 0, c, REACH + 0.8) === null)) return yaw + k; }
  return null;
}
/** one rack behind which somebody walks; `yaw` is the way he faces, (sin, cos) */
export class PushedRack {
  private yaw: number | null = null;
  constructor(readonly mesh: THREE.Object3D, private ray: Ray, private ground: (x: number, z: number) => number) { mesh.visible = false; }
  update(dt: number, at: { x: number; y: number; z: number; yaw: number } | null) {
    if (!at) { this.mesh.visible = false; this.yaw = null; return; }
    const want = rackWay(this.ray, at.x, at.y, at.z, at.yaw); if (want === null) { this.mesh.visible = this.yaw !== null; if (this.yaw === null) return; }
    if (this.yaw === null) this.yaw = want!; else if (want !== null) { const d = wrap(want - this.yaw); this.yaw = wrap(this.yaw + Math.max(-TURN * dt, Math.min(TURN * dt, d * Math.min(1, dt * 6)))); }
    const x = at.x + Math.sin(this.yaw) * REACH, z = at.z + Math.cos(this.yaw) * REACH, y = this.ground(x, z);
    // off the kerb and up again without a jump
    const h = this.mesh.visible ? this.mesh.position.y + (y - this.mesh.position.y) * Math.min(1, dt * 10) : y;
    this.mesh.position.set(x, Math.abs(y - at.y) < 0.6 ? h : at.y, z); this.mesh.rotation.set(0, this.yaw - Math.PI / 2, 0); this.mesh.visible = true; // (its length is x)
  }
}
/** the lead's body, as far as this needs it */
interface Hands { attachProp?(id: 'sample_bag' | null, bone?: string): unknown; act?(n: string): void; stopAct?(n: string): void }
export function createBurden(o: { scene: THREE.Object3D; rack(variant: number): THREE.Object3D; ray: Ray; ground(x: number, z: number): number; /** the crowd's man who pushes, or null */ pushing(ped: number | null): void }) {
  let mine: PushedRack | null = null, his: PushedRack | null = null, bags: Hands | null = null, arms: Hands | null = null, ped: number | null = null;
  const make = (v: number) => { const m = o.rack(v); o.scene.add(m); return new PushedRack(m, o.ray, o.ground); };
  return {
    /** `lead`: null while he has nothing (indoors, in a car, a fight, a film). `other`: the man he follows, while he is there */
    update(dt: number, load: Load | null, lead: { x: number; y: number; z: number; yaw: number; body: Hands } | null, other: { ped: number; x: number; y: number; z: number; yaw: number } | null) {
      const what = lead ? load : null;
      if (what === 'rack') mine ??= make(1); mine?.update(dt, what === 'rack' ? lead : null);
      const a = what === 'rack' ? lead!.body : null; if (a !== arms) { arms?.stopAct?.('push_rack'); a?.act?.('push_rack'); arms = a; }
      const b = what === 'bags' ? lead!.body : null; if (b !== bags) { for (const h of ['hand_l', 'hand_r']) { bags?.attachProp?.(null, h); b?.attachProp?.('sample_bag', h); } bags = b; }
      if (other) his ??= make(2); his?.update(dt, other); if ((other?.ped ?? null) !== ped) { ped = other?.ped ?? null; o.pushing(ped); }
    },
    debug: () => ({ rack: !!mine?.mesh.visible, other: !!his?.mesh.visible, bags: !!bags }),
  };
}
