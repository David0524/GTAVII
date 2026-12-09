import { test } from 'node:test';
import assert from 'node:assert/strict';
import { rig } from './harness';
import { wireContentTriggers } from '../integration/contentTriggers';

const files = {
  '/content/triggers/grate_chelsea.json': { id: 'trigger.grate_chelsea', volume: { at: 'here', radius: 10 }, when: { flags: [], time: ['07:00', '02:00'], weather: ['any'] }, once: false, cooldownMin: 240, do: [{ type: 'overhear', script: 'dlg.amb_grate_chelsea', radius: 10, falloff: 'soft' }] },
  '/content/triggers/enc_doorman.json': { id: 'trigger.enc_doorman', volume: { at: 'there', radius: 15 }, when: { flags: [], time: ['00:00', '23:59'], weather: ['any'], notDuringMission: true }, once: true, cooldownMin: 0, do: [{ type: 'encounter', spec: 'enc.doorman' }] },
  '/content/triggers/nowhere.json': { id: 'trigger.nowhere', volume: { at: 'unknown place', radius: 10 }, when: {}, once: false, do: [{ type: 'overhear', script: 'x' }] },
};

test('narrative trigger files run live: overhear goes to audio and frees its slot when the line ends; encounters start and end; unresolvable spots are dropped', async () => {
  const r = rig();
  const heard: any[] = [], started: any[] = []; let finishLine: (() => void) | null = null, endEnc: (() => void) | null = null;
  const n = wireContentTriggers(r.g, {
    files, resolve: (ref) => (ref === 'here' ? [3, 0] : ref === 'there' ? [500, 500] : null), weather: () => 'clear', flag: () => false,
    overhear: (o) => { heard.push(o); return new Promise<void>((res) => { finishLine = res; }); },
    encounter: (spec, spot, done) => { started.push({ spec, spot }); endEnc = done; },
  });
  assert.equal(n, 2, 'two triggers with resolvable spots');
  r.step(2);
  assert.equal(heard.length, 1); assert.equal(heard[0].script, 'dlg.amb_grate_chelsea'); assert.deepEqual(heard[0].at, [3, 0]);
  assert.ok(r.g.randomEvents.live.has('trigger.grate_chelsea'), 'its slot is held while the line plays');
  finishLine!(); await new Promise((res) => setTimeout(res, 0));
  assert.ok(!r.g.randomEvents.live.has('trigger.grate_chelsea'), 'freed when the line ends');
  // walk to the doorman: the encounter starts with its spec and spot, and frees its slot on done
  r.pos[0] = 500; r.pos[2] = 500; r.step(2);
  assert.deepEqual(started, [{ spec: 'enc.doorman', spot: [500, 500] }]);
  endEnc!(); assert.ok(!r.g.randomEvents.live.has('trigger.enc_doorman'));
});
