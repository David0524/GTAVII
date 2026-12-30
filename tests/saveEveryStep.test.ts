/**
 * Quit and Continue at every step of every mission (oversight, 24 Dec: quitting in M1 lost the job for good). The step is begun and played for a few
 * seconds, saved, and loaded into a new game: the same step, words, marker, companion and time must come back, the flags and choices with them, and the
 * job must go on from there. His pockets are tested in the second test; the place and the hour are the save's core part.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { Places, type PlaceRec } from '../src/mission/places';
import { MissionRuntime, type MissionDef, type MissionHost, type NarrativeState } from '../src/mission/MissionRuntime';
import { rig } from '../src/gameplay/tests/harness';

const read = (f: string) => JSON.parse(fs.readFileSync(f, 'utf8'));
const recs = new Map((read('content/places.json').places as PlaceRec[]).map((p) => [p.id, p])), interiors = read('content/interiors.json').interiors;
const places = new Places(read('public/data/streets.json'), recs, new Map(read('public/data/world.json').heroes.map((h: { id: string }) => [h.id, h])));
const defs = fs.readdirSync('content/missions').filter((f) => f.endsWith('.json')).map((f) => read(`content/missions/${f}`) as MissionDef).filter((m) => m.objectives?.length && m.number !== undefined).sort((a, b) => a.number! - b.number!);
type Seen = { text: string | null; target: { x: number; z: number } | null; /** every word and marker it has had */ all: string[] };
const make = (st: NarrativeState, m: MissionDef, lead: string, clock: { minutes: number; date: string }) => {
  const seen: Seen = { text: null, target: null, all: [] }, live: string[] = [], ends: string[] = [];
  const host = {
    player: () => ({ x: 900, z: 900, y: 0, lead, inCar: false, interior: null }), clock: () => clock, state: () => st, waitTo: () => {}, loadDialogue: async () => null, say: async () => {}, choose: async () => '0',
    objective: (o: { text?: string; target?: { x: number; z: number } } | null) => { seen.text = o?.text ?? null; seen.target = o?.target ? { x: +o.target.x.toFixed(2), z: +o.target.z.toFixed(2) } : null; seen.all.push(JSON.stringify([seen.text, seen.target])); }, notify: () => {}, discover: () => {}, missionEnd: (e: { result: string }) => { ends.push(e.result); }, addMoney: () => {},
    companion: (c: string) => { live.push(c); return () => { live.splice(live.indexOf(c), 1); }; }, switchLead: async () => true,
  } as unknown as MissionHost;
  return { rt: new MissionRuntime(host, places, new Map([[m.id, m]]), interiors, recs), seen, live, ends };
};

test('every step of every mission comes back as it was saved', () => {
  const wrong: string[] = []; let steps = 0;
  for (const m of defs) for (let i = 0; i < m.objectives.length; i++) {
    const o = m.objectives[i] as { id: string; if?: string; type: string }, st = { act: m.act ?? 1, flags: o.if ? { [o.if]: true } : {}, missions: {}, relationships: {}, choices: {} } as NarrativeState, clock = { minutes: 12 * 60, date: '1974-07-01' }, lead = m.playAs ?? 'char.teddy_arce';
    const a = make(st, m, lead, clock); a.rt.begin(m, i); for (let k = 0; k < 6; k++) a.rt.update(0.5);
    const was = a.rt.active; if (!was) continue; // (a step that needs what this host has not: over at once)
    steps++; const save = structuredClone({ mission: a.rt.capture(), narrative: st }), before = { idx: was.idx, t: +was.t.toFixed(2), ...a.seen, live: [...a.live] };
    const b = make(save.narrative, m, lead, clock); b.rt.loaded(save.mission); b.rt.update(0.5); const tBack = b.rt.active?.t ?? 0; const now = b.rt.active, at = `M${m.number} ${o.id}`;
    if (!now) { wrong.push(`${at}: gone`); continue; }
    if (now.idx !== before.idx) wrong.push(`${at}: step ${m.objectives[before.idx].id} came back as ${m.objectives[now.idx].id}`);
    if (Math.abs(tBack - before.t) > 0.6) wrong.push(`${at}: ${before.t} s into it, back at ${tBack.toFixed(1)}`);
    // (the words may have moved on in the seconds it was played, 'Use the desk' to 'Go into Hotel Corwin': one of them it must be, with that marker)
    if (!before.all.includes(JSON.stringify([b.seen.text, b.seen.target]))) wrong.push(`${at}: ${JSON.stringify([b.seen.text, b.seen.target])} is none of ${before.all.join(', ')}`);
    if (JSON.stringify(b.live) !== JSON.stringify(before.live)) wrong.push(`${at}: with ${before.live}, now with ${b.live}`);
    if (save.narrative.missions[m.id] !== 'active' || b.ends.length) wrong.push(`${at}: state ${save.narrative.missions[m.id]}, ends ${b.ends}`);
    for (let k = 0; k < 4; k++) b.rt.update(0.5); if (!b.rt.active && !b.ends.length) wrong.push(`${at}: does not go on`);
  }
  assert.deepEqual(wrong, [], `${wrong.length} faults`); assert.ok(steps > 200, `${steps} steps tried`);
});

test('what he carries, his health, his money come back with it (the place and the hour are in the core of the save, tests/save.test.ts)', () => {
  const lead = 'char.teddy_arce', r = rig(lead, { armed: false }), inv = r.g.inv.ensure(lead); inv.money = 12345; r.g.giveItem(lead, 'weapon.service', 1); r.g.giveItem(lead, r.g.reg.weapon('weapon.service').ammo!, 17); const rounds = r.g.inv.reserve(lead, 'weapon.service'); assert.ok(rounds >= 17); r.g.healthSys.state('player')!.hp = 61;
  const saved = JSON.parse(JSON.stringify(r.g.serialize())), n = rig(lead, { armed: false }); n.g.deserialize(saved); const back = n.g.inv.ensure(lead);
  assert.equal(back.money, 12345); assert.equal(n.g.inv.reserve(lead, 'weapon.service'), rounds); assert.ok(n.g.inv.weapons(lead).includes('weapon.service')); assert.equal(n.g.healthSys.state('player')!.hp, 61);
});
