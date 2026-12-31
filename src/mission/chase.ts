/**
 * Chases, tails, escapes and races (objective types chase, follow, evade): who has to be on the street for one, where he
 * starts and heads, and how it ends. The sim moves him and measures (sim.startAgent); this decides. Pure.
 */
import { chaseOutcome } from '../gameplay/missions/runtime';

export type Pt = { x: number; z: number };
/** catch: get hold of him. tail: stay with him, unseen where content says so. shake: get away from him. race: be there first. */
export type ChaseKind = 'catch' | 'tail' | 'shake' | 'race';
export interface AgentSpec { who: string; role: 'quarry' | 'tail' | 'pursuer' | 'driver'; body: 'foot' | 'car'; x: number; z: number; route?: Pt[]; /** m/s at a run (else the sim's own) */ speed?: number; /** closer than this he grows suspicious (0: he does not mind) */ noticeM?: number; /** he drives to win, not carefully */ race?: boolean; /** he drives with the player: slows down when that one is farther off (m) */ waits?: number; /** how good he is (sim 23703d97): easy in the first act */ level?: 'easy' | 'normal' | 'hard' }
export interface AgentState { x: number; z: number; distance: number; visible: boolean; unseenS: number; closeS: number; notice: number; state: string; /** the player has brought him down; undefined: nobody here can be tackled */ tackled?: boolean }
export interface ChaseObjective {
  type: string; to?: string; target?: string; from?: string | string[]; radius?: number; seconds?: number; vehicleAllowed?: boolean; invert?: boolean;
  catchDistanceM?: number; loseDistanceM?: number; keepWithinM?: number; breakDistanceM?: number; caughtDistanceM?: number; avoidSpottedM?: number;
  /** how it ends: 'tackle' (he must be brought down); else getting within reach is enough */ finish?: string;
  safeZones?: string[]; midCheckpoint?: { at?: string; [k: string]: unknown }; race?: { to?: string; onLose?: { setFlags?: string[] }; [k: string]: unknown };
}
export interface Chase { kind: ChaseKind; spec: AgentSpec; dest: Pt | null; safe: Pt[]; /** refuges he stood at when it began, until he has been away from them */ shut?: Pt[]; /** the one who is to shake them off: where he stood when, until he moves on */ me?: Pt & { t: number }; /** a tail: where he last moved, and when; and since when he has been where he was going */ last?: Pt & { t: number }; thereT?: number; /** a tail: he has been close behind him */ had?: boolean }

/** how far off he starts (m), by kind: far enough not to be caught at once, near enough to be seen */
// shake: 28 was six seconds to look round and set off, and M9 was lost twice on it. He runs 5.4 m/s and the player 6; from 18 m he had one who read "Lose him" first after six seconds (M5 o8, mission play)
const START = { catch: 12, tail: 18, shake: 36, shakeCar: 45, race: 12 } as const;
/** An escape on foot, how fast he runs by the job's difficulty (m/s). The player does 6 for the 5 to 9 s his wind lasts and 3.4 after that; one who ran
 *  5.4 without ever tiring had everybody within twenty seconds (tools/gameplay/escapeProbe.ts); 4.6 had one who weaves between parked cars (M5 run 9) */
export const ESCAPE_RUN: Record<'easy' | 'normal' | 'hard', number> = { easy: 4.1, normal: 4.4, hard: 4.9 };
/** a safe place this near at the start is shut to him, until he has got this far from it */
const SHUT_M = 35, REOPEN_M = 60;
/** an escape on foot: this near for CHASE.caughtSec and they have him */
const GRABBED_M = 2.5;
/** a tail: this much past `keepWithinM`, or out of sight beyond it for this long, and he is lost */
const TAIL_SLACK = 1.6, TAIL_UNSEEN_S = 10;
/** ... and one not yet caught up with: this many times `keepWithinM` when he waits, half of it when he walks on */
const LEFT = 4;
/** a tail content gives no end to: this long on his heels will do */
const TAIL_S = 75;
/** a tail ends where he was going (14 m round it), once he has stood still this long in plain sight, or is this near. It does not hang on either: a car that
 *  rolls about on the spot has stopped by `rollS`, and one kept in sight by nobody's fault (a truck between them) is there after `hiddenS` */
