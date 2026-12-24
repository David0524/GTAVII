/** Herald Square, W 34th St, Penn and Broadway up from W 27th: this area's fronts, merged into the shared lists by ../buildings.ts */
import { AREA_CLUTTER } from '../areaClutter';
import type { BuildingSpec } from '../facade';
import { AREA_CLUTTER as CURBS } from './clutter';
import { MERCYS, MERCYS_GROUPS } from './mercys';
import { MASSES, MASS_GROUPS } from './masses';
import { POST, POST_GROUPS } from './postoffice';
import { SQUARE, SQUARE_GROUPS } from './square';
import { W34, W34_GROUPS } from './w34';
import { FUMBELS, FUMBELS_GROUPS } from './fumbels';
import { GARDEN } from './garden';
import { WEST, WEST_GROUPS } from './west';

export const AREA_BUILDINGS: Record<string, BuildingSpec> = { ...MERCYS, ...MASSES, ...SQUARE, ...W34, ...WEST, ...FUMBELS, ...POST, garden: GARDEN };
export const AREA_GROUPS: Record<string, string[]> = { ...MERCYS_GROUPS, ...MASS_GROUPS, ...SQUARE_GROUPS, ...W34_GROUPS, ...WEST_GROUPS, ...FUMBELS_GROUPS, ...POST_GROUPS, garden: ['garden'] };

/** the corner by the Garden's 33rd St doors: a newsstand, cans that overflow after a show, a vendor's crates */
const NORTH = Math.PI, GARDEN_CORNER: typeof AREA_CLUTTER = [['newsstand', -752.5, -813.5, NORTH], ['trashcan', -804.5, -813.2, 0.4], ['bags', -805.6, -813.4, 1.9], ['trashcan', -773, -813.6, 2.2], ['bundles', -755.4, -813.2, NORTH],
  ['crates', -768.4, -814.2, 2.9], ['cartons', -767.2, -814, 3.3], ['bags', -772, -813.9, 5.1]];
AREA_CLUTTER.push(...CURBS, ...GARDEN_CORNER);
