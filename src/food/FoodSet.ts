/**
 * The food of one place in one draw. Dishes near the eye are drawn in full, the rest in smaller steps; beyond FAR nothing is drawn.
 * The light table is read again a few times a second (lamps, time of day), never per frame.
 */
import * as THREE from 'three/webgpu';
import { type DishLight, shapeLight, sideLight } from './light';
import { type Dish, type Merged, type Placed, mergeDishes, readDish } from './dish';
import { LIGHT_ROWS, foodMaterial, foodUniforms, glassMaterial, steamMaterial, lightTable, shadowMaterial } from './material';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

/** full within, middle within, small within (m) */
export const STEPS_HIGH = [1.6, 4.5, 15], STEPS_LOW = [0, 1.6, 6];
/** triangles a set may spend: the nearest dishes get their full step while it lasts */
export const BUDGET = 24000;
/** from the eye to the nearest part of a dish, not its middle: a big plate in front of you is nearer than the cup behind it */
export const reachOf = (p: Placed, d: Pick<Dish, 'min' | 'max'>, x: number, y: number, z: number) => Math.max(0.05, Math.hypot(p.x - x, p.y - y, p.z - z) - Math.min(d.max[0] - d.min[0], d.max[2] - d.min[2]) / 2);
/** the step of each dish for the eye's distances; a little slack stops flicker at the borders. `tris[i]` = its triangles at each step */
export function chooseSteps(dist: readonly number[], was: readonly number[], bands: readonly number[], tris: readonly (readonly number[])[], budget = BUDGET): number[] {
  const out: number[] = dist.map((d, i) => { const k = (q: number) => bands[q] * (was[i] >= 0 && was[i] <= q ? 1.12 : 1); return d < k(0) ? 0 : d < k(1) ? 1 : d < k(2) ? 2 : -1; }), at = (i: number, s: number) => (s < 0 ? 0 : tris[i][Math.min(s, tris[i].length - 1)]);
  let left = budget - out.reduce((n, s, i) => n + at(i, s), 0) + out.reduce((n, s, i) => n + (s === 0 ? at(i, 0) - at(i, 1) : 0), 0);   // as if every near dish were at its middle step
  const near = out.map((s, i) => (s === 0 ? i : -1)).filter((i) => i >= 0).sort((p, q) => dist[p] * (was[p] === 0 ? 0.85 : 1) - dist[q] * (was[q] === 0 ? 0.85 : 1));
  for (const i of near) { const more = at(i, 0) - at(i, 1); if (more <= left) left -= more; else out[i] = 1; }
  let over = -(budget - out.reduce((n, s, i) => n + at(i, s), 0)); for (const i of out.map((s, k) => (s === 1 ? k : -1)).filter((k) => k >= 0).sort((p, q) => dist[q] - dist[p])) { if (over <= 0) break; over -= at(i, 1) - at(i, 2); out[i] = 2; }   // a long shop window: the far trays give way
  return out;
}

const dishes = new Map<string, Promise<Dish>>(), sheets = new Map<string, { t: Promise<THREE.Texture>; users: number }>();
const base = () => `${(import.meta as { env?: { BASE_URL?: string } }).env?.BASE_URL ?? '/'}food/`;
const get = async (u: string) => { const r = await fetch(u); if (!r.ok) throw new Error(`food: ${u} ${r.status}`); return r; };
const loadDish = (n: string) => { let p = dishes.get(n); if (!p) { p = get(`${base()}${n}.bin`).then((r) => r.arrayBuffer()).then(readDish); p.catch(() => dishes.delete(n)); dishes.set(n, p); } return p; };
function loadSheet(n: string, low: boolean) {
  const key = `${n}${low ? '_low' : ''}`; let e = sheets.get(key);
  if (!e) { e = { users: 0, t: get(`${base()}${key}.webp`).then((r) => r.blob()).then((b) => createImageBitmap(b)).then((bm) => { const t = new THREE.Texture(bm); t.flipY = false; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = low ? 1 : 8; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.needsUpdate = true; return t; }) }; e.t.catch(() => sheets.delete(key)); sheets.set(key, e); }
  e.users++; return { key, t: e.t };
}
function dropSheet(key: string) { const e = sheets.get(key); if (e && --e.users <= 0) { sheets.delete(key); void e.t.then((t) => t.dispose(), () => undefined); } }

