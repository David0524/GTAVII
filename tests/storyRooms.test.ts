/**
 * Story rooms: the marker is at the room's real street door, and only being in that room counts as being in it. Read from
 * the interiors index the game ships (public/data/interiors/index.json), so a room that moves moves its marker.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { Places, type PlaceRec } from '../src/mission/places';
import { MissionRuntime, type MissionHost } from '../src/mission/MissionRuntime';
import { decodeIndex, unitDoor } from '../src/interiors/indexFormat';
import { HERO_CHILDREN, shopRoomName } from '../src/interiors/heroChildren';

const C = process.env.STORY_CONTENT ?? 'content', read = (f: string) => JSON.parse(fs.readFileSync(f, 'utf8'));
const recs = new Map((read(`${C}/places.json`).places as PlaceRec[]).map((p) => [p.id, p])), interiors = read(`${C}/interiors.json`).interiors as { id: string; address: string }[];
const places = new Places(read('public/data/streets.json'), recs, new Map(read('public/data/world.json').heroes.map((h: { id: string }) => [h.id, h])));
const doors = new Map<string, { x: number; z: number }>();
for (const b of decodeIndex(read('public/data/interiors/index.json'), () => undefined).buildings) for (const u of b.units) if (u.id.startsWith('interior.') || shopRoomName(u.id)) { const d = unitDoor(u, b); doors.set(u.id, { x: d.x - u.nx * 1.5, z: d.z - u.nz * 1.5 }); }
const room = (id: string) => { const d = doors.get(HERO_CHILDREN[id] ?? id); return d ? { ...d, exact: true } : null; };
const rt = new MissionRuntime({ room } as unknown as MissionHost, places, new Map(), interiors, recs);
const used = new Set<string>(); for (const d of ['missions', 'side']) for (const f of fs.readdirSync(`${C}/${d}`)) for (const m of fs.readFileSync(`${C}/${d}/${f}`, 'utf8').replace(/"room": "[^"]*"/g, '').matchAll(/"(interior\.[a-z0-9_]+)"/g)) used.add(m[1]);

test('every room the story uses has its marker at a real door', () => {
  let n = 0; for (const id of used) { const w = rt.resolve(id); if (id === 'interior.gc_whispering_gallery' || id === 'interior.gc_lower_level') continue; assert.ok(w, `${id}: nowhere`); assert.ok([...doors.values()].some((d) => d.x === w.x && d.z === w.z), `${id}: no door at its marker`); n++; }
  assert.ok(n > 30, `${n}`); assert.deepEqual({ ...rt.resolve('loc.feld_loft'), name: 0 }, { ...rt.resolve('interior.feld_loft'), name: 0 }, 'a place that is a room: its door');
});

test('only being in it counts: not the diner downstairs, not another floor; a room the build cannot tell apart takes its building', () => {
  const at = rt.resolve('interior.feld_loft')!, p = (ids: string[], units: string[] = []) => ({ x: at.x, z: at.z, lead: '', inCar: false, interior: 'x', where: { ids, units } });
  assert.equal(rt.inInterior('interior.feld_loft', p(['u.1489_0'])), false, 'a shop at the same address'); assert.equal(rt.inInterior('interior.feld_loft', p(['interior.feld_loft'])), true);
  assert.equal(rt.inInterior('interior.corwin_floor11', p(['interior.corwin_lobby'], ['interior.corwin_floor11'])), false); assert.equal(rt.inInterior('interior.corwin_lobby', p(['interior.corwin_lobby', 'interior.corwin_floor11', 'hall'])), false, 'the 11th floor is not the lobby'); assert.equal(rt.inInterior('interior.corwin_lobby', p(['interior.corwin_lobby', 'interior.corwin_lobby', 'lobby'])), true);
  assert.equal(rt.inInterior('interior.corwin_floor11', p(['interior.corwin_floor11'], ['interior.corwin_floor11'])), true);
  // (interiors f26acecf on: the back stairs are a room of their own; before it, being in the Arden is as near as the build can tell)
  assert.equal(rt.inInterior('interior.arden_back_stairs', p(['interior.arden_lobby'])), !HERO_CHILDREN['interior.arden_back_stairs']); assert.equal(rt.inInterior('interior.arden_back_stairs', p(['u.9_0'])), false);
});

test('what belongs in a room waits for him to be in it: the stick-up at the desk, the scene after it, the wait; a fight in the street does not', async () => {
  const read2 = (n: string) => read(`${C}/missions/${n}.json`), m1 = read2('dusk_on_broadway'), ix = (id: string) => m1.objectives.findIndex((o: { id: string }) => o.id === id), at = rt.resolve('interior.corwin_lobby')!;
  const q = { x: at.x, z: at.z, lead: 'char.teddy_arce', inCar: false, interior: null as string | null, where: undefined as { ids: string[]; units: string[] } | undefined }, said: string[] = [], hud: string[] = []; let fights = 0;
  const host = { room, staging: (_m: string, o: string) => (o === 'o8' ? { mission: '', objective: '', place: 'interior.corwin_lobby', people: [] } : null), player: () => q, clock: () => ({ minutes: 1200, date: '1974-06-21' }), state: () => ({ act: 1, flags: {}, missions: {}, relationships: {} }), switchLead: async () => true, objective: (o: { text: string } | null) => { if (o) hud.push(o.text); }, notify() {}, discover() {}, addMoney() {}, missionEnd() {}, loadDialogue: async () => ({ lines: [{ id: 'l', text: 'x' }] }), say: async () => { said.push('l'); }, combatBegin: () => { fights++; return true; }, combatState: () => ({ done: false, failed: null }) } as unknown as MissionHost;
  const run = async (r: MissionRuntime, s: number) => { for (let t = 0; t < s; t += 0.5) { r.update(0.5); await new Promise((y) => setImmediate(y)); } }, make = () => new MissionRuntime(host, places, new Map([[m1.id, m1]]), interiors, recs);
  const a = make(); a.begin(m1, ix('o7')); await run(a, 20); assert.equal(fights, 0, 'on the sidewalk: no stick-up yet'); assert.match(hud.at(-1)!, /^Go into/); q.interior = 'hero'; q.where = { ids: ['interior.corwin_lobby', 'interior.corwin_lobby', 'lobby'], units: [] }; await run(a, 1); assert.equal(fights, 1); assert.equal(hud.at(-1), m1.objectives[ix('o7')].text);
  q.interior = null; q.where = undefined; const b = make(); b.begin(m1, ix('o8')); await run(b, 20); assert.equal(said.length, 0); q.interior = 'hero'; q.where = { ids: ['interior.corwin_lobby', 'interior.corwin_lobby', 'lobby'], units: [] }; await run(b, 2); assert.equal(said.length > 0, true);
  const street = { id: 'm.s', title: 's', start: { type: 'auto' }, objectives: [{ id: 'e', type: 'enter_interior', marker: 'interior.corwin_lobby' }, { id: 'g', type: 'goto', to: 'W 34th St & Broadway' }, { id: 'f', type: 'combat', targets: [] }] } as never; q.interior = null; q.where = undefined; const c = new MissionRuntime(host, places, new Map([['m.s', street]]), interiors, recs); c.begin(street, 2); await run(c, 1); assert.equal(fights, 2, 'a fight in the street begins there');
});
