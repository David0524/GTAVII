/**
 * The bake's scene: one triangle soup of the Madison Square block and the buildings round it, made by the game's own
 * builders (chunk mesher with facade cuts, exteriors heroes with interiors' bays, prop kits), so the bake can't drift from
 * what is drawn. Per triangle: a linear albedo and flags.
 */
import fs from 'node:fs';
import path from 'node:path';
import { readChunk } from '../../src/shared/chunkFormat';
import { buildChunk, type MeshArrays } from '../../src/world/meshBuilder';
import { loadTerrain, heightAt, CURB_HEIGHT } from '../../src/shared/terrain';
import { loadOpenings, edgeOpenings, unitDoorNear, unitFloorsIn } from '../../src/world/openings';
import { applyHeroCuts, type HeroCut, type Rect } from '../../src/world/heroCut';
import { HERO_BUILDINGS, HERO_GROUPS } from '../../src/world/exteriors/buildings';
import { buildHeroBuilding, type BayEntry } from '../../src/world/exteriors/facade';
import { heroBaseY } from '../../src/world/heroBase';
import { sliceBays } from '../../src/interiors/slice';
import { EXT_MATS } from '../../src/world/exteriors/materials';
import { PROP_BUILDERS, SLICE_SUBWAYS, setSubwayCut } from '../../src/world/exteriors/props';
import { speciesByKind } from '../../src/vegetation/gen/species';
import { Kit, frame, type Arrays, type MatKey } from '../../src/world/exteriors/kit';

export const ROOT = path.resolve(import.meta.dirname, '../..');
const DATA = path.join(ROOT, 'public/data');
/** triangle flags */
export const LEAF = 1, TWO_SIDED = 2;
export interface Soup { position: Float32Array; index: Uint32Array; albedo: Float32Array; flags: Uint8Array }

class Acc {
  p: Float32Array[] = []; i: Uint32Array[] = []; a: number[] = []; f: number[] = []; nv = 0;
  add(pos: Float32Array, idx: Uint32Array, ox: number, oy: number, oz: number, albedo: (v: number) => [number, number, number], flag = 0) {
    const q = new Float32Array(pos.length); for (let k = 0; k < pos.length; k += 3) { q[k] = pos[k] + ox; q[k + 1] = pos[k + 1] + oy; q[k + 2] = pos[k + 2] + oz; }
    const j = new Uint32Array(idx.length); for (let k = 0; k < idx.length; k++) j[k] = idx[k] + this.nv;
    for (let k = 0; k < idx.length; k += 3) { this.a.push(...albedo(idx[k])); this.f.push(flag); }
    this.p.push(q); this.i.push(j); this.nv += pos.length / 3;
  }
  finish(): Soup {
    const position = new Float32Array(this.nv * 3), ni = this.i.reduce((s, x) => s + x.length, 0), index = new Uint32Array(ni);
    let o = 0; for (const x of this.p) { position.set(x, o); o += x.length; } o = 0; for (const x of this.i) { index.set(x, o); o += x.length; }
    return { position, index, albedo: new Float32Array(this.a), flags: new Uint8Array(this.f) };
  }
}

