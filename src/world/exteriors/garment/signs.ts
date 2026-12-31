/** The trade's names on Seventh Avenue (narrative's content/signs_garment.json): firms on boards across the spandrels of the floors they rent, and
 *  whole walls painted for one firm over the low roofs. The kit's own alphabet as flat triangles; no texture, no new material. */
import type { BuildingSpec, FaceSpec, FacadeTools } from '../facade';
import type { Kit } from '../kit';
import { GLYPHS as CAPITALS } from '../glyphs';
import { GLYPHS_MORE } from './glyphsMore';

export const GLYPHS: typeof CAPITALS = { ...CAPITALS, ...GLYPHS_MORE };

type P2 = [number, number]; type V3 = [number, number, number];
const set = (t: string) => t.toUpperCase().replace(/,/g, '').replace(/[^A-Z0-9&'·.$¢!\- ]/g, '');
const width = (t: string) => [...t].reduce((n, c) => n + (c === ' ' ? 330 : GLYPHS[c]?.[0] ?? 0) + 60, -60) / 1000;
/** one line centred on s, its feet at y, squeezed to fit `max` */
export function line(k: Kit, text: string, s: number, y: number, d: number, h: number, max: number) {
  const T = set(text), w = width(T) * h, q = Math.min(1, max / w) * h / 1000; let x = s - Math.min(w, max) / 2;
  for (const c of T) { const g = GLYPHS[c]; if (g) for (let i = 0; i < g[2].length; i += 3) k.poly('roofkit', [0, 1, 2].map((j): V3 => { const v = g[2][i + j] * 2; return [x + g[1][v] * q, y + (g[1][v + 1] * h) / 1000, d]; }), [0, 0, 1]); x += ((c === ' ' ? 330 : g?.[0] ?? 0) + 60) * q; }
}
/** cream, gold leaf, white and red letters on black, bottle green, ox-blood, navy, bare cream boards: 1974 enamel, grayed by the street */
const BOARDS: [V3, V3][] = [[[0.035, 0.036, 0.038], [0.5, 0.36, 0.13]], [[0.03, 0.06, 0.042], [0.55, 0.51, 0.41]], [[0.15, 0.035, 0.03], [0.56, 0.52, 0.43]], [[0.52, 0.49, 0.41], [0.04, 0.04, 0.045]], [[0.035, 0.05, 0.11], [0.56, 0.55, 0.5]], [[0.5, 0.48, 0.42], [0.27, 0.045, 0.035]]], METAL: [V3, V3] = [[0.03, 0.03, 0.03], [0.56, 0.56, 0.55]]; // look -1: cut aluminum letters on black, one owner's whole base
export interface FloorSign { /** the street wall */ a: P2; b: P2; /** centre along it, foot, width, height */ s: number; y: number; w: number; h: number; text: string; look: number; /** a smaller second line, in the painter's own hand */ small?: string }
export interface TradeWall { a: P2; b: P2; s: number; y: number; w: number; h: number; lines: string[]; ground: V3; ink: V3; faded?: boolean; /** lettered on the bare brick, no painted ground, its lines all one size */ bare?: boolean }
const wear = (i: number, j: number, q: number) => { const v = Math.sin(i * 12.9 + j * 78.2 + q) * 43758.5; return 0.74 + 0.26 * (v - Math.floor(v)); };
/** a board after some winters: soot run down from its top edge; enamel gone where a ladder leaned and round a screw or two, never evenly: some boards have hardly any */
export function weather(k: Kit, s: number, w: number, y: number, h: number, seed: number) {
  const s0 = s - w / 2, r = (q: number) => { const v = Math.sin(seed * 7.1 + q * 12.9898) * 43758.5453; return v - Math.floor(v); }; k.rgb = [0.5, w, r(1)]; k.uvMap = (x, v) => [(x - s0) / w, (y + h - v) / (h * 1.3)]; k.wall('streak', s0, s0 + w, y, y + h, 0.254); k.rgb = null; k.uvMap = null; k.grime = 0.8;
  const spots = 1 + Math.floor(r(2) * 3); for (let i = 0; i < spots; i++) { const foot = r(i + 3) < 0.7, cx = s0 + 0.1 + r(i + 8) * (w - 0.2), cy = foot ? y : y + h * (0.86 + r(i + 5) * 0.12), n = 1 + Math.floor(r(i + 13) ** 2 * 6);
    for (let j = 0; j < n; j++) { const m = 0.006 + r(i * 11 + j + 20) ** 3 * 0.05, x = Math.min(s0 + w - 0.02, Math.max(s0 + 0.02, cx + (r(i * 13 + j + 30) - 0.5) * 0.16)), v = cy + (r(i * 17 + j + 40) - 0.3) * 0.05; for (const [q, c] of [[1.3, [0.15, 0.11, 0.08]], [1, r(i + j + 50) > 0.45 ? [0.1, 0.045, 0.022] : [0.04, 0.034, 0.03]]] as [number, V3][]) { k.col = c; k.poly('roofkit', Array.from({ length: 10 }, (_, e): V3 => { const a = (e / 10) * Math.PI * 2, u = m * q * (0.7 + 0.6 * r(i * 7 + j * 3 + e + 60)); return [x + Math.cos(a) * u * 1.25, Math.max(y + 0.004, Math.min(y + h - 0.004, v + Math.sin(a) * u * 0.8)), q > 1 ? 0.2515 : 0.2525]; }), [0, 0, 1]); } } }
}
/** a tall sign standing out from the wall on iron arms, its letters one under the other, read from both sides */
export interface Blade { a: P2; b: P2; s: number; y: number; h: number; text: string; ground: V3; ink: V3 }
function blade(k: Kit, g: Blade, lod: 0 | 1 | 2) {
  const T = set(g.text), d0 = 0.3, d1 = 1.35, step = (g.h - 0.3) / T.length, H = Math.min(step * 0.78, 0.8); k.resetState(); k.col = g.ground; k.box('roofkit', g.s - 0.11, g.s + 0.11, g.y, g.y + g.h, d0, d1, [], 0.95, 0.75); k.col = null; k.grime = 0.7;
  if (lod < 2) for (const y of [g.y + 0.5, g.y + g.h - 0.5]) k.bar('iron', [g.s, y, 0], [g.s, y, d0 + 0.05], 0.07);
  if (lod === 2) return; k.col = g.ink; k.grime = 1;
  [...T].forEach((c, n) => { const q = GLYPHS[c]; if (!q || c === ' ') return; const f = H / 1000, w = q[0] * f, y = g.y + g.h - 0.15 - (n + 1) * step + (step - H) / 2;
    // +s side: seen from +s, d runs to the viewer's left
    for (const side of [1, -1]) for (let i = 0; i < q[2].length; i += 3) k.poly('roofkit', [0, 1, 2].map((j): V3 => { const v = q[2][i + j] * 2, u = q[1][v] * f - w / 2, m = (d0 + d1) / 2; return [g.s + side * 0.118, y + q[1][v + 1] * f, side > 0 ? m - u : m + u]; }), [side, 0, 0]); });
}
export function signs(id: string, of: BuildingSpec, boards: FloorSign[], walls: TradeWall[], blades: Blade[] = []): BuildingSpec {
  const all = [...boards, ...walls, ...blades], xs = all.flatMap((g) => [g.a[0], g.b[0]]), zs = all.flatMap((g) => [g.a[1], g.b[1]]);
  return { id, name: 'garment trade signs', address: '', gameId: of.gameId, bbox: [Math.min(...xs), Math.max(...xs), Math.min(...zs), Math.max(...zs)], collapse: 'faces', floors: [{ kind: 'single', h: 0.1 }], cornice: { h: 0, proj: 0 }, roofH: 1, reveal: 0, faces: [], blades: [], seat: of.seat ?? of.faces.flatMap((q) => [q.a, q.b]),
    build: (k: Kit, oy: number, lod: 0 | 1 | 2, t: FacadeTools) => {
      for (const g of boards) { const [ground, ink] = g.look < 0 ? METAL : BOARDS[g.look % BOARDS.length]; k.f = t.frameFor(g.a, g.b, oy).fr; k.resetState(); k.col = ground; k.box('roofkit', g.s - g.w / 2, g.s + g.w / 2, g.y, g.y + g.h, 0, 0.24, ['back'], 0.95, 0.7); if (lod < 2) { k.col = ink; k.grime = 0.95; line(k, g.text, g.s, g.y + g.h * (g.small ? 0.4 : 0.22), 0.25, g.h * (g.small ? 0.46 : 0.56), g.w * 0.92); if (g.small) line(k, g.small, g.s, g.y + g.h * 0.12, 0.25, g.h * 0.18, g.w * 0.86); weather(k, g.s, g.w, g.y, g.h, g.s + g.w * 3 + g.a[0]); } }
      for (const g of walls) {
        k.f = t.frameFor(g.a, g.b, oy).fr; k.resetState(); const s0 = g.s - g.w / 2, D = 0.075, soot = (c: V3): V3 => (g.faded ? [c[0] * 0.6 + 0.05, c[1] * 0.6 + 0.035, c[2] * 0.6 + 0.028] : c); // (the lot wall itself stands 5 cm out)
        const n = lod === 2 ? 1 : Math.max(3, Math.round(g.w / 1.6)), m = lod === 2 ? 1 : Math.max(3, Math.round(g.h / 1.6)); k.col = soot(g.ground);
        if (!g.bare) for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) k.wall('roofkit', s0 + (g.w * i) / n, s0 + (g.w * (i + 1)) / n, g.y + (g.h * j) / m, g.y + (g.h * (j + 1)) / m, D, lod === 2 ? [0.87, 0.87, 0.87, 0.87] : [wear(i, j, g.s), wear(i + 1, j, g.s), wear(i + 1, j + 1, g.s), wear(i, j + 1, g.s)]);
        k.col = soot(g.ink); k.grime = 0.95; const size = g.lines.map((_, i) => (g.bare ? 1 : [1, 0.62, 0.34][i] ?? 0.3)), u = (g.h * 0.86) / size.reduce((p, q) => p + q * 1.42, 0); let y = g.y + g.h * 0.93; // the painter's last line is his joke, small
        g.lines.forEach((l, i) => { const h = size[i] * u; y -= h; if (g.bare) k.grime = 0.78 + 0.2 * wear(i, l.length, g.y); if (lod < 2 || i < 2) line(k, l, g.s, y, D + 0.012, h, g.w * 0.9); y -= h * 0.42; });
      }
      for (const g of blades) { k.f = t.frameFor(g.a, g.b, oy).fr; blade(k, g, lod); } k.resetState(); } };
}
/** a closed shop: brown paper taped over the inside of the window and the door's glass, FOR LEASE soaped across it */
export function papered(id: string, of: BuildingSpec, f: FaceSpec, bay: number, edges: number[]): BuildingSpec {
  const a = edges[bay] + 0.29, b = edges[bay + 1] - 0.29, door = f.doors?.find((d) => d.s > a && d.s < b), D = -0.335;
  return { id, name: 'papered shop window', address: of.address, gameId: of.gameId, bbox: of.bbox, collapse: 'faces', floors: [{ kind: 'single', h: 0.1 }], cornice: { h: 0, proj: 0 }, roofH: 1, reveal: 0, faces: [], blades: [], seat: of.seat ?? of.faces.flatMap((q) => [q.a, q.b]),
    build: (k: Kit, oy: number, lod: 0 | 1 | 2, t: FacadeTools) => {
      k.f = t.frameFor(f.a, f.b, oy).fr; k.resetState(); const lift = t.baySeat(k, a, b, of.floors[0].h), h = of.floors[0].h - lift; k.f = { ...k.f, oy: k.f.oy + lift }; const top = h - 1.78, d0 = door ? door.s - door.w / 2 - 0.05 : b, d1 = door ? door.s + door.w / 2 + 0.05 : b, d = lod === 2 ? 0.03 : D;
      const sheet = (s0: number, s1: number, y0: number, y1: number) => { const n = Math.max(1, Math.round((s1 - s0) / 0.9)), w = (s1 - s0) / n; for (let i = 0; i < n; i++) { const q = wear(i, Math.round(s0 * 3), 7), v = 0.8 + q * 0.25; k.col = [0.33 * v, 0.235 * v, 0.14 * v]; k.wall('roofkit', Math.max(s0, s0 + i * w - 0.03), Math.min(s1, s0 + (i + 1) * w + 0.03), y0, y1 - (lod < 2 ? (1 - q) * 0.12 : 0), d + (i % 2) * 0.004, [0.85, 0.95, 1, 0.9]); } };
      const spans = [[a, Math.min(d0, b)], [d1, b]].filter(([p, q]) => q - p > 0.35); for (const [p, q] of spans) sheet(p, q, 0.56, top); if (door && lod < 2) for (const m of door.w > 1.3 ? [-1, 1] : [0]) { const w = door.w > 1.3 ? door.w / 2 : door.w, c = door.s + (m * w) / 2; sheet(c - w / 2 + 0.1, c + w / 2 - 0.1, 0.9, 2.14); }
      const wide = spans.sort((p, q) => q[1] - q[0] - (p[1] - p[0]))[0]; if (wide && lod < 2) { k.col = [0.6, 0.6, 0.57]; const m = (wide[0] + wide[1]) / 2, w = wide[1] - wide[0] - 0.3; line(k, 'FOR', m, 1.75, D + 0.012, 0.36, w); line(k, 'LEASE', m, 1.25, D + 0.012, 0.36, w); }
      k.resetState();
    } };
}
