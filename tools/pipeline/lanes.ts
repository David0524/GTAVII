/**
 * Lane-graph build step: public/data/streets.json + chunk POIs/ground  ->  public/data/lanes.bin (T74L).
 *   npm run data:lanes
 *
 * Deterministic: no randomness; all per-place choices use hash2() of coordinates. Steps:
 *  1. Split street centrelines at shared vertices (intersections) into raw edges.
 *  2. Cluster intersection nodes joined by very short edges (divided carriageways,
 *     Herald/Madison Square complexes) into one junction; merge plain 2-way continuations.
 *  3. Per junction: arms sorted by angle, sidewalk corners (offset-line intersections),
 *     stop-line setbacks behind the crosswalks.
 *  4. Lanes from roadway width: 2.4 m parking lane each curb (named streets), ~3 m travel
 *     lanes, 1974 one-way directions from streets.json. Lane 0 = curb lane.
 *  5. Connectors per junction: straight lane i->i, right turns curb->curb, left turns from the
 *     leftmost lane. Conflicts (crossing/merging) and priorities precomputed.
 *  6. Signals from OSM traffic_signals POIs (synthesized where a real grid intersection has
 *     none). Phase groups by arm axis; 90 s cycle; green wave offsets up/down the one-way avenues.
 *  7. Walk graph: sidewalk paths along both kerbs, crosswalks between corners; validated
 *     against chunk ground (no building, no roadway) and pruned to the largest component.
 *  8. Loiter spots (storefronts, stoops, corners, subway entrances) and bus stops.
 *  9. Traffic graph pruned to its largest strongly connected component (no dead ends).
 */
import fs from 'node:fs';
import path from 'node:path';
import { readChunk, PoiKind, GroundKind } from '../../src/shared/chunkFormat.ts';
import { CHUNK_SIZE } from '../../src/shared/geo.ts';
import { PLAYABLE_ANNEX } from '../../src/shared/bounds.ts';
import { offLimits, simEdge as edgeDistance } from '../../src/sim/simBounds.ts';
import { cumLengths, hash2, offsetPoly, polyIntersect, polyLength, pointInPolygon, projectOnPoly, reversePoly, sampleAt, subPoly } from '../../src/sim/geom.ts';
import {
  writeLaneGraph, CURB_LAT, JuncFlag, WildKind, type WildSpot, LinkKind, RoadFlag, Turn, LinkFlag, WalkKind, SpotKind,
  type Junction, type Link, type Road, type WalkEdge, type WalkNode, type Spot, type BusStop, type LaneGraph,
} from '../../src/sim/laneFormat.ts';

const ROOT = path.resolve(import.meta.dirname, '../..');
const DATA = path.join(ROOT, 'public/data');
const log = (...a: unknown[]) => console.log('[lanes]', ...a);

// ------------------------------------------------------------------ constants (documented in docs/SIM_PROGRESS.md)
const PARK_W = 2.4; // curb parking lane
const MIN_LANE_W = 3.0;
const CLUSTER_EDGE = 13; // m: intersection nodes joined by a shorter edge become one junction
const CLUSTER_SPAN = 24; // m: max span of a clustered junction
const CYCLE = 90; // s, typical Manhattan signal cycle
const YELLOW = 3, ALL_RED = 2;
const WAVE_SPEED = 10; // m/s (~22 mph) avenue progression
const CLS_RANK: Record<string, number> = { primary: 3, secondary: 2, tertiary: 2, residential: 1, unclassified: 1, living_street: 0, primary_link: 0, secondary_link: 0 };
const CLS_ID: Record<string, number> = { primary: 0, secondary: 1, tertiary: 2, residential: 3, unclassified: 4, living_street: 5, primary_link: 6, secondary_link: 7 };
/** 1974 bus routes by street (MaBSTOA avenue + crosstown routes; see SIM_PROGRESS.md). */
const BUS_STREETS = /^(5th Avenue|Madison Avenue|6th Avenue|Avenue of the Americas|7th Avenue|8th Avenue|9th Avenue|Broadway|Lexington Avenue|3rd Avenue|(East|West) (23rd|34th|42nd) Street)$/;
/** Right-of-way widths (building line to building line) for sidewalk width. */
function rightOfWay(name: string): number {
  if (/^(5th Avenue|6th Avenue|Avenue of the Americas|7th Avenue|8th Avenue|9th Avenue|Park Avenue South|3rd Avenue)$/.test(name)) return 30.5;
  if (/^(East|West) (14th|23rd|34th|42nd) Street$/.test(name)) return 30.5;
  if (/^(Madison Avenue|Broadway)$/.test(name)) return 24.4;
  if (name === 'Lexington Avenue') return 22.9;
  if (name === 'Park Avenue') return 42.7;
  if (/Street$/.test(name)) return 18.3;
  return 0;
}

// ------------------------------------------------------------------ input
interface SRec { /** travel lanes, where paint says so */ nl?: number; np?: number; n: string; c: string; w: number; o: number; p: number[]; g?: number }
/** Ground level only: the Park Ave viaduct (g 1) and the tunnels and their portal ramps (g -1) are other
 *  levels; they would make false junctions with the streets they pass over or under. (Their own lane
 *  level comes with the Grand Central bounds change.) */
const streets: SRec[] = (JSON.parse(fs.readFileSync(path.join(DATA, 'streets.json'), 'utf8')) as SRec[]).filter((s) => !s.g);
// Times Square from W 45th up to W 47th and on (streets' ground, src/world/streets/northGround.ts): the street list leaves Broadway in pieces that don't meet
// W 45th, W 46th or W 47th, with a stub of a ramp on what is an island. One line down the middle of streets' roadway, in the four lanes painted there; Seventh in four beside its parked cars.
{
  const at = (s: SRec, x: number, z: number) => Math.hypot(s.p[0] - x, s.p[1] - z) < 3 || Math.hypot(s.p[s.p.length - 2] - x, s.p[s.p.length - 1] - z) < 3;
  const bw = streets.filter((s) => s.n === 'Broadway'), top = bw.find((s) => at(s, -658.6, -1953.7)), mid = bw.find((s) => at(s, -653, -1946.4)), low = bw.find((s) => at(s, -631.9, -1865.5) && at(s, -623.7, -1802.7));
  const w46 = streets.find((s) => s.n === 'West 46th Street' && s.p.some((x, i) => i % 2 === 0 && Math.abs(x + 642.9) < 1 && Math.abs(s.p[i + 1] + 1873.9) < 1));
  if (top && mid && low && w46) {
    top.p = [-671.7, -2032.4, -665, -1990, -658.6, -1953.7]; mid.p = [-658.6, -1953.7, -653.6, -1946.4, -636.3, -1881.6, -634.3, -1874]; low.p = [-634.3, -1874, -631.9, -1865.5, -624.6, -1809.2, -623.4, -1802, -619, -1793.9];
    for (const s of [top, mid, low]) { s.np = 1; s.nl = 4; s.o = 1; }
    for (let i = 0; i + 3 < w46.p.length; i += 2) if ((w46.p[i] + 634.3) * (w46.p[i + 2] + 634.3) < 0) { w46.p.splice(i + 2, 0, -634.3, -1874); break; }
    for (const s of streets) if (s.n === '7th Avenue' && s.p[1] < -1843) s.nl = 4;
    const stub = streets.findIndex((s) => s.n === '' && at(s, -650.4, -1965.5) && at(s, -647.6, -1953.8)); if (stub >= 0) streets.splice(stub, 1);
    log('Times Square: Broadway joined up from W 45th to W 47th');
    // (and the block before One Times Square ends 12 m short of W 42nd in the list: a dead end, so nobody could drive down Broadway from W 44th on)
    const tower = bw.find((s) => at(s, -582.1, -1643.2) && at(s, -559.5, -1560.4)); if (tower) tower.p.push(-557.5, -1548.9); else log('Times Square: Broadway from W 43rd to W 42nd not found');
  }
}
const world = JSON.parse(fs.readFileSync(path.join(DATA, 'world.json'), 'utf8'));

// chunk ground + POIs in world coords
interface PolyW { rings: Float32Array[]; minX: number; minZ: number; maxX: number; maxZ: number }
const buildingsW: PolyW[] = [], roadsW: PolyW[] = [], parksW: PolyW[] = [];
const bldInfo: { p: PolyW; h: number; style: number }[] = [];
const signals: [number, number][] = [], subways: [number, number][] = [];
const toWorld = (rings: Float32Array[], ox: number, oz: number): PolyW => {
  let minX = Infinity, minZ = Infinity, maxX = -Infinity, maxZ = -Infinity;
  const out = rings.map((r) => { const a = new Float32Array(r.length); for (let k = 0; k < r.length; k += 2) { a[k] = r[k] + ox; a[k + 1] = r[k + 1] + oz; } return a; });
  for (let k = 0; k < out[0].length; k += 2) { minX = Math.min(minX, out[0][k]); maxX = Math.max(maxX, out[0][k]); minZ = Math.min(minZ, out[0][k + 1]); maxZ = Math.max(maxZ, out[0][k + 1]); }
  return { rings: out, minX, minZ, maxX, maxZ };
};
for (const c of world.chunks) {
  const buf = fs.readFileSync(path.join(DATA, 'chunks', `${c.key}.bin`));
  const d = readChunk(buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength));
  const ox = (d.i + 0.5) * CHUNK_SIZE, oz = (d.j + 0.5) * CHUNK_SIZE;
  for (const b of d.buildings) if (b.minHeight < 3) { const pw = toWorld(b.rings, ox, oz); buildingsW.push(pw); bldInfo.push({ p: pw, h: b.height, style: b.style }); }
  for (const g of d.ground) {
    if (g.kind === GroundKind.Road) roadsW.push(toWorld(g.rings, ox, oz));
    else if (g.kind === GroundKind.Park) parksW.push(toWorld(g.rings, ox, oz));
  }
  for (const p of d.pois) {
    if (p.kind === PoiKind.Signal) signals.push([p.x + ox, p.z + oz]);
    else if (p.kind === PoiKind.SubwayEntrance) subways.push([p.x + ox, p.z + oz]);
  }
}
/** Uniform grid index over polygons for point queries. */
class PolyIndex {
  cells = new Map<string, PolyW[]>();
  constructor(list: PolyW[], private cs = 40) {
    for (const p of list) for (let i = Math.floor(p.minX / cs); i <= Math.floor(p.maxX / cs); i++) for (let j = Math.floor(p.minZ / cs); j <= Math.floor(p.maxZ / cs); j++) {
      const k = `${i},${j}`; (this.cells.get(k) ?? this.cells.set(k, []).get(k)!).push(p);
    }
  }
  has(x: number, z: number) {
    const l = this.cells.get(`${Math.floor(x / this.cs)},${Math.floor(z / this.cs)}`);
    if (l) for (const p of l) if (x >= p.minX && x <= p.maxX && z >= p.minZ && z <= p.maxZ && pointInPolygon(p.rings, x, z)) return true;
    return false;
  }
}
// Times Square north of W 46th: the city data has no houses there; the lines of exteriors 8's (src/world/exteriors/timessq/houses.ts)
{
  const box = (x0: number, x1: number, z0: number, z1: number) => [x0, z0, x1, z0, x1, z1, x0, z1];
  for (const r of [box(-595, -540, -1945.5, -1882.5), box(-596, -546, -1993, -1961), box(-594, -571, -2024, -1993), [-650, -1882.5, -660.4, -1924, -666, -1945.5, -705, -1945.5, -723, -1882.5], [-670, -1963, -686, -2023, -715, -2023, -715, -1963], [-645, -1963, -652, -1990, -661, -2023, -625, -2023, -625, -1963]]) buildingsW.push(toWorld([new Float32Array(r)], 0, 0));
}
const inBuilding = new PolyIndex(buildingsW), onRoad = new PolyIndex(roadsW);
/** Inside what the sim fills (src/sim/simBounds.ts) with margin m: no lanes or walk graph beyond the edge. */
const inRegion = (x: number, z: number, m = 0) => edgeDistance(x, z) >= -m;
/** Inside the modelled ground (world.json region): ground polygons exist here. */
const GR = world.region as { minX: number; maxX: number; minZ: number; maxZ: number };
const onGround = (x: number, z: number) => x > GR.minX + 1 && x < GR.maxX - 1 && z > GR.minZ + 1 && z < GR.maxZ - 1;
log(`input: ${streets.length} streets, ${buildingsW.length} building rings, ${roadsW.length} road polys, ${signals.length} signals, ${subways.length} subway entrances`);

