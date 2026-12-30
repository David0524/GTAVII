import { test } from 'node:test';
import assert from 'node:assert/strict';
import { AREA_BUILDINGS } from '../src/world/exteriors/tenderloin/index';
import { buildHeroBuilding, frameFor, shopEdges } from '../src/world/exteriors/facade';

/** the glass carries its shop kind in the fraction of vertex blue: 0.5 + kindId / 64 (facade.ts shopRGB). 13 = a building's entrance hall */
const HALL = 13, kindOf = (b: number) => Math.round((b - Math.floor(b) - 0.5) * 64);
test('behind the glass beside a hotel, lobby or office door stands an entrance hall, never a shop', () => {
  let doors = 0; const wrong: string[] = [], SALON = new Set(['tl2291_0', 'tl_1250_hanyang' /* a restaurant with a double door of its own */]); // (Kallis' fur salon: a clothing window until its live room opens)
  for (const spec of Object.values(AREA_BUILDINGS)) {
    if (spec.build || spec.floors[0]?.kind !== 'shop' || !spec.faces.some((f) => f.doors?.some((d) => d.w >= 1.5 || d.kindId === HALL))) continue;
    for (const lod of [0, 1, 2] as const) {
      const A = buildHeroBuilding(spec, 0, { night: true, seed: 7, lod, clearGlass: true, bays: () => null }).kit.finish();
      for (const f of spec.faces) { const { fr, L } = frameFor(f, 0), e = shopEdges(f, L);
        for (const d of f.doors ?? []) { if ((d.w < 1.5 && d.kindId !== HALL) || SALON.has(spec.id)) continue; const i = e.findIndex((s, n) => d.s >= s && d.s < e[n + 1]); if (i < 0) continue; if (!lod) doors++;
          let panes = 0; for (const m of ['shopglass', 'clearglass'] as const) { const g = A[m]; if (!g) continue; for (let v = 0; v < g.position.length; v += 3) { const x = g.position[v] - fr.ox, z = g.position[v + 2] - fr.oz, s = x * fr.tx + z * fr.tz, q = Math.abs(x * fr.nx + z * fr.nz);
            if (q > 1.2 || s < e[i] + 0.1 || s > e[i + 1] - 0.1) continue; panes++; const k = kindOf(g.color[v + 2]); if (k !== HALL) { wrong.push(`${spec.id} LOD${lod} door at ${d.s}: kind ${k}`); v = Infinity; } } }
          if (!panes) wrong.push(`${spec.id} LOD${lod} door at ${d.s}: no glass`); } }
    }
  }
  assert.ok(doors > 25, `${doors} doors`); assert.deepEqual(wrong, []);
});
