import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { PendingAnswer } from '../src/ui/pendingAnswer';

test('a choice menu answers every caller exactly once: the pick, or null when superseded or hidden (engine, gameplay fh24)', () => {
  const heard: [string, string | null][] = [];
  const a = new PendingAnswer<string>();
  a.set((v) => heard.push(['elevator', v]));
  a.set((v) => heard.push(['newer menu', v]));      // a newer ask replaces it: the elevator hears null, not silence
  assert.deepEqual(heard, [['elevator', null]]);
  a.settle('floor3');                                 // the pick
  a.settle(null);                                     // a hide after the pick changes nothing
  assert.deepEqual(heard, [['elevator', null], ['newer menu', 'floor3']]);
  a.set((v) => heard.push(['covered', v]));
  a.settle(null);                                     // hidden under a screen opening over it
  assert.deepEqual(heard.at(-1), ['covered', null]);
  assert.equal(a.pending, false);
});

test('Choices wires it: ask() replaces through PendingAnswer, hide() answers null, pick() answers the pick once', () => {
  const src = fs.readFileSync(new URL('../src/ui/screens/Overlays.ts', import.meta.url), 'utf8');
  const cls = src.slice(src.indexOf('export class Choices'));
  assert.match(cls, /this\.show\(\); this\.answer\.set\(resolve/, 'ask: show (which hides a menu already open) then the new caller');
  assert.match(cls, /hide\(silent = false\) \{ super\.hide\(silent\); this\.dropKeys\(\); this\.answer\.settle\(null\); \}/, 'hide, silent or not, answers null');
  assert.match(cls, /pick\(id: string\) \{ const a = this\.answer; this\.answer = new PendingAnswer<string>\(\); this\.hide\(\); a\.settle\(id\); \}/, 'pick answers once, after the hide');
  assert.doesNotMatch(cls, /this\.resolve = resolve/, 'no bare overwrite of the resolver');
});
