/**
 * Lays streets of 1974 that today's map has lost back into the finished map (docs/streets/STREETS_1974.md).
 *    npx tsx tools/streets/plan1974.ts <patch name> [--write]
 *  public/data/streets.json gets the center line; the chunks it crosses get roadway in place of sidewalk, plaza or park, its lane dashes and
 *  crosswalks, all as tools/pipeline/build.ts makes them. Buildings, doors and everything else in a chunk stay byte for byte. Refuses to pave
 *  under a building, and does nothing the second time. Afterwards: npm run data:lanes, roadnoise, furniture.ts, curbTrash.ts, shopWork.ts.
 */
import fs from 'node:fs';
import { ByteWriter, GroundKind, PaintKind, readChunk, TAG_GRND, TAG_PNT, writeChunk, type WGround, type WPaint } from '../../src/shared/chunkFormat';
import { bufferLines, difference, intersect, union } from '../pipeline/clip';

type P = [number, number]; type Poly = P[][];
interface Street { n: string; c: string; w: number; o: number; p: number[]; /** no room to park (sim's lanes) */ np?: 1 }
export interface Patch {
  /** center lines to add, paved to their width; `bare`: without the usual dashes and crosswalks */ streets: (Street & { bare?: boolean })[];
  /** paint read off a photograph: dashes along a line, or solid lines `w` wide */ dashes?: P[][]; lines?: { w: number; at: P[] }[];
  /** today's center lines to take out: name and first point */ drop?: [string, number, number][];
  /** roadway that goes back to sidewalk, before anything is paved */ close?: Poly[];
  /** strips that together cover the open asphalt, for the ground's looks (src/world/streets/roadFields.ts) */ fields?: { w: number; p: number[]; x?: 1 }[];
  /** furniture that would stand in the new roadway: from x, z to x, z */ moves?: [number, number, number, number][];
  /** the center line as it ran before: what stands at its curbs moves sideways as far as the new line lies from it */ follow?: P[]; /** and how wide it was */ followW?: number;
  /** crossings that slide along the other street: from x, z to x, z */ nodes?: [number, number, number, number][];
  /** where today's paint goes */ wipe?: Poly[];
  /** today's park beds and paths that were plain sidewalk; what public/data/parks.json has there goes too */ flat?: Poly[];
  /** a park's fence, trees, benches and lamps that step back from a strip made sidewalk: the place, and how far in x and z */ back?: [Poly, number, number][];
  /** open asphalt besides the streets' own strips */ pave?: Poly[]; /** the paint round it stays */ keepPaint?: true;
  /** kept as sidewalk inside the new roadway */ islands?: Poly[];
}
const box = (x0: number, z0: number, x1: number, z1: number): Poly => [[[x0, z0], [x1, z0], [x1, z1], [x0, z1]]];
/** a curb corner rounded off: `len` m back from the corner along both curbs */
const corner = (c: P, a: P, b: P, len: number): Poly => { const A: P = [c[0] + a[0] * len, c[1] + a[1] * len], B: P = [c[0] + b[0] * len, c[1] + b[1] * len]; return [[c, ...Array.from({ length: 7 }, (_, i): P => { const t = i / 6, u = 1 - t; return [u * u * A[0] + 2 * u * t * c[0] + t * t * B[0], u * u * A[1] + 2 * u * t * c[1] + t * t * B[1]]; })]]; };
/** where Fifth and W 24th meet: Broadway passes through the same point, so that the sim makes one crossing of it */
const CROSS: P = [-18.6, -116.1];
/** Broadway's crossings from W 27th to W 32nd, south to north. Between them the city bent the roadway up to 3 m aside after 2009 */
const BWAY: P[] = [[-128.3, -350.4], [-158.8, -429.2], [-189.4, -509], [-219.8, -587.3], [-250, -666], [-280.9, -745.5]];
/** a street laid anew through its crossings `at` (south to north), `w` wide, in place of today's pieces that begin at `drop`; everything between the crossings that was roadway goes back to
 *  sidewalk first. `ends`: half the first and the last cross street. A crossing that moves takes the other street's corner point along */
