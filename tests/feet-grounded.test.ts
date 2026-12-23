/**
 * Every lead and cast member on every idle clip keeps both feet within 10 cm of the ground (ball/foot joint over the
 * character's base), on flat ground and with a 0.85 m rail under either foot. M32 prow: the foot IK stood Teddy's
 * left foot on the rail, 0.7 m up (Character.FOOT_IK_MAX_STEP). tools/characters/feet-grounded.ts does the measuring.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';

test('cast × idle clips: both feet grounded, incl. a rail under one foot', () => {
  let out = '';
  try { out = execFileSync('npx', ['tsx', 'tools/characters/feet-grounded.ts', '--json'], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'], timeout: 600000 }); }
  catch (e) { out = String((e as { stdout?: string }).stdout ?? ''); }
  const j = JSON.parse(out.slice(out.indexOf('{'))) as { n: number; bad: { id: string; idle: string; l: number; r: number }[] };
  assert.ok(j.n > 100, `checked ${j.n} cast × idle × ground cases`);
  assert.deepEqual(j.bad.map((b) => `${b.id} ${b.idle} L${b.l.toFixed(2)} R${b.r.toFixed(2)}`), []);
});
