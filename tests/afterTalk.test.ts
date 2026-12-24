import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { AfterTalk, type AfterTalkFile } from '../src/engine/AfterTalk';
const FILE = JSON.parse(fs.readFileSync('content/after_talk.json', 'utf8')) as AfterTalkFile;

test('bystanders: two exchanges an event with a breath between, none far off or over a scene, and all six before one comes again', () => {
  const a = new AfterTalk(FILE, () => 0.5); assert.equal(a.told('shot', 0, 40, false), null, 'too far'); assert.equal(a.told('shot', 0, 5, true), null, 'a scene');
  const one = a.told('shot', 0, 5, false); assert.ok(one); assert.equal(a.told('shot', 3, 5, false), null, 'they let each other finish'); const two = a.told('shot', 30, 5, false); assert.ok(two && two !== one); assert.equal(a.told('shot', 60, 5, false), null, 'enough about that one');
  const all = new Set([one, two]); for (let k = 1; k < 3; k++) for (const s of [0, 40]) all.add(a.told('shot', k * 400 + s, 5, false)); assert.equal(all.size, 6);
});
test('every word the sim has for what happened has its talks, and every talk its script', () => {
  for (const c of ['shot', 'punch', 'gun', 'car', 'down']) assert.ok(new AfterTalk(FILE).told(c, 0, 1, false), c);
  for (const t of FILE.talk!) assert.ok(fs.existsSync(`content/dialogue/${t.script.replace(/^dlg\./, '')}.json`), t.script);
});
