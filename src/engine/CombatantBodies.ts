/**
 * Live bodies for gameplay's AI combatants (mission squads, brawlers, hired muscle, cops on foot in a fight).
 * Gameplay simulates them in `g.ai.agents`; only its test scene drew them (capsules). This gives each one a
 * characters-stream Character: position and heading from the agent, locomotion from its velocity, the held weapon,
 * aim at its target, melee swings, hands up, wounded crawl / lying down, and hit reactions (characters
 * gameplayHooks 3063a0b3). Archetypes come from the combat objective's wave spec so a stick-up man dresses like one.
 *
 * Police (policeSys units) outside a fight: the sim walks foot cops as crowd peds (instanced, no hit reactions) and drives
 * the cars (traffic renderer, vclass 'police'). Near the player each foot cop, and the officer out of a radio / sector car
 * at a stop (approach, encounter, arrest), gets a Character too: the beat_cop uniform with its nightstick, the service
 * revolver holstered on the hip, drawn and aimed at an encounter, a hit reaction, lying down when he's down. His crowd
 * instance is hidden (`hiddenPeds`). When the unit goes to 'combat' gameplay spawns an AI agent under the same id and that
 * body carries straight over, so there is no swap.
 *
 * Heading: gameplay yaw is the engine convention (forward = (-sin h, -cos h)); a Character's rest pose faces +Z, so its
 * heading is yaw + π (main.ts faceOffset).
 */
import { partAt } from '../cinematics/extras';
import { npcSeed } from './npcSeed';
import * as THREE from 'three/webgpu';
import type { Character, CharacterDesc } from '../characters/Character';
import { clubOf, showBlow, showReload, type Blow } from './fightShow';
import { applyHit, applyPose, type GameplayHit } from '../characters/gameplayHooks';

interface AgentLike {
  id: string; faction: string; squad: string; pos: [number, number, number]; yaw: number; vel: [number, number];
  gun: { def: { id: string; family?: string; magazine?: number }; loaded?: number; reloading?: { dur: number; perRound: boolean } | null } | null; melee?: string | { id: string }; state: string; stance: 'stand' | 'crouch' | 'down'; target: string | null;
  gaveUpFor?: number; firing: boolean; alive: boolean; wounded?: boolean; knockedOut: boolean; holdUp?: boolean;
}
interface GameplayLike {
  ai: { agents: Map<string, AgentLike> };
  melee: { fighters: Map<string, { state: string }>; on?(t: 'windup', cb: (e: { id: string; kind: Blow; duration: number }) => void): unknown };
  on(t: string, cb: (e: never) => void): unknown;
}
interface UnitLike { id: string; kind: string; x: number; z: number; yaw: number; state: string; speed: number; /** in a room (police.ts moveInside) */ inside?: { y: number; leg: number } }
interface PoliceLike {
  policeSys: { units: Map<string, UnitLike>; gunsOut?(u: UnitLike): boolean };
  /** what the player holds: a gun in his hand brings theirs out, whatever he is wanted for */
  pc?: { weapon: string }; reg?: { weapon(id: string): { class: string } | undefined };
  healthSys: { state(id: string): { dead?: boolean } | undefined };
  mirror?: { agentOf?: Map<string, number> } | null;
}
interface FactoryLike { spawn(scene: THREE.Object3D, desc: CharacterDesc): Character; spawnAsync?(scene: THREE.Object3D, desc: CharacterDesc, o: { signal: AbortSignal }): Promise<Character> }

/** Most bodies at once (the gameplay quality budget caps combatants too; this is a safety net). */
const MAX = 24;
/** Police unit bodies: within NEAR of the player (released past FAR), at most MAX_COPS. */
const NEAR = 55, FAR = 70, MAX_COPS = 10;
const CAR_KINDS = new Set(['radio_car', 'sector_car', 'plainclothes']);
/** states where the officer of a car unit is out on foot */
const OUT_OF_CAR = new Set(['approach', 'encounter', 'arrest', 'down']);
type Body = { c: Character; weapon: string | null; loading?: boolean; downed: string | null; drawn?: boolean };

