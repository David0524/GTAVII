/**
 * Building research, shared part: the city's records for every lot in the modelled area, joined to the game's buildings.
 * Everything is loaded in bulk once into data/raw/research/ (gitignored), so later runs are offline.
 * Sources (NYC Open Data): footprints today 5zhs-2jue, footprints of demolished buildings ipkp-snf6 (demolished 1996 or
 * later; older losses are not in it), PLUTO 64uk-42ks, landmark building database gpmc-yuvp, DOB jobs ic3t-wcy2.
 */
import fs from 'node:fs';
import path from 'node:path';
import { RAW, ROOT, regionBBox } from '../pipeline/common.ts';
import { intersect } from '../pipeline/clip.ts';
import { project, CHUNK_SIZE } from '../../src/shared/geo.ts';
import { readChunk, BuildingFlag, Style } from '../../src/shared/chunkFormat.ts';
import { edgeDistance } from '../../src/shared/bounds.ts';

export type P = [number, number];
export type Poly = P[][];
export const FT = 0.3048;
export const CACHE = path.join(RAW, 'research');
const API = 'https://data.cityofnewyork.us/resource';
const UA = 'building-history-research/0.1';

async function rows(name: string, id: string, q: Record<string, string>, ext = 'json'): Promise<any[]> {
  const f = path.join(CACHE, `${name}.json`);
  if (fs.existsSync(f)) return JSON.parse(fs.readFileSync(f, 'utf8'));
  fs.mkdirSync(CACHE, { recursive: true });
  const all: any[] = [], PAGE = 10000;
  for (let off = 0; ; off += PAGE) {
    const r = await fetch(`${API}/${id}.${ext}?${new URLSearchParams({ ...q, $limit: String(PAGE), $offset: String(off), $order: ':id' })}`, { headers: { 'User-Agent': UA } });
    if (!r.ok) throw new Error(`${name} ${r.status}: ${(await r.text()).slice(0, 300)}`);
    const j: any = await r.json(), page = ext === 'geojson' ? j.features : j;
    all.push(...page);
    if (page.length < PAGE) break;
  }
  fs.writeFileSync(f, JSON.stringify(all));
  return all;
}

export interface CityBuilding {
  bin: string; bbl: string; block: number; lot: number; poly: Poly; area: number; heightM: number; year: number; demolished: number;
  name: string; historic: boolean; status: string; feature: string;
}
export interface GameBuilding { id: number; poly: Poly; area: number; heightM: number; minHeight: number; floors: number; year: number; style: string; standIn: boolean; restored: boolean; hero: boolean; c: P }

export const ringArea = (r: P[]) => { let a = 0; for (let k = 0; k < r.length; k++) { const [x1, z1] = r[k], [x2, z2] = r[(k + 1) % r.length]; a += x1 * z2 - x2 * z1; } return Math.abs(a / 2); };
export const area = (p: Poly) => ringArea(p[0]) - p.slice(1).reduce((s, h) => s + ringArea(h), 0);
export const centroid = (r: P[]): P => { let x = 0, z = 0; for (const p of r) { x += p[0]; z += p[1]; } return [x / r.length, z / r.length]; };
type Box = { minX: number; maxX: number; minZ: number; maxZ: number };
const boxes = new WeakMap<Poly, Box>();
export const box = (p: Poly): Box => { const had = boxes.get(p); if (had) return had; const xs = p[0].map((q) => q[0]), zs = p[0].map((q) => q[1]), b = { minX: Math.min(...xs), maxX: Math.max(...xs), minZ: Math.min(...zs), maxZ: Math.max(...zs) }; boxes.set(p, b); return b; };
export const overlap = (a: Poly, b: Poly) => {
  const p = box(a), q = box(b);
  if (p.maxX <= q.minX || q.maxX <= p.minX || p.maxZ <= q.minZ || q.maxZ <= p.minZ) return 0;
  return intersect([a], [b]).reduce((s, x) => s + area(x), 0);
};
const STYLE = ['generic', 'tenement', 'cast-iron loft', 'masonry loft', 'prewar office', 'setback tower', 'postwar', 'low commercial', 'civic', 'hero deco', 'hero beaux-arts', 'hero chelsea'];
void ({} as Style);

/** The game's buildings as built into public/data/chunks (world metres). */
export function gameBuildings(): GameBuilding[] {
  const dir = path.join(ROOT, 'public/data/chunks'), out = new Map<number, GameBuilding>();
  for (const f of fs.readdirSync(dir).filter((x) => x.endsWith('.bin'))) {
    const b = fs.readFileSync(path.join(dir, f)), c = readChunk(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) as ArrayBuffer);
    const ox = (c.i + 0.5) * CHUNK_SIZE, oz = (c.j + 0.5) * CHUNK_SIZE;
    for (const g of c.buildings) {
      const poly = g.rings.map((r) => { const o: P[] = []; for (let k = 0; k < r.length; k += 2) o.push([r[k] + ox, r[k + 1] + oz]); return o; });
      out.set(g.id, { id: g.id, poly, area: area(poly), heightM: g.height, minHeight: g.minHeight, floors: g.floors, year: g.year, style: STYLE[g.style] ?? '?', standIn: !!(g.flags & BuildingFlag.StandIn), restored: !!(g.flags & BuildingFlag.Restored), hero: !!(g.flags & BuildingFlag.Hero), c: centroid(poly[0]) });
    }
  }
  return [...out.values()];
}

