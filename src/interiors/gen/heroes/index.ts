/** Tier A hero generators by content id (content/interiors.json). Child interiors (parent: ...) are cells of their parent. */
import { genArdenRoofs } from './ardenRoofs';
import { genPerla } from './perla';
import { genMcAlpinLobby } from './mcalpin';
import { type GenCtx, HERO_COND } from '../common';
import { genCorwin } from './corwin';
import { genStationHouse } from './precinct';
import { genDelphine, genVarelas, genCarmen } from './homes';
import { genHospitalER } from './hospital';
import { genArden } from './arden';
import { genVarelasCo } from './varelasCo';
import { genHeraldSquare } from './subway';
import { genLisle } from './lisle';
import { genPennStation } from './pennStation';
import { genPennsylvanian } from './pennsylvanian';
import { genFifthAveTower } from './fifthAveTower';
import { genBank } from './bank';
import { genPigeonRoof } from './pigeonRoof';
import { genGrandCentral } from './grandCentral';
import { genGardenLobby } from './garden';
import { genFeldLoft } from './feldLoft';
import { genShamrock } from './shamrock';
import { genHanyang } from './hanyang';
import { genTelegraph } from './telegraph';
import { genFrankly } from './frankly';
import { genToyCenter, genProwCigar } from './madison';
import { genSeoulStar, genKafeneio, genLuckyQuarter } from './neighborRooms';
import { genZelnicks } from './zelnicks';
import { CONTENT_HEROES, genContentHero } from './content';

