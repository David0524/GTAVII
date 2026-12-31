/**
 * Interior build entry point (worker-safe): unit record -> generator -> bake -> BuiltInterior.
 */
import { edgeShadows } from './kit/edges';
import { stockCounters } from './cityShops';
import { measureSeats } from './kit/seats';
import { sunPatches } from './kit/sun';
import { hasRoomLight } from './roomLight';
import { UNIT_TELLS } from './gen/heroes/foreshadow';
import { Kit } from './kit/Kit';
import { isCoreKind, type UnitRec } from './indexFormat';
import type { BuiltInterior, MeshArrays } from './spec';
import { bake, bakeLightmap, lightmapSteps, type Lightmap } from './bake';
import { makeCtx, type BuildingInfo, type GenCtx } from './gen/common';
import { GENERATORS, genGenericShop } from './gen/registry';
import { dressCells } from './kit/wear';
import { shopAge } from './gen/windowDisplay';
import { tradeWindow } from './gen/tradeWindows';
import { fullShop } from './slice';
import { HERO_SHOPS } from './gen/sliceHero';
import { shadeArtCards } from './kit/artShade';
import { KINDS } from './catalog';

/** Daylight in the slice shops (oversight: "by day the front 2-3 m should get cool sky light, falling off into the lamp-lit
 *  back"): the lamps' level against daylight, the sky's tint and gain on the baked window light, and a little bounce. The one
 *  place to tune on engine's HDR head. */
const DAY = { lamps: 0.5, sky: [2.7, 3.3, 4.2] as [number, number, number], fill: 0.012 };

export interface BuildRequest {
  unit: UnitRec;
  building: BuildingInfo;
  quality: 'low' | 'medium' | 'high' | 'ultra';
  /** footprint outer ring, world x/z interleaved */
  ring: number[] | null;
  street: string;
  /** tools that only read the plan (reachRooms.ts): no light is baked, which is most of a build */
  noBake?: boolean;
  /** record every flat face as a lightmap chart (traced room light: roomLight.ts); the charts stay on the meshes */
  charts?: boolean;
  /** collectibles resolved to this unit (public/data/interiors/collectibles.json, buildIndex): a marker each */
  collectibles?: { id: string; hint: string; near?: string }[];
  /** story-state tells resolved to this unit (foreshadow.ts UNIT_TELLS keys with the quest key), buildIndex */
  tells?: { tell: string; key: string }[];
  /** gallery/validator builds: return prop boxes and typed scale records (validate.ts) */
  debug?: boolean;
  /** Ultra streaming (perf 10 Dec): bake the vertex light at High cost and leave the lightmap to a follow-up job
   *  (buildInteriorDeferred), so the interior goes live at High latency and its atlas arrives after */
  deferLightmap?: boolean;
  /** the card reads compressed light maps: the worker sends blocks (lightBlocks.ts) */
  lightBlocks?: boolean;
}
/** The deferred Ultra lightmap: run to completion (it yields after every chart), then the atlas and each cell's uv2. */
export type LightmapJob = Generator<void, { lightmap: Lightmap; uv2: (Float32Array | null)[] } | null, void>;
let deferred: LightmapJob | null = null;
/** buildInterior with deferLightmap: the interior now, the lightmap job for later (null below Ultra). */
export function buildInteriorDeferred(req: BuildRequest): { built: BuiltInterior; job: LightmapJob | null } {
  deferred = null;
  const built = buildInterior({ ...req, deferLightmap: req.quality === 'ultra' });
  const job = deferred; deferred = null;
  return { built, job };
}

/** Place each resolved collectible beside the unit's best anchor (counter/register, then service, shop, wait, spawn). */
function placeCollectibles(k: Kit, list: { id: string; hint: string; near?: string }[]) {
  const order = ['register', 'service', 'shop', 'wait', 'spawn'];
  const anchors = order.flatMap((t) => k.markers.filter((m) => m.type === t));
  list.forEach((c, q) => {
    const a = (c.near && k.markers.find((m) => m.name?.includes(c.near!))) || anchors[q % Math.max(1, anchors.length)];
    const x = a ? a.x + 0.35 : 1, z = a ? a.z + 0.25 : 1, y = a ? Math.max(a.y, 0) + (a.type === 'register' ? 0.05 : 0.9) : 1;
    k.markers.push({ id: `${k.id}:collectible:${c.id}`, type: 'collectible', x, y, z, name: `${c.id}: ${c.hint}` });
  });
}

