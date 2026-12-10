/**
 * Interior build entry point (worker-safe): unit record -> generator -> bake -> BuiltInterior.
 */
import { sunPatches } from './kit/sun';
import { UNIT_TELLS } from './gen/heroes/foreshadow';
import { Kit } from './kit/Kit';
import type { UnitRec } from './indexFormat';
import type { BuiltInterior, MeshArrays } from './spec';
import { bake, bakeLightmap } from './bake';
import { makeCtx, type BuildingInfo, type GenCtx } from './gen/common';
import { GENERATORS, genGenericShop } from './gen/registry';
import { dressCells } from './kit/wear';
import { KINDS } from './catalog';

export interface BuildRequest {
  unit: UnitRec;
  building: BuildingInfo;
  quality: 'low' | 'medium' | 'high' | 'ultra';
  /** footprint outer ring, world x/z interleaved */
  ring: number[] | null;
  street: string;
  /** collectibles resolved to this unit (public/data/interiors/collectibles.json, buildIndex): a marker each */
  collectibles?: { id: string; hint: string; near?: string }[];
  /** story-state tells resolved to this unit (foreshadow.ts UNIT_TELLS keys with the quest key), buildIndex */
  tells?: { tell: string; key: string }[];
  /** gallery/validator builds: return prop boxes and typed scale records (validate.ts) */
  debug?: boolean;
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
  const k = new Kit(u.seed, u.id, req.quality);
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
  if (req.collectibles?.length) placeCollectibles(k, req.collectibles);
  if (req.tells?.length) { const pv = k.cur; k.use(0); for (const t of req.tells) UNIT_TELLS[t.tell]?.(k, t.key, u.w, u.d); k.use(pv); }
  sunPatches(k);   // floor decals the runtime sun lights through each street window (kit/sun.ts)
  const cells = k.finishCells();
  const t1 = performance.now();
  // bounds
  const box: [number, number, number, number, number, number] = [Infinity, Infinity, Infinity, -Infinity, -Infinity, -Infinity];
  for (const c of cells) for (let a = 0; a < 3; a++) { box[a] = Math.min(box[a], c.box[a]); box[a + 3] = Math.max(box[a + 3], c.box[a + 3]); }
  const bst = bake(cells, k.lights, k.portals, { quality: req.quality, occluders: k.occluders, bounds: box, contacts: k.contacts });
  // Ultra: the lightmap atlas replaces the vertex bake on every planar quad (cylinders and corners keep their vertex light)
  const lightmap = req.quality === 'ultra' ? bakeLightmap(cells, bst) : null;
  for (const c of cells) if (c.opaque) delete c.opaque.charts;
  // door leaves get a flat ambient light (they move, so they can't be baked in place)
  for (const d of k.doors) fillLight(d.mesh, 0.35);
  for (const m of k.movers) fillLight(m.mesh, 0.8);
  const t2 = performance.now();
  let verts = 0, tris = 0;
  for (const c of cells) for (const m of [c.opaque, c.glass]) if (m) { verts += m.position.length / 3; tris += m.index.length / 3; }
  let volume = 0; for (const c of cells) if (!c.variant) volume += (c.box[3] - c.box[0]) * (c.box[4] - c.box[1]) * (c.box[5] - c.box[2]);
  return {
    id: u.id, kind: u.kind, buildingId: req.building.id,
    frame: { ox: u.ox, oy: u.y, oz: u.oz, ux: u.ux, uz: u.uz, nx: u.nx, nz: u.nz },
    ...(k.shop ? { shop: k.shop } : {}), ...(lightmap ? { lightmap } : {}), sunBoxes: k.sunBoxes, cells, portals: k.portals, colliders: k.colliders, doors: k.doors, slots: k.slots, markers: k.markers, lights: k.lights, movers: k.movers, art: k.art, traversal: k.traversal, below: k.below, models: k.models, stealth: k.stealth,
    volume: Math.round(volume), haze: k.haze, reverb: u.kind === 'hero' ? 'hall' : KINDS[u.kind].reverb, box,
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
