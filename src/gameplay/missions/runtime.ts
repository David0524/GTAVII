/**
 * Pure helpers for the side-mission runtime (the engine's MissionRuntime calls them; SIDE_AUDIT's "choice-gated
 * side objectives" and "dialogue rotation per weekly visit", routed here by oversight 2026-12-02).
 */
export type When =
  | { choice: string }          // "dlg.side_permit_fight_1/l_permit": that line was picked in that dialogue
  | { flag: string } | { notFlag: string }
  | { any: When[] } | { all: When[] };
export interface RuntimeCtx { flags: ReadonlySet<string> | readonly string[]; choices: ReadonlyMap<string, string> | Readonly<Record<string, string>> }

/** Should this objective run? No `when` means always. */
export function objectiveActive(obj: { when?: When | null; [k: string]: unknown }, ctx: RuntimeCtx): boolean {
  return !obj.when || test(obj.when, ctx);
}
function test(w: When, ctx: RuntimeCtx): boolean {
  const flags = ctx.flags instanceof Set ? ctx.flags : new Set(ctx.flags as readonly string[]);
  const choice = (d: string) => (ctx.choices instanceof Map ? ctx.choices.get(d) : (ctx.choices as Record<string, string>)[d]);
  if ('choice' in w) { const [d, line] = w.choice.split('/'); return choice(d) === line; }
  if ('flag' in w) return flags.has(w.flag);
  if ('notFlag' in w) return !flags.has(w.notFlag);
  if ('any' in w) return w.any.some((x) => test(x, ctx));
  return w.all.every((x) => test(x, ctx));
}

/**
 * A weekly rotation: visit 0 gets pool[0], visit 1 pool[1], ... then the last entry for good (`repeat` true from
 * then on, so the runtime plays only its repeat line, e.g. Sully's tip). `visit` is how many visits came before.
 */
export function rotate<T>(pool: readonly T[], visit: number): { item: T; index: number; repeat: boolean } | null {
  if (!pool.length) return null;
  const index = Math.min(Math.max(0, Math.floor(visit)), pool.length - 1);
  return { item: pool[index], index, repeat: visit >= pool.length };
}

/**
 * Mid-objective checkpoints (the mission audit, 2026-12-02: 17/32 missions replayed > 2 min after a fail, nearly
 * all inside one long tail, chase, escort or getaway). Every AUTO_CHECKPOINT.everySec of such an objective, when it's
 * safe (the target in reach, the player not badly hurt), the runtime saves where things stand: the player, the
 * target, the heat, the elapsed time and the party state (the caller's snapshot, e.g. gameplay's serialize()).
 * A retry resumes there. `seenDialogue` lets a retry skip lines already heard (GTA V's retry). Pure and serialisable.
 */
export const AUTO_CHECKPOINT = { everySec: 90, minHp: 0.3, reachFrac: 0.8 } as const;
export interface ObjectiveLike { id: string; type: string; getaway?: unknown; keepWithinM?: number; breakDistanceM?: number; catchDistanceM?: number;
  /** narrative's scripted mid-checkpoint: saved once at this fraction of the objective (route distance, targets down, time survived) */
  midCheckpoint?: { atProgress?: number; at?: string }; [k: string]: unknown }
export interface CheckpointPose {
  player: { x: number; z: number; yaw?: number; vehicle?: string | null };
  target?: { id: string; x: number; z: number; yaw?: number; speed?: number } | null;
  heat: number;
  /** player health 0..1 (no save when badly hurt: resuming half-dead isn't a checkpoint) */
  hpFrac?: number;
  /** the target's distance (m), checked against the objective's keepWithinM (no save while you're losing him) */
  targetDist?: number;
}
export interface MidCheckpoint extends CheckpointPose { objective: string; elapsed: number; party: unknown; /** narrative's restore place, when its midCheckpoint names one */ place?: string }

/** Which objectives get automatic mid-checkpoints: tails, chases, escorts and getaways. */
export function autoCheckpointable(o: ObjectiveLike) { return o.type === 'follow' || o.type === 'chase' || o.type === 'escort' || o.type === 'evade' || ((o.type === 'deliver' || o.type === 'goto') && !!o.getaway); }
/** Is this a safe moment to save? (pure: the caller supplies the pose) */
export function safeToSave(o: ObjectiveLike, pose: CheckpointPose) {
  if ((pose.hpFrac ?? 1) < AUTO_CHECKPOINT.minHp) return false;
  const limit = o.keepWithinM ?? (o.type === 'follow' || o.type === 'escort' ? 60 : undefined);
  if (limit && pose.targetDist !== undefined && pose.targetDist > limit * AUTO_CHECKPOINT.reachFrac) return false;
  return true;
}

