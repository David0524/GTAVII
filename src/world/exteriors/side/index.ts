/** Side street houses built from building research's table, block by block (tools/exteriors/chelsea/side_faces.ts --area=tools/exteriors/side/<block>.json; docs/exteriors/SIDE_STREETS.md). One row a house: storeys,
 *  bays, wall, crown and trim from its record, height and outline from the map; `blank` names what the record leaves open and the builder fills in. Not edited by hand: mend the record or the reader. */
import type { BuildingSpec } from '../facade';
import { make, type Row } from '../chelsea/side';
import block1055 from './block1055.json';

const TABLES: Record<string, Row[]> = { b1055: block1055 as unknown as Row[] };
export const AREA_BUILDINGS: Record<string, BuildingSpec> = {}, AREA_GROUPS: Record<string, string[]> = {};
for (const [block, rows] of Object.entries(TABLES)) for (const r of rows) {
  const specs = make(r); for (const s of specs) AREA_BUILDINGS[s.id] = s;
  // groups of some 45 m of front, as the loader likes them
  const [x, z] = r.f[0], side = r.ave ? `a${r.ave}_${Math.floor(z / 45)}` : `${r.street}${r.north ? 'n' : 's'}_${Math.floor(-x / 45)}`; (AREA_GROUPS[`${block}_${side}`] ??= []).push(...specs.map((s) => s.id));
}