const TAIL_END = { stillS: 1.5, nearM: 12, rollS: 12, hiddenS: 25 } as const;

/** to be boxed in: this near to them (m), in their sight, and no further than moveM from where he was s seconds ago; a car sees him from farther off, and its men need `carS` to walk over */
const BOXED = { m: 14, s: 8, moveM: 3, carS: 20 } as const;

/** `after`: where the job goes next; `minds`: being noticed matters here. Null: nobody who could be on the street (a hat, a pigeon). */
export function planChase(o: ChaseObjective, at: Pt, where: (ref?: string) => Pt | null, after: Pt | null, minds: boolean, /** the walking way from him to there */ way?: (to: Pt) => readonly Pt[] | null): Chase | null {
  const from = Array.isArray(o.from) ? o.from[0] : o.from, kind: ChaseKind = o.race ? 'race' : o.type === 'evade' || o.invert ? 'shake' : o.type === 'follow' ? 'tail' : 'catch';
  const who = o.target ?? from ?? (kind === 'shake' ? 'npc.plainclothes' : undefined); if (!who || !/^(char|npc|vehicle_role)\./.test(who) || /pigeon/.test(who)) return null;
  const mid = where(o.midCheckpoint?.at), dest = where(o.race?.to ?? o.to) ?? (kind === 'tail' ? after : null), route = [mid, dest].filter((p): p is Pt => !!p);
  const car = kind === 'race' || who.startsWith('vehicle_role.') || (kind === 'shake' && !!o.vehicleAllowed);
  // he starts on the side he is heading for (a pursuer: on the side the player is coming from)
  const open = kind === 'shake' ? (o.safeZones ?? []).map((r) => where(r)).find((q): q is Pt => !!q && Math.hypot(q.x - at.x, q.z - at.z) > SHUT_M) : undefined; // never between him and the refuge he is to run to
  // behind him on the way he is shown, not on the straight line through the houses (M11: Lonnie came out of the side street she had to run past; M5: 'behind him' was the
  // corner his way led round, and the faster he ran the sooner they met). No way known: the corner content names, unless he stands at it
  const lead = kind !== 'shake' ? undefined : along(open ? way?.(open) : null, at, 30) ?? (mid && Math.hypot(mid.x - at.x, mid.z - at.z) > 15 ? mid : undefined);
  const to = lead ?? open ?? route[0] ?? after, L = to ? Math.hypot(to.x - at.x, to.z - at.z) : 0, dir = to && L > 1 ? { x: (to.x - at.x) / L, z: (to.z - at.z) / L } : { x: 0, z: 1 };
  const off = kind === 'shake' ? -(car ? START.shakeCar : START.shake) : START[kind];
  return { kind, dest, safe: (o.safeZones ?? []).map((r) => where(r)).filter((p): p is Pt => !!p),
    spec: { who, ...(kind === 'race' ? { race: true } : {}), body: car ? 'car' : 'foot', role: kind === 'catch' ? 'quarry' : kind === 'shake' ? 'pursuer' : car ? 'driver' : 'tail', x: at.x + dir.x * off, z: at.z + dir.z * off, ...(route.length && kind !== 'shake' ? { route } : {}), ...(kind === 'tail' && car ? { waits: (o.keepWithinM ?? 60) * 0.5 } : {}), ...(kind === 'tail' && !car ? { noticeM: minds ? o.avoidSpottedM ?? 9 : 0 } : {}) } };
}

