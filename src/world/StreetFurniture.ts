/**
 * Street furniture (Phase 3 block A; user: "There are no street signs/traffic lights"), from
 * public/data/furniture.json (pipeline: 1974 placement rules, shared with gameplay request 6).
 *
 * Instanced per type (one draw each), culled to a radius around the camera twice a second.
 *  - signal poles: dark green steel, two 3-lens heads at right angles; lenses cycle on a 60 s plan per
 *    junction (red / amber / green), axis A and axis B opposed. The sim's signal state replaces the clock
 *    at the sim merge (signalStates()).
 *  - street-name signs: 1970s Manhattan black-on-yellow blades ("W 42 ST"), text from a canvas atlas.
 *  - call boxes (red), payphone booths, hydrants, mailboxes, parking meters, newsstands, wire trash baskets,
 *    bus-stop poles: simple period forms, vertex-coloured, no brands.
 */
import * as THREE from 'three/webgpu';
import { attribute, float, mix, vec3, fract, step, uv, texture, vec2, select, frontFacing } from 'three/tsl';
import { heightAt, CURB_HEIGHT } from '../shared/terrain';
import type { QualitySettings } from '../engine/quality';
import { Kit, frame, type MatKey } from './exteriors/kit';
import { PROP_BUILDERS as PROPS, SLICE_SUBWAYS, STAIR, setSubwayCut } from './exteriors/props';
import { WORK, WORK_BUILDERS, workPosts } from './streets/workKit';
import { FLOWERS, FLOWER_BUILDERS, marketOpen } from './streets/flowerKit';
import { HALF as STALLS_HALF, isStalls, phoneStalls } from './streets/phoneStalls';
import { LITTER, LITTER_BUILDERS } from './streets/litterKit';
import { HEAP_FROM, PLAIN_FROM, PLAIN_STEP, PRODUCE, PRODUCE_BUILDERS, stallOpen } from './streets/produceKit';
import { instancedBufferAttribute } from 'three/tsl';
import { twoColourMask } from './twoColourMask';
import { casterMaterial, mergeCasters } from '../render/shadowCaster';
import { SHADOW_ONLY_LAYER } from '../render/warmup';
import { buildSignPole, BLADE_H, BLADE_W, BLADE_Y } from './streets/poleKit';
import { PoleSet, poleMatrices } from './streets/poleSet';
import { FarSet, NearPool, type Model } from './streets/propPool';
import type { Mark } from './streets/dressing';
import { PlacedPieces } from './streets/placedPieces';
import { WONDER_BUILDERS } from './streets/wonderKit';
import { shedObstacles, shedSolids, SiteSheds } from './streets/siteSheds';
import { frameUniform } from '../render/frameUniform';

/** A fixed box collider: centre, half extents, yaw about +y then pitch about the box's own x. */
export interface StaticBox { x: number; y: number; z: number; hx: number; hy: number; hz: number; yaw: number; pitch: number }
/**
 * Exteriors 7(b): the BMT stair wells are holes in the ground (pipeline cut, chunk data), so the player needs the flight.
 * Agreed profile (exteriors a419be66, STAIR): rect 1.7 x 4.6 m, top nosing at local z +2.3 / y 0 (the sidewalk top,
 * heightAt + CURB_HEIGHT at the well centre), 14 risers of 0.19 m, landing at y -2.66 from z -1.34 to the closed end
 * at z -2.3. Colliders: one ramp plane through (z +2.3, y 0) and (z -1.34, y -2.66) (36 deg, under the player's 50 deg
 * climb limit), the landing, and the two side walls and the end wall from the landing up to the railing top (+1.0 m),
 * so the open top end is the only way in. Local z runs along (sin yaw, cos yaw), local x along (cos yaw, -sin yaw).
 */
export function subwayStairBoxes(): StaticBox[] {
  const out: StaticBox[] = [], hw = STAIR.width / 2, hl = STAIR.length / 2, yB = -STAIR.rise * STAIR.risers;
  const zL = hl - (STAIR.risers - 1) * STAIR.tread, run = hl - zL, len = Math.hypot(run, -yB), pitch = -Math.atan2(-yB, run), T = 0.06;
  for (const [x, z, yaw] of SLICE_SUBWAYS) {
    const y0 = heightAt(x, z) + CURB_HEIGHT, c = Math.cos(yaw), s = Math.sin(yaw);
    const at = (lx: number, ly: number, lz: number, hx: number, hy: number, hz: number, p = 0) => out.push({ x: x + lx * c + lz * s, y: y0 + ly, z: z - lx * s + lz * c, hx, hy, hz, yaw, pitch: p });
    // ramp: centre at the slope's midpoint, pushed T down its normal (0, cos p, sin p) so the top face is the plane
    const mz = (hl + zL) / 2, my = yB / 2;
    at(0, my - T * Math.cos(pitch), mz - T * Math.sin(pitch), hw, T, len / 2, pitch);
    at(0, yB - 0.1, (zL - hl) / 2, hw, 0.1, (zL + hl) / 2); // landing, z -2.3 .. zL
    const top = 1.0, wy = (yB + top) / 2, wh = (top - yB) / 2;
    for (const sx of [-1, 1]) at(sx * (hw + 0.05), wy, 0, 0.05, wh, hl); // side walls + railings
    at(0, wy, -hl - 0.05, hw + 0.1, wh, 0.05); // closed end
  }
  return out;
}

/** what the finer materials come to at 35 m and more: wire mesh, lettered plates, newsprint */
const FAR_TONE: Partial<Record<MatKey, [number, number, number]>> = { wire: [0.05, 0.05, 0.048], propsigns: [0.42, 0.4, 0.34], papers: [0.4, 0.38, 0.33] };
type KitArrays = ReturnType<Kit['finish']>;
/** The far step of a prop: every material folded into the painted one, so a type is one draw. The alarm boxes keep their globes
 *  (a light at night). Hydrants get a plain turned shape: 211 triangles was their coarsest. */
