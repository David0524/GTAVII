import type { Faction } from '../combat/ai';
import type { V3 } from '../core/vec';

/**
 * Narrative's `combat` objectives, played (the onboarding audit: the engine's runtime auto-completed them, so the
 * first hour's melee lessons never happened). Gameplay turns one objective into spawned combatants and reports
 * when it's won or lost; the engine only gives an anchor point and polls.
 *
 * Narrative's objective: { mode: 'melee' | 'takedown' | 'firefight' | 'survive' | 'defend', targets: [{archetype,
 * count} | {character}], nonLethalAllowed, weapons?: [player item ids], durationSec? (survive), protect? (defend),
 * waves?: [n, n] }.
 *  - melee: nobody draws a gun (fists and clubs); won when every target is out.
 *  - takedown: a gunman holds you up (gun on you, not firing) until you hit him, draw on him, or he's hit; a heavy
 *    blow (or a counter) knocks the gun out of his hand (disarm). Won when every target is out.
 *  - firefight: guns; won when every target is out.
 *  - survive: won when `durationSec` runs out, or earlier if every target is out.
 *  - defend: every target out, with `protect` alive; lost if `protect` goes down.
 * "Out" is dead, knocked out, down, surrendered or fled. Waves spawn when the previous wave is out.
 */
export type CombatMode = 'melee' | 'takedown' | 'firefight' | 'survive' | 'defend';
export interface CombatObjective {
  id?: string; mode: CombatMode; targets: ({ archetype?: string; character?: string; count?: number })[];
  nonLethalAllowed?: boolean; /** the player's weapons for this fight */ weapons?: string[];
  /** the enemies' weapons (narrative f74a257e): item ids, handed out in turn across the fighters */ enemyWeapons?: string[];
  durationSec?: number; protect?: string; waves?: number[];
  /** where the first of them stand, marked in the room for them (interiors' slots): M2's movers, one at each side of the armchair they carry off */ spots?: [number, number, number][];
  /** how hard the story means it to be: the pause between a man's blows (s, from and to) and what they do to the player */ level?: FightLevel;
}
export type FightLevel = 'easy' | 'normal' | 'hard';
/** One of them strikes at a time, however many they are; the others keep their distance and go round him. `pause`: seconds from one blow of theirs to the
 *  next; `damage`: of a blow, `shot`: of a bullet, on the player; `wild`: seconds at the start in which their shots go wide. A man who does nothing against two with
 *  bare fists is down after 10 to 12 s on 'normal' (oversight, 24 Dec; it was 3): tests/fightPace.test.ts. No level, a fight in the street: 'normal'. */
export const FIGHT: Record<FightLevel, { pause: [number, number]; damage: number; shot: number; wild: number; /** bare fists, his and theirs: five or so clean blows and a man is down (it took 35, M4) */ fists: number }> = { easy: { pause: [1.9, 2.8], damage: 0.7, shot: 0.3, wild: 4, fists: 2.1 }, normal: { pause: [1.3, 2], damage: 0.8, shot: 0.36, wild: 3.5, fists: 1.9 }, hard: { pause: [0.9, 1.4], damage: 1, shot: 0.4, wild: 3, fists: 1.7 } };
/** a knife in one of their hands does this much more than its plain damage: it ends a fight in half the time that fists take */
export const BLADE = 1.6;
/** nobody of theirs can hurt him for this long after a fight, or a Retry, begins (s) */
export const FAIR_START_S = 1.2;
/** what whom the player protects takes of a blow */
export const WARD_HURT = 0.33;
/** between one wave down and the next (s) */
export const WAVE_BREATH_S = 2;
export interface Archetype { faction: Faction; gun: string | null; melee: string; hp: number; ammo?: number }

