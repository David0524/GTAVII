/** Row houses whose 1974 front is on record (docs/exteriors, building research): what the record says goes over what the kit drew by lot. Keyed by the map's id. */
import type { BuildingSpec, FloorSpec } from './facade';
import type { MatKey } from './kit';
const LIME: MatKey = 'limestone_smooth', PAINTED: MatKey = 'brick_paint';
type V3 = [number, number, number];
/** a paint's own reflectance as the tint of the painted brick */
const coat = (c: V3): V3 => [c[0] / 0.095, c[1] / 0.105, c[2] / 0.08];
/** the storeys over the shop share what is left of the height by their weights; the shop takes `shopH`, the cornice its own */
const stack = (s: BuildingSpec, shopH: number, up: (Partial<FloorSpec> & { q?: number; top?: number })[], cornice: BuildingSpec['cornice'], mat: MatKey, trim: MatKey = 'stone'): Partial<BuildingSpec> => {
  const rest = s.roofH - shopH - cornice.h, sum = up.reduce((a, u) => a + (u.q ?? 1), 0);
  return { cornice, piers: undefined, floors: [{ kind: 'shop', h: shopH, mat: 'brick_paint', courseAbove: 0.2 }, ...up.map(({ q, top, ...u }): FloorSpec => { const h = (rest * (q ?? 1)) / sum; return { kind: 'single', h, mat, trim, w: 1.05, sill: 0.75, head: h - (top ?? 0.75), ...u }; })] };
};
const faces = (s: BuildingSpec, bay: number, margin = 0.45) => s.faces.map((f) => ({ ...f, bay, margin, fireEscape: undefined }));
export const RECORDED: Record<number, (s: BuildingSpec) => BuildingSpec> = {
  /** Brunswick Building, 225 Fifth Avenue (Kimball & Donnell, 1907), all of E 26th to E 27th: three floors of light stone with tall piers, a close grid of single
   *  windows in dark red-brown brick, small balconies near the top, a very deep cornice, 13 storeys (confidence C: the city's photograph of the 1980s, block 856) */
  3990: (s) => ({ ...s,
    name: 'Brunswick Building', heads: 'lintel', crown: 'corbel', reveal: 0.24, tint: { ...s.tint, brick: [0.52, 0.5, 0.52], limestone_smooth: [0.86, 0.85, 0.83], stone: [0.86, 0.85, 0.83] },
    floors: [
      { kind: 'shop', h: 5.2, mat: LIME, trim: LIME, courseAbove: 0.36 },
      ...[0, 1].map((i): FloorSpec => ({ kind: 'single', h: 4.0, mat: LIME, trim: LIME, surround: false, w: 1.35, sill: 0.7, head: 3.2, courseAbove: i ? 0.5 : undefined })),
      ...Array.from({ length: 9 }, (_, i): FloorSpec => ({ kind: 'single', h: 3.4, mat: 'brick', trim: 'stone', w: 1.1, sill: 0.7, head: 2.75, surround: i === 8 ? undefined : false, balcony: i === 8, courseAbove: i === 7 ? 0.32 : undefined })),
      { kind: 'single', h: 3.2, mat: 'brick', trim: 'stone', w: 1.1, sill: 0.7, head: 2.5, surround: false },
    ],
    cornice: { h: 3.0, proj: 1.7, frieze: LIME, corbel: LIME, cap: LIME, deep: { pitch: 1.2 } },
    piers: { fromFloor: 1, toFloor: 2, mat: LIME, w: 0.8, proj: 0.28, order: true, every: 2 },
    faces: s.faces.map((f) => ({ ...f, bay: 2.4, margin: 0.9, fireEscape: undefined })),
  }),
  /** 224 Fifth: its granite is of 1981; no picture of the front of 1974 is known. A plain gray-tan painted front of six storeys, invented and quiet on purpose (C) */
  617: (s) => ({ ...s, heads: 'lintel', crown: 'parapet', tint: { ...s.tint, brick_paint: coat([0.3, 0.275, 0.235]), stone: [0.85, 0.83, 0.8] }, faces: faces(s, 2.6), ...stack(s, 4.4, [{ q: 1.1 }, {}, {}, { q: 0.95 }, { q: 0.9 }], { h: 0.8, proj: 0.12 }, PAINTED) }),
  /** 21 West 26th (1881): Queen Anne, two storeys of red brick with light stone at the windows and a corbeled cornice; an office, no shop (C) */
  1577: (s) => ({ ...s, heads: 'frame', crown: 'corbel', plainShops: true, tint: { ...s.tint, brick: [0.95, 0.9, 0.9], stone: [1.15, 1.1, 1.0] }, faces: faces(s, 2.3), ...stack(s, 4.6, [{ w: 1.15, courseAbove: 0.25 }], { h: 1.3, proj: 0.45, frieze: 'brick', corbel: 'brick', cap: 'stone' }, 'brick') }),
  /** 1145 and 1147 Broadway (1854): one flat mid gray, three bays, hoods over the windows of 1145, small windows on top, a dark cornice (color of the 1980s) */
  2049: (s) => ({ ...s, heads: 'hood', crown: 'bracket', tint: { ...s.tint, brick_paint: coat([0.225, 0.222, 0.235]), stone: [0.62, 0.61, 0.65], paint: [0.07, 0.068, 0.07] }, faces: faces(s, 2.0), ...stack(s, 4.3, [{ q: 1.15, w: 1.0 }, { q: 1.05, w: 1.0 }, { w: 1.0 }, { q: 0.75, w: 0.9, top: 0.55 }], { h: 1.1, proj: 0.6 }, PAINTED) }),
  3601: (s) => ({ ...s, heads: 'lintel', crown: 'bracket', tint: { ...s.tint, brick_paint: coat([0.235, 0.232, 0.243]), stone: [0.62, 0.61, 0.65], paint: [0.2, 0.2, 0.205] }, faces: faces(s, 1.85), ...stack(s, 4.3, [{ q: 1.15, w: 0.95 }, { q: 1.05, w: 0.95 }, { w: 0.95 }, { q: 0.8, w: 0.9, top: 0.55 }], { h: 0.85, proj: 0.4 }, PAINTED) }),
  /** 1149 Broadway (refronted 1886): rock-faced light gray limestone, three bays; the middle floor under one broad flat arch */
  3760: (s) => ({ ...s, heads: 'lintel', crown: 'corbel', reveal: 0.32, tint: { ...s.tint, limestone: [0.8, 0.8, 0.8] }, faces: faces(s, 1.6, 0.3), ...stack(s, 4.2, [{ mat: 'limestone', trim: 'limestone', w: 0.95, courseAbove: 0.28 }, { mat: 'limestone', trim: 'limestone', w: 1.0, courseAbove: 0.34 }, { q: 0.9, mat: 'limestone', trim: 'limestone', kind: 'arched', w: 0.95, top: 0.6 }], { h: 0.9, proj: 0.4, frieze: 'limestone', corbel: 'limestone', cap: 'limestone' }, 'limestone') }),
  /** 1151 Broadway: white tile of 1947 with one wide band of windows a floor and a low parapet; its other half, 1153, is NEXT_DOOR */
  2240: (s) => ({ ...s, heads: 'lintel', crown: 'parapet', reveal: 0.1, tint: { ...s.tint, brick_paint: coat([0.5, 0.5, 0.47]) }, faces: faces(s, 7).slice(1, 2), lots: s.lots?.slice(1), ...stack(s, 4.0, [0, 1, 2].map(() => ({ kind: 'triple' as const, w: 1.75, surround: false, trim: PAINTED, sill: 0.95, top: 0.6 })), { h: 0.9, proj: 0.08 }, PAINTED) }),
  /** 929, 931 and 933 Broadway (about 1846): three light painted houses of three storeys. 929 and 933 have a row of three joined show windows on the second floor and
   *  square windows with lintels over it; 931 show windows on both; bracketed cornices */
  901: (s) => ({ ...s, heads: 'lintel', crown: 'bracket', tint: { ...s.tint, brick_paint: coat([0.45, 0.42, 0.34]), stone: [0.95, 0.9, 0.8], paint: [0.42, 0.39, 0.32] }, faces: faces(s, 1.75, 0.3), ...stack(s, 3.9, [{ w: 1.45, surround: false, trim: 'paint', sill: 0.6, top: 0.5, courseAbove: 0.3 }, { w: 0.95, q: 0.95 }], { h: 0.95, proj: 0.55 }, PAINTED) }),
  2993: (s) => ({ ...s, heads: 'lintel', crown: 'bracket', tint: { ...s.tint, brick_paint: coat([0.42, 0.41, 0.37]), stone: [0.9, 0.88, 0.82], paint: [0.36, 0.35, 0.31] }, faces: faces(s, 2.0, 0.3), ...stack(s, 3.9, [{ w: 1.7, surround: false, trim: 'paint', sill: 0.6, top: 0.5, courseAbove: 0.26 }, { w: 1.7, q: 0.95, surround: false, trim: 'paint', sill: 0.6, top: 0.5 }], { h: 0.95, proj: 0.5 }, PAINTED) }),
  1494: (s) => ({ ...s, heads: 'hood', crown: 'bracket', tint: { ...s.tint, brick_paint: coat([0.36, 0.35, 0.32]), stone: [0.85, 0.83, 0.77], paint: [0.33, 0.32, 0.28] }, faces: faces(s, 1.8, 0.35), ...stack(s, 4.1, [{ w: 1.45, surround: false, trim: 'paint', sill: 0.6, top: 0.7, courseAbove: 0.5 }, { w: 0.95 }], { h: 1.1, proj: 0.7 }, PAINTED) }),
  /** 20 East 23rd: a pale stone house, tall arched windows with hoods on the main floor, smaller ones over them, a bracketed cornice (C) */
  357: (s) => ({ ...s, heads: 'hood', crown: 'bracket', tint: { ...s.tint, limestone_smooth: [0.84, 0.82, 0.76], stone: [0.95, 0.92, 0.86], paint: [0.42, 0.4, 0.35] }, faces: faces(s, 2.4), ...stack(s, 3.2, [{ kind: 'arched', q: 1.35, w: 1.2, top: 0.5 }, { w: 1.0 }, { q: 0.9, w: 1.0, top: 0.6 }], { h: 1.0, proj: 0.6 }, LIME) }),
  /** 1115 Broadway (1914): three storeys of light stone with large openings, a gray-tan brick shaft with pairs, twelve storeys, a dark flat cornice */
  2560: (s) => ({ ...s, heads: 'lintel', crown: 'corbel', tint: { ...s.tint, terracotta_buff: [0.5, 0.455, 0.385], limestone_smooth: [0.88, 0.87, 0.84] }, faces: faces(s, 4.1, 0.7),
    ...stack(s, 5.2, [{ mat: LIME, trim: LIME, kind: 'triple', w: 0.92, surround: false }, { mat: LIME, trim: LIME, kind: 'triple', w: 0.92, surround: false, courseAbove: 0.45 }, ...Array.from({ length: 7 }, () => ({ kind: 'paired' as const, w: 1.15, surround: false, trim: 'terracotta_buff' as MatKey })), { kind: 'paired', w: 1.15, surround: false, trim: LIME, courseAbove: 0.35 }, { mat: LIME, trim: LIME, kind: 'paired', arch: true, w: 1.15, surround: false, top: 0.5 }], { h: 1.9, proj: 1.2, cap: 'paint', deep: { pitch: 1.3 } }, 'terracotta_buff'), piers: { fromFloor: 1, toFloor: 2, mat: LIME, w: 0.8, proj: 0.24, order: true } }),
  /** 21 East 26th: low white stone between tall neighbors, long windows between tall flat pilasters, small ones on top, raised points on the parapet (C) */
  245: (s) => ({ ...s, heads: 'lintel', crown: 'corbel', reveal: 0.3, tint: { ...s.tint, limestone_smooth: [1.0, 0.99, 0.95] }, faces: faces(s, 2.7), ...stack(s, 4.0, [{ surround: false, w: 1.4, sill: 0.4, top: 0.3 }, { surround: false, w: 1.4, sill: 0.3, top: 0.5, courseAbove: 0.3 }, { q: 0.7, surround: false, w: 0.9, top: 0.5 }], { h: 1.1, proj: 0.4, frieze: LIME, corbel: LIME, cap: LIME }, LIME, LIME), piers: { fromFloor: 1, toFloor: 2, mat: LIME, w: 0.55, proj: 0.2, order: true } }),
  /** 168 Fifth: yellow brick and limestone, a second floor of windows from end to end, groups between slim piers over it, a low parapet (the map's height is still too low) */
  3109: (s) => ({ ...s, heads: 'lintel', crown: 'parapet', tint: { ...s.tint, terracotta_buff: [0.74, 0.65, 0.5], limestone_smooth: [0.86, 0.85, 0.8] }, faces: faces(s, 3.9, 0.35), ...stack(s, 3.9, [{ mat: LIME, trim: LIME, kind: 'triple', w: 1.12, surround: false, sill: 0.6, top: 0.5, courseAbove: 0.3 }, ...Array.from({ length: s.roofH > 15 ? 3 : 1 }, () => ({ kind: 'triple' as const, w: 0.95, surround: false, trim: LIME }))], { h: 0.8, proj: 0.12 }, 'terracotta_buff', LIME), piers: { fromFloor: 2, toFloor: s.roofH > 15 ? 4 : 2, mat: 'terracotta_buff', w: 0.4, proj: 0.14 } }),
  /** 18 West 23rd: white stucco, a wide three-part window on each upper floor, a dark banded metal front on the second, a low parapet (five storeys; C) */
  3587: (s) => ({ ...s, heads: 'lintel', crown: 'parapet', tint: { ...s.tint, brick_paint: coat([0.46, 0.45, 0.41]), paint: [0.075, 0.075, 0.08] }, faces: faces(s, 5.6), ...stack(s, 3.7, [{ mat: 'paint', trim: 'paint', kind: 'triple', w: 1.45, surround: false, sill: 0.6, top: 0.5 }, ...[0, 1, 2].map(() => ({ kind: 'triple' as const, w: 1.25, surround: false }))], { h: 0.8, proj: 0.1 }, PAINTED) }),
};
/** houses the map draws as one with their neighbor: its id -> another front of the same group, named row<id>b */
export const NEXT_DOOR: Record<number, (s: BuildingSpec) => BuildingSpec> = {
  /** 1153 Broadway (about 1850): worn red-brown brick, three bays, brownstone sills and lintels, a wooden cornice with teeth; three tall storeys */
  2240: (s) => ({ ...s, id: 'row2240b', name: '1153 Broadway', address: '1153 BROADWAY', shopSide: 1, heads: 'lintel', crown: 'corbel', tint: { ...s.tint, brick: [0.74, 0.7, 0.72], stone: [0.48, 0.38, 0.32] }, faces: faces(s, 2.4).slice(0, 1), lots: s.lots?.slice(0, 1), ...stack(s, 4.4, [{ w: 1.0, sill: 0.9, top: 1.2 }, { w: 1.0, q: 0.92, sill: 0.9, top: 1.1 }], { h: 1.0, proj: 0.45, corbel: 'brick', cap: 'paint' }, 'brick') }),
};
