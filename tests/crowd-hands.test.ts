/** Where hands end up in the baked clips: smokers, drinkers and eaters reach their mouth, an umbrella is held in front of the right shoulder. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { BodyModel } from '../src/characters/body/BodyModel';
import { AnimLibrary } from '../src/characters/anim/AnimLibrary';
import { registerAuthored } from '../src/characters/anim/authored';
import { formatReady } from '../src/characters/format';
import { computeTemplate } from '../src/characters/crowd/templateBuild';
import { CROWD_INDEX, NB } from '../src/characters/crowd/bake';
import { JOINT_INDEX as JI } from '../src/characters/rig';

test('hands go where the clip says, whatever the relaxed arm is', async () => {
  await formatReady(); const rd = (f: string) => { const b = fs.readFileSync(f); return b.buffer.slice(b.byteOffset, b.byteOffset + b.length) as ArrayBuffer; };
  const body = new BodyModel(rd('public/characters/body.bin')), lib = new AnimLibrary(); lib.addContainer(rd('public/characters/anims.bin')); registerAuthored(lib);
  const r = computeTemplate(body, lib, { i: 0, seed: 101, kind: 'general', ctx: { archetype: 'npc.commuter' }, police: false, actions: 99, kits: false, bare: true }, () => undefined), D = r.baked.data, H = r.appearance.stature;
  assert.equal(r.lods.length, 0); // bare: walks only
  const at = (f: number, j: string, p: number[]) => [0, 1, 2].map((a) => { const q = f * NB * 12 + CROWD_INDEX[JI[j]] * 12 + a * 4; return D[q] * p[0] + D[q + 1] * p[1] + D[q + 2] * p[2] + D[q + 3]; });
  const near: Record<string, number> = {}; let o = 0;
  for (const c of r.baked.clips) {
    for (let k = 0; k < c.frames; k++) {
      const fist = at(o + k, 'hand_r', r.grip), mouth = at(o + k, 'Head', [0, H * 0.875, 0.11]);
      near[c.name] = Math.min(near[c.name] ?? 9, Math.hypot(...fist.map((x, i) => x - mouth[i])));
      if (/_umb$/.test(c.name)) assert.ok(fist[0] < -0.08 && fist[0] > -0.3 && fist[1] > 0.6 * H && fist[1] < 0.76 * H && fist[2] > 0.1, `${c.name} ${k}: ${fist.map((x) => x.toFixed(2))}`);
    }
    o += c.frames;
  }
  for (const c of ['smoke', 'walk_sip']) assert.ok(near[c] < 0.17, `${c}: the fist comes no nearer the mouth than ${(near[c] * 100).toFixed(0)} cm`);
});
