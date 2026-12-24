/** Kept buildings whose parts in the game stand much higher than the city's measured roof: often a later tower drawn into the map data.
 *  npx tsx tools/research/toohigh.ts */
import { city, gameBuildings, overlap, edge, centroid } from './lib.ts';
const c = await city(), game = gameBuildings().filter((g) => !g.standIn), alt = c.alterations;
const rows: [number, string][] = [];
for (const b of c.buildings.filter((x) => !x.historic && x.heightM > 5 && x.area > 60 && edge(centroid(x.poly[0])) > -80)) {
  const on = game.filter((g) => overlap(b.poly, g.poly) > 0.6 * g.area); if (!on.length) continue;
  const over = on.filter((g) => g.heightM > b.heightM * 1.12 + 3 && g.area > 25); if (!over.length) continue;
  const p = c.pluto.get(b.bbl), a = over.reduce((s, g) => s + g.area, 0);
  rows.push([a * (Math.max(...over.map((g) => g.heightM)) - b.heightM), `${b.block}/${b.lot} ${p?.address ?? ''} | built ${b.year}, tax ${p?.yearbuilt} altered ${p?.yearalter1}/${p?.yearalter2} | city roof ${b.heightM} m, ${p?.numfloors} fl | game up to ${Math.max(...over.map((g) => g.heightM)).toFixed(0)} m on ${a.toFixed(0)} of ${b.area.toFixed(0)} m2: ${over.map((g) => `${g.id} (${g.heightM.toFixed(0)})`).slice(0, 8).join(' ')} | edge ${edge(centroid(b.poly[0]))}`]);
}
rows.sort((x, y) => y[0] - x[0]); console.log(rows.length); for (const r of rows) console.log(r[1]); void alt;
