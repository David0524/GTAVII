/**
 * Rows of benches along Madison Square's paths, end to end, backs to the grass, as in photographs of the parks in 1974 (docs/refs/vegetation.md).
 *   npx tsx tools/vegetation/benches.ts   writes public/vegetation/benches.json: [x, z, yaw] each, the shape of parks.json's own benches (sitter faces +z)
 * Each stands half a meter inside the paving and clear of trees, lamps, fences and the benches already there. Run again when the ground is laid anew.
 */
import fs from 'node:fs';
import { Lawns } from '../../src/vegetation/Lawn';

const read = (f: string) => { const b = fs.readFileSync(`public/vegetation/${f}`); return (Lawns as unknown as { parse(b: ArrayBuffer): { minX: number; minZ: number; w: number; h: number; mask: Uint8Array }[] }).parse(b.buffer.slice(b.byteOffset, b.byteOffset + b.length) as ArrayBuffer); };
const BOX = [-20, 140, -280, -30], X0 = BOX[0] - 10, Z0 = BOX[2] - 10, W = BOX[1] - BOX[0] + 20, H = BOX[3] - BOX[2] + 20, cell = (f: string) => { const o = new Float32Array(W * H); for (const a of read(f)) for (let j = 0; j < a.h; j++) for (let i = 0; i < a.w; i++) { const x = Math.floor(a.minX + i - X0), z = Math.floor(a.minZ + j - Z0); if (x >= 0 && z >= 0 && x < W && z < H && a.mask[j * a.w + i] > 127) o[z * W + x] = 1; } return o; };
const lawn = cell('lawns.bin'), walk = cell('walks.bin');
/** smooth over 1.5 m, so that a row follows the path and not the cells of its mask */
const soft = (g: Float32Array) => { let a = g; for (let p = 0; p < 3; p++) { const b = new Float32Array(a.length); for (let z = 1; z < H - 1; z++) for (let x = 1; x < W - 1; x++) { let s = 0; for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) s += a[(z + j) * W + x + i]; b[z * W + x] = s / 9; } a = b; } return a; };
const L = soft(lawn), at = (g: Float32Array, x: number, z: number) => { const u = x - X0 - 0.5, v = z - Z0 - 0.5, i = Math.floor(u), j = Math.floor(v); if (i < 0 || j < 0 || i + 1 >= W || j + 1 >= H) return 0; const f = u - i, k = v - j; return (g[j * W + i] * (1 - f) + g[j * W + i + 1] * f) * (1 - k) + (g[(j + 1) * W + i] * (1 - f) + g[(j + 1) * W + i + 1] * f) * k; };
const grad = (x: number, z: number) => { const gx = at(L, x + 0.8, z) - at(L, x - 0.8, z), gz = at(L, x, z + 0.8) - at(L, x, z - 0.8), l = Math.hypot(gx, gz); return l < 0.12 ? null : [-gx / l, -gz / l]; }; // from the grass to the path
const onto = (x: number, z: number): [number, number, number, number] | null => { for (let k = 0; k < 8; k++) { const g = grad(x, z); if (!g) return null; const d = at(L, x, z) - 0.5; if (Math.abs(d) < 0.02) return [x, z, g[0], g[1]]; x += g[0] * d * 2; z += g[1] * d * 2; } return null; };
const P = JSON.parse(fs.readFileSync('public/data/parks.json', 'utf8')) as { benches: number[][]; lamps: number[][]; trees: number[][]; rails: number[][] };
const inBox = (q: number[]) => q[0] > X0 && q[0] < X0 + W && q[1] > Z0 && q[1] < Z0 + H, old = P.benches.filter(inBox), posts = [...P.lamps.filter(inBox).map((q) => [q[0], q[1], 1.4]), ...P.trees.filter(inBox).map((q) => [q[0], q[1], q[2] >= 13 ? 1.5 : 1.1])];
const seg = (x: number, z: number, [a, b, c, d]: number[]) => { const dx = c - a, dz = d - b, t = Math.max(0, Math.min(1, ((x - a) * dx + (z - b) * dz) / (dx * dx + dz * dz || 1))); return Math.hypot(a + dx * t - x, b + dz * t - z); }, rails = P.rails.filter((r) => inBox([r[0], r[1]]));
const out: number[][] = [], PITCH = 1.92;
const bench = (x: number, z: number, row: number[][]): number[] | null => {
  const e = onto(x, z); if (!e) return null; const bx = e[0] + e[2] * 0.55, bz = e[1] + e[3] * 0.55;
  // room to walk past the knees: 2 m of paving in front, at the middle and both ends
  for (const s of [-0.9, 0, 0.9]) for (const f of [0.6, 1.3, 2]) if (at(walk, bx - e[3] * s + e[2] * f, bz + e[2] * s + e[3] * f) < 0.42) return null;
  if (posts.some(([a, b, r]) => Math.hypot(a - bx, b - bz) < r) || rails.some((r) => seg(bx, bz, r) < 0.7) || [...old, ...out].some((q) => !row.includes(q) && Math.hypot(q[0] - bx, q[1] - bz) < 2.5)) return null;
  return [+bx.toFixed(2), +bz.toFixed(2), +Math.atan2(e[2], e[3]).toFixed(3)];
};
let seed = 1974; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647, used = new Set<string>();
// from the middle of the square outward, so that the rows along its main walk come first
const starts: number[][] = []; for (let z = BOX[2] + 0.5; z < BOX[3]; z++) for (let x = BOX[0] + 0.5; x < BOX[1]; x++) starts.push([x, z]); starts.sort((a, b) => Math.hypot(a[0] - 88, a[1] + 138) - Math.hypot(b[0] - 88, b[1] + 138));
for (const [x, z] of starts) {
  if (out.length > 165) break;
  if (Math.abs(at(L, x, z) - 0.5) > 0.2 || used.has(`${Math.round(x / 4)},${Math.round(z / 4)}`)) continue; let e = onto(x, z); if (!e) continue;
  const want = 4 + Math.floor(rnd() * 5), row: number[][] = []; let turn = e;
  while (row.length < want && e) { const b = bench(e[0], e[1], row); if (!b || (row.length && (turn[2] * e[2] + turn[3] * e[3] < 0.985 || Math.abs(Math.hypot(b[0] - row[row.length - 1][0], b[1] - row[row.length - 1][1]) - PITCH) > 0.12))) break; row.push(b); turn = e; e = onto(e[0] - e[3] * PITCH, e[1] + e[2] * PITCH); }
  if (row.length < 3) continue; out.push(...row);
  for (const b of row) for (let i = -2; i <= 2; i++) for (let j = -2; j <= 2; j++) used.add(`${Math.round(b[0] / 4) + i},${Math.round(b[1] / 4) + j}`); // a breather between rows
}
fs.writeFileSync('public/vegetation/benches.json', JSON.stringify({ benches: out }) + '\n');
console.log(`${out.length} benches; within 45 m of (88, -160):`, out.filter((b) => Math.hypot(b[0] - 88, b[1] + 160) < 45).map((b) => b.join(' ')).join(' | '));
