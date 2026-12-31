/**
 * Who is on the street, by district and hour: content/district_life.json (narrative writes it, the numbers are estimates).
 * Its counts are used as proportions; how many people there are in all stays the sim's (budget, density by hour).
 * Also the places indoors it counts (`rooms`), for occupancy.ts.
 */
import LIFE from '../../content/district_life.json';
import type { SimCore } from './state';
import { WalkKind } from './laneFormat';
import { contains, type ArchetypeRt, type Area } from './archetypes';

interface Count { time: string; weekday?: number; saturday?: number; sunday?: number }
interface Row { archetype: string; rain?: number; at: Count[] }
const min = (s: string) => { const [h, m] = s.split(':').map(Number); return h * 60 + m; };
const HOURS = (LIFE.hours as string[]).map(min).sort((a, b) => a - b);

/** a row's counts at each of HOURS (an hour the file leaves out: nobody), per kind of day: weekday, Saturday, Sunday */
function curve(at: Count[]): number[][] {
  return (['weekday', 'saturday', 'sunday'] as const).map((d) => HOURS.map((h) => at.find((c) => min(c.time) === h)?.[d] ?? 0));
}
/** Between two of the hours, a blend; past the last one, on round midnight to the first. */
function blend(c: number[], minute: number): number {
  const n = HOURS.length, m = ((minute % 1440) + 1440) % 1440; let j = 0; while (j < n && HOURS[j] <= m) j++;
  const a = (j + n - 1) % n, b = j % n, span = (HOURS[b] - HOURS[a] + 1440) % 1440, t = ((m - HOURS[a] + 1440) % 1440) / span;
  return c[a] + (c[b] - c[a]) * t;
}
const kind = (dow: number) => (dow === 0 ? 2 : dow === 6 ? 1 : 0);

interface District { id: string; areas: Area[]; size: number; rows: { arch: ArchetypeRt; rain: number; c: number[][] }[] }
const tables = new WeakMap<SimCore, District[]>();
function districts(S: SimCore): District[] {
  let T = tables.get(S); if (T) return T;
  T = [];
  for (const d of LIFE.districts as unknown as { id: string; areas: string[]; people: Row[] }[]) {
    const areas = d.areas.map((a) => S.reg.areas.resolve(a)).filter((a): a is Area => a !== null).map((a) => ({ ...a }));
    // (narrative means 23rd to 33rd St; the sim's own Tenderloin runs on to 42nd)
    if (d.id === 'tenderloin') { const z33 = S.reg.areas.resolve('6th Ave & W 33rd St'); if (z33) for (const a of areas) a.minZ = Math.max(a.minZ, (z33.minZ + z33.maxZ) / 2); }
    const rows: District['rows'] = [];
    for (const p of d.people) {
      const arch = S.reg.list.find((a) => a.def.id === p.archetype);
      if (!arch) { S.reg.warnings.push(`district_life: unknown archetype ${p.archetype}`); continue; }
      if (arch.behaviour === 'driver' || arch.behaviour === 'critter' || arch.behaviour === 'vendor') continue; // (vendors.ts places those; patrolmen keep their own distance: copRoom)
      rows.push({ arch, rain: p.rain ?? 1, c: curve(p.at) });
    }
    for (const a of areas) T.push({ id: d.id, areas: [a], size: (a.maxX - a.minX) * (a.maxZ - a.minZ), rows });
  }
  T.sort((a, b) => a.size - b.size); // (where two overlap, the smaller wins)
  tables.set(S, T); return T;
}
/** How many of the walkers come from the district's own list; the others are the city's usual mix. */
const SHARE = 0.75;
/** Somebody for this block at this hour, or null: outside the six districts, or the usual mix's turn. */
export function districtPick(S: SimCore, x: number, z: number, dow: number): ArchetypeRt | null {
  for (const d of districts(S)) {
    if (!contains(d.areas[0], x, z)) continue;
    if (!S.rng.chance(SHARE)) return null;
    const k = kind(dow), wet = S.weather === 'rain'; let total = 0;
    for (const r of d.rows) total += blend(r.c[k], S.minute) * (wet ? r.rain : 1);
    if (total <= 0) return null;
    let t = S.rng.next() * total;
    for (const r of d.rows) { t -= blend(r.c[k], S.minute) * (wet ? r.rain : 1); if (t <= 0) return r.arch; }
    return null;
  }
  return null;
}

/** Indoors: places of this role taken (0..1) at this hour, and who takes them. Undefined: not in the file. In a room the file doesn't name, the average of those it does. */
const rooms = new Map<string, { interior: string; archetype: string; c: number[][] }[]>();
for (const r of LIFE.rooms as unknown as { interior: string; role: string; places: number; archetype: string; at: Count[] }[]) {
  const l = rooms.get(r.role) ?? []; rooms.set(r.role, l); l.push({ interior: r.interior, archetype: r.archetype, c: curve(r.at).map((q) => q.map((n) => n / Math.max(1, r.places))) });
}
export function roomFraction(role: string, minute: number, dow: number, interior?: string): number | undefined {
  const l = rooms.get(role); if (!l) return undefined;
  const here = l.find((r) => r.interior === interior); if (here) return Math.min(1, blend(here.c[kind(dow)], minute));
  let f = 0; for (const r of l) f += blend(r.c[kind(dow)], minute); return Math.min(1, f / l.length);
}
export function roomArchetype(role: string): string | undefined { return rooms.get(role)?.[0].archetype; }