export function foldFar(type: string, a: KitArrays): KitArrays {
  if (type === 'hydrant') {
    const c = a.paint!.color, k = new Kit(); k.f = frame(0, 0, 0, 1, 0, 0, 1); k.col = [c[0], c[1], c[2]]; k.grime = 1;
    k.lathe('paint', [0, 0, 0], [0, 1, 0], [[0.16, 0], [0.12, 0.08], [0.115, 0.52], [0.145, 0.56], [0.1, 0.72], [0.03, 0.79]], 6, [false, true]);
    k.box('paint', -0.2, 0.2, 0.36, 0.48, -0.055, 0.055, ['back']); return k.finish();
  }
  const parts = (Object.entries(a) as [MatKey, NonNullable<KitArrays[MatKey]>][]).filter(([k]) => k !== 'globe' || type !== 'callbox'), out: KitArrays = type === 'callbox' && a.globe ? { globe: a.globe } : {};
  const nv = parts.reduce((n, [, q]) => n + q.position.length / 3, 0), ni = parts.reduce((n, [, q]) => n + q.index.length, 0);
  const m = { position: new Float32Array(nv * 3), normal: new Float32Array(nv * 3), uv: new Float32Array(nv * 2), color: new Float32Array(nv * 3), index: new Uint32Array(ni) }; let v = 0, i = 0;
  for (const [key, q] of parts) {
    m.position.set(q.position, v * 3); m.normal.set(q.normal, v * 3); m.uv.set(q.uv, v * 2); const t = FAR_TONE[key], n = q.position.length / 3;
    if (t) for (let k = 0; k < n; k++) m.color.set(t, (v + k) * 3); else m.color.set(q.color, v * 3);
    for (let k = 0; k < q.index.length; k++) m.index[i + k] = q.index[k] + v; v += n; i += q.index.length;
  }
  out.paint = m as NonNullable<KitArrays[MatKey]>; return out;
}

/** What StreetFurniture needs from ExteriorHeroes to dress exteriors' prop kits (exteriors request 7). */
export interface KitMaterials { lod: 0 | 1 | 2; /** how close High draws the full model, m (0: never, as before) */ close?: number; material(key: MatKey): Promise<THREE.Material>; materialWith(key: MatKey, flash: unknown): Promise<THREE.Material> }
/** One instanced draw of a kind that is not pooled: a kit's material slice for (type, lod, seed). `pts` is the type's item list; an instance draws
 *  when its seed and its distance band match. */
interface KitDraw { type: string; /** -1: one model at every distance */ lod: number; /** drawn within this many meters */ reach?: number; seed: number; mesh: THREE.InstancedMesh; flash?: THREE.InstancedBufferAttribute; casters?: THREE.InstancedMesh[] }
/** Seeded builders and the seeds kept (exteriors: the meter's VIOLATION dial is seed % 6 === 0, so keep 0). */
const SEEDS: Record<string, number[]> = { meter: [0, 1, 2, 3], trashcan: [0, 1, 2, 3, 4, 5], bags: [0, 1], cartons: [0, 1, 2, 3], stack: [0, 1, 2, 3], handtruck: [0, 1], cardboard: [0, 1], crates: [0, 1, 2, 3, 4, 5], stalllitter: [0, 1], flowerpails: [0, 1, 2], flowercurb: [0, 1, 2], flowerbench: [0, 1], flowerplants: [0, 1], flowerboxes: [0, 1], produce: [0, 1, 2, 3, 4, 5, 6, 7, 8], litter: [0, 1, 2, 3, 4, 5], /* 1: three open stalls in a row (streets/phoneStalls.ts says where) */ payphone: [0, 1] };
/** what is put out at the curb (tools/streets/curbTrash.ts): foot radius for the walkers, and it draws within TRASH_R */
const TRASH: Record<string, number> = { trashcan: 0.29, bags: 0.4, cartons: 0.45, crates: 0.3, bundles: 0.2, ...Object.fromEntries([...Object.entries(WORK), ...Object.entries(FLOWERS), ...Object.entries(PRODUCE), ...Object.entries(LITTER)].map(([t, w]) => [t, w.r])) }, TRASH_R = 130;
const PROP_BUILDERS: Record<string, (k: Kit, lod: 0 | 1 | 2, seed?: number) => void> = { ...PROPS, ...WORK_BUILDERS, ...FLOWER_BUILDERS, ...PRODUCE_BUILDERS, ...LITTER_BUILDERS, payphone: (k: Kit, lod: 0 | 1 | 2, seed = 0) => (seed ? phoneStalls(k, lod) : PROPS.payphone(k, lod)) };
/** Where each kit LOD ends (m): the tier's own up close, the next to KIT_MID, the coarsest beyond (Low draws 2 only). A meter or hydrant
 *  past KIT_MID is a few pixels wide and hundreds stand in range. */
const KIT_NEAR = 24, KIT_MID = 70, /** High draws the full model too, but only this close (m); Ultra to KIT_NEAR, Low never */ KIT_CLOSE = 12, /** pieces one material's pool holds */ NEAR_CAP = 384;
/** what one sees of the BMT stairs only from their edge */
const DOWN_THE_STAIRS: string[] = ['well', 'nosing', 'subwaygraf', 'vault', 'halo'];
/** kinds with one more step between the full model and the plain one */
const MORE_STEPS = new Set(['produce', 'stalllitter']);
/** goods and rubbish that stand flat on the sidewalk and follow its slope; built things (stands, boxes, awnings) are level */
const SLOPED = new Set(['produce', 'stalllitter', 'crates', 'cartons', 'stack', 'bags', 'cardboard', 'handtruck', 'flowerpails', 'flowercurb', 'flowerbench']);
const seedOf = (type: string, i: number) => { const s = SEEDS[type]; return s ? s[(type === 'produce' ? i /* the stand's nine pieces, no two alike */ : (i * 2654435761) >>> 0) % s.length] : 0; };

interface FurnitureData { items: [string, number, number, number][]; signals: number[][]; signs: [number, number, number, string, string][] }
export const furnitureUniforms = { time: frameUniform(0) };

