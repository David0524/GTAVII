/** Fronts for buildings the map does not have yet: outlines and new ids from building research 2 (docs/research/buildings/masses/751.json and 797.json on
 *  claude/building-research-74-west). OFF until the engine's build script has put those ids into the city data: a front without its building has no collision,
 *  no roof and no far view. */
import type { BuildingSpec, FaceSpec, FloorSpec } from '../facade';
import { begin, paint, soot, type P2, type V3 } from './parts';
import { house, onBrick, up } from './w23south';

/** set to true with the engine's masses batch for Chelsea */
export const MASSES_IN = false;

/** 335 Eighth Avenue at W 26th, 1960: a box of buff brick without one upper window, its brick laid in a checkerboard of lighter and darker squares of about 2.7 m, shops
 *  under a flat band. 14 m to the top of the wall (read by eye). Its shops in 1974 are not known */
const RING: P2[] = [[-960.2, -327.1], [-957.1, -302.2], [-953.4, -302.2], [-953.4, -287], [-936.3, -285.1], [-892.9, -285.1], [-893, -327.1]];
const TOP = 14, BAND = 4.4, LIGHT: V3 = onBrick([0.36, 0.3, 0.2]), DEEP: V3 = onBrick([0.305, 0.245, 0.158]);
const BOX_FACES: FaceSpec[] = RING.map((a, i): FaceSpec => ({ a, b: RING[(i + 1) % RING.length], kind: 'street' }));
const BOX: BuildingSpec = {
  id: 'ch920037', name: '335 Eighth Avenue', address: '335 Eighth Avenue', gameId: 920037, bbox: [-960.2, -892.9, -327.1, -285.1], collapse: 'faces', floors: [{ kind: 'single', h: TOP - 0.1 }], cornice: { h: 0, proj: 0 }, roofH: TOP, reveal: 0.2, blades: [], tint: { shopfront: [0.9, 0.9, 0.85] }, faces: BOX_FACES,
  build: (k, oy, l, t) => {
    begin(k, l, t, 335); let odd = 0;
    BOX_FACES.forEach((f, i) => {
      const { fr, L } = t.frameFor(f.a, f.b, oy), shops = i === 4 || i === 5; k.f = fr; k.resetState(); const y0 = shops ? BAND : -1.2, n = Math.max(1, Math.round(L / 2.7)), w = L / n, rows = Math.max(1, Math.round((TOP - BAND) / 2.7)), h = (TOP - BAND) / rows;
      for (let r = 0; r < rows; r++) for (let s = 0; s < n; s++) { paint((r + s + odd) % 2 ? LIGHT : DEEP, 0.95); k.wall('brick_paint', s * w, (s + 1) * w, BAND + r * h, BAND + (r + 1) * h, 0); } odd += n;
      if (!shops) { paint(LIGHT, 0.85); k.wall('brick_paint', 0, L, y0, BAND, 0); } else { const m = Math.max(2, Math.round((L - 1) / 4.2)), e = Array.from({ length: m + 1 }, (_, q) => 0.5 + (q * (L - 1)) / m); k.resetState(); t.shopFloor(k, L, e, BAND - 0.5, 'brick_paint', null, false, 0.3 * i, i); k.resetState(); paint(LIGHT, 0.8); for (const [a, b] of [[0, 0.3], [L - 0.3, L]]) k.box('brick_paint', a, b, -1.2, BAND - 0.4, 0, 0.12, ['back'], 1, 0.7); paint([0.36, 0.35, 0.32], 1); k.box('paint', -0.05, L + 0.05, BAND - 0.5, BAND, 0, 0.45, ['back'], 1, 0.45); soot(0.2, L - 0.2, TOP - 0.1, 1.6, 0.45, 0, 3); }
      paint([0.3, 0.29, 0.27], 1); k.box('paint', 0, L, TOP - 0.02, TOP + 0.16, -0.3, 0.05, ['bottom'], 1, 0.6);
    }); k.resetState();
  },
  proxy: (k, oy, t) => { for (const f of BOX_FACES) { const { fr, L } = t.frameFor(f.a, f.b, oy); k.f = fr; k.wall('shadow', 0, L, -0.6, TOP, -0.4); } },
};

/** 201-209 Seventh Avenue at W 22nd, 1910: four tenements alike, white painted brick, arched window heads, black fire escapes, a deep dark cornice */
const ROW: [number, number, number][] = [[920061, 62.7, 68.2], [920063, 68.2, 73.8], [920062, 73.8, 79.4], [920064, 79.4, 85.2]];
const floors: FloorSpec[] = [{ kind: 'shop', h: 3.9, mat: 'brick_paint', courseAbove: 0.2 }, ...up(3, { kind: 'arched', h: 3.2, mat: 'brick_paint', w: 0.95, sill: 0.75, head: 2.7 })];
const seventh = ([id, z0, z1]: [number, number, number], i: number): BuildingSpec => house({ id, name: `${201 + 2 * (3 - i)} Seventh Avenue`, h: i === 3 ? 15.8 : 14.9, floors: i === 3 ? [{ ...floors[0], h: 4.8 }, ...floors.slice(1)] : floors, cornice: { h: 1.4, proj: 0.75, frieze: 'paint', corbel: 'paint', cap: 'paint' }, crown: 'bracket', heads: 'brick',
  tint: { brick_paint: onBrick([[0.47, 0.455, 0.41], [0.43, 0.41, 0.36], [0.46, 0.45, 0.415], [0.4, 0.385, 0.34]][i] as V3), paint: [0.055, 0.05, 0.047], shopfront: [[0.8, 0.7, 0.6], [1.4, 0.5, 0.4], [0.6, 0.8, 0.9], [0.9, 0.9, 0.7]][i] as V3 },
  faces: [{ a: [-586.9, z0], b: [-586.9, z1], kind: 'street', bay: (z1 - z0 - 0.7) / 3, margin: 0.35, shopBay: 2.4, fireEscape: { bays: [1], fromFloor: 1 }, ...(i === 0 ? { hipA: true } : {}) }, ...(i === 0 ? [{ a: [-571.9, 62.7], b: [-586.9, 62.7], kind: 'street', bay: 2.4, margin: 0.4, shopBay: 3.5, hipB: true } as FaceSpec] : [])] });
export const PENDING: BuildingSpec[] = [BOX, ...ROW.map(seventh)];
export const PENDING_GROUPS: Record<string, string[]> = { ch_8w_26: [BOX.id], ch_7e_22: ROW.map(([id]) => `ch${id}`) };
