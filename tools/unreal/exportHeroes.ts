/**
 * Drafts of the game's own houses and street pieces for Unreal, straight from the builders that make them here:
 *   npx tsx tools/unreal/exportHeroes.ts [--groups=wu186,f200] [--props=meter] [--out=unreal/Import/_generated]
 * A draft shows real shape and size. Its surfaces are the plain average colors of our texture sets, without pictures; what only a shader did
 * is listed under not_exported. When exteriors or streets deliver the real piece under the same id, it wins (unreal/Scripts/import_assets.py).
 * Houses come one piece per house, placed in world coordinates (origin of the piece = its first street corner, on the sidewalk).
 */
import fs from 'node:fs';
import { buildHeroBuilding, type BayEntry } from '../../src/world/exteriors/facade';
import { HERO_BUILDINGS, HERO_GROUPS } from '../../src/world/exteriors/buildings';
import { MEAN } from '../../src/world/exteriors/heroMerge';
import { EXT_MATS } from '../../src/world/exteriors/materials';
import { Kit, frame, type Arrays, type MatKey } from '../../src/world/exteriors/kit';
import { PROP_BUILDERS } from '../../src/world/exteriors/props';
import { sliceBays } from '../../src/interiors/slice';
import { heroBaseY } from '../../src/world/heroBase';
import { setTerrainData } from '../../src/shared/terrain';
import { buildLampPole, buildPedSignal, buildSignPole, buildVehicleSignal } from '../../src/world/streets/poleKit';
import { solid, writePiece, type Surface } from './glb';

const opt = Object.fromEntries(process.argv.slice(2).map((a) => { const m = /^--([^=]+)=?(.*)$/.exec(a)!; return [m[1], m[2]]; }));
const OUT = opt.out ?? 'unreal/Import/_generated';
/** everything the view from Fifth and 23rd looking west can hold (docs/unreal/FIRST_PROOF.md) */
const GROUPS = (opt.groups ?? 'wu186,f200,w23s,w23s2,w23n,w23w').split(',').filter(Boolean);
const PROPS = (opt.props ?? 'meter,hydrant,trash,mailbox,callbox,payphone,trashcan,bags,cartons,bundles,crates').split(',').filter(Boolean);
const t = fs.readFileSync('public/data/terrain.bin'); setTerrainData(t.buffer.slice(t.byteOffset, t.byteOffset + t.byteLength) as ArrayBuffer);

/** in these the vertex color is a code for the shader (lit or dark, blind, half width), not a color */
const CODED = new Set(['glass', 'shopglass', 'clearglass', 'streak', 'lettering', 'fascia', 'signs', 'winsigns', 'papers', 'upperletters', 'propsigns']);
const GLASS = new Set(['glass', 'shopglass', 'clearglass']);
/** drawn light and dirt that Unreal makes itself, or pictures that need their sheet: left out of the draft */
const SKIP: Record<string, string> = { streak: 'rain streaks', pavespill: 'light drawn on the sidewalk', lettering: 'letters (picture sheet)', upperletters: 'gold letters on upper windows (picture sheet)', fascia: 'shop name boards (picture sheet)', signs: 'signs (picture sheet)', winsigns: 'cards in shop windows (picture sheet)', papers: 'papers (picture sheet)', propsigns: 'plates on street furniture (picture sheet)', ghostad: 'painted wall ads (picture sheet)' };

function material(key: string) {
  const m = EXT_MATS[key as MatKey] as unknown as { color?: number[]; tint?: number[]; roughness?: number; metalness?: number; doubleSide?: boolean } | undefined, mean = MEAN[key];
  if (GLASS.has(key)) return { type: 'glass', color: [0.92, 0.95, 0.93], rough: 0.04 };
  const c = mean ?? m?.color ?? [0.5, 0.5, 0.5];
  return { type: 'opaque', color: c.map((v) => +Math.min(0.8, Math.max(0.02, v)).toFixed(4)), rough: m?.roughness ?? 0.8, metal: m?.metalness ?? 0, vertex_color: 'tint', ...(m?.doubleSide ? { two_sided: true } : {}) };
}
const moved = (p: Float32Array, o: number[]) => p.map((v, i) => v - o[i % 3]);
function surfaces(arrays: Partial<Record<MatKey, Arrays>>, origin: number[]) {
  const walls: Surface[] = [], glass: Surface[] = [], left: string[] = [];
  for (const [key, a] of Object.entries(arrays) as [MatKey, Arrays][]) {
    if (!a.index.length) continue; if (SKIP[key]) { left.push(SKIP[key]); continue; }
    (GLASS.has(key) ? glass : walls).push(solid({ material: key, position: moved(a.position, origin), normal: a.normal, uv: a.uv, ...(CODED.has(key) ? {} : { color: a.color }), index: a.index }));
  }
  return { walls, glass, left };
}
const report = (id: string, r: { bytes: number; triangles: number }) => console.log(`${id.padEnd(22)} ${(r.bytes / 1048576).toFixed(1).padStart(6)} MB ${String(r.triangles).padStart(8)} triangles`);

