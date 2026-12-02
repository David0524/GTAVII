import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { Places, type PlaceRec } from '../src/mission/places';
import { MissionRuntime, type MissionDef, type MissionHost, type NarrativeState } from '../src/mission/MissionRuntime';

const streets = JSON.parse(fs.readFileSync('public/data/streets.json', 'utf8'));
const world = JSON.parse(fs.readFileSync('public/data/world.json', 'utf8'));
const placeRecs = new Map((JSON.parse(fs.readFileSync('content/places.json', 'utf8')).places as PlaceRec[]).map((p) => [p.id, p]));
const places = new Places(streets, placeRecs, new Map(world.heroes.map((h: { id: string }) => [h.id, h])));

test('retry (gameplay request 20): checkpoint at start, mid-objective resume, heard lines skipped, cleared on pass', async () => {
  const at = places.resolve('Broadway & W 34th St')!;
  const def: MissionDef = { id: 'mission.test_retry', title: 'Retry', start: { type: 'auto', at: 'Broadway & W 34th St' },
    objectives: [{ id: 'o1', type: 'dialogue', script: 'dlg.x' }, { id: 'o2', type: 'follow', to: 'Broadway & W 34th St', radius: 5 }, { id: 'o3', type: 'goto', to: 'Broadway & W 34th St' }] };
  const st: NarrativeState = { act: 1, flags: {}, missions: {}, relationships: {} };
  const p = { x: 9999, z: 9999, lead: 'char.teddy_arce', inCar: false, interior: null as string | null };
  const log: string[] = [], heard = new Set<string>();
  const host: MissionHost = {
    player: () => p, clock: () => ({ minutes: 720, date: '1974-06-21' }), state: () => st,
    loadDialogue: async () => ({ lines: [{ id: 'l1', text: 'Hello.' }, { id: 'l2', text: 'Again.' }] }),
    say: async (l) => { log.push(`say ${l.id}`); }, choose: async () => '0',
    objective: () => {}, notify: () => {}, discover: () => {}, missionEnd: (e) => log.push(`end ${e.result}`), addMoney: () => {},
    checkpoint: () => log.push('checkpoint'), clearCheckpoint: () => log.push('clear'),
    midCheckpoint: (o, t) => { if (o.id === 'o2' && t >= 3 && !log.includes('mid')) log.push('mid'); },
    heard: (k) => heard.add(k), skip: (k) => heard.has(k),
  };
  const rt = new MissionRuntime(host, places, new Map([[def.id, def]]), [], placeRecs);
  const tick = async (n: number) => { for (let k = 0; k < n; k++) { rt.update(1); await new Promise((r) => setTimeout(r, 0)); } };
  p.x = at.x; p.z = at.z + 30; await tick(6); // start, dialogue, into the follow (target 30 m away)
  assert.ok(log[0] === 'checkpoint' && log.includes('say l1') && log.includes('say l2') && log.includes('mid'), log.join(','));
  rt.fail('Wasted');
  assert.equal(rt.active, null);
  log.length = 0;
  assert.ok(rt.retry({ objective: 'o2', elapsed: 42 }));
  assert.equal(rt.active?.def.objectives[rt.active.idx].id, 'o2');
  assert.ok(rt.active!.t >= 42);
  assert.ok(!log.includes('checkpoint'), 'a retry keeps the original checkpoint');
  p.z = at.z; await tick(4);
  assert.ok(log.includes('clear') && log.at(-1) === 'end passed', log.join(','));
  // retry from the start re-plays dialogue but skips lines already heard
  const rt2 = new MissionRuntime(host, places, new Map([['mission.t2', { ...def, id: 'mission.t2' }]]), [], placeRecs);
  p.z = at.z + 30; log.length = 0; for (let k = 0; k < 3; k++) { rt2.update(1); await new Promise((r) => setTimeout(r, 0)); }
  rt2.fail('Wasted'); log.length = 0; rt2.retry(null); await new Promise((r) => setTimeout(r, 0)); await new Promise((r) => setTimeout(r, 0));
  assert.ok(!log.includes('say l1'), `heard lines skipped on retry: ${log.join(',')}`);
});
