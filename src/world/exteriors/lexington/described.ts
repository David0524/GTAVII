/** A big house from its description, floor by floor from the street up (building research's EAST_MIDTOWN page reads its photographs that way): bands of
 *  shops, arches, wide bays, slim piers, window rows and ledges for the base and the head, an even grid of windows between them, boxes for the masses. */
import type { BuildingSpec, FacadeTools } from '../facade';
import type { Kit } from '../kit';
import { face, joints, paint, pane, pool } from '../fifth/fifth277';
import { BRONZE, FAR, K, L, M, doors, flat, shopWindow, start, surface, terraces, windows } from './parts';

type V3 = [number, number, number]; type P2 = [number, number]; type Lod = 0 | 1 | 2;
/** kind, height (m), and by kind: floors in it (wide, slim, row), how far it stands out (ledge), 1 for the color of the wall (plain) */
export type Band = ['shop' | 'arch' | 'wide' | 'slim' | 'row' | 'small' | 'plain' | 'ledge' | 'rounds', number, number?];
export interface House {
  id: string; name: string; address: string; gameId: number; covers?: number[]; ring: number[]; seat: [P2, P2];
  /** x0, x1, z0, z1, top; the lines that are street fronts, by side (north, east, south, west) */
  boxes: [number, number, number, number, number][]; street: { n?: number; e?: number; s?: number; w?: number };
  wall: V3; stone: V3; pier?: V3; base: Band[]; /** another base on one side */ baseOn?: { n?: Band[]; e?: Band[]; s?: Band[]; w?: Band[] };
  body: { /* ribbon: glass from corner to corner between bands of wall */ kind: 'pair' | 'single' | 'close' | 'ribbon'; bay: number; piers?: boolean; floor?: number }; /** the top floors of the walls that rise from the street, from below */ head?: Band[];
  bay?: number; /** glazed square panels under the edge of every step above 60 m, their color */ tiles?: V3; /** signs over the shops, in order from the left of each front: [what lies in the window, sign, line on the glass] */ shops?: [number, string?, string?][]; roof?: (oy: number) => void;
  /** what this house alone has on a wall (its frame set, left to right from outside), drawn after its windows; `y0`: a floor line of the grid, `G`: a floor's height */ over?: (l: number, lo: number, hi: number, side: 0 | 1 | 2 | 3, y0: number, G: number) => void;
}
const DARK: V3 = [0.035, 0.034, 0.036], GLASSY: V3 = [0.05, 0.05, 0.055];
const box = (c: V3, a: number, b: number, y0: number, y1: number, d0: number, d1: number, g = 1) => { paint(c, g); K.box(M(), a, b, y0, y1, d0, d1, ['back'], 1.08 * g, 0.62 * g); };

