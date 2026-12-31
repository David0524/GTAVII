/**
 * The bake's scene: one triangle soup of the Madison Square block and the buildings round it, made by the game's own
 * builders (chunk mesher with facade cuts, exteriors heroes with interiors' bays, prop kits), so the bake can't drift from
 * what is drawn. Per triangle: a linear albedo and flags.
 */
import fs from 'node:fs';
import path from 'node:path';
import { readChunk } from '../../src/shared/chunkFormat';
import { buildChunk, type MeshArrays } from '../../src/world/meshBuilder';
import { Wall } from '../../src/shared/wallKinds';
import { loadTerrain, heightAt, CURB_HEIGHT } from '../../src/shared/terrain';
import { loadOpenings, edgeOpenings, unitDoorNear, unitFloorsIn } from '../../src/world/openings';
import { applyHeroCuts, type HeroCut, type Rect } from '../../src/world/heroCut';
import { HERO_BUILDINGS, HERO_GROUPS } from '../../src/world/exteriors/buildings';
import { buildHeroBuilding, type BayEntry } from '../../src/world/exteriors/facade';
import { heroBaseY } from '../../src/world/heroBase';
import { sliceBays } from '../../src/interiors/slice';
import { EXT_MATS } from '../../src/world/exteriors/materials';
import { PROP_BUILDERS, SLICE_SUBWAYS, setSubwayCut, stairClearance } from '../../src/world/exteriors/props';
import { speciesByKind } from '../../src/vegetation/gen/species';
import { Lawns } from '../../src/vegetation/Lawn';
import { streetPlan } from '../../src/vegetation/streetPlan';
import { hedgePlan } from '../../src/vegetation/Shrubs';
import { planStorefrontSigns, type WireIndexLike } from '../../src/world/storefrontText';
import { heroSlots, seatHeroSigns } from '../../src/world/heroSigns';
import { boardGlow, listed, litPanels } from './signLights.mts';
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
    // nothing in a street gives back more than fresh white paint; anything over that is a fault in what was read, and it would feed on itself bounce after bounce
    let most = 0, over = 0; for (let k = 0; k < this.a.length; k += 3) { const m = Math.max(this.a[k], this.a[k + 1], this.a[k + 2]), low = Math.min(this.a[k], this.a[k + 1], this.a[k + 2]); if (!(m <= 0.9001) || low < 0) { over++; most = Math.max(most, m); } }
    if (over) throw new Error(`${over} triangles reflect more than they get or less than nothing (up to ${most.toFixed(2)}): a color or a packed number is read wrongly`);
    const position = new Float32Array(this.nv * 3), ni = this.i.reduce((s, x) => s + x.length, 0), index = new Uint32Array(ni);
    let o = 0; for (const x of this.p) { position.set(x, o); o += x.length; } o = 0; for (const x of this.i) { index.set(x, o); o += x.length; }
    return { position, index, albedo: new Float32Array(this.a), flags: new Uint8Array(this.f) };
  }
}