function midway(at: P[], w: number, follow: P[], followW: number, ends: [number, number], drop: P[], nodes: [number, number, number, number][] = []): Patch {
  const x = (l: P[], z: number) => { for (let i = 1; i < l.length; i++) if (z <= l[i - 1][1] && z >= l[i][1]) return l[i - 1][0] + ((l[i][0] - l[i - 1][0]) * (z - l[i - 1][1])) / (l[i][1] - l[i - 1][1] || 1); return NaN; }, last = at.length - 1;
  return { drop: drop.map(([a, b]) => ['Broadway', a, b]), follow, followW, streets: at.slice(1).map((n, i) => ({ n: 'Broadway', c: 'secondary', w, o: 1, p: [...n, ...at[i]] })),
    nodes: [...at.flatMap(([a, z]): [number, number, number, number][] => { const o = follow.find((q) => Math.abs(q[1] - z) < 0.05); return o && Math.abs(o[0] - a) > 0.05 ? [[o[0], o[1], a, z]] : []; }), ...nodes],
    close: at.slice(1).map((n, i): Poly => { const a = at[i][1] - (i ? 5.3 : ends[0]), b = n[1] + (i + 1 === last ? ends[1] : 5.3), zs = [a, a + (b - a) / 3, a + (2 * (b - a)) / 3, b], l = zs.map((z): P => [Math.min(x(at, z), x(follow, z)) - 11.5, z]), r = zs.map((z): P => [Math.max(x(at, z), x(follow, z)) + 11.5, z]); return [[...l, ...r.reverse()]]; }) };
}
export const PATCHES: Record<string, Patch> = {
  // The same stretch once more, now with the curbs of the aerial of 1996: 13.4 m (44 feet) wide, a meter further east, so that both sidewalks get their share. SEEN 1996
  broadway27: midway([[-127.3, -350.4], [-157.8, -429.2], [-188.4, -509], [-218.8, -587.3], [-249, -666], [-279.9, -745.5]], 13.4, BWAY, 15, [5.3, 5.3], BWAY.slice(1)),
  // Broadway from W 35th to W 42nd: midway between the house fronts and 17.5 m wide with its parking lanes, wherever the aerial of 1996 shows it out of the shade; today's line
  // strays up to 5 m from there, for the plazas of 2008 and after. GUESSED the same in 1974
  broadway35: { ...midway([[-379.6, -993.5], [-409, -1071.7], [-438.4, -1150.3], [-463.8, -1226], [-488.3, -1308.8], [-509.2, -1385.2], [-531.4, -1464.4], [-557.5, -1548.9]], 17.5,
    [[-379.6, -993.5], [-382.3, -999.9], [-398.2, -1037], [-410.3, -1064.2], [-413.6, -1071.7], [-416.2, -1078.8], [-440, -1142.6], [-442.9, -1150.3], [-445.2, -1157.3], [-465.5, -1220.8], [-466.4, -1226], [-468.3, -1236.4], [-475.3, -1261.1], [-477.7, -1277.5], [-483.3, -1298.7], [-486, -1308.8], [-487.8, -1315.4], [-505.5, -1378.4], [-507.2, -1385.1], [-512, -1385.2], [-514.2, -1393.4], [-532.1, -1457.1], [-534.2, -1464.4], [-536.1, -1471.4], [-554.3, -1537.5], [-557.5, -1548.9]], 15, [5.3, 9.3],
    [[-413.6, -1071.7], [-442.9, -1150.3], [-466.4, -1226], [-486, -1308.8], [-507.2, -1385.2], [-534.2, -1464.4], [-557.5, -1548.9]], [[-512, -1385.2, -509.2, -1385.2], [-507.2, -1385.2, -509.2, -1385.2]]),
    // planters of the later plaza by W 36th; one pair of crosswalks at W 40th, where today's map has two crossings
    flat: [box(-414, -1106, -400, -1085)], wipe: [box(-531, -1390.5, -488, -1379.8)], lines: [-522.9, -519.9, -498.5, -495.5].map((x) => ({ w: 0.3, at: [[x, -1390.2], [x, -1380.2]] as P[] })) },
  // Broadway through the Tenderloin: one straight roadway along the house fronts, 159 degrees on the compass of this map from end to end. INFERRED: the houses
  // stand in that line and the crossings lie on it; the bends belong to the traffic plans of 2009 and after
  broadway: {
    drop: ([[-134.3, -371.1], [-150.1, -409.9], [-163.6, -446.9], [-180.3, -485.1], [-195.5, -530], [-210.4, -567.4], [-219.8, -587.3], [-225, -606.5], [-242.2, -645.7], [-250, -666], [-256.7, -686.3], [-271.4, -724.1], [-280.9, -745.5]] as P[]).map(([x, z]) => ['Broadway', x, z]),
    // the block between two cross streets, house line to house line
    close: BWAY.slice(1).map((n, i): Poly => { const s = BWAY[i], at = (z: number, o: number): P => [s[0] + ((n[0] - s[0]) * (z - s[1])) / (n[1] - s[1]) + o, z], a = s[1] - 5.3, b = n[1] + 5.3; return [[at(a, -12), at(a, 12), at(b, 12), at(b, -12)]]; }),
    streets: BWAY.slice(1).map((n, i) => ({ n: 'Broadway', c: 'secondary', w: 15, o: 1, p: [...n, ...BWAY[i]] })),
    follow: [[-128.3, -350.4], [-131.6, -359.6], [-134.3, -371.1], [-145.9, -402.9], [-150.1, -409.9], [-156.5, -423.3], [-158.8, -429.2], [-162, -437.6], [-163.6, -446.9], [-165.6, -455.4], [-168.8, -460.7], [-174.1, -469], [-180.3, -485.1], [-189.4, -509], [-194.4, -521.8], [-195.5, -530], [-204.9, -555.3], [-210.4, -567.4], [-217, -580.1], [-219.8, -587.3], [-224.8, -600.3], [-225, -606.5], [-231.2, -622.8], [-236.1, -628], [-242.2, -645.7], [-250, -666], [-252.7, -673.9], [-256.7, -686.3], [-257.9, -691.3], [-267.8, -717.4], [-271.4, -724.1], [-278, -738.1], [-280.9, -745.5]],
  },
  // beside the Garden, Seventh to Eighth: from the end of the block to the east to the start of the one to the west, one-way west
  w33: { streets: [{ n: 'West 33rd Street', c: 'residential', w: 10.4, o: 1, p: [-605.3, -824.5, -879.3, -823.5] }] },
  // Pershing Square: Park Avenue's two side roads run on beside the viaduct from 41st to 42nd (plazas since 2013 and 2019), and Vanderbilt from 42nd to 43rd (closed
  // 2016). Lines and widths after the city's aerial photo of 1996: both side roads continue the block to the south. Vanderbilt northbound: so in 2014, not known for 1974.
  pershing: {
    flat: [box(268, -1541, 313, -1468), box(212, -1622, 228, -1570)],
    // at 40th today's map has five small junctions in one crossing, each with its own crosswalks: one set in their place
    wipe: [box(262, -1402, 313, -1366)],
    lines: [[[271.9, -1398.6], [303.6, -1398.6]], [[271.9, -1395.6], [303.6, -1395.6]], [[273.4, -1378.8], [303.8, -1378.8]], [[273.4, -1375.8], [303.8, -1375.8]], [[268.6, -1392.8], [268.6, -1382.4]], [[265.6, -1392.8], [265.6, -1382.4]], [[306.6, -1392.6], [306.6, -1382.2]], [[309.6, -1392.6], [309.6, -1382.2]]].map((at) => ({ w: 0.3, at: at as P[] })),
    streets: [
      { n: 'Park Avenue', c: 'primary', w: 10, o: 1, p: [274.4, -1547.7, 276.6, -1464.8] }, { n: 'Park Avenue', c: 'primary', w: 9, o: 1, p: [298.5, -1464.8, 299.4, -1532, 301.2, -1547.9] },
      { n: 'Vanderbilt Avenue', c: 'unclassified', w: 10, o: 1, p: [219.8, -1547.5, 219.9, -1641.5] },
    ],
  },
  // Herald Square before 2009: Broadway from W 35th past the park's west side over W 34th, across Sixth 30 m south of it, along the slanted house front to W 33rd.
  // Curbs and the park's south tip after the aerial of 1996 (SEEN there; GUESSED the same in 1974)
  // Greeley Square's sidewalk on Sixth Avenue, where the bus stops; today's lawn runs to the curb there. GUESSED: 3 m; the fence and what stands by it step back
  greeley: { streets: [], flat: [box(-319.6, -816, -315.8, -750)], back: [[box(-319.6, -816, -315.6, -762.3), 2.9, 0]] },
  herald: {
    moves: [[-341.3, -919.78, -366.5, -919.2]], // a street sign, to the northwest corner of W 34th
    flat: [[[[-353.4, -951], [-340, -951], [-339.6, -922], [-347, -922]]]], pave: [[[[-353.4, -951], [-340, -951], [-339, -918], [-352, -918]]]],
    streets: [
      { n: 'Broadway', c: 'secondary', w: 15, o: 1, p: [-379.6, -993.5, -360.8, -950, -343.1, -909.5] },
      { n: 'Broadway', c: 'secondary', w: 15, o: 1, p: [-343.1, -909.5, -328.4, -879.4], bare: true }, { n: 'Broadway', c: 'secondary', w: 13, o: 1, p: [-328.4, -879.4, -320.4, -855, -309.5, -830.3], bare: true },
    ],
    dashes: [[[-321.6, -873], [-314.6, -852], [-308.5, -839]]], lines: [-837.1, -834.1].map((z) => ({ w: 0.3, at: [[-318, z], [-305.8 + (z + 837.1) * 0.4, z]] as P[] })),
  },
  // 1411 Broadway's plaza, W 39th to W 40th: bare paving from 1968 on; the beds on today's map are later
  garment1411: { flat: [box(-530, -1377, -500, -1314.5)], streets: [] },
  // Times Square's east side, 44th to 45th: today's center line runs Broadway into the houses. East curb traced from the aerial of 1996 (cars stand along it);
  // GUESSED: that it was the same in 1974. The strip between it and the house line is sidewalk, about 8 m.
  timessq: {
    drop: [['Broadway', -595.5, -1786.1]],
    close: [[[[-586.5, -1727], [-590.5, -1740], [-594, -1755], [-596.5, -1772], [-598.5, -1787], [-583, -1787], [-576, -1727]]]],
    streets: [{ n: 'Broadway', c: 'secondary', w: 12, o: 1, p: [-608, -1794, -604.6, -1784, -602.5, -1772, -600, -1755, -596.5, -1740, -592.5, -1721.5], bare: true }],
    wipe: [[[[-598.2, -1786], [-598.2, -1729], [-583, -1729], [-583, -1786]]]], dashes: [[[-601.5, -1776], [-599.8, -1754], [-594.5, -1732]]],
    lines: [{ w: 0.3, at: [[-598.6, -1783.2], [-598, -1783.2]] }, { w: 0.3, at: [[-598.6, -1780], [-597.5, -1780]] }],
  },
  // its curb by W 44th 1 m further out, onto the roadway's edge, and the crosswalks cut to it
  timessq_corner: { streets: [], close: [[[[-590.6, -1741.3], [-586.6, -1722.8], [-585.9, -1719.5], [-584, -1719.5], [-584, -1741.3]]]], wipe: [box(-593.2, -1726.3, -592.2, -1722.4), box(-598.7, -1784, -597.9, -1779.5)],
    lines: [{ w: 0.3, at: [[-600.2, -1725.3], [-587.6, -1726.2]] }, { w: 0.3, at: [[-600.1, -1722.3], [-587, -1723.3]] }] },
  // The crosswalk over the mouth of W 24th at Broadway, which the Madison patch forgot. GUESSED: two plain lines like all the others
  madison24: { streets: [], wipe: [box(-43, -121, -39, -111.2)], lines: [-42.4, -39.4].map((x) => ({ w: 0.3, at: [[x, -121.1], [x, -111.1]] as P[] })) },
  // Madison Square as it was before 2008. Curbs traced from the city's aerial photo of 1996, laid over this map by its coordinates (Worth Square's lawn falls
  // on ours to 1 m). SEEN: the two islands above 23rd stand in a photograph of 1979. GUESSED: that they stood in 1974; paint kept to dashes, plain crosswalks
  // and the lines that close on the islands' noses, without 1996's chevrons and ladder bars.
  madison: {
    drop: [['Broadway', -18.6, -144.9], ['', -18.2, -251], ['', -11, -201.7], ['', -10.9, -194.1], ['West 25th Street', -10.9, -194.1], ['Broadway', -8.6, -125.8], ['Broadway', -4, -116.9], ['Broadway', 4.4, -103.4]],
    close: [box(-80, -188.8, 40, -41.2), box(-10, -262, 6, -188.8)],
    wipe: [box(-30, -262, -8, -222)],
    fields: [{ w: 12, p: [-15.3, -188.5, -12, -160, -9.2, -141, -2.8, -123.5, 3.6, -99, 12.8, -72, 21.3, -46, 22, -44] }, { w: 12, p: [-41.2, -133.8, -29.4, -114, -25, -103.5, -21.6, -90] }, { w: 16, p: [-31, -139, -14, -128], x: 1 }, { w: 22, p: [-26, -122, -12, -120], x: 1 }, { w: 13, p: [-14, -126, -5, -96, 5, -60] }, { w: 10, p: [-20, -100, -14, -60] }, { w: 5, p: [-10.6, -96, -10.6, -44] }, { w: 6, p: [-36, -144, -28, -144] }, { w: 5, p: [-25, -41.4, 27, -41.4] }],
    moves: [[-27.57, -125.18, -47.6, -131.3], [-28.59, -124.03, -52.6, -141.6], [-28.8, -126.75, -53, -120.2], [-28.93, -122.35, -45.4, -122.9], [-27.95, -108.95, -36, -108.6], [-27.3, -128.38, -36.2, -148.4], [-28.32, -122.74, -46.6, -122.6], [12.51, -42.01, -5.5, -44.2]],
    streets: [
      { n: 'Broadway', c: 'secondary', w: 13, o: 1, p: [-67.4, -194, -55.5, -168, -39.5, -132, ...CROSS], bare: true },
      { n: 'Broadway', c: 'secondary', w: 13, o: 1, p: [...CROSS, -8, -104, -1.5, -95], bare: true },
      { n: 'Broadway', c: 'secondary', w: 8.8, o: 1, p: [-1.5, -95, 8.3, -45, 25.4, -31.8], bare: true, np: 1 },
      { n: 'Broadway', c: 'secondary', w: 9.2, o: 1, p: [-1.5, -95, 8.7, -87, 22.6, -45, 25.4, -31.8], bare: true, np: 1 },
    ],
    pave: [
      [[[-46.4, -130.7], [-34.6, -110.9], [-32.6, -107], [-30.4, -101.5], [-28.7, -96], [-27.6, -91], [-27.1, -86], [-27.1, -39.8], [29, -39.8], [27, -48], [18.5, -74], [9.3, -101], [3, -125], [-3.6, -143], [-6, -160], [-9.3, -187], [-10, -189], [-27.1, -189], [-27.1, -147.2], [-38, -147.6], [-39.9, -150.6], [-42.5, -153]]],
      box(-81, -121.3, -27, -110.9), corner([-40.8, -121.3], [-1, 0], [-0.51, -0.86], 3.2), corner([-34.6, -110.9], [-1, 0], [0.46, 0.89], 3.2),
    ],
    islands: [
      [[[-54.3, -181.5], [-52, -186], [-46, -188.7], [-26.4, -188.7], [-25, -185], [-25, -150.5], [-26, -148], [-28.4, -146.9], [-35.7, -146.9], [-38.2, -148], [-39.6, -150.4]]],
      [[[-8.8, -42.6], [3.6, -42.6], [-6.4, -87.6], [-7.3, -88.4], [-8.2, -87.6]]], [[[12.9, -42.6], [17, -42.6], [4.5, -86.6], [3.2, -87.5], [2.1, -86.6]]],
    ],
    dashes: [[[-22.8, -259], [-22.8, -222]], [[-18.4, -259], [-18.4, -222]], [[-14, -259], [-14, -222]], [[-20, -186], [-20, -146]], [[-14.8, -186], [-14.4, -146]], [[-10.7, -123], [-6.4, -102], [-2.4, -82], [8, -48]], [[-3.2, -123], [1.4, -103], [9.6, -83], [21.6, -48]], [[-27, -112], [-23.4, -92], [-21.6, -77], [-21.6, -48]], [[-15.4, -82], [-15.2, -48]], [[-60.5, -180], [-41, -134]]],
    lines: [
      { w: 0.15, at: [[-13, -114], [-8.4, -88.5]] }, { w: 0.15, at: [[-13, -114], [-6.6, -88.8]] }, { w: 0.15, at: [[-3.4, -109], [1.9, -87.5]] }, { w: 0.15, at: [[-3.4, -109], [4.3, -87.5]] },
      ...[-45.9, -42.9].flatMap((z) => [[-27.1, -9], [3.2, 12.4], [16.6, 27.6]].map(([a, b]) => ({ w: 0.3, at: [[a, z], [b, z]] as P[] }))),
      // from W 24th over Worth Square's south end to the park. GUESSED: in 1996 both crossings lay 5 to 15 m further south and met on striped asphalt
      ...[0, 3].flatMap((o) => [{ w: 0.3, at: [[-24.8, -151.2 + o], [-4.9 + o * 0.3, -151.2 + o]] as P[] }, { w: 0.3, at: [[-52.6 + o * 0.45, -145.2 + o * 0.9], [-40.6 + o * 0.55, -151 + o * 0.9]] as P[] }]),
    ],
  },
};

