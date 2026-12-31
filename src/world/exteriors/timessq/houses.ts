/**
 * Times Square north of W 45th Street as it stood in July 1974 (docs/research/buildings/timessq.md: dated photographs; outlines in
 * docs/exteriors/timessq_massing.json). First, rough state: the masses with their windows and shops; what each front really wore follows house by house.
 */
import type { BuildingSpec } from '../facade';
import type { MatKey } from '../kit';
import { inModelled } from '../../../shared/geo';
import { tower, type Tower } from '../herald/west';
import type { P2, V3 } from '../midtown42/theater';

const STONE: MatKey = 'limestone_smooth', PALE: MatKey = 'terracotta_buff', BRICK: MatKey = 'brick';
/** street face from a to b (the wall looks to the right of the way from b to a: west walls run south, south walls east), with its doors */
type F = Tower['fronts'][number];
const doors = (l: number): [number, number, number][] => { const n = Math.max(1, Math.round(l / 9)); return Array.from({ length: n }, (_, i) => [((i + 0.5) * l) / n, 0.95, [6, 12, 1, 23, 17, 8][(i + Math.round(l)) % 6]]); };
const face = (a: P2, b: P2): F => [a[0], a[1], b[0], b[1], doors(Math.hypot(b[0] - a[0], b[1] - a[1]))];
const box = (x0: number, x1: number, zn: number, zs: number): P2[] => [[x0, zn], [x1, zn], [x1, zs], [x0, zs]];
interface H { id: string; name: string; address: string; game: number; parts: [number, P2[]][]; fronts: F[]; wall: MatKey; tint: V3; storey?: number; bay?: number; seed: number; extra?: Partial<Tower> }
const LIST: H[] = [
  // Loew's State, 1921: sixteen storeys, the lower seven the full lot
  { id: 'ts_state', name: "Loew's State building", address: '1540 Broadway', game: 920201, parts: [[32, box(-594.7, -557, -1863.6, -1803)], [64, box(-594, -574, -1863, -1804)]], fronts: [face([-594.7, -1863.6], [-594.7, -1803]), face([-594.7, -1803], [-557, -1803]), face([-557, -1863.6], [-594.7, -1863.6])], wall: STONE, tint: [0.78, 0.75, 0.69], storey: 3.75, bay: 3.05, seed: 1540 },
  // Seventh Avenue, east side, W 46th to 47th (999.json)
  { id: 'ts_1552', name: '1552 Broadway', address: '1552 Broadway', game: 920203, parts: [[16.9, box(-595, -570, -1891, -1882.5)]], fronts: [face([-595, -1891], [-595, -1882.5]), face([-595, -1882.5], [-570, -1882.5])], wall: STONE, tint: [0.86, 0.83, 0.77], seed: 1552 },
  { id: 'ts_1560', name: '1560 Broadway', address: '1560 Broadway', game: 920204, parts: [[57.3, box(-586, -540, -1912, -1891)], [12, box(-595, -586, -1905, -1891)]], fronts: [face([-595, -1905], [-595, -1891])], wall: PALE, tint: [0.72, 0.66, 0.55], storey: 3.4, bay: 2.8, seed: 1560 },
  { id: 'ts_palace', name: 'Palace Theatre', address: '1564 Broadway', game: 920205, parts: [[42, box(-595, -572, -1920, -1905)]], fronts: [face([-595, -1920], [-595, -1905])], wall: STONE, tint: [0.84, 0.82, 0.77], storey: 3.6, bay: 3.2, seed: 1564 },
  { id: 'ts_1568', name: 'Savings bank', address: '1568 Broadway', game: 920214, parts: [[10.5, box(-595, -568, -1945.5, -1920)]], fronts: [face([-595, -1945.5], [-595, -1920]), face([-568, -1945.5], [-595, -1945.5])], wall: STONE, tint: [0.8, 0.79, 0.75], seed: 1568 },
  // W 47th to 48th, east side (1000.json): the DeMille's office block and three old houses
  { id: 'ts_w47', name: 'DeMille Theatre', address: '701 Seventh Avenue', game: 920206, parts: [[37.8, box(-596, -546, -1993, -1961)]], fronts: [face([-596, -1993], [-596, -1961]), face([-596, -1961], [-546, -1961])], wall: STONE, tint: [0.7, 0.66, 0.57], storey: 3.5, bay: 3.3, seed: 701, extra: { crown: 1.4 } },
  { id: 'ts_711', name: '711-715 Seventh Avenue', address: '711 Seventh Avenue', game: 920215, parts: [[15.2, box(-594, -571, -2008, -1993)]], fronts: [face([-594, -2008], [-594, -1993])], wall: BRICK, tint: [0.5, 0.56, 0.56], storey: 3.1, bay: 1.7, seed: 711 },
  { id: 'ts_717', name: '717 Seventh Avenue', address: '717 Seventh Avenue', game: 920224, parts: [[14, box(-594, -571, -2016, -2008)]], fronts: [face([-594, -2016], [-594, -2008])], wall: PALE, tint: [0.95, 0.95, 0.95], seed: 717 },
  { id: 'ts_719', name: '719 Seventh Avenue', address: '719 Seventh Avenue', game: 920225, parts: [[10.1, box(-594, -571, -2024, -2016)]], fronts: [face([-594, -2024], [-594, -2016])], wall: PALE, tint: [0.98, 0.98, 0.98], storey: 4, bay: 3.4, seed: 719 },
  // Broadway, west side, W 46th to 47th (1018.json)
  { id: 'ts_w46a', name: 'Broadway and W 46th Street', address: '1551 Broadway', game: 920209, parts: [[12.2, [[-650, -1882.5], [-653.6, -1897], [-681, -1897], [-681, -1882.5]]]], fronts: [face([-681, -1882.5], [-650, -1882.5]), face([-650, -1882.5], [-653.6, -1897])], wall: PALE, tint: [1.0, 1.04, 1.3], seed: 1551 },
  { id: 'ts_w46b', name: '1555 Broadway', address: '1555 Broadway', game: 920210, parts: [[15.2, [[-653.6, -1897], [-655.4, -1904], [-681, -1904], [-681, -1897]]]], fronts: [face([-653.6, -1897], [-655.4, -1904])], wall: BRICK, tint: [0.5, 0.42, 0.38], seed: 1555 },
  { id: 'ts_w46c', name: '1557 Broadway', address: '1557 Broadway', game: 920211, parts: [[13.9, [[-655.4, -1904], [-660.4, -1924], [-681, -1924], [-681, -1904]]]], fronts: [face([-655.4, -1904], [-660.4, -1924])], wall: PALE, tint: [0.95, 0.92, 0.85], seed: 1559 },
  { id: 'ts_w46e', name: '1565 Broadway', address: '1565 Broadway', game: 920216, parts: [[14.6, [[-660.4, -1924], [-662, -1930], [-681, -1930], [-681, -1924]]]], fronts: [face([-660.4, -1924], [-662, -1930])], wall: BRICK, tint: [0.66, 0.6, 0.55], storey: 3, bay: 1.9, seed: 1563 },
  { id: 'ts_w46d', name: 'Broadway and W 47th Street', address: '1567 Broadway', game: 920212, parts: [[21.3, [[-662, -1930], [-666, -1945.5], [-705, -1945.5], [-705, -1930]]]], fronts: [face([-662, -1930], [-666, -1945.5]), face([-666, -1945.5], [-705, -1945.5])], wall: BRICK, tint: [0.4, 0.42, 0.42], storey: 4.2, bay: 3.8, seed: 1565 },
  { id: 'ts_globe', name: 'Theater, W 46th Street', address: '205 West 46th Street', game: 920217, parts: [[26.2, box(-723, -681.1, -1913, -1882.5)]], fronts: [face([-723, -1882.5], [-681.1, -1882.5])], wall: STONE, tint: [0.88, 0.87, 0.84], seed: 205 },
  // the Strand's building, W 47th to 48th, west side (1019.json)
  { id: 'ts_strand', name: 'Strand Theatre building', address: '1579 Broadway', game: 920218, parts: [[18, [[-670, -1963], [-686, -2023], [-715, -2023], [-715, -1963]]]], fronts: [face([-715, -1963], [-670, -1963]), face([-670, -1963], [-686, -2023])], wall: STONE, tint: [0.34, 0.34, 0.335], storey: 3.1, bay: 2.1, seed: 1579, extra: { crown: 1.3 } },
  // the island: a dark brown house whose whole south end is one white board, a white one behind it; then 1600 Broadway, which carries the stack of signs
  { id: 'ts_north', name: 'South end of the island', address: '1572 Broadway', game: 920207, parts: [[12.5, [[-645, -1963], [-652, -1990], [-625, -1990], [-625, -1963]]]], fronts: [face([-645, -1963], [-625, -1963]), face([-652, -1990], [-645, -1963]), face([-625, -1963], [-625, -1990])], wall: BRICK, tint: [0.15, 0.13, 0.12], storey: 3.8, seed: 1572 },
  { id: 'ts_island', name: '1578-1590 Broadway', address: '1580 Broadway', game: 920219, parts: [[13.5, [[-652, -1990], [-661, -2023], [-625, -2023], [-625, -1990]]]], fronts: [face([-661, -2023], [-652, -1990]), face([-625, -1990], [-625, -2023])], wall: STONE, tint: [0.92, 0.91, 0.88], seed: 1580 },
  { id: 'ts_1600', name: '1600 Broadway', address: '1600 Broadway', game: 920208, parts: [[36, [[-662, -2044], [-670, -2076], [-626, -2076], [-626, -2044]]]], fronts: [face([-662, -2044], [-626, -2044]), face([-670, -2076], [-662, -2044]), face([-626, -2044], [-626, -2076])], wall: BRICK, tint: [0.3, 0.28, 0.27], storey: 3.4, bay: 3.6, seed: 1600 },
  { id: 'ts_1633', name: 'Dark slab on W 50th Street', address: '1633 Broadway', game: 920213, parts: [[204, box(-800, -738, -2262, -2198)]], fronts: [face([-800, -2198], [-738, -2198])], wall: STONE, tint: [0.2, 0.2, 0.21], storey: 4.1, bay: 3.9, seed: 1633, extra: { kind: 'curtain', deep: false, blank: STONE, side: [0.2, 0.2, 0.21] } },
];
/** what stands past the modelled city (z < -1874) comes with the last chunk on Seventh Avenue */
const HOST: [number, number] = [-605, -1850];
const specs = LIST.map((h) => ({ h, s: tower({ id: h.id, name: h.name, address: h.address, gameId: h.game, parts: h.parts.map(([top, ring], i) => [i ? 0 : h.game, top, ring]), storey: h.storey ?? 3.7, bay: h.bay ?? 2.9, wall: h.wall, tint: h.tint, seed: h.seed, deep: true, fronts: h.fronts, ...h.extra }) }));
export const OUTLINES = LIST;
/** backs of the houses: away from the avenues on either side, and northward past the modelled city */
const unseen = (q: BuildingSpec): NonNullable<NonNullable<BuildingSpec['mass']>['unseen']> => { const x = (q.bbox[0] + q.bbox[1]) / 2; return [...(x > -610 ? [[1, 0] as P2] : x < -660 ? [[-1, 0] as P2] : []), ...(inModelled(q.bbox[0], q.bbox[3]) ? [[0, -1, 'far'] as [number, number, 'far']] : [[0, -1] as P2])]; };
export const HOUSES: Record<string, BuildingSpec> = Object.fromEntries(specs.flatMap(({ s }) => s.map((q) => [q.id, { ...q, ...(q.mass ? { mass: { ...q.mass, unseen: unseen(q) } } : {}), keepFar: true, ...(inModelled(q.bbox[0], q.bbox[3]) ? {} : { host: HOST }) }])));
export const HOUSE_GROUPS: Record<string, string[]> = Object.fromEntries(specs.map(({ h, s }) => [h.id, s.map((q) => q.id)]));