/** clear glasses: radius at the foot and the rim, height, and where the wall above the foot begins (tools/food/more.py) */
const GLASSES: Record<string, readonly [number, number, number, number, number?]> = { cake_stand: [0.128, 0.128, 0.180, 0.0985, 0.034], highball: [0.0275, 0.0315, 0.138, 0.01], beer_short: [0.0265, 0.0335, 0.098, 0.01] };
/** what steams: where the steam leaves the dish (its own frame), how wide, how high it is seen (m) */
const HOT: Record<string, readonly [number, number, number, number, number]> = { coffee: [0, 0.072, 0, 0.046, 0.125], cup_held: [0, 0.018, 0.05, 0.046, 0.115], beef_soup: [0.048, 0.058, -0.006, 0.075, 0.17], coffee_paper: [0, 0.076, 0, 0.042, 0.12], steam_meats: [0, 0.10, 0, 0.30, 0.30], well_franks: [0, 0.02, 0, 0.13, 0.20] };
export class FoodSet {
  readonly object = new THREE.Group();
  private mesh: THREE.Mesh | null = null; private shade: THREE.Mesh | null = null; private steps: number[]; private table = lightTable(); private dish: Dish[] = []; private sheet = ''; private gone = false; private lightAge = 1; private eye = new THREE.Vector3(); private tmp = new THREE.Vector3();
  ready: Promise<void>;
  /** `light` answers for a point in this set's own frame, in that frame's directions */
  constructor(readonly placed: readonly Placed[], private light: (x: number, y: number, z: number) => DishLight | null, private o: { low?: boolean; /** triangles for the whole set, BUDGET if not said */ budget?: number; /** in a hand: no shade on a table */ held?: boolean; /** under the sky: the sun stays where the street's shadows say it is */ outdoors?: boolean } = {}) {
    if (placed.length > LIGHT_ROWS) throw new Error('food: too many dishes in one set'); this.object.name = 'food'; this.steps = placed.map(() => -1); this.ready = this.load();
  }
  private async load() {
    const got = await Promise.all(this.placed.map((p) => loadDish(p.dish))); if (this.gone || !got.length) return;
    const main = got.find((d) => d.sheet !== '*') ?? got[0]; if (got.some((d) => d.sheet !== '*' && d.sheet !== main.sheet)) throw new Error('food: one sheet per set');   // '*': place settings, in the same corner of every sheet
    const s = loadSheet(main.sheet === '*' ? 'counter' : main.sheet, !!this.o.low); this.sheet = s.key; const tex = await s.t; if (this.gone) return;
    this.dish = got; this.mesh = new THREE.Mesh(new THREE.BufferGeometry(), foodMaterial(tex, this.table, this.o)); this.mesh.name = 'food'; this.mesh.visible = false; this.mesh.matrixAutoUpdate = false; this.object.add(this.mesh, this.shade = shadows(this.placed, got)); this.shade.visible = false; this.walls(); this.steamOf(); this.readLight();
  }
  /** where the eaters of this table sit, seen from the plates: near zero when they sit all round; in a hand there is none */
  private get eater(): [number, number] { const n = this.o.held || this.o.outdoors ? 0 : 1 / Math.max(1, this.placed.length); return [this.placed.reduce((q, p) => q + Math.sin(p.yaw) * n, 0), this.placed.reduce((q, p) => q + Math.cos(p.yaw) * n, 0)]; }
  private readLight() {
    const d = this.table.image.data as Float32Array; let ok = false;
    this.placed.forEach((p, i) => { const l = this.light(p.x, p.y + 0.12, p.z); if (!l) return; ok = true; if (i === 0) this.card.value.setRGB(l.fillUp[0] * 0.7 + l.key[0], l.fillUp[1] * 0.7 + l.key[1], l.fillUp[2] * 0.7 + l.key[2]); const q = sideLight(shapeLight(l), this.eater), w = this.tmp.set(q.dir[0], q.dir[1], q.dir[2]).transformDirection(this.object.matrixWorld); [q.fillUp, q.fillDown, q.key, [w.x, w.y, w.z]].forEach((c, k) => d.set([c[0], c[1], c[2], 1], (i * 4 + k) * 4)); }); if (ok) { this.table.needsUpdate = true; this.leanShade(d); }
  }
  /** the shade on the table leans away from the light, by the height of what throws it */
  private leanShade(d: Float32Array) {
    const at = this.shade?.geometry.getAttribute('position') as THREE.BufferAttribute | undefined; if (!at) return; this.shadeAt ??= Float32Array.from(at.array); const v = this.tmp; let k = 0;
    this.placed.forEach((p, i) => { const o = (i * 4 + 3) * 4, D = this.dish[i], long = isTall(D); v.set(d[o], d[o + 1], d[o + 2]).transformDirection(this.worldBack.copy(this.object.matrixWorld).invert()); const up = Math.max(0.4, v.y), c = Math.cos(p.yaw), k0 = Math.sin(p.yaw);
      // the whole shade shifts by the height of its rim; its far side runs on by the height of the dish (a slant, so the soft edge stays even)
      for (const [mx, mz, hx, hz, own] of D.feet) { const high = own ?? D.max[1] /* a low thing beside a tall one */, h = Math.min(0.022, high * 0.4), m = h / up, far = long ? 0 : Math.max(0, Math.min(0.16, high) * 0.85 - h) / up, X = p.x + mx * c + mz * k0, Z = p.z - mx * k0 + mz * c, R = 1.27 * Math.min(hx, hz) + Math.max(hx, hz) - Math.min(hx, hz), pull = 0.25 * Math.min(hx, hz); for (let q = 0; q < 4; q++, k++) { const x = this.shadeAt![k * 3], z = this.shadeAt![k * 3 + 2], hz = Math.max(0.2, Math.hypot(v.x, v.z)), side = ((x - X) * v.x + (z - Z) * v.z) / (R * hz), t = far * Math.max(0, 0.5 - 0.5 * side) + pull / hz * Math.max(0, 0.5 + 0.5 * side);   /* its lit side is drawn in under the rim */ at.setXYZ(k, x - v.x * (m + t), this.shadeAt![k * 3 + 1], z - v.z * (m + t)); } k += 4; }
      if (long) { const hz = Math.max(0.05, Math.hypot(v.x, v.z)), ax = -v.x / hz, az = -v.z / hz, L = Math.min(0.24, D.max[1] * hz / up), w = Math.min(D.max[0] - D.min[0], D.max[2] - D.min[2]) * 0.68; for (const [a, b] of LONG) at.setXYZ(k++, p.x + ax * L * b - az * w * a * (0.72 + 0.5 * b), p.y + 0.0006, p.z + az * L * b + ax * w * a * (0.72 + 0.5 * b)); } }); at.needsUpdate = true;
  }
  private shadeAt: Float32Array | null = null; private worldBack = new THREE.Matrix4();
  /** steam over what is hot: three upright veils a dish, turned to the eye by the material, one mesh for the set */
  private steamOf() {
    const at: number[] = [], uv: number[] = [], ix: number[] = []; this.placed.forEach((p, i) => { const g = HOT[p.dish]; if (!g) return; const [hx, y, hz, r, h] = g, c = Math.cos(p.yaw), k = Math.sin(p.yaw), X = p.x + hx * c + hz * k, Z = p.z - hx * k + hz * c;
      for (let q = 0; q < (this.o.low ? 1 : 3); q++) { const o = at.length / 3, wide = r > 0.06 && !this.o.low, ox = wide ? r * 0.42 * Math.cos(q * 2.1 + 0.6) : 0, oz = wide ? r * 0.42 * Math.sin(q * 2.1 + 0.6) : 0;   /* over a wide surface it rises in three places */ for (const [a, b] of [[-1, 0], [1, 0], [1, 1], [-1, 1]]) { at.push(X + ox, p.y + y, Z + oz); uv.push(a, b, r * (0.9 + 0.25 * q) * (wide ? 0.62 : 1), h * (1 - 0.13 * q)); } ix.push(o, o + 1, o + 2, o, o + 2, o + 3); } void i; });
    if (!ix.length) return; const g = new THREE.BufferGeometry(), n = at.length / 3; g.setAttribute('position', new THREE.Float32BufferAttribute(at, 3)); g.setAttribute('veil', new THREE.Float32BufferAttribute(uv, 4)); g.setAttribute('seed', new THREE.Float32BufferAttribute(Array.from({ length: n }, (_, j) => ((j >> 2) * 2.399) % 6.283), 1)); g.setIndex(ix); g.computeBoundingSphere(); g.boundingSphere!.radius += 0.3;
    this.steam = new THREE.Mesh(g, steamMaterial(this.card)); this.steam.name = 'food_steam'; this.steam.renderOrder = 4; this.steam.matrixAutoUpdate = false; this.steam.visible = false; this.object.add(this.steam);
  }
  private steam: THREE.Mesh | null = null; /** all sets share the material's clock: the one that runs ahead sets it */ private steamT = foodUniforms.steam.value;
  /** clear walls of the bar glasses, one mesh for the set */
  private walls() {
    const parts = this.placed.flatMap((p) => { const g = GLASSES[p.dish]; if (!g) return []; const [r0, r1, h, from, dome] = g, r = r0 + (r1 - r0) * from / h, sg = this.o.low ? 12 : 32, n = this.o.low ? 3 : 8;
      const c = dome ? new THREE.LatheGeometry([new THREE.Vector2(r, from), ...Array.from({ length: n + 1 }, (_, i) => { const a = i / n * Math.PI / 2; return new THREE.Vector2(0.009 + (r1 - 0.009) * Math.cos(a) ** 0.7, h + dome * Math.sin(a)); })], sg) : new THREE.CylinderGeometry(r1, r, h - from, sg, 1, true).translate(0, from + (h - from) / 2, 0); c.translate(p.x, p.y, p.z); return [c]; }); if (!parts.length) return;
    this.glass = new THREE.Mesh(mergeGeometries(parts), glassMaterial(this.card)); this.glass.name = 'food_glass'; this.glass.renderOrder = 3; this.glass.matrixAutoUpdate = false; this.glass.visible = false; this.object.add(this.glass); parts.forEach((c) => c.dispose());
  }
  private glass: THREE.Mesh | null = null; private card = { value: new THREE.Color() };
  /** once per frame; `eye` in world space. Rebuilds the one mesh only when a dish changes step. */
  /** triangles with every dish at its middle step */
  get middle() { return this.dish.reduce((n, d) => n + d.steps[1].index.length / 3, 0); }
  /** triangles it may draw from now on */
  set budget(n: number) { this.o = { ...this.o, budget: n }; }
  update(dt: number, eye: THREE.Vector3) {
    if (!this.mesh) return; if (this.steam) foodUniforms.steam.value = Math.max(foodUniforms.steam.value, this.steamT += dt); if ((this.lightAge += dt) > 0.3) { this.lightAge = 0; this.readLight(); }
    this.object.worldToLocal(this.eye.copy(eye)); const e = this.eye, want = chooseSteps(this.placed.map((p, i) => reachOf(p, this.dish[i], e.x, e.y, e.z)), this.steps, this.o.low ? STEPS_LOW : STEPS_HIGH, this.dish.map((d) => d.steps.map((q) => q.index.length / 3)), this.o.budget);
    if (want.every((s, i) => s === this.steps[i])) return; this.steps = want; const old = this.mesh.geometry;
    this.mesh.visible = want.some((s) => s >= 0); this.mesh.renderOrder = want.some((s) => s === 0 || s === 1) ? -20 : 0;   /* near food is drawn before the room: what it hides need not be painted first (Zelnick's: 690 ms a software frame -> 554, without food 591) */ this.shade!.visible = !this.o.held && want.some((s) => s === 0 || s === 1); if (this.steam) this.steam.visible = this.placed.some((p, i) => p.dish in HOT && (want[i] === 0 || want[i] === 1)); if (this.glass) this.glass.visible = this.placed.some((p, i) => p.dish in GLASSES && (want[i] === 0 || want[i] === 1)); if (this.mesh.visible) { this.mesh.geometry = geometryOf(mergeDishes(this.dish.map((d, i) => ({ d, p: this.placed[i], step: want[i] })))); old.dispose(); }
  }
  /** its mesh exists and has a step chosen */
  get drawn() { return !!this.mesh?.visible; }
  get stats() { return { steps: [...this.steps], tris: this.mesh?.visible ? (this.mesh.geometry.index?.count ?? 0) / 3 : 0 }; }
  dispose() { if (this.gone) return; this.gone = true; this.object.removeFromParent(); this.mesh?.geometry.dispose(); (this.mesh?.material as THREE.Material | undefined)?.dispose(); this.shade?.geometry.dispose(); if (this.steam) { this.steam.geometry.dispose(); (this.steam.material as THREE.Material).dispose(); } if (this.glass) { this.glass.geometry.dispose(); (this.glass.material as THREE.Material).dispose(); } this.table.dispose(); if (this.sheet) dropSheet(this.sheet); }
}