/** one band of a front `l` wide from height y up; `c` its stone */
export function band([kind, h, k]: Band, l: number, y: number, c: V3, bay: number, H: House, lobby: number) {
  const n = Math.max(1, Math.round(l / bay)), w = l / n, near = !FAR && L < 2;
  if (kind === 'ledge') { const out = k ?? 0.35; box(c, FAR ? 0 : -out * 0.9, FAR ? l : l + out * 0.9, y, y + h, 0, out, 1.03); if (near && out > 0.5) { paint(c, 0.85); for (let i = 0, m = Math.round(l / 0.9); i < m; i++) { const s = ((i + 0.5) * l) / m; K.box(M(), s - 0.16, s + 0.16, y - 0.32, y, 0, out * 0.75, ['back', 'top'], 0.95, 0.55); } } return; }
  if (kind === 'plain') { flat(k ? H.wall : c, 0, l, y, y + h); return; } // (1: the house's own wall)
  if (FAR) { const f = k ?? 1; if (kind === 'shop') windows(0, l, y, y + h, 1, n, 0.78, 0.8, 0.02, c); else if (kind === 'row' || kind === 'small') windows(0, l, y, y + h, f, n * 2, 0.45, 0.55, 0.02, c); else { flat(c, 0, l, y, y + h); for (let i = 0; i < n; i++) flat(GLASSY, (i + 0.18) * w, (i + 0.82) * w, y + 0.3, y + h - 0.5, 0.04); } return; }
  flat(c, 0, l, y, y + h); const rows = k ?? 1, fh = h / rows;
  if (kind === 'shop') { flat(DARK, 0, l, y - 1.2, y + 0.25, 0.02); let j = 0; for (let i = 0; i < n; i++) { const a = i * w + 0.45, b = (i + 1) * w - 0.45; if (i === lobby) { paint(BRONZE, 0.9); K.wall(M(), a, b, -0.6, h - 0.5, 0.012); doors(a + 0.2, b - 0.2, 4, Math.min(3.4, h - 0.7), 0.02); if (near) box(BRONZE, a - 0.1, b + 0.1, h - 0.65, h - 0.3, 0, 1.6); pool(a, b); continue; } const t = H.shops?.[j++]; shopWindow(a, b, h - 0.4, t?.[0] ?? (i * 3 + H.gameId) % 8, t?.[1], t?.[2]); } return; }
  if (kind === 'small') { for (let i = 0; i < n * 2; i++) { const s = ((i + 0.5) * w) / 2; pane(s - 0.45, s + 0.45, y + h * 0.28, y + h * 0.72, 0.012, 0.25, true); } return; }
  if (kind === 'row') { for (let r = 0; r < rows; r++) for (let i = 0; i < n; i++) for (const e of [-1, 1]) { const s = (i + 0.5) * w + e * Math.min(0.85, w * 0.2), q = Math.min(0.62, w * 0.16); pane(s - q, s + q, y + r * fh + fh * 0.22, y + r * fh + fh * 0.8, 0.015, 0.25, true); } return; }
  if (kind === 'slim') { const m = Math.max(2, Math.round(l / 1.55)), q = l / m; flat(DARK, 0.3, l - 0.3, y + 0.2, y + h - 0.2, 0.01); for (let r = 0; r < rows; r++) for (let i = 0; i < m; i++) pane(Math.max(0.35, i * q + 0.2), Math.min(l - 0.35, (i + 1) * q - 0.2), y + r * fh + 0.75, y + (r + 1) * fh - 0.25, 0.022, 0.35, false, i % 3 ? 0 : undefined); if (L < 2) for (let i = 0; i <= m; i++) { const s = i * q; box(c, Math.max(0, s - 0.17), Math.min(l, s + 0.17), y, y + h, 0, i % 4 ? 0.22 : 0.34, 1.02); } else for (let i = 0; i <= m; i++) flat(c, Math.max(0, i * q - 0.17), Math.min(l, i * q + 0.17), y, y + h, 0.03); return; }
  // wide bays in threes, tall arches over all their floors, or a floor of round-headed windows
  for (let i = 0; i < n; i++) { const c0 = (i + 0.5) * w, u = kind === 'rounds' ? Math.min(0.72, w * 0.2) : w * 0.36, at = kind === 'rounds' ? [-w * 0.22, w * 0.22] : [0]; for (const o of at) { const s = c0 + o, a = s - u, b = s + u, sp = kind === 'wide' ? y + h - 0.45 : y + h - 0.6 - u, y0 = y + (kind === 'rounds' ? 0.8 : 0.35), q = L === 2 ? 5 : 11;
    flat(DARK, a, b, y0, sp, 0.01); const A = (r: number, d: number): V3[] => Array.from({ length: q + 1 }, (_, j) => { const t = Math.PI * (1 - j / q); return [s + Math.cos(t) * r, sp + Math.sin(t) * r, d]; }); if (kind !== 'wide') { paint(DARK, 1); K.strip(M(), A(u, 0.01).map((p): V3 => [p[0], sp, 0.01]), A(u, 0.01)); if (L < 2) { paint(c, 1.06); K.strip(M(), A(u, 0.1), A(u + (kind === 'rounds' ? 0.2 : 0.45), 0.1)); } }
    const cols = kind === 'rounds' ? 1 : 3, cw = (b - a) / cols, fl = kind === 'rounds' ? 1 : rows, g = (sp - y0) / fl; for (let r = 0; r < fl; r++) for (let j = 0; j < cols; j++) pane(a + j * cw + 0.07, a + (j + 1) * cw - 0.07, y0 + r * g + (r ? 0.55 : 0.08), y0 + (r + 1) * g - 0.06, 0.022, 0.35, kind === 'wide'); if (kind !== 'wide') for (let j = 0; j < cols; j++) { const x = a + (j + 0.5) * cw, top = sp + Math.sqrt(Math.max(0, u * u - (Math.abs(x - s) + cw / 2 - 0.07) ** 2)); if (top - sp > 0.15) pane(x - cw / 2 + 0.07, x + cw / 2 - 0.07, sp + 0.04, top, 0.022, 0.3, false, 0); } if (L < 2 && kind !== 'rounds') { paint(BRONZE, 0.55); for (let r = 1; r < fl; r++) K.box(M(), a, b, y0 + r * g, y0 + r * g + 0.45, 0.01, 0.08, ['back']); } }
    if (L < 2 && kind !== 'rounds') { box(c, Math.max(0, i * w - w * 0.1), i * w + w * 0.1, y, y + h, 0, 0.2, 1.02); if (i === n - 1) box(c, l - w * 0.1, l, y, y + h, 0, 0.2, 1.02); } }
}
const tall = (b: Band[]) => b.reduce((s, q) => s + (q[0] === 'ledge' ? 0 : q[1]), 0);
/** bands one on another; a ledge lies on the line between two and takes no height */
const bands = (B: Band[], l: number, y: number, c: V3, bay: number, H: House, lobby = -1) => { for (const b of B) { band(b, l, b[0] === 'ledge' ? y - b[1] / 2 : y, c, bay, H, lobby); if (b[0] !== 'ledge') y += b[1]; } };
/** windows of the plain part between y0 and y1, on the house's one grid of floors */
function body(H: House, l: number, lo: number, y1: number, base: number) {
  const { kind, bay, piers } = H.body, G = H.body.floor ?? 3.6, first = Math.max(0, Math.ceil((lo - base) / G - 0.05)), y0 = base + first * G, rows = Math.floor((y1 - y0) / G + 0.02); if (rows < 1 || l < 1.8) return; const n = Math.max(1, Math.round(l / bay)), w = l / n;
  if (FAR || L === 2) { windows(0, l, y0, y0 + rows * G, rows, kind === 'pair' ? n * 2 : n, kind === 'ribbon' ? 0.94 : kind === 'close' ? 0.6 : 0.42, 0.56, 0.02, H.wall); if (FAR) return; }
  else for (let r = 0; r < rows; r++) { const u = y0 + r * G + 0.95, v = u + G * 0.56; for (let i = 0; i < n; i++) { const c = (i + 0.5) * w; if (kind === 'ribbon') { pane(i * w + (i ? 0.03 : 0.25), (i + 1) * w - (i < n - 1 ? 0.03 : 0.25), u, v, 0.02, 0.22, false); continue; } if (kind === 'pair') { const q = Math.min(0.58, w * 0.17), o = Math.min(0.72, w * 0.21); pane(c - o - q, c - o + q, u, v, 0.02, 0.18, L < 2); pane(c + o - q, c + o + q, u, v, 0.02, 0.18, L < 2); } else { const q = Math.min(0.66, w * (kind === 'close' ? 0.32 : 0.22)); pane(c - q, c + q, u, v, 0.02, 0.18, L < 2); } } }
  if (piers) for (let i = 0; i <= n; i++) { const s = i * w, q = Math.min(0.32, w * 0.09); if (L < 2) box(H.pier ?? H.stone, Math.max(0, s - q), Math.min(l, s + q), y0, y0 + rows * G + 0.4, 0, 0.14, 1); else flat(H.pier ?? H.stone, Math.max(0, s - q), Math.min(l, s + q), y0, y0 + rows * G + 0.4, 0.03); }
  else if (L < 2 && kind === 'ribbon') { paint(H.stone, 0.9); for (let r = 0; r < rows; r++) K.wall(M(), 0, l, y0 + r * G + 0.86, y0 + r * G + 0.95, 0.03); } else if (L < 2) { paint(H.stone, 0.8); for (let r = 0; r < Math.min(rows, 9); r++) for (let i = 0; i < n; i++) { const c = (i + 0.5) * w, q = kind === 'pair' ? Math.min(1.35, w * 0.4) : Math.min(0.75, w * 0.36); K.wall(M(), c - q, c + q, y0 + r * G + 0.83, y0 + r * G + 0.95, 0.03); } }
}
export function described(H: House): BuildingSpec {
  surface(H.wall, H.wall[0] > 0.42 ? 'limestone_smooth' : 'brick'); surface(H.stone, 'limestone_smooth'); const B0 = tall(H.base), xs = H.boxes.flatMap((b) => [b[0], b[1]]), zs = H.boxes.flatMap((b) => [b[2], b[3]]), bb: [number, number, number, number] = [Math.min(...xs) - 0.1, Math.max(...xs) + 0.1, Math.min(...zs) - 0.1, Math.max(...zs) + 0.1], line = [H.street.n, H.street.e, H.street.s, H.street.w], KEY = ['n', 'e', 's', 'w'] as const, J: V3 = [H.stone[0] / 0.541, H.stone[1] / 0.503, H.stone[2] / 0.422];
  const build = (k: Kit, oy: number, lod: Lod, t: FacadeTools, part?: 'distant' | 'flood') => { start(k, oy, lod, t, !!part, H.gameId, H.wall);
    terraces(H.boxes, -1.5, (l, lo, hi, side, at) => { if (l < 0.3) return; const street = lo < 0 && Math.abs((line[side] ?? 1e9) - at) < 1.3, /* (small jogs in the building line are the same front) */ base = street ? H.baseOn?.[KEY[side]] ?? H.base : [], y = street ? tall(base) : lo, head = street && H.head && hi > B0 + 25 ? H.head : [], top = hi - tall(head) - (head.length ? 0.6 : 1.6);
      if (street) { flat(H.stone, 0, l, -1.5, 0); const [m0, m1] = H.seat, main = m0[0] === m1[0] ? side % 2 === 1 && Math.abs(at - m0[0]) < 1.3 : side % 2 === 0 && Math.abs(at - m0[1]) < 1.3; bands(base, l, 0, H.stone, H.bay ?? 5.6, main ? H : { ...H, shops: undefined } /* (a name hangs once, on the front with the door) */, l > 12 ? Math.floor(Math.round(l / (H.bay ?? 5.6)) / 2) : -1); joints(0, l, 0.2, Math.min(7, y), J, 0, () => false); } flat(H.wall, 0, l, y, hi, 0, street ? 1 : 0.93); body(H, l, street ? y : Math.max(lo, 5), top, B0); if (head.length) { flat(H.stone, 0, l, top, hi, 0.004); bands(head, l, top + 0.3, H.stone, H.bay ?? 5.6, H); }
      H.over?.(l, lo, hi, side, B0, H.body.floor ?? 3.6);
      if (H.tiles && hi > 60 && hi < 160 && l > 3) { const m = Math.max(2, Math.round(l / 2.1)), q = l / m; for (let i = 0; i < m; i++) { const c = (i + 0.5) * q; if (!FAR && L < 2) box(H.stone, c - 0.75, c + 0.75, hi - 2.15, hi - 0.6, 0, 0.09); flat(H.tiles, c - 0.58, c + 0.58, hi - 2, hi - 0.75, FAR || L === 2 ? 0.06 : 0.095); } }
      if (hi > 12) box(H.stone, 0, l, hi - 0.35, hi + 0.85, -0.2, FAR ? 0.03 : 0.12, 1); });
    H.roof?.(oy); k.resetState(); };
  const mid: P2 = [(H.seat[0][0] + H.seat[1][0]) / 2, (H.seat[0][1] + H.seat[1][1]) / 2]; // (level with the sidewalk in the middle of the front, where the door is)
  return { id: H.id, name: H.name, address: H.address, gameId: H.gameId, covers: H.covers, bbox: bb, floors: [{ kind: 'single', h: Math.min(B0, Math.max(...H.boxes.map((b) => b[4])) - 3) }], cornice: { h: 0, proj: 0 }, roofH: Math.max(...H.boxes.map((b) => b[4])) /* (its true height: how far its shadow is kept, and whether its top is in view) */, reveal: 0.1, ownSigns: true, seat: [H.seat[0], mid, mid, mid, mid, H.seat[1]], roof: [[bb[0], bb[2]], [bb[1], bb[2]], [bb[1], bb[3]], [bb[0], bb[3]]], cut: { ring: H.ring, h: Math.max(...H.boxes.map((b) => b[4])) + 12 }, faces: [{ a: H.seat[0], b: H.seat[1], kind: 'street' }], ownFar: true, build,
    proxy: (k: Kit, oy: number, t: FacadeTools) => { k.resetState(); for (const [x0, x1, z0, z1, h] of H.boxes) { const { fr, L: l } = t.frameFor([x0 + 0.2, z1 - 0.2], [x1 - 0.2, z1 - 0.2], oy); k.f = fr; k.box('shadow', 0, l, -1, h - 0.3, z0 - z1 + 0.4, 0, ['bottom']); } } };
}
void face;