// ------------------------------------------------------------------ 1. nodes + raw edges
const vkey = (x: number, z: number) => `${x.toFixed(1)},${z.toFixed(1)}`;
const vcount = new Map<string, number>();
for (const s of streets) {
  const seen = new Set<string>();
  for (let k = 0; k < s.p.length; k += 2) { const key = vkey(s.p[k], s.p[k + 1]); if (!seen.has(key)) { seen.add(key); vcount.set(key, (vcount.get(key) ?? 0) + 1); } }
}
const nodeId = new Map<string, number>();
const nodePos: [number, number][] = [];
const getNode = (x: number, z: number) => { const k = vkey(x, z); let id = nodeId.get(k); if (id === undefined) { id = nodePos.length; nodeId.set(k, id); nodePos.push([x, z]); } return id; };
interface RawEdge { s: number; pts: number[]; a: number; b: number }
let raw: RawEdge[] = [];
for (let si = 0; si < streets.length; si++) {
  const p = streets[si].p, n = p.length >> 1;
  let cur: number[] = [p[0], p[1]], a = getNode(p[0], p[1]);
  for (let k = 1; k < n; k++) {
    const x = p[2 * k], z = p[2 * k + 1];
    cur.push(x, z);
    if (k === n - 1 || (vcount.get(vkey(x, z)) ?? 0) >= 2) {
      const b = getNode(x, z);
      raw.push({ s: si, pts: cur, a, b });
      cur = [x, z]; a = b;
    }
  }
}
// A block that starts here and runs on over the edge with most of its length outside (Fifth below E 22nd: all four lanes of
// the avenue had to turn off at 22nd, and stood still back to Madison Square): keep the part up to the edge, as a way out or in.
const keepsWhole = (p: number[]) => { const m = Math.floor((p.length >> 1) / 2); return p.every((_, k) => k % 2 || inRegion(p[k], p[k + 1], 2)) || (inRegion((p[0] + p[p.length - 2]) / 2, (p[1] + p[p.length - 1]) / 2, -5) && inRegion(p[2 * m], p[2 * m + 1], -5)); };
let clipped = 0;
for (const e of raw) {
  const p = e.pts, n = p.length, a = inRegion(p[0], p[1], -10), b = inRegion(p[n - 2], p[n - 1], -10);
  if (keepsWhole(p) || a === b) continue;
  const q: number[] = [], from: number[] = []; if (a) from.push(...p); else for (let k = n - 2; k >= 0; k -= 2) from.push(p[k], p[k + 1]);
  q.push(from[0], from[1]);
  walk: for (let k = 2; k < n; k += 2) {
    const L = Math.hypot(from[k] - from[k - 2], from[k + 1] - from[k - 1]);
    for (let s = 1; s <= L; s++) { const x = from[k - 2] + (from[k] - from[k - 2]) * s / L, z = from[k - 1] + (from[k + 1] - from[k - 1]) * s / L; if (!inRegion(x, z)) { q.push(x, z); break walk; } }
    q.push(from[k], from[k + 1]);
  }
  if (polyLength(q) < 25) continue;
  const id = getNode(q[q.length - 2], q[q.length - 1]); clipped++;
  if (a) { e.pts = q; e.b = id; } else { const r: number[] = []; for (let k = q.length - 2; k >= 0; k -= 2) r.push(q[k], q[k + 1]); e.pts = r; e.a = id; }
}
log(`blocks cut at the edge: ${clipped}`);
raw = raw.filter((e) => {
  if (e.a === e.b || polyLength(e.pts) < 0.5) return false;
  const m = Math.floor((e.pts.length >> 1) / 2);
  const mx = (e.pts[0] + e.pts[e.pts.length - 2]) / 2, mz = (e.pts[1] + e.pts[e.pts.length - 1]) / 2;
  // keep only edges on the streamed ground (no lanes over the void outside the region)
  return e.pts.every((_, k) => k % 2 || inRegion(e.pts[k], e.pts[k + 1], 2)) || (inRegion(mx, mz, -5) && inRegion(e.pts[2 * m], e.pts[2 * m + 1], -5));
});
const degree = new Array(nodePos.length).fill(0);
for (const e of raw) { degree[e.a]++; degree[e.b]++; }

// ------------------------------------------------------------------ 2. clustering
const parent = nodePos.map((_, i) => i);
const members = nodePos.map((_, i) => [i]);
const find = (i: number): number => (parent[i] === i ? i : (parent[i] = find(parent[i])));
const shortEdges = raw.map((e, i) => ({ i, L: polyLength(e.pts) })).filter((x) => x.L < CLUSTER_EDGE).sort((a, b) => a.L - b.L || a.i - b.i);
for (const { i } of shortEdges) {
  const e = raw[i];
  if (degree[e.a] < 3 || degree[e.b] < 3) continue;
  const ra = find(e.a), rb = find(e.b);
  if (ra === rb) continue;
  const all = [...members[ra], ...members[rb]];
  let span = 0;
  for (const p of all) for (const q of all) span = Math.max(span, Math.hypot(nodePos[p][0] - nodePos[q][0], nodePos[p][1] - nodePos[q][1]));
  if (span > CLUSTER_SPAN) continue;
  parent[rb] = ra; members[ra] = all; members[rb] = [];
}

// Working edges between clusters.
interface WEdge { nl?: number; /** no parking: no room is left for it */ np?: boolean; name: string; cls: string; w: number; oneway: number; pts: number[]; ja: number; jb: number; dead?: boolean }
let edges: WEdge[] = [];
for (const e of raw) {
  const ja = find(e.a), jb = find(e.b);
  if (ja === jb) continue;
  const s = streets[e.s];
  edges.push({ nl: s.nl, np: !!s.np, name: s.n, cls: s.c, w: s.w, oneway: s.o, pts: e.pts.slice(), ja, jb });
}
// Merge plain continuations (2 arms, same street, same width, consistent direction).
{
  let merged = 0;
  for (let changed = true; changed;) {
    changed = false;
    const inc = new Map<number, number[]>();
    edges.forEach((e, i) => { if (e.dead) return; (inc.get(e.ja) ?? inc.set(e.ja, []).get(e.ja)!).push(i); (inc.get(e.jb) ?? inc.set(e.jb, []).get(e.jb)!).push(i); });
    for (const [j, list] of inc) {
      if (list.length !== 2 || list[0] === list[1]) continue;
      const e1 = edges[list[0]], e2 = edges[list[1]];
      if (e1.dead || e2.dead || e1.name !== e2.name || e1.w !== e2.w || e1.np !== e2.np || e1.nl !== e2.nl) continue;
      // orient e1 to END at j and e2 to START at j
      const o1 = e1.jb === j ? e1.oneway : -e1.oneway, o2 = e2.ja === j ? e2.oneway : -e2.oneway;
      if (o1 !== o2) continue;
      const p1 = e1.jb === j ? e1.pts : reversePoly(e1.pts), p2 = e2.ja === j ? e2.pts : reversePoly(e2.pts);
      const start = e1.jb === j ? e1.ja : e1.jb, end = e2.ja === j ? e2.jb : e2.ja;
      if (start === end) continue;
      e1.pts = [...p1, ...p2.slice(2)]; e1.oneway = o1; e1.ja = start; e1.jb = end;
      if ((CLS_RANK[e2.cls] ?? 0) > (CLS_RANK[e1.cls] ?? 0)) e1.cls = e2.cls;
      e2.dead = true; merged++; changed = true;
    }
  }
  edges = edges.filter((e) => !e.dead);
  log(`raw edges ${raw.length} -> ${edges.length} road edges (${merged} continuations merged)`);
}

// ------------------------------------------------------------------ roads
const names: string[] = [];
const nameIdx = new Map<string, number>();
const nameOf = (n: string) => { let i = nameIdx.get(n); if (i === undefined) { i = names.length; names.push(n); nameIdx.set(n, i); } return i; };
interface RoadInfo { park: number; nLanes: number; laneW: number; pathOff: number; half: number; speed: number; sidewalk: number }
const roads: Road[] = [], rinfo: RoadInfo[] = [];
for (const e of edges) {
  const isLink = /_link$/.test(e.cls) || e.name === '';
  const avenue = /Avenue|Broadway/.test(e.name) && !/Street$/.test(e.name);
  let flags = 0;
  if (avenue) flags |= RoadFlag.Avenue;
  if (BUS_STREETS.test(e.name)) flags |= RoadFlag.BusRoute;
  if (isLink) flags |= RoadFlag.Link;
  if (e.w >= 15) flags |= RoadFlag.Wide;
  const park = isLink || e.np || e.w - 2 * PARK_W < MIN_LANE_W * (e.oneway === 0 ? 2 : 1) ? 0 : PARK_W;
  const per = (e.w - 2 * park) / (e.oneway === 0 ? 2 : 1);
  const nLanes = e.nl ?? Math.max(1, Math.min(5, Math.floor(per / (e.np ? 3.4 : MIN_LANE_W))));
  // divided carriageways (Park Avenue's one-way halves): the right-of-way spans both and the mall between,
  // so it says nothing about this half's sidewalk; use the default kerb-side band
  const row = e.oneway !== 0 && /^Park Avenue( South)?$/.test(e.name) ? 0 : rightOfWay(e.name);
  const sidewalk = row > e.w ? (row - e.w) / 2 : 3.0;
  const pathOff = Math.max(1.0, Math.min(2.4, sidewalk * 0.42));
  const half = Math.max(0.3, Math.min(pathOff - 0.5, sidewalk - pathOff - 0.6, 1.5));
  roads.push({ name: nameOf(e.name), cls: CLS_ID[e.cls] ?? 4, oneway: e.oneway, flags, width: e.w, sidewalk, pts: new Float32Array(e.pts) });
  rinfo.push({ park, nLanes, laneW: per / nLanes, pathOff, half, speed: avenue ? 12.5 : isLink ? 9 : 9.5, sidewalk });
}

// ------------------------------------------------------------------ 3. junctions, arms, corners, setbacks
interface ArmW { road: number; atStart: boolean; ox: number; oz: number; dx: number; dz: number; theta: number }
const jIds = new Map<number, number>(); // cluster root -> junction index
const jArms: ArmW[][] = [];
const jCentre: [number, number][] = [];
const jOf = (root: number) => {
  let id = jIds.get(root);
  if (id === undefined) {
    id = jArms.length; jIds.set(root, id); jArms.push([]);
    const m = members[root]; let x = 0, z = 0; for (const k of m) { x += nodePos[k][0]; z += nodePos[k][1]; }
    jCentre.push([x / m.length, z / m.length]);
  }
  return id;
};
const armDir = (pts: number[] | Float32Array, fromStart: boolean): [number, number, number, number] => {
  const p = fromStart ? Array.from(pts) : reversePoly(pts);
  const cum = cumLengths(p), L = cum[cum.length - 1];
  const o = [0, 0, 0, 0]; sampleAt(p, cum, Math.min(8, L), o);
  const dx = o[0] - p[0], dz = o[1] - p[1], l = Math.hypot(dx, dz) || 1;
  return [p[0], p[1], dx / l, dz / l];
};
const roadJ: [number, number][] = []; // [junction at start, junction at end]
const roadArm: [number, number][] = [];
edges.forEach((e, r) => {
  const ja = jOf(e.ja), jb = jOf(e.jb);
  roadJ.push([ja, jb]);
  for (const [j, atStart] of [[ja, true], [jb, false]] as const) {
    const [ox, oz, dx, dz] = armDir(roads[r].pts, atStart);
    jArms[j].push({ road: r, atStart, ox, oz, dx, dz, theta: Math.atan2(dz, dx) });
  }
});
for (const arms of jArms) arms.sort((a, b) => a.theta - b.theta || a.road - b.road);
roads.forEach((_, r) => {
  const [ja, jb] = roadJ[r];
  roadArm.push([jArms[ja].findIndex((a) => a.road === r && a.atStart), jArms[jb].findIndex((a) => a.road === r && !a.atStart)]);
});

const cross = (ax: number, az: number, bx: number, bz: number) => ax * bz - az * bx;
const offOf = (r: number) => roads[r].width / 2 + rinfo[r].pathOff;
/** Junctions wider than their streets (Madison Square: Fifth, Broadway and W 24th meet on one open field of asphalt): the corners computed from
 *  the streets' widths lie in the road. These are the real ones, each for the sector of the junction at `at` that it lies in; `back`: where the
 *  lanes stop, metres from the junction along the arm nearest that direction. `shut`: arms (by direction) without a crosswalk of
 *  the usual kind. `walks`: sidewalks (a street's side, true to the curb) and crosswalks by hand; an end within 6 m of a corner takes that corner.
 *  Used only while the ground there is as described. */