export class RetryState {
  mid: MidCheckpoint | null = null;
  readonly seen = new Set<string>();
  retrying = false;
  private objective: string | null = null;
  private lastAt = 0;
  /** an objective starts (or a scripted checkpoint is reached): the clock for mid-checkpoints restarts */
  private scripted = false;
  begin(objective: string) { if (this.objective !== objective) { this.objective = objective; this.lastAt = 0; this.scripted = !!this.mid && this.mid.objective === objective; if (this.mid && this.mid.objective !== objective) this.mid = null; } }
  /**
   * Call every frame (or second) during an objective with its elapsed seconds. Returns the new checkpoint when one is
   * saved. `party` is called only then (it may be expensive: gameplay's serialize()).
   */
  autoCheckpoint(o: ObjectiveLike, elapsed: number, pose: () => CheckpointPose, party: () => unknown = () => null, progress?: number): MidCheckpoint | null {
    this.begin(o.id);
    // narrative's scripted mid-checkpoint wins where both exist: saved once, at its fraction of the way through
    if (o.midCheckpoint) {
      if (this.scripted || progress === undefined || progress < (o.midCheckpoint.atProgress ?? 0.5)) return null;
      const p = pose(); if (!safeToSave(o, p)) return null;
      this.scripted = true; this.lastAt = elapsed;
      this.mid = { ...JSON.parse(JSON.stringify(p)), objective: o.id, elapsed, party: JSON.parse(JSON.stringify(party() ?? null)), ...(o.midCheckpoint.at ? { place: o.midCheckpoint.at } : {}) };
      return this.mid;
    }
    if (!autoCheckpointable(o) || elapsed - this.lastAt < AUTO_CHECKPOINT.everySec) return null;
    const p = pose();
    if (!safeToSave(o, p)) return null; // try again next tick
    this.lastAt = elapsed;
    this.mid = { ...JSON.parse(JSON.stringify(p)), objective: o.id, elapsed, party: JSON.parse(JSON.stringify(party() ?? null)) };
    return this.mid;
  }
  /** A fail: resume from the mid-checkpoint if this objective has one (null = the scripted checkpoint). */
  retry(): MidCheckpoint | null { this.retrying = true; if (this.mid) this.lastAt = this.mid.elapsed; return this.mid; }
  /** a line was heard (dialogue ids or line ids) */
  heard(id: string) { this.seen.add(id); }
  /** On a retry, skip lines already heard. */
  skip(id: string) { return this.retrying && this.seen.has(id); }
  /** the mission passed or was abandoned */
  clear() { this.mid = null; this.seen.clear(); this.retrying = false; this.objective = null; this.lastAt = 0; }
  serialize() { return { mid: this.mid, seen: [...this.seen], retrying: this.retrying, objective: this.objective, lastAt: this.lastAt }; }
  restore(d: Partial<ReturnType<RetryState['serialize']>> | undefined) { if (!d) return; this.mid = d.mid ?? null; this.seen.clear(); for (const s of d.seen ?? []) this.seen.add(s); this.retrying = !!d.retrying; this.objective = d.objective ?? null; this.lastAt = d.lastAt ?? 0; }
}

/**
 * A chase's state each tick (narrative's keys, 2026-12-02). Normal chase: within `catchDistanceM` you've got him;
 * past `loseDistanceM` he's gone (target_lost). Inverted (`invert`: shake a tail): out of their sight beyond
 * `breakDistanceM` you've lost them; within `caughtDistanceM` for CHASE.caughtSec they've boxed you in (caught).
 * A race (`race`) isn't decided here: the race system says who arrived first.
 */
export const CHASE = { caughtSec: 3, loseDefaultM: 150 } as const;
export function chaseOutcome(o: ObjectiveLike & { invert?: boolean; loseDistanceM?: number; caughtDistanceM?: number; race?: unknown },
  s: { dist: number; visible: boolean; closeFor: number }): 'caught_him' | 'lost_him' | 'shook_them' | 'caught' | null {
  if (o.race) return null;
  if (o.invert) {
    if (o.caughtDistanceM !== undefined && s.dist <= o.caughtDistanceM && s.closeFor >= CHASE.caughtSec) return 'caught';
    if (s.dist >= (o.breakDistanceM ?? 120) && !s.visible) return 'shook_them';
    return null;
  }
  if (o.catchDistanceM !== undefined && s.dist <= o.catchDistanceM) return 'caught_him';
  if (s.dist >= (o.loseDistanceM ?? CHASE.loseDefaultM)) return 'lost_him';
  return null;
}
