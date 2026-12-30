import { FIGHT, type FightLevel } from '../missions/combat';
import { type Lesson } from './lesson';
import { Emitter } from '../core/events';
import type { Rng } from '../core/rng';
import { clamp, wrapAngle, type V3 } from '../core/vec';
import type { WorldQuery } from '../core/world';
import type { WeaponDef } from '../data/schema';
import type { HealthSystem } from '../health/Health';
import type { CoverPoint, CoverSystem } from './cover';
import type { MeleeSystem } from './melee';
import { Gun } from './weapons';

/**
 * Enemy (and companion) combat AI: utility decisions at 4 Hz (staggered), movement every frame.
 *
 * Factions: gang (young, aggressive, low discipline), hood (older muscle, steady), corrupt_cop
 * (trained, uses cover well, will not surrender easily), police (honest response; arrests if possible),
 * muscle (the player's hired companions).
 *
 * Fairness for a phone and a pad: only ATTACK TOKENS' holders shoot at the player at once (2, +1 per 4
 * extra enemies, max 4); the rest suppress the player's cover, reposition or flank. Aim error starts
 * wide and tightens while an agent keeps eyes on you ("tracking"), so the first shots from a new
 * angle are a warning, not a death sentence. Everything telegraphs: barks before a flank, a reload
 * call, a shout before charging.
 *
 * Morale: falls when allies drop, when hit, when shots crack past, when outnumbered; recovers out of
 * fire. Low morale → retreat to rear cover; lower → surrender (hands up) or flee. No one fights to the
 * death by default.
 */
export type Faction = 'gang' | 'hood' | 'corrupt_cop' | 'police' | 'muscle';
/** in the open: fire from up to this share of the gun's range; without the token, hold at HOLD_DIST metres */
export const OPEN_FIRE_RANGE = 0.7, HOLD_DIST = 9;
/** a downed man drags himself along at this speed (m/s) */
export const CRAWL_SPEED = 0.35;
export type AiState = 'idle' | 'alert' | 'moveToCover' | 'inCover' | 'peek' | 'suppress' | 'flank' | 'advance' | 'charge' | 'melee' | 'retreat' | 'surrender' | 'flee' | 'down' | 'dead' | 'follow';
export type Bark = 'spotted' | 'reloading' | 'flanking' | 'cover_me' | 'man_down' | 'behind_cover' | 'surrender' | 'run' | 'lost_him' | 'charge' | 'hit' | 'cease' | 'police' | 'plead';

interface FactionSpec { accuracy: number; bravery: [number, number]; discipline: number; surrenders: number; flanks: number; speed: number; peekTime: [number, number] }
export const FACTIONS: Record<Faction, FactionSpec> = {
  gang: { accuracy: 1.35, bravery: [0.45, 0.85], discipline: 0.4, surrenders: 0.7, flanks: 0.6, speed: 1.05, peekTime: [0.9, 1.8] },
  hood: { accuracy: 1.0, bravery: [0.55, 0.9], discipline: 0.7, surrenders: 0.5, flanks: 0.5, speed: 0.95, peekTime: [1.2, 2.2] },
  corrupt_cop: { accuracy: 0.85, bravery: [0.65, 0.95], discipline: 0.85, surrenders: 0.2, flanks: 0.8, speed: 1.0, peekTime: [1.0, 2.0] },
  police: { accuracy: 0.9, bravery: [0.7, 0.95], discipline: 0.9, surrenders: 0.05, flanks: 0.7, speed: 1.0, peekTime: [1.0, 2.0] },
  muscle: { accuracy: 1.0, bravery: [0.7, 0.95], discipline: 0.8, surrenders: 0.1, flanks: 0.3, speed: 1.05, peekTime: [1.0, 2.0] },
};
/** a stair or a curb he takes in his stride (m); higher is furniture */
const STEP_UP = 0.45;
/** s a hold-up lasts when nobody moves, and when he says so */
export const PATIENCE = 20, PATIENCE_WARN = 7, /** where it is learned (M1): and there he says so 14 s before (oversight: 12 to 15) */ PATIENCE_LEARN = 24, LEARN_WARN = 14, /** what a blow struck at the air before him costs of it */ PATIENCE_MISS = 6;
export const TOKENS_BASE = 2, TOKENS_MAX = 4;

export interface Agent {
  id: string; faction: Faction; squad: string; pos: V3; yaw: number; vel: [number, number];
  gun: Gun | null; melee: WeaponDef; ammo: number; state: AiState; t: number; think: number;
  morale: number; bravery: number; target: string | null; lastKnown: [number, number] | null; seeT: number; unseenT: number;
  track: number; cover: CoverPoint | null; goal: [number, number] | null; token: boolean; suppressed: number; flinch: number;
  barkCd: Record<string, number>; stance: 'stand' | 'crouch' | 'down'; leader: boolean; aimDir: V3; firing: boolean; burst: number;
  alive: boolean; downedAt: number; looted: boolean;
  /** the incapacitated tier: down and bleeding, crawling away and pleading; finished by the next hit, or spared */
  wounded?: boolean; spared?: boolean;
  /** unaware agents build suspicion before they notice someone (stealth) */
  suspicion: number; knockedOut: boolean;
  /** the story's level for his fight (missions/combat.ts FIGHT), */
  /** a fight in which the player learns: rounds (lesson.ts) */ lesson?: Lesson;
  level?: FightLevel; /** which way he goes round while another strikes */ round?: number; /** his last blow */ swungAt?: number;
  /** where he was, up to 2 s ago, while running away */
  fleeBox?: { t: number; x: number; z: number };
  /** seconds since he gave up */
  gaveUpFor?: number;
  /** a hold-up: gun on you, not firing, until hit, drawn on, or disarmed (missions/combat.ts takedown) */
  holdUp?: boolean;
  /** s he will still hold the gun on somebody who stands there and does nothing */
  patience?: number; warnAt?: number;
  /** narrative's `surrender: false`: at the end of his nerve he runs, he never puts his hands up */
  noSurrender?: boolean;
  /** he has fallen back to cover for want of nerve */
  fellBack?: boolean;
}
export interface CombatTarget { id: string; pos: V3; vel: [number, number]; team: 'player' | 'enemy'; alive: boolean; inCover: boolean; stance: 'stand' | 'crouch' | 'down'; /** footstep noise radius (m) this frame */ noise?: number; /** 0..1 light at their position */ light?: number }