export interface City { buildings: CityBuilding[]; pluto: Map<string, any>; plutoPoint: Map<string, P>; lpc: Map<string, any[]>; jobs: Map<string, any[]>; alterations: Map<string, any[]> }
export async function city(): Promise<City> {
  const bb = regionBBox(60), inBox = `within_box(the_geom, ${bb.n}, ${bb.w}, ${bb.s}, ${bb.e})`;
  const [now, old, plutoRows, lpcRows, jobRows, altRows] = await Promise.all([
    rows('footprints_now', '5zhs-2jue', { $where: inBox }, 'geojson'),
    rows('footprints_demolished', 'ipkp-snf6', { $where: inBox }, 'geojson'),
    rows('pluto', '64uk-42ks', { $where: `borough='MN' AND latitude between ${bb.s} and ${bb.n} AND longitude between ${bb.w} and ${bb.e}`, $select: 'bbl,address,yearbuilt,yearalter1,yearalter2,numfloors,numbldgs,landuse,bldgclass,lotarea,lotfront,lotdepth,latitude,longitude,histdist,landmark' }),
    rows('landmarks', 'gpmc-yuvp', { $where: `borough='MN'`, $select: 'bin,bbl,block,lot,des_addres,circa,date_low,date_high,date_combo,arch_build,style_prim,mat_prim,mat_sec,altered,alt_date_1,use_orig,build_type,build_nme,notes,hist_dist,lm_orig,lm_new' }),
    rows('dob_jobs', 'ic3t-wcy2', { $where: `borough='MANHATTAN' AND job_type in('DM','NB') AND block between '00765' AND '01325'`, $select: 'job__,job_type,bin__,house__,street_name,block,lot,pre__filing_date,existingno_of_stories,existing_height,proposed_no_of_stories,job_status_descrp' }),
    // major alterations that state the height before and after: shows which buildings grew (filings since about 1989)
    rows('dob_alterations', 'ic3t-wcy2', { $where: `borough='MANHATTAN' AND job_type='A1' AND block between '00765' AND '01325' AND existing_height > '0'`, $select: 'job__,house__,street_name,block,lot,bin__,pre__filing_date,existingno_of_stories,existing_height,proposed_no_of_stories,proposed_height,job_status_descrp' }),
  ]);
  const buildings: CityBuilding[] = [];
  const add = (f: any, historic: boolean) => {
    if (!f.geometry) return;
    const pr = f.properties, bbl = String(pr.mappluto_bbl || pr.base_bbl || ''), base = String(pr.base_bbl || bbl);
    const use = historic ? base : bbl;
    for (const pg of f.geometry.type === 'MultiPolygon' ? f.geometry.coordinates : [f.geometry.coordinates]) {
      const poly: Poly = pg.map((r: any) => r.map(([lon, lat]: number[]) => project(lon, lat)));
      const a = area(poly); if (a < 8) continue;
      buildings.push({ bin: pr.bin ?? '', bbl: use, block: +use.slice(1, 6), lot: +use.slice(6), poly, area: +a.toFixed(1), heightM: +((parseFloat(pr.height_roof) || 0) * FT).toFixed(1), year: +pr.construction_year || 0, demolished: +pr.demolition_year || 0, name: pr.name ?? '', historic, status: pr.last_status_type ?? '', feature: String(pr.feature_code ?? '') });
    }
  };
  for (const f of now) add(f, false);
  for (const f of old) add(f, true);
  const pluto = new Map<string, any>(), plutoPoint = new Map<string, P>();
  for (const r of plutoRows) { const k = String(Math.round(+r.bbl)); pluto.set(k, r); plutoPoint.set(k, project(+r.longitude, +r.latitude)); }
  const group = (rs: any[], key: (r: any) => string) => { const m = new Map<string, any[]>(); for (const r of rs) { const k = key(r); (m.get(k) ?? m.set(k, []).get(k)!).push(r); } return m; };
  return { buildings, pluto, plutoPoint, lpc: group(lpcRows, (r) => String(+r.block)), jobs: group(jobRows, (r) => String(+r.block)), alterations: group(altRows, (r) => String(+r.block)) };
}

/** Did it stand in summer 1974, going by the records alone? '?' = no year in any record. */
export function stood1974(b: CityBuilding, c: City): 'yes' | 'no' | '?' {
  if (b.feature && !['2100', '5110', '0'].includes(b.feature)) return 'no';
  const P = +(c.pluto.get(b.bbl)?.yearbuilt ?? 0);
  if (b.year > 1974) return !b.historic && P > 0 && P <= 1974 && +b.bin < 1076000 ? '?' : 'no';
  if (b.year > 0) return !b.historic && P > 1974 ? '?' : 'yes';
  if (b.historic) return '?'; // demolished, undated: nearly always old (numbers up to about 1083000 were also given to old buildings), but ask a photograph
  return P ? (P <= 1974 ? 'yes' : 'no') : '?';
}

/** Photograph links. `open` says whether our tools may fetch it: 1940s.nyc shuts out AI agents in robots.txt, so that
 *  link is for a person to open; never fetch it from here. */
export function photoLinks(block: number, lot: number) {
  const b = String(block).padStart(5, '0'), l = String(lot).padStart(4, '0');
  return [
    { archive: 'NYC Municipal Archives, 1980s tax photographs (via 80s.nyc)', date: 'c. 1982-1987', url: `https://80snyc.bdon.org/photos/1/${b}/${l}.jpg`, open: true, rights: 'City of New York; reference only, no commercial use' },
    { archive: 'NYC Municipal Archives, 1940s tax photographs (via 1940s.nyc)', date: 'c. 1939-1941', callNumber: `nynyma_rec0040_1_${b}_${l}`, url: 'https://1940s.nyc/', open: false, rights: 'City of New York; the site refuses AI agents, open by hand' },
  ];
}
/** Metres inside (+) or outside (-) the playable edge. */
export const edge = (c: P) => +edgeDistance(c[0], c[1]).toFixed(0);