const WIDE: { at: [number, number]; arms: number; corners: [number, number][]; back: [dx: number, dz: number, m: number][]; shut: [number, number][]; walks: { of: string; side: 1 | -1 | 0; to?: [number, number]; pts: number[] }[] }[] = [
  { at: [-18.6, -116.1], arms: 5, corners: [[-45.4, -123.2], [-31, -149.3], [-2, -145], [-36, -108.6]], back: [[-0.8, -0.61, 46], [0, -1, 36.5], [0, 1, 9], [0.66, 0.75, 8]], shut: [[-0.8, -0.61], [0, 1], [0.66, 0.75]], walks: [
    { of: 'Broadway', side: 1, pts: [-74, -187.3, -71, -185.6, -62.8, -165.3, -52.7, -143.5] }, { of: 'Broadway', side: 1, pts: [-52.7, -143.5, -47, -131, -45.4, -123.2] }, // (Broadway's west side, in two: people cross from its middle)
    { of: 'Broadway', side: 0, to: [-0.8, -0.61], pts: [-52.7, -143.5, -31, -149.3] },
    { of: '5th Avenue', side: -1, pts: [-8.2, -193.8, -7.2, -186.5, -4.4, -163, -2, -145] }, { of: 'Broadway', side: -1, pts: [-1.6, -145, 5.6, -125.6, 11.8, -101.6, 14.3, -92.2] }, // (the park's edge)
  ] },
  // Madison Square's south end (streets' plan of the 1996 aerial): Broadway in two strips with an island between; people stand in the island's middle, a good meter back from the curbs
  { at: [25.4, -31.8], arms: 5, corners: [[1.6, -44.4], [14.1, -46.2]], back: [], shut: [[-1, 0.03]], walks: [] },
  { at: [-18.5, -31], arms: 4, corners: [[-6.7, -44.7]], back: [], shut: [], walks: [] },
];
/** corners[j][k] = sidewalk corner in the sector between arm k and arm k+1 (on the RIGHT of arm k's outward direction). */
const corners: [number, number][][] = [];
const setback: number[][] = [];
const wideAt = new Map<number, (typeof WIDE)[number]>();
/** the arm of junction j that leaves nearest to (dx, dz) */
const armToward = (j: number, dx: number, dz: number) => { let b = 0; jArms[j].forEach((A, k) => { const B = jArms[j][b]; if (A.dx * dx + A.dz * dz > B.dx * dx + B.dz * dz) b = k; }); return b; };
for (let j = 0; j < jArms.length; j++) {
  const arms = jArms[j], n = arms.length;
  const cs: [number, number][] = [];
  for (let k = 0; k < n; k++) {
    const A = arms[k], B = arms[(k + 1) % n];
    const offA = offOf(A.road), offB = offOf(B.road);
    let delta = n === 1 ? 2 * Math.PI : B.theta - A.theta; if (delta <= 0) delta += 2 * Math.PI;
    const nAx = -A.dz, nAz = A.dx, nBx = B.dz, nBz = -B.dx;
    const pAx = A.ox + nAx * offA, pAz = A.oz + nAz * offA, pBx = B.ox + nBx * offB, pBz = B.oz + nBz * offB;
    const ox = (A.ox + B.ox) / 2, oz = (A.oz + B.oz) / 2;
    const den = cross(A.dx, A.dz, B.dx, B.dz);
    const deg = (delta * 180) / Math.PI;
    if (n === 1) { cs.push([pAx, pAz]); continue; }
    if (deg >= 20 && deg <= 160 && Math.abs(den) > 1e-6) {
      let t = cross(pBx - pAx, pBz - pAz, B.dx, B.dz) / den;
      t = Math.max(-2, Math.min(35, t));
      cs.push([pAx + A.dx * t, pAz + A.dz * t]);
    } else {
      const th = A.theta + delta / 2, bx = Math.cos(th), bz = Math.sin(th);
      let d = Math.max(offA, offB);
      if (deg < 20) d = Math.min(35, d / Math.max(0.17, Math.sin(delta / 2)));
      cs.push([ox + bx * d, oz + bz * d]);
    }
  }
  if (n === 1) { const A = arms[0]; const offA = offOf(A.road); cs.push([A.ox + A.dz * offA, A.oz - A.dx * offA]); } // left corner of a dead end
  const wide = WIDE.find((w) => n === w.arms && Math.hypot(jCentre[j][0] - w.at[0], jCentre[j][1] - w.at[1]) < 4 && w.corners.every(([x, z]) => !onRoad.has(x, z) && !inBuilding.has(x, z)));
  if (wide) for (const c of wide.corners) {
    const a = Math.atan2(c[1] - wide.at[1], c[0] - wide.at[0]), turn = (from: number, to: number) => ((to - from) % (2 * Math.PI) + 2 * Math.PI) % (2 * Math.PI);
    for (let k = 0; k < n; k++) if (turn(arms[k].theta, a) < turn(arms[k].theta, arms[(k + 1) % n].theta)) { cs[k] = [c[0], c[1]]; break; }
  }
  if (wide) wideAt.set(j, wide);
  if (wide) log(`wide crossing at ${wide.at}: ${wide.corners.length} corners set`);
  corners.push(cs);
  const sb: number[] = [];
  const real = n >= 3;
  for (let k = 0; k < n; k++) {
    const A = arms[k];
    if (n === 1) { sb.push(0); continue; }
    if (!real) { sb.push(1.0); continue; }
    const cR = cs[k], cL = cs[(k - 1 + n) % n];
    const proj = Math.max((cR[0] - A.ox) * A.dx + (cR[1] - A.oz) * A.dz, (cL[0] - A.ox) * A.dx + (cL[1] - A.oz) * A.dz);
    sb.push(Math.max(4, proj + 1.5 + 1.0));
  }
  if (wide) for (const [dx, dz, m] of wide.back) sb[armToward(j, dx, dz)] = m;
  setback.push(sb);
}
// clamp setbacks on short roads
const roadSb: [number, number][] = roads.map((rd, r) => {
  const L = polyLength(rd.pts);
  let a = setback[roadJ[r][0]][roadArm[r][0]], b = setback[roadJ[r][1]][roadArm[r][1]];
  if (a + b > L - 3) { const k = Math.max(0, L - 3) / (a + b); a *= k; b *= k; }
  return [a, b];
});
const cornerRight = (_j: number, k: number) => k; // index into corners[j]
const cornerLeft = (j: number, k: number) => (jArms[j].length === 1 ? 1 : (k - 1 + jArms[j].length) % jArms[j].length);

// ------------------------------------------------------------------ 6a. signals + phases
const junctions: Junction[] = [];
let synthesized = 0, fromPoi = 0;
const sigAt = new Set<number>();
for (const [sx, sz] of signals) {
  let best = -1, bd = 30;
  for (let j = 0; j < jArms.length; j++) if (jArms[j].length >= 3) { const d = Math.hypot(jCentre[j][0] - sx, jCentre[j][1] - sz); if (d < bd) { bd = d; best = j; } }
  if (best >= 0) sigAt.add(best);
}
/** Times Square's lights as one set. At W 45th Seventh and Broadway cross each other and W 45th wants its turn too: three phases, a third of the time each. The
 *  lights above let twice as many through and Broadway's came half a minute off, so everybody stopped at every one of them. Now each street's group of cars has its
 *  own time at W 45th, comes down to it from W 47th without a stop (8 to 9 s a block), and both groups find W 44th and W 43rd open. Above, the cross streets and
 *  the people crossing the avenues get what's left, which is more than half. x, z, start of the avenue's green (s), greens in order: avenue(s), cross street. */
const TIMES_SQ_LIGHTS: [number, number, number, number[]][] = [
  [-609, -1954, -18, [34, 46]], [-659, -1954, 15, [24, 56]], [-609, -1874, -9, [34, 46]], [-634, -1874, 24, [24, 56]], [-613, -1794, 0, [28, 24, 23]],
  [-610, -1714, 7, [60, 20]], [-592, -1714, 7, [60, 20]], [-608, -1634, 16, [56, 24]], [-579, -1634, 16, [56, 24]],
];
let timedLights = 0;
for (let j = 0; j < jArms.length; j++) {
  const arms = jArms[j], n = arms.length;
  let flags = n === 1 ? JuncFlag.DeadEnd : n === 2 ? JuncFlag.Continuation : 0;
  const armPhase = new Array(n).fill(-1);
  const phases: { green: number; yellow: number; allRed: number }[] = [];
  let offset = 0;
  const named = arms.filter((a) => !(roads[a.road].flags & RoadFlag.Link)).map((a) => names[roads[a.road].name]);
  const realCrossing = n >= 3 && new Set(named).size >= 2;
  let signal = n >= 3 && sigAt.has(j);
  if (signal) fromPoi++;
  else if (realCrossing && arms.every((a) => !(roads[a.road].flags & RoadFlag.Link))) { signal = true; synthesized++; flags |= JuncFlag.Synthesized; }
  if (signal) {
    // cluster arms by axis (mod pi)
    const groups: { phi: number; arms: number[] }[] = [];
    for (let k = 0; k < n; k++) {
      const phi = ((arms[k].theta % Math.PI) + Math.PI) % Math.PI;
      let g = groups.find((G) => { const d = Math.abs(G.phi - phi); return Math.min(d, Math.PI - d) < (25 * Math.PI) / 180; });
      if (!g) { g = { phi, arms: [] }; groups.push(g); }
      g.arms.push(k);
    }
    while (groups.length > 3) { // merge the two closest axes
      let bi = 0, bj = 1, bd = Infinity;
      for (let a = 0; a < groups.length; a++) for (let b = a + 1; b < groups.length; b++) { const d = Math.abs(groups[a].phi - groups[b].phi); const dd = Math.min(d, Math.PI - d); if (dd < bd) { bd = dd; bi = a; bj = b; } }
      groups[bi].arms.push(...groups[bj].arms); groups.splice(bj, 1);
    }
    if (groups.length >= 2) {
      flags |= JuncFlag.Signal;
      // order: most avenue-like (Z-aligned) first
      groups.sort((a, b) => Math.abs(Math.sin(b.phi)) - Math.abs(Math.sin(a.phi)));
      const weight = groups.map((G) => (G.arms.some((k) => roads[arms[k].road].flags & RoadFlag.Avenue) ? 1.3 : 1.0));
      const avail = CYCLE - groups.length * (YELLOW + ALL_RED), wsum = weight.reduce((a, b) => a + b, 0);
      groups.forEach((G, gi) => { phases.push({ green: Math.round((avail * weight[gi]) / wsum), yellow: YELLOW, allRed: ALL_RED }); for (const k of G.arms) armPhase[k] = gi; });
      const fix = CYCLE - phases.reduce((s, p) => s + p.green + p.yellow + p.allRed, 0); phases[0].green += fix;
      // green wave along the first group's one-way avenue
      const z = jCentre[j][1];
      const av = groups[0].arms.map((k) => roads[arms[k].road]).find((rd) => rd.flags & RoadFlag.Avenue && rd.oneway !== 0);
      if (av) {
        const dz = (av.pts[av.pts.length - 1] - av.pts[1]) * av.oneway; // travel dz
        offset = dz < 0 ? -z / WAVE_SPEED : z / WAVE_SPEED;
        offset = ((offset % CYCLE) + CYCLE) % CYCLE;
      }
    }
  }
  const T = flags & JuncFlag.Signal ? TIMES_SQ_LIGHTS.find((q) => Math.hypot(q[0] - jCentre[j][0], q[1] - jCentre[j][1]) < 9 && q[3].length === phases.length) : undefined;
  if (T) { offset = ((T[2] % CYCLE) + CYCLE) % CYCLE; phases.forEach((p, i) => { p.green = T[3][i]; }); flags |= JuncFlag.Timed; if (phases.reduce((s, p) => s + p.green + p.yellow + p.allRed, 0) !== CYCLE) throw new Error('Times Square lights: not one cycle'); timedLights++; }
  junctions.push({ x: jCentre[j][0], z: jCentre[j][1], flags, cycle: CYCLE, offset, phases, arms: arms.map((a, k) => ({ road: a.road, atStart: a.atStart ? 1 : 0, phase: armPhase[k], dirX: a.dx, dirZ: a.dz })) });
}
log(`junctions ${junctions.length}: signals ${junctions.filter((j) => j.flags & JuncFlag.Signal).length} (${fromPoi} from OSM POIs, ${synthesized} synthesized), dead ends ${junctions.filter((j) => j.flags & JuncFlag.DeadEnd).length}`);