const area = (p: Poly) => Math.abs(p.reduce((s, r, k) => { let a = 0; for (let i = 0, j = r.length - 1; i < r.length; j = i++) a += r[j][0] * r[i][1] - r[i][0] * r[j][1]; return s + (k ? -1 : 1) * Math.abs(a / 2); }, 0));
const within = ([x, z]: P, l: Poly[]) => l.some((p) => p.reduce((s, r) => { for (let i = 0, j = r.length - 1; i < r.length; j = i++) if (r[i][1] > z !== r[j][1] > z && x < ((r[j][0] - r[i][0]) * (z - r[i][1])) / (r[j][1] - r[i][1]) + r[i][0]) s = !s; return s; }, false));
/** the same areas and 3 m round them: old paint there belonged to the old layout */
const bufferClose = (l: Poly[]) => union([...l, ...bufferLines(l.map((p) => ({ half: 3, pts: [...p[0], p[0][0]] })))]);
const total = (l: Poly[]) => l.reduce((s, p) => s + area(p), 0);

/** the photographed paint as strokes */
function drawn(p: Patch): { kind: number; width: number; pts: P[] }[] {
  const out: { kind: number; width: number; pts: P[] }[] = (p.lines ?? []).map((l) => ({ kind: PaintKind.CrosswalkLine, width: l.w, pts: l.at }));
  for (const l of p.dashes ?? []) { let skip = 0; for (let k = 1; k < l.length; k++) { const [a, b] = [l[k - 1], l[k]], L = Math.hypot(b[0] - a[0], b[1] - a[1]), at = (t: number): P => [a[0] + ((b[0] - a[0]) * t) / L, a[1] + ((b[1] - a[1]) * t) / L]; let t = skip; for (; t + 3.05 <= L; t += 12.2) out.push({ kind: PaintKind.LaneDash, width: 0.11, pts: [at(t), at(t + 3.05)] }); skip = Math.max(0, t - L); } }
  return out;
}

