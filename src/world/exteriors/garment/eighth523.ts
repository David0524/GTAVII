/**
 * 523 to 529 Eighth Avenue (game 4089), after the city's tax photograph of the 1980s (building research 2, block 760, record C): a loft 24 m wide, white stone
 * shops and a floor of showroom windows under a cornice, then tan-yellow brick: three floors in tall round-headed arches, a top floor of small windows, a
 * dark cornice. Engine's house still leaves the front part of the lot open; this one roofs it over.
 */
import type { BuildingSpec, FloorSpec } from '../facade';

type V3 = [number, number, number];
export const LOFT_523 = 4089;
export function redraw523(s: BuildingSpec): void {
  const H = s.roofH, T = 'limestone_smooth' as const, shop = 4.6, show = 3.7, crown = 1.2, top = 2.9, h = (H - shop - show - crown - top) / 3, one = (q: Partial<FloorSpec>): FloorSpec => ({ kind: 'paired', h, mat: 'brick', trim: T, surround: false, w: 1.18, sill: 0.55, head: h - 0.35, ...q });
  s.floors = [{ ...s.floors[0], h: shop, mat: T, trim: T, courseAbove: 0.3 }, one({ kind: 'single', h: show, mat: T, w: 3.1, sill: 0.6, head: show - 0.75, courseAbove: 0.45 }), one({}), one({}), one({ kind: 'arched', w: 2.78, sill: 0.35, head: h - 0.12, courseAbove: 0.25 }), one({ h: top, w: 0.92, sill: 0.8, head: top - 0.5 })];
  s.tint = { ...s.tint, brick: [0.3 / 0.37, 0.22 / 0.2146, 0.13 / 0.1344] as V3, limestone_smooth: [1, 0.97, 0.9], paint: [0.05, 0.048, 0.045] }; s.crown = 'bracket'; s.cornice = { h: crown, proj: 0.95 }; s.lit = undefined;
  s.piers = { fromFloor: 2, toFloor: 4, mat: 'brick', w: 0.85, proj: 0.16 }; s.faces = s.faces.map((f) => ({ ...f, bay: 3.95, margin: 0.2, fireEscape: undefined }));
  s.roof = [[-896.1, -1086.45], [-896.4, -1105.8], [-908.6, -1105.8], [-908.4, -1086.4]];
}
