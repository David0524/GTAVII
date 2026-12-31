/**
 * Wall colors from building research 1's list (docs/research/buildings/WALLS.md, 81dbb16ce: a color family for each house, read from photographs mostly of the
 * 1980s; the shades here are mine, tan after its COLORS_EAST.md; 526, 1282 and 2842 after research 2's MISSION_WALK_WEST.md), and four fronts of the 1950s that are glass and bands, not windows in brick (research 2).
 * Left alone: 960 (its white front is of 1976) and 340 (its house in the map is still one storey, not five).
 */
import type { BuildingSpec } from '../facade';
import type { MatKey } from '../kit';
import { PAINT } from '../rowKit';
import type { SetbackStyle } from '../setback';

type V3 = [number, number, number];
/** sooted reflectance of each family over the clean mean of the brick set (setback.ts BRICK_MEAN) */
const on = (r: number, g: number, b: number): V3 => [r / 0.37, g / 0.2146, b / 0.1344];
const TONES = { tan: on(0.275, 0.212, 0.15), white: PAINT[4], gray: PAINT[2] /* (these two on the painted set: red brick tinted white goes blue and speckled) */, brown: on(0.165, 0.118, 0.09), red: on(0.23, 0.115, 0.08), orange: on(0.3, 0.19, 0.11), darkgreen: [0.95, 1.05, 1.1] as V3, stone: [0.95, 0.92, 0.84] as V3, brownred: on(0.2, 0.122, 0.09) } as const;
const OF: [keyof typeof TONES, number[]][] = [['tan', [1868, 3136, 8, 136, 512, 1443, 2180, 2, 1714, 1778, 1213, 2652, 1841, 586, 842, 4685, 3800, 340]], ['white', [704, 1366, 1854, 2110, 64, 2548, 2382, 2214]], ['gray', [2235, 3828, 3423, 1848, 526]], ['orange', [1282]], ['darkgreen', [2842]], ['stone', [1767]], ['brown', [659, 1296, 2786]], ['red', [1486]], ['brownred', [1896]]];
const TONE = new Map(OF.flatMap(([t, ids]) => ids.map((id) => [id, t] as const)));
const WALLS = new Set<MatKey>(['brick', 'brick_soot', 'brick_paint', 'terracotta_buff', 'brownstone']);
export const STYLE_WALLS: Record<number, SetbackStyle> = {
  // 1430 Broadway, 1950s: window strips and pale bands right across
  2214: { wall: 'brick', manner: 6, baseFloors: 0, tint: { paint: [0.3, 0.31, 0.31] } },
  // 960 Sixth, before 1968: smooth pale stone, six single windows a floor, a bank's base with tall square openings, a toothed cornice (research 1, record 837)
  1767: { wall: 'brick', manner: 4, baseFloors: 2, bay: 2.25 },
  // 109 W 39th: a curtain wall of deep green glass, silver mullions, near-black frames
  4586: { wall: 'brick', manner: 7, baseFloors: 0, bay: 2.4, tint: { paint: [0.026, 0.05, 0.042], limestone_smooth: [1.05, 1.1, 1.15] } },
};
const RIBBON = new Set([2382, 2548]);
export function tone(p: BuildingSpec): void {
  if (p.gameId === 4586 || p.gameId === 2214) p.use = 'office'; // (sealed windows of the 1950s and 60s, not a loft's patched panes)
  if (p.gameId === 4586 && p.piers) { p.piers = { ...p.piers, w: 0.12, proj: 0.14 }; p.floors = p.floors.map((f) => (f.kind === 'single' && f.h > 1 ? { ...f, w: 2.14, sill: 0.8, head: f.h - 0.12 } : f)); }
  if (p.gameId === 462) { const W = (m?: MatKey) => (m && WALLS.has(m) ? 'terracotta_buff' as const : m); p.floors = p.floors.map((f, i) => (i ? { ...f, mat: W(f.mat) } : f)); if (p.piers && !Array.isArray(p.piers)) p.piers = { ...p.piers, mat: W(p.piers.mat)! }; p.tint = { ...p.tint, terracotta_buff: [0.74, 0.8, 1.05], limestone_smooth: [1.12, 1.18, 1.22] }; return; } // white glazed terracotta from the street to the top
  const t = TONE.get(p.gameId); if (!t || p.floors.every((f) => f.kind === 'shop' || f.h < 1)) return;
  const v = 0.94 + ((p.gameId * 37) % 13) / 100, c = TONES[t].map((q) => q * v) as V3, to: MatKey = t === 'white' || t === 'gray' || t === 'darkgreen' ? 'brick_paint' : t === 'stone' ? 'limestone_smooth' : 'brick', W = (m?: MatKey): MatKey | undefined => (m === undefined || WALLS.has(m) ? to : m);
  p.floors = p.floors.map((f) => (f.kind !== 'shop' ? { ...f, mat: W(f.mat) } : f)); if (p.piers && !Array.isArray(p.piers)) p.piers = { ...p.piers, mat: W(p.piers.mat)! }; if (p.cornice.h > 0 && p.crown !== 'bracket') p.cornice = { ...p.cornice, frieze: p.cornice.frieze && W(p.cornice.frieze), corbel: p.cornice.corbel && W(p.cornice.corbel) }; p.tint = { ...p.tint, [to]: c };
  if (RIBBON.has(p.gameId)) { const f0 = p.faces.find((f) => f.kind === 'street'); if (!f0) return; const L = Math.hypot(f0.b[0] - f0.a[0], f0.b[1] - f0.a[1]), n = 2, bw = (L - 1.2) / n; p.heads = 'lintel'; p.faces = p.faces.map((f) => (f.kind === 'street' ? { ...f, bay: bw, margin: 0.6, fireEscape: undefined } : f)); p.floors = p.floors.map((f, i) => (i ? { ...f, kind: 'single', w: bw - 0.55, sill: 0.95, head: f.h - 0.6, surround: false } : f)); }
}