export interface AiEvents extends Record<string, unknown> {
  /** the one blow of a round is on its way (lesson.ts) */ lessonSwing: { id: string; n: number };
  bark: { id: string; bark: Bark; at: V3 };
  fire: { id: string; origin: V3; dir: V3; gun: Gun };
  meleeStart: { id: string };
  surrendered: { id: string };
  fled: { id: string };
  stateChange: { id: string; from: AiState; to: AiState };
}

export interface AiCtx {
  world: WorldQuery;
  cover: CoverSystem;
  health: HealthSystem;
  melee: MeleeSystem;
  targets: readonly CombatTarget[];
  /** can the agent walk straight from a to b (no box in the way at knee height)? */
  walkable?: (ax: number, az: number, bx: number, bz: number, y?: number) => boolean;
  /** cover he can get to: no wall in the way at head height (low cover he walks round doesn't count) */
  reachable?: (ax: number, az: number, bx: number, bz: number, y?: number) => boolean;
}

const THINK_HZ = 4, EYE = 1.6, CROUCH_EYE = 1.05;
/** An unaware agent's view: 120° and 28 m in daylight for someone standing. */
export const IDLE_FOV = (120 * Math.PI) / 180, IDLE_SIGHT = 28;

export class CombatAI extends Emitter<AiEvents> {
  readonly agents = new Map<string, Agent>();
  private squadSize = new Map<string, number>();
  /** fighting members per squad, counted once per frame (not per agent per think) */
  private squadAlive = new Map<string, number>();
  stats = { thinkMs: 0, moveMs: 0, agents: 0, losRays: 0 };
  /** fairness knob: how many agents may shoot at the player at once (per difficulty) */
  tokensBase = TOKENS_BASE;

  constructor(private rng: Rng) { super(); }

  spawn(o: { id: string; faction: Faction; squad: string; pos: V3; yaw?: number; gun?: WeaponDef | null; melee: WeaponDef; ammo?: number; leader?: boolean }): Agent {
    const f = FACTIONS[o.faction];
    const bravery = this.rng.range(f.bravery[0], f.bravery[1]);
    const a: Agent = {
      id: o.id, faction: o.faction, squad: o.squad, pos: [...o.pos] as V3, yaw: o.yaw ?? 0, vel: [0, 0],
      gun: o.gun ? new Gun(o.gun) : null, melee: o.melee, ammo: o.ammo ?? 30, state: 'idle', t: 0, think: this.rng.range(0, 1 / THINK_HZ),
      morale: bravery, bravery, target: null, lastKnown: null, seeT: 0, unseenT: 0, track: 0, cover: null, goal: null, token: false, suppressed: 0, flinch: 0,
      barkCd: {}, stance: 'stand', leader: !!o.leader, aimDir: [0, 0, -1], firing: false, burst: 0, alive: true, downedAt: -1, looted: false, suspicion: 0, knockedOut: false,
    };
    this.agents.set(a.id, a);
    this.squadSize.set(o.squad, (this.squadSize.get(o.squad) ?? 0) + 1);
    return a;
  }
  remove(id: string) { this.agents.delete(id); }

  /** External stimuli. */
  alert(id: string, at: [number, number], target: string) {
    const a = this.agents.get(id); if (!a || !a.alive || a.knockedOut || a.state === 'surrender' || a.state === 'flee') return;
    a.target = target; a.lastKnown = at;
    if (a.state === 'idle') { this.setState(a, 'alert'); this.bark(a, a.faction === 'police' ? 'police' : 'spotted'); }
  }
  /** A round cracked past (near miss) or hit cover next to them. */
  suppress(id: string, amount = 1) {
    const a = this.agents.get(id); if (!a || !a.alive) return;
    a.suppressed = Math.min(3, a.suppressed + amount);
    a.morale -= 0.025 * amount * (1 - FACTIONS[a.faction].discipline * 0.5);
  }
  onDamaged(id: string, dealt: number, maxHp: number, from: [number, number] | null, attacker: string | null) {
    const a = this.agents.get(id); if (!a || !a.alive) return;
    a.morale -= (dealt / maxHp) * 0.9;
    a.flinch = 0.35; a.track *= 0.4;
    if (from) a.lastKnown = from;
    if (attacker && !a.target) a.target = attacker;
    if (a.state === 'idle') this.setState(a, 'alert');
    this.bark(a, 'hit', 2);
  }
  /** A takedown from behind: knocked out cold (not dead) for good in this encounter. */
  knockOut(id: string) {
    const a = this.agents.get(id); if (!a || !a.alive) return false;
    a.knockedOut = true; a.firing = false; this.setState(a, 'down'); this.cover?.release(a.id);
    return true;
  }
  /** Is this agent unaware of the player (a takedown is possible)? */
  unaware(id: string) { const a = this.agents.get(id); return !!a && a.alive && !a.knockedOut && a.state === 'idle'; }
  onDied(id: string) {
    const a = this.agents.get(id); if (!a) return;
    a.alive = false; this.setState(a, 'dead'); this.cover?.release(a.id);
    for (const b of this.agents.values()) {
      if (!b.alive || b.squad !== a.squad) continue;
      const d = Math.hypot(b.pos[0] - a.pos[0], b.pos[2] - a.pos[2]);
      b.morale -= (d < 25 ? 0.22 : 0.1) + (a.leader ? 0.2 : 0);
      if (d < 25) this.bark(b, 'man_down', 3);
    }
  }
  private cover?: CoverSystem;

