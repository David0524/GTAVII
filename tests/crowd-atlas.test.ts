/** The table of the crowd's walks is one texture. Wider or taller than a graphics card takes, it is refused whole and every body in the
 *  street vanishes, with nothing but a console warning (24 Dec: High, 90 people, captured walks). 8192 is what every WebGL2/WebGPU card does. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { atlasCols } from '../src/characters/crowd/CrowdRenderer';
import { ATLAS_ROWS, BONE_TEXELS } from '../src/characters/crowd/crowdMaterial';
import fs from 'node:fs';
import { boneTexels, CROWD_JOINTS, SKIRT_SLOTS, NB, unpackSqueeze } from '../src/characters/crowd/bake';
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
