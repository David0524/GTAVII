/**
 * The mission gate: no objective may finish without the player doing it, and no declared fail type may go unread.
 * It drives the real MissionRuntime over every objective in content/missions and content/side, three ways:
 *  - idle:    the player is nowhere near and does nothing for two minutes. Finishing is a silent pass.
 *  - refused: as idle, but the host cannot spawn the squad, quarry or horse. Finishing is a silent pass too.
 *  - arrived: the player stands on the marker. A photo, tail, chase or escape that finishes on that alone is not playable.
 *  - a `wait`: finishing is its job, so it is held to its `seconds`, and to the player staying near.
 * A mission that ends as failed has not been passed: that is the right answer when a scene cannot be set up.
 * tests/fixtures/mission_debt.json lists what still fails. It must match exactly: a new silent pass fails the test, and
 * so does a fixed one left on the list, so the list can only be brought down to zero. EXEMPT is for cases that are
 * right as they are, each with its reason.
 * To rewrite the list after a fix: MISSION_DEBT=write node --import tsx --test tests/missionGate.test.ts
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { Places, type PlaceRec } from '../src/mission/places';
import { FAILS_READ, MissionRuntime, normalizeSide, type MissionDef, type MissionHost, type NarrativeState } from '../src/mission/MissionRuntime';

const DEBT = 'tests/fixtures/mission_debt.json';
const EXEMPT: Record<string, string> = {
  'mission.dusk_on_broadway o7b chase: finishes when its spawn is refused': 'no witness can be placed: it counts as the call being made, the worse outcome for the player, and is logged',
};
/** types whose whole point is something other than reaching the marker */
const NOT_BY_ARRIVING = new Set(['photo', 'follow', 'chase', 'evade']);

const read = (f: string) => JSON.parse(fs.readFileSync(f, 'utf8'));
const placeRecs = new Map((read('content/places.json').places as PlaceRec[]).map((p) => [p.id, p]));
const places = new Places(read('public/data/streets.json'), placeRecs, new Map(read('public/data/world.json').heroes.map((h: { id: string }) => [h.id, h])));
const interiors = read('content/interiors.json').interiors as { id: string; address: string; kind?: string }[];
type Def = MissionDef;
const defs = ['content/missions', 'content/side'].flatMap((dir) => fs.readdirSync(dir).filter((f) => f.endsWith('.json')).sort()
  .map((f) => read(`${dir}/${f}`) as Def).filter((m) => m.id && Array.isArray(m.objectives) && m.objectives.length));

/** does objective i finish within two minutes? */
function finishes(def: Def, i: number, how: 'idle' | 'refused' | 'arrived' | 'early' | 'walkedOff'): boolean {
  // conditions off: every branch has to be playable, whichever flags lead to it
  const m = normalizeSide({ ...def, objectives: def.objectives.map((o) => ({ ...o, if: undefined, when: undefined })) } as Def), ok = how !== 'refused', o = m.objectives[i];
  let passed = false;
  const p = { x: 1e5, z: 1e5, lead: 'nobody', inCar: false, vehicleId: null, interior: null };
  const st: NarrativeState = { act: 1, flags: {}, missions: {}, relationships: {} };
  const host: MissionHost = {
    player: () => p, clock: () => ({ minutes: 240, date: '1974-06-21' }), state: () => st, loadDialogue: () => new Promise(() => {}),
    say: async () => {}, choose: () => new Promise(() => {}), objective: () => {}, notify: () => {}, discover: () => {}, missionEnd: (e) => { passed = e.result === 'passed'; }, addMoney: () => {},
    combatBegin: () => ok, combatState: () => ({ done: false, failed: null }), systemBegin: () => ok, systemState: () => ({ done: false, failed: null }),
    witnessBegin: () => ok, witnessOutcome: () => 'pending', witnessInfo: () => ({ timeoutS: 600 }),
  };
  const rt = new MissionRuntime(host, places, new Map([[m.id, m]]), interiors, placeRecs);
  if (how === 'arrived') { const w = rt.resolve(o.to ?? o.at ?? o.marker ?? ''); if (!w) return false; p.x = w.x; p.z = w.z; }
  rt.begin(m, i);
  for (let t = 0, end = how === 'early' ? (o.seconds ?? 10) - 1 : 120; t < end; t += 0.5) {
    rt.update(0.5); if (how === 'walkedOff' && t === 1) p.x += 200;
    if (rt.active?.def !== m || rt.active.idx !== i) return passed || !!rt.active;
  }
  return false;
}

test('every objective needs the player, and every declared fail type is read', () => {
  const found: string[] = [], quiet = console.warn; console.warn = () => {};
  try {
    for (const m of defs) {
      m.objectives.forEach((o, i) => {
        const key = (why: string) => `${m.id} ${o.id} ${o.type}: ${why}`;
        if (o.type === 'wait' && !o.until) {
          if (finishes(m, i, 'early')) found.push(key('ends before its time'));
          if (finishes(m, i, 'walkedOff')) found.push(key('finishes with the player gone'));
        } else if (finishes(m, i, 'idle')) found.push(key('finishes by itself'));
        else if (finishes(m, i, 'refused')) found.push(key('finishes when its spawn is refused'));
        else if (NOT_BY_ARRIVING.has(o.type) && !o.witness && finishes(m, i, 'arrived')) found.push(key('finishes on reaching the marker'));
      });
      for (const f of m.fail ?? []) {
        if (f.type === 'timer' ? !f.seconds : !FAILS_READ.has(f.type)) found.push(`${m.id} fail ${f.type}: ${f.type === 'timer' ? 'has no seconds' : 'nothing reads it'}`);
      }
    }
  } finally { console.warn = quiet; }
  const debt = [...new Set(found)].filter((k) => !EXEMPT[k]).sort();
  for (const k of Object.keys(EXEMPT)) assert.ok(found.includes(k), `EXEMPT entry no longer needed: ${k}`);
  if (process.env.MISSION_DEBT === 'write') fs.writeFileSync(DEBT, JSON.stringify(debt, null, 1) + '\n');
  const known = read(DEBT) as string[];
  assert.deepEqual(debt.filter((k) => !known.includes(k)), [], 'new silent passes or unread fail types');
  assert.deepEqual(known.filter((k) => !debt.includes(k)), [], `fixed: take these off ${DEBT}`);
});