  private setState(a: Agent, s: AiState) { if (a.state === s) return; const from = a.state; a.state = s; a.t = 0; this.emit('stateChange', { id: a.id, from, to: s }); }
  private bark(a: Agent, b: Bark, cd = 5) {
    const now = a.barkCd[b] ?? 0; if (now > 0) return;
    a.barkCd[b] = cd; this.emit('bark', { id: a.id, bark: b, at: a.pos });
  }

  /** Line of sight eye→point against the world (cover boxes included). */
  los(ctx: AiCtx, from: V3, eyeY: number, to: V3) {
    this.stats.losRays++;
    const o: V3 = [from[0], from[1] + eyeY, from[2]];
    const dx = to[0] - o[0], dy = to[1] - o[1], dz = to[2] - o[2], L = Math.hypot(dx, dy, dz) || 1;
    const h = ctx.world.ray(o, [dx / L, dy / L, dz / L], L - 0.35);
    return !h || h.material === 'glass';
  }

  update(dt: number, ctx: AiCtx) {
    this.cover = ctx.cover; this.clock += dt;
    const t0 = now();
    // token allocation (per hostile target): the closest/best-placed holders keep tokens; rotate slowly
    this.allocateTokens(ctx);
    this.squadAlive.clear();
    for (const b of this.agents.values()) if (b.alive && b.state !== 'surrender' && b.state !== 'flee') this.squadAlive.set(b.squad, (this.squadAlive.get(b.squad) ?? 0) + 1);
    let thinkMs = 0;
    let n = 0;
    for (const a of this.agents.values()) {
      if (!a.alive) continue;
      n++;
      a.t += dt; a.flinch = Math.max(0, a.flinch - dt); a.suppressed = Math.max(0, a.suppressed - dt * 0.8);
      for (const k in a.barkCd) a.barkCd[k] -= dt;
      if (a.gun) a.gun.update(dt, (k) => { const got = Math.min(k, a.ammo); a.ammo -= got; return got; });
      // morale recovers out of fire
      if (a.suppressed < 0.1 && a.state !== 'surrender' && a.state !== 'flee') a.morale = Math.min(a.bravery, a.morale + 0.015 * dt);
      a.think -= dt;
      if (a.think <= 0) { a.think += 1 / THINK_HZ; const s = now(); this.decide(a, ctx); thinkMs += now() - s; }
      this.act(a, dt, ctx);
    }
    this.keepApart(dt, ctx);
    this.stats.agents = n; this.stats.thinkMs = thinkMs; this.stats.moveMs = now() - t0 - thinkMs;
  }

  /** a body's width and an elbow between any two who are up, whether they walk or stand (the Carriers' men stood one inside the other, M4) */
  static ELBOW = 1;
  private keepApart(dt: number, ctx: AiCtx) {
    const up = [...this.agents.values()].filter((a) => a.alive && !a.knockedOut && a.state !== 'down' && a.state !== 'inCover' && a.state !== 'peek');
    for (let i = 0; i < up.length; i++) for (let j = i + 1; j < up.length; j++) {
      const a = up[i], b = up[j]; let x = a.pos[0] - b.pos[0], z = a.pos[2] - b.pos[2], d = Math.hypot(x, z); if (d >= CombatAI.ELBOW || Math.abs(a.pos[1] - b.pos[1]) > 1) continue;
      if (d < 0.01) { x = Math.sin(i * 2.4 + 1); z = Math.cos(i * 2.4 + 1); d = 1; } const step = Math.min((CombatAI.ELBOW - Math.min(d, CombatAI.ELBOW)) / 2 + 0.02, 0.9 * dt);
      for (const [q, s] of [[a, 1], [b, -1]] as const) { const nx = q.pos[0] + (x / d) * step * s, nz = q.pos[2] + (z / d) * step * s; if (ctx.walkable && !ctx.walkable(q.pos[0], q.pos[2], q.pos[0] + (x / d) * s * 0.35, q.pos[2] + (z / d) * s * 0.35, q.pos[1])) continue; q.pos[0] = nx; q.pos[2] = nz; }
    }
  }
  private clock = 0;
  /** whose turn it is to strike each of their targets, and when the next blow may fall */
  private turns = new Map<string, { id: string; next: number; swung: number; since: number }>();
  /** a fight has begun: nobody strikes in the first moment, and a new one's turn starts afresh */
  freshFight(wait: number) { this.turns.clear(); this.opening = this.clock + wait; this.began = this.clock; }
  private opening = 0; private began = -1e9;
  /** one of his own stands between him and what he aims at: he holds his fire (two stick-up men shot each other over Teddy) */
  private mateInLine(a: Agent, at: V3): boolean {
    const dx = at[0] - a.pos[0], dz = at[2] - a.pos[2], L = Math.hypot(dx, dz) || 1;
    for (const b of this.agents.values()) { if (b === a || !b.alive || b.squad !== a.squad || Math.abs(b.pos[1] - a.pos[1]) > 2) continue; const x = b.pos[0] - a.pos[0], z = b.pos[2] - a.pos[2], k = (x * dx + z * dz) / L; if (k > 0.2 && k < L + 1.5 && Math.abs(x * dz - z * dx) / L < 0.7) return true; }
    return false;
  }
  private meleeTurn(a: Agent, tgt: CombatTarget, d: number) {
    let t = this.turns.get(tgt.id); if (!t) this.turns.set(tgt.id, t = { id: a.id, next: Math.max(this.opening, this.clock + 0.35), swung: -1, since: this.clock });
    if (t.id === a.id) return t;
    // who has waited longest is next
    for (const b of this.agents.values()) if (b !== a && b.id !== t.id && b.squad === a.squad && b.alive && !b.knockedOut && !b.wounded && b.state === 'charge' && (b.swungAt ?? -1) < (a.swungAt ?? -1)) return t;
    const h = this.agents.get(t.id), far = h ? Math.hypot(h.pos[0] - tgt.pos[0], h.pos[2] - tgt.pos[2]) : 99;
    // he has had his blow and it is over, or he can't, or he has not got there in four seconds: the next one
    if (!h || !h.alive || h.knockedOut || h.wounded || h.state !== 'charge' || (t.swung >= t.since && this.clock - t.swung > 0.95) || (this.clock - t.since > 4 && far > 1.6 && d < far)) { t.id = a.id; t.since = this.clock; t.next = Math.max(t.next, this.clock + 0.25); }
    return t;
  }
  /** a round of the lesson; false: another of them has the player now, and he goes round them as in any fight */
  private rounds(a: Agent, L: Lesson, tgt: CombatTarget, dt: number, ctx: AiCtx): boolean {
    const f = ctx.melee.fighters.get(a.id); if (!f) return true;
    let turn = this.turns.get(tgt.id); const first = [...this.agents.values()].find((b) => b.lesson && b.squad === a.squad && b.alive && !b.knockedOut && !b.wounded);
    if (!turn) this.turns.set(tgt.id, turn = { id: a.id, next: 0, swung: -1, since: this.clock }); if (first) turn.id = first.id;
    if (first && first !== a) { f.blocking = false; return false; }
    const d = Math.hypot(tgt.pos[0] - a.pos[0], tgt.pos[2] - a.pos[2]), idle = f.state === 'idle' || (f.state === 'recover' && ctx.melee.canAct(f)); f.pos = a.pos;
    const was = L.phase, { swing } = L.step(dt, d < 1.35, idle); if (was !== L.phase && L.phase === 'swing') this.emit('lessonSwing', { id: a.id, n: L.swings });
    if (L.phase === 'back') { // both hands up, and out of reach
      f.blocking = f.state === 'idle' || f.state === 'recover'; f.blockStart = -1e9; this.face(a, tgt.pos, dt);
      if (d < 2.6 && f.state !== 'down' && f.state !== 'stagger') { const u = d || 1; this.moveTo(a, [tgt.pos[0] + ((a.pos[0] - tgt.pos[0]) / u) * 3, tgt.pos[2] + ((a.pos[2] - tgt.pos[2]) / u) * 3], 3.2, dt, ctx); } this.face(a, tgt.pos, dt); f.yaw = a.yaw; return true;
    }
    f.blocking = false; f.steady = L.phase === 'swing' && (!L.swung || f.state === 'windup' || f.state === 'active'); // (his one blow is not lost to a slap)
    if (d > 1.25 && f.state === 'idle') this.moveTo(a, [tgt.pos[0], tgt.pos[2]], d > 3.2 ? 4.4 : L.phase === 'swing' ? 2.8 : 1.4, dt, ctx); else this.face(a, tgt.pos, dt);
    f.yaw = a.yaw;
    if (swing) { a.swungAt = turn.swung = this.clock; ctx.melee.attack(a.id, L.swings % 2 ? 'light' : 'heavy'); this.emit('meleeStart', { id: a.id }); }
    return true;
  }
  private hostileTargets(a: Agent, ctx: AiCtx) { return ctx.targets.filter((t) => t.alive && (a.faction === 'muscle' ? t.team === 'enemy' : t.team === 'player')); }

