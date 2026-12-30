/** The story's signs: every one builds at each level, faces outward, keeps its own proportions and draws nothing of the sheet on Low. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { Kit, frame } from '../src/world/exteriors/kit';
import { STORY_CELLS, type StorySignId } from '../src/world/exteriors/storyCells';
import { storyAspect, storyBlade, storyBoard, storyGlass, storyMarquee } from '../src/world/exteriors/storySigns';
const TALL = ['corwin', 'shamrock', 'chelsea'], GLASS = ['earls_shine', 'feld_frocks', 'luncheonette', 'hanyang'];
test('every story sign builds at each level of detail', () => {
  for (const id of Object.keys(STORY_CELLS) as StorySignId[]) for (const lod of [0, 1, 2] as const) {
    const k = new Kit(); k.f = frame(0, 0, 0, 1, 0, 0, 1); const c = STORY_CELLS[id];
    if (TALL.includes(id)) storyBlade(k, id as 'corwin', 2, 5, 6, lod); else if (GLASS.includes(id)) storyGlass(k, id as 'hanyang', 2, 1, 1.5, 0, lod);
    else if ('board' in c) { const r = storyMarquee(k, id as 'comet', 0, 4, 9, lod); assert.ok(r.s1 > r.s0 && r.y1 > r.y0 && r.y0 > 4 && r.y1 < 4 + 9 / storyAspect(id), id); } else assert.ok(Math.abs(storyBoard(k, id, 0, 4, 5, lod) - 5 / storyAspect(id)) < 1e-9);
    const a = k.finish(), s = a.storysign; if (lod === 2) { assert.ok(!s, `${id} on Low`); continue; } assert.ok(s, id);
    for (let i = 0; i < s.index.length; i += 3) { const v = (n: number, o: number) => s.position[s.index[i + n] * 3 + o], e = [0, 1, 2].map((o) => v(1, o) - v(0, o)), f = [0, 1, 2].map((o) => v(2, o) - v(0, o)), q = s.index[i] * 3;
      assert.ok((e[1] * f[2] - e[2] * f[1]) * s.normal[q] + (e[2] * f[0] - e[0] * f[2]) * s.normal[q + 1] + (e[0] * f[1] - e[1] * f[0]) * s.normal[q + 2] > 0, `${id} faces outward`); }
    for (let i = 0; i < s.uv.length; i += 2) assert.ok(s.uv[i] >= c.uv[0] - 1e-5 && s.uv[i] <= c.uv[2] + 1e-5 && s.uv[i + 1] >= c.uv[1] - 1e-5 && s.uv[i + 1] <= c.uv[3] + 1e-5, `${id} stays in its cell`);
  }
});