export const HERO_GENERATORS: Record<string, (c: GenCtx) => void> = {
  'interior.corwin_lobby': genCorwin,
  'interior.lisle_office': genLisle,
  'interior.station_house_desk': genStationHouse,
  'interior.penn_south_delphine': genDelphine,
  'interior.varelas_apartment': genVarelas,
  'interior.pennington_er': genHospitalER,
  'interior.penn_station_concourse': genPennStation,
  'interior.garden_lobby': genGardenLobby,
  'interior.mcalpin_lobby': genMcAlpinLobby,
  'interior.arden_roofs': genArdenRoofs,
  'interior.perla_canton': genPerla,
  'interior.pennsylvania_ballroom': genPennsylvanian,
  'interior.fifth_ave_tower': genFifthAveTower,
  'interior.bank_branch': genBank,
  'interior.carmen_apartment': genCarmen,
  'interior.pigeon_roof': genPigeonRoof,
  'interior.arden_lobby': genArden,
  'interior.varelas_office': genVarelasCo,
  'interior.herald_sq_station': genHeraldSquare,
  'interior.grand_central_concourse': genGrandCentral,
  'interior.mad_telegraph': genFrankly, 'interior.western_reunion': genTelegraph,
  'interior.mad_toy_center': genToyCenter,
  'interior.mad_prow_cigar': genProwCigar,
  ...Object.fromEntries(Object.keys(CONTENT_HEROES).map((id) => [id, genContentHero])),
  'interior.feld_loft': genFeldLoft, 'interior.shamrock_rail': genShamrock, 'interior.hanyang_house': genHanyang,   // (placed by CONTENT_HEROES)
  'interior.seoul_star': genSeoulStar, 'interior.kafeneio': genKafeneio, 'interior.zelnicks': genZelnicks, 'interior.lucky_quarter': genLuckyQuarter,
};
/** Hero placement preferences for the address resolver. */
export const HERO_PLACEMENT: Record<string, { width: number; prefer: 'tallest_prewar' | 'lowrise' | 'any'; minFloors?: number; /** placed in the index only together with exteriors' fronts (tools/interiors/heraldFronts.ts) */ withFronts?: boolean | string /* the front's file: until it is in the tree the room waits (then: m8Roofs.ts, perla.ts) */; minDepth?: number; minFront?: number; uses?: number[]; /** a pinned building set back from every street: use its longest wall facing this way (outward, world x, z) */ toward?: [number, number]; /** pin to a building id when the footprint does not front both named streets */ building?: number; /** pinned buildings with a curved or broken front: the wall edge nearest this point (world x, z) carries the door */ front?: [number, number]; /** pinned buildings (required): the street the door is on and the two cross streets it stands between, full names; tests/interiorsPins.test.ts checks them */ block?: [string, string, string]; /** e.g. Penn South (1962): skip older buildings */ minYear?: number; /** pinned buildings: the street face the door goes on (a slab's long side) */ face?: string; /** walk-ups: skip taller buildings */ maxFloors?: number }> = {
  'interior.corwin_lobby': { width: 8, prefer: 'tallest_prewar', minFloors: 10 },
  'interior.lisle_office': { width: 15, prefer: 'tallest_prewar', minFloors: 12, minFront: 14, minDepth: 16 }, // 5th Ave & W 36th: pre-war office tower, the suite on 11
  'interior.station_house_desk': { width: 12, prefer: 'lowrise', minFloors: 3, minDepth: 18 }, // 1900s precinct house: 3-5 floors
  'interior.penn_south_delphine': { width: 10, prefer: 'any', minFloors: 8 },   // Penn South slab tower (1962)
  'interior.varelas_apartment': { width: 16, prefer: 'any', minFloors: 11, minFront: 15 }, // prewar doorman building, Madison & E 37th: a wide lot so the flat reads grand
  'interior.varelas_office': { width: 12, prefer: 'any', minFloors: 6, minFront: 12, minDepth: 18, uses: [5, 6] }, // furrier's loft, W 30th
  'interior.herald_sq_station': { width: 10, prefer: 'any', minFloors: 1, minFront: 10 },  // street entrance in the corner building; station below grade (engine request 12)
  'interior.arden_lobby': { width: 9, prefer: 'any', minFloors: 5, minFront: 9 },          // Hotel Arden, 8th & W 39th NE corner, door on 39th
  'interior.penn_station_concourse': { width: 12, prefer: 'any', minFloors: 1, minFront: 12, building: 4188, face: '8th Ave', front: [-863.07, -727.07], block: ['8th Avenue', 'West 31st Street', 'West 33rd Street'] },   // the Garden (1968), east side of 8th Ave between W 31st and W 33rd   // 8th Ave doors of the 1968 station under the Garden; concourse below grade
  'interior.arden_roofs': { width: 2, prefer: 'any', withFronts: 'src/world/exteriors/garment/arden.ts', building: 1296, face: 'W 39th St', block: ['West 39th Street', '8th Avenue', '9th Avenue'] },
  'interior.perla_canton': { width: 7.4, prefer: 'any', withFronts: 'src/world/exteriors/chelsea/eighth.ts', building: 1933, face: '8th Ave', block: ['8th Avenue', 'West 24th Street', 'West 25th Street'] },
  'interior.mcalpin_lobby': { width: 19.5, prefer: 'any', minFloors: 1, withFronts: true, building: 5652, face: 'W 34th St', block: ['West 34th Street', '6th Avenue', '5th Avenue'] },
  'interior.garden_lobby': { width: 24, prefer: 'any', minFloors: 1, building: 5588, face: 'W 33rd St', toward: [0, -1], block: ['West 33rd Street', '7th Avenue', '8th Avenue'] },   // the Garden's doors by 7th Ave (side.fight_door), through the 1968 tower beside the arena; set back, so placed by its north wall
  'interior.pennsylvania_ballroom': { width: 24, prefer: 'any', minFloors: 15, minFront: 24 },   // Hotel Pennsylvania, 401 7th Ave (1919): lobby and the Café Rouge ballroom
  'interior.fifth_ave_tower': { width: 9, prefer: 'tallest_prewar', minFloors: 12, minFront: 9 },   // side.stuck_elevator: lobby, stair tower, roof machine room
  'interior.bank_branch': { width: 16, prefer: 'any', minFloors: 3, minFront: 16 },   // Ashgrove Trust, 34th St branch (M16 margin_call)
  'interior.carmen_apartment': { width: 10, prefer: 'any', minFloors: 8, minYear: 1955, building: 1137, face: 'W 26th St', front: [-916.1, -253.2], block: ['West 26th Street', '8th Avenue', '9th Avenue'] },   // Penn South at 8th Ave and W 26th (1963): the slab's north end, set back behind its lawn
  'interior.pigeon_roof': { width: 8, prefer: 'lowrise', minFloors: 5, maxFloors: 7, minFront: 8 },   // the Commodore's walk-up roof, W 29th St & 7th Ave
  'interior.grand_central_concourse': { width: 84, prefer: 'any', minFloors: 1, minFront: 60, building: 3960, face: 'E 42nd St', block: ['East 42nd Street', 'Vanderbilt Avenue', 'Lexington Avenue'] },   // the head house, 89 E 42nd St (1913): concourse 84 x 37 m behind the waiting-room strip
  'interior.corner_pocket': { width: 7, prefer: 'any', minFloors: 2, building: 2092, face: 'W 40th St', block: ['West 40th Street', '8th Avenue', '9th Avenue'] },   // up a straight stair: the building must be deep enough for the flight and a room behind it (it stood in one 4.5 m deep; none on W 41st is deep enough)
  'interior.pennington_er': { width: 14, prefer: 'any', minFloors: 3, uses: [4, 5, 6, 8], minFront: 12, minDepth: 15 },       // Pennington General ER (local entry until narrative lists it)
};
HERO_COND['interior.seoul_star'] = 2; HERO_COND['interior.kafeneio'] = 2; HERO_COND['interior.zelnicks'] = 2; HERO_COND['interior.lucky_quarter'] = 1;   // (their units: tools/interiors/addRooms.ts)
// content heroes (side interiors): placement from their widths
for (const [id, h] of Object.entries(CONTENT_HEROES)) if (!HERO_PLACEMENT[id]) HERO_PLACEMENT[id] = { width: h.width, prefer: 'any', minFloors: h.minFloors ?? 1, minFront: h.width };
for (const [id, h] of Object.entries(CONTENT_HEROES)) if (HERO_COND[id] === undefined) HERO_COND[id] = h.cond;
if (HERO_COND['interior.lisle_office'] === undefined) HERO_COND['interior.lisle_office'] = 4;   // pristine suite
