/** Shops' lit name boards, neon letters and lit sign bands as area lights: for the bake (scene.mts) and the light list (lights.mts). */
import type { GlowRect } from './scene.mts';
import type { PlannedSign } from '../../src/world/storefrontText';
import type { Arrays } from '../../src/world/exteriors/kit';

const Y = (c: number[]) => c[0] * 0.2126 + c[1] * 0.7152 + c[2] * 0.0722;
/** cd/m² of a glow of strength 1 in the exteriors' lists: a lit shop window, some 500 lux on goods that give back 40% (estimate) */
export const WINDOW_NIT = 65;
/** lumens of a metre of 15 mm sign tube at 30 mA by hue in degrees: makers' figures in the table of Flagstaff's zoning code, appendix 4 (lumens per foot x 3.28): red, orange, gold, green, turquoise, blue, purple, pink */
const TUBE: [number, number][] = [[0, 128], [30, 151], [50, 177], [120, 689], [175, 558], [225, 361], [275, 295], [330, 259], [360, 128]], TUBE_WHITE = 590;
export function tubeLumens(c: number[]): number {
  const m = Math.max(...c), lo = Math.min(...c), d = m - lo; if (!(d > 0)) return TUBE_WHITE;
  const h = 60 * (m === c[0] ? ((c[1] - c[2]) / d + 6) % 6 : m === c[1] ? (c[2] - c[0]) / d + 2 : (c[0] - c[1]) / d + 4), i = Math.max(1, TUBE.findIndex(([a]) => a >= h)), [a, p] = TUBE[i - 1], [b, q] = TUBE[i], k = Math.min(1, (d / m) * 2);
  return TUBE_WHITE + (p + ((q - p) * (h - a)) / (b - a) - TUBE_WHITE) * k; // (a pale colour goes over to white tube)
}
/** cd/m² of a plastic sign face lit from behind: the Lighting Research Center measured 100 to 450 on real ones; at 250 the corner of Fifth and W 23rd looks as the look critic's picture (2026-12-30) */
export const PANEL_NIT = 250;
export const lin = (hex: number) => [16, 8, 0].map((s) => { const v = ((hex >> s) & 255) / 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; });
/** a name board's flux in lumens; 0 for a painted one */
export function boardFlux(s: PlannedSign): { lm: number; rgb: number[]; tube: number } {
  if (!s.mode) return { lm: 0, rgb: [0, 0, 0], tube: 0 }; const neon = s.mode === 1, rgb = lin(neon ? s.letters : s.board), tube = neon ? 2.6 * 0.55 * s.h * s.text.replace(/\s/g, '').length : 0;
  return { lm: Math.min(BOARD_MOST, neon ? tubeLumens(rgb) * tube : Math.PI * PANEL_NIT * (Y(rgb) / Math.max(0.82, ...rgb)) * s.w * s.h * 0.8), rgb, tube };
}
/** a lit pane as drawn: the brightest white of a sign (0.82 in the exteriors' colors, FRANKLY ORANGE's) stands for PANEL_NIT, a dimmer or colored one gives in proportion, as colored plastic over white tubes does.
 *  At equal brightness for all colors Mercy's red roof letters threw more light than a street lamp each (2026-12-31) */