for (const group of GROUPS) for (const pid of HERO_GROUPS[group] ?? (() => { throw new Error(`no group ${group}`); })()) {
  const spec = HERO_BUILDINGS[pid], oy = heroBaseY(spec);
  const arrays = buildHeroBuilding(spec, oy, { night: true, seed: 1974, lod: 0, clearGlass: true, bays: (f: number) => { try { return (sliceBays(pid, f) as BayEntry[] | undefined) ?? null; } catch { return null; } } } as Parameters<typeof buildHeroBuilding>[2]).kit.finish();
  const a = spec.faces.find((f) => f.kind === 'street')?.a ?? spec.faces[0].a, origin = [a[0], oy, a[1]], { walls, glass, left } = surfaces(arrays, origin), id = `sm_${pid.toLowerCase()}`;
  const parts = [{ name: 'body', surfaces: walls }, ...(glass.length ? [{ name: 'glass', surfaces: glass }] : [])];
  report(id, writePiece(OUT, parts, { id, kind: 'building', by: 'exteriors (draft made by tools/unreal)', game_id: spec.gameId, draft: true, nanite: true, collision: 'complex', parts: 'separate', place: { p: origin.map((v) => +v.toFixed(3)), yaw: 0 },
    materials: Object.fromEntries([...walls, ...glass].map((s) => [s.material!, material(s.material!)])), sources: 'own work', not_exported: ['texture sets: plain average colors here', 'which windows are lit, blinds and rooms behind glass (vertex color code)', ...left] }));
}
const identity = [0, 0, 0];
for (const p of PROPS) {
  const k = new Kit(); k.f = frame(0, 0, 0, 1, 0, 0, 1); k.resetState(); PROP_BUILDERS[p](k, 0, 1);
  const { walls, glass, left } = surfaces(k.finish(), identity), id = `sm_${p}`;
  report(id, writePiece(OUT, [{ name: 'body', surfaces: walls }, ...(glass.length ? [{ name: 'glass', surfaces: glass }] : [])], { id, kind: 'prop', by: 'streets (draft made by tools/unreal)', draft: true, nanite: true, collision: 'complex', parts: 'separate',
    materials: Object.fromEntries([...walls, ...glass].map((s) => [s.material!, material(s.material!)])), sources: 'own work', not_exported: left }));
}
for (const [id, steps] of [['sm_street_lamp', buildLampPole()], ['sm_vehicle_signal', buildVehicleSignal()], ['sm_ped_signal', buildPedSignal()], ['sm_sign_pole', buildSignPole()]] as const) {
  const g = steps.near, n = g.attributes.position.count, at = (k: string) => (g.attributes[k] ? (g.attributes[k].array as Float32Array) : undefined), c = at('color'), size = g.attributes.color?.itemSize ?? 3;
  const s = solid({ material: 'pole_paint', position: at('position')!, normal: at('normal')!, uv: at('uv') ?? new Float32Array(n * 2), ...(c ? { color: Float32Array.from({ length: n * 3 }, (_, i) => c[Math.floor(i / 3) * size + (i % 3)] * (c instanceof Uint8Array ? 1 / 255 : 1)) } : {}), index: g.index ? g.index.array : Uint32Array.from({ length: n }, (_, i) => i) });
  report(id, writePiece(OUT, [{ name: 'body', surfaces: [s] }], { id, kind: 'prop', by: 'streets (draft made by tools/unreal)', draft: true, nanite: true, collision: 'complex', materials: { pole_paint: { type: 'opaque', color: [1, 1, 1], rough: 0.62, metal: 0.2, vertex_color: 'tint' } }, sources: 'own work', not_exported: ['lamp bowl, signal lenses and street name lettering: drawn elsewhere in the game'] }));
}
