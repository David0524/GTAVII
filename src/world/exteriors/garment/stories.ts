/**
 * Story counts read off a photograph or a record (building research 1 and 2: blocks 758 to 763, 784 to 789, 810 to 815, 837 to 841), for the houses whose height alone gave the kit another
 * number, mostly one too few: tenements with five low floors in 16 or 17 m. Counts that rest on a tax record alone and could not be checked on a picture are left out.
 */
import type { BuildingSpec } from '../facade';
export const COUNTED: Record<number, number> = {
  2178: 5, 830: 5, 2484: 5, 2532: 7, 695: 5, 534: 5, 2736: 6, 2174: 5, 2234: 4, 2151: 4, 1431: 7, 526: 7, 2029: 7, 2652: 5, 1012: 5, 780: 5, 2644: 4,
  582: 5, 2510: 5, 2548: 5, 1128: 7, 2839: 5, 2142: 6, 868: 20, 1280: 9, 1257: 5, 1073: 3,
};
/** the same front with `n` floors in the same height: windows keep their share of the floor */
export function withStories(s: BuildingSpec, n: number): BuildingSpec {
  const old = s.floors.length; if (old === n || old < 2) return s;
  const total = s.floors.reduce((q, f) => q + f.h, 0), shop = Math.min(s.floors[0].h, Math.max(3.9, (total * 1.18) / (n + 0.18))), up = s.floors.slice(1), pick = Array.from({ length: n - 1 }, (_, i) => up[n === 2 ? 0 : Math.round((i * (up.length - 1)) / (n - 2))]), sum = pick.reduce((q, f) => q + f.h, 0);
  const floors = pick.map((f) => { const h = +(((total - shop) * f.h) / sum).toFixed(3), q = h / f.h; return { ...f, h, ...(f.sill === undefined ? {} : { sill: +(f.sill * q).toFixed(3) }), ...(f.head === undefined ? {} : { head: +(h - (f.h - f.head) * q).toFixed(3) }) }; });
  return { ...s, floors: [{ ...s.floors[0], h: +shop.toFixed(3) }, ...floors], ...(s.piers ? { piers: [s.piers].flat().map((q) => ({ ...q, toFloor: q.toFloor === old - 1 ? n - 1 : Math.min(n - 1, q.toFloor) })) } : {}) };
}