/** where a way first gets `m` metres from here (as the crow flies: its first steps may go back to the corner he has just passed) */
const along = (pts: readonly Pt[] | null | undefined, at: Pt, m: number): Pt | undefined => {
  let a = at; for (const b of pts ?? []) { const n = Math.ceil(Math.hypot(b.x - a.x, b.z - a.z) / 2); for (let i = 1; i <= n; i++) { const q = { x: a.x + (b.x - a.x) * i / n, z: a.z + (b.z - a.z) * i / n }; if (Math.hypot(q.x - at.x, q.z - at.z) >= m) return q; } a = b; }
  return undefined;
};
/** the refuge to mark: the first that is open to him */
export const refuge = (c: Chase): Pt | undefined => c.safe.find((p) => !c.shut?.includes(p)) ?? c.safe[0];
export type ChaseEnd = 'done' | 'lost' | 'caught' | 'spotted' | 'rivalFirst' | null;
/** How it stands. `t`: seconds since he appeared. rivalFirst: the race is lost, not the job. */
export function judgeChase(c: Chase, o: ChaseObjective, s: AgentState, player: Pt, t: number, minds: boolean): ChaseEnd {
  const near = (p: Pt, r: number) => Math.hypot(p.x - player.x, p.z - player.z) < r;
  if (c.kind === 'race') return c.dest && near(c.dest, o.radius ?? 20) ? 'done' : s.state === 'arrived' ? 'rivalFirst' : null;
  if (c.kind === 'catch') { const r = chaseOutcome({ ...o, type: 'chase', invert: false, catchDistanceM: o.catchDistanceM ?? 3 } as never, { dist: s.distance, visible: s.visible, closeFor: s.closeS }); const down = o.finish === 'tackle' && s.tackled !== undefined ? s.tackled : r === 'caught_him'; return down || s.tackled ? 'done' : r === 'lost_him' ? 'lost' : null; }
  if (c.kind === 'shake') {
    // where he already stood when it began is no refuge until he has been away from it: M5's escape was won the second it began, at the hotel's own door
    c.shut ??= c.safe.filter((p) => near(p, SHUT_M)); c.shut = c.shut.filter((p) => near(p, REOPEN_M));
    if (s.state === 'lost' || (o.seconds && t >= o.seconds) || (c.safe.some((p) => near(p, 14) && !c.shut!.includes(p)) && s.distance > GRABBED_M)) return 'done';
    // boxed in: he stands about with them in sight and close by. A car at the kerb never comes nearer than eight or ten metres to a man on the sidewalk (M20: four
    // minutes beside Wurtz's sedan and nothing came of it)
    if (!c.me || Math.hypot(c.me.x - player.x, c.me.z - player.z) > BOXED.moveM) c.me = { x: player.x, z: player.z, t };
    if (s.visible && t - c.me.t >= (s.distance <= BOXED.m ? BOXED.s : c.spec.body === 'car' ? BOXED.carS : Infinity)) return 'caught';
    const r = chaseOutcome({ ...o, type: 'chase', invert: true, caughtDistanceM: o.caughtDistanceM ?? GRABBED_M } as never, { dist: s.distance, visible: s.visible, closeFor: s.closeS });
    return r === 'shook_them' ? 'done' : r === 'caught' ? 'caught' : null;
  }
  const keep = o.keepWithinM ?? 60;
  if (minds && (s.state === 'made' || s.notice >= 1)) return 'spotted';
  // a driver who waits for him (M15's ice truck) set off from wherever it stood, his own car a block away and a one-way street between them: until he has
  // been behind him once he is not lost, only left; the same for a man on foot, who starts 18 m ahead (after Continue the player may stand anywhere)
  if (!c.had) { if (s.distance <= (c.spec.waits ? c.spec.waits * 1.2 : keep * 0.6)) c.had = true; else return s.distance > keep * (c.spec.waits ? LEFT : LEFT / 2) ? 'lost' : null; }
  // he leads, and the other comes after him as fast as the traffic lets him: that is not losing him
  const led = !!c.spec.waits && !!c.dest && Math.hypot(c.dest.x - player.x, c.dest.z - player.z) < Math.hypot(c.dest.x - s.x, c.dest.z - s.z) - 8; if (led && s.distance <= keep * LEFT * 2) { c.last = { x: s.x, z: s.z, t }; return null; }
  // one who waits for him is not lost by a one-way block round which his way leads (M15 after Continue: 160 m in his car to come behind the truck, and "You lost them")
  if (c.spec.waits ? s.distance > keep * 2.5 : s.distance > keep * TAIL_SLACK || (s.distance > keep && s.unseenS > TAIL_UNSEEN_S)) return 'lost';
  if (!c.last || Math.hypot(c.last.x - s.x, c.last.z - s.z) > 0.6) c.last = { x: s.x, z: s.z, t };
  if (s.state === 'arrived' || (c.dest && Math.hypot(c.dest.x - s.x, c.dest.z - s.z) < 14)) c.thereT ??= t;
  if (s.distance > keep) return null;
  if (c.thereT !== undefined) { const been = t - c.thereT, stopped = s.state === 'arrived' || t - c.last.t >= TAIL_END.stillS || been >= TAIL_END.rollS; if (stopped && (s.visible || s.distance <= TAIL_END.nearM || been >= TAIL_END.hiddenS)) return 'done'; }
  return !c.spec.route && t >= TAIL_S ? 'done' : null;
}

