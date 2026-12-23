/**
 * Shared low-poly rock dove (Columba livia), built procedurally: no asset, no licence (interiors 3 Dec, oversight: "the
 * pigeons read as little blocks; gameplay and sim use pigeons too: put it somewhere shared").
 *
 * pigeonGeometry(pose) returns plain arrays (positions, normals, vertex colours, indices) for one bird standing on y = 0,
 * facing +x, 0.32 m beak to tail and about 0.22 m tall (a real rock dove). Every pose has the SAME topology (vertex count and order), so a renderer can load 'stand'
 * as the base and the others as morph targets and blend between them for idles:
 *   stand  upright, wings folded
 *   peck   head down to the ground, tail up (feeding)
 *   preen  head turned back over the left wing
 *   flap   wings raised and spread (the start of a take-off, or a stretch)
 * Colours: blue-grey body, paler wings with two dark bars, a dark tail band, an iridescent green and purple neck, coral
 * feet, a dark beak with a pale cere, an orange eye. `detail` 'low' uses 6-sided rings instead of 8 (about 190 tris
 * instead of 270). See pigeonThree.ts for a three.js mesh with the morph targets.
 */
export type PigeonPose = 'stand' | 'peck' | 'preen' | 'flap';
export interface PigeonGeometry { positions: number[]; normals: number[]; colors: number[]; indices: number[] }
type V3 = [number, number, number];

const GREY: V3 = [0.5, 0.53, 0.6], PALE: V3 = [0.62, 0.65, 0.71], BAR: V3 = [0.2, 0.21, 0.25], TAIL: V3 = [0.24, 0.25, 0.29];
const NECK_G: V3 = [0.24, 0.46, 0.36], NECK_P: V3 = [0.42, 0.3, 0.5], HEAD: V3 = [0.4, 0.42, 0.49], BEAK: V3 = [0.16, 0.15, 0.15];
const CERE: V3 = [0.86, 0.85, 0.82], FOOT: V3 = [0.82, 0.42, 0.4], EYE: V3 = [0.92, 0.5, 0.12];

const POSE: Record<PigeonPose, { head: V3; headYaw: number; neckBend: number; tilt: number; wing: number }> = {
  stand: { head: [0.13, 0.25, 0], headYaw: 0, neckBend: 0, tilt: 0.12, wing: 0 },
  peck: { head: [0.2, 0.05, 0], headYaw: 0, neckBend: 1, tilt: -0.35, wing: 0 },
  preen: { head: [0.02, 0.22, 0.07], headYaw: 2.6, neckBend: 0.4, tilt: 0.1, wing: 0 },
  flap: { head: [0.14, 0.27, 0], headYaw: 0, neckBend: 0, tilt: 0.25, wing: 1 },
};