export function buildInterior(req: BuildRequest): BuiltInterior {
  const t0 = performance.now();
  const u = req.unit;
  const k = new Kit(u.seed, u.id, req.quality); if (req.charts) k.charts = true;
  // footprint into unit-local coordinates
  let ring: Float64Array | null = null;
  if (req.ring) {
    ring = new Float64Array(req.ring.length);
    for (let i = 0; i < req.ring.length; i += 2) {
      const dx = req.ring[i] - u.ox, dz = req.ring[i + 1] - u.oz;
      ring[i] = dx * u.ux + dz * u.uz; ring[i + 1] = dx * u.nx + dz * u.nz;
    }
  }
  if (u.kind === 'hero') k.rich = true;   // art pass v4: layered edge trim and wall clutter in hand-built interiors
  const ctx: GenCtx = makeCtx(k, u, req.building, req.quality, ring, req.street);
  (GENERATORS[u.kind] ?? genGenericShop)(ctx);
  if (u.kind !== 'hero') dressCells(k); // heroes are hand-dressed
  if (u.kind !== 'hero') tradeWindow(ctx);   // every trade's own goods behind the glass
  if (fullShop(u)) { shopAge(ctx); if (HERO_SHOPS.has(u.kind)) k.lampDayOf(0, k.cells[0].lampDay ?? DAY.lamps, { tint: DAY.sky, amb: hasRoomLight(u.id, req.quality) ? 0 : DAY.fill });   /* (traced rooms have their bounces) */ if (HERO_SHOPS.has(u.kind)) shadeArtCards(k, 0, k.cells[0].box, 0.34, 0.62); }   // slice shopfronts: a lit window display behind the glass (local hashes only)
  if (req.collectibles?.length) placeCollectibles(k, req.collectibles);
  if (req.tells?.length) { const pv = k.cur; k.use(0); for (const t of req.tells) UNIT_TELLS[t.tell]?.(k, t.key, u.w, u.d); k.use(pv); }
  sunPatches(k);   // floor decals the runtime sun lights through each street window (kit/sun.ts)
  edgeShadows(k);   // the dark line under what hangs on the walls
  const cells = k.finishCells();
  measureSeats(k.slots, cells, k.modelBoxes);
  const t1 = performance.now();
  // bounds
  const box: [number, number, number, number, number, number] = [Infinity, Infinity, Infinity, -Infinity, -Infinity, -Infinity];
  for (const c of cells) for (let a = 0; a < 3; a++) { box[a] = Math.min(box[a], c.box[a]); box[a + 3] = Math.max(box[a + 3], c.box[a + 3]); }
  const defer = req.quality === 'ultra' && !!req.deferLightmap;
  const bst = req.noBake ? bake(cells, [], k.portals, { quality: 'low', occluders: k.occluders, bounds: box, contacts: [], meshes: false }) : bake(cells, k.lights, k.portals, { quality: defer ? 'high' : req.quality, occluders: k.occluders, bounds: box, contacts: k.contacts.concat(k.modelBoxes) });
  // Ultra: the lightmap atlas replaces the vertex bake on every planar quad (cylinders and corners keep their vertex light)
  const lightmap = req.quality === 'ultra' && !defer ? bakeLightmap(cells, bst) : null;
  if (defer) {
    // the job keeps what the atlas needs (cell boxes and lighting fields, the charts, vertex counts) but not the mesh buffers,
    // which are transferred with the first result; every Ultra mesh is sent with uv2 = -1 (vertex light) until it lands
    const prox = cells.map((c) => ({ ...c, glass: null, sun: undefined, irradiance: undefined, opaque: { charts: c.opaque?.charts, position: { length: c.opaque?.position.length ?? 0 } } as unknown as MeshArrays }));
    for (const c of cells) if (c.opaque) c.opaque.uv2 = new Float32Array((c.opaque.position.length / 3) * 2).fill(-1);
    const lights = k.lights.slice(), portals = k.portals.slice(), occluders = k.occluders, contacts = k.contacts.concat(k.modelBoxes), fills = bst.fills, tints = bst.tints;
    deferred = (function* () {
      const st = bake(prox, lights, portals, { quality: 'ultra', occluders, bounds: box, contacts, meshes: false, fills, tints });
      yield;
      const lm = yield* lightmapSteps(prox, st);
      return lm ? { lightmap: lm, uv2: prox.map((p) => p.opaque.uv2 ?? null) } : null;
    })();
  }
  if (!req.charts) for (const c of cells) if (c.opaque) delete c.opaque.charts;
  // door leaves get a flat ambient light (they move, so they can't be baked in place)
  for (const d of k.doors) fillLight(d.mesh, 0.35);
  for (const m of k.movers) fillLight(m.mesh, 0.8);
  const t2 = performance.now();
  let verts = 0, tris = 0;
  for (const c of cells) for (const m of [c.opaque, c.glass]) if (m) { verts += m.position.length / 3; tris += m.index.length / 3; }
  // nobody stands in a shut shop: a slot without hours of its own keeps the shop's (sim fills slots by the hour; the cinema's house staff have sim's showing hours)
  if (u.kind !== 'hero' && u.kind !== 'cinema_lobby' && !isCoreKind(u.kind)) { const h = KINDS[u.kind].hours; if (h) for (const s of k.slots) s.hours ??= h; }
  stockCounters(u.kind, k.markers, k.slots, u.id);
  let volume = 0; for (const c of cells) if (!c.variant) volume += (c.box[3] - c.box[0]) * (c.box[4] - c.box[1]) * (c.box[5] - c.box[2]);
  return {
    id: u.id, kind: u.kind, buildingId: req.building.id,
    frame: { ox: u.ox, oy: u.y, oz: u.oz, ux: u.ux, uz: u.uz, nx: u.nx, nz: u.nz },
    ...(k.shop ? { shop: k.shop } : {}), ...(lightmap ? { lightmap } : {}), sunBoxes: k.sunBoxes, cells, portals: k.portals, colliders: k.colliders, doors: k.doors, slots: k.slots, ...(k.stools.some((s) => s[3] < 0.75) ? { stools: k.stools.filter((s) => s[3] < 0.75 && !k.tills.some((t) => Math.hypot(t[0] - s[0], t[1] - s[1]) < 0.95 && Math.abs(t[1] - s[1]) < 0.45)) } : {}), markers: k.markers, lights: k.lights, movers: k.movers, art: k.art, traversal: k.traversal, below: k.below, ...(k.shafts.length ? { shafts: k.shafts } : {}), models: k.models, stealth: k.stealth,
    volume: Math.round(volume), haze: k.haze, tv: k.tv, reverb: u.kind === 'hero' ? 'hall' : KINDS[u.kind].reverb, box,
    stats: { verts, tris, genMs: +(t1 - t0).toFixed(2), bakeMs: +(t2 - t1).toFixed(2), cells: cells.length, props: cells.map((c) => k.props[c.id] ?? 0) },
    ...(req.debug ? { debug: { contacts: k.contacts, glass: k.glassContacts, records: k.records, rails: k.rails } } : {}),
  };
}
function fillLight(m: MeshArrays, v: number) { for (let i = 0; i < m.light.length; i += 4) { m.light[i] = v; m.light[i + 1] = v * 0.9; m.light[i + 2] = v * 0.75; m.light[i + 3] = 0.3; } }

/** Transferable buffers of a built interior (for postMessage). */
export function transferables(b: BuiltInterior): ArrayBuffer[] {
  const out: ArrayBuffer[] = [];
  const add = (m: MeshArrays | null) => { if (m) out.push(m.position.buffer as ArrayBuffer, m.normal.buffer as ArrayBuffer, m.color.buffer as ArrayBuffer, m.uv.buffer as ArrayBuffer, m.pat.buffer as ArrayBuffer, m.light.buffer as ArrayBuffer, m.index.buffer as ArrayBuffer); if (m?.uv2) out.push(m.uv2.buffer as ArrayBuffer); };
  for (const c of b.cells) { add(c.opaque); add(c.glass); if (c.irradiance) out.push(c.irradiance.data.buffer as ArrayBuffer); }
  for (const d of b.doors) add(d.mesh);
  for (const m of b.movers) add(m.mesh);
  if (b.lightmap) out.push(b.lightmap.rgbm.buffer as ArrayBuffer, b.lightmap.win.buffer as ArrayBuffer);
  return out;
}