type Part = [THREE.BufferGeometry, [number, number, number]];
const box = (w: number, h: number, d: number, x: number, y: number, z: number) => new THREE.BoxGeometry(w, h, d).translate(x, y, z);
const cyl = (r0: number, r1: number, h: number, x: number, y: number, z: number, seg = 8) => new THREE.CylinderGeometry(r0, r1, h, seg).translate(x, y, z);
function merge(parts: Part[]): THREE.BufferGeometry {
  const pos: number[] = [], nor: number[] = [], col: number[] = [];
  for (const [g0, c] of parts) {
    const g = g0.index ? g0.toNonIndexed() : g0;
    const P = g.attributes.position.array as Float32Array, N = g.attributes.normal.array as Float32Array;
    for (let i = 0; i < P.length; i += 3) { pos.push(P[i], P[i + 1], P[i + 2]); nor.push(N[i], N[i + 1], N[i + 2]); col.push(...c); }
  }
  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  out.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  out.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  return out;
}
const POLE_GREEN: [number, number, number] = [0.1, 0.13, 0.1], RED: [number, number, number] = [0.42, 0.05, 0.04];
const MODELS: Record<string, () => THREE.BufferGeometry> = {
  callbox: () => merge([[cyl(0.07, 0.09, 1.3, 0, 0.65, 0), RED], [box(0.32, 0.42, 0.24, 0, 1.45, 0), RED], [cyl(0.08, 0.08, 0.14, 0, 1.74, 0), [0.7, 0.55, 0.3]]]),
  payphone: () => merge([[box(0.95, 2.2, 0.95, 0, 1.1, 0), [0.3, 0.31, 0.32]], [box(0.8, 1.5, 0.97, 0, 1.15, 0), [0.12, 0.14, 0.15]], [box(0.97, 0.22, 0.97, 0, 2.1, 0), [0.55, 0.5, 0.42]]]),
  hydrant: () => merge([[cyl(0.13, 0.15, 0.6, 0, 0.3, 0), [0.45, 0.45, 0.43]], [cyl(0.15, 0.13, 0.12, 0, 0.66, 0), RED], [cyl(0.06, 0.06, 0.4, 0, 0.38, 0), [0.4, 0.4, 0.38]]]),
  mailbox: () => merge([[box(0.5, 0.95, 0.45, 0, 0.62, 0), [0.07, 0.12, 0.3]], [cyl(0.25, 0.25, 0.45, 0, 1.1, 0, 10).rotateX(Math.PI / 2).translate(0, 0, 0), [0.07, 0.12, 0.3]], [box(0.06, 0.15, 0.06, 0.2, 0.07, 0.18), [0.05, 0.05, 0.05]], [box(0.06, 0.15, 0.06, -0.2, 0.07, -0.18), [0.05, 0.05, 0.05]]]),
  meter: () => merge([[cyl(0.035, 0.04, 1.15, 0, 0.58, 0, 6), [0.25, 0.25, 0.24]], [box(0.16, 0.26, 0.12, 0, 1.28, 0), [0.32, 0.32, 0.3]]]),
  newsstand: () => merge([[box(2.6, 2.2, 1.5, 0, 1.1, 0), [0.12, 0.18, 0.12]], [box(2.7, 0.12, 1.9, 0, 2.26, 0.15), [0.1, 0.14, 0.1]], [box(2.3, 0.9, 0.05, 0, 1.15, 0.76), [0.5, 0.42, 0.3]]]),
  trash: () => merge([[cyl(0.3, 0.26, 0.85, 0, 0.43, 0, 10), [0.12, 0.14, 0.11]]]),
  busstop: () => merge([[cyl(0.04, 0.04, 2.8, 0, 1.4, 0, 6), POLE_GREEN], [box(0.45, 0.6, 0.03, 0, 2.55, 0), [0.75, 0.72, 0.62]]]),
};

/** "West 42nd Street" -> "W 42 ST", "Avenue of the Americas" stays readable. */
function abbreviate(n: string): string {
  return n.toUpperCase().replace(/^WEST /, 'W ').replace(/^EAST /, 'E ').replace(/(\d+)(ST|ND|RD|TH)\b/, '$1')
    .replace(/ STREET$/, ' ST').replace(/ AVENUE$/, ' AV').replace(/^(\d+) AV$/, '$1 AV').replace(/ PLACE$/, ' PL');
}

export class StreetFurniture {
  readonly root = new THREE.Group();
  private data!: FurnitureData;
  private meshes = new Map<string, { mesh: THREE.InstancedMesh; pts: [number, number, number, number][] }>();
  /** items gameplay broke (propBroken: 'furn.<type>.<index in furniture.json items>'), not drawn */
  private broken = new Set<number>();
  private t = 0;
  private kitDraws: KitDraw[] = [];
  private kitTypes = new Set<string>();
  /** callbox item index → seconds left in the call (the globe flashes) */
  private calls = new Map<number, number>();
  private m = new THREE.Matrix4(); private q = new THREE.Quaternion(); private p = new THREE.Vector3(); private one = new THREE.Vector3(1, 1, 1); private up = new THREE.Vector3(0, 1, 0);

  constructor(private quality: QualitySettings) { this.root.name = 'streetFurniture'; }

