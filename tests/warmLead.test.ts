import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three/webgpu';
import { readFileSync, readdirSync } from 'node:fs';
import { warmLead } from '../src/engine/warmLead';

test("the warm-up's lead waits for his head; a lost download does not hold him for ever", async () => {
  const log: string[] = [], g = new THREE.Group(); let done!: () => void;
  const f = { spawn: () => { log.push('spawn'); return 1; }, ensureCastHeads: () => new Promise<void>((r) => { done = () => { log.push('head'); r(); }; }) };
  const p = warmLead(f, g, 'char.teddy_arce'); await new Promise((r) => setImmediate(r)); assert.deepEqual(log, []); done(); await p; assert.deepEqual(log, ['head', 'spawn']);
  await warmLead({ ...f, ensureCastHeads: () => new Promise<void>(() => {}) }, g, 'x', 5); await warmLead({ ...f, ensureCastHeads: () => Promise.reject(new Error('404')) }, g, 'x'); assert.equal(log.length, 4);
});
test('the engine spawns nobody by name without waiting for the head', () => {
  const files = ['src/main.ts', ...readdirSync('src/engine').filter((n) => n.endsWith('.ts') && n !== 'warmLead.ts').map((n) => `src/engine/${n}`)];
  for (const p of files) for (const l of readFileSync(p, 'utf8').split('\n')) if (/\bf\.spawn\(|chars!?\??\.spawn\(/.test(l)) assert.match(l, /spawnAsync \?/, `${p}: ${l.trim().slice(0, 120)}`);
});
