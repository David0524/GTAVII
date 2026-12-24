/** Triangles and materials of this area's buildings in every version: npx tsx tools/exteriors/fifth_count.ts [id filter] */
import { AREA_BUILDINGS } from '../../src/world/exteriors/fifth'; import { buildHeroBuilding } from '../../src/world/exteriors/facade';
for (const [id, spec] of Object.entries(AREA_BUILDINGS)) { if (process.argv[2] && !id.includes(process.argv[2])) continue;
  for (const [name, o] of [['near', { lod: 0 }], ['high', { lod: 1 }], ['far', { lod: 2 }], ...(spec.distant ? [['distant', { lod: 2, distant: true }]] : [])] as [string, { lod: 0 | 1 | 2; distant?: boolean }][]) {
    const t0 = performance.now(), a = buildHeroBuilding(spec, 0, { night: true, seed: 7, clearGlass: true, ...o }).kit.finish(), e = Object.entries(a).map(([k, v]) => [k, v!.index.length / 3] as const).sort((p, q) => q[1] - p[1]);
    const bad = Object.values(a).some((v) => v!.position.some((x) => !Number.isFinite(x)) || v!.normal.some((x) => !Number.isFinite(x))); console.log(id, name, e.reduce((n, q) => n + q[1], 0), e.map(([k, n]) => `${k} ${n}`).join(', '), bad ? 'NOT FINITE' : '', `${(performance.now() - t0).toFixed(0)} ms`); } }