  async load(url: string) {
    this.data = await (await fetch(url)).json();
    // after the furniture proper: gameplay's ids are places in that list. Drawn once the kits are in (useKits)
    // and what the wholesale trade stacks by its doors (tools/streets/shopWork.ts), and the signs at the sim's bus stops (busSigns.ts)
    const more = await Promise.all(['curbtrash.json', 'shopwork.json', 'busstops.json'].map((f) => fetch(url.replace('furniture.json', f)).then((r) => r.json()).catch((e) => { console.warn(f, e); return []; }))) as [string, number, number, number][][];
    for (const t of more) this.data.items.push(...t);
    const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.6, metalness: 0.2 });
    const byType = new Map<string, [number, number, number, number][]>();
    this.data.items.forEach(([type, x, z, yaw], i) => (byType.get(type) ?? byType.set(type, []).get(type)!).push([x, z, yaw, i]));
    for (const [type, pts] of byType) {
      const make = MODELS[type]; if (!make) continue;
      const mesh = new THREE.InstancedMesh(make(), mat, pts.length); mesh.count = 0; mesh.frustumCulled = false; mesh.castShadow = true; mesh.receiveShadow = true; mesh.name = type;
      this.meshes.set(type, { mesh, pts }); this.root.add(mesh);
    }
    this.buildSignals();
    // the blades use the UI's Helvetica-class face (type direction A); wait for it so the atlas never bakes a fallback
    await document.fonts.load('700 72px "T74 Heros"').catch(() => undefined);
    this.buildSigns();
  }

  /**
   * Exteriors request 7: the prop kits in place of the primitives. Up close everything of one material is one pooled draw, past that all
   * kinds together are at most two (streets/propPool.ts), and one plain caster throws every near piece's shadow. Drawn on their own: the
   * alarm boxes' globes, which flash one by one, and the BMT stairs (SLICE_SUBWAYS, joined as 'subway'), which are holes in the ground.
   * A kind keeps its primitive when one of its materials fails.
   */
  async useKits(mats: KitMaterials) {
    if (!this.data) return;
    const base = mats.lod, near = base === 2 ? [2] : [0, 1];
    setSubwayCut(true); // the pipeline cut the wells out of the ground (exteriors 7(b)): no stand-in plate over them
    SLICE_SUBWAYS.forEach(([x, z, yaw]) => this.data.items.push(['subway', x, z, yaw]));
    const byType = new Map<string, [number, number, number, number][]>();
    this.data.items.forEach(([type, x, z, yaw], i) => { if (PROP_BUILDERS[type]) (byType.get(type) ?? byType.set(type, []).get(type)!).push([x, z, yaw, i]); });
    const build = (type: string, lod: number, seed: number) => { const k = new Kit(); k.f = frame(0, 0, 0, 1, 0, 0, 1); PROP_BUILDERS[type](k, lod as 0 | 1 | 2, seed); return k.finish(); };
    const kits = new Map<string, KitArrays>(), keys = new Set<MatKey>(); let tris = 0;
    for (const type of byType.keys()) if (type !== 'subway') for (const lod of near[0] === 0 && MORE_STEPS.has(type) ? [...near, PLAIN_STEP] : near) for (const seed of SEEDS[type] ?? [0]) { const a = build(type, lod, seed); kits.set(`${type}.${lod}.${seed}`, a); for (const k of Object.keys(a) as MatKey[]) if (k !== 'globe') keys.add(k); }
    const got = new Map<MatKey, THREE.Material>(); await Promise.all([...keys].map((k) => mats.material(k).then((m) => got.set(k, m)).catch((e) => console.warn(`[furniture] material ${k}`, e))));
    const models = new Map<MatKey, Model[]>(), far: Model[] = [], cast: Model[] = [];
    for (const [type, pts] of byType) {
      if (type === 'subway') continue;
      const mine = [...kits].filter(([k]) => k.startsWith(type + '.')); if (mine.some(([, a]) => (Object.keys(a) as MatKey[]).some((k) => k !== 'globe' && !got.has(k)))) continue;
      for (const [name, a] of mine) this.nearParts.set(name, (Object.entries(a) as [MatKey, Model][]).filter(([k]) => k !== 'globe').map(([k, m]) => { const l = models.get(k) ?? models.set(k, []).get(k)!; l.push(m); return [k, l.length - 1]; }));
      tris += (Object.values(mine[0][1]) as Model[]).reduce((n, m) => n + m.index.length / 3, 0);
      const f = foldFar(type, build(type, 2, 0)).paint; if (f) { this.farOf.set(type, far.length); far.push(f); }
      if (type === 'payphone') { const row = foldFar(type, build(type, 2, 1)).paint; if (row) { this.farOf.set('payphone.1', far.length); far.push(row); } }
      // the shadow is the far step's: the outline is the same, and nobody counts a hydrant's bolts in its shadow. A wire basket throws its own
      if (type !== 'trash') for (const seed of SEEDS[type] ?? [0]) { const c = foldFar(type, build(type, 2, seed)).paint; if (c) { this.castOf.set(`${type}.${seed}`, cast.length); cast.push({ position: c.position, normal: c.normal, index: c.index }); } }
      const old = this.meshes.get(type); if (old) { old.mesh.removeFromParent(); old.mesh.geometry.dispose(); this.meshes.delete(type); }
      this.kitTypes.add(type); this.kitPts.set(type, pts);
    }
    for (const [key, l] of models) {
      const p = new NearPool(`furniture.${key}`, l, got.get(key)!, NEAR_CAP); p.mesh.receiveShadow = true; p.mesh.castShadow = key === 'wire'; this.pools.set(key, p); this.root.add(p.mesh);
    }
    if (cast.length) { this.caster = new NearPool('furniture.caster', cast, casterMaterial(THREE.DoubleSide), NEAR_CAP); this.caster.mesh.castShadow = true; this.caster.mesh.layers.set(SHADOW_ONLY_LAYER); this.root.add(this.caster.mesh); }
    if (far.length) { this.farSet = new FarSet('furniture.far', far, 3000); this.root.add(...this.farSet.meshes); }
    this.nearBase = base; this.nearClose = mats.close ?? KIT_CLOSE;
    this.placed = new PlacedPieces({ ...PROP_BUILDERS, ...WONDER_BUILDERS }, (k) => mats.material(k), base); this.root.add(this.placed.root);
    const sheds = new SiteSheds((k) => mats.material(k), base === 2); await sheds.load().then(() => { this.sheds = sheds; this.root.add(sheds.root); }).catch((e) => console.warn('[furniture] sidewalk sheds', e));
    if (this.kitTypes.has('callbox')) await this.addKit('callbox', byType.get('callbox')!, [[-1, 0, { globe: build('callbox', 1, 0).globe }]], mats).catch((e) => console.warn('[furniture] alarm globes', e));
    if (byType.has('subway')) await this.addKit('subway', byType.get('subway')!, (base === 2 ? [2] : base === 1 ? [1, 2] : [0, 1, 2]).map((l) => [l, 0, build('subway', l, 0)]), mats).catch((e) => console.warn('[furniture] kit subway', e));
    this.redo();
    return { types: [...this.kitTypes], draws: this.pools.size + 2 + this.kitDraws.length, tris };
  }
  /** a kind drawn on its own, one instanced mesh a step and material */
  private async addKit(type: string, pts: [number, number, number, number][], steps: [number, number, KitArrays][], mats: KitMaterials) {
    const n = pts.length, made: KitDraw[] = [];
    for (const [lod, seed, arrays] of steps) {
      const set: KitDraw[] = [];
      for (const [key, a] of Object.entries(arrays) as [MatKey, NonNullable<KitArrays[MatKey]>][]) {
        const g = new THREE.BufferGeometry();
        g.setAttribute('position', new THREE.BufferAttribute(a.position, 3)); g.setAttribute('normal', new THREE.BufferAttribute(a.normal, 3));
        g.setAttribute('uv', new THREE.BufferAttribute(a.uv, 2)); g.setAttribute('color', new THREE.BufferAttribute(a.color, 3));
        g.setIndex(new THREE.BufferAttribute(a.index, 1)); g.computeBoundingSphere();
        let flash: THREE.InstancedBufferAttribute | undefined, mat: THREE.Material;
        if (type === 'callbox') { flash = new THREE.InstancedBufferAttribute(new Float32Array(n).fill(1), 1); flash.setUsage(THREE.DynamicDrawUsage); mat = await mats.materialWith(key, instancedBufferAttribute(flash)); }
        else mat = await mats.material(key);
        const mesh = new THREE.InstancedMesh(g, mat, n); mesh.count = 0; mesh.visible = false; mesh.frustumCulled = false; mesh.receiveShadow = true; mesh.name = `${type}.${lod}.${seed}.${key}`;
        mesh.castShadow = !mat.transparent && !['glass', 'clearglass', 'globe', 'papers', 'propsigns', 'shadow'].includes(key);
        set.push({ type, lod, seed, mesh, flash, reach: DOWN_THE_STAIRS.includes(key) ? 60 : undefined });
      }
      // one shadow caster a step in place of one per material (render/shadowCaster); it shares the draws' matrices
      const lead = set.find((d) => d.reach === undefined) ?? set[0]; if (!lead) continue;
      lead.casters = mergeCasters(set.map((d) => d.mesh), (full, m) => { const c = new THREE.InstancedMesh(full, m, n); c.instanceMatrix = lead.mesh.instanceMatrix; c.count = 0; c.visible = false; c.frustumCulled = false; c.name = `${type}.${lod}.${seed}.caster`; return c; });
      made.push(...set);
    }
    for (const d of made) this.root.add(d.mesh, ...(d.casters ?? [])); this.kitDraws.push(...made); this.kitTypes.add(type); this.kitPts.set(type, pts);
  }
  private pools = new Map<MatKey, NearPool>();
  private caster: NearPool | null = null;
  private farSet: FarSet | null = null;
  private nearBase: 0 | 1 | 2 = 0;
  private nearClose = KIT_CLOSE;
  /** `type.step.seed` → its materials and which model in each one's pool */
  private nearParts = new Map<string, [MatKey, number][]>();
  private farOf = new Map<string, number>(); private castOf = new Map<string, number>();
  /** where the camera stood when the lists were made */
  private stood = new THREE.Vector3(Infinity, 0, 0);
  private redo() { this.t = 0; this.stood.x = Infinity; }
  private kitPts = new Map<string, [number, number, number, number][]>();
  /** Puts one piece of every draw in `g` for the warm pass, so that its program is made; returns what takes them out again */
  warm(g: THREE.Object3D): () => void {
    const ms: (THREE.InstancedMesh | THREE.BatchedMesh | THREE.Mesh)[] = [], add = (c: (typeof ms)[number], of: THREE.Object3D) => { c.castShadow = of.castShadow; c.receiveShadow = of.receiveShadow; c.layers.mask = of.layers.mask; c.frustumCulled = false; g.add(c); ms.push(c); };
    for (const m of this.kitDraws.flatMap((d) => [d.mesh, ...(d.casters ?? [])])) { const c = new THREE.InstancedMesh(m.geometry, m.material, 1); c.setMatrixAt(0, new THREE.Matrix4()); add(c, m); }
    for (const p of [...this.pools.values(), ...(this.caster ? [this.caster] : [])]) add(p.one(), p.mesh);
    for (const m of this.sheds?.meshes ?? []) add(new THREE.Mesh(m.geometry, m.material), m);
    for (const m of this.farSet?.meshes ?? []) { const c = new THREE.Mesh(m.geometry.clone(), m.material); (c.geometry as THREE.InstancedBufferGeometry).instanceCount = 1; add(c, m); }
    return () => { for (const c of ms) { c.removeFromParent(); if ('dispose' in c) c.dispose(); } };
  }
  /** Gameplay witness {kind:'calling', via:'callbox', id:'furn.callbox.<i>', duration}: the box's globe flashes. */
  callboxCall(id: string, seconds: number) {
    const m = /^furn\.callbox\.(\d+)$/.exec(id); if (!m) return false;
    this.calls.set(+m[1], Math.max(0.5, seconds)); return true;
  }

  /** Gameplay's breakable props: hide (or restore) one item by its gameplay id 'furn.<type>.<index>'. */
  setBroken(id: string, broken = true) {
    const m = /^furn\.[a-z_]+\.(\d+)$/.exec(id); if (!m) return false;
    const i = +m[1]; if (broken) this.broken.add(i); else this.broken.delete(i);
    this.redo();
    return true;
  }

  /** Sidewalk footprints for the sim's pedestrians to step around (Simulation.setObstacles). Hydrants are the sim's own (asked for by who else needs them). */
  obstacles(includeSignals = true, includeHydrants = false): { x: number; z: number; r: number }[] {
    const R: Record<string, number> = { callbox: 0.25, payphone: 0.7, mailbox: 0.4, meter: 0.15, newsstand: 1.5, trash: 0.35, busstop: 0.15, ...TRASH, ...(includeHydrants ? { hydrant: 0.22 } : {}) };
    const out: { x: number; z: number; r: number }[] = [];
    // a newsstand is 2.7 m by 1.9: two circles along it, not one of its length, which shut the sidewalk beside it
    for (const [type, x, z, yaw] of this.data?.items ?? []) if (type === 'newsstand') for (const d of [-0.55, 0.55]) out.push({ x: x + Math.cos(yaw) * d, z: z - Math.sin(yaw) * d, r: 1 });
      else if (type === 'payphone' && isStalls(x, z)) for (const d of [-1, 0, 1]) out.push({ x: x + Math.cos(yaw) * d * (STALLS_HALF - 0.4), z: z - Math.sin(yaw) * d * (STALLS_HALF - 0.4), r: 0.5 });
      else if (type === 'produce') { if (includeSignals || !this.away(type)) for (const d of [-0.5, 0.5]) out.push({ x: x + Math.cos(yaw) * d, z: z - Math.sin(yaw) * d, r: R[type] }); }
      else if (R[type] && (includeSignals || !this.away(type))) /* the ground's dressing asks once, for everything that will ever stand there */ out.push({ x, z, r: R[type] });
    if (includeSignals) for (const s of this.data?.signals ?? []) out.push({ x: s[0], z: s[1], r: 0.2 });
    // the 23rd St BMT entrances (exteriors SLICE_SUBWAYS, 1.7 × 4.6 m railed wells): five circles r 1.0 along each, every corner of the rect inside one (sim saw corner clips with three)
    out.push(...shedObstacles());
    for (const [x, z, yaw] of SLICE_SUBWAYS) for (const d of [-1.84, -0.92, 0, 0.92, 1.84]) out.push({ x: x + Math.sin(yaw) * d, z: z + Math.cos(yaw) * d, r: 1.0 });
    return out;
  }

  /** the heavy goods by the shop doors, as posts for the physics */
  solids() { return [...workPosts(this.data?.items ?? [], (x, z) => heightAt(x, z) + CURB_HEIGHT), ...shedSolids()]; }

  /** what leaves its mark on the sidewalk: hydrants run rust, bus stops collect gum */
  marks(): Mark[] { return (this.data?.items ?? []).flatMap(([type, x, z]) => (type === 'hydrant' || type === 'busstop' || type === 'bags' || type === 'trashcan' ? [{ x, z, kind: type as Mark['kind'] }] : [])); }

  /** where the name-sign poles stand */
  signPosts(): { x: number; z: number }[] { return (this.data?.signs ?? []).map(([x, z]) => ({ x, z })); }

  /** The OSM-placed poles (clock-driven lenses): hidden once the sim's SignalHeads take over. */
  readonly signalGroup = new THREE.Group();
  private buildSignals() {
    this.signalGroup.name = 'osmSignals'; this.root.add(this.signalGroup);
    const S = this.data.signals; const n = S.length;
    // pole + mast stub + two head bodies (axis A faces yaw, axis B faces yaw+90)
    const pole = merge([[cyl(0.08, 0.11, 4.2, 0, 2.1, 0), POLE_GREEN], [box(0.32, 0.95, 0.28, 0, 3.6, -0.22), [0.15, 0.17, 0.1]], [box(0.28, 0.95, 0.32, -0.22, 3.6, 0), [0.15, 0.17, 0.1]]]);
    const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.6, metalness: 0.3 });
    const poles = new THREE.InstancedMesh(pole, mat, n); poles.name = 'signalPoles';
    // lenses: 6 per pole (3 per head), each instanced mesh is one colour; per-instance phase offset
    const phase = new THREE.InstancedBufferAttribute(new Float32Array(n), 1);
    S.forEach(([x, z, yaw], i) => { phase.setX(i, ((x * 0.37 + z * 0.11) % 60 + 60) % 60); this.q.setFromAxisAngle(this.up, yaw); this.p.set(x, heightAt(x, z) + CURB_HEIGHT, z); this.m.compose(this.p, this.q, this.one); poles.setMatrixAt(i, this.m); });
    poles.instanceMatrix.needsUpdate = true; poles.computeBoundingSphere(); this.signalGroup.add(poles);
    const lens = (colour: THREE.Color, y: number, which: 0 | 1 | 2) => {
      const geo = merge([[new THREE.CircleGeometry(0.1, 10).rotateY(Math.PI).translate(0, y, -0.37), [1, 1, 1]], [new THREE.CircleGeometry(0.1, 10).rotateY(-Math.PI / 2).translate(-0.37, y, 0), [1, 1, 1]]]); // discs face out of each head
      // the second disc belongs to axis B (per-vertex flag)
      const axis = new Float32Array(geo.attributes.position.count); axis.fill(0, 0, axis.length / 2); axis.fill(1, axis.length / 2);
      geo.setAttribute('axisB', new THREE.Float32BufferAttribute(axis, 1));
      geo.setAttribute('phase', phase);
      const m = new THREE.MeshBasicNodeMaterial();
      const t = fract(furnitureUniforms.time.add(attribute('phase', 'float')).div(60)).mul(60); // 0..60 s
      const tb = fract(t.add(30).div(60)).mul(60); // axis B runs half a cycle later
      const tt = select(attribute('axisB', 'float').greaterThan(0.5), tb, t);
      const green = step(tt, 27), amber = step(27, tt).mul(step(tt, 30)), red = step(30, tt);
      const lit = which === 0 ? red : which === 1 ? amber : green;
      m.colorNode = vec3(colour.r, colour.g, colour.b).mul(lit.mul(2.6).add(0.06));
      const im = new THREE.InstancedMesh(geo, m, n);
      S.forEach((_s, i) => { poles.getMatrixAt(i, this.m); im.setMatrixAt(i, this.m); });
      im.instanceMatrix.needsUpdate = true; im.computeBoundingSphere(); this.signalGroup.add(im);
    };
    lens(new THREE.Color(1, 0.12, 0.05), 3.9, 0); lens(new THREE.Color(1, 0.6, 0.05), 3.6, 1); lens(new THREE.Color(0.25, 1, 0.55), 3.3, 2);
  }

  private signPoles: PoleSet | null = null;
  private buildSigns() {
    const S = this.data.signs; if (!S.length) return;
    // atlas of unique names, black on yellow
    const names = [...new Set(S.flatMap((s) => [s[3], s[4]]).map(abbreviate))];
    const cols = 4, cw = 512, ch = 112, rows = Math.ceil(names.length / cols);
    const cv = document.createElement('canvas'); cv.width = cols * cw; cv.height = Math.max(1, rows) * ch;
    const g = cv.getContext('2d')!;
    g.fillStyle = '#e3b72a'; g.fillRect(0, 0, cv.width, cv.height);
    g.fillStyle = '#111'; g.textAlign = 'center'; g.textBaseline = 'middle';
    names.forEach((nm, i) => {
      const cx = (i % cols) * cw, cy = Math.floor(i / cols) * ch;
      g.strokeStyle = '#111'; g.lineWidth = 6; g.strokeRect(cx + 6, cy + 6, cw - 12, ch - 12);
      let size = 72; g.font = `700 ${size}px "T74 Heros", Helvetica, Arial, sans-serif`;
      while (g.measureText(nm).width > cw - 40 && size > 30) { size -= 4; g.font = `700 ${size}px "T74 Heros", Helvetica, Arial, sans-serif`; }
      g.fillText(nm, cx + cw / 2, cy + ch / 2 + 2);
    });
    // two colours only, so one channel holds how yellow a texel is, in linear light (a quarter of RGBA's 22 MB; mips and
    // filtering average light as the sRGB atlas did). Rows are flipped bottom-up to match a flipped canvas.
    const W = cv.width, H = cv.height, r8 = twoColourMask(g.getImageData(0, 0, W, H).data, W, H, 0x11, 0xe3);
    const tex = new THREE.DataTexture(r8, W, H, THREE.RedFormat, THREE.UnsignedByteType); tex.name = 'streetSigns:names'; tex.anisotropy = 4;
    tex.generateMipmaps = true; tex.minFilter = THREE.LinearMipmapLinearFilter; tex.magFilter = THREE.LinearFilter; tex.needsUpdate = true;
    const index = new Map(names.map((n, i) => [n, i]));
    // the poles (streets/poleKit, three distance steps)
    this.signPoles = new PoleSet('signPoles', buildSignPole(), poleMatrices(S.map(([x, z, yaw]) => ({ x, y: heightAt(x, z) + CURB_HEIGHT, z, yaw }))), 250);
    // blades: one double-sided quad per name, uv offset per instance into the atlas
    const blade = new THREE.PlaneGeometry(BLADE_W, BLADE_H);
    const n2 = S.length * 2; const off = new THREE.InstancedBufferAttribute(new Float32Array(n2 * 2), 2);
    blade.setAttribute('cell', off);
    const bm = new THREE.MeshStandardNodeMaterial({ side: THREE.DoubleSide, roughness: 0.5 });
    const cell = attribute('cell', 'vec2');
    // the back face of a double-sided quad samples u mirrored: flip it there so a blade reads right from both sides
    // (oversight, Herald board: "TS ɛ W")
    const bu = vec2(select(frontFacing, uv().x, float(1).sub(uv().x)), uv().y);
    const ink = new THREE.Color('#111'), sheet = new THREE.Color('#e3b72a');
    bm.colorNode = mix(vec3(ink.r, ink.g, ink.b), vec3(sheet.r, sheet.g, sheet.b), texture(tex, bu.div(vec2(cols, Math.max(1, rows))).add(cell)).r);
    const blades = new THREE.InstancedMesh(blade, bm, n2);
    S.forEach(([x, z, yaw, a, b], i) => {
      const y = heightAt(x, z) + CURB_HEIGHT;
      [[a, BLADE_Y[0], yaw], [b, BLADE_Y[1], yaw + Math.PI / 2]].forEach(([nm, h, ry], k) => {
        const id = index.get(abbreviate(nm as string)) ?? 0, j = i * 2 + k;
        off.setXY(j, (id % cols) / cols, (rows - 1 - Math.floor(id / cols)) / Math.max(1, rows));
        this.q.setFromAxisAngle(this.up, (ry as number) + Math.PI / 2);
        this.p.set(x, y + (h as number), z); this.m.compose(this.p, this.q, this.one); blades.setMatrixAt(j, this.m);
      });
    });
    blades.instanceMatrix.needsUpdate = true; blades.computeBoundingSphere(); blades.name = 'signBlades';
    this.root.add(this.signPoles.root, blades);
    void float;
  }

  /** W 28th's flower market is out from 4:00 to 9:30, Ninth Avenue's fruit stand by day; true when either changed, so that main.ts tells the walkers */
  private market = false;
  private stall = false;
  private away(type: string): boolean { return (!!FLOWERS[type] && !this.market) || (!!PRODUCE[type] && !this.stall); }
  setTime(minutes: number): boolean { const open = marketOpen(minutes), stall = stallOpen(minutes); if (open === this.market && stall === this.stall) return false; this.market = open; this.stall = stall; this.redo(); return true; }

  update(dt: number, cam: THREE.Vector3) {
    furnitureUniforms.time.value += dt;
    this.flashTick(dt);
    this.signPoles?.update(cam, dt); this.sheds?.update(cam);
    if ((this.t -= dt) > 0 || !this.data) return;
    this.t = 0.5;
    if (Math.abs(cam.x - this.stood.x) < 1 && Math.abs(cam.z - this.stood.z) < 1) return; // the lists still hold
    this.stood.copy(cam);
    const reach = this.quality.name === 'low' ? 140 : this.quality.name === 'medium' ? 240 : 380, R = reach;
    for (const { mesh, pts } of this.meshes.values()) {
      let n = 0;
      for (const [x, z, yaw, i] of pts) {
        if (this.broken.has(i)) continue;
        if (Math.abs(x - cam.x) > R || Math.abs(z - cam.z) > R) continue;
        this.q.setFromAxisAngle(this.up, yaw); this.p.set(x, heightAt(x, z) + CURB_HEIGHT, z); this.m.compose(this.p, this.q, this.one); mesh.setMatrixAt(n++, this.m);
      }
      mesh.count = n; mesh.instanceMatrix.needsUpdate = true;
    }
    this.fill(cam, reach);
    for (const d of this.kitDraws) {
      const pts = this.kitPts.get(d.type)!, R = Math.min(d.reach ?? reach, reach), mesh = d.mesh, base = this.nearBase, only = base === 2;
      let n = 0;
      for (const [x, z, yaw, i] of pts) {
        if (this.broken.has(i)) continue;
        const dx = x - cam.x, dz = z - cam.z;
        if (Math.abs(dx) > R || Math.abs(dz) > R) continue;
        const d2 = dx * dx + dz * dz; // the band this instance is in, as a kit LOD
        if (!only && d.lod >= 0 && (d2 < KIT_NEAR * KIT_NEAR ? base : base === 0 && d2 < KIT_MID * KIT_MID ? 1 : 2) !== d.lod) continue;
        this.q.setFromAxisAngle(this.up, yaw); this.p.set(x, heightAt(x, z) + CURB_HEIGHT, z); this.m.compose(this.p, this.q, this.one); mesh.setMatrixAt(n, this.m);
        if (d.flash) d.flash.setX(n, 1);
        this.kitSlot.set(d, this.kitSlot.get(d) ?? []); (this.kitSlot.get(d)!)[n] = i;
        n++;
      }
      mesh.count = n; mesh.visible = n > 0; mesh.instanceMatrix.needsUpdate = true;
      for (const c of d.casters ?? []) { c.count = n; c.visible = n > 0; }
      if (d.flash) d.flash.needsUpdate = true;
    }
  }
  private placed: PlacedPieces | null = null;
  private sheds: SiteSheds | null = null;
  /** For scenes: puts a piece on the sidewalk (any of the furniture's kinds, or crackedpot, dominoes, iceblock, hydrantopen, paperbundle) and answers with the function that takes it away.
   *  Does nothing before the kits are in. Walkers know nothing of it: the sim keeps its own list. */
  place(name: string, x: number, z: number, yaw = 0, seed = 0): () => void { return this.placed?.place(name, x, z, yaw, seed) ?? (() => undefined); }
  private kitSlot = new Map<KitDraw, number[]>();
  /** the pooled kinds: near pieces in their steps, everything else (and what no longer fits) in the far set */
  private fill(cam: THREE.Vector3, reach: number) {
    if (!this.farSet) return;
    const base = this.nearBase, mid = base === 0 ? KIT_MID : KIT_NEAR, close = base === 0 ? KIT_NEAR : this.nearClose, shade = KIT_MID, pools = [...this.pools.values()], at = { x: 0, y: 0, z: 0, yaw: 0, rx: 0, rz: 0 };
    for (const p of pools) p.begin(); this.caster?.begin(); this.farSet.begin();
    for (const [type, pts] of this.kitPts) {
      const far = this.farOf.get(type); if (far === undefined || this.away(type)) continue; const R = type in TRASH ? Math.min(TRASH_R, reach) : reach;
      for (const [x, z, yaw, i] of pts) {
        const dx = x - cam.x, dz = z - cam.z; if (Math.abs(dx) > R || Math.abs(dz) > R || this.broken.has(i)) continue;
        const d2 = dx * dx + dz * dz, seed = type === 'payphone' ? (isStalls(x, z) ? 1 : 0) : seedOf(type, i); at.x = x; at.y = heightAt(x, z) + CURB_HEIGHT; at.z = z; at.yaw = yaw;
        const lies = SLOPED.has(type) && d2 < mid * mid; at.rx = lies ? (heightAt(x + 0.7, z) - heightAt(x - 0.7, z)) / 1.4 : 0; at.rz = lies ? (heightAt(x, z + 0.7) - heightAt(x, z - 0.7)) / 1.4 : 0;
        if (d2 < shade * shade) { const c = this.castOf.get(`${type}.${seed}`); if (c !== undefined) this.caster?.put(c, i, at); }
        if (d2 < mid * mid) { const parts = this.nearParts.get(`${type}.${base === 2 ? 2 : MORE_STEPS.has(type) ? (d2 < Math.min(close, PLAIN_FROM) ** 2 ? 0 : d2 < Math.min(close, HEAP_FROM) ** 2 ? PLAIN_STEP : 1) : d2 < close * close ? 0 : 1}.${seed}`)!; if (parts.every(([k]) => !this.pools.get(k)!.full)) { for (const [k, m] of parts) this.pools.get(k)!.put(m, i, at); continue; } }
        this.farSet.put(seed && type === 'payphone' ? this.farOf.get('payphone.1') ?? far : far, at);
      }
    }
    for (const p of pools) p.end(); this.caster?.end(); this.farSet.end();
  }
  /** Per frame while a call box is in use: its globe blinks (about 1.5 Hz, bright/dim); steady 1 otherwise. */
  private flashTick(dt: number) {
    if (!this.calls.size) return;
    const blink = (furnitureUniforms.time.value * 1.5) % 1 < 0.5 ? 3 : 0.25;
    for (const [i, left] of this.calls) { if (left - dt <= 0) this.calls.delete(i); else this.calls.set(i, left - dt); } // an ended call writes 1 below
    for (const d of this.kitDraws) {
      if (!d.flash) continue;
      const slots = this.kitSlot.get(d) ?? [];
      for (let n = 0; n < d.mesh.count; n++) d.flash.setX(n, this.calls.has(slots[n]) ? blink : 1);
      d.flash.needsUpdate = true;
    }
  }
}