/** GroundMaterial's mid tones by facade.x kind */
export const GROUND: Record<number, [number, number, number]> = { 0: [0.0865, 0.083, 0.0793], 1: [0.31, 0.297, 0.276], 2: [0.09, 0.085, 0.05], 3: [0.035, 0.03, 0.027], 4: [0.31, 0.297, 0.276], 10: [0.16, 0.15, 0.14], 20: [0.3, 0.285, 0.26], 21: [0.3, 0.22, 0.07] };
/** FacadeMaterial by style: window coverage winFrac × (head − sill) × 0.85, glass and shades average ~0.12 */
const COVER: Record<number, number> = { 1: 0.23, 2: 0.44, 3: 0.44, 6: 0.38, 9: 0.19, 10: 0.27 };
function facadeAlbedo(m: MeshArrays, v: number): [number, number, number] {
  if (m.normal[v * 3 + 1] > 0.6) return [0.112, 0.103, 0.099]; // tar
  const c = COVER[Math.round(m.facade![v * 4])] ?? 0.23, dirt = (4 - m.facade![v * 4 + 1]) / 4, k = 0.9 * (1 - 0.35 * dirt) * (1 - c);
  return [m.color[v * 3] * k + 0.12 * c, m.color[v * 3 + 1] * k + 0.12 * c, m.color[v * 3 + 2] * k + 0.12 * c];
}
/** films, glows and lettering that block no light */
const SKIP = new Set<MatKey>(['streak', 'lettering', 'roadgrime', 'roadpatch', 'manhole', 'walkgrime', 'papers', 'wire', 'spikes', 'ghostad', 'upperletters', 'neon', 'hoopcard', 'winsigns', 'spill', 'pavespill', 'halo', 'subwaygraf', 'shadow', 'signs', 'fascia', 'propsigns', 'rail']);
const SETS = JSON.parse(fs.readFileSync(path.join(import.meta.dirname, 'albedo.json'), 'utf8')) as Record<string, [number, number, number]>;
function addKit(acc: Acc, arrays: Partial<Record<MatKey, Arrays>>) {
  for (const [key, a] of Object.entries(arrays) as [MatKey, Arrays][]) {
    if (SKIP.has(key)) continue;
    const d = EXT_MATS[key], glass = key === 'glass' || key === 'shopglass' || key === 'clearglass';
    const base = glass ? [0.07, 0.07, 0.07] : d.set ? SETS[d.set].map((v, c) => v * (d.tint?.[c] ?? 1)) : d.color ?? [0.3, 0.3, 0.3];
    acc.add(a.position, a.index, 0, 0, 0, (v) => (glass ? base : base.map((b, c) => Math.min(0.9, b * a.color[v * 3 + c]))) as [number, number, number], d.doubleSide ? TWO_SIDED : 0);
  }
}

/** ExteriorHeroes.heroCuts (that module needs three and a DOM) */
function heroCuts(): HeroCut[] {
  return Object.entries(HERO_GROUPS).map(([id, parts]) => {
    const fs = parts.filter((p) => !HERO_BUILDINGS[p].base).flatMap((p) => HERO_BUILDINGS[p].faces); // a row is several houses side by side
    const spec = HERO_BUILDINGS[parts[0]], bb = parts.map((p) => HERO_BUILDINGS[p].bbox).reduce((u, b) => [Math.min(u[0], b[0]), Math.max(u[1], b[1]), Math.min(u[2], b[2]), Math.max(u[3], b[3])]);
    const faces = (g: number): Rect[] => fs.filter((f) => f.kind === 'street').map((f) => [Math.min(f.a[0], f.b[0]) - g, Math.max(f.a[0], f.b[0]) + g, Math.min(f.a[1], f.b[1]) - g, Math.max(f.a[1], f.b[1]) + g]);
    const by = spec.collapse === 'faces';
    return { id, rects: by ? faces(0.35) : [bb as Rect], detailRects: by ? faces(1.6) : [[bb[0] - 1.6, bb[1] + 1.6, bb[2] - 1.6, bb[3] + 1.6]] };
  });
}

/** vegetation's TreeField.thinPark: which parks.json trees are drawn */
const hash1 = (a: number, b: number) => { let h = Math.imul(Math.round(a * 10) ^ Math.imul(Math.round(b * 10), 0x27d4eb2d), 0x85ebca6b); h ^= h >>> 13; h = Math.imul(h, 0xc2b2ae35); h ^= h >>> 16; return (h >>> 0) / 4294967296; };
function drawnTrees(d: { trees: number[][]; benches: number[][]; lamps: number[][] }) {
  const pts = [...d.benches, ...d.lamps];
  return d.trees.filter(([x, z, h]) => {
    if (h < 13) return true;
    const near = Math.min(40, ...pts.map((q) => Math.hypot(q[0] - x, q[1] - z)));
    const mad = x > -20 && x < 140 && z > -280 && z < -30, sw = mad ? (z > -150 ? 0.25 : 0) + (x < 60 ? 0.25 : 0) : 0;
    return hash1(x * 19, z * 23) < Math.min(1, (near < 10 ? 1 : near < 16 ? 0.9 : 0.6) + sw);
  });
}

