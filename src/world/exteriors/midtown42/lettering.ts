/** Letters as sign painters and sign builders made them: seven faces (../signFaces.ts), with a shade, an outline, a two-tone fill; words of bulbs; painted
 *  portraits. Flat triangles in the kit's own materials, no textures. */
import type { Kit, MatKey } from '../kit';
import { paint, rnd } from '../herald/mercys';
import { strokes, strokeWidth } from '../herald/strokes';
import { flat, lamp } from './boards';
import * as FACES from '../signFaces';
import type { Face } from '../signFaces';
import type { Lod, P2, V3 } from './theater';

const G: MatKey = 'globe';
export type FaceName = 'gothic' | 'slab' | 'script' | 'chrome' | 'deco' | 'block' | 'show';
const SOFT = new Set<FaceName>(['script', 'chrome', 'show']);
interface Cut { f: Face; p: Int16Array; i: Uint16Array; at: Map<string, number> }
const cuts = new Map<FaceName, Cut>();
const cut = (n: FaceName): Cut => { let c = cuts.get(n); if (!c) { const f = (FACES as unknown as Record<string, Face>)[n.toUpperCase()], b = (v: string) => Uint8Array.from(atob(v), (q) => q.charCodeAt(0)).buffer; c = { f, p: new Int16Array(b(f.p)), i: new Uint16Array(b(f.i)), at: new Map([...f.chars].map((q, j) => [q, j])) }; cuts.set(n, c); } return c; };
/** scripts are written with small letters: every word starts with a capital */
const cased = (n: FaceName, t: string) => (SOFT.has(n) ? t.toLowerCase().replace(/(^|[\s.(])([a-z])/g, (_, a: string, b: string) => a + b.toUpperCase()) : t);
const SPACE = 330;
export const faceWidth = (n: FaceName, t: string, h: number) => { const c = cut(n); return ([...cased(n, t)].reduce((w, q) => w + (c.at.has(q) ? c.f.adv[c.at.get(q)!] : SPACE), 0) * h) / 1000; };
/** words drawn while this is set write themselves in the dark, from the one moment to the other of the script's eight seconds (0 to 1; ../nodes.ts, 9000); equal: all at once */
let WRITES: P2 | null = null, LAST = false, PAINTED = false, LOW: V3 | null = null;
/** `last`: this word stands a moment longer than the others */
export function writes(from: number, to: number, fn: () => void, last = false) { WRITES = [from, to]; LAST = last; try { fn(); } finally { WRITES = null; } }
/** one coat of a word, centered on s; `lean` for a slant, `rise` lets the line climb */
function coat(k: Kit, m: MatKey, n: FaceName, text: string, s: number, y: number, d: number, h: number, squeeze: number, grow = 0, rise = 0, skip = -1) {
  const c = cut(n), t = cased(n, text), W = faceWidth(n, text, h) * squeeze, B = k.buf(m), g = k.grime, col = k.col ?? [1, 1, 1], N = k.wd(0, 0, 1); let x = s - W / 2, nth = -1;
  for (const q of t) { const j = c.at.get(q); nth++; if (nth === skip || j === undefined) { if (j !== undefined) { x += (c.f.adv[j] * h * squeeze) / 1000; continue; } x += (SPACE * h * squeeze) / 1000; continue; } const v0 = j ? c.f.v[j - 1] : 0, v1 = c.f.v[j], i0 = j ? c.f.t[j - 1] : 0, i1 = c.f.t[j], a = (c.f.adv[j] * h * squeeze) / 1000, cx = a / 2, cy = h / 2, base = B.vc, up = (x + cx - s) * rise;
    for (let v = v0; v < v1; v++) { const px = (c.p[v * 2] * h * squeeze) / 1000, py = (c.p[v * 2 + 1] * h) / 1000, u = cx + (px - cx) * (1 + grow / Math.max(0.1, a * 0.5)), w = cy + (py - cy) * (1 + (grow * 2) / h); B.p.push(...k.w(x + u, y + up + w, d)); B.n.push(...N); const own = lamp.at ? lamp.at(x + u, y + up + w) : 1, paper = PAINTED && lamp.gain > 0 && m === G; if (paper) B.uv.push((lamp.at ? own : 0.6) * lamp.gain, 9700); else if (WRITES && m === G) B.uv.push(WRITES[0] + (WRITES[1] - WRITES[0]) * Math.max(0, Math.min(1, (x + u - s) / W + 0.5)), LAST ? 9200 : 9000); else B.uv.push(0, 0); const l = paper ? g : g * own; if (LOW) { const f = Math.max(0, Math.min(1, (w / h - 0.12) / 0.76)); B.c.push((LOW[0] + (col[0] - LOW[0]) * f) * l, (LOW[1] + (col[1] - LOW[1]) * f) * l, (LOW[2] + (col[2] - LOW[2]) * f) * l); } else B.c.push(col[0] * l, col[1] * l, col[2] * l); }
    for (let i = i0; i < i1; i += 3) { const [q0, q1, q2] = [c.i[i] * 2, c.i[i + 1] * 2, c.i[i + 2] * 2].map((o) => v0 * 2 + o); if ((c.p[q1] - c.p[q0]) * (c.p[q2 + 1] - c.p[q0 + 1]) > (c.p[q1 + 1] - c.p[q0 + 1]) * (c.p[q2] - c.p[q0])) B.idx.push(base + c.i[i], base + c.i[i + 1], base + c.i[i + 2]); /* (a few slivers of the scripts turn their backs) */ } x += a; }
}
export interface Pen { face: FaceName; ink: V3; /** a shade falling to the lower right */ shade?: V3; /** a line round each letter */ line?: V3; /** the color at the foot, sprayed over into `ink` at the head */ low?: V3; /** the shade as the side of a thick letter, this many tenths of its height deep */ deep?: number; rise?: number }
/** a painted word no wider than `room` */
export function ink(k: Kit, text: string, s: number, y: number, d: number, h: number, room: number, P: Pen, lod: Lod, m: MatKey = G) {
  const w = faceWidth(P.face, text, h), z = Math.min(1.12, room / w), q = Math.max(z, 0.62), hh = (h * z) / q, yy = y + (h - hh) / 2; k.uvMap = () => [0, 0]; PAINTED = true;
  if (P.shade && P.deep && lod < 2) { const m2 = lod ? 2 : 5; for (let i = m2; i > 0; i--) { const e = (hh * 0.1 * P.deep * i) / m2; paint(P.shade, 0.75 + (0.25 * i) / m2); coat(k, m, P.face, text, s + e, yy - e * 0.8, d - 0.004 * i / m2 * 2, hh, q, P.line ? hh * 0.035 : 0, P.rise); } } else if (P.shade && lod < 2) { paint(P.shade, 0.9); coat(k, m, P.face, text, s + hh * 0.055, yy - hh * 0.055, d, hh, q, 0, P.rise); }
  if (P.line && lod < 2) { paint(P.line, 1); coat(k, m, P.face, text, s, yy, d + 0.006, hh, q, hh * 0.035, P.rise); }
  paint(P.ink, 0.94 + rnd() * 0.06); LOW = P.low ?? null; coat(k, m, P.face, text, s, yy, d + 0.012, hh, q, 0, P.rise); LOW = null; k.uvMap = null; PAINTED = false;
}
/** a word in neon: letters of painted sheet metal in the gas's own dulled color with a dark edge, the tube along their outline (a script's tube is the letter
 *  itself), and its glow on what lies behind, `back` metres back. `dead`: the letter whose tube is out */
export function neon(k: Kit, text: string, s: number, y: number, d: number, h: number, room: number, face: FaceName, tube: V3, lod: Lod, back = 0.15, dead = -1) {
  const w = faceWidth(face, text, h), z = Math.min(1.12, room / w), q = Math.max(z, 0.62), hh = (h * z) / q, yy = y + (h - hh) / 2, top = Math.max(...tube), dull = tube.map((v) => 0.05 + (v / top) * 0.3) as V3, core = tube.map((v) => (v + top * 0.3) * 1.15) as V3 /* the gas itself, near white in the middle of the tube, its color round it */, W = Math.min(room, w * z);
  if (lod === 2) { k.uvMap = () => [0, 0]; paint(tube, 1); coat(k, G, face, text, s, yy, d, hh, q, 0, 0, dead); k.uvMap = null; paint(null, 1); return; }
  k.uvMap = () => [0, 0]; paint([0.03, 0.028, 0.026], 1); coat(k, 'roofkit', face, text, s, yy, d - 0.03, hh, q, hh * 0.03);
  if (SOFT.has(face) || hh < (lamp.gain ? 1.16 : 1.02)) /* (a small letter is one tube) */ { paint(tube, lod ? 1 : 0.62); coat(k, G, face, text, s, yy, d, hh, q, 0, 0, dead); if (!lod && hh > 0.3) { paint(core, 1); coat(k, G, face, text, s, yy, d + 0.008, hh, q, -hh * 0.016, 0, dead); } }
  else { paint(dull, 1); coat(k, 'roofkit', face, text, s, yy, d - 0.015, hh, q); paint(tube, lod ? 1 : 0.6); coat(k, G, face, text, s, yy, d, hh, q, 0, 0, dead); if (!lod) { paint(core, 1); coat(k, G, face, text, s, yy, d + 0.006, hh, q, -hh * 0.014, 0, dead); paint(tube, 0.6); coat(k, G, face, text, s, yy, d + 0.01, hh, q, -hh * 0.034, 0, dead); } if (hh > 1.15) { paint(tube.map((v) => v * (lamp.gain ? 0.72 : 0.36) + 0.012) as V3, 1); coat(k, G, face, text, s, yy, d + 0.015, hh, q, -hh * 0.05, 0, dead); } /* (a big letter carries three or four tubes side by side: from the street its face is lit) */ else { paint(dull.map((v, i) => v + tube[i] * 0.03) as V3, 1); coat(k, 'roofkit', face, text, s, yy, d + 0.015, hh, q, -hh * 0.055); } }
  // the glow behind: strongest along the letters, gone about a letter's height away
  const p = WRITES ? 0.07 : 0.24, m = d - back, r = Math.min(1.7, hh * 0.6), f = Math.max(tube[0], 0.25); k.rgb = [p * Math.min(1, f), Math.min(1, tube[1] / f / 0.74), Math.min(1, tube[2] / f / 0.45)];
  for (const [y0, y1, a, b] of [[yy, yy + hh, 0.06, 0.06], [yy + hh, yy + hh + r, 0.06, 0.42], [yy - r, yy, 0.42, 0.06]]) { k.uvMap = (_s, v) => [0, a + ((b - a) * (v - y0)) / (y1 - y0)]; for (let i = 0; i < 3; i++) k.wall('halo', s - W / 2, s + W / 2, y0 + ((y1 - y0) * i) / 3, y0 + ((y1 - y0) * (i + 1)) / 3, m); }
  for (const e of [-1, 1]) { const x0 = s + (e * W) / 2, x1 = x0 + e * r; k.uvMap = (u) => [0, 0.06 + (0.36 * Math.abs(u - x0)) / r]; for (let i = 0; i < 3; i++) { const u0 = x0 + (e * r * i) / 3, u1 = x0 + (e * r * (i + 1)) / 3; k.wall('halo', Math.min(u0, u1), Math.max(u0, u1), yy, yy + hh, m); } void x1; }
  k.rgb = null; k.uvMap = null; paint(null, 1);
}
/** a word written in lamps, one beside the other along every stroke, on a dark painted trough; now and then one is dead; `mark`: how it is switched (nodes.ts) */
export function bulbWord(k: Kit, text: string, s: number, y: number, d: number, h: number, room: number, col: V3, lod: Lod, mark: P2 = [0, 0], dead = 0.05, thick = false) { let run = 0; // (mark 1001: the lamps run, each its own step)
  const z = Math.min(1, room / strokeWidth(text, h)), x0 = s - (strokeWidth(text, h) * z) / 2, st = Math.max(0.17, h * (lod ? 0.115 : 0.085)), r = st * 0.36;
  strokes(text, h, h * 0.15, (q) => { const p = q.map(([u, v]) => [x0 + u * z, y + v] as P2); if (lod < 2) { paint([0.05, 0.045, 0.04], 1); k.poly('roofkit', p.map(([u, v]) => [u, v, d] as V3), [0, 0, 1]); } if (lod === 2) { paint(col, 0.7); k.uvMap = () => mark; k.poly(G, p.map(([u, v]) => [u, v, d + 0.03] as V3), [0, 0, 1]); k.uvMap = null; return; }
    // each stroke is a quad round its middle line: lamps along that line
    const a: P2 = [(p[0][0] + p[3][0]) / 2, (p[0][1] + p[3][1]) / 2], b: P2 = [(p[1][0] + p[2][0]) / 2, (p[1][1] + p[2][1]) / 2], l = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.round(l / st)); 
    for (let i = 0; i < n; i++) { const now: P2 = mark[1] === 1001 ? [run++, 1001] : mark; k.uvMap = () => now; const t = (i + 0.5) / n, u = a[0] + (b[0] - a[0]) * t, v = a[1] + (b[1] - a[1]) * t; for (const e of thick && l > 0 ? [-0.5, 0.5] : [0]) { const U = u - ((b[1] - a[1]) / (l || 1)) * st * e, V = v + ((b[0] - a[0]) / (l || 1)) * st * e; paint(rnd() < dead ? [0.12, 0.11, 0.09] : col, 0.85 + rnd() * 0.2); k.poly(G, [[U - r, V, d + 0.05], [U, V - r, d + 0.05], [U + r, V, d + 0.05], [U, V + r, d + 0.05]], [0, 0, 1]); } } k.uvMap = null; }); paint(null, 1);
}
/** what sixty weeks of weather leave on a painted board: the joints of its sheets, a faded sheet or two, rust and soot running from the top edge */
export function wear(k: Kit, a: number, e: number, y0: number, y1: number, d: number, field: V3 | null /* null: a picture, no one color to wrinkle */, lod: Lod) {
  if (lod === 2) return; const L = e - a, H = y1 - y0, n = Math.max(2, Math.round(L / 2.3)), m = Math.max(1, Math.round(H / 3.2)); k.uvMap = () => [0, 0];
  // wrinkles where the sheets were pasted: slivers a shade lighter or darker, most of them hanging from a joint
  if (!lod && field) for (let i = 0; i < Math.min(90, L * H * 0.22); i++) { const x = a + (rnd() < 0.6 ? Math.round(rnd() * n) / n : rnd()) * L + (rnd() - 0.5) * 0.3, y = y0 + rnd() * H, h = 0.3 + rnd() * 1.3, t = (rnd() - 0.5) * 0.5, w = 0.012 + rnd() * 0.03, f = rnd() < 0.5 ? 0.8 : 1.16, q: P2[] = [[x, y], [x + w, y], [x + w * 0.4 + t, y + h], [x + t, y + h]]; if (x < a + 0.1 || x + t < a + 0.1 || Math.max(x + w, x + w + t) > e - 0.1 || y + h > y1 - 0.05) continue; flat(k, 0, 0, q, d, [field[0] * f, field[1] * f, field[2] * f]); }
  k.uvMap = null; paint([0.06, 0.055, 0.05], 1); for (let i = 1; i < n; i++) { const x = a + (i * L) / n; k.wall('roofkit', x - 0.012, x + 0.012, y0, y1, d + 0.03); } for (let j = 1; j < m; j++) { const y = y0 + (j * H) / m; k.wall('roofkit', a, e, y - 0.012, y + 0.012, d + 0.03); }
  // rust runs down from the bolts of the frame, and creeps up from the foot where water stands
  if (!lod && lamp.gain) for (let i = 0; i < L * 1.5; i++) { const x = a + 0.05 + rnd() * (L - 0.1), up = rnd() < 0.3, w = 0.02 + rnd() * 0.05, h = (up ? 0.15 : 0.3) + rnd() * rnd() * (up ? 0.4 : 1.5), c = 0.7 + rnd() * 0.6, y = up ? y0 : y1; flat(k, 0, 0, up ? [[x - w * 0.8, y], [x + w * 0.7, y], [x + w * 0.3, y + h], [x - w * 0.2, y + h * 0.8]] : [[x - w, y], [x - w * 0.3, y - h], [x + w * 0.2, y - h * 0.86], [x + w, y]], d + 0.034, [0.11 * c, 0.038 * c, 0.012 * c]); }
  for (let i = 0; i < L / 1.6; i++) { const w = 0.25 + rnd() * 1.1, x = a + rnd() * (L - w), h = H * (0.15 + rnd() * 0.6); k.rgb = [0.35 + rnd() * 0.45, w, rnd()]; k.uvMap = (s, y) => [(s - x) / w, (y1 - y) / h]; k.wall('streak', x, x + w, y1 - h, y1, d + 0.036); k.rgb = null; k.uvMap = null; }
}
export interface Sitter { skin: V3; hair: V3; coat: V3; back?: V3; hat?: 'brim' | 'none' | 'scarf'; lip?: boolean; glasses?: boolean; long?: boolean; age?: number; turn?: 1 | -1 }
/** a head and shoulders as poster painters laid them in: five flat tones from one lamp, no line. Every sitter is an invented grown-up. In a square of 2 x 2 */
export function portrait(k: Kit, S: Sitter, x: number, y: number, u: number, d: number, lod: Lod) {
  const f = S.turn ?? 1; let z = 0; const tone = (c: V3, t: number): V3 => [c[0] * t, c[1] * t * (t < 1 ? 0.94 : 1), c[2] * t * (t < 1 ? 0.92 : 1)];
  const F = (p: P2[], c: V3) => { k.uvMap = () => [0, 0]; flat(k, x, y, p.map(([a, b]) => [a * f * u, b * u] as P2), d + z, c); k.uvMap = null; z += 0.0025; }, n = lod === 2 ? 8 : lod ? 16 : 26;
  // points on an egg between two angles, counter-clockwise
  const arc = (cx: number, cy: number, rx: number, ry: number, a: number, b: number, m = n): P2[] => Array.from({ length: m + 1 }, (_, i) => { const h = a + ((b - a) * i) / m; return [cx + rx * Math.cos(h), cy + ry * Math.sin(h)]; }), P = Math.PI;
  if (S.long) F([...arc(-0.03, 0.42, 0.46, 0.5, -0.2, P + 0.2), [-0.5, -0.45], [0.42, -0.42]], tone(S.hair, 0.7));
  F([[-1, -1], [1, -1], [0.92, -0.62], [0.62, -0.46], [0.24, -0.36], [-0.26, -0.36], [-0.66, -0.47], [-0.94, -0.64]], S.coat); F([[-1, -1], [-0.2, -1], [-0.14, -0.4], [-0.26, -0.36], [-0.66, -0.47], [-0.94, -0.64]], tone(S.coat, 0.55));
  F([[-0.2, -0.52], [0.16, -0.52], [0.18, -0.05], [-0.22, -0.05]], tone(S.skin, 0.5)); F([[-0.26, -0.36], [0.02, -0.72], [0.24, -0.36], [0.17, -0.3], [0.0, -0.5], [-0.2, -0.3]], S.long ? tone(S.skin, 0.8) : [0.72, 0.7, 0.64]); if (!S.long) F([[-0.05, -0.56], [0.06, -0.56], [0.1, -1], [-0.08, -1]], tone(S.coat, 1.9));
  // the face: jaw and brow in one outline, then the shadow side, the light on the cheek and forehead
  const jaw = S.long ? 0.24 : 0.29, face: P2[] = [[-0.11, -0.13], [0.12, -0.13], [jaw * 0.86, 0.0], [0.33, 0.24], [0.335, 0.5], ...arc(0, 0.5, 0.335, 0.32, 0.15, P - 0.15, 8), [-0.335, 0.5], [-0.33, 0.24], [-jaw * 0.86, 0.0]];
  F(arc(-0.345, 0.33, 0.05, 0.1, 0, 2 * P, 8).slice(0, -1), tone(S.skin, 0.55)); F(arc(0.345, 0.33, 0.05, 0.1, 0, 2 * P, 8).slice(0, -1), tone(S.skin, 0.85)); F(face, S.skin);
  F([[-0.11, -0.13], [0.0, -0.13], [-0.08, 0.02], [-0.13, 0.16], [-0.1, 0.33], [-0.16, 0.5], [-0.12, 0.72], [-0.2, 0.76], [-0.33, 0.55], [-0.33, 0.24], [-jaw * 0.86, 0.0]], tone(S.skin, 0.62)); F([[0.13, 0.12], [0.22, 0.08], [0.28, 0.22], [0.27, 0.32], [0.14, 0.27]], tone(S.skin, 1.22)); F([[0.0, 0.58], [0.2, 0.56], [0.22, 0.68], [0.05, 0.74]], tone(S.skin, 1.18));
  // sockets, whites, irises, lids; brows
  for (const e of [-1, 1]) { const c = e * 0.145; F([[c - 0.095, 0.36], [c + 0.095, 0.36], [c + 0.1, 0.44], [c, 0.475], [c - 0.1, 0.44]], tone(S.skin, e < 0 ? 0.42 : 0.62)); F([[c - 0.07, 0.392], [c - 0.02, 0.375], [c + 0.04, 0.378], [c + 0.075, 0.4], [c + 0.03, 0.428], [c - 0.03, 0.428]], tone([0.66, 0.63, 0.58], e < 0 ? 0.62 : 1)); F(arc(c + 0.018, 0.402, 0.026, 0.028, 0, 2 * P, 8).slice(0, -1), [0.05, 0.035, 0.03]); F([[c - 0.085, 0.4], [c + 0.0, 0.424], [c + 0.085, 0.405], [c + 0.03, 0.442], [c - 0.04, 0.442]], [0.045, 0.03, 0.025]); const b = S.long ? 0.018 : 0.034; F(e < 0 ? [[c - 0.11, 0.475], [c + 0.085, 0.462], [c + 0.08, 0.462 + b * 1.4], [c - 0.03, 0.505 + b]] : [[c - 0.085, 0.462], [c + 0.11, 0.475], [c + 0.03, 0.505 + b], [c - 0.08, 0.462 + b * 1.4]], tone(S.hair, 0.8)); }
  // nose: its dark side and foot, a light down the ridge; mouth
  F([[-0.045, 0.2], [0.0, 0.19], [0.012, 0.42], [-0.05, 0.4]], tone(S.skin, 0.55)); F([[-0.06, 0.18], [-0.02, 0.155], [0.03, 0.155], [0.065, 0.182], [0.03, 0.195], [-0.03, 0.195]], tone(S.skin, 0.45)); F([[0.004, 0.2], [0.03, 0.205], [0.022, 0.42], [0.006, 0.42]], tone(S.skin, 1.28));
  const lip = S.long ? ([0.42, 0.06, 0.05] as V3) : tone(S.skin, 0.6); F([[-0.1, 0.062], [0.0, 0.05], [0.105, 0.066], [0.03, 0.09], [0.0, 0.082], [-0.03, 0.09]], lip); F([[-0.08, 0.055], [-0.03, 0.022], [0.035, 0.022], [0.088, 0.058], [0.0, 0.048]], tone(lip, 1.3)); F([[-0.1, 0.062], [0.0, 0.047], [0.105, 0.066], [0.0, 0.057]], [0.06, 0.02, 0.02]); F([[-0.05, -0.02], [0.05, -0.02], [0.035, 0.0], [-0.035, 0.0]], tone(S.skin, 0.6));
  if (S.lip) F([[-0.13, 0.075], [0.0, 0.1], [0.135, 0.08], [0.06, 0.142], [0.0, 0.135], [-0.06, 0.142]], tone(S.hair, 0.8)); if ((S.age ?? 0) > 0.5) { for (const e of [-1, 1]) F(e > 0 ? [[0.07, 0.17], [0.13, 0.07], [0.14, 0.075], [0.08, 0.18]] : [[-0.08, 0.18], [-0.14, 0.075], [-0.13, 0.07], [-0.07, 0.17]], tone(S.skin, 0.5)); for (const q of [0.57, 0.62]) F([[-0.14, q], [0.14, q], [0.12, q + 0.009], [-0.12, q + 0.009]], tone(S.skin, 0.7)); }
  if (S.glasses) { for (const e of [-1, 1]) { const o = arc(e * 0.145, 0.4, 0.115, 0.092, 0, 2 * P, 12).slice(0, -1); o.forEach((q, i) => { const r = o[(i + 1) % 12], s = (v: P2): P2 => [e * 0.145 + (v[0] - e * 0.145) * 0.86, 0.4 + (v[1] - 0.4) * 0.84]; F([s(q), q, r, s(r)], [0.05, 0.04, 0.035]); }); } F([[-0.035, 0.4], [0.035, 0.4], [0.035, 0.42], [-0.035, 0.42]], [0.05, 0.04, 0.035]); }
  // hair or hat
  if (S.hat === 'brim') { F([[-0.56, 0.6], [0.0, 0.52], [0.58, 0.62], [0.36, 0.7], [-0.36, 0.7]], tone(S.coat, 0.6)); F([[-0.33, 0.66], [0.34, 0.68], [0.29, 1.0], [0.05, 0.95], [-0.25, 1.02]], S.coat); F([[-0.33, 0.66], [-0.02, 0.64], [-0.06, 0.96], [-0.25, 1.02]], tone(S.coat, 0.6)); F([[-0.33, 0.66], [0.34, 0.68], [0.33, 0.76], [-0.32, 0.74]], [0.04, 0.03, 0.03]); }
  else if (S.hat === 'scarf') { F([[-0.36, 0.56], [-0.2, 0.68], [0.0, 0.71], [0.2, 0.68], [0.36, 0.56], [0.36, 0.7], [0.2, 0.9], [0.0, 0.95], [-0.22, 0.9], [-0.37, 0.7]], [0.55, 0.13, 0.1]); }
  else { F([[-0.36, 0.42], [-0.31, 0.5], [-0.24, 0.66], [-0.06, 0.71], [0.12, 0.66], [0.27, 0.62], [0.34, 0.48], [0.37, 0.52], [0.35, 0.74], [0.18, 0.9], [-0.06, 0.94], [-0.28, 0.85], [-0.38, 0.66]], S.hair); F([[0.0, 0.76], [0.2, 0.72], [0.29, 0.68], [0.17, 0.83], [0.02, 0.87]], [S.hair[0] * 1.7 + 0.03, S.hair[1] * 1.6 + 0.02, S.hair[2] * 1.5 + 0.02]); F([[-0.38, 0.28], [-0.33, 0.28], [-0.31, 0.52], [-0.38, 0.66]], tone(S.hair, 0.7)); F([[0.33, 0.3], [0.375, 0.3], [0.37, 0.6], [0.31, 0.52]], S.hair); }
}
