/** The table of the crowd's walks is one texture. Wider or taller than a graphics card takes, it is refused whole and every body in the
 *  street vanishes, with nothing but a console warning (24 Dec: High, 90 people, captured walks). 8192 is what every WebGL2/WebGPU card does. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { atlasCols } from '../src/characters/crowd/CrowdRenderer';
import { ATLAS_ROWS, BONE_TEXELS } from '../src/characters/crowd/crowdMaterial';
import fs from 'node:fs';
import { rects, sendRows } from '../src/characters/crowd/atlasRows';
import { boneTexels, half, packFrames, CROWD_JOINTS, SKIRT_SLOTS, NB, unpackSqueeze } from '../src/characters/crowd/bake';
import { BodyModel } from '../src/characters/body/BodyModel';
import { AnimLibrary } from '../src/characters/anim/AnimLibrary';
import { registerAuthored } from '../src/characters/anim/authored';
import { formatReady } from '../src/characters/format';
import { computeTemplate } from '../src/characters/crowd/templateBuild';
import { adultSeed } from '../src/characters/body/adult';
import { generateAppearance } from '../src/characters/body/appearance';
import { generateOutfit } from '../src/characters/wardrobe/outfit';
import { DataUtils } from 'three';

test('the walk table fits every graphics card, up to 300 bodies', () => {
  assert.ok(ATLAS_ROWS <= 8192, `${ATLAS_ROWS} rows`);
  assert.ok(atlasCols(300) * NB * BONE_TEXELS <= 8192, `${atlasCols(300) * NB * BONE_TEXELS} wide`);
});

test("the packed table poses a body as the matrices do: within 8 mm, a long skirt in a lap within 5 cm", async () => {
  await formatReady(); const rd = (f: string) => { const b = fs.readFileSync(f); return b.buffer.slice(b.byteOffset, b.byteOffset + b.length) as ArrayBuffer; };
  const body = new BodyModel(rd('public/characters/body.bin')), lib = new AnimLibrary(); lib.addContainer(rd('public/characters/anims.bin')); lib.addContainer(rd('public/characters/moves.bin')); registerAuthored(lib);
  let skirts = 0, rows = 0, n = 0; const h = (v: number) => DataUtils.fromHalfFloat(DataUtils.toHalfFloat(v));
  for (let k = 0; k < 12; k++) {
    const seed = adultSeed(9000 + k * 77), a = generateAppearance(seed), o = generateOutfit(seed ^ 0x5bd1e995, { sex: a.sex, age: a.age, archetype: 'npc.shopper' }); if (k > 3 && o.bottom.kind !== 'skirt') continue;
    const r = computeTemplate(body, lib, { i: k, seed, kind: 'general', ctx: { archetype: 'npc.shopper' }, police: false, actions: 8, kits: false } as never, () => null as never), D = r.baked.data; if (o.bottom.kind === 'skirt') skirts++; rows += r.baked.frames; n++;
    const R = body.evaluate({ ...a.body, stature: a.stature }).joints, sk = o.bottom.kind === 'skirt'; let worst = 0, lap = 0; for (let f = 0; f < r.baked.frames; f++) for (let b = 0; b < NB; b++) {
      const s = (f * NB + b) * 12, t = (boneTexels(D, s, undefined, sk && SKIRT_SLOTS.has(b)) as number[]).map(h), q = unpackSqueeze(t[7]); assert.ok(Number.isInteger(t[7]) && t[7] < 2048);
      const J = CROWD_JOINTS[b] * 3; for (const p of sk && SKIRT_SLOTS.has(b) ? [[0.15, 0.6, 0.1], [-0.12, 0.75, -0.12]] : [[0.12, 0, 0.05], [-0.05, 0.12, 0], [0, -0.2, -0.05]].map((v) => v.map((c, i) => c + R[J + i]))) { const v = p.map((c, i) => c * q[i]), c = (x: number[], y: number[]) => [x[1] * y[2] - x[2] * y[1], x[2] * y[0] - x[0] * y[2], x[0] * y[1] - x[1] * y[0]], u = c(t, v).map((e) => 2 * e), w = c(t, u); let e = 0; for (let i = 0; i < 3; i++) e += (v[i] + u[i] * t[3] + w[i] + t[4 + i] - (D[s + i * 4] * p[0] + D[s + i * 4 + 1] * p[1] + D[s + i * 4 + 2] * p[2] + D[s + i * 4 + 3])) ** 2; if (t[7]) lap = Math.max(lap, Math.sqrt(e)); else worst = Math.max(worst, Math.sqrt(e)); }
    }
    console.log(`${o.bottom.kind}: ${r.baked.frames} rows, worst ${(worst * 1000).toFixed(1)} mm, lap ${(lap * 1000).toFixed(0)} mm`); assert.ok(worst < 0.008 && lap < 0.05, `${worst} ${lap}`); 
  }
  console.log(`${skirts} in skirts, ${(rows / n).toFixed(0)} rows a body`); assert.ok(skirts > 0);
});

test('the table packed in the worker is the one three would make, and only its new rows go to the card', () => {
  for (let k = 0; k < 200000; k++) { const v = (Math.random() - 0.5) * 2 ** (Math.random() * 44 - 28); assert.equal(half(v), DataUtils.toHalfFloat(v), `${v}`); } for (const v of [0, -0, 1, -1, 65504, 2047, 6e-8, 1e-9]) assert.equal(half(v), DataUtils.toHalfFloat(v));
  const D = new Float32Array(3 * NB * 12).map((_, i) => (i % 5 === 0 ? 1 : 0.1 * Math.sin(i))), t = packFrames(D, 3, false); for (let f = 0; f < 3; f++) for (let b = 0; b < NB; b++) assert.deepEqual([...t.subarray((f * NB + b) * 8, (f * NB + b + 1) * 8)], (boneTexels(D, (f * NB + b) * 12) as number[]).map((v) => DataUtils.toHalfFloat(v)));
  // frames that run past the foot of a column go on at the top of the next
  const q = rects(new Uint16Array(10 * 6 * 4), 2 * 100 - 4, 10, 100, 6); assert.deepEqual(q.map((r) => [r.x, r.y, r.w, r.h, r.data.length]), [[6, 96, 6, 4, 96], [12, 0, 6, 6, 144]]);
  // nothing is sent past an upload three still owes, or before the texture is there
  const sent: unknown[] = [], tex = { version: 3 } as never, known = { version: 2, initialized: true }, r = { _textures: { get: () => known }, backend: { isWebGPUBackend: true, device: { queue: { writeTexture: (...a: unknown[]) => sent.push(a) } }, get: () => ({ texture: {} }) } };
  assert.equal(sendRows(null, tex, q), false); assert.equal(sendRows(r, tex, q), false); known.version = 3; assert.equal(sendRows(r, tex, q), true); assert.equal(sent.length, 2);
});