// ------------------------------------------------------------------ 4. lanes
if (timedLights !== TIMES_SQ_LIGHTS.length) log(`Times Square lights: ${timedLights} of ${TIMES_SQ_LIGHTS.length} found`);
let links: Link[] = [];
const groupLanes: number[][] = []; // group -> lane link ids (index = laneIndex)
const roadGroups: [number, number][] = roads.map(() => [-1, -1]); // [forward group, backward group]
const emptyLink = (): Link => ({ kind: 0, owner: -1, laneIndex: 0, laneCount: 1, width: 3, speed: 9, group: -1, left: -1, right: -1, startJ: -1, startArm: -1, endJ: -1, endArm: -1, turn: 0, prio: 0, dir: 1, flags: 0, next: [], conflicts: [], crossings: [], pts: new Float32Array(0) });
roads.forEach((rd, r) => {
  const info = rinfo[r];
  const [sa, sb] = roadSb[r];
  for (const dir of [1, -1]) {
    if (rd.oneway !== 0 && rd.oneway !== dir) continue;
    const base = dir === 1 ? Array.from(rd.pts) : reversePoly(rd.pts);
    const s0 = dir === 1 ? sa : sb, s1 = dir === 1 ? sb : sa;
    const g = groupLanes.length; groupLanes.push([]);
    roadGroups[r][dir === 1 ? 0 : 1] = g;
    for (let i = 0; i < info.nLanes; i++) {
      const off = rd.width / 2 - info.park - (i + 0.5) * info.laneW;
      const op = offsetPoly(base, off);
      const L = polyLength(op);
      const pts = subPoly(op, s0, Math.max(s0 + 1, L - s1));
      const l = emptyLink();
      Object.assign(l, {
        kind: LinkKind.Lane, owner: r, laneIndex: i, laneCount: info.nLanes, width: info.laneW, speed: info.speed, group: g, dir,
        startJ: dir === 1 ? roadJ[r][0] : roadJ[r][1], startArm: dir === 1 ? roadArm[r][0] : roadArm[r][1],
        endJ: dir === 1 ? roadJ[r][1] : roadJ[r][0], endArm: dir === 1 ? roadArm[r][1] : roadArm[r][0],
        flags: i === 0 ? LinkFlag.CurbLane : 0, pts: new Float32Array(pts),
      });
      groupLanes[g].push(links.length); links.push(l);
    }
    const ids = groupLanes[g];
    ids.forEach((id, i) => { links[id].right = i > 0 ? ids[i - 1] : -1; links[id].left = i < ids.length - 1 ? ids[i + 1] : -1; });
  }
});
const nLanesTotal = links.length;

// ------------------------------------------------------------------ 5. connectors
const endInfo = (pts: Float32Array, atEnd: boolean) => {
  const n = pts.length >> 1;
  if (atEnd) { const dx = pts[2 * n - 2] - pts[2 * n - 4], dz = pts[2 * n - 1] - pts[2 * n - 3], l = Math.hypot(dx, dz) || 1; return [pts[2 * n - 2], pts[2 * n - 1], dx / l, dz / l]; }
  const dx = pts[2] - pts[0], dz = pts[3] - pts[1], l = Math.hypot(dx, dz) || 1; return [pts[0], pts[1], dx / l, dz / l];
};
function connectorPts(a: Float32Array, b: Float32Array, straight: boolean): number[] | null {
  for (const f of [0.55, 0.35, 0.8, 0.15, 1.0]) {
    const p = connectorPtsK(a, b, straight, f);
    const cum = cumLengths(p), L = cum[cum.length - 1], o = [0, 0, 0, 0];
    let ok = true;
    for (let s = 0; s <= L && ok; s += 0.75) { sampleAt(p, cum, s, o); if (onGround(o[0], o[1]) && !onRoad.has(o[0], o[1])) ok = false; }
    if (ok) return p;
  }
  badConnectors++;
  return null;
}
let badConnectors = 0;
function connectorPtsK(a: Float32Array, b: Float32Array, straight: boolean, kf: number): number[] {
  const [x0, z0, dx0, dz0] = endInfo(a, true), [x3, z3, dx3, dz3] = endInfo(b, false);
  const dist = Math.hypot(x3 - x0, z3 - z0);
  if (dist < 0.05) return [x0, z0, x3 + dx3 * 0.1, z3 + dz3 * 0.1];
  let k0 = dist / 3, k3 = dist / 3;
  const den = cross(dx0, dz0, dx3, dz3);
  if (Math.abs(den) > 0.2) {
    const t = cross(x3 - x0, z3 - z0, dx3, dz3) / den, u = cross(x3 - x0, z3 - z0, dx0, dz0) / den;
    if (t > 0 && u > 0 && t < 2 * dist && u < 2 * dist) { k0 = t * kf; k3 = u * kf; }
  }
  const x1 = x0 + dx0 * k0, z1 = z0 + dz0 * k0, x2 = x3 - dx3 * k3, z2 = z3 - dz3 * k3;
  const N = straight ? 3 : 10, out: number[] = [];
  for (let i = 0; i <= N; i++) {
    const t = i / N, u = 1 - t;
    out.push(u * u * u * x0 + 3 * u * u * t * x1 + 3 * u * t * t * x2 + t * t * t * x3, u * u * u * z0 + 3 * u * u * t * z1 + 3 * u * t * t * z2 + t * t * t * z3);
  }
  return out;
}
const inGroupAt = (j: number, k: number) => { const a = jArms[j][k]; return roadGroups[a.road][a.atStart ? 1 : 0]; }; // lanes arriving at j via arm k
const outGroupAt = (j: number, k: number) => { const a = jArms[j][k]; return roadGroups[a.road][a.atStart ? 0 : 1]; };
const srcOf = new Map<number, number>();
function makeConnector(j: number, ki: number, ko: number, from: number, to: number, turn: number) {
  const a = links[from], b = links[to];
  if (a.next.some((c) => links[c].next[0] === to)) return;
  const pts = connectorPts(a.pts, b.pts, turn === Turn.Straight);
  if (!pts) return;
  const c = emptyLink();
  const sp = turn === Turn.Right ? 4.5 : turn === Turn.Left ? 6 : Math.min(a.speed, b.speed);
  Object.assign(c, {
    kind: LinkKind.Connector, owner: j, laneIndex: a.laneIndex, laneCount: 1, width: Math.min(a.width, 3.5), speed: sp, group: -1, dir: 1,
    startJ: j, startArm: ki, endJ: j, endArm: ko, turn, prio: rankOf(a.owner) * 4 + (turn === Turn.Straight ? 3 : turn === Turn.Right ? 2 : 1),
    next: [to], pts: new Float32Array(pts),
  });
  a.next.push(links.length); srcOf.set(links.length, from); links.push(c);
}
const rankOf = (r: number) => CLS_RANK[Object.keys(CLS_ID).find((k) => CLS_ID[k] === roads[r].cls) ?? 'unclassified'] ?? 1;
for (let j = 0; j < jArms.length; j++) {
  const arms = jArms[j], n = arms.length;
  const signal = !!(junctions[j].flags & JuncFlag.Signal);
  const continuation = n === 2;
  for (let ki = 0; ki < n; ki++) {
    const gi = inGroupAt(j, ki); if (gi < 0) continue;
    const inLanes = groupLanes[gi];
    const inDx = -arms[ki].dx, inDz = -arms[ki].dz;
    const cands: { ko: number; turn: number; ang: number }[] = [];
    for (let ko = 0; ko < n; ko++) {
      if (ko === ki) continue;
      const go = outGroupAt(j, ko); if (go < 0) continue;
      const ang = Math.atan2(cross(inDx, inDz, arms[ko].dx, arms[ko].dz), inDx * arms[ko].dx + inDz * arms[ko].dz);
      const deg = (ang * 180) / Math.PI;
      if (!continuation && Math.abs(deg) > 155) continue;
      const turn = continuation || Math.abs(deg) < 35 ? Turn.Straight : deg > 0 ? Turn.Right : Turn.Left;
      cands.push({ ko, turn, ang: Math.abs(deg) });
    }
    const add = (from: number, to: number, turn: number, ko: number) => makeConnector(j, ki, ko, from, to, turn);
    for (const cd of cands) {
      const outLanes = groupLanes[outGroupAt(j, cd.ko)];
      if (cd.turn === Turn.Straight) inLanes.forEach((l, i) => add(l, outLanes[Math.min(i, outLanes.length - 1)], cd.turn, cd.ko));
      else if (cd.turn === Turn.Right) add(inLanes[0], outLanes[0], cd.turn, cd.ko);
      else add(inLanes[inLanes.length - 1], outLanes[outLanes.length - 1], cd.turn, cd.ko);
    }
    // every lane must have an exit if the arm has any
    if (cands.length) for (const [i, l] of inLanes.entries()) if (!links[l].next.length) {
      const best = [...cands].sort((a, b) => a.ang - b.ang)[0];
      const outLanes = groupLanes[outGroupAt(j, best.ko)];
      add(l, outLanes[Math.min(i, outLanes.length - 1)], best.turn, best.ko);
    }
  }
  void signal;
}
// Times Square: from W 45th to W 44th Broadway and Seventh share one roadway of five lanes. Broadway comes in on its four east lanes (they take turns at W 45th), and
// below W 44th the two east lanes go on down Broadway, which starts at a junction of its own a few steps east.
const squareSplit: number[] = [];
{
  const grp = (x: number, z: number, atEnd: boolean) => groupLanes.find((g) => g.some((l) => { const e = endInfo(links[l].pts, atEnd); return Math.hypot(e[0] - x, e[1] - z) < 2.5; }));
  const bwIn = grp(-630.7, -1812.6, true), shared = grp(-614.2, -1784.4, false), bwOut = grp(-594.5, -1704, false);
  if (bwIn?.length === 4 && shared?.length === 5 && bwOut?.length === 3) {
    bwIn.forEach((l, i) => { for (const c of links[l].next) if (links[c].next[0] === shared[i]) { links[c].next[0] = shared[i + 1]; links[c].pts = new Float32Array(connectorPts(links[l].pts, links[shared[i + 1]].pts, true)!); } });
    const j = links[shared[0]].endJ;
    const last = links[shared[4]], own = last.next.find((c) => links[c].turn === Turn.Straight); // (the outside lane is Broadway's alone: it would cross the lane beside it)
    for (const [a, b] of [[3, 0], [4, 1], [4, 2]]) { const n = links.length; makeConnector(j, last.endArm, links[bwOut[0]].startArm, shared[a], bwOut[b], Turn.Straight); if (links.length > n) squareSplit.push(n); }
    if (squareSplit.length === 3 && own !== undefined) last.next = last.next.filter((q) => q !== own);
    log(`Times Square: Broadway goes on below W 44th by ${squareSplit.length} connectors`);
  } else log('Times Square: the split at W 44th not found');
}
log(`lanes ${nLanesTotal}, connectors ${links.length - nLanesTotal} (${badConnectors} dropped: no curve stays on the roadway ground)`);

