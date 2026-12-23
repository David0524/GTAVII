import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { cardBar, CARD_BAR_MAX } from '../src/ui/veilCard';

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
  assert.match(css, /\.t74-veil\.card \.vl-card \{ animation: vl-in [^}]*\.7s both; \}/, 'the fade-in is a CSS animation with its own delay');
  assert.match(css, /@keyframes vl-creep \{ from \{ transform: scaleX\(\.04\); \} to \{ transform: scaleX\(\.92\); \} \}/, 'the creep animates transform only');
  const idx = fs.readFileSync(new URL('../src/ui/index.ts', import.meta.url), 'utf8');
  assert.doesNotMatch(idx, /setTimeout\(\(\) => el\.classList\.add\('card'\)/, 'no timer decides when the card shows');
  assert.match(idx, /vl-rule"><b><\/b><i><\/i>/, 'the creep layer is in the card');
});