  private allocateTokens(ctx: AiCtx) {
    const hostiles = [...this.agents.values()].filter((a) => a.alive && a.faction !== 'muscle' && a.target && a.gun && !['surrender', 'flee', 'down', 'retreat'].includes(a.state));
    const cap = hostiles.some((a) => a.level) ? Math.min(2, this.tokensBase) : Math.min(TOKENS_MAX, this.tokensBase + Math.floor(Math.max(0, hostiles.length - this.tokensBase) / 4)); // (a fight of the story: never more than two fire at once)
    // keep current holders unless they lost sight for a while; then best by visibility and distance
    const score = (a: Agent) => (a.token ? 2 : 0) + (a.unseenT < 0.5 ? 1.5 : 0) - Math.hypot(a.pos[0] - (a.lastKnown?.[0] ?? 0), a.pos[2] - (a.lastKnown?.[1] ?? 0)) * 0.03 + (a.t > 4 && a.token ? -2.5 : 0);
    hostiles.sort((x, y) => score(y) - score(x));
    hostiles.forEach((a, i) => { const had = a.token; a.token = i < cap; if (had && !a.token) a.t = 0; });
    for (const a of this.agents.values()) if (a.faction === 'muscle') a.token = true;
    void ctx;
  }

  private decide(a: Agent, ctx: AiCtx) {
    const st = a.state;
    if (st === 'dead' || st === 'surrender' || st === 'flee' || a.knockedOut || a.wounded) return;
    const hp = ctx.health.state(a.id);
    const hpFrac = hp ? hp.hp / hp.maxHp : 1;
    const legs = hp ? Math.max(hp.wear.leg_l, hp.wear.leg_r) : 0;
    // pick / refresh target
    const hs = this.hostileTargets(a, ctx);
    let tgt = hs.find((t) => t.id === a.target) ?? null;
    if (!tgt && hs.length) { tgt = nearestT(a, hs); a.target = tgt.id; }
    if (!tgt) { if (a.faction === 'muscle') this.setState(a, 'follow'); return; }
    const eye = a.stance === 'crouch' ? CROUCH_EYE : EYE;
    const chest: V3 = [tgt.pos[0], tgt.pos[1] + (tgt.stance === 'crouch' ? 0.75 : tgt.stance === 'down' ? 0.25 : 1.2), tgt.pos[2]];
    const sees = this.los(ctx, a.pos, st === 'inCover' && a.cover?.height === 'low' ? EYE : eye, chest);
    const dist = Math.hypot(tgt.pos[0] - a.pos[0], tgt.pos[2] - a.pos[2]);
    if (st === 'idle') {
      // unaware: needs to look the right way, close enough, long enough. Sneaking and darkness help; noise gives you away.
      const inFov = Math.abs(wrapAngle(Math.atan2(-(tgt.pos[0] - a.pos[0]), -(tgt.pos[2] - a.pos[2])) - a.yaw)) < IDLE_FOV / 2;
      const range = IDLE_SIGHT * (tgt.stance === 'crouch' ? 0.55 : 1) * (0.5 + 0.5 * (tgt.light ?? 1));
      if (sees && inFov && dist < range) a.suspicion += 0.25 * (1.6 - dist / range);
      else a.suspicion = Math.max(0, a.suspicion - 0.25 * 0.3);
      const heard = (tgt.noise ?? 0) > dist;
      if (a.suspicion >= 1 || heard || dist < 1.2) {
        a.lastKnown = [tgt.pos[0], tgt.pos[2]];
        this.setState(a, 'alert'); this.bark(a, a.faction === 'police' ? 'police' : 'spotted');
      }
      return;
    }
    if (sees) { a.lastKnown = [tgt.pos[0], tgt.pos[2]]; a.seeT += 0.25; a.unseenT = 0; }
    else { a.unseenT += 0.25; a.seeT = 0; }

    // --- a hold-up: the gun stays on you and nobody fires until it's broken. It comes before the morale gates: a man
    // with the drop on you doesn't wander off to cover because he's nervous (first-hour bot: the Corwin stick-up man
    // 'retreated' out of the open lobby door while still holding Teddy up, and was 39 m away when the bot reached the desk)
    if (a.holdUp && a.patience !== undefined && sees) { const was = a.patience; a.patience -= 0.25; const w = a.warnAt ?? PATIENCE_WARN; if (was > w && a.patience <= w) this.bark(a, 'charge', 0); if (a.patience <= 0) { a.holdUp = false; this.began = this.clock; } }
    if (a.holdUp) { a.firing = false; if (st !== 'alert') this.setState(a, 'alert'); return; }
    if (a.lesson) { a.firing = false; if (st !== 'charge') this.setState(a, 'charge'); return; } // (he neither runs nor shoots: he is there to be learned from)
    // --- morale gates (surrender / flee / retreat)
    const size = this.squadSize.get(a.squad) ?? 1;
    const alive = this.squadAlive.get(a.squad) ?? 1;
    const outnumbered = alive / size;
    const m = a.morale * (0.6 + 0.4 * outnumbered) * (0.5 + 0.5 * hpFrac);
    const F = FACTIONS[a.faction];
    // no fear without a reason: he is hurt, his partner is out of it, or he is shot at. By nerve alone the muggers of 42nd Street went behind a parked car and
    // back again for three minutes and never struck (playtest B24), and the stick-up man put his hands up after one slap
    const cause = hpFrac < 0.75 || alive < size || a.suppressed > 0.2 || legs >= 1;
    if (cause && a.faction !== 'muscle' && (m < 0.12 || (hpFrac < 0.18 && legs >= 1))) {
      if (dist < 18 && !a.noSurrender && this.rng.chance(F.surrenders)) { this.setState(a, 'surrender'); a.firing = false; this.bark(a, 'surrender', 99); ctx.cover.release(a.id); this.emit('surrendered', { id: a.id }); return; }
      this.setState(a, 'flee'); a.firing = false; this.bark(a, 'run', 99); ctx.cover.release(a.id); this.emit('fled', { id: a.id }); return;
    }
    if (cause && m < 0.3 && st !== 'retreat' && a.faction !== 'muscle') {
      // he has fallen back once and his nerve is no better: he runs, and is out of it. (From cover to cover, each further off, he led the player 140 m
      // through the streets and the fight had no end: M26 o8b.) The police only fall back.
      if (a.fellBack && a.faction !== 'police') { this.setState(a, 'flee'); a.firing = false; this.bark(a, 'run', 99); ctx.cover.release(a.id); this.emit('fled', { id: a.id }); return; }
      const c = ctx.cover.best(a.pos[0], a.pos[2], tgt.pos[0], tgt.pos[2], { who: a.id, prefer: 'away', maxDist: 22, minThreatDist: dist + 4, reachable: ctx.reachable && ((ax: number, az: number, bx: number, bz: number) => ctx.reachable!(ax, az, bx, bz, a.pos[1])) });
      if (c) { ctx.cover.claim(c, a.id); a.cover = c; a.goal = [c.x, c.z]; this.setState(a, 'retreat'); a.fellBack = true; this.bark(a, 'cease', 8); return; }
    }

    // --- melee: no gun, out of ammo, or they're right on top of you
    const gunUsable = !!a.gun && (a.gun.loaded > 0 || a.ammo > 0);
    if (!gunUsable || (dist < 2.6 && a.faction !== 'police')) {
      if (st !== 'charge' && st !== 'melee') { this.setState(a, 'charge'); this.bark(a, 'charge', 6); ctx.cover.release(a.id); a.cover = null; }
      return;
    }
    // reload in cover
    if (a.gun && a.gun.empty && a.ammo > 0 && !a.gun.reloading) { a.gun.startReload(a.ammo); this.bark(a, 'reloading', 4); a.firing = false; if (st === 'peek') this.setState(a, a.cover ? 'inCover' : 'alert'); }

    switch (st) {
      case 'alert': case 'advance': case 'follow': {
        const c = ctx.cover.best(a.pos[0], a.pos[2], tgt.pos[0], tgt.pos[2], { who: a.id, prefer: dist > 22 ? 'toward' : 'near', maxDist: 16, reachable: ctx.reachable && ((ax: number, az: number, bx: number, bz: number) => ctx.reachable!(ax, az, bx, bz, a.pos[1])) });
        if (c) { ctx.cover.claim(c, a.id); a.cover = c; a.goal = [c.x, c.z]; this.setState(a, 'moveToCover'); }
        // no cover in reach (an open avenue): a gunman with the token stands and shoots; the rest hold at arm's length
        // rather than walking into a fistfight with a gun in hand (measured: before this, nobody fired in the open)
        else if (sees && a.token && a.gun && dist <= a.gun.def.range * OPEN_FIRE_RANGE) { a.goal = null; this.setState(a, 'peek'); a.burst = a.gun.def.auto ? this.rng.int(3, 6) : this.rng.int(1, 3); }
        else if (sees && dist < HOLD_DIST) { a.goal = null; if (st !== 'alert') this.setState(a, 'alert'); }
        else if (st !== 'advance') { a.goal = a.lastKnown; this.setState(a, 'advance'); }
        break;
      }
      case 'moveToCover': if (a.t > 6) this.setState(a, 'alert'); break;
      case 'inCover': {
        if (a.cover && ctx.cover.protection(a.cover, tgt.pos[0], tgt.pos[2]) <= 0) { this.setState(a, 'alert'); break; } // flanked: move
        if (a.gun?.reloading) break;
        const [p0, p1] = F.peekTime;
        if (a.t > this.rng.range(p0, p1) * (1 + a.suppressed * 0.5)) {
          if (a.token && (sees || a.unseenT < 3)) { this.setState(a, 'peek'); a.burst = a.gun?.def.auto ? this.rng.int(3, 6) : this.rng.int(1, 3); }
          // pin a target that went to ground: rounds into their cover (thin car doors let some through)
          else if (a.lastKnown && a.unseenT < 25 && tgt.inCover && this.rng.chance(a.token ? 0.8 : 0.4)) { this.setState(a, 'suppress'); a.burst = a.gun?.def.auto ? 5 : 2; this.bark(a, a.token ? 'behind_cover' : 'cover_me', 7); }
          else if (!a.token && a.unseenT < 6 && this.rng.chance(0.45)) { this.setState(a, 'suppress'); a.burst = a.gun?.def.auto ? 5 : 2; this.bark(a, 'cover_me', 7); }
          else if (tgt.inCover && a.unseenT > 2.5 && this.squadFlankFree(a) && this.rng.chance(F.flanks)) {
            const from: [number, number] = [a.pos[0], a.pos[2]];
            const c = ctx.cover.best(a.pos[0], a.pos[2], tgt.pos[0], tgt.pos[2], { who: a.id, flankFrom: from, maxDist: 24, reachable: ctx.reachable && ((ax: number, az: number, bx: number, bz: number) => ctx.reachable!(ax, az, bx, bz, a.pos[1])) });
            if (c) { ctx.cover.claim(c, a.id); a.cover = c; a.goal = [c.x, c.z]; this.setState(a, 'flank'); this.bark(a, 'flanking', 6); }
          } else if (a.unseenT > 4) {
            // can't see them from here and they aren't pinned: work closer, cover to cover
            const c = ctx.cover.best(a.pos[0], a.pos[2], tgt.pos[0], tgt.pos[2], { who: a.id, prefer: 'toward', maxDist: 18 });
            if (c && c !== a.cover && Math.hypot(c.x - tgt.pos[0], c.z - tgt.pos[2]) < dist - 2) { ctx.cover.claim(c, a.id); a.cover = c; a.goal = [c.x, c.z]; this.setState(a, 'moveToCover'); }
            else { ctx.cover.release(a.id); a.cover = null; a.goal = a.lastKnown; this.setState(a, 'advance'); }
          } else a.t = 0;
        }
        break;
      }
      case 'peek': if (a.burst <= 0 || a.t > 2.5 || a.suppressed > 1.6) { a.firing = false; this.setState(a, a.cover ? 'inCover' : 'alert'); } break;
      case 'suppress': if (a.burst <= 0 || a.t > 2.5) { a.firing = false; this.setState(a, a.cover ? 'inCover' : 'alert'); } break;
      case 'flank': if (a.t > 9) this.setState(a, 'alert'); break;
      case 'retreat': if (a.t > 8) this.setState(a, 'inCover'); break;
      case 'charge': case 'melee': if (gunUsable && dist > 6) this.setState(a, 'alert'); break;
    }
  }
  private squadFlankFree(a: Agent) { for (const b of this.agents.values()) if (b !== a && b.squad === a.squad && b.state === 'flank') return false; return true; }