// ------------------------------------------------------------------ 7. walk graph
const walkNodes: WalkNode[] = [];
const cornerNode: number[][] = corners.map((cs, j) => cs.map(([x, z]) => { walkNodes.push({ x, z, kind: jArms[j].length === 1 ? 1 : 0, junction: j }); return walkNodes.length - 1; }));
const slidAlong = new Map<number, number>(); // slid corner node -> the arm it slid along (its crosswalk over the other arm would cut across the junction)
// straight-through corners (the open side of a T, ~180 deg between the arms) that land in a roadway: at the playable
// edge the cross street's polygon runs on past the cut, so the kerb-line corner sits in it and the whole block of
// sidewalk was dropped (W 22nd's south side, 6th Ave to 5th Ave, 286 m). Slide the corner out along the nearer arm's
// kerb line to the first point on sidewalk; the other arm's sidewalk then fails validation as it did before.
{
  const okQ = (x: number, z: number) => { const qx = Math.round(x * 10) / 10, qz = Math.round(z * 10) / 10; return !inBuilding.has(qx, qz) && !onRoad.has(qx, qz) && !inBuilding.has(x, z) && !onRoad.has(x, z); };
  let slid = 0; const CLR = +(process.env.CLR ?? 0.9);
  const clear = (x: number, z: number) => { if (!okQ(x, z)) return false; for (let a = 0; a < 12; a++) if (!okQ(x + Math.cos(a * Math.PI / 6) * CLR, z + Math.sin(a * Math.PI / 6) * CLR)) return false; return true; }; // (room for a corner crowd to stand)
  for (let j = 0; j < jArms.length; j++) {
    const arms = jArms[j], n = arms.length; if (n < 2) continue;
    for (let k = 0; k < n; k++) {
      const node = walkNodes[cornerNode[j][k]]; if (okQ(node.x, node.z)) continue;
      const A = arms[k], B = arms[(k + 1) % n];
      let delta = B.theta - A.theta; if (delta <= 0) delta += 2 * Math.PI;
      const deg = delta * 180 / Math.PI; if (deg < 160 || deg > 200) continue;
      let best: [number, number] | null = null, bt = Infinity, along = -1;
      for (const [arm, sg, ai] of [[A, -1, k], [B, 1, (k + 1) % n]] as const) { // the corner is on A's right (normal (-dz, dx)) and B's left
        const off = offOf(arm.road), nx = sg < 0 ? -arm.dz : arm.dz, nz = sg < 0 ? arm.dx : -arm.dx;
        for (let t = 0.5; t <= 20 && t < bt; t += 0.5) { const x = arm.ox + nx * off + arm.dx * t, z = arm.oz + nz * off + arm.dz * t; if (clear(x, z)) { best = [x, z]; bt = t; along = ai; break; } }
      }
      if (best) { node.x = best[0]; node.z = best[1]; slid++; slidAlong.set(cornerNode[j][k], along); }
    }
  }
  log(`straight-through corners slid out of a cross street's roadway: ${slid}`);
}
let walkEdges: WalkEdge[] = [];
const sideEdge: [number, number][] = roads.map(() => [-1, -1]); // [right(+1), left(-1)]
roads.forEach((rd, r) => {
  const [ja, jb] = roadJ[r], [ka, kb] = roadArm[r];
  for (const side of [1, -1]) {
    const cA = side === 1 ? cornerNode[ja][cornerRight(ja, ka)] : cornerNode[ja][cornerLeft(ja, ka)];
    const cB = side === 1 ? cornerNode[jb][cornerLeft(jb, kb)] : cornerNode[jb][cornerRight(jb, kb)];
    if (cA === cB) continue;
    const op = offsetPoly(rd.pts, side * offOf(r));
    const A = walkNodes[cA], B = walkNodes[cB];
    const s1 = projectOnPoly(op, A.x, A.z).s, s2 = projectOnPoly(op, B.x, B.z).s;
    let pts: number[];
    if (s2 > s1 + 0.5) { const mid = subPoly(op, s1, s2); pts = [A.x, A.z, ...mid.slice(2, -2), B.x, B.z]; }
    else pts = [A.x, A.z, B.x, B.z];
    sideEdge[r][side === 1 ? 0 : 1] = walkEdges.length;
    walkEdges.push({ a: cA, b: cB, kind: WalkKind.Sidewalk, owner: r, arm: -1, opposite: -1, side, half: rinfo[r].half, pts: new Float32Array(pts) });
  }
});
for (let j = 0; j < jArms.length; j++) {
  const n = jArms[j].length;
  if (n < 3) continue;
  for (let k = 0; k < n; k++) {
    if (roads[jArms[j][k].road].flags & RoadFlag.Link) continue;
    const a = cornerNode[j][cornerLeft(j, k)], b = cornerNode[j][cornerRight(j, k)];
    if (a === b || wideAt.get(j)?.shut.some(([dx, dz]) => armToward(j, dx, dz) === k)) continue;
    if ((slidAlong.has(a) && slidAlong.get(a) !== k) || (slidAlong.has(b) && slidAlong.get(b) !== k)) continue;
    const A = walkNodes[a], B = walkNodes[b];
    walkEdges.push({ a, b, kind: WalkKind.Crosswalk, owner: j, arm: k, opposite: -1, side: 0, half: slidAlong.has(a) || slidAlong.has(b) ? 0.6 : 1.2, // (a slid corner has ~0.9 m of sidewalk round it)
      pts: new Float32Array([A.x, A.z, B.x, B.z]) });
  }
}
// Times Square: Broadway and 7th Avenue share one roadway from 44th to 45th St, so the corners between them lie in it and
// no crosswalk joins the outer sidewalks. These do: [from, to, street crossed, the way (dx, dz) its arm leaves the junction]
// (the long one over the avenues matters: on the east side a building stands at the curb from z -1756 to -1786)
// corners computed from the widths that lie in the road there: put where the pavement is (Duffy Square's round south end; the corner of W 45th on the east side)
for (const [x, z, nx, nz] of [[-626.3, -1881, -625.2, -1887.2], [-621, -1881, -622.2, -1887.2], [-595.8, -1787.1, -594.8, -1785.8]] as const) {
  const n = walkNodes.findIndex((w) => Math.hypot(w.x - x, w.z - z) < 1); if (n < 0 || !onRoad.has(walkNodes[n].x, walkNodes[n].z) || onRoad.has(nx, nz) || inBuilding.has(nx, nz)) { log(`Times Square: corner ${x}, ${z} left as it is`); continue; }
  walkNodes[n].x = nx; walkNodes[n].z = nz; for (const e of walkEdges) { if (e.a === n) { e.pts[0] = nx; e.pts[1] = nz; } if (e.b === n) { e.pts[e.pts.length - 2] = nx; e.pts[e.pts.length - 1] = nz; } }
}
for (const [ax, az, bx, bz, street, wx, wz] of [[-620, -1787, -633, -1801, 'West 45th Street', -1, 0], [-594.8, -1785.8, -595.8, -1801, 'West 45th Street', 1, 0], [-620, -1787, -594.8, -1785.8, '7th Avenue', 0, 1]] as const) {
  const near = (x: number, z: number) => { let b = -1, d = 5; walkNodes.forEach((n, i) => { const e = Math.hypot(n.x - x, n.z - z); if (e < d && !onRoad.has(n.x, n.z) && !inBuilding.has(n.x, n.z)) { d = e; b = i; } }); return b; };
  const a = near(ax, az), b = near(bx, bz); let own = -1, arm = -1, bd = 30;
  jArms.forEach((arms, j) => arms.forEach((r, k) => { if (names[roads[r.road].name] !== street || r.dx * wx + r.dz * wz < 0.8) return; const d = Math.hypot(r.ox - (ax + bx) / 2, r.oz - (az + bz) / 2); if (d < bd) { bd = d; own = j; arm = k; } }));
  if (a < 0 || b < 0 || own < 0) { log(`Times Square: no crosswalk over ${street} at ${ax}, ${az} (${a}, ${b}, ${own})`); continue; }
  if (walkEdges.some((e) => e.kind === WalkKind.Crosswalk && (e.a === a && e.b === b || e.a === b && e.b === a))) continue; // (has one)
  const A = walkNodes[a], B = walkNodes[b]; walkEdges.push({ a, b, kind: WalkKind.Crosswalk, owner: own, arm, opposite: -1, side: 0, half: 1.2, pts: new Float32Array([A.x, A.z, B.x, B.z]) });
}
for (const [j, w] of wideAt) for (const p of w.walks) {
  const end = (x: number, z: number) => { let b = -1, d = 6; walkNodes.forEach((n, i) => { const e = Math.hypot(n.x - x, n.z - z); if (e < d && !onRoad.has(n.x, n.z) && !inBuilding.has(n.x, n.z)) { d = e; b = i; } }); if (b < 0) { walkNodes.push({ x, z, kind: 0, junction: j }); b = walkNodes.length - 1; } return b; };
  const a = end(p.pts[0], p.pts[1]), b = end(p.pts[p.pts.length - 2], p.pts[p.pts.length - 1]), A = walkNodes[a], B = walkNodes[b], pts = new Float32Array([A.x, A.z, ...p.pts.slice(2, -2), B.x, B.z]);
  if (p.side === 0) { walkEdges.push({ a, b, kind: WalkKind.Crosswalk, owner: j, arm: armToward(j, p.to![0], p.to![1]), opposite: -1, side: 0, half: 1.2, pts }); continue; }
  const mid = p.pts.length >> 2, mx = (p.pts[mid * 2] + p.pts[Math.max(0, mid * 2 - 2)]) / 2, mz = (p.pts[mid * 2 + 1] + p.pts[Math.max(1, mid * 2 - 1)]) / 2; let owner = -1, bd = 40;
  roads.forEach((rd, r) => { if (names[rd.name] === p.of) { const d = projectOnPoly(rd.pts, mx, mz).d; if (d < bd) { bd = d; owner = r; } } });
  if (owner < 0 || a === b) { log(`wide crossing: no ${p.of} beside ${mx}, ${mz}`); continue; }
  walkEdges.push({ a, b, kind: WalkKind.Sidewalk, owner, arm: -1, opposite: -1, side: p.side, half: rinfo[owner].half, pts });
}
// quantize to the stored precision (int16 dm) so validation sees what the runtime sees
const q = (v: number) => Math.round(v * 10) / 10;
for (const n of walkNodes) { n.x = q(n.x); n.z = q(n.z); }
for (const e of walkEdges) { for (let k = 0; k < e.pts.length; k++) e.pts[k] = q(e.pts[k]); }
// validate
const okPoint1 = (x: number, z: number) => !inBuilding.has(x, z) && !onRoad.has(x, z);
// also test the int16-decimetre quantized position that ends up in lanes.bin
const okPoint = (x: number, z: number) => okPoint1(x, z) && okPoint1(Math.round(x * 10) / 10, Math.round(z * 10) / 10);
const nodeOk = walkNodes.map((n) => okPoint(n.x, n.z) && inRegion(n.x, n.z, 2));
const dbgCorners = walkNodes.map((n, i) => [Math.round(n.x * 10) / 10, Math.round(n.z * 10) / 10, nodeOk[i] ? 1 : inBuilding.has(n.x, n.z) ? 2 : onRoad.has(n.x, n.z) ? 3 : 4]);
let badEdges = 0, badNodes = nodeOk.filter((v) => !v).length;
walkEdges = walkEdges.map((e) => {
  if (!nodeOk[e.a] || !nodeOk[e.b]) return null;
  if (e.kind === WalkKind.Sidewalk) {
    const cum = cumLengths(e.pts), L = cum[cum.length - 1], o = [0, 0, 0, 0];
    let half = e.half;
    for (let s = 0.05; s <= L - 0.05 + 1e-6; s = s + 0.25 > L - 0.05 && s < L - 0.05 ? L - 0.05 : s + 0.25) {
      sampleAt(e.pts, cum, s, o);
      if (!okPoint(o[0], o[1])) { badEdges++; if (process.env.DBG && Math.hypot(o[0] + 15, o[1] + 110) < 105) console.log('BAD', names[roads[e.owner].name], e.side, walkNodes[e.a].x, walkNodes[e.a].z, walkNodes[e.b].x, walkNodes[e.b].z, 'at', o[0].toFixed(1), o[1].toFixed(1), onRoad.has(o[0], o[1])); return null; }
      // widest symmetric walking band that stays on sidewalk here
      let l = 0.1;
      for (; l <= half + 1e-6; l += 0.1) { const m = l + 0.15; if (!okPoint(o[0] - o[3] * m, o[1] + o[2] * m) || !okPoint(o[0] + o[3] * m, o[1] - o[2] * m)) break; }
      half = Math.min(half, l - 0.1);
    }
    e.half = Math.max(0.05, half);
    // the full walkable width, each side of the path on its own: the band above is symmetric about the path, which
    // sits nearer the kerb, so the building half of a wide sidewalk was never walked on (single-file crowds)
    const ri = rinfo[e.owner], kerbSign = -e.side;
    const capK = Math.max(e.half, ri.pathOff - 0.45), capB = Math.max(e.half, ri.sidewalk - ri.pathOff - 0.4);
    let kW = capK, bW = capB;
    for (let s = 0.05; s <= L - 0.05 + 1e-6; s += 0.25) {
      sampleAt(e.pts, cum, Math.min(s, L - 0.05), o);
      for (const [sg, cap] of [[kerbSign, kW], [-kerbSign, bW]] as const) {
        let l = e.half;
        for (; l <= cap + 1e-6; l += 0.1) { const m = (l + 0.3) * sg; if (!okPoint(o[0] - o[3] * m, o[1] + o[2] * m)) break; }
        const got = Math.max(e.half, l - 0.1);
        if (sg === kerbSign) kW = Math.min(kW, got); else bW = Math.min(bW, got);
      }
    }
    e.kerbW = Math.round(kW * 100) / 100; e.bldgW = Math.round(bW * 100) / 100;
  }
  return e;
}).filter((e): e is WalkEdge => e !== null);
/** A sidewalk's end moved to (x, z): bent over its last 6 m, the rest of its line where it was measured (not all of a long straight leg turned, and no sharp kink) */
function bendEnd(P: Float32Array, atEnd: boolean, x: number, z: number): Float32Array {
  const q: number[][] = []; for (let i = 0; i < P.length; i += 2) q.push([P[i], P[i + 1]]); if (!atEnd) q.reverse();
  let L = 0; for (let i = 1; i < q.length; i++) L += Math.hypot(q[i][0] - q[i - 1][0], q[i][1] - q[i - 1][1]);
  if (L > 9) { let left = 6; for (;;) { const b = q[q.length - 1], a = q[q.length - 2], l = Math.hypot(b[0] - a[0], b[1] - a[1]); if (l > left) { const k = left / l; q[q.length - 1] = [b[0] + (a[0] - b[0]) * k, b[1] + (a[1] - b[1]) * k]; break; } left -= l; q.pop(); } q.push([x, z]); } else q[q.length - 1] = [x, z];
  if (!atEnd) q.reverse(); return new Float32Array(q.flat());
}
// the tip of a triangle (Broadway against an avenue): the two sidewalks that meet there ended a step or two apart, each a dead end
{
  const deg = walkNodes.map(() => 0); for (const e of walkEdges) { deg[e.a]++; deg[e.b]++; }
  let joined = 0;
  walkEdges.forEach((e) => { for (const end of [0, 1]) {
    const n = end ? e.b : e.a, N = walkNodes[n]; if (deg[n] !== 1 || e.kind !== WalkKind.Sidewalk || Math.hypot(e.pts[e.pts.length - 2] - e.pts[0], e.pts[e.pts.length - 1] - e.pts[1]) < 8) continue;
    let to = -1, bd = 3; walkNodes.forEach((M, m) => { const d = Math.hypot(M.x - N.x, M.z - N.z); if (m !== n && deg[m] > 0 && d < bd && m !== e.a && m !== e.b) { let ok = true; for (let t = 0; t <= 1; t += 0.1) if (!okPoint(N.x + (M.x - N.x) * t, N.z + (M.z - N.z) * t)) ok = false; if (ok) { bd = d; to = m; } } });
    if (to < 0) continue;
    const P = e.pts; const M = [walkNodes[to].x, walkNodes[to].z]; if (end) { e.b = to; } else e.a = to; e.pts = bendEnd(P, !!end, M[0], M[1]);
    deg[n]--; deg[to]++; joined++;
  } });
  log(`sidewalks joined at a block's tip: ${joined}`);
}
// largest connected component
{
  const par = walkNodes.map((_, i) => i);
  const f = (i: number): number => (par[i] === i ? i : (par[i] = f(par[i])));
  for (const e of walkEdges) par[f(e.a)] = f(e.b);
  const size = new Map<number, number>();
  for (const e of walkEdges) size.set(f(e.a), (size.get(f(e.a)) ?? 0) + 1);
  let bestRoot = -1, bs = -1; for (const [k, v] of size) if (v > bs) { bs = v; bestRoot = k; }
  const before = walkEdges.length;
  walkEdges = walkEdges.filter((e) => f(e.a) === bestRoot);
  // compact nodes
  const used = new Map<number, number>(), nn: WalkNode[] = [];
  for (const e of walkEdges) for (const v of [e.a, e.b]) if (!used.has(v)) { used.set(v, nn.length); nn.push(walkNodes[v]); }
  for (const e of walkEdges) { e.a = used.get(e.a)!; e.b = used.get(e.b)!; }
  walkNodes.length = 0; walkNodes.push(...nn);
  log(`walk graph: ${walkNodes.length} nodes, ${walkEdges.length} edges (${walkEdges.filter((e) => e.kind === WalkKind.Crosswalk).length} crosswalks); dropped ${badNodes} bad corners, ${badEdges} sidewalk edges crossing buildings/road, ${before - walkEdges.length} outside main component`);
}
// crosswalk ends moved onto the sidewalk: an end stands a full step (0.9 m and a little) behind the curb, so whoever comes over is on the sidewalk by then
// (sim: onRoad). A few corners sat 5 to 60 cm short of that.
{
  const STEP = 1.15, road = (x: number, z: number) => onRoad.has(x, z) || onRoad.has(Math.round(x * 10) / 10, Math.round(z * 10) / 10), moved = new Set<number>();
  for (let pass = 0; pass < 3; pass++) for (const e of walkEdges) {
    if (e.kind !== WalkKind.Crosswalk) continue;
    for (const [n, m] of [[e.a, e.b], [e.b, e.a]]) {
      const A = walkNodes[n], B = walkNodes[m], L = Math.hypot(B.x - A.x, B.z - A.z); if (L < 3) continue;
      const ux = (B.x - A.x) / L, uz = (B.z - A.z) / L; let d = 0; const wet = (q: number) => [-e.half, 0, e.half].some((l) => road(A.x + ux * q - uz * l, A.z + uz * q + ux * l)); while (d < STEP && !wet(d)) d += 0.05;
      if (d >= STEP) continue;
      const x = A.x - ux * (STEP - d), z = A.z - uz * (STEP - d); if (road(x, z) || inBuilding.has(x, z)) { if (process.env.DBG) console.log('END NOT MOVED', A.x.toFixed(1), A.z.toFixed(1), 'd', d.toFixed(2), 'half', e.half, 'to', x.toFixed(1), z.toFixed(1), road(x, z), inBuilding.has(x, z)); continue; }
      A.x = x; A.z = z; moved.add(n);
      for (const q of walkEdges) { if (q.a !== n && q.b !== n) continue; const P = q.pts, k = P.length; if (q.kind === WalkKind.Crosswalk) { if (q.a === n) { P[0] = x; P[1] = z; } if (q.b === n) { P[k - 2] = x; P[k - 1] = z; } } else q.pts = bendEnd(P, q.b === n, x, z); }
    }
  }
  log(`crosswalk ends moved onto the sidewalk: ${moved.size}`);
  // and no wider than the pavement there: near the ends of a crosswalk (where people count as on the sidewalk, sim: 0.9 m), and along a sidewalk's curb side
  // with the corner's taper (sim: bandAt). A few corners' curves cut 5 to 35 cm off the outermost place; all of it, not found one by one
  let trimmed = 0; const at = (P: Float32Array, s: number): number[] => { for (let i = 2; i < P.length; i += 2) { const dx = P[i] - P[i - 2], dz = P[i + 1] - P[i - 1], l = Math.hypot(dx, dz); if (s <= l || i === P.length - 2) { const k = l ? Math.min(1, s / l) : 0; return [P[i - 2] + dx * k, P[i - 1] + dz * k, l ? dx / l : 1, l ? dz / l : 0]; } s -= l; } return [P[0], P[1], 1, 0]; };
  for (const e of walkEdges) {
    let len = 0; for (let i = 2; i < e.pts.length; i += 2) len += Math.hypot(e.pts[i] - e.pts[i - 2], e.pts[i + 1] - e.pts[i - 1]);
    const X = e.kind === WalkKind.Crosswalk, full = X ? (e.half === 1.2 ? 1.5 : e.half) : e.kerbW ?? e.half, /* (1.2: the sim widens it to the painted 1.5, network.ts) */ kerb = -e.side; let w = full;
    for (let s = 0.02; s < len; s += 0.1) {
      if (X && s > 1 && s < len - 1) continue; const [x, z, dx, dz] = at(e.pts, s);
      for (const sg of X ? [1, -1] : [kerb]) { const cap = X ? 9 : Math.max(0.3, Math.min(s, len - s) * 0.6); while (w > 0.3 && road(x - dz * sg * Math.min(w, cap), z + dx * sg * Math.min(w, cap))) w -= 0.05; }
    }
    if (w < full) { w = Math.max(0.3, Math.round((w - 0.05) * 100) / 100); if (X) e.half = w === 1.2 ? 1.19 : w; else e.kerbW = w; trimmed++; if (process.env.DBG) console.log('TRIM', e.kind, at(e.pts, len / 2).slice(0, 2).map((q) => q.toFixed(0)).join(), full, w); }
  }
  log(`walking widths trimmed to the pavement: ${trimmed}`);
}
// sidewalk edge index by road side, opposite edges
for (const s of sideEdge) { s[0] = -1; s[1] = -1; }
walkEdges.forEach((e, i) => { if (e.kind === WalkKind.Sidewalk) sideEdge[e.owner][e.side === 1 ? 0 : 1] = i; });
for (const [a, b] of sideEdge) if (a >= 0 && b >= 0) { walkEdges[a].opposite = b; walkEdges[b].opposite = a; }