/** GroundMaterial's mid tones by facade.x kind */
export const GROUND: Record<number, [number, number, number]> = { 0: [0.1065, 0.105, 0.1025], 1: [0.31, 0.297, 0.276], 2: [0.09, 0.085, 0.05], 3: [0.035, 0.03, 0.027], 4: [0.31, 0.297, 0.276], 10: [0.16, 0.15, 0.14], 20: [0.3, 0.285, 0.26], 21: [0.3, 0.22, 0.07] };
/** FacadeMaterial by style: window coverage winFrac × (head − sill) × 0.85, glass and shades average ~0.12 */
const COVER: Record<number, number> = { 1: 0.23, 2: 0.44, 3: 0.44, 6: 0.38, 9: 0.19, 10: 0.27 };
function facadeAlbedo(m: MeshArrays, v: number): [number, number, number] {
  if (m.normal[v * 3 + 1] > 0.6) return [0.112, 0.103, 0.099]; // tar
  // facade.y: condition 0 to 4 + 8 x wall kind + 128 x floors of a stone base (shared/wallKinds.ts packCondition). Read as the condition alone it made walls reflect up to thirteen times what they got (2026-12-31)
  const packed = Math.round(m.facade![v * 4 + 1]), kind = (packed >> 3) & 15, c = kind === Wall.Glass ? 0.6 : kind === Wall.Ribbon ? 0.45 : COVER[Math.round(m.facade![v * 4])] ?? 0.23, dirt = (4 - (packed & 7)) / 4, k = 0.9 * (1 - 0.35 * dirt) * (1 - c);
  // three tenements in ten are drawn as brownstone, whatever their brick colour (FacadeMaterial `brown`), unless research has recorded the wall
  const seed = Math.floor(m.facade![v * 4 + 3] * 65521 + 0.5), brown = kind === Wall.Brownstone || (kind === 0 && Math.round(m.facade![v * 4]) === 1 && pcg(seed + 911) < 0.3), t = pcg(seed + 77) * 0.35 + 0.8, w = brown ? [0.15 * t, 0.085 * t, 0.06 * t] : [m.color[v * 3], m.color[v * 3 + 1], m.color[v * 3 + 2]];
  return [w[0] * k + 0.12 * c, w[1] * k + 0.12 * c, w[2] * k + 0.12 * c];
}
/** three's TSL hash() */
function pcg(seed: number): number { const s = (Math.imul(seed, 747796405) + 2891336453) >>> 0, w = Math.imul((s >>> ((s >>> 28) + 4)) ^ s, 277803737) >>> 0; return ((w >>> 22) ^ w) / 4294967296 + ((((w >>> 22) ^ w) < 0) ? 1 : 0); }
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
    const polys = parts.flatMap((p) => HERO_BUILDINGS[p].cut ?? []); // the map's whole old shell goes where the front has an outline for it (left standing it was a black block beside the new house: exteriors 4, 2026-12-30)
    return { id, ...(polys.length ? { polys } : {}), rects: by ? faces(0.35) : [bb as Rect], detailRects: by ? faces(1.6) : [[bb[0] - 1.6, bb[1] + 1.6, bb[2] - 1.6, bb[3] + 1.6]] };
  });
}

/** vegetation's TreeField.thinPark: which parks.json trees are drawn */
const hash1 = (a: number, b: number) => { let h = Math.imul(Math.round(a * 10) ^ Math.imul(Math.round(b * 10), 0x27d4eb2d), 0x85ebca6b); h ^= h >>> 13; h = Math.imul(h, 0xc2b2ae35); h ^= h >>> 16; return (h >>> 0) / 4294967296; };
function drawnTrees(d: { trees: number[][]; benches: number[][]; lamps: number[][] }) {
  const pts = [...d.benches, ...d.lamps];
  // sidewalk pits: vegetation's streetPlan says which tree stands and how big; dead ones have no leaves to stop light
  const street = streetPlan(d.trees).filter((p) => p.state !== 'gone' && p.state !== 'empty' && p.state !== 'dead').map((p) => [p.x, p.z, p.h, p.r, p.kind]);
  return [...street, ...d.trees.filter(([x, z, h]) => {
    if (h < 13) return false;
    const near = Math.min(40, ...pts.map((q) => Math.hypot(q[0] - x, q[1] - z)));
    const mad = x > -20 && x < 140 && z > -280 && z < -30, sw = mad ? (z > -150 ? 0.25 : 0) + (x < 60 ? 0.25 : 0) : 0;
    return hash1(x * 19, z * 23) < Math.min(1, (near < 10 ? 1 : near < 16 ? 0.9 : 0.6) + sw);
  })];
}

/** anything that glows after dusk as a flat rectangle, on the scale of a lit shop window (1): centre, half width and half height as vectors, the way it shines, linear rgb */
export interface GlowRect { x: number; y: number; z: number; u: [number, number, number]; v: [number, number, number]; n: [number, number, number]; rgb: [number, number, number]; /** a painted board lit by lamps on arms in front of it: they spill onto the wall above */ flood?: boolean }
/** glass from 0.6 to 2.8 m above the pavement */
const glow = (w: ShopWindow): GlowRect => ({ x: w.x, y: w.y + 1.7, z: w.z, u: [-w.nz * w.hw, 0, w.nx * w.hw], v: [0, 1.1, 0], n: [w.nx, 0, w.nz], rgb: w.rgb });
/** the lamps' spill past a floodlit board's top edge: a strip half a metre high, 2 m out, turned to the wall above. No photograph gave its strength; it is meant to be
 *  readable within one board height and gone after two (look critic, 2026-12-25) */
