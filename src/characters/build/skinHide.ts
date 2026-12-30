/**
 * Body skin under cloth, in a mesh that holds both (the crowd: kits and our pieces merged by assemble). The kits' hide lists name
 * full-detail vertices; the simplified bodies keep whole triangles for one corner outside the list, and those cut through the
 * cloth: skin showed through the top on 75 of 80 mid-ring peds, 17 of 80 near (tools/characters/top-poke.ts; oversight on
 * board 165). A skin vertex counts as under when cloth facing the same way lies over it, at the vertex and 2 cm to at least three
 * sides (not at a hem's or a neckline's edge; one may miss: an armpit's fold, a gap in the simplified cloth). Triangles wholly under go; the rest tuck their covered corners in. ?oldskinhide
 */
import { JOINT_INDEX as JI } from '../rig';
import { SLICE_MS } from '../slice';
import { KIND, type GeoArrays } from './MeshBuilder';
import { mixWeights } from './garmentFit';

const OLD_FOLLOW = typeof location !== 'undefined' && location.search.includes('oldfollow');
export const OLD_SKIN_HIDE = typeof location !== 'undefined' && location.search.includes('oldskinhide');
/** cloth this far in front of the skin covers it, or this far behind it (the skin already came through) */
const OLD_COLLAR = typeof location !== 'undefined' && location.search.includes('collarflecks'), COLLAR_GAP = 0.008, WRIST_GAP = 0.024;
const ofHand = (['l', 'r'] as const).map((s) => new Set(Object.entries(JI).filter(([n]) => new RegExp(`^(hand|thumb|index|middle|ring|pinky).*_${s}$`).test(n)).map(([, i]) => i as number)));
const OLD_WRIST = typeof location !== 'undefined' && location.search.includes('oldwrist');
const OVER = 0.06, BEHIND = 0.05, SIDE = 0.02;

/** tint: covered skin that stays drawn (a triangle half under) takes the cloth's colour and kind (crowd templates: the shirt's simplified
 *  shoulder and armpit sink into it here and there, and it read as holes) */