/** how near the playable edge an exit lane may end (the sim removes a car driving on past it) */
const EDGE_EXIT = 60;
// ------------------------------------------------------------------ 9. SCC pruning of the traffic graph
// Pruned at lane-GROUP level (vehicles can change lanes within a group), then every lane in a
// surviving group gets at least one exit into a surviving group (copied from a sibling lane).
{
  const G = groupLanes.length;
  const gAlive = new Array(G).fill(true);
  const exitGroup = new Set<number>();
  const annex = (x: number, z: number) => x > PLAYABLE_ANNEX.minX && x < PLAYABLE_ANNEX.maxX && z > PLAYABLE_ANNEX.minZ && z < PLAYABLE_ANNEX.maxZ;
  const tgtGroup = (c: number) => links[links[c].next[0]].group;
  let added = 0;
  for (let outer = 0; outer < 10; outer++) {
  for (let iter = 0; iter < 20; iter++) {
    const succ = (g: number) => [...new Set(groupLanes[g].flatMap((l) => links[l].next.map(tgtGroup)).filter((t) => gAlive[t]))];
    const index = new Int32Array(G).fill(-1), low = new Int32Array(G), onSt = new Uint8Array(G), comp = new Int32Array(G).fill(-1);
    const st: number[] = []; let idx = 0, nc = 0;
    for (let s0 = 0; s0 < G; s0++) {
      if (!gAlive[s0] || index[s0] >= 0) continue;
      const work: [number, number, number[]][] = [[s0, 0, succ(s0)]];
      index[s0] = low[s0] = idx++; st.push(s0); onSt[s0] = 1;
      while (work.length) {
        const top = work[work.length - 1]; const [v, i, ns] = top;
        if (i < ns.length) {
          top[1]++; const w = ns[i];
          if (index[w] < 0) { index[w] = low[w] = idx++; st.push(w); onSt[w] = 1; work.push([w, 0, succ(w)]); }
          else if (onSt[w]) low[v] = Math.min(low[v], index[w]);
        } else {
          work.pop();
          if (work.length) { const u = work[work.length - 1][0]; low[u] = Math.min(low[u], low[v]); }
          if (low[v] === index[v]) { let w; do { w = st.pop()!; onSt[w] = 0; comp[w] = nc; } while (w !== v); nc++; }
        }
      }
    }
    const csize = new Map<number, number>(); for (let g = 0; g < G; g++) if (gAlive[g]) csize.set(comp[g], (csize.get(comp[g]) ?? 0) + groupLanes[g].length);
    let big = -1, bs = -1; for (const [k, v] of csize) if (v > bs) { bs = v; big = k; }
    let changed = false;
    for (let g = 0; g < G; g++) if (gAlive[g] && comp[g] !== big) { gAlive[g] = false; changed = true; }
    if (!changed) break;
  }
  // entries from the city beyond the edge: a dropped group that starts at the playable edge and leads into the
  // kept network is a source (the sim feeds traffic in there), e.g. 7th Avenue coming down from uptown
  // (the Grand Central annex is a thin appendix whose streets are cut 26-45 m short of its edge: entries there
  // count from 45 m, and its streets that lead off the edge are kept as exits: the sim drives a car straight on
  // past the end of an exit lane and removes it at the edge)
  let entries = 0, exitsN = 0;
  // Times Square (simBounds.ts): both avenues run south through it, so no way leads back up and none of it is in the main
  // component. A block there stays if cars can get into it from an edge and out of it again, to an edge or the network.
  {
    const end = (g: number) => { const p = links[groupLanes[g][0]].pts; return [p[0], p[1], p[p.length - 2], p[p.length - 1]]; };
    const strip = [...Array(G).keys()].filter((g) => { if (gAlive[g] || !groupLanes[g].length) return false; const [ax, az, bx, bz] = end(g); return az < -1625 && ax > -900 && ax < -330 && (offLimits(ax, az) || offLimits(bx, bz)); });
    const out = new Set(strip.filter((g) => { const e = end(g); return edgeDistance(e[2], e[3]) <= EDGE_EXIT; })), inn = new Set(strip.filter((g) => { const e = end(g); return edgeDistance(e[0], e[1]) <= 25; }));
    const nexts = (g: number) => groupLanes[g].flatMap((l) => links[l].next.map((c) => tgtGroup(c))), S1 = new Set(strip), ends = new Set(out);
    for (let more = true; more;) { more = false; for (const g of strip) {
      if (!out.has(g) && nexts(g).some((t) => gAlive[t] || out.has(t))) { out.add(g); more = true; }
      if (inn.has(g)) for (const t of nexts(g)) if (S1.has(t) && !inn.has(t)) { inn.add(t); more = true; }
    } }
    let kept = 0; for (const g of strip) if (out.has(g) && inn.has(g)) { gAlive[g] = true; kept++; if (ends.has(g)) exitGroup.add(g); }
    if (outer === 0) log(`Times Square: ${strip.length} blocks of lanes, ${kept} kept (${ends.size} lead off the edge)`);
  }
  // (a street cut into several blocks by a new corner, E 42nd St at Vanderbilt and Park: blocks further in count too, if cars from an
  // edge can get to them and on into the kept network)
  const enter = () => {
    const nexts = (g: number) => groupLanes[g].flatMap((l) => links[l].next.map((c) => tgtGroup(c))), dead = [...Array(G).keys()].filter((g) => !gAlive[g] && groupLanes[g].length), D = new Set(dead);
    const inn = new Set(dead.filter((g) => { const p = links[groupLanes[g][0]].pts; return edgeDistance(p[0], p[1]) <= (annex(p[0], p[1]) ? 45 : 25); })), out = new Set<number>();
    for (let more = true; more;) { more = false; for (const g of dead) {
      if (!out.has(g) && nexts(g).some((t) => gAlive[t] || out.has(t))) { out.add(g); more = true; }
      if (inn.has(g)) for (const t of nexts(g)) if (D.has(t) && !inn.has(t)) { inn.add(t); more = true; }
    } }
    for (const g of dead) if (inn.has(g) && out.has(g)) { gAlive[g] = true; entries++; }
  };
  enter();
  // exits off the playable edge anywhere (not only the annex): the blocks along the edge would otherwise all be pruned
  // as a sink (W 22nd St between 6th and 5th Ave, 5th Ave below 23rd, E 22nd: the street in front of the Madison Sq
  // spawn had no traffic at all); then the groups that feed them, reached from the kept network
  const reached = (g: number) => links.some((c, ci) => c.kind !== LinkKind.Lane && tgtGroup(ci) === g && gAlive[links[srcOf.get(ci)!].group]);
  let feeders = 0;
  for (let rep = 0; rep < 4; rep++) {
    for (let g = 0; g < G; g++) {
      if (gAlive[g]) continue;
      const pts = links[groupLanes[g][0]].pts, ex = pts[pts.length - 2], ez = pts[pts.length - 1];
      if (edgeDistance(ex, ez) > (annex(ex, ez) ? 45 : EDGE_EXIT)) continue;
      if (!reached(g)) continue;
      gAlive[g] = true; exitGroup.add(g); exitsN++;
    }
    for (let g = 0; g < G; g++) {
      if (gAlive[g] || !reached(g)) continue;
      if (!groupLanes[g].some((l) => links[l].next.some((c) => gAlive[tgtGroup(c)]))) continue;
      gAlive[g] = true; feeders++;
    }
  }
  enter(); // (into the blocks that lead off the edge, too)
  if (outer === 0) log(`edge exits feeders revived: ${feeders}`);
  if (outer === 0) log(`edge entries revived: ${entries}; annex exits: ${exitsN}`);
  // exits for every lane of a surviving group; a group where some lane can't get one is dropped and we re-prune
  let killed = 0;
  for (let g = 0; g < G; g++) if (gAlive[g] && !exitGroup.has(g)) for (const [i, l] of groupLanes[g].entries()) {
    if (links[l].next.some((c) => gAlive[tgtGroup(c)])) continue;
    const sibs = groupLanes[g].flatMap((s2) => links[s2].next).filter((c) => gAlive[tgtGroup(c)])
      .sort((x, y) => links[x].turn - links[y].turn || Math.abs(links[x].laneIndex - i) - Math.abs(links[y].laneIndex - i) || x - y);
    for (const sib of sibs) {
      const c = links[sib], tl = groupLanes[tgtGroup(sib)];
      makeConnector(c.owner, c.startArm, c.endArm, l, tl[Math.min(i, tl.length - 1)], c.turn);
      if (links[l].next.some((x) => gAlive[tgtGroup(x)])) { added++; break; }
    }
    if (!links[l].next.some((x) => gAlive[tgtGroup(x)])) { gAlive[g] = false; killed++; break; }
  }
  if (!killed) break;
  }
  const alive = links.map((l, i) => (l.kind === LinkKind.Lane ? gAlive[l.group] : gAlive[links[srcOf.get(i)!].group] && gAlive[tgtGroup(i)] && links[srcOf.get(i)!].next.includes(i)));
  // a lane laid over another road's junction path (the unnamed Broadway link at the Flatiron runs inside 5th Avenue's
  // roadway: its west lane passed 1 m from 5th Ave's through path with no conflict between them, and cars on the two
  // drove through each other): dropped, with the connectors into and out of it, when its road keeps another lane
  {
    const bb = links.map((l) => { let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity; for (let k = 0; k < l.pts.length; k += 2) { x0 = Math.min(x0, l.pts[k]); x1 = Math.max(x1, l.pts[k]); z0 = Math.min(z0, l.pts[k + 1]); z1 = Math.max(z1, l.pts[k + 1]); } return [x0, x1, z0, z1]; });
    const o = [0, 0, 0, 0]; let dropped = 0;
    links.forEach((l, i) => {
      if (l.kind !== LinkKind.Lane || !alive[i] || groupLanes[l.group].filter((x) => alive[x]).length < 2) return;
      const cum = cumLengths(l.pts), L = cum[cum.length - 1];
      for (let j = 0; j < links.length; j++) {
        const c = links[j];
        if (c.kind === LinkKind.Lane || !alive[j] || srcOf.get(j) === i || l.next.includes(j) || links[c.next[0]] === l) continue;
        if (bb[j][0] > bb[i][1] + 2 || bb[j][1] < bb[i][0] - 2 || bb[j][2] > bb[i][3] + 2 || bb[j][3] < bb[i][2] - 2) continue;
        let run = 0;
        for (let t = 0; t <= L; t += 2) { sampleAt(l.pts, cum, t, o); const pr = projectOnPoly(c.pts, o[0], o[1]); if (pr.d < 1.6) run += 2; }
        if (run >= 8) { alive[i] = false; dropped++; return; }
      }
    });
    if (dropped) {
      links.forEach((l, i) => { if (l.kind !== LinkKind.Lane && alive[i] && (!alive[srcOf.get(i)!] || !alive[l.next[0]])) alive[i] = false; });
      log(`lanes laid over another road's junction path, dropped: ${dropped}`);
    }
  }
  if (process.env.LANES_DEBUG) fs.writeFileSync(process.env.LANES_DEBUG, JSON.stringify({
    lanes: links.map((l, i) => ({ k: l.kind, a: alive[i] ? 1 : 0, n: l.kind === 0 ? names[roads[l.owner].name] : '', p: Array.from(l.pts).map((v) => Math.round(v * 10) / 10) })),
    corners: dbgCorners, roads: roads.map((r) => ({ n: names[r.name], o: r.oneway, p: Array.from(r.pts) })), junctions: junctions.map((j) => [j.x, j.z, j.flags, j.arms.length]),
  }));
  const map = new Int32Array(links.length).fill(-1); let n = 0;
  links.forEach((_, i) => { if (alive[i]) map[i] = n++; });
  const kept = links.filter((_, i) => alive[i]);
  for (const l of kept) {
    l.next = l.next.map((x) => map[x]).filter((x) => x >= 0);
    l.left = l.left >= 0 ? map[l.left] : -1; l.right = l.right >= 0 ? map[l.right] : -1;
  }
  log(`SCC prune: ${links.length} -> ${kept.length} links (${kept.filter((l) => l.kind === LinkKind.Lane).length} lanes; ${added} exits added)`);
  links = kept;
  const deadEnds = links.filter((l) => l.kind === LinkKind.Lane && !l.next.length);
  const bad = deadEnds.filter((l) => { const p = l.pts, x = p[p.length - 2], z = p[p.length - 1]; return edgeDistance(x, z) > (annex(x, z) ? 45 : EDGE_EXIT); });
  if (bad.length) throw new Error(`${bad.length} lanes without exits after pruning`);
  if (deadEnds.length) log(`exit lanes (off the annex edge): ${deadEnds.length}`);
}
/** Where two paths come closer than thr (vehicle bodies would touch): [start on a, END of the zone on b],
 *  so a vehicle on b only counts as clear once it has left the whole shared zone. */
