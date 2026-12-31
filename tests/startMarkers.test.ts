/** The map's star stands where the story goes on: for all 32 jobs within a few meters of the first step (oversight, 25 Dec: M11's stood 30 m off, at an empty corner). */
import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs'; import { MissionRuntime, type MissionDef } from '../src/mission/MissionRuntime'; import { decodeIndex } from '../src/interiors/indexFormat'; import { Places, type PlaceRec } from '../src/mission/places';
const read = (f: string) => JSON.parse(fs.readFileSync(f, 'utf8')), recs = new Map((read('content/places.json').places as PlaceRec[]).map((p) => [p.id, p]));
const all = fs.readdirSync('content/missions').filter((f) => f.endsWith('.json')).map((f) => read(`content/missions/${f}`) as MissionDef & { kind?: string }).filter((m) => m.kind !== 'side');
const places = new Places(read('public/data/streets.json'), recs as never, new Map(read('public/data/world.json').heroes.map((h: { id: string }) => [h.id, h]))), ints = read('content/interiors.json');
// the rooms as the build has them, at their street doors, as the game's host gives them: an address alone names the middle of a block (M4's loft: 17 m off its door)
const doors = new Map<string, { x: number; z: number; exact: boolean }>(); for (const b of decodeIndex(read('public/data/interiors/index.json'), () => undefined).buildings) for (const u of b.units) if (u.id.startsWith('interior.')) doors.set(u.id, { x: u.ox + u.ux * u.door.t, z: u.oz + u.uz * u.door.t, exact: true });
const host = { room: (id: string) => doors.get(id) ?? null, player: () => ({ x: 0, z: 0 }), clock: () => ({ minutes: 1, date: '1974-10-01' }), state: () => ({ act: 9, flags: {}, missions: {}, relationships: {} }), objective() {}, notify() {}, discover() {}, staging: () => null } as never;
const rt = new MissionRuntime(host, places, new Map(all.map((m) => [m.id, m])), (ints.interiors ?? ints) as never, recs as never) as unknown as { startAt(m: MissionDef): { x: number; z: number } | null; where(r?: string): { x: number; z: number } | null };
/** M11 begins at the Corwin by itself and sends Delphine across town from there. M4's star stands at the loft's real street door (-765.6, -1140.9 in the interiors' index);
 *  the room by its address alone, which is all this test knows, lies 17 m up the block */
const FAR = new Set(['mission.independence_day', 'mission.surcharge']);
test('every story job has a star, and it is where the job begins', () => {
  assert.equal(all.length, 32); const off: string[] = []; for (const m of all) {
    const a = rt.startAt(m); assert.ok(a, `${m.id}: no star`); const o = m.objectives[0] as { at?: string; place?: unknown; marker?: string; to?: unknown }, b = [o.at, o.place, o.marker, o.to].filter((r): r is string => typeof r === 'string').map((r) => rt.where(r)).find(Boolean);
    if (b && !FAR.has(m.id) && Math.hypot(a.x - b.x, a.z - b.z) >= 15) off.push(`${m.id}: ${Math.hypot(a.x - b.x, a.z - b.z).toFixed(0)} m off`); }
  assert.deepEqual(off, []);
});

/** places whose room has another name than they (narrative's list, 31 Dec; the rest say it themselves: `interior`, or the same name) */
const ROOM: Record<string, string> = { station_house: 'station_house_desk', baek_wholesale: 'seoul_star', korean_restaurant: 'hanyang_house', steakhouse: 'iron_gate', bail_bonds: 'abend_bail', eighth_ave_cafeteria: 'royal_cafeteria', kallis_furs: 'kallis_salon', arden_hotel: 'arden_lobby', bauer_arcade: 'lucky_quarter', cop_bar: 'shamrock_rail' };
test('a place of the story with a room stands at that room\'s street door', () => {
  const off: string[] = []; let seen = 0; for (const [id, p] of recs) { const w = (p as { world?: [number, number] }).world, d = doors.get(p.interior ?? `interior.${ROOM[id.slice(4)] ?? id.slice(4)}`); if (!d || !id.startsWith('loc.')) continue; seen++;
    // (the Corwin's is 9 m off on purpose: many scenes are set round it)
    if (!w) { if (ROOM[id.slice(4)]) off.push(`${id}: no point`); continue; } const m = Math.hypot(w[0] - d.x, w[1] - d.z); if (m > (id === 'loc.corwin_hotel' ? 10 : 4)) off.push(`${id}: ${m.toFixed(0)} m from its door`); }
  assert.ok(seen >= 17, `${seen}`); assert.deepEqual(off, []);
});
