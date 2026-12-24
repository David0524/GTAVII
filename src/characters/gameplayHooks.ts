/**
 * Gameplay → characters adapters (src/gameplay on claude/gameplay-74). Gameplay emits its own event and state shapes; these
 * turn them into Character calls so the scene glue stays one line per hook:
 *   game.on('hit', (e) => { const c = byId(e.target); if (c) applyHit(c, e); });
 *   applyCover(c, game.coverState());            every frame for the player (null when out of cover)
 *   applyPose(c, pose);                          gameplay's stand-in Pose for NPCs (surrender, flag down, cower, call)
 */
import * as THREE from 'three/webgpu';
import type { Character } from './Character';

type Region = 'head' | 'torso' | 'arm_l' | 'arm_r' | 'leg_l' | 'leg_r';

/** gameplay `hit` (ballistic and melee): `dir` is the direction of travel (bullet, or the blow's push), `heavy` a big calibre,
 *  a close shotgun, a heavy, a kick or a counter; `blocked` a melee blow taken on the guard */
export interface GameplayHit { target: string; region: Region; dir?: readonly number[] | null; heavy?: boolean; blocked?: boolean; melee?: string; killed?: boolean; downed?: boolean }

/** A gameplay hit on this character: the matching reaction (blocked blows: a guard flinch, no limp or head snap). */
export function applyHit(c: Character, e: GameplayHit) {
  const from = e.dir && e.dir.length >= 3 ? new THREE.Vector3(e.dir[0], e.dir[1], e.dir[2]) : e.dir && e.dir.length === 2 ? new THREE.Vector3(e.dir[0], 0, e.dir[1]) : undefined;
  if (e.blocked) { c.blockImpact(); return; }
  c.hit(e.region, { from, heavy: !!e.heavy, ...(e.melee ? { blow: e.melee } : {}) });
}

/** gameplay `coverState()`: height, the edge the player is at (its open side), peeking, blind-firing */
export interface GameplayCover { height: 'low' | 'high'; side: 'left' | 'right'; peek?: boolean; blind?: boolean }

export function applyCover(c: Character, s: GameplayCover | null) {
  c.setCover(s ? { height: s.height, side: s.side === 'left' ? 'l' : 'r', peek: !!s.peek, blind: !!s.blind } : null);
}

/** gameplay's stand-in poses (scene/Visuals.ts Pose); the ones the characters stream acts out. Locomotion poses (idle,
 *  walk, run, crouch) come from setLocomotion, aim from setAim, melee from melee(), down/dead from setDowned. */
export type GameplayPose = 'idle' | 'walk' | 'run' | 'crouch' | 'aim' | 'handsUp' | 'down' | 'dead' | 'cower' | 'call' | 'windup' | 'strike' | 'block' | 'stagger' | 'grapple';

const POSE_ACT: Partial<Record<GameplayPose, string>> = { handsUp: 'hands_up', cower: 'cower', call: 'phone' };
const current = new WeakMap<Character, string | null>();

/** Starts or stops the act a gameplay pose stands for (only on change: call it every frame). */
export function applyPose(c: Character, pose: GameplayPose, opts: { flagDown?: boolean } = {}) {
  const act = pose === 'handsUp' && opts.flagDown ? 'flag_down' : POSE_ACT[pose] ?? null;
  if ((current.get(c) ?? null) === act) return;
  const was = current.get(c) ?? null;
  current.set(c, act);
  if (was) c.stopAct(was);
  if (act) c.act(act);
}
