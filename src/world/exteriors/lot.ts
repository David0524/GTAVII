/**
 * The 23rd Street fire site (game id 2814, S side of E 23rd east of Broadway): the buildings here burned on 17 October 1966 and
 * twelve firefighters died. The owner left it empty for about a decade (docs/plans/exteriors_slice.md), so in 1974 it is a vacant lot.
 * Plain on purpose (oversight, 2026-12-23): no signs, no jokes, nothing to find. A board fence with a locked pipe gate, cinders,
 * and the neighbours' party walls with what the missing houses left on them: floor lines and joist pockets, the plaster of the rooms
 * in their own old colours, flues, a tarred roof line, patched brick. Whether it was fenced in boards or chain link is unverified.
 * Existing materials only. World coordinates; y from the terrain.
 */
import { heightAt, terrainLoaded } from '../../shared/terrain';
import { frame, type Kit } from './kit';

type V3 = [number, number, number];
/** the lot's outline (x, z), the footprint without its bay windows */
export const LOT_RING: [number, number][] = [[47.9, -13.2], [95.08, -13.2], [95.12, 7.55], [73.54, 7.55], [73.54, 15.34], [55.9, 15.34], [47.9, -13.2]];
const ground = (x: number, z: number, oy: number) => (terrainLoaded() ? heightAt(x, z) + 0.15 : oy);
const hash = (n: number) => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };

/** what a party wall keeps of the house that stood against it. The frame runs along the wall, y up from the lot, d out into it. */
function ghostWall(k: Kit, L: number, H: number, old: number, floors: number, lod: 0 | 1 | 2, seed: number) {
  const fh = (old - 1.0) / floors, PLASTER: V3[] = [[1.75, 1.75, 1.6], [1.4, 1.55, 1.4], [1.7, 1.55, 1.42], [1.55, 1.5, 1.25], [1.35, 1.45, 1.5]]; // faded: old whitewash, green, pink, cream, blue
  k.grime = 0.95; k.wall('brick_soot', 0, L, -0.6, H, 0.04);
  k.grime = 0.85; k.box('stone', 0, L, H, H + 0.22, -0.3, 0.12, ['back']);
  if (lod === 2) { k.col = [1.8, 1.8, 1.6]; for (let f = 0; f < floors; f += 2) k.wall('stone', 1.5, L - 2, f * fh + 0.4, (f + 1) * fh - 0.2, 0.06); k.col = null; return; }
  const rooms = Math.max(2, Math.round(L / 4.6)), rw = L / rooms;
  for (let f = 0; f < floors; f++) {
    const y0 = 0.25 + f * fh, y1 = y0 + fh - 0.32;
    for (let r = 0; r < rooms; r++) {
      const q = hash(seed + f * 7.3 + r * 3.1), a = r * rw + 0.12, b = (r + 1) * rw - 0.12;
      if (q < 0.18) continue; // the plaster fell
      // what is left of a room: a few ragged islands of plaster in its own faded colour, brick between them; never the whole wall
      k.col = PLASTER[Math.floor(q * 97) % PLASTER.length]; const g1 = 0.7 + 0.22 * hash(seed + r * 5.7 + f), W = b - a, HH = y1 - y0;
      for (let c = 0; c < (lod === 0 ? 4 : 3); c++) {
        const cx = a + W * (0.12 + 0.76 * hash(seed + f * 11 + r * 23 + c * 5)), cy = y0 + HH * (0.2 + 0.7 * hash(seed + f * 19 + r * 3 + c * 13)), rx = W * (0.14 + 0.2 * hash(c * 7 + r + seed)), ry = HH * (0.16 + 0.26 * hash(c * 3 + f * 5 + seed)), n = lod === 0 ? 11 : 7;
        const ring: V3[] = Array.from({ length: n }, (_, i2) => { const t = (i2 / n) * Math.PI * 2, w = 0.62 + 0.5 * hash(seed + i2 * 3.7 + c * 17 + r * 31 + f * 41); return [Math.min(b, Math.max(a, cx + Math.cos(t) * rx * w)), Math.min(y1, Math.max(y0, cy + Math.sin(t) * ry * w)), 0.052 + c * 0.0015] as V3; });
        const ctr: V3 = [cx, cy, 0.052 + c * 0.0015]; for (let i2 = 0; i2 < n; i2++) k.poly('stone', [ctr, ring[i2], ring[(i2 + 1) % n]], [0, 0, 1], g1);
      }
    }
    k.col = null;
    // the floor: a broken mortar line, and on the near tiers the pockets the joists sat in
    k.grime = 0.45; k.wall('stone', 0.1, L - 0.1, y1 + 0.02, y1 + 0.14, 0.05);
    if (lod === 0) for (let s = 0.4; s < L - 0.3; s += 0.42) if (hash(seed + s * 9.1 + f) > 0.12) { k.grime = 0.12; k.wall('brick_soot', s, s + 0.09, y1 - 0.12, y1 + 0.1, 0.058); }
  }
  // the stair: the zigzag its strings and treads left in the plaster, floor to floor, turning back on itself
  { const s0 = L * 0.44, run = 2.9, st = lod === 0 ? 14 : 8;
    for (let f = 0; f < floors; f++) { const y0 = 0.25 + f * fh, dir = f % 2 ? -1 : 1, from = f % 2 ? s0 + run : s0;
      for (let q = 0; q < st; q++) { const s1 = from + (dir * run * q) / st, s2 = from + (dir * run * (q + 1)) / st, y = y0 + (fh * q) / st; k.col = [1.5, 1.45, 1.3]; k.grime = 0.62; k.wall('stone', Math.min(s1, s2), Math.max(s1, s2), y + 0.02, y + fh / st + 0.05, 0.06); k.col = [0.4, 0.38, 0.36]; k.wall('stone', Math.min(s1, s2), Math.max(s1, s2), y - 0.05, y + 0.02, 0.061); } }
    k.col = null; }
  // flues: two stacks opened to the air, black to the old roof
  for (const c of [L * 0.3, L * 0.72]) { k.col = [0.16, 0.155, 0.15]; k.grime = 1; k.wall('brick_soot', c - 0.24, c + 0.24, 1.4, old + 0.5, 0.062); k.col = [0.55, 0.6, 0.62]; for (const e of [-1, 1]) k.box('brick', c + e * 0.36 - 0.12, c + e * 0.36 + 0.12, 0.2, old + 0.7, 0.03, 0.14, ['back']); k.col = null; }
  // the roof line in tar, stepping up at a parapet, and later patching above and below it
  k.col = [0.5, 0.5, 0.5]; k.box('roof', 0, L * 0.62, old - 0.1, old + 0.16, 0.04, 0.09, ['back']); k.box('roof', L * 0.62, L, old + 0.55, old + 0.8, 0.04, 0.09, ['back']); k.box('roof', L * 0.62 - 0.12, L * 0.62 + 0.12, old - 0.1, old + 0.8, 0.04, 0.09, ['back']); k.col = null;
  for (let i = 0; i < 5; i++) { const s = hash(seed + i * 2.7) * (L - 3), y = 1 + hash(seed + i * 5.9) * (H - 4), w = 1 + hash(seed + i) * 2; k.grime = 0.8; k.col = [0.75, 0.85, 0.9]; k.wall('brick', s, s + w, y, y + 0.7 + hash(seed + i * 8.1) * 1.4, 0.066); k.col = null; }
  // rain from the coping
  for (let i = 0; i * 3.2 < L - 1; i++) { const s = i * 3.2 + hash(seed + i * 4.4), w = 1.1; k.rgb = [0.75, w, hash(seed + i)]; k.uvMap = (s2, y) => [(s2 - s) / w, (H - y) / 7]; k.wall('streak', s, s + w, H - 7, H, 0.072); k.rgb = null; k.uvMap = null; }
  k.grime = 1;
}

