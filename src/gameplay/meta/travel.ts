/**
 * Fast travel the 1974 way (FEATURE_AUDIT): hail a cab and ride (watch or skip), or take the subway.
 *  - Cab: the 1973 meter, 60¢ for the first 1/5 mile and 10¢ each 1/5 mile after (the door decals in
 *    STYLE_GUIDE §6), plus a tip. Midtown speed about 14 km/h door to door, so a skip advances the clock.
 *  - Subway: a 35¢ token (1972–75 fare). Jumping the turnstile is a crime if a token clerk or a transit
 *    cop sees it. Underground the police lose you (Police `subway` decay ×3); coming up at another
 *    station breaks contact cleanly.
 */
export const FIFTH_MILE = 321.9, CAB_FLAG = 60, CAB_STEP = 10, CAB_KMH = 14, TOKEN = 35, SUBWAY_KMH = 28;
/** Fare in cents for a ride of `meters` (rounded up to the next fifth of a mile, like the meter). */
export function cabFare(meters: number) { const fifths = Math.max(1, Math.ceil(meters / FIFTH_MILE)); return CAB_FLAG + CAB_STEP * (fifths - 1); }
/** Customary tip: about 20%, rounded to the nickel, at least a dime. */
export function cabTip(fare: number) { return Math.max(10, Math.round((fare * 0.2) / 5) * 5); }
/** Game minutes for a ride (Manhattan grid distance, not as the crow flies). */
export function rideMinutes(ax: number, az: number, bx: number, bz: number, kmh = CAB_KMH) { const m = Math.abs(bx - ax) + Math.abs(bz - az); return (m / 1000 / kmh) * 60; }

// ---- where to? (UI's Travel screen, src/shared/uiHost.ts TravelOffer)
interface Station { id: string; name: string; line: string; x: number; z: number; entrances: { x: number; z: number }[]; order?: number; complex?: string }
interface Trains { subwayStations(): readonly Station[]; nextTrains?(id: string, n: number): { line: string; dir: 'uptown' | 'downtown'; inSec: number }[]; trainTravel?(a: string, b: string): { dir: 'uptown' | 'downtown'; sec: number } | null }
export interface Stop { id: string; name: string; x: number; z: number; minutes: number; cents: number; line?: string; lineName?: string; nextMin?: number; note?: string; blocked?: string }
/** down the stairs and up again (s) */
const STAIRS = 150;
const LINE_NAME: Record<string, string> = { eighth: 'Eighth Avenue line', seventh: 'Seventh Avenue line', sixth: 'Sixth Avenue line', broadway: 'Broadway line', lexington: 'Lexington Avenue line', path: 'PATH' };
/** The stops a token takes you to from here without a change: every line of this station and of those joined to it, line by line, uptown to downtown.
 *  `minutes` is door to door by the timetable. PATH takes no token and leaves the map: not offered. */
export function subwayStops(t: Trains, here: Station): Stop[] {
  const all = t.subwayStations(), from = all.filter((s) => s.line !== 'path' && (s === here || s.id === here.id || (!!s.complex && s.complex === here.complex))), out: Stop[] = [];
  for (const a of from) {
    if (out.some((q) => q.line === a.line)) continue;
    const next = t.nextTrains?.(a.id, 6) ?? [];
    for (const b of all.filter((s) => s.line === a.line && s.id !== a.id).sort((p, q) => p.z - q.z)) {
      const dir = b.z < a.z ? 'uptown' : 'downtown', wait = next.find((q) => q.line === a.line && q.dir === dir)?.inSec ?? 240, run = t.trainTravel?.(a.id, b.id)?.sec ?? (rideMinutes(a.x, a.z, b.x, b.z, SUBWAY_KMH) * 60);
      out.push({ id: `station:${b.id}`, name: b.name, x: b.x, z: b.z, minutes: Math.ceil((wait + run + STAIRS) / 60), cents: TOKEN, line: a.line, lineName: LINE_NAME[a.line] ?? a.line, nextMin: Math.max(1, Math.round(wait / 60)) });
    }
  }
  return out;
}
/** the way up nearest to `to` (where he wants to be), else the first */
export const wayUp = (s: Station, to?: { x: number; z: number }) => (s.entrances.length ? [...s.entrances].sort((a, b) => (to ? Math.hypot(a.x - to.x, a.z - to.z) - Math.hypot(b.x - to.x, b.z - to.z) : 0))[0] : { x: s.x, z: s.z });
/** What a cab is told: the mark on the map, the job, his own room, places he knows; the same address once, and none within 200 m. */
export function cabStops(p: readonly number[], places: { id: string; name: string; x: number; z: number; note?: string }[]): Stop[] {
  const out: Stop[] = []; for (const q of places) { const m = Math.abs(q.x - p[0]) + Math.abs(q.z - p[2]); if (m < 200 || out.some((o) => Math.hypot(o.x - q.x, o.z - q.z) < 60)) continue; out.push({ id: `cab:${q.id}`, name: q.name.replace(/ \([^)]*\)$/, ''), x: q.x, z: q.z, ...(q.note ? { note: q.note } : {}), minutes: Math.max(1, Math.ceil(rideMinutes(p[0], p[2], q.x, q.z))), cents: cabFare(m) }); }
  return out;
}
