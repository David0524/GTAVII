/**
 * Is every room at street level closed? (oversight, 30 Dec: through Hanyang House's open door one saw the street on the right of the room.) Sight lines from inside
 * each cell and from the sidewalk through the street door, against what is drawn, as the game draws it: a cell's own faces that look at the eye, and beyond an
 * opening the cell behind it. A line that meets neither a face nor an opening has found a hole.
 *   npx tsx tools/interiors/closed.ts [unit ids | --story | --city] [--part 0/4]      exit 1 if there is a hole
 */
import type { BuiltInterior } from '../../src/interiors/spec';
import { buildRoom, everyRoom, Field, inside } from './clearance';
type V = [number, number, number];
export interface Hole { cell: string; at: V; eye: V; lines: number; from: string }

/** a cell's triangles that face the eye, found by a grid on the floor plan */
class Faces {
  private tri: Float32Array; private grid = new Map<number, number[]>();
  constructor(meshes: { position: ArrayLike<number>; normal: ArrayLike<number>; index: ArrayLike<number> }[]) {
    const T: number[] = []; for (const m of meshes) for (let i = 0; i < m.index.length; i += 3) { const [a, b, c] = [m.index[i] * 3, m.index[i + 1] * 3, m.index[i + 2] * 3], P = m.position; T.push(P[a], P[a + 1], P[a + 2], P[b], P[b + 1], P[b + 2], P[c], P[c + 1], P[c + 2], m.normal[a], m.normal[a + 1], m.normal[a + 2]); }
    this.tri = new Float32Array(T); for (let t = 0; t < T.length; t += 12) { const x = [T[t], T[t + 3], T[t + 6]], z = [T[t + 2], T[t + 5], T[t + 8]]; for (let i = Math.floor(Math.min(...x) - 0.01); i <= Math.floor(Math.max(...x) + 0.01); i++) for (let j = Math.floor(Math.min(...z) - 0.01); j <= Math.floor(Math.max(...z) + 0.01); j++) { const k = i * 65536 + j; (this.grid.get(k) ?? this.grid.set(k, []).get(k)!).push(t); } }
  }
  /** the nearest face looking at the eye, from t0 on */
  hit(o: V, d: V, t0: number, far: number): number {
    const T = this.tri; let best = Infinity, i = Math.floor(o[0] + d[0] * t0), j = Math.floor(o[2] + d[2] * t0); const si = d[0] > 0 ? 1 : -1, sj = d[2] > 0 ? 1 : -1, seen = new Set<number>(); let t = t0;
    for (let n = 0; n < 400 && t < far && t < best; n++) { for (const q of this.grid.get(i * 65536 + j) ?? []) { if (seen.has(q)) continue; seen.add(q); if (T[q + 9] * d[0] + T[q + 10] * d[1] + T[q + 11] * d[2] > -1e-4) continue;
        const ax = T[q], ay = T[q + 1], az = T[q + 2], e1x = T[q + 3] - ax, e1y = T[q + 4] - ay, e1z = T[q + 5] - az, e2x = T[q + 6] - ax, e2y = T[q + 7] - ay, e2z = T[q + 8] - az, px = d[1] * e2z - d[2] * e2y, py = d[2] * e2x - d[0] * e2z, pz = d[0] * e2y - d[1] * e2x, det = e1x * px + e1y * py + e1z * pz; if (Math.abs(det) < 1e-10) continue;
        const sx = o[0] - ax, sy = o[1] - ay, sz = o[2] - az, u = (sx * px + sy * py + sz * pz) / det; if (u < -0.002 || u > 1.002) continue; const qx = sy * e1z - sz * e1y, qy = sz * e1x - sx * e1z, qz = sx * e1y - sy * e1x, v = (d[0] * qx + d[1] * qy + d[2] * qz) / det; if (v < -0.002 || u + v > 1.002) continue; const w = (e2x * qx + e2y * qy + e2z * qz) / det; if (w > t0 - 1e-3 && w < best) best = w; }
      const ti = Math.abs(d[0]) < 1e-9 ? Infinity : ((si > 0 ? i + 1 : i) - o[0]) / d[0], tj = Math.abs(d[2]) < 1e-9 ? Infinity : ((sj > 0 ? j + 1 : j) - o[2]) / d[2]; if (ti < tj) { t = ti; i += si; } else { t = tj; j += sj; } }
    return best;
  }
}
/** where a line crosses an opening (a little wider than drawn, for frames and seams) */
function through(p: V[], o: V, d: V): number { const c: V = [0, 1, 2].map((k) => p.reduce((s, q) => s + q[k], 0) / p.length) as V, u = [0, 1, 2].map((k) => p[1][k] - p[0][k]), v = [0, 1, 2].map((k) => p[p.length - 1][k] - p[0][k]), n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], dn = n[0] * d[0] + n[1] * d[1] + n[2] * d[2]; if (Math.abs(dn) < 1e-7) return Infinity;
  const t = (n[0] * (c[0] - o[0]) + n[1] * (c[1] - o[1]) + n[2] * (c[2] - o[2])) / dn, h = [0, 1, 2].map((k) => o[k] + d[k] * t - c[k]), lu = Math.hypot(...u), lv = Math.hypot(...v); return Math.abs((h[0] * u[0] + h[1] * u[1] + h[2] * u[2]) / lu) <= lu / 2 + 0.06 && Math.abs((h[0] * v[0] + h[1] * v[1] + h[2] * v[2]) / lv) <= lv / 2 + 0.06 ? t : Infinity; }

