/** Herald Square, W 34th St, Penn and Broadway up from W 27th: this area's fronts, merged into the shared lists by ../buildings.ts */
import type { BuildingSpec } from '../facade';
import { LUNCH_WAY, MERCYS, MERCYS_GROUPS } from './mercys';
import { MASSES, MASS_GROUPS } from './masses';
import { DESK_WAY } from './more34';
import { N35, N35_GROUPS } from './north35';
import { POST, POST_GROUPS } from './postoffice';
import { withSigns } from './signs34';
import { SQUARE, SQUARE_GROUPS } from './square';
import { W34, W34_GROUPS } from './w34';
import { EAST34, EAST34_GROUPS } from './east34';
import { FUMBELS, FUMBELS_GROUPS } from './fumbels';
import { GARDEN } from './garden';
import { WEST, WEST_GROUPS } from './west';

const fronts: Record<string, BuildingSpec> = { ...MERCYS, ...MASSES, ...SQUARE, ...W34, ...WEST, ...FUMBELS, ...POST, ...N35, ...EAST34, garden: GARDEN };
const groups: Record<string, string[]> = { ...MERCYS_GROUPS, ...MASS_GROUPS, ...SQUARE_GROUPS, ...W34_GROUPS, ...WEST_GROUPS, ...FUMBELS_GROUPS, ...POST_GROUPS, ...N35_GROUPS, ...EAST34_GROUPS, garden: ['garden'] };

/** Three blocks whose shell in the map is one tall box round the whole outline: cut it by that outline (x, z, x, z ...), not wall by wall, or slabs of
 *  it stand up through the store's roof and round the hotel's courts. Game ids 1948, 4138 and 5652 (tests/heroShellLeft.test.ts finds them), as in public/data/chunks */
fronts.mercys_bway.ways = LUNCH_WAY;
if (DESK_WAY) fronts.row476.ways = DESK_WAY;
fronts.mercys_bway.cut = { h: 97.7, ring: [-572.99, -983.54, -540.1, -983.46, -531.58, -983.43, -493.02, -983.33, -457.65, -983.24, -420.74, -983.14, -397.67, -984, -396.8, -981.77, -391.92, -983.66, -381.14, -955.9, -372.27, -933.09, -385.01, -929.07, -384.77, -923.15, -387.35, -923.16, -402.15, -923.2, -409.69, -923.22, -483.65, -923.41, -496.14, -923.45, -531.23, -923.54, -575.56, -923.65, -588.88, -923.69, -590.7, -926.18, -590.7, -934.67, -590.73, -977.13, -572.97, -976.99] };
fronts.penn_base.cut = { h: 86.0, ring: [-590.32, -812.45, -470.32, -812.45, -470.32, -754.45, -590.32, -754.45] };
fronts.mcalpin_base.cut = { h: 17.0, ring: [-255.49, -862.63, -255.48, -860.91, -255.37, -835.97, -255.35, -833.04, -275.31, -833.01, -275.97, -833.01, -282.55, -833, -300.9, -832.98, -307.1, -848.66, -309.22, -854.83, -315.55, -870.86, -316.45, -877.29, -316.5, -888.72, -316.52, -893.01, -315.03, -893.02, -310.75, -893.02, -297.74, -893.04, -286.95, -893.05, -255.63, -893.1] };

// a house with no shop on any of its fronts carries no planned shop board either (the engine leaves such a house's boards where they were: CIGARS hung over a loft's doors)
const shops = new Set(Object.values(fronts).filter((s) => s.floors[0].kind === 'shop').map((s) => s.gameId));
for (const s of Object.values(fronts)) if (s.gameId !== undefined && !shops.has(s.gameId)) s.ownSigns = true;

/** the same, with 34th St's signs */
const signed = withSigns(fronts, groups);
export const AREA_BUILDINGS = signed.fronts, AREA_GROUPS = signed.groups;
