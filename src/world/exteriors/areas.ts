/**
 * The areas outside Madison Square, one folder each with its own data (./herald, ./tenderloin, ./midtown42 ...). An area's index.ts exports
 * AREA_BUILDINGS (spec id → BuildingSpec) and AREA_GROUPS (group id → spec ids); buildings.ts merges them into HERO_BUILDINGS and HERO_GROUPS.
 * To add one, touch only the two lines under its own heading, so branches never meet on the same line. Ids must be the area's own (a prefix, or
 * row<game id>); a clash throws at load, not in the street.
 */
import type { BuildingSpec } from './facade';

// ---- Herald Square, W 34th St, Penn (exteriors 2)
// import * as herald from './herald';

// ---- W 27th to W 33rd St (exteriors 3)
import * as tenderloin from './tenderloin';

// ---- 42nd St, Bryant Park, Fifth above 35th (exteriors 4)
// import * as midtown42 from './midtown42';

// ---- Garment District, W 35th to W 40th (exteriors 5)
// import * as garment from './garment';

// ---- Fifth Ave W 27th to 35th, Empire State, Madison Ave (exteriors 6)
import * as fifth from './fifth';

// ---- Sixth Avenue and west of it, W 21st to W 27th (exteriors 7)
import * as chelsea from './chelsea';

// ---- side streets from research's table, any block (exteriors 1; the areas' owners roll it out)
import * as side from './side';

interface Area { AREA_BUILDINGS: Record<string, BuildingSpec>; AREA_GROUPS: Record<string, string[]> }
const AREAS: Area[] = [
  // ---- Herald Square, W 34th St, Penn (exteriors 2)
  // herald,

  // ---- W 27th to W 33rd St (exteriors 3)
  tenderloin,

  // ---- 42nd St, Bryant Park, Fifth above 35th (exteriors 4)
  // midtown42,

  // ---- Garment District, W 35th to W 40th (exteriors 5)
  // garment,

  // ---- Fifth Ave W 27th to 35th, Empire State, Madison Ave (exteriors 6)
  fifth,

  // ---- Sixth Avenue and west of it, W 21st to W 27th (exteriors 7)
  chelsea,

  // ---- side streets from the table
  side,

];

const join = <T>(pick: (a: Area) => Record<string, T>): Record<string, T> => {
  const out: Record<string, T> = {};
  for (const a of AREAS) for (const [k, v] of Object.entries(pick(a))) { if (k in out) throw new Error(`exteriors areas: two fronts called ${k}`); out[k] = v; }
  return out;
};
export const AREA_BUILDINGS = join((a) => a.AREA_BUILDINGS), AREA_GROUPS = join((a) => a.AREA_GROUPS);
