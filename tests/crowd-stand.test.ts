/** Standing beyond the near ring (crowd/bake.ts idle, look): filmed stands, each their own, that loop without a jump; a look begins and ends as the
 *  standing begins; and nobody leans on a wall that isn't there. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { bakeTemplate, NB } from '../src/characters/crowd/bake';
import { AnimLibrary } from '../src/characters/anim/AnimLibrary';
import { registerAuthored } from '../src/characters/anim/authored';
import { formatReady, readContainer } from '../src/characters/format';

test('the stands loop, a look fits between two of them, and people stand differently', async () => {
  await formatReady(); const rd = (f: string) => { const b = fs.readFileSync(f); return b.buffer.slice(b.byteOffset, b.byteOffset + b.length) as ArrayBuffer; };
  const lib = new AnimLibrary(); lib.addContainer(rd('public/characters/anims.bin')); lib.addContainer(rd('public/characters/moves.bin')); registerAuthored(lib);
  const rest = new Float32Array((readContainer(rd('public/characters/body.bin')).meta as { restJoints: number[][] }).restJoints.flat()), firsts: Float32Array[] = [], per = NB * 12;
  // (rows of a 3 × 4 matrix from the rest pose: how far a point 1 m up its bone goes is close enough)
  const far = (a: Float32Array, b: Float32Array) => { let w = 0; for (let j = 0; j < NB; j++) { let d = 0; for (let r = 0; r < 3; r++) { const o = j * 12 + r * 4; d += (a[o + 1] + a[o + 3] - b[o + 1] - b[o + 3]) ** 2; } w = Math.max(w, Math.sqrt(d)); } return w; };
  for (let i = 0; i < 12; i++) {
    const k = bakeTemplate(lib, rest, { stride: 1, swing: 1, bounce: 1, slump: 0.2, age: 30 + i * 3, heat: 0.6, formal: false, sex: i % 2 ? 'f' : 'm' } as never, 'general', { index: i, extra: 8 });
    const at = (name: string) => { let o = 0; for (const c of k.clips) { if (c.name === name) return Array.from({ length: c.frames }, (_, f) => k.data.subarray((o + f) * per, (o + f + 1) * per)); o += c.frames; } return assert.fail(name); };
    const idle = at('idle'), look = at('look'); let step = 0; for (let f = 1; f < idle.length; f++) step = Math.max(step, far(idle[f - 1], idle[f]));
    const seam = far(idle[idle.length - 1], idle[0]); assert.ok(seam <= Math.max(0.03, step * 1.2), `${i}: jumps ${(seam * 100).toFixed(1)} cm where the loop closes, ${(step * 100).toFixed(1)} elsewhere`);
    assert.ok(far(look[0], idle[0]) < 0.005 && far(look[look.length - 1], idle[0]) < 0.005, `${i}: the look begins ${(far(look[0], idle[0]) * 100).toFixed(1)} cm away`);
    let turn = 0; for (const f of look) turn = Math.max(turn, far(f, look[0])); assert.ok(turn > 0.05, `${i}: looks nowhere`); firsts.push(idle[0].slice());
  }
  let kinds = 0; firsts.forEach((a, i) => { if (firsts.slice(0, i).every((b) => far(a, b) > 0.03)) kinds++; }); console.log(`${kinds} ways of standing among 12`); assert.ok(kinds >= 4);
});
test('waiting is standing, not leaning', () => { const s = fs.readFileSync('src/characters/crowd/CrowdRenderer.ts', 'utf8'); assert.match(s, /\[\/loiter\|wait\/, 'idle'\]/); });