/** region: the baked footprint [x0, x1, z0, z1]; context: metres of city round it that can block or bounce light */
export async function buildScene(region: [number, number, number, number], context: number, seed: number): Promise<{ soup: Soup; log: string[] }> {
  const log: string[] = [], net = globalThis.fetch;
  globalThis.fetch = (async (u: string | URL) => { const p = String(u); if (!p.startsWith('/')) return net(u); return new Response(fs.readFileSync(p)); }) as typeof fetch;
  await loadTerrain(path.join(DATA, 'terrain.bin')); await loadOpenings(path.join(DATA, 'interiors/index.json'));
  globalThis.fetch = net;
  const world = JSON.parse(fs.readFileSync(path.join(DATA, 'world.json'), 'utf8')) as { chunkSize: number; chunks: { key: string; i: number; j: number }[] };
  const acc = new Acc(), S = world.chunkSize, cuts = heroCuts(), [x0, x1, z0, z1] = region;
  let chunks = 0;
  for (const c of world.chunks) {
    const ox = (c.i + 0.5) * S, oz = (c.j + 0.5) * S;
    const d = Math.hypot(Math.max(x0 - (ox + S / 2), ox - S / 2 - x1, 0), Math.max(z0 - (oz + S / 2), oz - S / 2 - z1, 0));
    if (d > context) continue;
    chunks++;
    const b = fs.readFileSync(path.join(DATA, 'chunks', `${c.key}.bin`));
    const m = buildChunk(readChunk(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) as ArrayBuffer), S, (x, z) => heightAt(ox + x, oz + z), ox, { oz, openings: edgeOpenings, doorNear: unitDoorNear, floors: unitFloorsIn });
    applyHeroCuts(m, cuts, ox, oz);
    const vc = (q: MeshArrays) => (v: number): [number, number, number] => [q.color[v * 3], q.color[v * 3 + 1], q.color[v * 3 + 2]];
    acc.add(m.buildings.position, m.buildings.index, ox, 0, oz, (v) => facadeAlbedo(m.buildings, v));
    acc.add(m.ground.position, m.ground.index, ox, 0, oz, (v) => GROUND[Math.round(m.ground.facade![v * 4])] ?? GROUND[1]);
    if (d > 20) continue; // props only matter close by
    acc.add(m.props.position, m.props.index, ox, 0, oz, vc(m.props));
    for (const q of m.detail) acc.add(q.position, q.index, ox, 0, oz, vc(q));
    acc.add(m.plugs.position, m.plugs.index, ox, 0, oz, () => [0.06, 0.055, 0.05]);
  }
  log.push(`${chunks} chunks, ${acc.f.length} triangles`);
  let n0 = acc.f.length;
  for (const parts of Object.values(HERO_GROUPS)) {
    const oy = heroBaseY(HERO_BUILDINGS[parts[0]]);
    for (const pid of parts) addKit(acc, buildHeroBuilding(HERO_BUILDINGS[pid], HERO_BUILDINGS[pid].base ? oy : heroBaseY(HERO_BUILDINGS[pid]), { night: true, seed: 7, lod: 1, clearGlass: true, bays: (f) => { try { return (sliceBays(pid, f) as BayEntry[] | undefined) ?? null; } catch { return null; } } }).kit.finish());
  }
  log.push(`heroes: ${acc.f.length - n0} triangles`); n0 = acc.f.length;
  // street furniture big enough to shade its surroundings on the grid's scale
  setSubwayCut(true);
  const furn = JSON.parse(fs.readFileSync(path.join(DATA, 'furniture.json'), 'utf8')) as { items: [string, number, number, number][] };
  const items = [...furn.items.filter(([t]) => t === 'newsstand' || t === 'payphone' || t === 'mailbox'), ...SLICE_SUBWAYS.map(([x, z, y]) => ['subway', x, z, y] as [string, number, number, number])];
  let props = 0;
  for (const [t, x, z, yaw] of items) {
    if (x < x0 || x > x1 || z < z0 || z > z1) continue;
    const k = new Kit(), c = Math.cos(yaw), s = Math.sin(yaw); k.f = frame(x, heightAt(x, z) + CURB_HEIGHT, z, c, -s, s, c);
    PROP_BUILDERS[t](k, 1, 0); addKit(acc, k.finish()); props++;
  }
  log.push(`${props} street props: ${acc.f.length - n0} triangles`); n0 = acc.f.length;
  // trees: leaf cards scattered through the crown, so rays find the same dappled gaps
  const parks = JSON.parse(fs.readFileSync(path.join(DATA, 'parks.json'), 'utf8')) as { trees: number[][]; benches: number[][]; lamps: number[][] };
  const trees = drawnTrees(parks).filter(([x, z]) => x > x0 - 40 && x < x1 + 40 && z > z0 - 40 && z < z1 + 40);
  let r = seed >>> 0; const rnd = () => { r = (r + 0x6d2b79f5) >>> 0; let t = Math.imul(r ^ (r >>> 15), 1 | r); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  // share of light from above each crown stops, from the drawn leaf meshes (vegetation, 2026-12-23, ±5 points)
  const STOPS = [0.57, 0.38, 0.42, 0.89];
  for (const [x, z, h, r0, kind] of trees) {
    // the size it is drawn at (TreeField.finish): parks.json's height and radius, aged and fitted to the species
    const sp = speciesByKind(kind), park = h >= 13, a = hash1(x * 29, z * 31), age = !park ? 1 : a > 0.9 ? 1.28 + (a - 0.9) * 1.5 : a < 0.25 ? 0.62 + a * 0.4 : 0.9 + (a - 0.25) * 0.25, sc = (h / sp.H) * age;
    const sw = sc * Math.min(1.18, Math.max(0.82, 1 + (r0 / (sp.crownWidth * sp.H * sc) - 1) * 0.5)) * (park && a > 0.9 ? 1.15 : 1) * (park && a >= 0.25 ? 1.12 : 1);
    const cr = sp.crownWidth * sp.H * sw, H = h * age, y0 = heightAt(x, z) + CURB_HEIGHT, cy = y0 + H * 0.64, ry = H * 0.36;
    // 1 m² cards at random tilts cover half their area from above: count for the wanted optical depth over the crown's disc (STOPS is over the inner 80% of the radius,
    // where an evenly filled crown is 1.225 × as deep as its average)
    const n = Math.round((Math.PI * cr * cr * 2 * -Math.log(1 - (STOPS[kind] ?? 0.57))) / 1.225), pos = new Float32Array(n * 12), idx = new Uint32Array(n * 6);
    for (let k = 0; k < n; k++) {
      let px = 0, py = 0, pz = 0; do { px = rnd() * 2 - 1; py = rnd() * 2 - 1; pz = rnd() * 2 - 1; } while (px * px + py * py + pz * pz > 1);
      const a = rnd() * 6.2832, t = Math.acos(1 - rnd()), nx = Math.sin(t) * Math.cos(a), ny = Math.cos(t), nz = Math.sin(t) * Math.sin(a);
      let ux = -nz, uz = nx; const l = Math.hypot(ux, uz) || 1; ux = (l > 1e-3 ? ux / l : 1) * 0.5; uz = (uz / l) * 0.5; const vx = ny * uz, vy = nz * ux - nx * uz, vz = -ny * ux; // 1 m² card
      const c = [x + px * cr, cy + py * ry, z + pz * cr];
      [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(([p, q], m) => { pos[k * 12 + m * 3] = c[0] + ux * p + vx * q; pos[k * 12 + m * 3 + 1] = c[1] + vy * q; pos[k * 12 + m * 3 + 2] = c[2] + uz * p + vz * q; });
      idx.set([0, 1, 2, 0, 2, 3].map((e) => e + k * 4), k * 6);
    }
    acc.add(pos, idx, 0, 0, 0, () => [0.09, 0.14, 0.05], LEAF | TWO_SIDED);
  }
  log.push(`${trees.length} trees: ${acc.f.length - n0} triangles`);
  return { soup: acc.finish(), log };
}
