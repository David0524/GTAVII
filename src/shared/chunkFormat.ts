/**
 * T74C chunk binary format (little-endian), shared by the pipeline (writer) and
 * runtime worker (reader). Coordinates are int16 centimetres relative to the chunk
 * centre (+-327 m range), heights are uint16 decimetres (0..6553 m).
 *
 *   header : magic u32 'T74C' | version u16 | reserved u16 | i i16 | j i16
 *   section: tag u32 (4cc) | byteLength u32 | payload
 *     'BLDG': count u32, then per building:
 *              id u32 | year u16 | use u8 | style u8 | floors u8 | flags u8 |
 *              height u16(dm) | minHeight u16(dm) | ringCount u16 | rings
 *     'GRND': count u32, then per polygon: kind u8 | ringCount u16 | rings
 *     'POIS': count u32, then per point:   kind u8 | x i16 | z i16 | heading i16 (centi-rad)
 *     'PNT ': count u32, then per stroke:  kind u8 (PaintKind) | width u8 (cm) | n u16 | n*(x i16, z i16)   (road paint centrelines)
 *   ring  : n u16 | n * (x i16, z i16)    (first ring outer CCW in XZ-up view, rest holes)
 */
export const MAGIC = 0x43343754; // 'T74C'
export const VERSION = 2;

export const enum BuildingFlag { Hero = 1, StandIn = 2, OsmPart = 4, Restored = 8 }

/** Facade style hints consumed by the Phase 3 facade generator. */
export const enum Style {
  Generic = 0,
  Tenement = 1, // brick walk-up, <=7 floors, residential
  CastIronLoft = 2, // pre-1900 commercial/industrial loft
  MasonryLoft = 3, // 1900-1931 garment/loft building
  PrewarOffice = 4, // limestone/terra cotta office or hotel
  SetbackTower = 5, // 1920s-30s zoning-envelope tower
  Postwar = 6, // 1946-1974 white brick / curtain wall
  LowCommercial = 7, // 1-3 floor taxpayer, garage
  Civic = 8, // station, arena, church, school
  HeroDeco = 9, // Empire State: limestone, aluminium spandrel strips between narrow window columns
  HeroBeaux = 10, // Flatiron / Met Life / N.Y. Life: terra cotta & limestone, rusticated base, floor banding
  HeroChelsea = 11, // Hotel Chelsea: red brick with cast-iron balconies on every floor
}

export const enum GroundKind { Road = 0, Sidewalk = 1, Park = 2, Lot = 3, Plaza = 4 }
/** Road paint (1974 NYC): white dashed lane lines (10 ft / 30 ft), double yellow on two-way streets,
 *  crosswalks as two parallel white lines, stop bars. */
export const enum PaintKind { LaneDash = 1, Yellow = 2, CrosswalkLine = 3, StopBar = 4 }
export const enum PoiKind { Signal = 1, SubwayEntrance = 2, Spawn = 3 }

export interface Ring { pts: Int16Array } // interleaved x,z in cm
export interface BuildingRec {
  id: number; year: number; use: number; style: number; floors: number; flags: number;
  height: number; minHeight: number; rings: Float32Array[]; // metres, chunk-local, interleaved x,z
  /** Optional wall occlusion per ring: 2 bytes per edge (see TAG_WAO). */
  ao?: Uint8Array[];
}
export interface GroundRec { kind: number; rings: Float32Array[] }
export interface PoiRec { kind: number; x: number; z: number; heading: number }
export interface PaintRec { kind: number; width: number; pts: Float32Array }
export interface ChunkData { i: number; j: number; buildings: BuildingRec[]; ground: GroundRec[]; pois: PoiRec[]; paint: PaintRec[]; doors: DoorRecC[] }

const tag = (s: string) => s.charCodeAt(0) | (s.charCodeAt(1) << 8) | (s.charCodeAt(2) << 16) | (s.charCodeAt(3) << 24);
export const TAG_BLDG = tag('BLDG') >>> 0;
export const TAG_GRND = tag('GRND') >>> 0;
export const TAG_POIS = tag('POIS') >>> 0;
export const TAG_PNT = tag('PNT ') >>> 0;
/** Wall occlusion (optional): per building, per ring, per edge (starting at vertex k): openDist u8 (0.5 m,
 *  255 = open sky to 127 m) | oppHeight u8 (2 m units; height of what the wall faces). Baked by the pipeline. */