export function paintOf(streets: Street[], all: Street[]): { kind: number; width: number; pts: P[] }[] {
  const out: { kind: number; width: number; pts: P[] }[] = [], near = (a: P, b: P) => Math.hypot(a[0] - b[0], a[1] - b[1]) < 0.5;
  for (const s of streets) {
    if ((s as { bare?: boolean }).bare) continue; const pts: P[] = []; for (let i = 0; i < s.p.length; i += 2) pts.push([s.p[i], s.p[i + 1]]);
    // the streets it meets at either end: how far the crossing reaches
    const cross = (e: P) => Math.max(s.w, ...all.filter((q) => q.p.some((_, i) => i % 2 === 0 && near([q.p[i], q.p[i + 1]], e))).map((q) => q.w));
    const L = pts.slice(1).reduce((n, b, i) => n + Math.hypot(b[0] - pts[i][0], b[1] - pts[i][1]), 0), at = (t: number): { p: P; u: P } => { let k = 1; while (k < pts.length - 1) { const l = Math.hypot(pts[k][0] - pts[k - 1][0], pts[k][1] - pts[k - 1][1]); if (t <= l) break; t -= l; k++; } const a = pts[k - 1], b = pts[k], l = Math.hypot(b[0] - a[0], b[1] - a[1]), u: P = [(b[0] - a[0]) / l, (b[1] - a[1]) / l]; return { p: [a[0] + u[0] * t, a[1] + u[1] * t], u }; };
    const lanes = Math.max(1, Math.round(s.w / 3.4)), DASH = 3.05, GAP = 9.15, clear0 = cross(pts[0]) / 2 + 9, clear1 = cross(pts[pts.length - 1]) / 2 + 9;
    for (let k = 1; k < lanes; k++) { const o = -s.w / 2 + (k * s.w) / lanes, kind = s.o === 0 && k * 2 === lanes ? PaintKind.Yellow : PaintKind.LaneDash;
      for (let t = clear0; t + DASH < L - clear1; t += DASH + GAP) { const a = at(t), b = at(t + DASH); out.push({ kind, width: 0.11, pts: [[a.p[0] - a.u[1] * o, a.p[1] + a.u[0] * o], [b.p[0] - b.u[1] * o, b.p[1] + b.u[0] * o]] }); } }
    for (const [end, dir] of [[pts[0], 1], [pts[pts.length - 1], -1]] as [P, number][]) for (const d of [cross(end) / 2 + 1.2, cross(end) / 2 + 4.2]) { const a = at(dir > 0 ? d : L - d), h = s.w / 2; out.push({ kind: PaintKind.CrosswalkLine, width: 0.3, pts: [[a.p[0] + a.u[1] * h, a.p[1] - a.u[0] * h], [a.p[0] - a.u[1] * h, a.p[1] + a.u[0] * h]] }); }
  }
  return out;
}