/** What narrative's archetypes fight with, until narrative's archetype data carries it (asked 2026-12-02). */
export const ARCHETYPES: Record<string, Archetype> = {
  'npc.stickup_man': { faction: 'hood', gun: 'weapon.snub', melee: 'weapon.fists', hp: 90, ammo: 6 },
  'npc.prentiss_mover': { faction: 'hood', gun: null, melee: 'weapon.fists', hp: 110 },
  'npc.carrier_muscle': { faction: 'hood', gun: null, melee: 'weapon.pipe', hp: 120 },
  'npc.plainclothes': { faction: 'corrupt_cop', gun: 'weapon.service', melee: 'weapon.nightstick', hp: 100, ammo: 18 },
  'npc.lonnie_crew': { faction: 'gang', gun: 'weapon.pistol', melee: 'weapon.knife', hp: 100, ammo: 21 },
  'npc.lisle_driver': { faction: 'hood', gun: 'weapon.snub', melee: 'weapon.fists', hp: 110, ammo: 10 },
  'npc.brownout_looter': { faction: 'hood', gun: null, melee: 'weapon.bat', hp: 90 },
  'npc.hired_firebug': { faction: 'gang', gun: 'weapon.snub', melee: 'weapon.bottle', hp: 90, ammo: 10 },
  'npc.night_watchman': { faction: 'hood', gun: null, melee: 'weapon.nightstick', hp: 110 },
};
export const DEFAULT_ARCHETYPE: Archetype = { faction: 'hood', gun: null, melee: 'weapon.fists', hp: 100 };
/** Named characters who fight (by id), else the default. */
export const CHARACTER_FIGHTERS: Record<string, Archetype> = {
  'char.jimmy_brannock': { faction: 'corrupt_cop', gun: null, melee: 'weapon.nightstick', hp: 160 },
};
/** narrative's player weapon items → gameplay weapons (where the adapter doesn't already know them) */
export const ITEM_WEAPON: Record<string, string> = {
  'item.revolver_service': 'weapon.service', 'item.straight_razor': 'weapon.knife', 'item.tire_iron': 'weapon.pipe', 'item.nightstick': 'weapon.nightstick',
};

/** Where each fighter stands: a takedown's gunman 3 m in front of the anchor; others on a ring, 5–8 m out. */
export function spawnRing(anchor: V3, n: number, mode: CombatMode, yaw = 0, seed = 0): V3[] {
  const out: V3[] = [];
  for (let i = 0; i < n; i++) {
    if (mode === 'takedown' && i === 0) { out.push([anchor[0] - Math.sin(yaw) * 3, anchor[1], anchor[2] - Math.cos(yaw) * 3]); continue; }
    const a = yaw + Math.PI + (i - (n - 1) / 2) * 0.7 + seed * 0.13, r = 5 + ((i * 7 + seed) % 4);
    out.push([anchor[0] - Math.sin(a) * r, anchor[1], anchor[2] - Math.cos(a) * r]);
  }
  return out;
}

/** One fighter's spec for an objective's target: the gun goes in a pure melee fight. */
export function fighterFor(t: CombatObjective['targets'][number], mode: CombatMode): Archetype {
  const base = (t.character && CHARACTER_FIGHTERS[t.character]) || (t.archetype && ARCHETYPES[t.archetype]) || DEFAULT_ARCHETYPE;
  return mode === 'melee' ? { ...base, gun: null } : base;
}

/** The waves: narrative's `waves` (counts per wave) or one wave of every target. Returns target specs per wave. */
export function waves(o: CombatObjective): CombatObjective['targets'][number][][] {
  const all: CombatObjective['targets'][number][] = [];
  for (const t of o.targets) for (let i = 0; i < Math.max(1, t.count ?? 1); i++) all.push({ ...t, count: 1 });
  if (!o.waves?.length) return [all];
  const out: CombatObjective['targets'][number][][] = []; let k = 0;
  for (const n of o.waves) { out.push(all.slice(k, k + n)); k += n; }
  if (k < all.length) out[out.length - 1].push(...all.slice(k));
  return out.filter((w) => w.length);
}

/** narrative's archetype `combat` block (content/npc_archetypes/*.json, narrative 0f1a4f78) */
export interface NarrativeCombat { weapon?: string; hp?: number; nerve?: number; surrender?: boolean; style?: string }
export interface Fighter extends Archetype { nerve?: number; noSurrender?: boolean }
/**
 * An archetype's fighter: narrative's combat block over gameplay's table. `weapon` is a narrative item id, resolved
 * to a gameplay weapon by `resolve` (gun or melee by its class); hp, nerve and surrender come straight across.
 */
export function withNarrative(base: Archetype, n: NarrativeCombat | undefined, resolve: (item: string) => { id: string; melee: boolean } | null): Fighter {
  if (!n) return base;
  const out: Fighter = { ...base };
  const w = n.weapon ? resolve(n.weapon) : null;
  if (w) { if (w.melee) { out.melee = w.id; out.gun = null; } else { out.gun = w.id; out.ammo = out.ammo ?? 12; } }
  if (typeof n.hp === 'number') out.hp = n.hp;
  if (typeof n.nerve === 'number') out.nerve = Math.max(0, Math.min(1, n.nerve));
  if (n.surrender === false) out.noSurrender = true;
  return out;
}
