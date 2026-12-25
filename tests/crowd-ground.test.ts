/** The falls and get-ups the crowd draws from its atlas: down at the end of a fall, on the right side, and up at the end of getting up. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { BodyModel } from '../src/characters/body/BodyModel';
import { AnimLibrary } from '../src/characters/anim/AnimLibrary';
import { registerAuthored } from '../src/characters/anim/authored';
import { formatReady } from '../src/characters/format';
import { computeTemplate } from '../src/characters/crowd/templateBuild';
import { CROWD_INDEX, CORE_CLIPS } from '../src/characters/crowd/bake';
import { JOINT_INDEX as JI } from '../src/characters/rig';

test('falls end lying, get-ups end standing, forward falls on the front', async () => {
  await formatReady();
  const rd = (f: string) => { const b = fs.readFileSync(f); return b.buffer.slice(b.byteOffset, b.byteOffset + b.length) as ArrayBuffer; };
  const body = new BodyModel(rd('public/characters/body.bin')), lib = new AnimLibrary(); lib.addContainer(rd('public/characters/anims.bin')); registerAuthored(lib);
  const r = computeTemplate(body, lib, { i: 0, seed: 101, kind: 'general', ctx: { archetype: 'npc.commuter' }, police: false, actions: 8, kits: false } as never, () => undefined);
  const { data, clips } = r.baked, per = data.length / r.baked.frames, off = new Map<string, number>(); { let o = 0; for (const c of clips) { off.set(c.name, o); o += c.frames; } }
  const H = r.appearance.stature, bone = CROWD_INDEX[JI.Head], chest = CROWD_INDEX[JI.spine_03];
  // the rows are a 3x4 matrix from the rest pose: where the head (about 0.93 of the height) and the chest's forward direction go
  const at = (name: string, f: number) => { const c = clips.find((q) => q.name === name)!, k = (off.get(name)! + (f < 0 ? c.frames + f : f)) * per; return { head: data[k + bone * 12 + 5] * H * 0.93 + data[k + bone * 12 + 7], front: data[k + chest * 12 + 6] }; };
  for (const n of ['fall', 'fall_run', 'down', 'down_prone', 'get_up', 'get_up_prone']) assert.ok(CORE_CLIPS.has(n), n);
  for (const n of ['fall', 'fall_run']) { assert.ok(at(n, 0).head > 0.75 * H, `${n} starts standing: ${at(n, 0).head}`); assert.ok(at(n, -1).head < 0.35, `${n} ends down: ${at(n, -1).head}`); }
  for (const n of ['get_up', 'get_up_prone']) { assert.ok(at(n, 0).head < 0.35, `${n} starts down: ${at(n, 0).head}`); assert.ok(at(n, -1).head > 0.8 * H, `${n} ends up: ${at(n, -1).head}`); }
  assert.ok(at('down', 0).front > 0.7, `down: on the back (${at('down', 0).front})`); assert.ok(at('fall', -1).front > 0.5);
  for (const n of ['fall_run', 'down_prone']) assert.ok(at(n, -1).front < -0.7, `${n}: on the front (${at(n, -1).front})`);
  for (const c of clips) assert.equal(c.loop, !['stumble', 'fall', 'fall_run', 'get_up', 'get_up_prone', 'toss', 'pick_up', 'flinch', 'dive', 'look'].includes(c.name), c.name);
});
