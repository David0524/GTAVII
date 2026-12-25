/**
 * The city's repeatable jobs (narrative's content/activities.json: cab fares, the bulldog run, club rounds...) as missions.
 * Each is a template: a loop of steps with {placeholders} and a pool of rows to fill them. One shift of it is a MissionDef
 * the runtime plays like any side piece; the next shift is drawn afresh from how often it has been done, so a save made in
 * the middle of one comes back to the same shift. The side pieces of start type `system` are special editions of a job:
 * they begin where it does, in its place, once the player knows it. Pure.
 */
import type { MissionDef, Objective } from './MissionRuntime';

export interface ActivityDef {
  id: string; title: string; lead: string | string[]; unlockedBy?: string; acts?: number[];
  when?: { time?: [string, string]; weather?: string[] };
  start: { type: string; who?: string; at?: string; marker?: string; vehicle?: string };
  loop: Objective[]; pool?: Record<string, Record<string, string>[]>;
  payout?: Record<string, unknown>; cooldownMin?: number; vehicles?: string[];
}

/** how many rows of the pool make one shift (1 where not listed). cab: five fares, then Delroy wants his cab back */
const ROUNDS: Record<string, number> = { cab_fares: 5, collections: 6, bulldog_run: 6, garment_rush: 2, flower_dawn: 4, tenant_canvass: 4, club_rounds: 5, numbers_slips: 4, fur_deliveries: 2, buyers_tour: 4, postcards: 3, brownout_relief: 2, hot_pavement: 4 };
/** who stands there with the work where the content names nobody ('{npc}': whoever this shift is about) */
const WHO: Record<string, string> = { cab_fares: 'char.delroy_tate', bulldog_run: 'npc.truck_driver', walk_her_home: '{npc}', desk_requests: 'npc.sro_resident', gentlemens_wager: 'npc.cab_driver', patronage: 'char.eleni_varelas', buyers_tour: 'npc.cab_fare_businessman', postcards: 'npc.cart_vendor', hot_pavement: 'npc.truck_driver' };
/** late pays this share: the briefs all say the clock only cuts the pay */
export const LATE_SHARE = 0.6;
const key = (id: string) => id.replace(/^activity\./, '');

