import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CREDITS } from '../src/ui/data/credits';
import { CHARACTER_CREDITS_HTML } from '../src/characters/credits';

const shown = CREDITS.flatMap((c) => c.lines.map((l) => `${l.role ?? ''} ${l.text}`)).join('\n');

test('every CC-BY work the characters credit ("title" by author) is in the in-game credits (licence obligation)', () => {
  const works = [...CHARACTER_CREDITS_HTML.matchAll(/"([^"]+)" by ([A-Za-z0-9_]+)/g)].map((m) => [m[1], m[2]]);
  assert.ok(works.length >= 2, 'expected the CC-BY works in CHARACTER_CREDITS_HTML');
  for (const [title, author] of works) {
    assert.ok(shown.includes(`"${title}"`), `missing "${title}"`);
    assert.ok(shown.includes(author), `missing ${author}`);
  }
  for (const lic of CHARACTER_CREDITS_HTML.matchAll(/CC BY( [0-9.]+)?/g)) assert.ok(shown.includes(lic[0]), `missing ${lic[0]}`);
  assert.ok(/modified/.test(shown) && /do not endorse/.test(shown));
});

test('the MIT and Apache notices for what ships are named', () => {
  for (const n of ['ICT-FaceKit', 'Rocketbox', 'Basis Universal', 'three.js', 'Rapier', 'Kokoro']) assert.ok(shown.includes(n), n);
});
