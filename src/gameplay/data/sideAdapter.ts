/**
 * Narrative's side-content data → gameplay's systems (narrative pushes 2026-12-02 on claude/sharp-maxwell-jnb6hr).
 * Pure translation; the facade's `side*` methods call these and open the markets, rooms, tables and perks.
 *  - `markets` (otb_tips, fight_door, hill_races, corner_pocket): race | fight | street, with `tip.fixed` / `fixed`.
 *  - `readRoom.subjects[round]` (activity.read_the_room): the scene subjects as they are.
 *  - `banquet` (buyers_banquet): tables (Nick takes a seat at t.nick, the host table), guests, the waiters scene.
 *  - `rewards.vendorPerks` (where resolved by the runtime) and `rewards.deferred` (dated payouts).
 */
import type { TellSubject } from '../economy/tells';
import type { Guest, Table } from '../economy/seating';

export type MarketSpec =
  | { id: string; kind: 'race'; title: string; runners: string[]; tip?: { runner: string; fixed: boolean } }
  | { id: string; kind: 'fight'; title: string; runners: { name: string; rating: number }[]; fixed?: { runner: string } }
  | { id: string; kind: 'street'; title: string; runners: { id: string; name: string; odds: number }[]; pot: number; pool?: PoolSpec };
export interface PoolSpec { opponent: string; rating: number; shownRating?: number; sandbag?: boolean; tells?: { text: string; subtle: number }[] }

export interface MarketPlan { open: { kind: 'race' | 'fight' | 'street'; id: string; title: string; horses?: string[]; a?: { name: string; rating: number }; b?: { name: string; rating: number }; runners?: { id: string; name: string; odds: number }[]; pot?: number }; fix: string | null; pool: PoolSpec | null }

/** How each market opens and whether (and on which runner id) it's fixed. Race runners become h1..hN in order. */
export function marketPlan(m: MarketSpec): MarketPlan {
  if (m.kind === 'race') {
    const i = m.tip ? m.runners.indexOf(m.tip.runner) : -1;
    return { open: { kind: 'race', id: m.id, title: m.title, horses: m.runners }, fix: m.tip?.fixed && i >= 0 ? `h${i + 1}` : null, pool: null };
  }
  if (m.kind === 'fight') {
    const [a, b] = m.runners;
    const fix = m.fixed ? (m.fixed.runner === a.name ? 'a' : m.fixed.runner === b.name ? 'b' : null) : null;
    return { open: { kind: 'fight', id: m.id, title: m.title, a, b }, fix, pool: null };
  }
  return { open: { kind: 'street', id: m.id, title: m.title, runners: m.runners, pot: m.pot }, fix: null, pool: m.pool ?? null };
}

/** The Banquet: Nick takes one seat at t.nick (the host table); guests and the rule come over as they are. */
export function banquetPlan(b: { tables: { id: string; seats: number }[]; guests: Guest[] }, host = 't.nick'): { guests: Guest[]; tables: Table[] } {
  return { guests: b.guests.map((g) => ({ id: g.id, name: g.name, likes: g.likes ?? [], feuds: g.feuds ?? [], key: !!g.key })), tables: b.tables.map((t) => ({ id: t.id, seats: t.id === host ? t.seats - 1 : t.seats, host: t.id === host })) };
}

/**
 * Read the Room: one round's subjects (ids s0..s3 in choice order) and the answer. Narrative's `truth` is who each
 * subject really is ("a plainclothes cop"); the answer is `answer` if the data gives it, else every subject whose
 * truth matches `question` (default /\bcop\b|plainclothes|detective/: "who's the cop?"; the joke round, all of them).
 */
export function roomRound(activity: { readRoom?: { subjects?: Record<string, TellSubject[]>; answers?: Record<string, string[]> } }, round: string, question: RegExp = /\bcop\b|plainclothes|detective/i) {
  const subjects = activity.readRoom?.subjects?.[round]; if (!subjects) return null;
  const answer = activity.readRoom?.answers?.[round] ?? subjects.filter((s) => s.truth === true || (typeof s.truth === 'string' && question.test(s.truth))).map((s) => s.id);
  return { subjects, answer };
}
/** A side spec's own `readRoom` block (monte_crowd, pool_hall): `answers` may be keyed by question ({shills: [...], dealer: 'm0'}). */
export function specRoom(r: { scene: string; subjects: TellSubject[]; answers?: Record<string, string | string[]> | string[] }, question?: string) {
  const a = r.answers;
  const raw = Array.isArray(a) ? a : a ? (question ? a[question] : Object.values(a)[0]) : undefined;
  const answer = raw === undefined ? r.subjects.filter((s) => s.truth === true).map((s) => s.id) : Array.isArray(raw) ? raw : [raw];
  return { scene: r.scene, subjects: r.subjects, answer };
}
/** The Banquet's saboteur scene: `target` if given, else the waiter whose truth names Kallis. */
export function saboteurScene(b: { saboteur?: { scene: string; subjects: TellSubject[]; target?: string } }) {
  const s = b.saboteur; if (!s) return null;
  const answer = s.target ? [s.target] : s.subjects.filter((x) => typeof x.truth === 'string' && /kallis/i.test(x.truth)).map((x) => x.id);
  return { scene: s.scene, subjects: s.subjects, answer };
}

export interface PerkSpec { id: string; where?: string; vendors?: string[]; kinds?: string[]; goods?: string[]; free?: boolean; discount?: number; flag?: string }
export interface DeferredSpec { money: number; date: string; flag?: string }
