import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { lineIf, nextLine, walkDialogue } from '../meta/dialogueWalk';

const offer = { lines: [
  { id: 'l1', text: 'a' }, { id: 'l2', text: 'b' },
  { id: 'c1', choices: [{ text: 'No.', goto: 'l_hard' }, { text: 'Not tonight', goto: 'l_soft' }, { text: 'Who?', goto: 'l_who' }] },
  { id: 'l_hard', text: 'h' }, { id: 'l_hard2', text: 'h2', goto: 'l_end' },
  { id: 'l_soft', text: 's' }, { id: 'l_soft2', text: 's2', goto: 'l_end' },
  { id: 'l_who', text: 'w' }, { id: 'l_who2', text: 'w2', goto: 'l_end' },
  { id: 'l_end', text: 'e' },
] };

test('picked 0 → l_hard, l_hard2, l_end only (narrative pass13: every branch played)', () => {
  assert.deepEqual(walkDialogue(offer.lines, {}, () => 0), ['l1', 'l2', 'c1', 'l_hard', 'l_hard2', 'l_end']);
  assert.deepEqual(walkDialogue(offer.lines, {}, () => 1), ['l1', 'l2', 'c1', 'l_soft', 'l_soft2', 'l_end']);
  assert.deepEqual(walkDialogue(offer.lines, {}, () => 2), ['l1', 'l2', 'c1', 'l_who', 'l_who2', 'l_end']);
});

test('if: flag, negation, &&; a skipped line does not take its goto', () => {
  const f = { 'flag.a': true };
  assert.equal(lineIf('flag.a', f), true);
  assert.equal(lineIf('!flag.a', f), false);
  assert.equal(lineIf('!flag.b', f), true);
  assert.equal(lineIf('flag.a && !flag.b', f), true);
  assert.equal(lineIf('flag.a && flag.b', f), false);
  const lines = [{ id: 'x', if: 'flag.b', goto: 'z' }, { id: 'y', text: 'y' }, { id: 'z', text: 'z' }];
  assert.deepEqual(walkDialogue(lines, f), ['y', 'z']);
});

test('nextLine: unknown goto falls through; the end is -1; loops are bounded', () => {
  assert.equal(nextLine([{ id: 'a', goto: 'nope' }, { id: 'b' }], 0), 1);
  assert.equal(nextLine([{ id: 'a' }], 0), -1);
  assert.ok(walkDialogue([{ id: 'a', goto: 'b' }, { id: 'b', goto: 'a' }], {}).length <= 8);
});

test('every shipped dialogue: each choice branch reaches the end without running into a sibling branch', () => {
  const dir = path.join(import.meta.dirname, '../../../content/dialogue');
  if (!fs.existsSync(dir)) return;
  let scripts = 0, bleed: string[] = [];
  for (const f of fs.readdirSync(dir).filter((x) => x.endsWith('.json'))) {
    const d = JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8'));
    const lines = d.lines as { id: string; choices?: { goto?: string }[] }[] | undefined;
    if (!Array.isArray(lines)) continue;
    const cl = lines.find((l) => l.choices?.length && l.choices.every((c) => c.goto)); if (!cl) continue;
    scripts++;
    const heads = new Set(cl.choices!.map((c) => c.goto!));
    cl.choices!.forEach((c, k) => {
      const walked = walkDialogue(lines as never, {}, (id) => (id === cl.id ? k : 0));
      const others = walked.filter((id) => heads.has(id) && id !== c.goto);
      if (others.length) bleed.push(`${f} choice ${k} → also ${others.join(',')}`);
    });
  }
  assert.ok(scripts > 0);
  assert.deepEqual(bleed, [], `branches that still run into a sibling (content: last line needs goto): ${bleed.slice(0, 10).join('; ')}`);
});