const hashSeed = (s: string) => { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return (h >>> 0) % 100000; };

/** The height a fighter is drawn at: out of the sidewalk when his feet are a little under it, but under the street (Penn Station, a cellar) where he is.
 *  Lifted to the street from there, Wurtz's and Brannock's men stood 7 m above the concourse and shot at her unseen (M27, M32). */
export const bodyY = (y: number, street: number) => (street - y < 1.5 ? Math.max(y, street) : y);

export function createCombatantBodies(o: { factory: FactoryLike; scene: THREE.Object3D; gameplay: GameplayLike; playerPos: () => THREE.Vector3; ground: (x: number, z: number) => number }) {
  const g = o.gameplay;
  const group = new THREE.Group(); group.name = 'combatants'; o.scene.add(group);
  const bodies = new Map<string, Body>();
  const cops = new Map<string, Body>();
  const hiddenPeds = new Set<number>();
  const P = g as unknown as PoliceLike;
  const fwd = new THREE.Vector3();
  const aimAt = new THREE.Vector3();
  /** Staged builds (characters 57488be1: spawnAsync time-sliced, <= ~8 ms tasks) instead of a ~150-450 ms spawn inside
   *  the frame. The id has no body until its build lands (a police unit's crowd ped keeps standing in meanwhile); a
   *  build whose agent left is aborted (the factory disposes it). Older factories: the sync spawn. */
  const building = new Map<string, AbortController>(), built = new Map<string, Character>();
  const acquire = (id: string, desc: CharacterDesc): Character | null => {
    const done = built.get(id); if (done) { built.delete(id); return done; }
    if (!o.factory.spawnAsync) return o.factory.spawn(group, desc);
    if (building.has(id)) return null;
    const ac = new AbortController(); building.set(id, ac);
    o.factory.spawnAsync(group, desc, { signal: ac.signal }).then((c) => {
      if (building.get(id) !== ac) { c.dispose(); return; }
      building.delete(id); built.set(id, c);
    }).catch(() => { if (building.get(id) === ac) building.delete(id); });
    return null;
  };
  /** drop builds (and landed, unclaimed bodies) for ids no longer wanted this frame */
  const release = (wanted: (id: string) => boolean) => {
    for (const [id, ac] of building) if (!wanted(id)) { building.delete(id); ac.abort(); }
    for (const [id, c] of built) if (!wanted(id)) { built.delete(id); c.dispose(); }
  };

  /** The objective wave spec this agent came from (`${squad}.${wave}.${i}`), for its archetype / named character. */
  const descFor = (a: AgentLike): CharacterDesc => {
    const C = (g as unknown as { combatObj?: { squad: string; waves: { archetype?: string; character?: string }[][] } }).combatObj;
    if (C && a.squad === C.squad) {
      const m = /\.(\d+)\.(\d+)$/.exec(a.id), t = m ? C.waves[+m[1]]?.[+m[2]] : C.waves.flat().find((w) => w.character === a.id);
      if (t?.character) return { seed: hashSeed(a.id), hero: t.character };
      const part = t?.archetype && m ? partAt(t.archetype, C.waves.slice(0, +m[1]).flat().concat(C.waves[+m[1]].slice(0, +m[2])).filter((w) => w.archetype === t.archetype).length) : null;
      if (part) return { seed: hashSeed(a.id), hero: part }; // (more of them than the film has: from the first again)
      if (t?.archetype) return { seed: npcSeed(t.archetype, hashSeed(a.id)), archetype: t.archetype };
    }
    if (a.faction === 'police' || a.faction === 'corrupt_cop') return { seed: hashSeed(a.id), archetype: 'npc.beat_cop' };
    return { seed: hashSeed(a.id) };
  };

  g.on('hit', ((e: GameplayHit) => { const b = bodies.get(e.target) ?? cops.get(e.target); if (b) applyHit(b.c, e); }) as never);
  g.melee.on?.('windup', (e) => { const b = bodies.get(e.id); const a = g.ai.agents.get(e.id); if (b) showBlow(b.c as never, a && !a.gun && clubOf(typeof a.melee === 'string' ? a.melee : a.melee?.id) ? 'heavy' : e.kind, e.duration); }); // (a club is swung, not jabbed)
  g.on('shot', ((e: { shooter?: string; player?: boolean; jammed?: boolean }) => {
    if (e.player || e.jammed || !e.shooter) return;
    (bodies.get(e.shooter)?.c as unknown as { fire?(): boolean })?.fire?.();
  }) as never);

  function updateCops(dt: number) {
    hiddenPeds.clear();
    const units = P.policeSys?.units; if (!units) return;
    const pp = o.playerPos();
    const seen = new Set<string>();
    // nearest first, so the budget goes to the cops the player can see best
    const cand: [UnitLike, number][] = [];
    for (const u of units.values()) {
      if (u.state === 'combat' || g.ai.agents.has(u.id)) continue;
      const foot = u.kind === 'foot', out = CAR_KINDS.has(u.kind) && (OUT_OF_CAR.has(u.state) || !!u.inside);
      if (!foot && !out) continue;
      const d = Math.hypot(u.x - pp.x, u.z - pp.z);
      if (d < (cops.has(u.id) ? FAR : NEAR)) cand.push([u, d]);
    }
    cand.sort((a, b) => a[1] - b[1]);
    for (const [u] of cand.slice(0, MAX_COPS)) {
      seen.add(u.id);
      let b = cops.get(u.id);
      if (!b) {
        const c = acquire(u.id, { seed: hashSeed(u.id), archetype: 'npc.beat_cop' });
        if (!c) continue;
        (c as unknown as { setWeapon?(k: string | null): void }).setWeapon?.('revolver'); // service revolver, holstered on the right hip
        b = { c, weapon: null, downed: null, drawn: false }; cops.set(u.id, b);
      }
      const c = b.c, foot = u.kind === 'foot' || !!u.inside;
      // a car unit's officer stands at the driver's door (left of the car: its heading's left)
      fwd.set(-Math.sin(u.yaw), 0, -Math.cos(u.yaw));
      const x = foot ? u.x : u.x + fwd.z * 1.25 - fwd.x * 0.4, z = foot ? u.z : u.z - fwd.x * 1.25 - fwd.z * 0.4;
      c.object.position.set(x, u.inside && u.inside.leg > 0 && u.inside.leg < 5 ? u.inside.y : o.ground(x, z), z);
      const speed = foot ? u.speed : 0;
      c.setLocomotion({ velocity: [fwd.x * speed, 0, fwd.z * speed], grounded: true, heading: u.yaw + Math.PI, mode: speed > 3 ? 'run' : 'walk' });
      const dead = !!P.healthSys?.state(u.id)?.dead || u.state === 'down';
      // the revolver comes out at a stop over something grave, or when he has a gun in his hand himself; over a fistfight it stays on the hip
      const armed = !!P.pc && (P.reg?.weapon(P.pc.weapon)?.class ?? 'melee') !== 'melee', draw = !dead && u.state === 'encounter' && (armed || (P.policeSys.gunsOut?.(u) ?? true));
      if (draw !== b.drawn) { b.drawn = draw; if (draw) void c.draw().catch(() => undefined); else void c.holster().catch(() => undefined); }
      if (draw) { aimAt.copy(pp).setY(pp.y + 1.3); c.setAim(aimAt); } else c.setAim(null);
      const downed = dead ? 'lie' : null;
      if (downed !== b.downed) { b.downed = downed; c.setDowned(downed); }
      c.update(dt);
      const ped = P.mirror?.agentOf?.get(u.id);
      if (u.kind === 'foot' && ped !== undefined) hiddenPeds.add(ped);
    }
    for (const [id, b] of cops) if (!seen.has(id)) { b.c.dispose(); cops.delete(id); }
    return seen;
  }

  const named = new Map<string, string>();
  return {
    object: group,
    /** this character of the cast is in the picture as a fighter */
    fights(who: string) { for (const [id, h] of named) if (h === who && bodies.has(id)) return true; return false; },
    get count() { return bodies.size; },
    update(dt: number) {
      const seen = new Set<string>();
      for (const a of g.ai.agents.values()) {
        if (a.faction === 'player') continue;
        seen.add(a.id);
        let b = bodies.get(a.id);
        if (!b && cops.has(a.id)) { b = cops.get(a.id)!; cops.delete(a.id); b.weapon = b.drawn ? 'weapon.service' : null; bodies.set(a.id, b); } // the cop on the street goes to the fight
        if (!b) {
          if (bodies.size >= MAX) continue;
          const c = acquire(a.id, descFor(a));
          if (!c) continue;
          b = { c, weapon: null, downed: null }; bodies.set(a.id, b); { const h = (descFor(a) as { hero?: string }).hero; if (h) named.set(a.id, h); }
        }
        const c = b.c;
        c.object.position.set(a.pos[0], bodyY(a.pos[1], o.ground(a.pos[0], a.pos[2])), a.pos[2]);
        const speed = Math.hypot(a.vel[0], a.vel[1]);
        const crouch = a.stance === 'crouch';
        c.setLocomotion({ velocity: [a.vel[0], 0, a.vel[1]], grounded: true, heading: a.yaw + Math.PI, mode: crouch ? 'crouch' : speed > 3 ? 'run' : 'walk' });
        // weapon in hand (gameplay weapon ids; characters map them to their rigs)
        // (who is down has dropped it: M14's wounded robber knelt beside the talk after the fight with his pistol on Teddy)
        const w = a.alive && !a.wounded && !a.knockedOut ? a.gun?.def.id ?? null : null;
        if (w !== b.weapon) { b.weapon = w; (c as unknown as { setHeldWeapon?(id: string | null): void }).setHeldWeapon?.(w); }
        // no gun: what he hits with; and nobody fights with his briefcase in his hand
        c.setCarried(false); c.holdClub(w || !a.alive || a.knockedOut ? null : clubOf(typeof a.melee === 'string' ? a.melee : a.melee?.id));
        // aim: firing, peeking/suppressing from cover, or holding the player up
        const aiming = !!w && !!a.gun && (a.firing || a.holdUp || a.state === 'peek' || a.state === 'suppress' || a.state === 'engage');
        if (aiming) {
          const tp = a.target && a.target !== 'player' ? (g as unknown as { actors?: Map<string, { pos(): [number, number, number] }> }).actors?.get(a.target)?.pos() : null;
          if (tp) aimAt.set(tp[0], tp[1] + 1.3, tp[2]); else aimAt.copy(o.playerPos()).setY(o.playerPos().y + 1.3);
          c.setAim(aimAt);
        } else c.setAim(null);
        // (his blows: the 'windup' handler above); his fists are up while he is at it
        c.setGuard(a.alive && !a.knockedOut && !a.wounded && !a.gun && a.state === 'charge');
        b.loading = showReload(c, a.alive && !a.knockedOut ? a.gun : null, !!b.loading);
        const ms = g.melee.fighters.get(a.id)?.state ?? 'idle';
        // down states
        const downed = !a.alive || a.knockedOut ? 'lie' : a.wounded ? 'crawl' : ms === 'down' ? 'lie' : null;
        if (downed !== b.downed) { b.downed = downed; c.setDowned(downed as 'lie' | 'crawl' | null); }
        applyPose(c, a.alive && a.state === 'surrender' ? ((a.gaveUpFor ?? 0) > 3.5 ? 'cower' : 'handsUp') : a.alive && a.state === 'flee' && speed < 0.2 ? 'cower' : 'idle');
        c.update(dt);
      }
      for (const [id, b] of bodies) if (!seen.has(id)) { b.c.dispose(); bodies.delete(id); }
      const copsSeen = updateCops(dt);
      release((id) => seen.has(id) || !!copsSeen?.has(id));
    },
    /** sim ped ids whose crowd instance a police Character stands in for (filter them out of the crowd) */
    hiddenPeds: hiddenPeds as ReadonlySet<number>,
    get copCount() { return cops.size; },
    dispose() { release(() => false); for (const b of [...bodies.values(), ...cops.values()]) b.c.dispose(); bodies.clear(); cops.clear(); group.removeFromParent(); },
  };
}