/** Men who wait for him at the very corner he arrives at stood in him, irons in their hands: 84 of health in five seconds (M10, Sixth & 38th). They come from
 *  `OFF_HIM` m away: the other side of the corner, on the sidewalk where there is one at that distance. */
export function offHim(p: { x: number; z: number }, at: { x: number; z: number }, sidewalk?: (x: number, z: number) => { x: number; z: number } | null): { x: number; z: number } {
  const far = (q: { x: number; z: number }) => Math.hypot(q.x - p.x, q.z - p.z); if (far(at) >= OFF_HIM) return at;
  const a0 = far(at) > 0.5 ? Math.atan2(at.x - p.x, at.z - p.z) : 0; let best: { x: number; z: number } | null = null, off = Infinity;
  for (let k = 0; k < 12; k++) { const a = a0 + (k % 2 ? -1 : 1) * Math.ceil(k / 2) * Math.PI / 6, q = { x: p.x + Math.sin(a) * (OFF_HIM + 1.5), z: p.z + Math.cos(a) * (OFF_HIM + 1.5) }, w = sidewalk?.(q.x, q.z); if (w && far(w) >= OFF_HIM && far(w) < OFF_HIM * 2) { const c = far(w) + k * 0.3; if (c < off) { off = c; best = w; } } }
  return best ?? { x: p.x + Math.sin(a0) * OFF_HIM, z: p.z + Math.cos(a0) * OFF_HIM };
}
const OFF_HIM = 8;

/** one point of a way over the roofs that is built: where it begins and where it leaves him */
export interface Hop { a: readonly number[]; b: readonly number[]; /** 'roof_gap': a leap, over only once he is down on the other side */ kind?: string }
/** What of content's `traversal` has to be passed to be over the roofs: up, across and in. The cans and the tank on the way are there for the taking. */
export const OVER_ROOFS = /^(drop_ladder|fire_escape|roof_jump|hang_drop)$/;
/** the escape over the roofs: which mark is next (its height too), and how many he has passed. Later ones count at once: who finds another way across has been across */
export function roofWay(hops: readonly Hop[], n: number, p: { x: number; y: number; z: number }): { n: number; next: { x: number; y: number; z: number } | null } {
  const at = (q: readonly number[]) => Math.hypot(q[0] - p.x, q[2] - p.z) < 2.6 && Math.abs(q[1] - p.y) < 1.6;
  // (in the air over the shaft he is near the far mark as well: who fell began again on the other side)
  const over = (g: Hop) => { const dx = g.b[0] - g.a[0], dz = g.b[2] - g.a[2], L = Math.hypot(dx, dz) || 1; return p.y > g.b[1] - 0.3 && ((p.x - g.a[0]) * dx + (p.z - g.a[2]) * dz) / L > L - 0.9; };
  for (let i = hops.length - 1; i >= n; i--) if (at(hops[i].b) && (hops[i].kind !== 'roof_gap' || over(hops[i]))) { n = i + 1; break; }
  const h = hops[n]; if (!h) return { n, next: null };
  // up to where it begins; from there to where it ends
  const q = Math.hypot(h.a[0] - p.x, h.a[2] - p.z) < 2.2 && Math.abs(h.a[1] - p.y) < 1.6 ? h.b : h.a; return { n, next: { x: q[0], y: q[1], z: q[2] } };
}