export function holes(B: BuiltInterior, o: { yaws?: number } = {}): { holes: Hole[]; lines: number } {
  const cells = new Map(B.cells.map((c) => [c.id, c])), F = new Map<number, Faces>(), faces = (id: number) => F.get(id) ?? F.set(id, new Faces([cells.get(id)!.opaque, cells.get(id)!.glass].filter((m): m is NonNullable<typeof m> => !!m && !!m.index))).get(id)!;
  const gates = new Map<number, { to: number; pts: V[] }[]>(); for (const p of B.portals) for (const [a, b] of [[p.a, p.b], [p.b, p.a]]) if (a >= 0) (gates.get(a) ?? gates.set(a, []).get(a)!).push({ to: b, pts: p.pts as V[] });
  const out = new Map<string, Hole>(); let lines = 0; const Y = o.yaws ?? 48;
  const look = (cell: number, eye: V, from: string, yaws: [number, number]) => { for (let a = 0; a < Y; a++) for (const pitch of [-0.35, -0.12, 0.02, 0.2, 0.45]) { const w = yaws[0] + (yaws[1] - yaws[0]) * (a + 0.37) / Y, d: V = [Math.sin(w) * Math.cos(pitch), Math.sin(pitch), Math.cos(w) * Math.cos(pitch)]; lines++;
      let at = cell, t = 0; const been: number[] = []; for (let n = 0; n < 24; n++) { const c = cells.get(at); if (!c || c.outdoor) break; const hit = faces(at).hit(eye, d, t, 160); let best = Infinity, to = -2; for (const g of gates.get(at) ?? []) { const q = through(g.pts, eye, d); if (q > t + 1e-3 && q < best) { best = q; to = g.to; } }
        if (hit <= best + 0.35 && hit < Infinity) break; if (best === Infinity) { // out of the cell with nothing drawn
          if ((gates.get(at) ?? []).some((g) => g.to >= 0 && cells.has(g.to) && faces(g.to).hit(eye, d, t, 160) < 160 && ((q) => { const e = Math.min(...[0, 1, 2].map((k) => (Math.abs(d[k]) > 1e-9 ? Math.max((c.box[k] - eye[k]) / d[k], (c.box[k + 3] - eye[k]) / d[k]) : Infinity))); return Math.abs(q - e) < 0.6; })(faces(g.to).hit(eye, d, t, 160)))) break; // the jamb of an opening, drawn by the cell behind it
          let e = Infinity; for (const k of [0, 1, 2]) if (Math.abs(d[k]) > 1e-9) e = Math.min(e, Math.max((c.box[k] - eye[k]) / d[k], (c.box[k + 3] - eye[k]) / d[k])); const p = [0, 1, 2].map((k) => +(eye[k] + d[k] * Math.max(e, t)).toFixed(1)) as V, id = `${c.name}|${p.map((v) => Math.round(v)).join()}`, h = out.get(id); if (h) h.lines++; else out.set(id, { cell: c.name, at: p, eye: eye.map((v) => +v.toFixed(1)) as V, lines: 1, from }); break; }
        if (to < 0) break; been.push(at); at = to; t = best; } } };
  // from up to four places in each street-level cell where he can stand, reached from the street door, as far apart as the cell allows
  const s0 = inside(B), stand = s0 ? new Field(B.colliders).spread([s0]).all().filter((q) => q.c > 0.3 && q.p[1] > -1.2 && q.p[1] < 1.5) : [];
  for (const c of B.cells) { if (c.outdoor || c.variant || !c.opaque?.index?.length) continue; const own = (p: V) => !B.cells.some((q) => q !== c && !q.outdoor && !q.variant && q.box[3] - q.box[0] < c.box[3] - c.box[0] + 0.01 && (q.box[3] - q.box[0]) * (q.box[5] - q.box[2]) < 0.8 * (c.box[3] - c.box[0]) * (c.box[5] - c.box[2]) && [0, 2].every((k) => p[k] > q.box[k] - 0.3 && p[k] < q.box[k + 3] + 0.3) && p[1] > q.box[1] - 0.2 && p[1] < q.box[4]);   // a stair's compartment stands inside the hall's box: he is in the stair
    const mine = stand.filter(({ p }) => own(p) && p[0] > c.box[0] + 0.25 && p[0] < c.box[3] - 0.25 && p[2] > c.box[2] + 0.25 && p[2] < c.box[5] - 0.25 && p[1] > c.box[1] - 0.2 && p[1] < c.box[4] - 1.9); if (!mine.length) continue;
    const eyes: V[] = [mine[mine.length >> 1].p]; while (eyes.length < 4) { let b = 1.2, e: V | null = null; for (const { p } of mine) { const q = Math.min(...eyes.map((v) => Math.hypot(v[0] - p[0], v[2] - p[2]))); if (q > b) { b = q; e = p; } } if (!e) break; eyes.push(e); }
    for (const e of eyes) look(c.id, [e[0], e[1] + 1.6, e[2]], 'inside', [0, Math.PI * 2]); }
  for (const d of B.doors) if (d.street && d.cellA >= 0) { const c = Math.cos(d.yaw), s = Math.sin(d.yaw), mx = d.hinge[0] + c * d.w / 2, mz = d.hinge[2] - s * d.w / 2, inn = Math.abs(d.hinge[2]) < 2.5 ? 1 : 0; if (inn) for (const [q, r] of [[0, 0.75], [-0.5, 0.6], [0.5, 0.6]]) look(d.cellA, [mx + q * d.w * 0.8, d.hinge[1] + 1.6, mz + 0.12], 'the street door', [-r * 1.6, r * 1.6]); }
  // the street wall itself (its first 45 cm) is exteriors': glass, piers and the band over the windows; a seam of a line or two between trims is no hole
  return { holes: [...out.values()].filter((h) => h.lines > 2 && h.at[2] > 0.45).sort((a, b) => b.lines - a.lines), lines };
}