export const TAG_WAO = tag('WAO ') >>> 0;
/** Doors (optional): per door buildingId u32 | x,z i16 (cm, chunk-local) | yaw i16 (centi-rad, outward) |
 *  style u8 | width u8 (dm) | height u8 (dm) | rise u8 (cm) | flags u8 (1 nightGate, 2 enterable, 4 marquee).
 *  Same fields as interiors' DoorRec; interiors' doorsForChunk replaces these at its merge. */
export const TAG_DOOR = tag('DOOR') >>> 0;
export const DOOR_STYLES = ['shop', 'shop_recessed', 'stoop', 'vestibule', 'brass_double', 'revolving', 'freight', 'service', 'boarded', 'garage', 'church', 'rear', 'internal'] as const;
export type DoorStyle = (typeof DOOR_STYLES)[number];
export interface DoorRecC { buildingId: number; x: number; z: number; yaw: number; style: DoorStyle; width: number; height: number; rise: number; nightGate: boolean; enterable: boolean; marquee?: boolean }

// ---------------------------------------------------------------- reader
/** Buildings of the map data that never stood there in 1974 and that nothing replaces: gone from walls, far shells, doors and physics alike. (A building
 *  whose place another front takes is no matter of this list: that is a hero's cut, heroCut.ts.) Each with its record in docs/research/buildings. */
export const NOT_THERE: ReadonlySet<number> = new Set([
  4890, 4891, 4893, 4894, 4895, 4896, 4897, 4898, 4899, 4902, 4903, 4904, 4905, 4906, // the glass roof over the Hotel Biltmore's court and the boxes on its roof: all of 1984 (1278.json)
  394, 3971, 3557, 3562, 4084, 4086, 4087, 4088, // the park's restaurant and kiosks of the 1990s and later
  6133, 6134, // rough parts of the block at Vanderbilt Avenue, see 485 below
  3846, // its ground belongs to the lots of 3845, below
  4081, 4082, 4083, // three invented lofts on the lawn of Bryant Park (1257.json: the city's park report of November 1974 has none)
]);
/** Buildings the map has in the shape of a later year, with their outlines of 1974 (world meters, x, z …): the first keeps the record's id, and with it its
 *  rooms and doors; the others are new ids. Wall occlusion is not baked for them. */