const drawn = (c: number[]): [number, number, number] => { const k = (PANEL_NIT / WINDOW_NIT) * Math.min(1 / 0.82, 1 / Math.max(1e-3, ...c)); return c.map((v) => v * k) as [number, number, number]; };
/** the most a name board gives, lumens: a green tube of the table's strength in twenty letters would outshine three street lamps */
const BOARD_MOST = 5000;
/** a color of this hue whose strength gives `nit` cd/m² on the shop windows' scale */
const strength = (rgb: number[], nit: number): [number, number, number] => { const k = nit / WINDOW_NIT / Math.max(1e-3, Y(rgb)); return rgb.map((c) => c * k) as [number, number, number]; };
/** a shop's lit name board as the bake takes it, or null */
export function boardGlow(s: PlannedSign): GlowRect | null {
  const { lm, rgb } = boardFlux(s); if (!(lm > 0) || !(Y(rgb) > 0)) return null;
  return { x: s.x + s.ox * 0.05, y: s.y, z: s.z + s.oz * 0.05, u: [(s.ax * s.w) / 2, 0, (s.az * s.w) / 2], v: [0, s.h / 2, 0], n: [s.ox, 0, s.oz], rgb: strength(rgb, lm / (Math.PI * s.w * s.h)) };
}
/** the separate pieces of a mesh: middle, size, first corner's colour and normal */
export function pieces(a: Arrays): { at: number[]; size: number[]; rgb: number[]; n: number[] }[] {
  const n = a.position.length / 3, up = Array.from({ length: n }, (_, i) => i), top = (i: number): number => { while (up[i] !== i) i = up[i] = up[up[i]]; return i; }, same = new Map<string, number>();
  for (let i = 0; i < n; i++) { const k = `${a.position[i * 3].toFixed(2)},${a.position[i * 3 + 1].toFixed(2)},${a.position[i * 3 + 2].toFixed(2)}`, j = same.get(k); if (j === undefined) same.set(k, i); else up[top(i)] = top(j); }
  for (let t = 0; t < a.index.length; t += 3) { up[top(a.index[t])] = top(a.index[t + 1]); up[top(a.index[t + 1])] = top(a.index[t + 2]); }
  const g = new Map<number, { lo: number[]; hi: number[]; i: number }>(); for (let i = 0; i < n; i++) { const k = top(i), b = g.get(k) ?? { lo: [1e9, 1e9, 1e9], hi: [-1e9, -1e9, -1e9], i }; for (let e = 0; e < 3; e++) { b.lo[e] = Math.min(b.lo[e], a.position[i * 3 + e]); b.hi[e] = Math.max(b.hi[e], a.position[i * 3 + e]); } g.set(k, b); }
  return [...g.values()].map((b) => ({ at: b.lo.map((v, e) => (v + b.hi[e]) / 2), size: b.lo.map((v, e) => b.hi[e] - v), rgb: [0, 1, 2].map((e) => a.color![b.i * 3 + e]), n: [0, 1, 2].map((e) => a.normal[b.i * 3 + e]) }));
}
/** lit panes of a front's glowing glass (material `globe`): flat, at least 0.4 m² and 0.3 m wide; bulbs, letters and tubes are smaller. PANEL_NIT each, in the color they are drawn */
export function litPanels(a: Arrays | undefined): GlowRect[] {
  if (!a) return []; const out: GlowRect[] = [];
  for (const p of pieces(a)) {
    const n = p.n, down = Math.abs(n[1]) > 0.9, w = down ? p.size[0] : Math.hypot(p.size[0], p.size[2]), h = down ? p.size[2] : p.size[1]; if (w * h < 0.4 || Math.min(w, h) < 0.3 || !(Y(p.rgb) > 0) || (!down && Math.abs(n[1]) > 0.1)) continue;
    const deep = down ? p.size[1] : Math.abs(n[0]) * p.size[0] + Math.abs(n[2]) * p.size[2] - 2 * Math.abs(n[0] * n[2]) * w; if (deep > 0.15) continue; // (a box or a globe, no pane)
    out.push({ x: p.at[0] + n[0] * 0.03, y: p.at[1] + n[1] * 0.03, z: p.at[2] + n[2] * 0.03, u: down ? [w / 2, 0, 0] : [(n[2] * w) / 2, 0, (-n[0] * w) / 2], v: down ? [0, 0, h / 2] : [0, h / 2, 0], n: down ? [0, Math.sign(n[1]), 0] : [n[0] / Math.hypot(n[0], n[2]), 0, n[2] / Math.hypot(n[0], n[2])], rgb: drawn(p.rgb) });
  }
  return out;
}
/** is this light already in a list, as a rectangle that covers its middle? (the exteriors' own lists come first) */
export const listed = (g: GlowRect, list: GlowRect[]): boolean => list.some((q) => { const d = [g.x - q.x, g.y - q.y, g.z - q.z], on = (e: number[]) => { const l = Math.hypot(...e) || 1; return Math.abs(d[0] * e[0] + d[1] * e[1] + d[2] * e[2]) / l < l + 0.2; }; return g.n[0] * q.n[0] + g.n[1] * q.n[1] + g.n[2] * q.n[2] > 0.8 && Math.abs(d[0] * q.n[0] + d[1] * q.n[1] + d[2] * q.n[2]) < 0.6 && on(q.u) && on(q.v); });