  private act(a: Agent, dt: number, ctx: AiCtx) {
    const tgt = ctx.targets.find((t) => t.id === a.target) ?? null;
    let speed = 0;
    const F = FACTIONS[a.faction];
    const legs = (() => { const s = ctx.health.state(a.id); return s ? Math.max(s.wear.leg_l, s.wear.leg_r) : 0; })();
    const legMul = 1 - 0.45 * clamp((legs - 0.2) / 0.8, 0, 1);
    a.firing = false;
    switch (a.state) {
      case 'moveToCover': case 'flank': case 'retreat': case 'advance': {
        speed = (a.state === 'advance' ? 3.2 : 4.6) * F.speed;
        a.stance = 'stand';
        if (a.goal && this.moveTo(a, a.goal, speed * legMul, dt, ctx)) { if (a.state !== 'advance') { a.stance = a.cover?.height === 'low' ? 'crouch' : 'stand'; this.setState(a, 'inCover'); } else this.setState(a, 'alert'); }
        break;
      }
      case 'inCover': a.stance = a.cover?.height === 'low' ? 'crouch' : 'stand'; if (tgt) this.face(a, tgt.pos, dt); break;
      case 'peek': case 'suppress': {
        a.stance = 'stand';
        if (!tgt || !a.gun) break;
        // edge-of-high-cover peek: step out sideways a little
        const aimAt: V3 = a.state === 'suppress' && a.lastKnown ? [a.lastKnown[0], tgt.pos[1] + 0.9, a.lastKnown[1]] : [tgt.pos[0], tgt.pos[1] + (tgt.stance === 'crouch' ? 0.75 : 1.15), tgt.pos[2]];
        this.face(a, aimAt, dt);
        if (a.flinch > 0 || a.gun.reloading) break;
        // rocked by a blow, on the floor or in a hold: no shot (the melee system owns those states)
        { const mf = ctx.melee.fighters.get(a.id); if (mf && (mf.state === 'stagger' || mf.state === 'down' || mf.state === 'grappled')) { a.firing = false; break; } }
        const eyeOk = a.state === 'suppress' || this.los(ctx, a.pos, EYE, aimAt);
        if (!eyeOk || this.mateInLine(a, aimAt)) break;
        if (a.gun.canFire) {
          a.track = Math.min(3, a.track + dt * 4);
          const dir = this.aimWithError(a, aimAt, tgt, a.state === 'suppress');
          const origin: V3 = [a.pos[0], a.pos[1] + 1.45, a.pos[2]];
          a.aimDir = dir; a.firing = true; a.burst--;
          this.emit('fire', { id: a.id, origin, dir, gun: a.gun });
        } else a.track = Math.min(3, a.track + dt);
        break;
      }
      case 'charge': {
        if (!tgt) break;
        a.stance = 'stand';
        if (a.lesson && this.rounds(a, a.lesson, tgt, dt, ctx)) break;
        const d = Math.hypot(tgt.pos[0] - a.pos[0], tgt.pos[2] - a.pos[2]), turn = this.meleeTurn(a, tgt, d);
        if (turn.id !== a.id && d < 4.5) { // not his turn: he keeps out of reach and goes round, towards the side where there is room
          this.face(a, tgt.pos, dt); const k = Math.atan2(a.pos[0] - tgt.pos[0], a.pos[2] - tgt.pos[2]) + (a.round ??= this.rng.next() < 0.5 ? -1 : 1) * 0.45, q: [number, number] = [tgt.pos[0] + Math.sin(k) * 2.5, tgt.pos[2] + Math.cos(k) * 2.5];
          if (!this.moveTo(a, q, d < 1.9 ? 2.2 : 0.9, dt, ctx) && Math.hypot(a.vel[0], a.vel[1]) < 0.05) a.round = -a.round; break;
        }
        if (d > 1.3) this.moveTo(a, [tgt.pos[0], tgt.pos[2]], (d < 3.2 ? 2.6 : 5.2) * F.speed * legMul, dt, ctx); // (the last steps at a walk)
        else { this.face(a, tgt.pos, dt); const f = ctx.melee.fighters.get(a.id); if (f) { f.pos = a.pos; f.yaw = a.yaw; if (turn.next <= this.clock && ctx.melee.canAct(f)) { const [lo, hi] = FIGHT[a.level ?? 'normal'].pause, roll = this.rng.next(); turn.next = this.clock + lo + this.rng.next() * (hi - lo); turn.swung = a.swungAt = this.clock; ctx.melee.attack(a.id, roll < 0.6 ? 'light' : roll < 0.8 ? 'heavy' : roll < 0.92 ? 'kick' : 'grapple'); this.emit('meleeStart', { id: a.id }); } } }
        break;
      }
      case 'flee': {
        // in a dead end: two seconds without getting anywhere, with whoever he runs from close by, and he gives up (the stick-up man jogged in the corner by the mailboxes)
        const box = (a.fleeBox ??= { t: 0, x: a.pos[0], z: a.pos[2] }); if ((box.t += dt) >= 2) { const near = ctx.targets.some((t) => t.team === 'player' && Math.hypot(t.pos[0] - a.pos[0], t.pos[2] - a.pos[2]) < 20); if (near && Math.hypot(a.pos[0] - box.x, a.pos[2] - box.z) < 1.2) { this.setState(a, 'surrender'); a.gaveUpFor = 2; a.gun = null; a.firing = false; a.vel = [0, 0]; this.emit('surrendered', { id: a.id }); break; } a.fleeBox = { t: 0, x: a.pos[0], z: a.pos[2] }; }
        const from = tgt ?? ctx.targets.find((t) => t.team === 'player'); a.vel = [0, 0]; // (nobody after him any more: he does not run on the spot)
        if (from) { const dx = a.pos[0] - from.pos[0], dz = a.pos[2] - from.pos[2], L = Math.hypot(dx, dz) || 1; if (tgt || L < 30) this.moveTo(a, [a.pos[0] + (dx / L) * 10, a.pos[2] + (dz / L) * 10], 5.5 * legMul, dt, ctx); }
        break;
      }
      case 'surrender': {
        // hands up, a step or two back from whoever beat him, then down on the floor till it is over (he stood a foot from Teddy to the end of M1)
        a.gaveUpFor = (a.gaveUpFor ?? 0) + dt; a.stance = a.gaveUpFor > 3.5 ? 'crouch' : 'stand'; a.vel = [0, 0];
        const by = ctx.targets.find((t) => t.team === 'player'); if (!by || a.gaveUpFor > 3.5) break;
        const dx = a.pos[0] - by.pos[0], dz = a.pos[2] - by.pos[2], L = Math.hypot(dx, dz); if (L < 1.7) this.moveTo(a, L > 0.05 ? [a.pos[0] + (dx / L) * 2, a.pos[2] + (dz / L) * 2] : [a.pos[0] + 2, a.pos[2]], 0.9, dt, ctx); this.face(a, by.pos, dt);
        break;
      }
      case 'down': {
        // wounded: crawl away from whoever shot them, slowly, pleading now and then (knocked-out ones lie still)
        if (!a.wounded || a.spared) break;
        a.stance = 'down';
        if (tgt) { const dx = a.pos[0] - tgt.pos[0], dz = a.pos[2] - tgt.pos[2], L = Math.hypot(dx, dz) || 1; this.moveTo(a, [a.pos[0] + (dx / L) * 4, a.pos[2] + (dz / L) * 4], CRAWL_SPEED, dt, ctx); }
        this.bark(a, 'plead', 6);
        break;
      }
      case 'follow': {
        const leader = ctx.targets.find((t) => t.team === 'player');
        if (leader && Math.hypot(leader.pos[0] - a.pos[0], leader.pos[2] - a.pos[2]) > 3.5) this.moveTo(a, [leader.pos[0] + 1.5, leader.pos[2] + 1.5], 4.5, dt, ctx);
        break;
      }
      case 'alert': if (tgt) this.face(a, tgt.pos, dt); break;
    }
    const mf = ctx.melee.fighters.get(a.id); if (mf) { mf.pos = a.pos; mf.yaw = a.yaw; }
  }