export const RESHAPED: ReadonlyMap<number, { id: number; year?: number; floors?: number; height: number; minHeight?: number; /** absent: as in the map */ ring?: number[] }[]> = new Map([
  // the Hotel Biltmore of 1913 (1278.json): a base over the whole block, a U on it with its court open to the east
  [4907, [{ id: 4907, floors: 4, height: 25, ring: [144.3, -1704.8, 209.1, -1705.3, 209.5, -1644.3, 144.8, -1643.8] }]], [4900, [{ id: 4900, floors: 4, height: 24.5 }]], [4901, [{ id: 4901, floors: 4, height: 24.5 }]],
  [4892, [{ id: 4892, floors: 23, height: 93, ring: [144.6, -1704.6, 203.6, -1705.1, 204, -1690.2, 166.5, -1690, 166.5, -1659.5, 204, -1659.7, 204, -1644.4, 144.6, -1644] }]],
  // the Hotel Commodore's base between its wings (1280.json: about 22 m, today's is 28)
  [4481, [{ id: 4481, floors: 6, height: 22 }]], [4483, [{ id: 4483, floors: 6, height: 22 }]],

  // heights measured or sourced for 1974 that the map has wrong (docs/exteriors/north_massing.json has the reason for each)
  [3839, [{ id: 3839, height: 21.3 }]], [795, [{ id: 795, height: 21.5 }]], [813, [{ id: 813, height: 18 }]], [4272, [{ id: 4272, height: 74 }]], [4273, [{ id: 4273, height: 36 }]], [4274, [{ id: 4274, height: 150 }]], [4275, [{ id: 4275, height: 62 }]], [4276, [{ id: 4276, height: 64 }]], [4277, [{ id: 4277, height: 60 }]], [4278, [{ id: 4278, height: 53 }]], [4279, [{ id: 4279, height: 158 }]], [4280, [{ id: 4280, height: 43 }]], [4281, [{ id: 4281, height: 114.5 }]], [4282, [{ id: 4282, height: 58 }]], [4283, [{ id: 4283, height: 42 }]], [4284, [{ id: 4284, height: 23 }]], [3989, [{ id: 3989, height: 19 }]], [2175, [{ id: 2175, height: 85.5, ring: [-460.1, -1455.3, -460.1, -1432.8, -506.5, -1432.8, -512.9, -1455.3] },
    { id: 940054, height: 150.5, ring: [-475.2, -1446.4, -475.2, -1434.3, -499.4, -1434.3, -499.4, -1446.4] }]],
  // 42nd Street and Seventh Avenue (1013.json, west branch): the low corner under its signs, the dark house at 206-212, and south of the corner the slim hotel
  [416, [
    { id: 416, floors: 3, height: 9.4, ring: [-644.9, -1533.3, -644.88, -1529.95, -625.35, -1532.8, -625.27, -1515.2, -644.9, -1515.2] },
    { id: 920143, year: 1890, floors: 3, height: 13.2, ring: [-670.17, -1533.3, -644.9, -1533.3, -644.9, -1502.95, -670.2, -1506.1] },
    { id: 920141, year: 1901, floors: 11, height: 38.5, ring: [-644.9, -1515.2, -625.27, -1515.2, -625.19, -1502.95, -644.9, -1502.95] },
  ]],
  // Eighth Avenue, the corner row of W 42nd up to W 43rd Street (1014.json): five old lots for two invented blocks
  [3845, [
    { id: 920144, year: 1905, floors: 11, height: 39.5, ring: [-867, -1626, -836.6, -1626, -836.6, -1619.7, -867, -1619.7] }, { id: 3845, floors: 4, height: 15, ring: [-867, -1619.7, -836.6, -1619.7, -836.6, -1613.5, -867, -1613.5] }, { id: 920146, floors: 4, height: 15, ring: [-867, -1613.5, -836.6, -1613.5, -836.6, -1607.2, -867, -1607.2] },
    { id: 920147, floors: 4, height: 15, ring: [-867, -1607.2, -836.6, -1607.2, -836.6, -1600.9, -867, -1600.9] }, { id: 920148, floors: 2, height: 9, ring: [-867, -1600.9, -836.6, -1600.9, -836.6, -1594.7, -867, -1594.7] },
  ]],
  // Eighth Avenue across from the terminal, W 41st to W 40th (1012.json): one loft of 29 m in the map before engine 9.4.7, three outlines in it since
  [1310, [{ id: 920002, year: 1912, floors: 3, height: 13.2, ring: [-866.15, -1454.3, -836, -1454.3, -836, -1446.2, -866.15, -1446.2] }, { id: 920140, year: 1883, floors: 4, height: 15, ring: [-866.15, -1446.2, -836, -1446.2, -836, -1425, -866.15, -1425] }, { id: 920001, year: 1958, floors: 6, height: 22, ring: [-866.15, -1425, -836, -1425, -836, -1395.65, -866.15, -1395.65] }]], [920002, [{ id: 920002, year: 1912, floors: 3, height: 13.2, ring: [-866.15, -1454.3, -836, -1454.3, -836, -1446.2, -866.15, -1446.2] }]], [920140, [{ id: 920140, year: 1883, floors: 4, height: 15, ring: [-866.15, -1446.2, -836, -1446.2, -836, -1425, -866.15, -1425] }]], [920001, [{ id: 920001, year: 1958, floors: 6, height: 22, ring: [-866.15, -1425, -836, -1425, -836, -1395.65, -866.15, -1395.65] }]],
  [984, [{ id: 984, year: 1890, floors: 4, height: 13.4, ring: [-1141.25, -1491.15, -1118.65, -1491.15, -1118.65, -1477.4, -1141.25, -1477.4] }]], // Ninth and W 41st: 50 m in the map, nothing known; a house like its neighbors
  // the bus terminal's block (1032.json): the terminal of 1950 with its parking decks of 1960-63, W 41st Street open to the sky, and north of it a low row of old
  // houses on Eighth Avenue, the Royal Cafeteria among them
  [3842, [{ id: 3842, year: 1950, floors: 6, height: 31.4, ring: [-1141.2, -1455.8, -897.2, -1456.7, -897.1, -1394.7, -1140.9, -1393.8] }]],
  [6130, [{ id: 6130, year: 1889, floors: 3, height: 12.6, ring: [-938.4, -1497.3, -897.5, -1497.3, -897.3, -1470, -938.4, -1470] }]], [6131, [{ id: 6131, year: 1931, floors: 1, height: 5.8, ring: [-938.4, -1507, -897.55, -1507, -897.5, -1497.3, -938.4, -1497.3] }]], [6132, [{ id: 6132, year: 1891, floors: 3, height: 12, ring: [-938.4, -1533.9, -897.7, -1534.1, -897.55, -1507, -938.4, -1507] }]],
  // Madison to Vanderbilt Avenue, 42nd to 43rd (1277.json): four houses
  [485, [{ id: 485, year: 1923, floors: 14, height: 57.9, ring: [174.5, -1625.7, 174.7, -1605.7, 162.2, -1605.6, 144.8, -1605.5, 144.5, -1625.5] },
    { id: 486, year: 1922, floors: 19, height: 77.5, ring: [187, -1625.9, 187.4, -1584.2, 187.5, -1574.4, 188.3, -1574.4, 188.4, -1565.3, 186.6, -1565.3, 150.6, -1565, 145.2, -1564.9, 145.2, -1571.6, 144.8, -1605.5, 162.2, -1605.6, 162.3, -1599.5, 174.8, -1599.6, 174.7, -1605.7, 174.5, -1625.7] },
    { id: 900008, year: 1912, floors: 6, height: 27.1, ring: [199.9, -1626, 196.9, -1610.9, 197.1, -1586.5, 192.8, -1586.5, 189.2, -1565.3, 188.4, -1565.3, 188.3, -1574.4, 187.5, -1574.4, 187.4, -1584.2, 187, -1625.9, 193.5, -1625.9] }]],
  [165, [{ id: 165, height: 61 }]],
  // Broadway to the Piccadilly, W 45th to W 46th (1017.json): theaters and a hotel until 1982
  [3497, [{ id: 920113, year: 1905, floors: 5, height: 22, ring: [-660, -1803.4, -633, -1803.4, -632.9, -1806.2, -638.2, -1833.8, -660, -1833.8] }, { id: 920114, year: 1908, floors: 5, height: 22, ring: [-660, -1833.8, -638.2, -1833.8, -643.8, -1862.9, -675, -1862.9, -675, -1833.8] }]], [3496, []],
  [3495, [{ id: 920115, year: 1917, floors: 3, height: 14, ring: [-687, -1803.4, -660, -1803.4, -660, -1833.8, -687, -1833.8] }, { id: 920116, year: 1917, floors: 3, height: 14, ring: [-721, -1803.4, -687, -1803.4, -687, -1833.8, -721, -1833.8] }, { id: 920117, year: 1911, floors: 4, height: 18, ring: [-705, -1833.8, -675, -1833.8, -675, -1862.9, -705, -1862.9] }, { id: 920118, year: 1890, floors: 5, height: 17, ring: [-739, -1833.8, -705, -1833.8, -705, -1862.9, -739, -1862.9] }]], [3494, [{ id: 920119, year: 1928, floors: 18, height: 58, ring: [-762, -1803.4, -721, -1803.4, -721, -1833.8, -762, -1833.8] }]],
]);
/** The same ground in the map before engine 9.4.6, known by the height a record had there: this list goes once that map is everywhere */
const OLDER: ReadonlyMap<number, { was: number; /** corners of its outline, where the height alone doesn't tell */ points?: number; now: { id: number; year?: number; floors?: number; height: number; minHeight?: number; ring?: number[] }[] }> = new Map([
  [281, { was: 15.2, now: [{ id: 920028, year: 1896, floors: 6, height: 22, ring: [-770.3, -1594.4, -745.95, -1594.4, -745.95, -1564.5, -770.3, -1564.5] }] }],
  [280, { was: 36.2, now: [{ id: 920029, year: 1909, floors: 2, height: 8, ring: [-776.4, -1594.4, -770.3, -1594.4, -770.3, -1564.5, -776.4, -1564.5] }, { id: 920030, year: 1909, floors: 4, height: 16, ring: [-782.5, -1594.4, -776.4, -1594.4, -776.4, -1564.5, -782.5, -1564.5] }, { id: 920031, year: 1909, floors: 5, height: 21, ring: [-794.7, -1594.4, -782.5, -1594.4, -782.5, -1564.5, -794.7, -1564.5] }] }],
  [279, { was: 15.2, now: [{ id: 920032, year: 1909, floors: 4, height: 16, ring: [-800.8, -1594.4, -794.7, -1594.4, -794.7, -1564.5, -800.8, -1564.5] }] }],
  [278, { was: 46.7, now: [{ id: 920033, year: 1909, floors: 7, height: 27, ring: [-813, -1594.4, -800.8, -1594.4, -800.8, -1564.5, -813, -1564.5] }, { id: 920034, year: 1909, floors: 5, height: 18.5, ring: [-825.2, -1594.4, -813, -1594.4, -813, -1564.5, -825.2, -1564.5] }, { id: 920035, year: 1909, floors: 2, height: 9, ring: [-831.3, -1594.4, -825.2, -1594.4, -825.2, -1564.5, -831.3, -1564.5] }, { id: 920036, year: 1915, floors: 2, height: 8, ring: [-867.5, -1594.4, -831.3, -1594.4, -831.3, -1564.5, -867.5, -1564.5] }] }],
  [486, { was: 4.7, now: [] }], [485, { was: 8.2, now: [{ id: 485, year: 1923, floors: 14, height: 57.9, ring: [174.5, -1625.7, 174.7, -1605.7, 162.2, -1605.6, 144.8, -1605.5, 144.5, -1625.5] }, { id: 486, year: 1922, floors: 19, height: 77.5, ring: [187, -1625.9, 187.4, -1584.2, 187.5, -1574.4, 188.3, -1574.4, 188.4, -1565.3, 186.6, -1565.3, 150.6, -1565, 145.2, -1564.9, 145.2, -1571.6, 144.8, -1605.5, 162.2, -1605.6, 162.3, -1599.5, 174.8, -1599.6, 174.7, -1605.7, 174.5, -1625.7] }, { id: 900007, year: 1913, floors: 18, height: 67.1, ring: [189.2, -1565.3, 192.8, -1586.5, 197.1, -1586.5, 196.9, -1610.9, 199.9, -1626, 209.8, -1626, 210.5, -1565.5] }, { id: 900008, year: 1912, floors: 6, height: 27.1, ring: [199.9, -1626, 196.9, -1610.9, 197.1, -1586.5, 192.8, -1586.5, 189.2, -1565.3, 188.4, -1565.3, 188.3, -1574.4, 187.5, -1574.4, 187.4, -1584.2, 187, -1625.9, 193.5, -1625.9] }] }],
  [3842, { was: 31.4, points: 72, now: [{ id: 3842, year: 1950, floors: 6, height: 31.4, ring: [-1141.2, -1455.8, -897.2, -1456.7, -897.1, -1394.7, -1140.9, -1393.8] }, { id: 6130, year: 1889, floors: 3, height: 12.6, ring: [-938.4, -1497.3, -897.5, -1497.3, -897.3, -1470, -938.4, -1470] }, { id: 6131, year: 1931, floors: 1, height: 5.8, ring: [-938.4, -1507, -897.55, -1507, -897.5, -1497.3, -938.4, -1497.3] }, { id: 6132, year: 1891, floors: 3, height: 12, ring: [-938.4, -1533.9, -897.7, -1534.1, -897.55, -1507, -938.4, -1507] }] }],
]);
export function readChunk(buf: ArrayBuffer): ChunkData {
  const dv = new DataView(buf);
  let o = 0;
  if (dv.getUint32(0, true) !== MAGIC) throw new Error('bad chunk magic');
  const ver = dv.getUint16(4, true);
  if (ver !== VERSION) throw new Error(`chunk version ${ver} != ${VERSION}`);
  const out: ChunkData = { i: dv.getInt16(8, true), j: dv.getInt16(10, true), buildings: [], ground: [], pois: [], paint: [], doors: [] };
  o = 12;
  const rings = (): Float32Array[] => {
    const rc = dv.getUint16(o, true); o += 2;
    const res: Float32Array[] = [];
    for (let r = 0; r < rc; r++) {
      const n = dv.getUint16(o, true); o += 2;
      const a = new Float32Array(n * 2);
      for (let k = 0; k < n * 2; k++) { a[k] = dv.getInt16(o, true) / 100; o += 2; }
      res.push(a);
    }
    return res;
  };
  while (o < buf.byteLength) {
    const t = dv.getUint32(o, true); const len = dv.getUint32(o + 4, true); o += 8;
    const end = o + len;
    const count = dv.getUint32(o, true); o += 4;
    if (t === TAG_BLDG) {
      for (let k = 0; k < count; k++) {
        const b: BuildingRec = {
          id: dv.getUint32(o, true), year: dv.getUint16(o + 4, true), use: dv.getUint8(o + 6), style: dv.getUint8(o + 7),
          floors: dv.getUint8(o + 8), flags: dv.getUint8(o + 9), height: dv.getUint16(o + 10, true) / 10,
          minHeight: dv.getUint16(o + 12, true) / 10, rings: [],
        };
        o += 14; b.rings = rings(); out.buildings.push(b);
      }
    } else if (t === TAG_GRND) {
      for (let k = 0; k < count; k++) { const kind = dv.getUint8(o); o += 1; out.ground.push({ kind, rings: rings() }); }
    } else if (t === TAG_WAO) {
      for (let k = 0; k < count && k < out.buildings.length; k++) {
        const b = out.buildings[k]; b.ao = b.rings.map((r) => { const n = r.length; const a = new Uint8Array(buf, o, n).slice(); o += n; return a; });
      }
    } else if (t === TAG_DOOR) {
      for (let k = 0; k < count; k++) {
        const fl = dv.getUint8(o + 14); // byte 15 is padding
        out.doors.push({ buildingId: dv.getUint32(o, true), x: dv.getInt16(o + 4, true) / 100, z: dv.getInt16(o + 6, true) / 100, yaw: dv.getInt16(o + 8, true) / 100,
          style: DOOR_STYLES[dv.getUint8(o + 10)] ?? 'shop', width: dv.getUint8(o + 11) / 10, height: dv.getUint8(o + 12) / 10, rise: dv.getUint8(o + 13) / 100, nightGate: !!(fl & 1), enterable: !!(fl & 2), marquee: !!(fl & 4) });
        o += 16;
      }
    } else if (t === TAG_PNT) {
      for (let k = 0; k < count; k++) {
        const kind = dv.getUint8(o), width = dv.getUint8(o + 1) / 100, n = dv.getUint16(o + 2, true); o += 4;
        const pts = new Float32Array(n * 2); for (let q = 0; q < n * 2; q++) { pts[q] = dv.getInt16(o, true) / 100; o += 2; }
        out.paint.push({ kind, width, pts });
      }
    } else if (t === TAG_POIS) {
      for (let k = 0; k < count; k++) {
        out.pois.push({ kind: dv.getUint8(o), x: dv.getInt16(o + 1, true) / 100, z: dv.getInt16(o + 3, true) / 100, heading: dv.getInt16(o + 5, true) / 100 });
        o += 7;
      }
    }
    o = end;
  }
  if (out.buildings.some((b) => RESHAPED.has(b.id) || OLDER.has(b.id))) out.buildings = out.buildings.flatMap((b): BuildingRec[] => (OLDER.get(b.id)?.was === b.height && (OLDER.get(b.id)!.points ?? b.rings[0].length / 2) === b.rings[0].length / 2 ? OLDER.get(b.id)!.now : RESHAPED.get(b.id))?.map(({ ring, ...q }) => ({ ...b, floors: Math.max(1, Math.round((b.floors * q.height) / Math.max(1, b.height))), ...q, ...(ring ? { ao: undefined, rings: [Float32Array.from(ring, (v, k) => v - ((k % 2 ? out.j : out.i) + 0.5) * 200)] } : {}) })) ?? [b]);
  // the map's stand-in marquees (a band of bulbs over the shop) go where 42nd Street's own fronts hang real ones, Seventh to past Eighth Avenue
  for (const d of out.doors) if (d.marquee) { const x = d.x + (out.i + 0.5) * 200, z = d.z + (out.j + 0.5) * 200; if (x > -945 && x < -620 && z > -1632 && z < -1390) d.marquee = false; }
  if (out.buildings.some((b) => NOT_THERE.has(b.id))) { out.buildings = out.buildings.filter((b) => !NOT_THERE.has(b.id)); out.doors = out.doors.filter((d) => !NOT_THERE.has(d.buildingId)); }
  return out;
}

