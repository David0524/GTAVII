/**
 * ActorHost over the characters stream's factory (docs/CUTSCENE_PERFORMANCE.md), so cutscenes play the real cast
 * instead of capsule stand-ins. Structural types only (no import of characters internals); the engine wires it:
 *   host.actors = charactersActors(chars, scene)    and calls .update(dt) each frame while a cutscene runs.
 *
 * Until characters ships the stateless `perform(id, frame)` sampler, this maps a resolved ActorFrame onto the
 * Character API they have now: the root pose, the heaviest full-body clip via play() (cross-faded on change), the
 * heaviest upper/additive clip on top, look-at, and hand IK. Expressions, visemes and props are accepted and
 * ignored until their API lands. Seeking (the ?cine= tool, the shot rig) restarts the current clip rather than
 * sampling it at the exact time: playback is right, scrubbing is approximate.
 */
import * as THREE from 'three';
import type { ActorHost } from '../shared/uiHost';
import type { ActorFrame, HandOff } from './performance';
import { castEntries } from './content';

export interface CharacterLike {
  readonly object: THREE.Object3D;
  update(dt: number): void;
  play(action: string, opts?: { loop?: boolean; blendIn?: number; speed?: number }): Promise<void>;
  stop(): void;
  lookAt(target: THREE.Vector3 | null): void;
  setHandTarget(side: 'l' | 'r', target: THREE.Vector3 | null, weight?: number): void;
  setLocomotion?(s: { velocity: [number, number, number]; grounded: boolean; heading: number; mode: string }): void;
  dispose(): void;
}
export interface CharacterFactoryLike {
  spawn(scene: THREE.Object3D, desc: { seed: number; hero?: string; cine?: boolean }): CharacterLike;
  /** characters bbf68d16: the cutscene (hero) detail for these cast, on every tier; releaseCine drops it after the scene */
  preloadCine?(castIds: readonly string[]): Promise<void>;
  releaseCine?(): void;
}

interface Live { ch: CharacterLike; cast: string; full: string; upper: string; props?: string; floorY?: number }
type Pose = { x: number; y?: number; z: number; heading: number };

