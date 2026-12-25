import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { LINES, LINE_S, cardHtml, clockHands, cardBar, CARD_BAR_MAX } from '../src/ui/veilCard';

test('the card\'s bar never parks at the end before the cast is ready (live 3a883d02 sat at 0.9999)', () => {
  assert.equal(cardBar(0.9999, false), CARD_BAR_MAX);
  assert.equal(cardBar(1, false), CARD_BAR_MAX, 'not ready yet: still short of the end');
  assert.equal(cardBar(0.5, false), 0.5);
  assert.equal(cardBar(0, false), 0.04, 'a sliver from the start');
  assert.equal(cardBar(undefined, false), 0.04);
  assert.equal(cardBar(Number.NaN, false), 0.04);
  assert.equal(cardBar(0.3, true), 1, 'ready fills it');
});

test('the card animates on the compositor, not on a main-thread timer (it froze while the main thread was busy)', () => {
  const css = fs.readFileSync(new URL('../src/ui/gta.css', import.meta.url), 'utf8');
  assert.match(css, /\.t74-veil\.card \.vl-card \{ animation: vl-in [^}]*\.35s both; \}/, 'the fade-in is a CSS animation with its own delay');
  assert.match(css, /@keyframes vl-creep \{ from \{ transform: scaleX\(\.04\); \} to \{ transform: scaleX\(\.92\); \} \}/, 'the creep animates transform only');
  const idx = fs.readFileSync(new URL('../src/ui/index.ts', import.meta.url), 'utf8');
  assert.doesNotMatch(idx, /setTimeout\(\(\) => el\.classList\.add\('card'\)/, 'no timer decides when the card shows');
  const html = cardHtml({ day: 'Monday', hour: '8:15 P.M.', place: () => 'Madison Square' }, ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'], 0);
  assert.match(html, /vl-rule"><b><\/b><i><\/i>/, 'the creep layer is in the card');
  // never a still picture for 3 s: the second hand sweeps and the lines change, both by themselves
  assert.match(css, /\.vl-clock \.s \{[^}]*will-change: transform; animation: vl-sweep 60s linear infinite; \}/); assert.match(css, /@keyframes vl-sweep \{ to \{ transform: rotate\(360deg\); \} \}/);
  assert.equal(html.match(/<em /g)!.length, LINES); assert.ok(css.includes(`vl-line ${LINES * LINE_S}s linear infinite`), 'the lines take turns without a gap');
  assert.match(css, /\.cine-wait i::after \{[^}]*will-change: transform; animation: cw-run/);
});
test('the clock on the card shows the hour of the card', () => { assert.deepEqual(clockHands('8:15 P.M.'), { hour: 247.5, minute: 90 }); assert.deepEqual(clockHands('12:00 A.M.'), { hour: 0, minute: 0 }); });
