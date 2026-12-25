/**
 * Times Square north of W 45th Street as it stood in July 1974 (docs/research/buildings/timessq.md: dated photographs; outlines in
 * docs/exteriors/timessq_massing.json). First, rough state: the masses with their windows and shops; what each front really wore follows house by house.
 */
import type { BuildingSpec } from '../facade';
import type { MatKey } from '../kit';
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
  { id: 'ts_state', name: "Loew's State building", address: '1540 Broadway', game: 920201, parts: [[32, box(-594.7, -557, -1857.8, -1803)], [64, box(-594, -574, -1857, -1804)]], fronts: [face([-594.7, -1857.8], [-594.7, -1803]), face([-594.7, -1803], [-557, -1803]), face([-557, -1857.8], [-594.7, -1857.8])], wall: STONE, tint: [0.78, 0.75, 0.69], storey: 3.75, bay: 3.05, seed: 1540 },
  // the closed Astor and the Victoria: low, pale, all but hidden by one board
  { id: 'ts_astor', name: 'Astor Theatre', address: '1537 Broadway', game: 920113, parts: [[22, [[-633, -1803.4], [-638.4, -1833.7], [-659.9, -1833.7], [-659.9, -1803.4]]]], fronts: [face([-659.9, -1803.4], [-633, -1803.4]), face([-633, -1803.4], [-638.4, -1833.7])], wall: STONE, tint: [0.72, 0.71, 0.69], seed: 1537 },
  { id: 'ts_victoria', name: 'Victoria Theatre', address: '1547 Broadway', game: 920114, parts: [[22, [[-638.4, -1833.7], [-643.8, -1862.9], [-675, -1862.9], [-675, -1833.7]]]], fronts: [face([-638.4, -1833.7], [-643.8, -1862.9]), face([-643.8, -1862.9], [-675, -1862.9])], wall: PALE, tint: [0.85, 0.82, 0.76], seed: 1547 },
  { id: 'ts_piccadilly', name: 'Hotel Piccadilly', address: '227 West 45th Street', game: 920119, parts: [[82, box(-742, -716, -1833, -1803.4)]], fronts: [face([-742, -1803.4], [-716, -1803.4])], wall: BRICK, tint: [1.0, 1.05, 1.0], storey: 3.1, bay: 2.7, seed: 227 },
  // Seventh Avenue, east side, W 46th to 47th
  { id: 'ts_1552', name: '1552 Broadway', address: '1552 Broadway', game: 920203, parts: [[15.5, box(-593.5, -563, -1890.5, -1882.5)]], fronts: [face([-593.5, -1890.5], [-593.5, -1882.5]), face([-593.5, -1882.5], [-563, -1882.5])], wall: STONE, tint: [0.82, 0.79, 0.73], seed: 1552 },
  { id: 'ts_1560', name: '1560 Broadway', address: '1560 Broadway', game: 920204, parts: [[62, box(-593.5, -563, -1908, -1890.5)]], fronts: [face([-593.5, -1908], [-593.5, -1890.5])], wall: PALE, tint: [0.72, 0.66, 0.55], storey: 3.6, bay: 2.8, seed: 1560 },
  { id: 'ts_palace', name: 'Palace Theatre', address: '1564 Broadway', game: 920205, parts: [[45, box(-593.5, -572, -1918, -1908)]], fronts: [face([-593.5, -1918], [-593.5, -1908])], wall: STONE, tint: [0.8, 0.78, 0.73], storey: 3.6, bay: 3.2, seed: 1564 },
  { id: 'ts_1566', name: '1566 Broadway', address: '1566 Broadway', game: 920214, parts: [[9, box(-593.5, -572, -1929, -1918)]], fronts: [face([-593.5, -1929], [-593.5, -1918])], wall: STONE, tint: [0.7, 0.68, 0.64], seed: 1566 },
  { id: 'ts_w47', name: 'Seventh Avenue and W 47th Street', address: '1568 Broadway', game: 920206, parts: [[32, box(-593.5, -568, -1945.5, -1929)]], fronts: [face([-593.5, -1945.5], [-593.5, -1929]), face([-568, -1945.5], [-593.5, -1945.5])], wall: BRICK, tint: [0.55, 0.6, 0.62], storey: 3.8, bay: 2.9, seed: 1568 },
  // Broadway, west side, W 46th to 47th
  { id: 'ts_w46a', name: 'Broadway and W 46th Street', address: '1551 Broadway', game: 920209, parts: [[15, [[-649, -1882.5], [-653, -1898], [-685, -1898], [-685, -1882.5]]]], fronts: [face([-685, -1882.5], [-649, -1882.5]), face([-649, -1882.5], [-653, -1898])], wall: STONE, tint: [0.75, 0.73, 0.69], seed: 1551 },
  { id: 'ts_w46b', name: '1555 Broadway', address: '1555 Broadway', game: 920210, parts: [[19, [[-653, -1898], [-657.5, -1914], [-685, -1914], [-685, -1898]]]], fronts: [face([-653, -1898], [-657.5, -1914])], wall: PALE, tint: [0.8, 0.76, 0.68], seed: 1555 },
  { id: 'ts_w46c', name: '1559 Broadway', address: '1559 Broadway', game: 920211, parts: [[13, [[-657.5, -1914], [-662, -1930], [-685, -1930], [-685, -1914]]]], fronts: [face([-657.5, -1914], [-662, -1930])], wall: BRICK, tint: [0.8, 0.9, 0.95], seed: 1559 },
  { id: 'ts_w46d', name: 'Broadway and W 47th Street', address: '1565 Broadway', game: 920212, parts: [[17, [[-662, -1930], [-666, -1945.5], [-690, -1945.5], [-690, -1930]]]], fronts: [face([-662, -1930], [-666, -1945.5])], wall: STONE, tint: [0.78, 0.76, 0.72], seed: 1565 },
  // the north end: a low wedge under its signs, and the brick lofts behind it
  { id: 'ts_north', name: 'The north end of the square', address: '1572 Broadway', game: 920207, parts: [[9, [[-644, -1962.5], [-660, -2022], [-619.5, -2022], [-619.5, -1962.5]]]], fronts: [face([-644, -1962.5], [-619.5, -1962.5]), face([-660, -2022], [-644, -1962.5]), face([-619.5, -1962.5], [-619.5, -2022])], wall: STONE, tint: [0.85, 0.84, 0.8], seed: 1572 },
  { id: 'ts_1600', name: '1600 Broadway', address: '1600 Broadway', game: 920208, parts: [[44, [[-664, -2039], [-680, -2101], [-623, -2101], [-623, -2039]]]], fronts: [face([-664, -2039], [-623, -2039]), face([-680, -2101], [-664, -2039]), face([-623, -2039], [-623, -2101])], wall: BRICK, tint: [0.42, 0.42, 0.42], storey: 4.1, bay: 3.6, seed: 1600 },
  { id: 'ts_1633', name: 'Dark slab on W 50th Street', address: '1633 Broadway', game: 920213, parts: [[204, box(-800, -738, -2262, -2198)]], fronts: [face([-800, -2198], [-738, -2198])], wall: STONE, tint: [0.2, 0.2, 0.21], storey: 4.1, bay: 2.6, seed: 1633, extra: { kind: 'curtain', deep: false } },
];
const specs = LIST.map((h) => ({ h, s: tower({ id: h.id, name: h.name, address: h.address, gameId: h.game, parts: h.parts.map(([top, ring], i) => [i ? 0 : h.game, top, ring]), storey: h.storey ?? 3.7, bay: h.bay ?? 2.9, wall: h.wall, tint: h.tint, seed: h.seed, deep: true, fronts: h.fronts, ...h.extra }) }));
export const HOUSES: Record<string, BuildingSpec> = Object.fromEntries(specs.flatMap(({ s }) => s.map((q) => [q.id, { ...q, keepFar: true }])));
export const HOUSE_GROUPS: Record<string, string[]> = Object.fromEntries(specs.map(({ h, s }) => [h.id, s.map((q) => q.id)]));