// ---------------------------------------------------------------- writer
export class ByteWriter {
  private buf = new ArrayBuffer(1 << 16);
  private dv = new DataView(this.buf);
  o = 0;
  private need(n: number) {
    if (this.o + n <= this.buf.byteLength) return;
    let cap = this.buf.byteLength * 2; while (cap < this.o + n) cap *= 2;
    const nb = new ArrayBuffer(cap); new Uint8Array(nb).set(new Uint8Array(this.buf, 0, this.o));
    this.buf = nb; this.dv = new DataView(nb);
  }
  u8(v: number) { this.need(1); this.dv.setUint8(this.o, v); this.o += 1; }
  u16(v: number) { this.need(2); this.dv.setUint16(this.o, v, true); this.o += 2; }
  i16(v: number) { this.need(2); this.dv.setInt16(this.o, v, true); this.o += 2; }
  u32(v: number) { this.need(4); this.dv.setUint32(this.o, v >>> 0, true); this.o += 4; }
  setU32(at: number, v: number) { this.dv.setUint32(at, v >>> 0, true); }
  bytes() { return new Uint8Array(this.buf, 0, this.o).slice(); }
}

const clampI16 = (v: number) => Math.max(-32767, Math.min(32767, Math.round(v)));
const clampU16 = (v: number) => Math.max(0, Math.min(65535, Math.round(v)));

