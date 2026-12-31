/** Who phones, drinks, pays or carries has the thing in his hand: the check on paper (tools/gameplay/propCheck.cjs) and the one in the running game (stageCheck.cjs). */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url), { lacks, run } = require('../tools/gameplay/propCheck.cjs'), { judge } = require('../tools/gameplay/stageCheck.cjs');

test('on paper: a note that puts an envelope in her hand wants one in `carries`; words without a thing want nothing', () => {
  assert.deepEqual(lacks('beside him with an envelope', undefined).map((q: { thing: string }) => q.thing), ['envelope']); assert.equal(lacks('beside him with an envelope', ['bank_envelope']).length, 0);
  assert.equal(lacks('in his shop doorway', undefined).length, 0); assert.equal(lacks('at the mailboxes', undefined).length, 0); assert.deepEqual(lacks('at the coffeehouse door with a coffee', []).map((q: { thing: string }) => q.thing), ['coffee']);
});
test('missions 13 to 22: what the stage can give is given (coffee has no prop yet)', () => {
  assert.deepEqual(run(13, 22).filter((q: { kind: string; text: string }) => q.kind === 'MISSING' && !/no such prop yet/.test(q.text)), []);
});
test('in the game: on the telephone without a receiver is a fault, with it none', () => {
  const lead = { who: 'char.nick_varelas', x: 0, y: 0, z: 0, tall: 1.6 }, q = { lead, speaker: lead, lens: { x: 0, y: 1.6, z: 2 }, people: [], slots: [], indoors: true, wall: false, wants: [{ who: lead.who, prop: 'phone_handset' }] };
  assert.deepEqual(judge({ ...q, hands: { [lead.who]: [] } }), ['char.nick_varelas has no phone_handset in his hand']); assert.deepEqual(judge({ ...q, hands: { [lead.who]: ['phone_handset'] } }), []);
  assert.deepEqual(judge({ ...q, speaker: null, hands: {} }), ['char.nick_varelas has no phone_handset in his hand', 'the speaker is nowhere']);
});
