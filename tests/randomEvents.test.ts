/**
 * Gameplay request 25: narrative's trigger files reach the live game. The real gameplay RandomEvents fires a real
 * trigger file (content/triggers); the engine glue starts the overhear / encounter and reports the end back.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { RandomEvents, fromContentTrigger } from '../src/gameplay/meta/randomEvents';
import { bindRandomEvents, type RandomEventNotice } from '../src/engine/RandomEventGlue';

const files = readdirSync('content/triggers').filter((f) => f.endsWith('.json')).map((f) => JSON.parse(readFileSync(`content/triggers/${f}`, 'utf8')));
const PLACES: Record<string, { x: number; z: number }> = {};
const resolve = (ref: string) => (PLACES[ref] ??= { x: Object.keys(PLACES).length * 1000, z: 0 }); // every ref somewhere distinct

function rig() {
  const ev = new RandomEvents(), ended: string[] = [], notices: RandomEventNotice[] = [];
  let t = 0, me = { x: 0, z: 0 }, running: string | null = null, idx = 0, stops = 0;
  const subs: Record<string, ((e: { id: string }) => void)[]> = { subtitle: [], subtitleEnd: [] };
  const g = {
    loadContentTriggers: (list: readonly unknown[], r: (ref: string) => [number, number] | null) => ev.load(list.map((x) => fromContentTrigger(x as never, r)).filter(Boolean) as never),
    bindTriggerState: () => undefined,
    randomEventEnded: (id: string) => { ended.push(id); return ev.ended(id); },
  };
  const R = bindRandomEvents({
    g, files, resolve, flag: () => false, weather: () => 'clear', listener: () => me, groundY: () => 0, now: () => t,
    beginEncounter: (spec) => { if (running) return false; running = spec; idx = 0; return true; },
    encounterState: (spec) => ({ running: running === spec, started: running === spec && idx > 0 }),
    abandonEncounter: () => { running = null; },
    overhear: () => ({ stop: () => { stops++; } }),
    onDialogue: (k, cb) => subs[k].push(cb),
  });
  return {
    ev, R, ended, notices, subs,
    at(p: { x: number; z: number }) { me = p; }, tick(s: number) { t += s; R.update(s); },
    finish() { running = null; }, advance() { idx++; }, get stops() { return stops; }, get running() { return running; },
  };
}

test('every trigger file with a resolvable place loads', () => {
  const r = rig();
  assert.ok(r.R.loaded >= files.length - 2, `${r.R.loaded} of ${files.length}`);
  assert.equal(r.R.log[0].what, 'loaded');
});

test('an overhear plays at its spot and ends when its lines run out', () => {
  const r = rig(), grate = files.find((f) => f.id === 'trigger.grate_penn');
  const at = resolve(grate.do[0].at);
  r.R.onNotice({ kind: 'randomEvent', id: grate.id, spot: [at.x, at.z], do: grate.do });
  assert.equal(r.R.live.size, 1);
  r.at(at);
  for (const k of [1, 2]) { r.subs.subtitle.forEach((f) => f({ id: `${grate.do[0].script}/l${k}#${k}` })); r.tick(3); r.subs.subtitleEnd.forEach((f) => f({ id: `${grate.do[0].script}/l${k}#${k}` })); r.tick(1); }
  assert.deepEqual(r.ended, []); // still inside the quiet gap
  r.tick(7);
  assert.deepEqual(r.ended, [grate.id]);
  assert.equal(r.stops, 1);
  assert.match(r.R.log.at(-1)!.detail!, /2 lines/);
});

test('an overhear the listener walks away from is stopped and freed', () => {
  const r = rig(), grate = files.find((f) => f.id === 'trigger.grate_penn');
  const at = resolve(grate.do[0].at);
  r.R.onNotice({ kind: 'randomEvent', id: grate.id, spot: [at.x, at.z], do: grate.do });
  r.at({ x: at.x + 200, z: at.z });
  for (let i = 0; i < 50; i++) r.tick(1);
  assert.deepEqual(r.ended, [grate.id]);
});

test('an encounter begins at the fired spot, ends with its mission, and is dropped if never reached', () => {
  const r = rig(), mug = files.find((f) => f.id === 'trigger.enc_ev_mugging');
  r.R.onNotice({ kind: 'randomEvent', id: mug.id, spot: [10, 20], do: mug.do });
  assert.equal(r.running, 'mission.side_ev_mugging');
  r.at({ x: 10, z: 20 }); r.advance(); r.tick(1);
  assert.deepEqual(r.ended, []);
  r.finish(); r.tick(1);
  assert.deepEqual(r.ended, [mug.id]);
  // second firing: the player leaves before the first objective
  r.R.onNotice({ kind: 'randomEvent', id: mug.id, spot: [10, 20], do: mug.do });
  r.at({ x: 500, z: 20 }); r.tick(1);
  assert.equal(r.running, null);
  assert.deepEqual(r.ended, [mug.id, mug.id]);
});

test('an encounter that cannot begin (a story mission running) frees the slot at once', () => {
  const r = rig(), mug = files.find((f) => f.id === 'trigger.enc_ev_mugging');
  r.R.onNotice({ kind: 'randomEvent', id: 'a', spot: [0, 0], do: mug.do });
  r.R.onNotice({ kind: 'randomEvent', id: mug.id, spot: [0, 0], do: mug.do });
  assert.deepEqual(r.ended, [mug.id]);
});