  /** Aim error: wide on first sight, tightens with tracking; worse at range, vs. movers, when suppressed. */
  private aimWithError(a: Agent, at: V3, tgt: CombatTarget, suppress: boolean): V3 {
    const F = FACTIONS[a.faction];
    const d = Math.hypot(at[0] - a.pos[0], at[2] - a.pos[2]);
    const mv = Math.hypot(tgt.vel[0], tgt.vel[1]);
    let r = suppress ? 1.4 : 0.45 * F.accuracy * (1 + d / 18) * (1 + mv / 3) * Math.max(0.35, 1 - a.track / 2.6) * (1 + a.suppressed * 0.35);
    // the first shots of a story fight crack past him: time to get behind something
    const wild = a.level && tgt.team === 'player' ? FIGHT[a.level].wild : 0, open = this.clock - this.began; if (wild && open < wild) r += (1 - open / wild) * 2.2;
    const ex = this.rng.gauss() * r, ey = this.rng.gauss() * r * 0.6, ez = this.rng.gauss() * r;
    const o: V3 = [a.pos[0], a.pos[1] + 1.45, a.pos[2]];
    const dx = at[0] + ex - o[0], dy = at[1] + ey - o[1], dz = at[2] + ez - o[2], L = Math.hypot(dx, dy, dz) || 1;
    return [dx / L, dy / L, dz / L];
  }

