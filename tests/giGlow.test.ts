import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';

// the bake worker's rectangle light against the closed form, through a tiny scene: a floor, and a marquee-like rectangle shining down on it
test('a glowing rectangle lights what is under it as the textbook says, and nothing behind it', { timeout: 60000 }, () => {
  const out = JSON.parse(execFileSync('npx', ['tsx', 'tools/gi/glowCheck.mts'], { encoding: 'utf8' })) as { under: number; exact: number; above: number; side: number };
  assert.ok(Math.abs(out.under / out.exact - 1) < 0.12, `under ${out.under}, exact ${out.exact}`); assert.equal(out.above, 0); assert.ok(out.side > 0 && out.side < out.under * 0.5);
  assert.ok(fs.existsSync('tools/gi/blocks.json'));
});