export function hideSkinUnder(main: GeoArrays, joints: Float32Array, tint = false) { const g = hideSkinUnderSteps(main, joints, undefined, tint); for (;;) { const r = g.next(); if (r.done) return r.value; } }
/** kit: cloth drawn as a mesh of its own (the leads and the cast), its positions lifted by `lift` to stand with main's */
export function* hideSkinUnderSteps(main: GeoArrays, joints: Float32Array, kit?: { pos: Float32Array; nrm: Float32Array; idx: ArrayLike<number>; lift: number; /** its bone weights (0..1), for the skin under it */ sj?: ArrayLike<number>; sw?: ArrayLike<number>; /** leave the legs alone below this height: a skirt swings clear of them */ minY?: number; /** a woman's draped kit */ openNeck?: boolean; /** where a head of its own meets our neck (height) */ seam?: (x: number, z: number) => number }, tint = false): Generator<void, { dropped: number; tucked: number }> {
  const n = main.vertexCount, I = main.index, cell = 0.05; let P = main.position, N = main.normal, t0 = performance.now();
  if (kit) { const m = kit.pos.length; P = new Float32Array(n * 3 + m); P.set(main.position); P.set(kit.pos, n * 3); for (let i = n * 3 + 1; i < P.length; i += 3) P[i] += kit.lift; N = new Float32Array(n * 3 + m); N.set(main.normal); N.set(kit.nrm, n * 3); }
  const cloth: number[] = [], grid = new Map<number, number[]>();
  const key = (x: number, y: number, z: number) => (x + 64) * 65536 + (y + 64) * 256 + (z + 64);
  const add = (a0: number, b0: number, c0: number) => {
    const t = cloth.length; cloth.push(a0, b0, c0);
    const lo = [0, 0, 0], hi = [0, 0, 0];
    for (let k = 0; k < 3; k++) { const a = P[a0 * 3 + k], b = P[b0 * 3 + k], c = P[c0 * 3 + k]; lo[k] = Math.floor((Math.min(a, b, c) - 0.03) / cell); hi[k] = Math.floor((Math.max(a, b, c) + 0.03) / cell); }
    for (let x = lo[0]; x <= hi[0]; x++) for (let y = lo[1]; y <= hi[1]; y++) for (let z = lo[2]; z <= hi[2]; z++) { const k = key(x, y, z), g = grid.get(k); if (g) g.push(t); else grid.set(k, [t]); }
  };
  for (let i = 0; i < I.length; i += 3) { const v = I[i], s = main.slot[v]; if (main.m1[v * 4] !== KIND.cloth || s < 1 || s > 3) continue; add(I[i], I[i + 1], I[i + 2]); }
  if (kit) for (let i = 0; i < kit.idx.length; i += 3) { if ((i & 1535) === 0 && performance.now() - t0 > SLICE_MS) { yield; t0 = performance.now(); } add(kit.idx[i] + n, kit.idx[i + 1] + n, kit.idx[i + 2] + n); }
  if (!cloth.length) return { dropped: 0, tucked: 0 };
  let hit = -1, ht = -1, hu = 0, hw = 0; const cover = new Map<number, [number, number, number]>(), hits = tint ? new Int32Array(n).fill(-1) : null, cov = tint ? new Uint8Array(n) : null, bare = tint ? new Uint8Array(n) : null;
  // cloth over the point along the skin's normal? (cells along the ray, 5 cm each)
  const over = (x: number, y: number, z: number, dx: number, dy: number, dz: number) => {
    let last = -1;
    for (let s = -BEHIND; s <= OVER + 1e-6; s += 0.0275) {
      const k = key(Math.floor((x + dx * s) / cell), Math.floor((y + dy * s) / cell), Math.floor((z + dz * s) / cell)); if (k === last) continue; last = k;
      const g = grid.get(k); if (!g) continue;
      for (const t of g) {
        const a = cloth[t] * 3, b = cloth[t + 1] * 3, c = cloth[t + 2] * 3;
        if (N[a] * dx + N[a + 1] * dy + N[a + 2] * dz < 0.05) continue; // (a lining, or the shirt's side beside a bare arm)
        const e1x = P[b] - P[a], e1y = P[b + 1] - P[a + 1], e1z = P[b + 2] - P[a + 2], e2x = P[c] - P[a], e2y = P[c + 1] - P[a + 1], e2z = P[c + 2] - P[a + 2];
        const px = dy * e2z - dz * e2y, py = dz * e2x - dx * e2z, pz = dx * e2y - dy * e2x, det = e1x * px + e1y * py + e1z * pz; if (Math.abs(det) < 1e-14) continue;
        const tx = x - P[a], ty = y - P[a + 1], tz = z - P[a + 2], u = (tx * px + ty * py + tz * pz) / det; if (u < 0 || u > 1) continue;
        const qx = ty * e1z - tz * e1y, qy = tz * e1x - tx * e1z, qz = tx * e1y - ty * e1x, w = (dx * qx + dy * qy + dz * qz) / det; if (w < 0 || u + w > 1) continue;
        const d = (e2x * qx + e2y * qy + e2z * qz) / det; if (d > -BEHIND && d < OVER) { hit = cloth[t]; ht = t; hu = u; hw = w; return true; }
      }
    }
    return false;
  };
  /** how far the nearest cloth lies over the skin here, the inmost layer, any side of it (m; under 0 = the skin is through it) */
  const inmost = (x: number, y: number, z: number, dx: number, dy: number, dz: number) => {
    let best = Infinity, last = -1;
    for (let s = -0.03; s <= 0.051; s += 0.02) {
      const k = key(Math.floor((x + dx * s) / cell), Math.floor((y + dy * s) / cell), Math.floor((z + dz * s) / cell)); if (k === last) continue; last = k;
      for (const t of grid.get(k) ?? []) {
        const a = cloth[t] * 3, b = cloth[t + 1] * 3, c = cloth[t + 2] * 3;
        const e1x = P[b] - P[a], e1y = P[b + 1] - P[a + 1], e1z = P[b + 2] - P[a + 2], e2x = P[c] - P[a], e2y = P[c + 1] - P[a + 1], e2z = P[c + 2] - P[a + 2];
        const px = dy * e2z - dz * e2y, py = dz * e2x - dx * e2z, pz = dx * e2y - dy * e2x, det = e1x * px + e1y * py + e1z * pz; if (Math.abs(det) < 1e-14) continue;
        const tx = x - P[a], ty = y - P[a + 1], tz = z - P[a + 2], u = (tx * px + ty * py + tz * pz) / det; if (u < -0.02 || u > 1.02) continue;
        const qx = ty * e1z - tz * e1y, qy = tz * e1x - tx * e1z, qz = tx * e1y - ty * e1x, w = (dx * qx + dy * qy + dz * qz) / det; if (w < -0.02 || u + w > 1.02) continue;
        const d = (e2x * qx + e2y * qy + e2z * qz) / det; if (d > -0.025 && d < best) best = d;
      }
    }
    return best;
  };
  // the neck and the shoulders' top stay under a collar (assemble's keepNeck): the head's stitch lands on them
  const neckY = joints[JI.neck_01 * 3 + 1] - 0.07, minY = kit?.minY ?? -1, arms = new Set([JI.upperarm_l, JI.upperarm_r, JI.lowerarm_l, JI.lowerarm_r]);
  const under = new Int8Array(n).fill(-1); let coverAt: [number, number, number] | null = null;
  const isUnder = (v: number) => {
    if (under[v] >= 0) return under[v] === 1;
    const x = P[v * 3], y = P[v * 3 + 1], z = P[v * 3 + 2], dx = N[v * 3], dy = N[v * 3 + 1], dz = N[v * 3 + 2]; let ok = false;
    let j = main.skinIndex[v * 4], jw = main.skinWeight[v * 4]; for (let k = 1; k < 4; k++) if (main.skinWeight[v * 4 + k] > jw) { jw = main.skinWeight[v * 4 + k]; j = main.skinIndex[v * 4 + k]; }
    const low = y < neckY || arms.has(j);
    if (y > minY && (low || tint) && over(x, y, z, dx, dy, dz)) {
      const h0 = hit, c0: [number, number, number] = [ht, hu, hw]; if (cov) cov[v] = 1;
      // two directions across the normal: level, and the one square to it
      const h = Math.sqrt(dx * dx + dz * dz), ax = h > 0.1 ? dz / h : 1, az = h > 0.1 ? -dx / h : 0, bx = dy * az, by = dz * ax - dx * az, bz = -dy * ax;
let c = 0; for (const [sx, sy, sz] of [[ax, 0, az], [-ax, 0, -az], [bx, by, bz], [-bx, -by, -bz]]) if (over(x + sx * SIDE, y + sy * SIDE, z + sz * SIDE, dx, dy, dz)) c++;
      ok = low && !(kit?.openNeck && y > neckY - 0.2) ? c >= 3 : c === 4; if (ok && kit?.openNeck && y > neckY - 0.2) for (const [sx, sy, sz] of [[ax, 0, az], [-ax, 0, -az], [bx, by, bz], [-bx, -by, -bz]]) if (!over(x + sx * SIDE * 2, y + sy * SIDE * 2, z + sz * SIDE * 2, dx, dy, dz)) ok = false; /* (round an open neckline a wider margin: its cut skin edge showed inside the opening) */ coverAt = c0; if (hits && c === 4) hits[v] = h0; // (coloured only well inside the cloth: by a strap or a neckline it bled onto bare skin)
    }
    if (ok) cover.set(v, coverAt!); under[v] = ok ? 1 : 0; return ok;
  };
  let o = 0, dropped = 0; const tuck = new Set<number>();
  for (let i = 0; i < I.length; i += 3) {
    const a = I[i], b = I[i + 1], c = I[i + 2];
    if ((i & 63) === 0 && performance.now() - t0 > SLICE_MS) { yield; t0 = performance.now(); }
    if (main.m1[a * 4] === KIND.skin && main.m1[b * 4] === KIND.skin && main.m1[c * 4] === KIND.skin) {
      const ua = isUnder(a), ub = isUnder(b), uc = isUnder(c);
      if (ua && ub && uc) { dropped++; continue; }
      if (cov && bare && !(cov[a] && cov[b] && cov[c])) bare[a] = bare[b] = bare[c] = 1; // (reaches bare skin: keeps its colour)
      if (ua) tuck.add(a); if (ub) tuck.add(b); if (uc) tuck.add(c);
    }
    I[o++] = a; I[o++] = b; I[o++] = c;
  }
  if (o < I.length) { main.index = I.slice(0, o); main.triangleCount = o / 3; }
  // the neck and shoulder tops, which stay whole for the head's stitch: where a collar lies on them or in them they sink under its inmost layer
  // (skin came through the shirt collar in brown flecks on every wider neck). None within 4 cm of where the head begins. ?collarflecks
  // The wrist and the ankle too: they turn inside the cuff, and stood through it
  if (!OLD_COLLAR) {
    const nj = joints[JI.neck_01 * 3 + 1], seen = new Set<number>(), deep = new Map<number, number>(), up = kit?.lift ?? 0, hands = [JI.hand_l, JI.hand_r, JI.foot_l, JI.foot_r].map((h) => [joints[h * 3], joints[h * 3 + 1] + up, joints[h * 3 + 2]]);
    for (let i = 0; i < o; i++) {
      const v = I[i], x = P[v * 3], y = P[v * 3 + 1], z = P[v * 3 + 2]; if (seen.has(v)) continue; seen.add(v);
      if (main.m1[v * 4] !== KIND.skin || tuck.has(v)) continue;
      const wrist = hands.some((h) => Math.hypot(x - h[0], y - h[1], z - h[2]) < (h[1] < 0.3 ? 0.12 : 0.08));
      if (!wrist && (!kit || y < neckY - 0.06 || y > nj + 0.045 || (kit.seam && y > kit.seam(x, z) - 0.02) || arms.has(main.skinIndex[v * 4]))) continue;
      if ((i & 63) === 0 && performance.now() - t0 > SLICE_MS) { yield; t0 = performance.now(); }
      const gap = wrist ? WRIST_GAP : COLLAR_GAP, d = inmost(x, y, z, N[v * 3], N[v * 3 + 1], N[v * 3 + 2]); if (d < gap || (wrist && y < hands[2][1] + 0.1 && d < 0.045)) deep.set(v, (wrist && y < hands[2][1] + 0.1 ? 0.022 : Math.min(wrist ? 0.03 : 0.02, gap - d)) * (wrist ? 1 : Math.min(1, (nj + 0.045 - y) / 0.03, kit!.seam ? (kit!.seam(x, z) - 0.02 - y) / 0.02 : 1)));
    }
    // the wrist comes out of the cuff's own opening, narrow inside it and widening to the hand past its edge (sunk point by point it left a step
    // where the cuff ended, and the hand's edge lay over the cuff in teeth). ?oldwrist
    const inCuff: number[] = [];
    if (!OLD_WRIST) for (const s of [0, 1]) {
      const fj = s ? JI.lowerarm_r : JI.lowerarm_l, h = hands[s], D = [h[0] - joints[fj * 3], h[1] - joints[fj * 3 + 1] - up, h[2] - joints[fj * 3 + 2]], L = Math.hypot(D[0], D[1], D[2]); for (let k = 0; k < 3; k++) D[k] /= L;
      const e1 = [D[1], -D[0], 0], l1 = Math.hypot(e1[0], e1[1]) || 1; e1[0] /= l1; e1[1] /= l1; const e2 = [D[1] * e1[2] - D[2] * e1[1], D[2] * e1[0] - D[0] * e1[2], D[0] * e1[1] - D[1] * e1[0]];
      const at = (v: number) => { const q = [P[v * 3] - h[0], P[v * 3 + 1] - h[1], P[v * 3 + 2] - h[2]]; return [q[0] * D[0] + q[1] * D[1] + q[2] * D[2], q[0] * e1[0] + q[1] * e1[1] + q[2] * e1[2], q[0] * e2[0] + q[1] * e2[1] + q[2] * e2[2]]; };
      const C: number[][] = []; for (const v of new Set(cloth)) { const a = at(v); if (Math.abs(a[0]) < 0.09 && Math.hypot(a[1], a[2]) < 0.075) C.push(a); } if (C.length < 16) continue;
      const ts = C.map((a) => a[0]).sort((a, b) => a - b), end = ts[Math.floor(ts.length * 0.96)]; if (end < -0.05) continue; // (a sleeve that ends up the arm)
      // the rim in twelve directions, each at its own height: a cuff hangs aslant, and by its lowest side alone the opening came out 18 mm wide
      const tip = C.filter((a) => a[0] > end - 0.045), box = [1, 2].map((k) => [Math.min(...tip.map((a) => a[k])), Math.max(...tip.map((a) => a[k]))]), c = [(box[0][0] + box[0][1]) / 2, (box[1][0] + box[1][1]) / 2];
      const B = 12, R = new Float32Array(B).fill(9), E = new Float32Array(B).fill(-9), dirOf = (a: number[]) => Math.floor((Math.atan2(a[2] - c[1], a[1] - c[0]) / (2 * Math.PI) + 1.5) * B) % B;
      for (const a of tip) { const b = dirOf(a); E[b] = Math.max(E[b], a[0]); }
      const low = [...E].filter((x) => x > -1); let tilted = true; if (Math.max(...low) - Math.min(...low) < 0.02 || Math.min(box[0][1] - box[0][0], box[1][1] - box[1][0]) < 0.058) { // (a level cuff or a snug one: its last 14 mm all round)
        const near = tip.filter((a) => a[0] > end - 0.014); tilted = false; E.fill(end); c[0] = c[1] = 0; for (const a of near) { c[0] += a[1] / near.length; c[1] += a[2] / near.length; }
      }
      for (const a of tip) { const b = dirOf(a); if (a[0] > E[b] - 0.014) R[b] = Math.min(R[b], Math.hypot(a[1] - c[0], a[2] - c[1])); }
      const got = [...R].filter((x) => x < 9); if (got.length < 7) continue; const mean = got.reduce((a, b) => a + b, 0) / got.length; for (let b = 0; b < B; b++) { R[b] = Math.max(0.018, Math.min(R[b] < 9 ? R[b] : mean, mean * 1.25)); if (E[b] < -1) E[b] = end; }
      for (const v of seen) {
        if (main.m1[v * 4] !== KIND.skin) continue; const a = at(v); if (a[0] < end - 0.095 || a[0] > end + 0.05) continue; const x = a[1] - c[0], y = a[2] - c[1], q = Math.hypot(x, y); if (q > 0.09) continue;
        const f = (Math.atan2(y, x) / (2 * Math.PI) + 1.5) * B - 0.5, b = Math.floor(f), w = f - b, rim = E[b % B] * (1 - w) + E[(b + 1) % B] * w; if (a[0] < rim - 0.075 || a[0] > rim + 0.05) continue; if (a[0] < rim) { deep.delete(v); inCuff.push(v); }
        const room = R[b % B] * (1 - w) + R[(b + 1) % B] * w, most = room - (tilted ? 0.007 : 0.004) + Math.max(0, a[0] - rim) * 1.1; if (q <= most) continue;
        const k = most / q - 1; for (let i = 0; i < 3; i++) main.position[v * 3 + i] += (e1[i] * x + e2[i] * y) * k; deep.delete(v);
      }
    }
    for (const [v, d] of deep) for (let k = 0; k < 3; k++) main.position[v * 3 + k] -= N[v * 3 + k] * d;
    // inside the cuff the wrist keeps to the forearm, as the cuff does: a bent hand pushed its heel through the sleeve
    for (const [s, fore] of [[0, JI.lowerarm_l], [1, JI.lowerarm_r]] as const) {
      const h = hands[s], f = [joints[fore * 3], joints[fore * 3 + 1] + up, joints[fore * 3 + 2]], L = Math.hypot(h[0] - f[0], h[1] - f[1], h[2] - f[2]), D = [0, 1, 2].map((k) => (h[k] - f[k]) / L);
      for (const v of [...deep.keys(), ...inCuff]) {
        const t = (P[v * 3] - h[0]) * D[0] + (P[v * 3 + 1] - h[1]) * D[1] + (P[v * 3 + 2] - h[2]) * D[2]; if (Math.abs(t) > 0.08 || Math.hypot(P[v * 3] - h[0], P[v * 3 + 1] - h[1], P[v * 3 + 2] - h[2]) > 0.09) continue;
        const k = Math.min(1, Math.max(0, (0.055 - t) / 0.025)), J = main.skinIndex, W = main.skinWeight; let b = -1, w = 0; for (let c = 0; c < 4; c++) if (J[v * 4 + c] === fore) b = c;
        if (!k) continue; for (let c = 0; c < 4; c++) if (ofHand[s].has(J[v * 4 + c]) && W[v * 4 + c]) { const q = W[v * 4 + c] * k; W[v * 4 + c] -= q; w += q; if (b < 0 && !W[v * 4 + c]) { b = c; J[v * 4 + c] = fore; } } // (the thumb's share too: it held the skin by the cuff's edge)
        if (!w) continue; if (b < 0) { b = [0, 1, 2, 3].find((c) => !W[v * 4 + c]) ?? 0; J[v * 4 + b] = fore; } W[v * 4 + b] += w;
      }
    }
  }
  for (const v of tuck) for (let k = 0; k < 3; k++) main.position[v * 3 + k] -= N[v * 3 + k] * 0.022;
  // what is covered and still drawn moves with its cover, so no pose brings it through (garmentFit.ts mixWeights)
  if (!OLD_FOLLOW) for (const v of tuck) {
    const [t, u, w] = cover.get(v)!, tri = [cloth[t], cloth[t + 1], cloth[t + 2]], own = tri[0] < n;
    if (own) mixWeights(main.skinIndex as Uint16Array, main.skinWeight, v, main.skinIndex, main.skinWeight, 1, tri, [1 - u - w, u, w], 1);
    else if (kit?.sj && kit.sw) mixWeights(main.skinIndex as Uint16Array, main.skinWeight, v, kit.sj, kit.sw, 1, tri.map((x) => x - n), [1 - u - w, u, w], 1);
  }
  if (hits) for (const v of tuck) { const c = hits[v]; if (c < 0 || bare![v]) continue; for (let k = 0; k < 3; k++) { main.cA[v * 3 + k] = main.cA[c * 3 + k]; main.cB[v * 3 + k] = main.cB[c * 3 + k]; } for (let k = 0; k < 4; k++) { main.m0[v * 4 + k] = main.m0[c * 4 + k]; main.m1[v * 4 + k] = main.m1[c * 4 + k]; } }
  return { dropped, tucked: tuck.size };
}