function main() {
  const A = process.argv.slice(2), [part, of] = (A.includes('--part') ? A[A.indexOf('--part') + 1] : '0/1').split('/').map(Number), ids = A.filter((a, i) => !a.startsWith('--') && A[i - 1] !== '--part'); let L = everyRoom(); if (ids.length) L = L.filter((e) => ids.includes(e.u.id)); else if (!A.includes('--city')) L = L.filter((e) => e.u.kind === 'hero'); L = L.filter((_, i) => i % of === part);
  let bad = 0, n = 0; const by = new Map<string, number>(); for (const e of L) { const r = holes(buildRoom(e), { yaws: A.includes('--city') ? 24 : 72 }); n += r.lines; if (!r.holes.length) continue; bad++; by.set(e.u.kind, (by.get(e.u.kind) ?? 0) + 1); console.log(`${e.u.id} (${e.u.kind}): ${r.holes.slice(0, 5).map((h) => `${h.lines} lines out of ${h.cell} at ${h.at.join()} from ${h.eye.join()} (${h.from})`).join('; ')}`); }
  console.log(`${L.length} units, ${n} sight lines, ${bad} units with a hole: ${[...by].map(([k, v]) => `${k} ${v}`).join(', ')}`); if (bad) process.exitCode = 1;
}
if (process.argv[1]?.endsWith('closed.ts')) main();