/** a small seeded generator (mulberry32) over a string and a number */
function rng(s: string, n: number) {
  let h = 2166136261 ^ n; for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  return () => { h = (h + 0x6d2b79f5) | 0; let t = Math.imul(h ^ (h >>> 15), 1 | h); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
const shuffled = <T>(a: readonly T[], r: () => number): T[] => { const b = [...a]; for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; } return b; };
const fill = <T>(v: T, row: Record<string, string>): T => JSON.parse(JSON.stringify(v).replace(/\{(\w+)\}/g, (all, k: string) => (k in row ? JSON.stringify(String(row[k])).slice(1, -1) : all))) as T;
const open = (v: unknown) => /\{\w+\}/.test(JSON.stringify(v) ?? '');

/** what one shift pays, in dollars: a range is drawn, per fare or picture it is per round */
function pay(p: Record<string, unknown>, rounds: number, r: () => number): number {
  const one = (v: unknown) => (Array.isArray(v) ? Math.round(Number(v[0]) + r() * (Number(v[1]) - Number(v[0]))) : Number(v));
  let sum = 0;
  for (const [k, v] of Object.entries(p)) {
    if (k === 'perFare' || k === 'perPhoto') for (let i = 0; i < rounds; i++) sum += one(v);
    else if (['perRun', 'perJob', 'perTour', 'weekly', 'money', 'stake'].includes(k) && (typeof v === 'number' || Array.isArray(v))) sum += one(v);
  }
  return sum;
}

/** Shift number `n` (0: the first) of a job, or null when the content is not one we can run. */
export function buildShift(a: ActivityDef, n: number, exists: (place: string) => boolean = () => true): MissionDef | null {
  // a row that names a place this city does not have is left out, not sent to nowhere
  const spot = (v: string) => !/^(loc|interior)\.| & /.test(v) || exists(v);
  const k = key(a.id), r = rng(a.id, n), pools = Object.values(a.pool ?? {}).map((p) => p.filter((row) => Object.entries(row).every(([f, v]) => /name|text|key/i.test(f) || spot(v)))); if (pools.some((p) => !p.length)) return null;
  if (!a.loop?.length) return null;
  const count = Math.max(1, Math.min(ROUNDS[k] ?? 1, pools.length ? Math.min(...pools.map((p) => p.length)) : 1));
  const rows = pools.map((p) => (count === 1 && p.length > 1 ? [p[(n + Math.floor(rng(a.id, -1)() * p.length)) % p.length]] : shuffled(p, r))); // one a shift: each in turn, never the same twice running
  const round = (i: number) => Object.assign({}, ...rows.map((p) => p[i % p.length])) as Record<string, string>;
  const objectives: Objective[] = [], limit = a.loop.reduce((s, o) => s + (o.timeLimitSec ?? 0), 0);
  const put = (o: Objective, i: number | null) => {
    const { timeLimitSec: _t, ...rest } = o, q = { ...rest, id: i === null ? o.id : `${o.id}_${i + 1}` } as Objective;
    // a drive to a place against a cab that starts level: a race, not an errand
    if (q.race && q.type === 'goto') { q.type = 'chase'; q.race = { ...q.race, to: q.to, onLose: { setFlags: [] } }; q.target = String(q.race.rival ?? 'vehicle_role.cab'); }
    // a ringing telephone: nobody comes and stands beside it
    if (q.type === 'dialogue' && k === 'payphone_calls') q.voice = true;
    if (q.type === 'photo' && !/^(char|npc)\./.test(q.subject ?? '')) q.at ??= q.subject; // a landmark: the map shows the way
    objectives.push(q);
  };
  const first = a.loop.findIndex((o) => open(o)), last = a.loop.reduce((m, o, i) => (open(o) ? i : m), -1);
  // a job done in a car the content only names at the start: get in first
  if (a.start.type === 'enter_vehicle' && a.start.vehicle && !a.loop.some((o) => o.type === 'enter_vehicle')) objectives.push({ id: 'o0', type: 'enter_vehicle', text: 'Get in the car', vehicle: a.start.vehicle });
  if (first < 0) a.loop.forEach((o) => put(o, null));
  else {
    const whole = k === 'read_the_room' || k === 'patronage'; // a scene with its own ending, not a round of stops
    a.loop.slice(0, first).forEach((o) => put(o, null));
    for (let i = 0; i < count; i++) for (const o of a.loop.slice(first, last + 1)) put(fill(o, round(i)), count === 1 || whole ? null : i);
    a.loop.slice(last + 1).forEach((o) => put(o, null));
  }
  if (objectives.some(open)) return null; // a placeholder no pool fills
  const leads = Array.isArray(a.lead) ? a.lead : [a.lead], who = fill(a.start.who ?? WHO[k] ?? '', round(0)), at = a.start.at ?? a.start.marker ?? (k === 'brownout_relief' ? objectives[0].to : undefined);
  const need = objectives.find((o) => o.type === 'enter_vehicle')?.vehicle;
  return {
    id: a.id, title: a.title, kind: 'side', activity: { cooldownMin: a.cooldownMin ?? 0, shift: n, ...(limit ? { lateAfterS: limit * (objectives.length > 1 ? count : 1) } : {}) }, acts: a.acts, playAs: leads.length === 1 ? leads[0] : undefined, leads,
    requires: { missionsDone: a.unlockedBy ? [a.unlockedBy] : [], timeWindow: a.when?.time, weather: a.when?.weather?.includes('any') ? undefined : a.when?.weather, ...(k === 'brownout_relief' ? { dim: true } : {}) },
    start: k === 'payphone_calls' ? { type: 'phone' } : k === 'brownout_relief' ? { type: 'auto', at } : a.start.type === 'enter_interior' ? { type: 'enter_interior', marker: a.start.marker, at: a.start.at } : { type: 'talk', who: who || undefined, at },
    objectives, checkpoints: objectives.map((o) => o.id), fail: need ? [{ type: 'vehicle_destroyed' }] : [], rewards: { money: pay(a.payout ?? {}, count, r) }, repeatable: {},
  };
}

/**
 * The side pieces that wait for a job (`start: {type: 'system', by: 'activity.x'}`) given that job's start: its people, its
 * place, its hours. The job itself comes first, so each waits for one more finished shift than the piece before it. One
 * that starts by handing over something found is begun by walking into the room with it in the pocket.
 */
export function specialEditions(pieces: readonly MissionDef[], jobs: ReadonlyMap<string, ActivityDef>): MissionDef[] {
  const nth = new Map<string, number>();
  return pieces.flatMap((m): MissionDef[] => {
    const by = m.start?.by, a = by ? jobs.get(by) : undefined, job = a && buildShift(a, 0); if (!a || !job) return [];
    const o = m.objectives[0], leads = m.leads && !m.leads.includes('any') ? m.leads : null, playAs = leads?.length === 1 ? leads[0] : undefined;
    if (o.type === 'deliver' && o.item && o.to?.startsWith('interior.')) return [{ ...m, playAs, requires: { ...m.requires, items: [o.item] }, start: { type: 'enter_interior', marker: o.to } }];
    const i = nth.get(a.id) ?? 0; nth.set(a.id, i + 1);
    // the job's own hours; its lead only where the piece is not somebody else's
    // its own first place, where it names one: walked up to, and its people are there (Calloway's car, not Mayhew's table)
    const own = o.at ?? o.marker;
    const start = own ? { type: 'auto' as const, at: own } : job.start.type === 'auto' && !job.start.at ? { ...job.start, at: m.objectives.find((x) => x.to)?.to } : job.start;
    return [{ ...m, playAs: playAs ?? (leads ? undefined : job.playAs), requires: { ...job.requires, ...m.requires, visits: { id: a.id, n: a.start.type === 'auto' ? 0 : i + 1 } }, start: { ...start }, editionOf: a.id }];
  });
}

/** A brownout night: after the big one, the utility goes on shedding load through July and August, about one hot night in four. */
export function isDimNight(date: string, minutes: number): boolean {
  const late = minutes < 12 * 60, day = late ? new Date(Date.parse(`${date}T12:00:00Z`) - 86_400_000).toISOString().slice(0, 10) : date, m = Number(day.slice(5, 7));
  return (m === 7 || m === 8) && (minutes >= 20 * 60 || minutes < 3 * 60) && rng(`dim ${day}`, 74)() < 0.25;
}