function nearPoint(a: Float32Array, b: Float32Array, thr: number): [number, number] | null {
  const cum = cumLengths(a), L = cum[cum.length - 1], o = [0, 0, 0, 0];
  let first = -1, lastB = -1;
  for (let s = 0; s <= L; s += 0.5) { sampleAt(a, cum, s, o); const p = projectOnPoly(b, o[0], o[1]); if (p.d < thr) { if (first < 0) first = s; lastB = Math.max(lastB, p.s); } }
  return first < 0 ? null : [first, lastB];
}
// connector conflicts (crossing or merging paths from different source lanes, same junction)
{
  const src = new Int32Array(links.length).fill(-1);
  links.forEach((l, i) => { if (l.kind === LinkKind.Lane) for (const c of l.next) src[c] = i; });
  const byJ = new Map<number, number[]>();
  links.forEach((l, i) => { if (l.kind === LinkKind.Connector) (byJ.get(l.owner) ?? byJ.set(l.owner, []).get(l.owner)!).push(i); });
  let nconf = 0;
  // (Times Square: the ways into Broadway end in the next junction, among its own paths)
  const split = links.flatMap((l, i) => (l.kind === LinkKind.Connector && links[l.next[0]].startJ !== l.owner ? [i] : []));
  const lists = [...byJ.values()]; for (const i of split) for (const c of byJ.get(links[links[i].next[0]].startJ) ?? []) lists.push([i, c]);
  for (const list of lists) for (let a = 0; a < list.length; a++) for (let b = a + 1; b < list.length; b++) {
    const ca = links[list[a]], cb = links[list[b]];
    // same source lane: they diverge, but bodies overlap until the paths separate (zone conflict below)
    if (ca.next[0] === cb.next[0]) { ca.conflicts.push({ link: list[b], sSelf: polyLength(ca.pts), sOther: polyLength(cb.pts) }); cb.conflicts.push({ link: list[a], sSelf: polyLength(cb.pts), sOther: polyLength(ca.pts) }); nconf++; continue; }
    const ab = nearPoint(ca.pts, cb.pts, 2.6), ba = nearPoint(cb.pts, ca.pts, 2.6);
    const x = src[list[a]] === src[list[b]] ? null : polyIntersect(ca.pts, cb.pts);
    if ((ab && ba) || x) { // (seen from one of them only: they graze at just that distance)
      // zone on b as seen from a, and on a as seen from b (crossing point if they only cross)
      const aStart = ab ? ab[0] : x![0], bEnd = ab ? ab[1] : x![1];
      const bStart = ba ? ba[0] : x![1], aEnd = ba ? ba[1] : x![0];
      ca.conflicts.push({ link: list[b], sSelf: aStart, sOther: Math.max(bEnd, x ? x[1] : 0) });
      cb.conflicts.push({ link: list[a], sSelf: bStart, sOther: Math.max(aEnd, x ? x[0] : 0) });
      nconf++;
    }
  }
  log(`connector conflicts: ${nconf}`);
}

// crosswalk crossings on connectors
{
  const byJ = new Map<number, number[]>();
  walkEdges.forEach((e, i) => { if (e.kind === WalkKind.Crosswalk) (byJ.get(e.owner) ?? byJ.set(e.owner, []).get(e.owner)!).push(i); });
  let nx = 0;
  for (const l of links) if (l.kind === LinkKind.Connector) for (const w of new Set([...(byJ.get(l.owner) ?? []), ...(byJ.get(links[l.next[0]].startJ) ?? [])])) {
    const h = polyIntersect(l.pts, walkEdges[w].pts);
    if (h) { l.crossings.push({ walkEdge: w, s: h[0] }); nx++; }
  }
  log(`connector/crosswalk crossings: ${nx}`);
}