/** weathered boards, both sides, on posts; `gate` leaves the opening for one */
function fence(k: Kit, a: [number, number], b: [number, number], oy: number, lod: 0 | 1 | 2, seed: number, gate?: [number, number]) {
  const L = Math.hypot(b[0] - a[0], b[1] - a[1]), tx = (b[0] - a[0]) / L, tz = (b[1] - a[1]) / L, pw = lod === 0 ? 0.2 : lod === 1 ? 0.3 : 4;
  k.f = frame(a[0], oy, a[1], tx, tz, -tz, tx); k.resetState();
  const gy = (s: number) => ground(a[0] + tx * s, a[1] + tz * s, oy) - oy;
  for (let s = 0; s < L - 0.01; s += pw) {
    const e = Math.min(L, s + pw), m = (s + e) / 2; if (gate && m > gate[0] && m < gate[1]) continue;
    const q = hash(seed + s * 3.3), g = gy(m), top = g + 2.35 + (q - 0.5) * (lod === 2 ? 0 : 0.08), c = 0.11 + q * q * 0.15;
    k.col = [c, c * 0.84, c * 0.66]; k.grime = 1; k.box('roofkit', s + 0.004, e - 0.004, g - 0.1, top, -0.012, 0.012, ['left', 'right', 'bottom'], 1, 0.6);
  }
  if (lod < 2) for (let s = 0.1; s < L; s += 2.4) { const g = gy(s); if (gate && s > gate[0] && s < gate[1]) continue; k.col = [0.13, 0.12, 0.105]; k.box('roofkit', s - 0.05, s + 0.05, g, g + 2.3, -0.12, -0.012, ['bottom']); }
  if (gate) {
    const g = gy((gate[0] + gate[1]) / 2), mid = (gate[0] + gate[1]) / 2, y1 = g + 2.25;
    k.col = [0.2, 0.2, 0.195]; k.grime = 0.9;
    for (const s of [gate[0], gate[1]]) k.cyl('roofkit', s, 0, g - 0.1, y1 + 0.15, 0.045, 0.045, lod === 0 ? 8 : 5);
    for (const [p, q] of [[gate[0] + 0.08, mid - 0.03], [mid + 0.03, gate[1] - 0.08]]) {
      for (const s of [p, q]) k.bar('roofkit', [s, g + 0.1, 0], [s, y1, 0], 0.04);
      for (const y of [g + 0.1, g + 1.15, y1]) k.bar('roofkit', [p, y, 0], [q, y, 0], 0.035);
      if (lod < 2) for (let s = p + 0.13; s < q - 0.05; s += lod === 0 ? 0.13 : 0.26) k.bar('roofkit', [s, g + 0.1, 0], [s, y1, 0], 0.014);
    }
    k.col = [0.24, 0.2, 0.1]; k.box('roofkit', mid - 0.05, mid + 0.05, g + 1.0, g + 1.12, 0.02, 0.06, []); // chain and padlock
    k.col = [0.16, 0.155, 0.15]; k.box('roofkit', mid - 0.13, mid + 0.13, g + 1.12, g + 1.17, -0.05, 0.05, []);
  }
  k.col = null; k.grime = 1;
}