export function charactersActors(chars: CharacterFactoryLike, scene: THREE.Object3D, opts: { onHandOff?: (id: string, cast: string, after: HandOff, pose: Pose, ch: CharacterLike) => boolean; ground?: (x: number, z: number) => number } = {}): ActorHost & { update(dt: number): void; dispose(): void; list(): unknown[]; body(id: string): CharacterLike | null } {
  const live = new Map<string, Live>();
  const v = new THREE.Vector3();
  // supporting cast (Mayhew, Odessa, Prentiss, Delroy, Hollis...) build from narrative's cast sheets; unregistered they
  // fall back to a random generic ped (Mayhew came out a grey-haired woman). Idempotent: the factory keeps a map by id.
  (chars as { registerCast?: (e: unknown[]) => void }).registerCast?.(castEntries());
  // keys without y (streets) stand on the ground; interior keys carry their floor
  // Facing: engine heading 0 faces -Z; a Character's yaw 0 faces +Z (its rest pose), so yaw = heading + PI. The Character
  // turns smoothly toward its locomotion heading; a cutscene snaps it (a cut must not show a turn), so set both.
  const place = (a: Live, p: Pose) => {
    a.ch.object.position.set(p.x, p.y ?? opts.ground?.(p.x, p.z) ?? a.ch.object.position.y, p.z);
    // a mark with its own floor (an upper storey, the office platform): the feet plant on that plane. The engine's ground
    // sampler rays down from street height + 2.5 m, so above that it found the street and foot IK dropped the pelvis its
    // full 0.35 m (Nick and Delphine at the Varelas office, Hollis on the 11th floor)
    if (p.y !== undefined && a.floorY !== p.y) { a.floorY = p.y; const fy = p.y; (a.ch as unknown as { setGround?(fn: (x: number, z: number) => { y: number; surface?: string } | null): void }).setGround?.(() => ({ y: fy, surface: 'wood' })); }
    const yaw = p.heading + Math.PI;
    (a.ch as unknown as { yaw: number }).yaw = yaw; a.ch.object.rotation.set(0, yaw, 0);
    a.ch.setLocomotion?.({ velocity: [0, 0, 0], grounded: true, heading: yaw, mode: 'walk' });
  };
  const seedOf = (s: string) => [...s].reduce((h, c) => (h * 31 + c.charCodeAt(0)) | 0, 7) >>> 0;
  return {
    spawn(id, cast, pose) {
      if (live.has(id)) return;
      const ch = chars.spawn(scene, { seed: seedOf(cast), hero: cast, cine: true });
      const a: Live = { ch, cast, full: '', upper: '' }; live.set(id, a); place(a, pose);
    },
    pose(id, pose, anim) {
      const a = live.get(id); if (!a) return; place(a, pose);
      if (anim && anim !== a.full) { a.full = anim; void a.ch.play(anim, { loop: true, blendIn: 0.3 }); }
    },
    perform(id, f: ActorFrame) {
      const a = live.get(id); if (!a) return; place(a, f.root);
      // heaviest full-body clip drives the body; the heaviest upper/additive one plays over it
      const top = (layers: string[]) => f.clips.filter((c) => layers.includes(c.layer)).sort((p, q) => q.weight - p.weight)[0];
      const full = top(['full']), upper = top(['upper', 'additive']);
      if (full && full.clip !== a.full) { a.full = full.clip; void a.ch.play(full.clip, { loop: full.loop, blendIn: 0.3 }); }
      const up = upper && upper.weight > 0.3 ? upper.clip : '';
      if (up !== a.upper) { a.upper = up; if (up) void a.ch.play(up, { loop: upper!.loop, blendIn: 0.2 }); else if (a.full) void a.ch.play(a.full, { loop: true, blendIn: 0.3 }); }
      // a neck turns ~110° at most: a target further round than that is dropped (the head stays with the body)
      // instead of wrenching round to show the back of it to the camera (engine heading 0 faces -Z)
      let la = f.look.at && f.look.weight > 0.2 ? f.look.at : null;
      if (la) { const h = f.root.heading, dx = la[0] - f.root.x, dz = la[2] - f.root.z, L = Math.hypot(dx, dz); if (L > 0.05 && (-Math.sin(h) * dx - Math.cos(h) * dz) / L < Math.cos((110 * Math.PI) / 180)) la = null; }
      a.ch.lookAt(la ? v.set(la[0], la[1], la[2]) : null);
      (a.ch as unknown as { setFace?(f: { visemes: Record<string, number>; expr: Record<string, number>; blinks: boolean }): void }).setFace?.({ visemes: f.visemes, expr: f.expr, blinks: f.blinks });
      for (const side of ['l', 'r'] as const) { const k = f.ik[`hand_${side}`]; a.ch.setHandTarget(side, k ? new THREE.Vector3(...k.at) : null, k?.weight ?? 0); }
      // hand props (characters b68bdb1b attachProp): re-attach only when the set changes; attach '' / null = the prop's usual bone
      const pk = JSON.stringify(f.props);
      if (pk !== a.props) {
        a.props = pk;
        const ap = (a.ch as unknown as { attachProp?: (id: string | null, bone?: string, offset?: readonly number[], rot?: readonly number[]) => unknown }).attachProp;
        if (ap) { ap.call(a.ch, null); for (const q of f.props) { try { ap.call(a.ch, q.prop, q.attach || undefined, q.offset, q.rot); } catch { /* unknown prop id */ } } }
      }
    },
    handOff(id, after, pose) {
      const a = live.get(id); if (!a) return;
      place(a, pose);
      // the engine can adopt the body as the live entity (companion/ambient); otherwise it goes
      if (after !== 'despawn' && opts.onHandOff?.(id, a.cast, after, pose, a.ch)) { live.delete(id); return; }
      a.ch.object.removeFromParent(); a.ch.dispose(); live.delete(id);
    },
    despawn(id) { const a = live.get(id); if (!a) return; a.ch.object.removeFromParent(); a.ch.dispose(); live.delete(id); },
    // the real bone when the body has it (cast-sheet builds aren't all 1.8 m, and seated heads sit lower), else a standing eye
    joint(id, name = 'Head') {
      const a = live.get(id); if (!a) return null;
      const jw = (a.ch as unknown as { jointWorld?: (n: string, o?: THREE.Vector3) => THREE.Vector3 }).jointWorld;
      if (jw) { try { const q = jw.call(a.ch, name, v); if (Number.isFinite(q.y)) return [q.x, q.y, q.z]; } catch { /* no such bone */ } }
      const p = a.ch.object.position; return [p.x, p.y + 1.62, p.z];
    },
    update(dt) { for (const a of live.values()) a.ch.update(dt); },
    /** Debug (capture rig): where each cast body is and whether it has anything to draw. */
    list() { return [...live.entries()].map(([id, a]) => { let meshes = 0; a.ch.object.traverse((o) => { if ((o as THREE.Mesh).isMesh) meshes++; }); const p = a.ch.object.position; const ch = a.ch as unknown as { yaw?: number }; return { id, cast: a.cast, at: [p.x, p.y, p.z].map((v) => +v.toFixed(2)), rotY: +a.ch.object.rotation.y.toFixed(2), yaw: ch.yaw !== undefined ? +ch.yaw.toFixed(2) : null, visible: a.ch.object.visible, inScene: !!a.ch.object.parent, meshes, full: a.full }; }); },
    /** Debug (tools/faces/rig.ts films): the body itself */
    body(id: string) { return live.get(id)?.ch ?? null; },
    preload: async (castIds) => { await chars.preloadCine?.(castIds); },
    release() { chars.releaseCine?.(); },
    dispose() { for (const id of [...live.keys()]) this.despawn(id); },
  };
}