// ------------------------------------------------------------------ 8. spots + bus stops
const spots: Spot[] = [];
/** Straight walk between two points stays on sidewalk (peds step from the path to a spot this way). */
function okSegment(x0: number, z0: number, x1: number, z1: number) {
  const d = Math.hypot(x1 - x0, z1 - z0);
  for (let t = 0; t <= d; t += 0.25) { const f = d ? t / d : 0; if (!okPoint(x0 + (x1 - x0) * f, z0 + (z1 - z0) * f)) return false; }
  return true;
}
const yawFacing = (fx: number, fz: number) => Math.atan2(-fx, -fz);
walkEdges.forEach((e, ei) => {
  if (e.kind !== WalkKind.Sidewalk) return;
  const rd = roads[e.owner];
  const cum = cumLengths(e.pts), L = cum[cum.length - 1], o = [0, 0, 0, 0];
  const stoopy = rd.cls === CLS_ID.residential && /Street$/.test(names[rd.name]);
  for (let s = 9; s < L - 8; s += 21) {
    sampleAt(e.pts, cum, s, o);
    // outward (away from road): right normal of the path direction times side
    const nx = -o[3] * e.side, nz = o[2] * e.side;
    const d = Math.min(rinfo[e.owner].sidewalk - rinfo[e.owner].pathOff - 0.5, e.half + 0.6);
    if (d < 0.3) continue;
    const x = o[0] + nx * d, z = o[1] + nz * d;
    if (!okPoint(x, z) || !okSegment(o[0], o[1], x, z)) continue;
    const kind = stoopy && hash2(x, z) % 3 !== 0 ? SpotKind.Stoop : SpotKind.Storefront;
    spots.push({ kind, x, z, heading: yawFacing(-nx, -nz), edge: ei, s });
  }
});
walkNodes.forEach((n, ni) => {
  if (n.kind !== 0) return;
  const ei = walkEdges.findIndex((e) => e.kind === WalkKind.Sidewalk && (e.a === ni || e.b === ni));
  if (ei < 0 || hash2(n.x, n.z) % 2) return;
  const e = walkEdges[ei], s = e.a === ni ? 0.5 : polyLength(e.pts) - 0.5;
  spots.push({ kind: SpotKind.Corner, x: n.x, z: n.z, heading: 0, edge: ei, s });
});
let subwayOk = 0;
for (let [x, z] of subways) {
  let best = -1, bd = 15, bs = 0;
  walkEdges.forEach((e, i) => { if (e.kind !== WalkKind.Sidewalk) return; const p = projectOnPoly(e.pts, x, z); if (p.d < bd) { bd = p.d; best = i; bs = p.s; } });
  if (best < 0 || inBuilding.has(x, z)) continue;
  const o = [0, 0, 0, 0]; const e = walkEdges[best]; sampleAt(e.pts, cumLengths(e.pts), bs, o);
  // entrances mapped on islands/medians (or not reachable in a straight line): use the kerbside path point
  if (!okPoint(x, z) || !okSegment(o[0], o[1], x, z)) { x = o[0]; z = o[1]; }
  spots.push({ kind: SpotKind.Subway, x, z, heading: yawFacing(o[0] - x, o[1] - z), edge: best, s: bs }); subwayOk++;
}
const busStops: BusStop[] = [];
links.forEach((l, li) => {
  if (l.kind !== LinkKind.Lane || l.laneIndex !== 0 || !(roads[l.owner].flags & RoadFlag.BusRoute)) return;
  const L = polyLength(l.pts);
  if (L < 45 || hash2(l.pts[0], l.pts[1]) % 2) return;
  // far-side stop, far enough into the block that a bus entering in another lane can reach the kerb
  const s = Math.max(18, Math.min(40, L * 0.45));
  const side = l.dir; // curb (right of travel) = road right side when travelling forward
  const we = sideEdge[l.owner][side === 1 ? 0 : 1];
  if (we < 0) return;
  const o = [0, 0, 0, 0]; sampleAt(l.pts, cumLengths(l.pts), s + 6, o);
  const p = projectOnPoly(walkEdges[we].pts, o[0], o[1]);
  const q = [0, 0, 0, 0]; sampleAt(walkEdges[we].pts, cumLengths(walkEdges[we].pts), p.s, q);
  spots.push({ kind: SpotKind.BusStop, x: q[0], z: q[1], heading: yawFacing(o[0] - q[0], o[1] - q[1]), edge: we, s: p.s });
  busStops.push({ link: li, s, spot: spots.length - 1 });
  l.flags |= LinkFlag.BusStop;
});
log(`spots ${spots.length} (storefront ${spots.filter((s) => s.kind === SpotKind.Storefront).length}, stoop ${spots.filter((s) => s.kind === SpotKind.Stoop).length}, corner ${spots.filter((s) => s.kind === SpotKind.Corner).length}, subway ${subwayOk}/${subways.length}, bus ${busStops.length})`);

// ------------------------------------------------------------------ wildlife places (pigeons, rats)
const wild: WildSpot[] = [];
{
  const nearWalk = (x: number, z: number, r: number) => walkEdges.some((e) => e.kind === WalkKind.Sidewalk && projectOnPoly(e.pts, x, z).d < r);
  // pigeons on park ground: a grid inside each park polygon, near its paths/edges
  for (const pk of parksW) for (let x = Math.ceil(pk.minX / 14) * 14; x < pk.maxX; x += 14) for (let z = Math.ceil(pk.minZ / 14) * 14; z < pk.maxZ; z += 14) {
    if (!inRegion(x, z, -3) || !pointInPolygon(pk.rings, x, z) || inBuilding.has(x, z) || onRoad.has(x, z)) continue;
    if (hash2(x, z) % 3 === 0) continue;
    let ring = true; for (let a = 0; a < 8 && ring; a++) { const px = x + 3.2 * Math.cos(a * Math.PI / 4), pz = z + 3.2 * Math.sin(a * Math.PI / 4); ring = !inBuilding.has(px, pz) && !onRoad.has(px, pz); }
    if (!ring) continue;
    wild.push({ kind: WildKind.PigeonPark, x, z, y: 0, heading: 0 });
  }
  // pigeons on sidewalk corners (every other corner spot)
  for (const sp of spots) if (sp.kind === SpotKind.Corner && hash2(sp.x, sp.z) % 2 === 0) wild.push({ kind: WildKind.PigeonCorner, x: sp.x, z: sp.z, y: 0, heading: 0 });
  // ledges: street-facing cornice of low/mid buildings; coops: some tenement roofs
  for (const b of bldInfo) {
    const r = b.p.rings[0];
    let cx = 0, cz = 0; for (let k = 0; k < r.length; k += 2) { cx += r[k]; cz += r[k + 1]; } cx /= r.length / 2; cz /= r.length / 2;
    if (!inRegion(cx, cz, -5)) continue;
    if (b.h >= 9 && b.h <= 40 && hash2(cx, cz) % 3 === 0) {
      for (let k = 0; k < r.length - 2; k += 2) {
        const ax = r[k], az = r[k + 1], bx = r[k + 2], bz = r[k + 3], L = Math.hypot(bx - ax, bz - az);
        if (L < 8) continue;
        let nx = (bz - az) / L, nz = -(bx - ax) / L; // one of the normals; pick the one pointing away from the centroid
        const mx = (ax + bx) / 2, mz = (az + bz) / 2;
        if ((mx - cx) * nx + (mz - cz) * nz < 0) { nx = -nx; nz = -nz; }
        const x = mx + nx * 0.3, z = mz + nz * 0.3;
        if (!nearWalk(x + nx * 2.5, z + nz * 2.5, 4)) continue; // faces a sidewalk
        wild.push({ kind: WildKind.PigeonLedge, x, z, y: b.h, heading: Math.atan2(-nx, -nz) });
        break;
      }
    }
    if (b.style === 1 /* Tenement */ && b.h <= 26 && hash2(cz, cx) % 9 === 0) wild.push({ kind: WildKind.PigeonCoop, x: cx, z: cz, y: b.h, heading: 0 });
  }
  // rats: kerbside trash in front of shops and stoops (night), subway entrances
  for (const sp of spots) {
    if ((sp.kind === SpotKind.Storefront || sp.kind === SpotKind.Stoop) && hash2(sp.z, sp.x) % 4 === 0) {
      const e = walkEdges[sp.edge], o = [0, 0, 0, 0];
      sampleAt(e.pts, cumLengths(e.pts), sp.s, o);
      const lr = -e.side * Math.max(0, e.half - 0.5); // near the kerb, inside the walking band (rats dash around it)
      const x = o[0] - o[3] * lr, z = o[1] + o[2] * lr;
      // (rats run about within half a meter of it: that whole ring on open sidewalk, a little nearer the curb where the wall is close)
      const open = (px: number, pz: number) => { for (let a = 0; a < 12; a++) if (!okPoint(px + Math.cos(a * Math.PI / 6) * 0.5, pz + Math.sin(a * Math.PI / 6) * 0.5)) return false; return okPoint(px, pz); };
      for (const [ox, oz] of [[0, 0], [0.25, 0], [-0.25, 0], [0, 0.25], [0, -0.25], [0.5, 0], [-0.5, 0], [0, 0.5], [0, -0.5], [0.4, 0.4], [-0.4, 0.4], [0.4, -0.4], [-0.4, -0.4]]) if (open(x + ox, z + oz)) { wild.push({ kind: WildKind.RatTrash, x: x + ox, z: z + oz, y: 0, heading: sp.heading }); break; }
    } else if (sp.kind === SpotKind.Subway) wild.push({ kind: WildKind.RatSubway, x: sp.x, z: sp.z, y: 0, heading: sp.heading });
  }
  const c = (k: number) => wild.filter((w) => w.kind === k).length;
  log(`wildlife places: pigeon park ${c(WildKind.PigeonPark)}, corner ${c(WildKind.PigeonCorner)}, ledge ${c(WildKind.PigeonLedge)}, coop ${c(WildKind.PigeonCoop)}; rat trash ${c(WildKind.RatTrash)}, subway ${c(WildKind.RatSubway)}`);
}

// ------------------------------------------------------------------ kerb room (parking lane actually on roadway ground)
{
  let ok = 0, total = 0;
  for (const l of links) {
    if (l.kind !== LinkKind.Lane) continue;
    for (const [side, flag, cond] of [[1, LinkFlag.RightKerbRoom, l.laneIndex === 0], [-1, LinkFlag.LeftKerbRoom, l.laneIndex === l.laneCount - 1]] as const) {
      if (!cond) continue;
      total++;
      const off = side * (l.width / 2 + 1.2);
      const op = offsetPoly(l.pts, off), cum = cumLengths(op), L = cum[cum.length - 1], o = [0, 0, 0, 0];
      let good = true;
      for (let s2 = 0; s2 <= L && good; s2 += 2) { sampleAt(op, cum, s2, o); for (const d of [-1.1, 0, 1.1]) if (!onRoad.has(o[0] - o[3] * d, o[1] + o[2] * d)) { good = false; break; } }
      if (good) { l.flags |= flag; ok++; }
    }
  }
  log(`kerb room: ${ok}/${total} kerb-side lanes have a parking lane on roadway ground`);
}

// ------------------------------------------------------------------ write
const graph: LaneGraph = { names, roads, junctions, links, walkNodes, walkEdges, spots, busStops, wild };
// where the drawn curb crosses each crosswalk, from either end, every 10 cm across it: people step down and up there
{
  const cm = (v: number) => Math.round(v * 100) / 100; let n = 0;
  for (const e of graph.walkEdges) {
    if (e.kind !== WalkKind.Crosswalk) continue; const pts = Float32Array.from(e.pts, (v) => Math.round(v * 10) / 10) /* (as the file keeps them) */, cum = cumLengths(pts), L = cum[cum.length - 1], o = [0, 0, 0, 0], half = L / 2;
    const starts: number[] = [];
    const from = (end: number) => {
      const d = CURB_LAT.map((l) => {
        const wet = (s: number) => { sampleAt(pts, cum, end ? L - s : s, o); return onRoad.has(o[0] - o[3] * l, o[1] + o[2] * l); };
        /** the first place past s where it turns to w (roadway or not), to 4 mm */
        const next = (s: number, w: boolean, max: number) => { while (s < max && wet(s) !== w) s += 0.02; if (s >= max) return -1; let a = Math.max(0, s - 0.02), b = s; while (b - a > 0.004) { const m = (a + b) / 2; if (wet(m) === w) b = m; else a = m; } return cm(b); };
        let on = 0; if (wet(0)) { on = Math.max(0, next(0, false, Math.min(half, 5))); if (!on) { starts.push(0); return 0; } }
        starts.push(on); return next(on ? on + 0.02 : 0, true, half);
      });
      return d.map((v, i) => { if (v >= 0) return v; for (let q = 1; q < d.length; q++) for (const j of i > CURB_LAT.length / 2 ? [i - q, i + q] : [i + q, i - q]) if (d[j] >= 0) return d[j]; return 0.9; }); // (no roadway beside this one: as next to it)
    };
    e.curb = [...from(0), ...from(1)]; if (starts.some((v) => v > 0)) e.walkFrom = starts; n++;
  }
  log(`curbs measured on ${n} crosswalks`);
}
const bytes = writeLaneGraph(graph);
fs.writeFileSync(path.join(DATA, 'lanes.bin'), bytes);
log(`wrote public/data/lanes.bin: ${(bytes.length / 1024).toFixed(0)} KiB`);