/** the chunk's bytes with other ground and paint, every other section as it was */
export function splice(old: Uint8Array, ground: WGround[], paint: WPaint[], i: number, j: number): Uint8Array {
  const sections = (b: Uint8Array) => { const dv = new DataView(b.buffer, b.byteOffset, b.byteLength), m: { tag: number; bytes: Uint8Array }[] = []; for (let o = 12; o < b.length;) { const len = dv.getUint32(o + 4, true); m.push({ tag: dv.getUint32(o, true), bytes: b.subarray(o, o + 8 + len) }); o += 8 + len; } return m; };
  const fresh = sections(writeChunk(i, j, [], ground, [], paint)), w = new ByteWriter(); for (const v of old.subarray(0, 12)) w.u8(v);
  for (const s of sections(old)) for (const v of s.tag === TAG_GRND || s.tag === TAG_PNT ? fresh.find((f) => f.tag === s.tag)!.bytes : s.bytes) w.u8(v);
  return w.bytes();
}

/** every outline the same way round: the clipper lets two that run against each other cancel out */
const round = (l?: Poly[]) => l?.map((p) => p.map((r) => (r.reduce((a, q, i) => { const o = r[(i + r.length - 1) % r.length]; return a + o[0] * q[1] - q[0] * o[1]; }, 0) < 0 ? [...r].reverse() : r)));

