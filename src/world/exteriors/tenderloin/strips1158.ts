/** 1158-1160 Broadway, corner of W 27th (1267, 1585): two old houses behind one front of 1959, still new in 1974. Flat red-brown brick between upright strips of dark windows and gray enamel panels,
 *  each strip edged by a thin aluminum line; no cornice, a stone coping. After building research 1's reading of the tax photograph (OPENING_WALK.md, 829-east): material and date sure, where the strips
 *  stand and how wide they are is measured from nothing, so confidence C. Four rows of windows over the shops on both houses, though the map has them two meters apart in height. */
import type { BuildingSpec, FacadeTools, FloorSpec } from '../facade';
import type { Kit } from '../kit';
type V3 = [number, number, number];
export const STRIPS = new Set([1267, 1585]);
const TOP = 25, SHOP = 4.6, UP = 4, H = 4.55, SILL = 1.25, HEAD = 3.35, W = 1.35, PITCH = 2.85;
const GRAY: V3 = [0.2, 0.205, 0.2], ALU: V3 = [0.42, 0.42, 0.41], STONE: V3 = [0.36, 0.35, 0.32];
/** the grammar's part: brick, four storeys of single windows in upright lines, a plain top */
export function strips(spec: BuildingSpec) {
  const shop: FloorSpec = { ...spec.floors[0], h: SHOP }; spec.tint = { ...spec.tint, brick: [0.62, 0.62, 0.6] };
  spec.floors = [shop, ...Array.from({ length: UP }, (): FloorSpec => ({ kind: 'single', h: H, mat: 'brick', trim: 'brick', w: W, sill: SILL, head: HEAD, surround: false }))]; spec.piers = undefined; spec.crown = 'parapet'; spec.heads = undefined; spec.wash = 0.3;
  spec.cornice = { h: +(spec.roofH - SHOP - UP * H).toFixed(3), proj: 0.02, frieze: 'brick', corbel: 'brick', cap: 'brick' };
  for (const f of spec.faces) { const L = Math.hypot(f.b[0] - f.a[0], f.b[1] - f.a[1]), n = Math.max(1, Math.round(L / PITCH)); f.at = Array.from({ length: n }, (_, i) => ((i + 0.5) * L) / n); f.w = W; delete f.fireEscape; }
}
/** panels, lines and coping over it, on every street face of the house */
export function stripPart(id: string, spec: BuildingSpec, gameId: number): BuildingSpec {
  const xs = spec.faces.flatMap((f) => [f.a[0], f.b[0]]), zs = spec.faces.flatMap((f) => [f.a[1], f.b[1]]), y1 = SHOP + UP * H - H + HEAD + 0.12;
  const draw = (k: Kit, oy: number, lod: 0 | 1 | 2, t: FacadeTools) => { for (const f of spec.faces) { const { fr, L } = t.frameFor(f.a, f.b, oy); k.f = fr; k.resetState();
    for (const s of f.at ?? []) { const a = s - W / 2, b = s + W / 2;
      for (let i = 0; i <= UP; i++) { const y = i ? SHOP + (i - 1) * H + HEAD : SHOP + 0.35, e = i < UP ? SHOP + i * H + SILL : y1; k.col = GRAY.map((v) => v * (0.9 + 0.05 * ((i * 3 + Math.round(s)) % 5))) as V3; k.grime = 0.95; k.wall('paint', a, b, y, e, 0.02); if (lod < 2 && i && i < UP) { k.col = ALU; k.box('paint', a, b, e - 0.05, e, 0.02, 0.07, ['back']); } }
      k.col = ALU; k.grime = 0.95; for (const x of [a, b]) if (lod === 2) k.wall('paint', x - 0.04, x + 0.04, SHOP + 0.35, y1, 0.05); else k.box('paint', x - 0.03, x + 0.03, SHOP + 0.35, y1, 0, 0.08, ['back']); }
    // one level roof line across both houses: the lower one's front is carried up
    k.col = null; if (spec.roofH < TOP - 0.1) k.box('brick', 0, L, spec.roofH - 0.02, TOP, -0.3, 0.02, ['bottom']); k.col = STONE; k.box('limestone_smooth', -0.03, L + 0.03, TOP, TOP + 0.16, -0.36, 0.09, []); k.resetState(); } };
  return { id, name: 'strips of 1959', address: spec.address, gameId, bbox: [Math.min(...xs), Math.max(...xs), Math.min(...zs), Math.max(...zs)], collapse: 'faces', floors: [{ kind: 'single', h: 0.1 }], cornice: { h: 0, proj: 0 }, roofH: TOP, reveal: 0, faces: [], ownFar: true, ownSigns: true, blades: [], tint: spec.tint, seat: spec.faces.flatMap((f) => [f.a, f.b]),
    build: (k, oy, lod, t, part) => { if (part !== 'flood') draw(k, oy, part ? 2 : lod, t); }, proxy: (k, oy, t) => { for (const f of spec.faces) { const { fr, L } = t.frameFor(f.a, f.b, oy); k.f = fr; k.box('shadow', 0, L, spec.roofH - 1, TOP, -0.3, 0, ['bottom']); } } };
}
