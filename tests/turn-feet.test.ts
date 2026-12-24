/**
 * Standing turns step (oversight: walkers' feet should step through sim's rate-limited turns, up to 7 rad/s). Teddy is
 * turned ±90° and ±180° at 2, 4 and 7 rad/s by tools/characters/turn-feet.ts. Before the turn stepper (Character.footIK),
 * the idle's foot locks never let go: feet stayed where they were, the legs wrung 95-180° round, and planted feet spun
 * 157-177° on the spot. Each turn must now take steps, keep planted feet still, keep the legs from wringing past a ball
 * pivot, keep the legs uncrossed (ankles >= 3 cm apart across the hips' line), and end with the feet squared to the new
 * heading; and standing still must not shuffle. Each turn is measured from four idle phases, the worst kept.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';

test('standing turns: the feet step, planted feet hold, legs never wring, feet end square; no steps standing still', () => {
  let out = '';
  try { out = execFileSync('npx', ['tsx', 'tools/characters/turn-feet.ts', '--json'], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'], timeout: 600000 }); }
  catch (e) { out = String((e as { stdout?: string }).stdout ?? ''); }
  const j = JSON.parse(out.slice(out.indexOf('{'))) as { rows: { turn: number; rate: number; steps: { l: number; r: number }; plantSlide: number; plantSpin: number; twist: number; endErr: number; cross: number }[]; still: Record<string, number> };
  assert.equal(j.rows.length, 12);
  const bad = j.rows.filter((r) => r.steps.l + r.steps.r < 2 || r.plantSlide >= 5 || r.twist >= 55 || r.endErr >= 15 || r.cross < 3)
    .map((r) => `${r.turn}° @${r.rate}: steps ${r.steps.l}+${r.steps.r}, slide ${r.plantSlide} cm, twist ${r.twist}°, end ${r.endErr}°, ankle gap ${r.cross} cm`);
  assert.deepEqual(bad, []);
  assert.deepEqual(Object.values(j.still).filter((n) => n > 0), [], `steps while standing still: ${JSON.stringify(j.still)}`);
});