/** rings: arrays of [x,z] in chunk-local metres. */
function writeRings(w: ByteWriter, rings: [number, number][][]) {
  w.u16(rings.length);
  for (const r of rings) { w.u16(r.length); for (const [x, z] of r) { w.i16(clampI16(x * 100)); w.i16(clampI16(z * 100)); } }
}

export interface WBuilding { id: number; year: number; use: number; style: number; floors: number; flags: number; height: number; minHeight: number; rings: [number, number][][]; ao?: [number, number][][] }
export interface WGround { kind: number; rings: [number, number][][] }
export interface WPoi { kind: number; x: number; z: number; heading: number }
export interface WPaint { kind: number; width: number; pts: [number, number][] }

export function writeChunk(i: number, j: number, b: WBuilding[], g: WGround[], p: WPoi[], paint: WPaint[] = [], doors: DoorRecC[] = []): Uint8Array {
  const w = new ByteWriter();
  w.u32(MAGIC); w.u16(VERSION); w.u16(0); w.i16(i); w.i16(j);
  const section = (t: number, count: number, body: () => void) => {
    w.u32(t); const lenAt = w.o; w.u32(0); const start = w.o; w.u32(count); body(); w.setU32(lenAt, w.o - start);
  };
  section(TAG_BLDG, b.length, () => {
    for (const x of b) {
      w.u32(x.id); w.u16(x.year); w.u8(x.use); w.u8(x.style); w.u8(Math.min(255, x.floors)); w.u8(x.flags);
      w.u16(clampU16(x.height * 10)); w.u16(clampU16(x.minHeight * 10)); writeRings(w, x.rings);
    }
  });
  if (b.some((x) => x.ao)) section(TAG_WAO, b.length, () => {
    for (const x of b) x.rings.forEach((r, ri) => r.forEach((_, k) => { const e = x.ao?.[ri]?.[k] ?? [127.5, 0]; w.u8(Math.min(255, Math.round(e[0] * 2))); w.u8(Math.min(255, Math.round(e[1] / 2))); }));
  });
  section(TAG_GRND, g.length, () => { for (const x of g) { w.u8(x.kind); writeRings(w, x.rings); } });
  section(TAG_PNT, paint.length, () => {
    for (const x of paint) { w.u8(x.kind); w.u8(Math.min(255, Math.round(x.width * 100))); w.u16(x.pts.length); for (const [px, pz] of x.pts) { w.i16(clampI16(px * 100)); w.i16(clampI16(pz * 100)); } }
  });
  if (doors.length) section(TAG_DOOR, doors.length, () => {
    for (const d of doors) {
      w.u32(d.buildingId); w.i16(clampI16(d.x * 100)); w.i16(clampI16(d.z * 100)); w.i16(clampI16(d.yaw * 100));
      w.u8(Math.max(0, DOOR_STYLES.indexOf(d.style))); w.u8(Math.min(255, Math.round(d.width * 10))); w.u8(Math.min(255, Math.round(d.height * 10)));
      w.u8(Math.min(255, Math.round(d.rise * 100))); w.u8((d.nightGate ? 1 : 0) | (d.enterable ? 2 : 0) | (d.marquee ? 4 : 0)); w.u8(0);
    }
  });
  section(TAG_POIS, p.length, () => {
    for (const x of p) { w.u8(x.kind); w.i16(clampI16(x.x * 100)); w.i16(clampI16(x.z * 100)); w.i16(clampI16(x.heading * 100)); }
  });
  return w.bytes();
}
