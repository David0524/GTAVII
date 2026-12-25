import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { leadHead } from '../src/engine/warmLead';

test("the lead's build waits for his head; a lost download does not hold him for ever", async () => {
  let done!: () => void, over = false;
  const p = leadHead({ ensureCastHeads: () => new Promise<void>((r) => { done = r; }) }, 'char.teddy_arce').then(() => { over = true; });
  await new Promise((r) => setImmediate(r)); assert.equal(over, false); done(); await p; assert.equal(over, true);
  await leadHead({ ensureCastHeads: () => new Promise<void>(() => {}) }, 'x', 5); await leadHead({ ensureCastHeads: () => Promise.reject(new Error('404')) }, 'x'); await leadHead({}, 'x');
});
test('main.ts waits for the head and then builds the lead', () => {
  assert.match(readFileSync('src/main.ts', 'utf8'), /await leadHead\(f, party\.activeId\);\s*spawnLeadBody\(\);/);
});
test('the engine spawns nobody by name without waiting for the head', () => {
  const files = ['src/main.ts', ...readdirSync('src/engine').filter((n) => n.endsWith('.ts') && n !== 'warmLead.ts').map((n) => `src/engine/${n}`)];
  for (const p of files) for (const l of readFileSync(p, 'utf8').split('\n')) if (/\bf\.spawn\(|chars!?\??\.spawn\(/.test(l)) assert.match(l, /spawnAsync \?/, `${p}: ${l.trim().slice(0, 120)}`);
});