export function pigeonGeometry(pose: PigeonPose = 'stand', detail: 'high' | 'low' = 'high'): PigeonGeometry {
  const P = POSE[pose], S = detail === 'low' ? 6 : 8;
  const pos: number[] = [], col: number[] = [], idx: number[] = [];
  const vert = (p: V3, c: V3) => { pos.push(p[0], p[1], p[2]); col.push(c[0], c[1], c[2]); return pos.length / 3 - 1; };
  // body pitch about the hip (z axis through x = 0, y = 0.1)
  const tilt = (p: V3): V3 => { const c = Math.cos(P.tilt), s = Math.sin(P.tilt), x = p[0], y = p[1] - 0.1; return [x * c - y * s, 0.1 + x * s + y * c, p[2]]; };
  /** rings: [centre, ry, rz, colour(angle)] lofted in order; caps optional; returns nothing (writes to the arrays) */
  const loft = (rings: { c: V3; ry: number; rz: number; col: (a: number) => V3; axis?: V3 }[], capStart: boolean, capEnd: boolean) => {
    const base = pos.length / 3;
    for (const rg of rings) {
      // ring plane perpendicular to the local axis (default +x): build two perpendicular vectors
      const ax = rg.axis ?? [1, 0, 0], up: V3 = Math.abs(ax[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0];
      const u = norm(cross(up, ax)), v = norm(cross(ax, u));   // u ~ z, v ~ y for a +x axis
      for (let q = 0; q < S; q++) { const a = (q / S) * Math.PI * 2; const cy = Math.cos(a) * rg.ry, cz = Math.sin(a) * rg.rz; vert([rg.c[0] + v[0] * cy + u[0] * cz, rg.c[1] + v[1] * cy + u[1] * cz, rg.c[2] + v[2] * cy + u[2] * cz], rg.col(a)); }
    }
    for (let i = 0; i < rings.length - 1; i++) for (let q = 0; q < S; q++) { const a = base + i * S + q, b = base + i * S + ((q + 1) % S), c = a + S, d = b + S; idx.push(a, c, b, b, c, d); }
    const cap = (ri: number, end: boolean) => { const r0 = base + ri * S; const ctr = rings[ri].c; const ci = vert(ctr, rings[ri].col(0)); for (let q = 0; q < S; q++) { const a = r0 + q, b = r0 + ((q + 1) % S); if (end) idx.push(ci, b, a); else idx.push(ci, a, b); } };
    if (capStart) cap(0, false); if (capEnd) cap(rings.length - 1, true);
  };
  // body: tail base (x -0.12) to chest (x 0.08), a teardrop with a deep breast
  const bodyX = [-0.13, -0.08, -0.02, 0.03, 0.07, 0.095], bodyR = [[0.026, 0.024], [0.05, 0.045], [0.066, 0.058], [0.068, 0.058], [0.058, 0.05], [0.038, 0.034]];
  const bodyCol = (x: number) => (a: number) => (Math.cos(a) > 0.2 ? (x < -0.05 ? TAIL : x < 0.0 ? (Math.cos(a) > 0.6 ? BAR : PALE) : GREY) : GREY);
  loft(bodyX.map((x, i) => ({ c: tilt([x, 0.14 + (i === 4 ? -0.005 : 0), 0]), ry: bodyR[i][0], rz: bodyR[i][1], col: bodyCol(x) })), true, false);
  // neck and head: from the chest to the head position, bending down for a peck; head turned for a preen
  const chest = tilt([0.095, 0.15, 0]), head: V3 = P.head;
  const neckRings = 3;
  const necks = [] as { c: V3; ry: number; rz: number; col: (a: number) => V3; axis: V3 }[];
  for (let i = 0; i <= neckRings; i++) {
    const t = i / neckRings, bend = P.neckBend * Math.sin(t * Math.PI) * 0.04;
    const c: V3 = [chest[0] + (head[0] - chest[0]) * t + bend, chest[1] + (head[1] - chest[1]) * t + bend * 0.5, chest[2] + (head[2] - chest[2]) * t];
    necks.push({ c, ry: 0.032 - t * 0.008, rz: 0.03 - t * 0.008, col: (a) => (Math.sin(a * 2 + t * 3) > 0 ? NECK_G : NECK_P), axis: norm(sub(head, chest)) });
  }
  loft(necks, false, false);
  // the head: a short ellipsoid along the gaze direction, then the beak
  const gaze: V3 = [Math.cos(P.headYaw) * (pose === 'peck' ? 0.5 : 1), pose === 'peck' ? -0.85 : -0.05, Math.sin(P.headYaw)];
  const g = norm(gaze);
  const hp = (k: number): V3 => [head[0] + g[0] * k, head[1] + g[1] * k + 0.012, head[2] + g[2] * k];
  loft([{ c: hp(-0.018), ry: 0.016, rz: 0.016, col: () => HEAD, axis: g }, { c: hp(0.0), ry: 0.024, rz: 0.022, col: (a) => (Math.abs(Math.sin(a)) > 0.9 && Math.cos(a) > -0.2 ? EYE : HEAD), axis: g },
    { c: hp(0.016), ry: 0.02, rz: 0.018, col: () => HEAD, axis: g }, { c: hp(0.028), ry: 0.009, rz: 0.008, col: () => CERE, axis: g }], true, false);
  { const t0 = hp(0.028), tip = hp(0.05); const base = pos.length / 3; for (let q = 0; q < S; q++) { const a = (q / S) * Math.PI * 2; vert([t0[0] + 0.0001, t0[1] + Math.cos(a) * 0.006, t0[2] + Math.sin(a) * 0.006], BEAK); } const ti = vert(tip, BEAK); for (let q = 0; q < S; q++) idx.push(base + q, ti, base + ((q + 1) % S)); }
  // tail: a flattened fan behind the body, dark-tipped
  loft([{ c: tilt([-0.13, 0.14, 0]), ry: 0.012, rz: 0.03, col: () => GREY }, { c: tilt([-0.2, 0.125, 0]), ry: 0.008, rz: 0.042, col: () => TAIL }, { c: tilt([-0.235, 0.12, 0]), ry: 0.005, rz: 0.046, col: () => BAR }], false, true);
  // wings: flattened lofts along each flank (folded), raised and spread for 'flap'
  for (const side of [-1, 1]) {
    const lift = P.wing, rings = [] as { c: V3; ry: number; rz: number; col: (a: number) => V3; axis: V3 }[];
    const sh = tilt([0.05, 0.17, side * 0.05]);
    for (let i = 0; i < 4; i++) {
      const t = i / 3, along = -0.05 - t * 0.14;
      const fold: V3 = tilt([sh[0] + along * (1 - lift * 0.4), sh[1] - t * 0.01, side * (0.058 + t * 0.004)]);
      const spread: V3 = [sh[0] - t * 0.05, sh[1] + 0.06 + t * 0.12, side * (0.06 + t * 0.2)];
      const c: V3 = [fold[0] + (spread[0] - fold[0]) * lift, fold[1] + (spread[1] - fold[1]) * lift, fold[2] + (spread[2] - fold[2]) * lift];
      rings.push({ c, ry: (0.03 - t * 0.012) * (1 - lift * 0.6), rz: 0.008, col: () => (t > 0.25 && t < 0.6 ? BAR : t >= 0.9 ? TAIL : PALE), axis: lift > 0.5 ? norm([0, side * 0.8, -0.5 * side]) : [1, 0, 0] });
    }
    loft(rings, true, true);
  }
  // legs: two short coral tubes from the belly to the ground with a forward toe
  for (const side of [-1, 1]) {
    const top = tilt([0.0, 0.085, side * 0.022]), foot: V3 = [0.01, 0.0, side * 0.024];
    loft([{ c: top, ry: 0.006, rz: 0.006, col: () => FOOT, axis: norm(sub(foot, top)) }, { c: foot, ry: 0.005, rz: 0.005, col: () => FOOT, axis: norm(sub(foot, top)) }], false, false);
    loft([{ c: foot, ry: 0.004, rz: 0.005, col: () => FOOT }, { c: [foot[0] + 0.035, 0.003, foot[2]], ry: 0.003, rz: 0.004, col: () => FOOT }], false, true);
  }
  // true size (oversight scale check): a rock dove is 32 cm beak to tail; the construction above is 0.416 m long
  const S0 = 0.32 / 0.416; for (let i = 0; i < pos.length; i++) pos[i] *= S0;
  return { positions: pos, normals: normals(pos, idx), colors: col, indices: idx };
}

function cross(a: V3, b: V3): V3 { return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]; }
function sub(a: V3, b: V3): V3 { return [a[0] - b[0], a[1] - b[1], a[2] - b[2]]; }
function norm(a: V3): V3 { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; }
function normals(pos: number[], idx: number[]): number[] {
  const n = new Array(pos.length).fill(0);
  for (let i = 0; i < idx.length; i += 3) {
    const [a, b, c] = [idx[i], idx[i + 1], idx[i + 2]];
    const ab: V3 = [pos[3 * b] - pos[3 * a], pos[3 * b + 1] - pos[3 * a + 1], pos[3 * b + 2] - pos[3 * a + 2]], ac: V3 = [pos[3 * c] - pos[3 * a], pos[3 * c + 1] - pos[3 * a + 1], pos[3 * c + 2] - pos[3 * a + 2]];
    const f = cross(ab, ac);
    for (const v of [a, b, c]) { n[3 * v] += f[0]; n[3 * v + 1] += f[1]; n[3 * v + 2] += f[2]; }
  }
  for (let v = 0; v < n.length; v += 3) { const l = Math.hypot(n[v], n[v + 1], n[v + 2]) || 1; n[v] /= l; n[v + 1] /= l; n[v + 2] /= l; }
  return n;
}