export function apply(given: Patch, dir = 'public/data') {
  const patch: Patch = { ...given, close: round(given.close), pave: round(given.pave), islands: round(given.islands), flat: round(given.flat), wipe: round(given.wipe) };
  const file = `${dir}/streets.json`, streets = JSON.parse(fs.readFileSync(file, 'utf8')) as Street[], world = JSON.parse(fs.readFileSync(`${dir}/world.json`, 'utf8')), S = world.chunkSize as number;
  const add = patch.streets.filter((s) => !streets.some((q) => q.n === s.n && String(q.p) === String(s.p))), lines = patch.streets.map((s) => ({ half: s.w / 2, pts: s.p.flatMap((_, i) => (i % 2 ? [] : [[s.p[i], s.p[i + 1]] as P])) }));
  if (patch.nodes && add.length) for (const q of streets) for (let k = 0; k < q.p.length; k += 2) for (const [a, b, c, d] of patch.nodes) if (Math.hypot(q.p[k] - a, q.p[k + 1] - b) < 0.12 && !patch.drop?.some(([n, x, z]) => q.n === n && Math.hypot(q.p[0] - x, q.p[1] - z) < 0.2)) { q.p[k] = c; q.p[k + 1] = d; break; }
  if (patch.nodes && add.length) for (const q of streets) for (let k = 2; k < q.p.length; k += 2) if (q.p.length > 4 && q.p[k] === q.p[k - 2] && q.p[k + 1] === q.p[k - 1]) { q.p.splice(k, 2); k -= 2; }
  const drop = (q: Street) => !!patch.drop?.some(([n, x, z]) => q.n === n && Math.hypot(q.p[0] - x, q.p[1] - z) < 0.2), kept = streets.filter((q) => !drop(q)), close = patch.close ?? [];
  const laid = union([...bufferLines(lines), ...(patch.pave ?? [])]), strip = patch.islands?.length ? difference(laid, patch.islands) : laid, touched = patch.keepPaint ? [] : patch.close || patch.pave || patch.wipe ? union([...bufferClose([...(patch.pave ?? []), ...close]), ...(patch.wipe ?? [])]) : [], strokes = add.length ? [...paintOf(add, kept), ...drawn(patch)] : patch.streets.length ? [] : drawn(patch) /* paint alone: its `wipe` takes away what an earlier run drew */, chunks = new Map<string, Uint8Array>(); let paved = 0;
  for (const c of world.chunks as { key: string; i: number; j: number }[]) {
    const ox = (c.i + 0.5) * S, oz = (c.j + 0.5) * S, h = S / 2, square: Poly = [[[ox - h, oz - h], [ox + h, oz - h], [ox + h, oz + h], [ox - h, oz + h]]], here = intersect(strip, [square]), shut = close.length ? intersect(close, [square]) : [], isles = patch.islands?.length ? intersect(patch.islands, [square]) : [], flat = patch.flat?.length ? intersect(patch.flat, [square]) : [], rub = patch.wipe?.length ? intersect(patch.wipe, [square]) : []; if (!here.length && !shut.length && !flat.length && !rub.length) continue;
    const bytes = new Uint8Array(fs.readFileSync(`${dir}/chunks/${c.key}.bin`)), d = readChunk(bytes.buffer.slice(0)), polys = (kind: number): Poly[] => d.ground.filter((g) => g.kind === kind).map((g) => g.rings.map((r) => Array.from({ length: r.length / 2 }, (_, k) => [r[2 * k] + ox, r[2 * k + 1] + oz] as P)));
    const under = intersect(d.buildings.filter((b) => b.minHeight < 3).map((b) => b.rings.map((r) => Array.from({ length: r.length / 2 }, (_, k) => [r[2 * k] + ox, r[2 * k + 1] + oz] as P))), here); if (total(under) > 0.5) throw new Error(`${c.key}: ${total(under).toFixed(1)} m2 of building in the new roadway`);
    const old = polys(GroundKind.Road), open = shut.length || isles.length ? difference(old, [...shut, ...isles]) : old, road = union([...open, ...here]), more = total(difference(road, old)) + total(difference(old, road)), beds = flat.length ? intersect([...polys(GroundKind.Park), ...polys(GroundKind.Plaza)], flat) : [], freed = shut.length || isles.length || beds.length ? difference([...intersect(old, [...shut, ...isles]), ...beds], here) : []; const mine = strokes.filter((s) => { const x = (s.pts[0][0] + s.pts[1][0]) / 2 - ox, z = (s.pts[0][1] + s.pts[1][1]) / 2 - oz; return x >= -h && x < h && z >= -h && z < h; }); if (more < 0.5 && !mine.length && total(beds) < 0.5 && !(add.length && rub.length)) continue; paved += more;
    const ground: WGround[] = []; for (const kind of [GroundKind.Road, GroundKind.Sidewalk, GroundKind.Park, GroundKind.Plaza, GroundKind.Lot]) for (const p of kind === GroundKind.Road ? road : kind === GroundKind.Sidewalk && freed.length ? union([...difference(polys(kind), here), ...freed]) : difference(polys(kind), flat.length && (kind === GroundKind.Park || kind === GroundKind.Plaza) ? [...here, ...flat] : here)) if (area(p) > 0.05) ground.push({ kind, rings: p.map((r) => r.map(([x, z]) => [x - ox, z - oz] as P)) });
    const paint: WPaint[] = [...d.paint.filter((q) => { const n = q.pts.length; return !touched.length || !within([(q.pts[0] + q.pts[n - 2]) / 2 + ox, (q.pts[1] + q.pts[n - 1]) / 2 + oz], touched); }).map((q) => ({ kind: q.kind, width: q.width, pts: Array.from({ length: q.pts.length / 2 }, (_, k) => [q.pts[2 * k], q.pts[2 * k + 1]] as P) })), ...mine.map((q) => ({ ...q, pts: q.pts.map(([x, z]) => [x - ox, z - oz] as P) }))];
    chunks.set(c.key, splice(bytes, ground, paint, c.i, c.j));
  }
  const fields = () => `import { DUFFY, NORTH_FIELDS } from './northGround';\n/** GENERATED by tools/streets/plan1974.ts: open asphalt wider than its streets' strips, and the raised islands in it. For the ground's looks, curbs, dirt and lamps; routes and lanes know nothing of it. */\nexport const FIELDS: { w: number; p: number[]; x?: 1 /** traffic crosses here every way: no wheel tracks */ }[] = [...${JSON.stringify(patch.fields).replace(/"x":1\}/g, '"x":1 as const}')}, ...NORTH_FIELDS];\nexport const ISLANDS: number[][] = [...${JSON.stringify((patch.islands ?? []).map((p) => p[0].flat()))}, DUFFY.flat()];\n`;
  return { add, streets: [...kept, ...add.map(({ n, c, w, o, p, np }) => ({ n, c, w, o, p, ...(np ? { np } : {}) }))], chunks, paved, strokes: strokes.length, write() { if (patch.flat) { const F = `${dir}/parks.json`, k = JSON.parse(fs.readFileSync(F, 'utf8')) as Record<string, unknown>;
      for (const [at, dx, dz] of patch.back ?? []) for (const n of ['trees', 'benches', 'lamps', 'rails']) for (const q of k[n] as number[][]) if (within(n === 'rails' ? [(q[0] + q[2]) / 2, (q[1] + q[3]) / 2] : [q[0], q[1]], [at])) { q[0] += dx; q[1] += dz; if (n === 'rails') { q[2] += dx; q[3] += dz; } }
      for (const n of ['trees', 'benches', 'lamps']) k[n] = (k[n] as number[][]).filter((q) => !within([q[0], q[1]], patch.flat!));
      k.rails = (k.rails as number[][]).map((q) => within([(q[0] + q[2]) / 2, (q[1] + q[3]) / 2], patch.flat!) ? [q[0], q[1], q[0], q[1]] : q); /* blank in place, no length: vegetation's railsides.bin and hedges count them */ fs.writeFileSync(F, JSON.stringify(k)); }
    if (patch.follow && add.length) { const F = `${dir}/furniture.json`, f = JSON.parse(fs.readFileSync(F, 'utf8')) as { items: [string, number, number, number][]; signals: number[][]; signs: number[][] }, now = add.flatMap((s) => Array.from({ length: s.p.length / 2 }, (_, i): P => [s.p[2 * i], s.p[2 * i + 1]])).sort((a, b) => b[1] - a[1]), was = [...patch.follow].sort((a, b) => b[1] - a[1]);
      const x = (l: P[], z: number) => { for (let i = 1; i < l.length; i++) if (z <= l[i - 1][1] && z >= l[i][1] && l[i - 1][1] > l[i][1]) return l[i - 1][0] + ((l[i][0] - l[i - 1][0]) * (z - l[i - 1][1])) / (l[i][1] - l[i - 1][1]); return NaN; }; let n = 0;
      const shift = (q: (string | number)[] | number[], k: number) => { const px = q[k] as number, z = q[k + 1] as number, a = x(was, z), b = x(now, z), o = Math.abs(px - a); if (!(o > 6.5 && o < 12.5) ) return; const g = patch.followW ? ((px < a ? -1 : 1) * (add[0].w - patch.followW)) / 2 / 0.94 : 0; if (Math.abs(b - a + g) < 0.05) return; q[k] = +(px + b - a + g).toFixed(2); n++; };
      for (const q of f.items) shift(q, 1); for (const q of [...f.signals, ...f.signs]) shift(q, 0); fs.writeFileSync(F, JSON.stringify(f)); console.log(`${n} pieces went with their curb`); }
    if (patch.moves) { const F = `${dir}/furniture.json`, f = JSON.parse(fs.readFileSync(F, 'utf8')) as { items: [string, number, number, number][]; signals: number[][]; signs: number[][] }; for (const [a, b, x, z] of patch.moves) { for (const q of f.items) if (Math.hypot(q[1] - a, q[2] - b) < 0.05) { q[1] = x; q[2] = z; } for (const q of [...f.signals, ...f.signs]) if (Math.hypot(q[0] - a, q[1] - b) < 0.05) { q[0] = x; q[1] = z; } } fs.writeFileSync(F, JSON.stringify(f)); }
    if (patch.fields) fs.writeFileSync('src/world/streets/roadFields.ts', fields()); fs.writeFileSync(file, JSON.stringify(this.streets)); for (const [k, b] of chunks) fs.writeFileSync(`${dir}/chunks/${k}.bin`, b); } };
}

if (process.argv[1]?.endsWith('plan1974.ts')) {
  const name = process.argv[2], patch = PATCHES[name]; if (!patch) throw new Error(`patches: ${Object.keys(PATCHES)}`);
  const r = apply(patch); if (process.argv.includes('--write')) r.write();
  console.log(`${name}: ${r.add.length} streets, ${r.paved.toFixed(0)} m2 changed, ${r.strokes} strokes of paint in ${[...r.chunks.keys()].join(', ')}${process.argv.includes('--write') ? '' : ' (not written)'}`);
}