/** The densest place in the city: 42nd Street and Times Square, whose evening is as full as other streets' rush hour. */
const SQUARE = (LIFE.districts as unknown as { id: string; people: Row[] }[]).find((d) => d.id === 'deuce_times')!;
/** on it or a few steps off it, the blocks between its named corners too */
function onFifth(S: SimCore): boolean { let z0 = Infinity, z1 = -Infinity, x0 = Infinity, x1 = -Infinity; for (const q of districts(S)) if (q.id === 'fifth_murray') { const A = q.areas[0]; if (A.maxX - A.minX > 260) continue; z0 = Math.min(z0, A.minZ); z1 = Math.max(z1, A.maxZ); x0 = Math.min(x0, A.minX); x1 = Math.max(x1, A.maxX); } const f = S.focus; return f.x > x0 && f.x < x1 && f.z > z0 && f.z < z1; }
const FIFTH = (LIFE.districts as unknown as { id: string; people: Row[] }[]).find((d) => d.id === 'fifth_murray')?.people.map((p) => curve(p.at));
const squareAll = SQUARE.people.map((p) => curve(p.at)), squareAt = (k: number, minute: number) => { let t = 0; for (const c of squareAll) t += blend(c[k], minute); return t; };
const squarePeak = Math.max(...HOURS.map((h) => squareAt(0, h)));
interface Lift { t: number; ped: number; veh: number; /** and the most it may be: Fifth Avenue once its stores have shut */ cap: number }
const lifts = new WeakMap<SimCore, Lift>();
/** Around the camera now: the least the hour's density may be (0..1), people and cars. Looked up twice a second. */
export function districtLift(S: SimCore): Lift {
  let L = lifts.get(S); if (!L) lifts.set(S, L = { t: -9, ped: 0, veh: 0, cap: 9 });
  if (S.t - L.t < 0.5 && S.t >= L.t) return L;
  L.t = S.t; L.ped = L.veh = 0; L.cap = 9;
  const d = districts(S).find((q) => contains(q.areas[0], S.focus.x, S.focus.z));
  if (d && d.rows === squareRows(S)) { L.ped = Math.min(1, squareAt(kind(S.dow), S.minute) / squarePeak); const h = S.minute / 60; L.veh = h >= 17 || h < 1 ? 1 : 0; } // (cabs nose to tail until the shows have let out)
  // Fifth lives by its stores and offices: from seven on it thins out as narrative's count for it does (73 people at six, 17 at ten), not at the pace of the rest of the city
  if (FIFTH && districts(S).some((q) => q.id === 'fifth_murray') && onFifth(S) && (S.minute >= 1140 || S.minute < 300)) { const at = (m: number) => { let t = 0; for (const c of FIFTH!) t += blend(c[kind(S.dow)], m); return t; }; L.cap = Math.max(0.15, Math.min(1, at(S.minute) / at(1080))); }
  if (S.focus.x > DEUCE.x0 - 90 && S.focus.x < DEUCE.x1 + 90 && Math.abs(S.focus.z - DEUCE.z) < 90) L.ped = Math.max(L.ped, deuceHour(S.minute));
  return L;
}
function squareRows(S: SimCore) { const z = S.reg.areas.resolve('Times Square'); return z ? districts(S).find((q) => q.areas[0].name === 'Times Square')?.rows : undefined; }

/** 42nd Street between Seventh and Eighth: ten movie houses in one block, its sidewalks among the fullest in the city from seven until one at night. */
export const DEUCE = { x0: -867, x1: -615, z: -1549 };
/** 0..1 */
export function deuceHour(minute: number): number { const h = minute / 60 < 6 ? minute / 60 + 24 : minute / 60; return h < 17 || h >= 27 ? 0 : h < 19 ? (h - 17) / 2 : h < 25 ? 1 : 1 - (h - 25) / 2; }
const deuceEdges = new WeakMap<SimCore, number[]>();
/** its two sidewalks */
export function deuceWalks(S: SimCore): number[] {
  let L = deuceEdges.get(S); if (!L) { const g = S.net.g; L = []; g.walkEdges.forEach((E, e) => { if (E.kind !== WalkKind.Sidewalk) return; const P = E.pts, n = P.length, x = (P[0] + P[n - 2]) / 2, z = (P[1] + P[n - 1]) / 2; if (x > DEUCE.x0 && x < DEUCE.x1 && Math.abs(z - DEUCE.z) < 25 && Math.abs(P[n - 2] - P[0]) > 3 * Math.abs(P[n - 1] - P[1])) L!.push(e); }); deuceEdges.set(S, L); }
  return L;
}