export function spillOf(g: GlowRect): GlowRect {
  const h = Math.hypot(...g.v), s = g.v[1] < 0 ? -1 / h : 1 / h, up = g.v.map((c) => c * s), Y = g.rgb[0] * 0.2126 + g.rgb[1] * 0.7152 + g.rgb[2] * 0.0722, at = [g.x, g.y, g.z].map((c, e) => c + up[e] * h + g.n[e] * 2), mix = (a: number, b: number, k: number) => up.map((c, e) => (c * a + g.n[e] * b) * k) as [number, number, number];
  return { x: at[0], y: at[1], z: at[2], u: g.u, v: mix(0.8, 0.6, 0.25), n: mix(0.6, -0.8, 1), rgb: [Y * 1.05, Y, Y * 0.85] };
}
/** what else glows, by area: tools/gi/glows/<area>.json, a list of GlowRect in world metres, written by the area's exteriors session (lobbies, marquees, neon) */
export function areaGlows(dir = path.join(import.meta.dirname, 'glows')): GlowRect[] {
  if (!fs.existsSync(dir)) return []; const out: GlowRect[] = [];
  for (const f of fs.readdirSync(dir).filter((n) => n.endsWith('.json')).sort()) for (const [i, g] of (JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8')) as GlowRect[]).entries()) {
    const ok = [g.x, g.y, g.z].every(Number.isFinite) && [g.u, g.v, g.n, g.rgb].every((v) => Array.isArray(v) && v.length === 3 && v.every(Number.isFinite)) && Math.abs(Math.hypot(...g.n) - 1) < 0.01 && Math.abs(g.u[0] * g.n[0] + g.u[1] * g.n[1] + g.u[2] * g.n[2]) < 0.05 * Math.hypot(...g.u) && Math.abs(g.v[0] * g.n[0] + g.v[1] * g.n[1] + g.v[2] * g.n[2]) < 0.05 * Math.hypot(...g.v) && g.rgb.every((c) => c >= 0);
    if (!ok) throw new Error(`tools/gi/glows/${f}, entry ${i}: x, y, z numbers; u, v (half sizes) across n; n of length 1; rgb >= 0`); out.push(g); if (g.flood) out.push(spillOf(g));
  }
  return out;
}
/** a lit shop window: middle of the glass at the pavement, half width, outward normal, light colour x strength (exteriors' pavespill quads:
 *  there is one only for a bay that is lit; uv = metres from the bay's middle and out from the glass, r strength, g half width - 0.1 plus ten times the opening hours' kind (kit 1.5), b cool share) */
export interface ShopWindow { x: number; y: number; z: number; hw: number; nx: number; nz: number; rgb: [number, number, number]; /** while open, and when it closes (kit 1.5) */ hours?: { rgb: [number, number, number]; closes: number | null; night: number } }
const WARM = [1, 0.68, 0.38], COOL = [0.85, 0.92, 1];
const fr = (v: number) => v - Math.floor(v);
/** nodes.ts `shopHours` (kit 1.5) for the baked light, which knows one night and no clock: a shop's own white and strength, times how much of the night it burns. Shops that
 *  close by 20:50, about when the lamps come on, count with their night light; those that close between 21:30 and 22:36 with a third; bars, food shops and the rest are open */
export function shopNight(r: number, kind: number): [number, number, number] { const h = shopHours(r, kind), k = h.closes === null || h.closes > 1380 ? 1 : h.closes < 1260 ? h.night : 0.35 + 0.65 * h.night; return h.tint.map((v) => v * k) as [number, number, number]; }
/** its white and strength while open, the minute it closes (over 1440: after midnight; null: burns all night) and what is left then */
export function shopHours(r: number, kind: number): { tint: [number, number, number]; closes: number | null; night: number } {
  if (kind >= 2) return { tint: [1, 1, 1], closes: null, night: 1 }; const seed = Math.fround((r - 0.7) * 2), h = fr(seed * 29.7), w = fr(seed * 83.1), k = fr(seed * 47.3) * 0.85 + 0.5;
  const white = w < 0.3 ? [1.08, 0.8, 0.5] : w < 0.52 ? [0.86, 1.02, 0.84] : w < 0.74 ? [0.84, 0.95, 1.12] : [1, 0.96, 0.9];
  return { tint: white.map((v) => v * k) as [number, number, number], closes: kind === 1 ? Math.round(h * 200 + 1390) : h < 0.33 ? Math.round(h * 300 + 1150) : h < 0.66 ? Math.round((h - 0.33) * 200 + 1290) : null, night: fr(seed * 61.3) >= 0.45 ? 0.22 : 0.03 };
}
const HOURS = fs.readFileSync(path.join(ROOT, 'src/world/exteriors/nodes.ts'), 'utf8').includes('shopHours'); // (older kits: all shops the same all night)
/** Pools whose uv is no length in metres are the exteriors' stand-ins for lamps under a canopy or marquee, bent to look right; read as windows they stood eight metres wide in the middle of the
 *  sidewalk (the McAlpin, 2026-12-31). Each becomes a lit ceiling over its brightest place: 3.6 m up, as wide as it says, 2 m deep, shining down. Pools painted on walls are no light at all. */
export function shopWindows(a: Arrays | undefined, out: Map<string, ShopWindow>, canopies: GlowRect[] = []) {
  if (!a) return; const P = a.position, U = a.uv, C = a.color, bent: { key: string; v0: number; box: number[]; tris: number[][] }[] = [];
  for (let t = 0; t < a.index.length; t += 3) {
    const [i, j, k] = [a.index[t], a.index[t + 1], a.index[t + 2]], u1 = U[j * 2] - U[i * 2], v1 = U[j * 2 + 1] - U[i * 2 + 1], u2 = U[k * 2] - U[i * 2], v2 = U[k * 2 + 1] - U[i * 2 + 1], det = u1 * v2 - u2 * v1; if (Math.abs(det) < 1e-6) continue;
    const g = (e: number): [number, number] => { const d1 = P[j * 3 + e] - P[i * 3 + e], d2 = P[k * 3 + e] - P[i * 3 + e]; return [(d1 * v2 - d2 * v1) / det, (d2 * u1 - d1 * u2) / det]; }; // metres per u, per v
    const [xu, xv] = g(0), [zu, zv] = g(2), x = P[i * 3] - xu * U[i * 2] - xv * U[i * 2 + 1], z = P[i * 3 + 2] - zu * U[i * 2] - zv * U[i * 2 + 1], l = Math.hypot(xv, zv) || 1, b = C[i * 3 + 2], kind = Math.floor(C[i * 3 + 1] / 10), own = HOURS ? shopNight(C[i * 3], kind) : [1, 1, 1], lu = Math.hypot(xu, zu), e1 = [0, 1, 2].map((e) => P[j * 3 + e] - P[i * 3 + e]), e2 = [0, 1, 2].map((e) => P[k * 3 + e] - P[i * 3 + e]), up = Math.abs(e1[2] * e2[0] - e1[0] * e2[2]) / (Math.hypot(e1[1] * e2[2] - e1[2] * e2[1], e1[2] * e2[0] - e1[0] * e2[2], e1[0] * e2[1] - e1[1] * e2[0]) || 1), hrs = HOURS ? shopHours(C[i * 3], kind) : null, base = WARM.map((w, e) => (w + (COOL[e] - w) * b) * C[i * 3]);
    if (up < 0.7) continue;
    if (Math.abs(l - 1) > 0.12 || Math.abs(lu - 1) > 0.12) {
      const id = `${C[i * 3 + 1].toFixed(2)},${b.toFixed(2)}`, v = Math.min(U[i * 2 + 1], U[j * 2 + 1], U[k * 2 + 1]), px = P[i * 3], pz = P[i * 3 + 2]; let q = bent.find((c) => c.key === id && px > c.box[0] - 4 && px < c.box[1] + 4 && pz > c.box[2] - 4 && pz < c.box[3] + 4);
      if (!q) bent.push((q = { key: id, v0: 1e9, box: [px, px, pz, pz], tris: [] })); q.v0 = Math.min(q.v0, v); q.box = [Math.min(q.box[0], px), Math.max(q.box[1], px), Math.min(q.box[2], pz), Math.max(q.box[3], pz)];
      q.tris.push([x, z, xv, zv, xu / (lu || 1), zu / (lu || 1), P[i * 3 + 1], (C[i * 3 + 1] % 10), ...base /* (lit all night) */]); continue;
    }
    const key = `${x.toFixed(1)},${z.toFixed(1)}`; if (!out.has(key)) out.set(key, { x, y: P[i * 3 + 1], z, hw: (C[i * 3 + 1] % 10) + 0.1, nx: xv / l, nz: zv / l, rgb: base.map((v, e) => v * own[e]) as [number, number, number], ...(hrs ? { hours: { rgb: base.map((v, e) => v * hrs.tint[e]) as [number, number, number], closes: hrs.closes, night: hrs.night } } : {}) });
  }
  for (const q of bent) { // (each triangle says where u = 0 and the brightest v lie, the folded ones from either side)
    const n = q.tris.length, m = (e: number) => q.tris.reduce((t, r) => t + r[e], 0) / n, x = q.tris.reduce((t, r) => t + r[0] + r[2] * q.v0, 0) / n, z = q.tris.reduce((t, r) => t + r[1] + r[3] * q.v0, 0) / n, r0 = q.tris[0], hw = Math.max(0.5, r0[7]), ux = r0[4], uz = r0[5];
    const cx = Math.min(q.box[1], Math.max(q.box[0], x)), cy = m(6) + 3.6, cz = Math.min(q.box[3], Math.max(q.box[2], z)), rgb = [8, 9, 10].map((e) => r0[e] * 1.5), at = (k: number) => rgb.map((c) => c * k) as [number, number, number];
    canopies.push({ x: cx, y: cy, z: cz, u: [ux * hw, 0, uz * hw], v: [-uz, 0, ux], n: [0, -1, 0], rgb: at(0.65) });
    // bare globes shine sideways as well, on the wall beside the door: a third of the light through a band 0.3 m high round the ceiling's edge
    const k = (0.35 * 4 * hw) / (0.3 * 4 * (hw + 1)); for (const [nx, nz, half, off] of [[-uz, ux, hw, 1], [uz, -ux, hw, 1], [ux, uz, 1, hw], [-ux, -uz, 1, hw]]) canopies.push({ x: cx + nx * off, y: cy - 0.2, z: cz + nz * off, u: [-nz * half, 0, nx * half], v: [0, 0.15, 0], n: [nx, 0, nz], rgb: at(k) });
  }
}

/** region: the baked footprint [x0, x1, z0, z1]; context: metres of city round it that can block or bounce light */
export async function buildScene(region: [number, number, number, number], context: number, seed: number, /** sees every detailed front's arrays (lights.mts) */ onKit?: (id: string, kit: Record<string, Arrays>) => void): Promise<{ soup: Soup; log: string[]; glows: GlowRect[]; /** the first so many of `glows` are shop windows */ windows: number; /** the shop windows' opening hours, in the same order */ hours: ShopWindow['hours'][]; /** the last so many are shops' name boards */ boards: number }> {
  const log: string[] = [], shops = new Map<string, ShopWindow>(), panes: GlowRect[] = [], canopies: GlowRect[] = [], own = areaGlows(), net = globalThis.fetch;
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
    for (const pid of parts) {
      // (until 2026-12-25 every block carried the detailed buildings of the whole city: 6.7 M triangles)
      const [bx0, bx1, bz0, bz1] = HERO_BUILDINGS[pid].bbox; if (Math.hypot(Math.max(x0 - bx1, bx0 - x1, 0), Math.max(z0 - bz1, bz0 - z1, 0)) > context + 100) continue;
      const kit = buildHeroBuilding(HERO_BUILDINGS[pid], HERO_BUILDINGS[pid].base ? oy : heroBaseY(HERO_BUILDINGS[pid]), { night: true, seed: 7, lod: 1, clearGlass: true, bays: (f) => { try { return (sliceBays(pid, f) as BayEntry[] | undefined) ?? null; } catch { return null; } } }).kit.finish(); addKit(acc, kit); shopWindows(kit.pavespill, shops, canopies); if (!own.some((g) => g.x > bx0 - 3 && g.x < bx1 + 3 && g.z > bz0 - 3 && g.z < bz1 + 3)) panes.push(...litPanels(kit.globe)); onKit?.(pid, kit as unknown as Record<string, Arrays>); }
  }
  log.push(`heroes: ${acc.f.length - n0} triangles, ${shops.size} lit shop windows`); n0 = acc.f.length;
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
  log.push(`${trees.length} trees: ${acc.f.length - n0} triangles`); n0 = acc.f.length;
  // the hedges' tall corner bushes (the rest stay under a probe's height): their leafy core as a box, 5 sides
  const lb = fs.readFileSync(path.join(ROOT, 'public/vegetation/lawns.bin')), lawns = (Lawns as unknown as { parse(b: ArrayBuffer): { minX: number; minZ: number; w: number; h: number; mask: Uint8Array }[] }).parse(lb.buffer.slice(lb.byteOffset, lb.byteOffset + lb.length) as ArrayBuffer);
  const lawnAt = (x: number, z: number) => lawns.some((l) => { const i = Math.floor(x - l.minX), j = Math.floor(z - l.minZ); return i >= 0 && j >= 0 && i < l.w && j < l.h && l.mask[j * l.w + i] > 127; });
  let bushes = 0;
  for (const h of hedgePlan((parks as unknown as { rails: number[][] }).rails, lawnAt, trees.filter((t) => t[2] >= 13).map(([x, z]) => [x, z]))) {
    if (h.v !== 3 || stairClearance(h.x, h.z) < 2) continue; bushes++; // (one stood at the top of the 23rd St subway stairs)
    const c = Math.cos(h.yaw), s = Math.sin(h.yaw), hx = h.sx * 0.42, hz = h.sz * 0.42, H = h.sy * 0.9, V = [[-1, -1], [1, -1], [1, 1], [-1, 1]].flatMap(([a, b]) => [0, H].map((y) => [h.x + a * hx * c + b * hz * s, h.y + y, h.z - a * hx * s + b * hz * c])), Q = [[0, 1, 3, 2], [2, 3, 5, 4], [4, 5, 7, 6], [6, 7, 1, 0], [1, 7, 5, 3]];
    acc.add(new Float32Array(V.flat()), new Uint32Array(Q.flatMap(([a, b, d, e]) => [a, b, d, a, d, e])), 0, 0, 0, () => [0.06, 0.09, 0.035], TWO_SIDED);
  }
  log.push(`${bushes} tall bushes`);
  const extra = own.filter((g) => g.x > x0 - 90 && g.x < x1 + 90 && g.z > z0 - 90 && g.z < z1 + 90); if (extra.length) log.push(`${extra.length} glowing rectangles from tools/gi/glows`);
  const lit = [...shops.values()].filter((w) => w.x > x0 - 100 && w.x < x1 + 100 && w.z > z0 - 100 && w.z < z1 + 100); log.push(`${lit.length} of them close enough`);
  // lit panes of the detailed fronts' signs (only for a house that has no light in the exteriors' lists: those are complete) and every shop's lit name board that isn't listed
  const near = (g: GlowRect) => g.x > x0 - 60 && g.x < x1 + 60 && g.z > z0 - 60 && g.z < z1 + 60, under = (c: GlowRect) => panes.reduce((t, g) => t + (Math.abs(g.n[1]) < 0.5 && g.y - c.y > -1.5 && g.y - c.y < 3 && Math.hypot(g.x - c.x, g.z - c.z) < Math.hypot(...c.u) + 1.5 ? 4 * Math.hypot(...g.u) * Math.hypot(...g.v) : 0), 0) > 4, // (a pool painted under a lit sign band stands for the band's own light: that is in already)
    band = [...panes, ...canopies.filter((c) => !under(c))].filter((g) => near(g) && !listed(g, extra)), have = [...extra, ...band];
  const boards = seatHeroSigns(planStorefrontSigns(JSON.parse(fs.readFileSync(path.join(DATA, 'interiors/index.json'), 'utf8')) as WireIndexLike), heroSlots()).signs.map(boardGlow).filter((g): g is GlowRect => !!g && near(g) && !listed(g, have)); log.push(`${band.length} lit panes and canopies, ${boards.length} lit name boards`);
  return { soup: acc.finish(), log, glows: [...lit.map(glow), ...have, ...boards], windows: lit.length, hours: lit.map((w) => w.hours), boards: boards.length };
}
