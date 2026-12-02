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

export interface CharacterLike {
  readonly object: THREE.Object3D;
  update(dt: number): void;
  play(action: string, opts?: { loop?: boolean; blendIn?: number; speed?: number }): Promise<void>;
  stop(): void;
  lookAt(target: THREE.Vector3 | null): void;
  setHandTarget(side: 'l' | 'r', target: THREE.Vector3 | null, weight?: number): void;
  dispose(): void;
}
export interface CharacterFactoryLike { spawn(scene: THREE.Object3D, desc: { seed: number; hero?: string }): CharacterLike }

interface Live { ch: CharacterLike; cast: string; full: string; upper: string }
type Pose = { x: number; y?: number; z: number; heading: number };

export function charactersActors(chars: CharacterFactoryLike, scene: THREE.Object3D, opts: { onHandOff?: (id: string, cast: string, after: HandOff, pose: Pose, ch: CharacterLike) => boolean } = {}): ActorHost & { update(dt: number): void; dispose(): void } {
  const live = new Map<string, Live>();
  const v = new THREE.Vector3();
  const place = (a: Live, p: Pose) => { a.ch.object.position.set(p.x, p.y ?? a.ch.object.position.y, p.z); a.ch.object.rotation.y = p.heading; };
  const seedOf = (s: string) => [...s].reduce((h, c) => (h * 31 + c.charCodeAt(0)) | 0, 7) >>> 0;
  return {
    spawn(id, cast, pose) {
      if (live.has(id)) return;
      const ch = chars.spawn(scene, { seed: seedOf(cast), hero: cast });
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
      a.ch.lookAt(f.look.at && f.look.weight > 0.2 ? v.set(f.look.at[0], f.look.at[1], f.look.at[2]) : null);
      for (const side of ['l', 'r'] as const) { const k = f.ik[`hand_${side}`]; a.ch.setHandTarget(side, k ? new THREE.Vector3(...k.at) : null, k?.weight ?? 0); }
    },
    handOff(id, after, pose) {
      const a = live.get(id); if (!a) return;
      place(a, pose);
      // the engine can adopt the body as the live entity (companion/ambient); otherwise it goes
      if (after !== 'despawn' && opts.onHandOff?.(id, a.cast, after, pose, a.ch)) { live.delete(id); return; }
      a.ch.object.removeFromParent(); a.ch.dispose(); live.delete(id);
    },
    despawn(id) { const a = live.get(id); if (!a) return; a.ch.object.removeFromParent(); a.ch.dispose(); live.delete(id); },
    joint(id) { const a = live.get(id); if (!a) return null; const p = a.ch.object.position; return [p.x, p.y + 1.62, p.z]; },
    update(dt) { for (const a of live.values()) a.ch.update(dt); },
    dispose() { for (const id of [...live.keys()]) this.despawn(id); },
  };
}
