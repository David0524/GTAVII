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

test('area glow files: read, and a bad entry is refused by name', async () => {
  const { areaGlows } = await import('../tools/gi/scene.mts'), fs = await import('node:fs'), os = await import('node:os'), path = await import('node:path');
  const d = fs.mkdtempSync(path.join(os.tmpdir(), 'glow-')), g = { x: 1, y: 3, z: 2, u: [4, 0, 0], v: [0, 2, 0], n: [0, 0, 1], rgb: [0.8, 0.9, 1] };
  fs.writeFileSync(path.join(d, 'a.json'), JSON.stringify([g])); assert.deepEqual(areaGlows(d), [g]);
  fs.writeFileSync(path.join(d, 'b.json'), JSON.stringify([{ ...g, n: [1, 0, 0] }])); assert.throws(() => areaGlows(d), /b\.json, entry 0/); assert.deepEqual(areaGlows(path.join(d, 'none')), []);
});