function geometryOf(m: Merged) {
  const g = new THREE.BufferGeometry(), A = (n: string, a: ArrayLike<number>, k: number, norm: boolean) => g.setAttribute(n, new THREE.BufferAttribute(a as never, k, norm));
  A('position', m.pos, 3, false); A('nrm', m.nrm, 4, true); A('uv', m.uv, 2, true); A('open', m.a, 4, true); A('side', m.b, 4, true); g.setIndex(new THREE.BufferAttribute(m.index, 1)); g.computeBoundingSphere(); return g;
}

/** higher than wide: a bottle, a glass. It throws a long shade of its own beside the round one */
const isTall = (d: Dish) => d.feet.length === 1 && d.max[1] > 0.08 && d.max[1] > 1.15 * Math.min(d.max[0] - d.min[0], d.max[2] - d.min[2]), LONG = [[-1, 0], [1, 0], [1, 1], [-1, 1]];
/** the soft dark a plate leaves on the table under it: one quad a foot, one draw for the set */
function shadows(placed: readonly Placed[], dish: readonly Dish[]) {
  const pos: number[] = [], uv: number[] = [], ix: number[] = []; placed.forEach((p, i) => { for (const [mx, mz, hx, hz] of dish[i].feet) { const c = Math.cos(p.yaw), k = Math.sin(p.yaw), out = 0.27 * Math.min(hx, hz); for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { const x = mx + a * (hx + out), z = mz + b * (hz + out); pos.push(p.x + x * c + z * k, p.y + 0.0005, p.z - x * k + z * c); uv.push(a, b); } const o = pos.length / 3 - 4; ix.push(o, o + 2, o + 1, o, o + 3, o + 2);
      for (let w = 0; w < 4; w++) { pos.push(pos[(o + w) * 3], p.y + 0.0007, pos[(o + w) * 3 + 2]); uv.push(uv[(o + w) * 2] + 10, uv[(o + w) * 2 + 1]); } ix.push(o + 4, o + 6, o + 5, o + 4, o + 7, o + 6); }
    if (isTall(dish[i])) { const o = pos.length / 3; for (const [a, b] of LONG) { pos.push(p.x, p.y + 0.0006, p.z); uv.push(a, 3 + b); } ix.push(o, o + 2, o + 1, o, o + 3, o + 2); } });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(ix); const m = new THREE.Mesh(g, shadowMaterial()); m.name = 'food_shade'; m.renderOrder = 1; m.matrixAutoUpdate = false; return m;
}

/** one budget for several sets seen together: the nearest is served first, but leaves the farther ones enough for their middle steps */
export function updateTogether(sets: { set: FoodSet; d: number }[], budget: number, dt: number, eye: THREE.Vector3) { let left = budget, after = 0; for (const q of sets) after += (q as { need?: number }).need = Math.min(8000, q.set.middle); for (const q of sets.sort((a, b) => a.d - b.d)) { after -= (q as { need?: number }).need!; q.set.budget = Math.max(600, left - after); q.set.update(dt, eye); left -= q.set.stats.tris; } }
