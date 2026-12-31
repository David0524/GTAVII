/**
 * What stands on the table before people who eat and drink (sim AgentView.sitting: plate, cup). Small plain shapes in the crowd's batch, like the
 * umbrellas: no object, no material, no picture. Interiors say where there is room; a seat without a place for one gets none.
 */
import type { BakedMesh } from './bakedPool';

type Mesh = BakedMesh & { tint: Uint8Array };
/** umbrella.ts TINTS, from 1 */
const CHINA = 11, COFFEE = 12, BREAD = 13, FRIES = 14, MEAT = 15, GREENS = 16, BEER = 17, FOAM = 18, STEEL = 7;

class Shape {
  private pos: number[] = []; private nrm: number[] = []; private tint: number[] = []; private idx: number[] = [];
  private v(x: number, y: number, z: number, nx: number, ny: number, nz: number, t: number) { const l = Math.hypot(nx, ny, nz) || 1; this.pos.push(x, y, z); this.nrm.push(nx / l, ny / l, nz / l); this.tint.push(t); return this.pos.length / 3 - 1; }
  /** a turned shape round (x, z): its outline from the bottom's rim up and in to the middle, [radius, height]; a last radius of 0 closes it */
  turn(line: [number, number][], n: number, t: number, x = 0, z = 0) {
    for (let k = 0; k < line.length - 1; k++) {
      const [r0, y0] = line[k], [r1, y1] = line[k + 1], nr = y1 - y0, ny = r0 - r1, ring = (r: number, y: number) => Array.from({ length: n }, (_, q) => { const a = (q / n) * Math.PI * 2; return this.v(x + Math.sin(a) * r, y, z + Math.cos(a) * r, Math.sin(a) * nr, ny, Math.cos(a) * nr, t); });
      const A = ring(r0, y0), B = r1 > 0 ? ring(r1, y1) : null, m = B ? -1 : this.v(x, y1, z, 0, 1, 0, t);
      for (let q = 0; q < n; q++) { const p = (q + 1) % n; if (B) this.idx.push(A[q], A[p], B[q], A[p], B[p], B[q]); else this.idx.push(A[q], A[p], m); }
    }
  }
  /** a block without its underside, turned by `a` */
  box(x: number, y: number, z: number, w: number, h: number, d: number, a: number, t: number) {
    const s = Math.sin(a), c = Math.cos(a), P = (u: number, y1: number, q: number, n: [number, number, number]) => this.v(x + u * c + q * s, y1, z - u * s + q * c, n[0] * c + n[2] * s, n[1], -n[0] * s + n[2] * c, t);
    const face = (p: [number, number, number][], n: [number, number, number]) => { const o = p.map((q) => P(q[0], q[1], q[2], n)); this.idx.push(o[0], o[1], o[2], o[0], o[2], o[3]); }, W = w / 2, D = d / 2, T = y + h;
    face([[-W, T, D], [W, T, D], [W, T, -D], [-W, T, -D]], [0, 1, 0]); face([[-W, y, D], [W, y, D], [W, T, D], [-W, T, D]], [0, 0, 1]); face([[W, y, -D], [-W, y, -D], [-W, T, -D], [W, T, -D]], [0, 0, -1]);
    face([[W, y, D], [W, y, -D], [W, T, -D], [W, T, D]], [1, 0, 0]); face([[-W, y, -D], [-W, y, D], [-W, T, D], [-W, T, -D]], [-1, 0, 0]);
  }
  done(): Mesh { const n = this.pos.length / 3; return { pos: Float32Array.from(this.pos), nrm: Float32Array.from(this.nrm), uv: new Float32Array(n * 2), ji: new Float32Array(n * 4), jw: Float32Array.from({ length: n * 4 }, (_, k) => (k & 3 ? 0 : 1)), cut: new Float32Array(n), idx: Uint16Array.from(this.idx), tint: Uint8Array.from(this.tint) }; }
}
/** a plate 23 cm across */
const plate = (s: Shape) => s.turn([[0.06, 0.001], [0.115, 0.018], [0.112, 0.02], [0.078, 0.009], [0, 0.009]], 16, CHINA);
const fork = (s: Shape) => s.box(-0.064, 0.021, 0, 0.007, 0.003, 0.15, 0.2, STEEL);

/** a sandwich cut in two, with fries */
const sandwich = () => { const s = new Shape(); plate(s); for (const [x, z, a] of [[-0.03, 0.03, 0.5], [-0.035, -0.035, 0.75]]) { s.box(x, 0.009, z, 0.085, 0.013, 0.05, a, BREAD); s.box(x, 0.022, z, 0.09, 0.009, 0.054, a, MEAT); s.box(x, 0.031, z, 0.088, 0.004, 0.056, a, GREENS); s.box(x, 0.035, z, 0.085, 0.014, 0.05, a, BREAD); } for (let k = 0; k < 9; k++) s.box(0.048 + ((k * 7) % 5) * 0.004, 0.009 + (k % 3) * 0.007, -0.045 + k * 0.011, 0.055, 0.008, 0.008, k * 1.3, FRIES); return s.done(); };
/** the hot plate: meat in its gravy, potatoes, greens */
const dinner = () => { const s = new Shape(); plate(s); s.turn([[0.044, 0.009], [0.04, 0.022], [0, 0.026]], 9, MEAT, -0.03, 0.02); s.turn([[0.032, 0.009], [0.024, 0.03], [0, 0.036]], 9, FOAM, 0.036, 0.028); s.turn([[0.034, 0.009], [0.026, 0.021], [0, 0.024]], 8, GREENS, 0.014, -0.042); fork(s); return s.done(); };
/** coffee in a thick cup on its saucer */
const coffee = () => { const s = new Shape(); s.turn([[0.04, 0.001], [0.073, 0.014], [0.07, 0.016], [0.03, 0.008], [0, 0.008]], 14, CHINA); s.turn([[0.026, 0.009], [0.036, 0.03], [0.04, 0.068], [0.0365, 0.068], [0.0355, 0.06]], 12, CHINA); s.turn([[0.0357, 0.06], [0, 0.06]], 12, COFFEE); s.box(0.047, 0.024, 0, 0.022, 0.03, 0.007, 0, CHINA); return s.done(); };
/** a glass of beer, drawn short */
const beer = () => { const s = new Shape(); s.turn([[0.027, 0.001], [0.034, 0.105]], 12, BEER); s.turn([[0.034, 0.105], [0.0355, 0.123], [0, 0.125]], 12, FOAM); return s.done(); };
export const SANDWICH = 0, DINNER = 1, COFFEE_CUP = 2, GLASS = 3;
export const WARE: (() => Mesh)[] = [sandwich, dinner, coffee, beer];

const EATS = /customer_(booth|counter)|banquet_guest|diner|restaurant|luncheon|cafeteria|coffee|patron/, DRINKS = /public_bar|bar_/;
/** what stands before this one: [ware, metres ahead, metres to the right]. Two in three have a plate, most a cup; some have only just sat down */
export function tableware(archetype: string, h: number, at: { plate?: [number, number]; cup?: [number, number] }): [number, number, number][] {
  const eats = EATS.test(archetype), out: [number, number, number][] = []; if (!eats && !DRINKS.test(archetype)) return out;
  if (at.plate && eats && h % 6 < 4) out.push([(h >>> 4) % 2 ? SANDWICH : DINNER, at.plate[0], at.plate[1]]);
  if (at.cup && (h >>> 8) % 8 < 7) out.push([eats ? COFFEE_CUP : GLASS, at.cup[0], at.cup[1]]);
  return out;
}