export function buildFireSite(k: Kit, oy: number, lod: 0 | 1 | 2) {
  // cinders and packed rubble: a grid lying on the terrain, tone drifting
  k.f = frame(0, oy, 0, 1, 0, 0, 1); k.resetState();
  const inside = (x: number, z: number) => { let c = false; for (let i = 0, j = LOT_RING.length - 2; i < LOT_RING.length - 1; j = i++) { const [xi, zi] = LOT_RING[i], [xj, zj] = LOT_RING[j]; if (zi > z !== zj > z && x < ((xj - xi) * (z - zi)) / (zj - zi) + xi) c = !c; } return c; };
  const st = lod === 2 ? 4 : 2;
  const y = (x: number, z: number) => ground(x, z, oy) - oy + 0.03;
  for (let x = 46; x < 96; x += st) for (let z = -14; z < 16; z += st) {
    if (![[0.5, 0.5], [0.1, 0.1], [0.9, 0.1], [0.1, 0.9], [0.9, 0.9]].some(([u, v]) => inside(x + u * st, z + v * st))) continue;
    // clipped to the outline's own straight edges: the front, the east wall and the backs; the Broadway side runs under the fence line
    const x0 = Math.max(x, 47.9 + Math.max(0, (z + 13.2) * 0.28) - 0.4), x1 = Math.min(x + st, z + st / 2 > 7.55 ? 73.5 : 95.08), z0 = Math.max(z, -13.2), z1 = Math.min(z + st, 15.34); if (x1 - x0 < 0.05 || z1 - z0 < 0.05) continue;
    const q = hash(x * 1.7 + z * 3.9), c = 0.32 + q * 0.2; k.col = [c, c * 1.0, c * 1.02]; k.grime = 1;
    k.poly('stone', [[x0, y(x0, z0), z0], [x0, y(x0, z1), z1], [x1, y(x1, z1), z1], [x1, y(x1, z0), z0]], [0, 1, 0]);
  }
  // a thin scatter of old brick
  if (lod < 2) for (let i = 0; i < (lod === 0 ? 170 : 60); i++) {
    const x = 49 + hash(i * 1.31) * 45, z = -12.4 + hash(i * 2.77) * 27; if (!inside(x, z) || !inside(x + 0.6, z + 0.6) || !inside(x - 0.6, z - 0.6)) continue;
    const r = hash(i * 7.7) * 3.14, g = ground(x, z, oy); k.f = frame(x, g, z, Math.cos(r), Math.sin(r), -Math.sin(r), Math.cos(r)); k.col = hash(i * 9.1) < 0.3 ? [0.9, 1.1, 1.2] : null; k.grime = 0.55 + hash(i) * 0.35;
    const w = hash(i * 3.3) < 0.75 ? 0.1 : 0.22; k.box('brick', -w, w, 0, 0.06 + hash(i * 5.1) * 0.07, -0.05, 0.05, ['bottom'], k.grime, k.grime * 0.7);
  }
  const gl = (x: number, z: number) => ground(x, z, oy);
  k.f = frame(95.08, gl(94, -3), -13.2, 0, 1, -1, 0); k.resetState(); ghostWall(k, 20.75, 22.3, 15.2, 4, lod, 3);
  k.f = frame(73.54, gl(64, 14), 15.34, -1, 0, 0, -1); k.resetState(); ghostWall(k, 19.4, 15.5, 11.6, 3, lod, 41);
  fence(k, [95.0, -13.1], [47.9, -13.1], oy, lod, 5, [21, 25]);
  fence(k, [47.9, -13.1], [55.9, 15.3], oy, lod, 77);
  fence(k, [73.6, 15.3], [73.6, 7.5], oy, lod, 131); fence(k, [73.6, 7.5], [95.0, 7.5], oy, lod, 199);
  k.f = frame(0, oy, 0, 1, 0, 0, 1); k.resetState();
}
