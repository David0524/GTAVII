/**
 * Which buildings of the map still have no record: every kept or invented game building in an area whose id is in no record, and every 1974 building of the city data whose lot is in none.
 *   npx tsx tools/research/coverage.ts east|all [--list]
 * east = tax blocks 821 to 875 and 1257 to 1300, plus 994 to 998 (Broadway and east, W 20th to 46th).
 */
import fs from 'fs';
import path from 'path';
import { city, gameBuildings, edge, overlap, stood1974 } from './lib';
const D = new URL('../../docs/research/buildings', import.meta.url).pathname;
const east = (b: number) => (b >= 821 && b <= 875) || (b >= 994 && b <= 998) || (b >= 1257 && b <= 1300);
(async () => {
  const c = await city(), g = gameBuildings(), ids = new Set<number>(), bins = new Set<string>();
  for (const f of fs.readdirSync(D).filter((x) => /^\d+(-\w+)?\.json$/.test(x))) for (const r of JSON.parse(fs.readFileSync(path.join(D, f), 'utf8'))) { (r.gameId ?? []).forEach((i: number) => ids.add(i)); (r.removeIds ?? []).forEach((i: number) => ids.add(i)); (r.bin ?? []).forEach((b: string) => bins.add(String(b))); }
  const open = c.buildings.filter((b) => (process.argv[2] === 'all' || east(b.block)) && !bins.has(String(b.bin)) && stood1974(b, c) !== 'no' && b.area > 25);
  const inside = open.map((b) => ({ b, e: Math.round(edge(b.poly[0][0])), game: g.filter((q) => Math.hypot(q.c[0] - b.poly[0][0][0], q.c[1] - b.poly[0][0][1]) < 120 && overlap(q.poly, b.poly) / b.area > 0.15) })).filter((x) => x.e > -75);
  const by = new Map<number, typeof inside>(); for (const x of inside) by.set(x.b.block, [...(by.get(x.b.block) ?? []), x]);
  console.log(`${inside.length} buildings of 1974 without a record in ${by.size} blocks`);
  for (const [k, v] of [...by].sort((a, b) => a[0] - b[0])) console.log(k, v.length, 'edge', Math.max(...v.map((x) => x.e)), process.argv.includes('--list') ? v.map((x) => `${x.b.lot}:${Math.round(x.b.heightM)}m[${x.game.filter((q) => !ids.has(q.id)).map((q) => q.id)}]`).join(' ') : [...new Set(v.map((x) => x.b.lot))].join(','));
})();
