/**
 * Live bodies for gameplay's AI combatants (mission squads, brawlers, hired muscle, cops on foot in a fight).
 * Gameplay simulates them in `g.ai.agents`; only its test scene drew them (capsules). This gives each one a
 * characters-stream Character: position and heading from the agent, locomotion from its velocity, the held weapon,
 * aim at its target, melee swings, hands up, wounded crawl / lying down, and hit reactions (characters
 * gameplayHooks 3063a0b3). Archetypes come from the combat objective's wave spec so a stick-up man dresses like one.
 *
 * Heading: gameplay yaw is the engine convention (forward = (-sin h, -cos h)); a Character's rest pose faces +Z, so its
 * heading is yaw + π (main.ts faceOffset).
 */
import * as THREE from 'three/webgpu';
import type { Character, CharacterDesc } from '../characters/Character';
import { applyHit, applyPose, type GameplayHit } from '../characters/gameplayHooks';

interface AgentLike {
  id: string; faction: string; squad: string; pos: [number, number, number]; yaw: number; vel: [number, number];
  gun: { def: { id: string } } | null; state: string; stance: 'stand' | 'crouch' | 'down'; target: string | null;
  firing: boolean; alive: boolean; wounded?: boolean; knockedOut: boolean; holdUp?: boolean;
}
interface GameplayLike {
  ai: { agents: Map<string, AgentLike> };
  melee: { fighters: Map<string, { state: string }> };
  on(t: string, cb: (e: never) => void): unknown;
}
interface FactoryLike { spawn(scene: THREE.Object3D, desc: CharacterDesc): Character }

/** Most bodies at once (the gameplay quality budget caps combatants too; this is a safety net). */
const MAX = 24;

const hashSeed = (s: string) => { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return (h >>> 0) % 100000; };

export function createCombatantBodies(o: { factory: FactoryLike; scene: THREE.Object3D; gameplay: GameplayLike; playerPos: () => THREE.Vector3; ground: (x: number, z: number) => number }) {
  const g = o.gameplay;
  const group = new THREE.Group(); group.name = 'combatants'; o.scene.add(group);
  const bodies = new Map<string, { c: Character; weapon: string | null; melee: string; downed: string | null }>();
  const aimAt = new THREE.Vector3();

  /** The objective wave spec this agent came from (`${squad}.${wave}.${i}`), for its archetype / named character. */
  const descFor = (a: AgentLike): CharacterDesc => {
    const C = (g as unknown as { combatObj?: { squad: string; waves: { archetype?: string; character?: string }[][] } }).combatObj;
    if (C && a.squad === C.squad) {
      const m = /\.(\d+)\.(\d+)$/.exec(a.id), t = m ? C.waves[+m[1]]?.[+m[2]] : C.waves.flat().find((w) => w.character === a.id);
      if (t?.character) return { seed: hashSeed(a.id), hero: t.character };
      if (t?.archetype) return { seed: hashSeed(a.id), archetype: t.archetype };
    }
    if (a.faction === 'police' || a.faction === 'corrupt_cop') return { seed: hashSeed(a.id), archetype: 'npc.beat_cop' };
    return { seed: hashSeed(a.id) };
  };

  g.on('hit', ((e: GameplayHit) => { const b = bodies.get(e.target); if (b) applyHit(b.c, e); }) as never);
  g.on('shot', ((e: { shooter?: string; player?: boolean; jammed?: boolean }) => {
    if (e.player || e.jammed || !e.shooter) return;
    (bodies.get(e.shooter)?.c as unknown as { fire?(): boolean })?.fire?.();
  }) as never);

  return {
    object: group,
    get count() { return bodies.size; },
    update(dt: number) {
      const seen = new Set<string>();
      for (const a of g.ai.agents.values()) {
        if (a.faction === 'player') continue;
        seen.add(a.id);
        let b = bodies.get(a.id);
        if (!b) {
          if (bodies.size >= MAX) continue;
          const c = o.factory.spawn(group, descFor(a));
          b = { c, weapon: null, melee: 'idle', downed: null }; bodies.set(a.id, b);
        }
        const c = b.c;
        c.object.position.set(a.pos[0], Math.max(a.pos[1], o.ground(a.pos[0], a.pos[2])), a.pos[2]);
        const speed = Math.hypot(a.vel[0], a.vel[1]);
        const crouch = a.stance === 'crouch';
        c.setLocomotion({ velocity: [a.vel[0], 0, a.vel[1]], grounded: true, heading: a.yaw + Math.PI, mode: crouch ? 'crouch' : speed > 3 ? 'run' : 'walk' });
        // weapon in hand (gameplay weapon ids; characters map them to their rigs)
        const w = a.alive ? a.gun?.def.id ?? null : null;
        if (w !== b.weapon) { b.weapon = w; (c as unknown as { setHeldWeapon?(id: string | null): void }).setHeldWeapon?.(w); }
        // aim: firing, peeking/suppressing from cover, or holding the player up
        const aiming = a.alive && !!a.gun && (a.firing || a.holdUp || a.state === 'peek' || a.state === 'suppress' || a.state === 'engage');
        if (aiming) {
          const tp = a.target && a.target !== 'player' ? (g as unknown as { actors?: Map<string, { pos(): [number, number, number] }> }).actors?.get(a.target)?.pos() : null;
          if (tp) aimAt.set(tp[0], tp[1] + 1.3, tp[2]); else aimAt.copy(o.playerPos()).setY(o.playerPos().y + 1.3);
          c.setAim(aimAt);
        } else c.setAim(null);
        // melee swings start on the wind-up
        const ms = g.melee.fighters.get(a.id)?.state ?? 'idle';
        if (ms !== b.melee) { if (ms === 'windup') void c.melee('light').catch(() => undefined); b.melee = ms; }
        // down states
        const downed = !a.alive || a.knockedOut ? 'lie' : a.wounded ? 'crawl' : ms === 'down' ? 'lie' : null;
        if (downed !== b.downed) { b.downed = downed; c.setDowned(downed as 'lie' | 'crawl' | null); }
        applyPose(c, a.alive && a.state === 'surrender' ? 'handsUp' : a.alive && a.state === 'flee' && speed < 0.2 ? 'cower' : 'idle');
        c.update(dt);
      }
      for (const [id, b] of bodies) if (!seen.has(id)) { b.c.dispose(); bodies.delete(id); }
    },
    dispose() { for (const b of bodies.values()) b.c.dispose(); bodies.clear(); group.removeFromParent(); },
  };
}