  private face(a: Agent, p: V3, dt: number) {
    const want = Math.atan2(-(p[0] - a.pos[0]), -(p[2] - a.pos[2]));
    a.yaw += wrapAngle(want - a.yaw) * Math.min(1, dt * 10);
  }

  /** Steering with simple probe-based avoidance; returns true on arrival. */
  private moveTo(a: Agent, goal: [number, number], speed: number, dt: number, ctx: AiCtx): boolean {
    const dx = goal[0] - a.pos[0], dz = goal[1] - a.pos[2], d = Math.hypot(dx, dz);
    if (d < 0.4) { a.vel = [0, 0]; return true; }
    let dirx = dx / d, dirz = dz / d;
    if (ctx.walkable) {
      const probe = Math.min(d, 1.4);
      if (!ctx.walkable(a.pos[0], a.pos[2], a.pos[0] + dirx * probe, a.pos[2] + dirz * probe, a.pos[1])) {
        let found = false;
        for (const off of [0.6, -0.6, 1.2, -1.2, 1.8, -1.8]) {
          const c = Math.cos(off), s = Math.sin(off), nx = dirx * c - dirz * s, nz = dirx * s + dirz * c;
          if (ctx.walkable(a.pos[0], a.pos[2], a.pos[0] + nx * probe, a.pos[2] + nz * probe, a.pos[1])) { dirx = nx; dirz = nz; found = true; break; }
        }
        // walled in every way he could turn: stand (never through the wall; first-hour bot: the stick-up man fled
        // through the Corwin lobby's wall onto Broadway)
        if (!found) { a.vel = [0, 0]; return false; }
      }
    }
    // separation from squadmates
    const ownX = dirx, ownZ = dirz;
    for (const b of this.agents.values()) {
      if (b === a || !b.alive) continue;
      const sx = a.pos[0] - b.pos[0], sz = a.pos[2] - b.pos[2], sd = Math.hypot(sx, sz);
      if (sd < 0.9 && sd > 1e-3) { dirx += (sx / sd) * 0.5; dirz += (sz / sd) * 0.5; }
    }
    const step = Math.min(d, speed * dt), floor = (x: number, z: number) => {
      // the floor under him, not the street: a downward ray from his hip finds a hotel floor 46 m up (first-hour bot:
      // M2's movers on the Corwin's 11th floor were snapped to street level, 45 m below Teddy, and every swing missed);
      // with nothing close below, the street ground if it's near, else he keeps his height
      const down = ctx.world.ray([x, a.pos[1] + 1.0, z], [0, -1, 0], 2.5), g = ctx.world.ground(x, z);
      return down ? a.pos[1] + 1.0 - down.t : Math.abs(g - a.pos[1]) < 1.5 ? g : a.pos[1];
    };
    // the way he makes for his mate's sake, else the straight one; never up onto a counter: one of Villalba's drivers fought on Augie's, 0.7 m over Nick (M24 o5b)
    for (const [ux, uz] of [[dirx, dirz], [ownX, ownZ]]) {
      const L = Math.hypot(ux, uz) || 1, x = a.pos[0] + (ux / L) * step, z = a.pos[2] + (uz / L) * step, y = floor(x, z); if (y - a.pos[1] > STEP_UP) continue;
      a.vel = [(ux / L) * speed, (uz / L) * speed]; a.pos[0] = x; a.pos[1] = y; a.pos[2] = z; dirx = ux; dirz = uz;
      a.yaw += wrapAngle(Math.atan2(-dirx, -dirz) - a.yaw) * Math.min(1, dt * 8); return false;
    }
    a.vel = [0, 0];
    const want = Math.atan2(-dirx, -dirz);
    a.yaw += wrapAngle(want - a.yaw) * Math.min(1, dt * 8);
    return false;
  }
}
function nearestT(a: Agent, ts: CombatTarget[]) { return ts.reduce((p, c) => (Math.hypot(c.pos[0] - a.pos[0], c.pos[2] - a.pos[2]) < Math.hypot(p.pos[0] - a.pos[0], p.pos[2] - a.pos[2]) ? c : p)); }
const now = () => (globalThis.performance ? globalThis.performance.now() : Date.now());
