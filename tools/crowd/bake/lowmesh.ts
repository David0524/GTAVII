/** Low mesh of a full-detail person for the baked crowd body: visible surface, welded, simplified, projected into the view atlas. */
import * as THREE from 'three/webgpu';
import { MeshoptSimplifier } from 'meshoptimizer';
import { JOINTS, crowdJoint } from '../../../src/characters/rig';
import { KIND } from '../../../src/characters/build/MeshBuilder';
import { CROWD_INDEX } from '../../../src/characters/crowd/bake';

export interface Soup { pos: Float32Array; nrm: Float32Array; ji: Uint8Array; jw: Float32Array; hair: Uint8Array; head: Uint8Array; /** what the hands hold: 1 + its number, 0: the person */ carry: Uint8Array; idx: Uint32Array }
export interface View { yaw: number; cx: [number, number, number]; half: [number, number]; rect: [number, number, number, number]; head: boolean; /** the picture of a held thing alone (Soup.carry) */ carry?: number }
const HEAD = new Set(['Head', 'jaw', 'eye_l', 'eye_r']);
/** at eye height: spectacles, whatever they are made of */
const NOT_FACE = new Set<number>([KIND.lens, KIND.metal, KIND.rubber, KIND.leather, KIND.cloth]);
const jIndex = new Map(JOINTS.map((j, i) => [j.name, i]));

const BARY: number[][] = []; for (let a = 0; a <= 5; a++) for (let b = 0; a + b <= 5; b++) BARY.push([(a + 0.1) / 5.3, (b + 0.1) / 5.3, (5 - a - b + 0.1) / 5.3]);
const PELVIS = jIndex.get('pelvis')!;

/** every drawn triangle in the rest pose (character space), bones mapped to the crowd skeleton */
export function collect(root: THREE.Object3D, hipY: number, eye: THREE.Vector3, held?: { mesh: THREE.Object3D; ranges: { v0: number; v1: number }[] }): Soup {
  root.updateMatrixWorld(true); const inv = root.matrixWorld.clone().invert(), P: number[] = [], N: number[] = [], J: number[] = [], W: number[] = [], H: number[] = [], HD: number[] = [], LASH: number[] = [], C: number[] = [], I: number[] = [], v = new THREE.Vector3();
  root.traverse((o) => {
    const m = o as THREE.SkinnedMesh; if (!m.isMesh || !m.visible) return;
    const g = m.geometry, p = g.attributes.position, n = g.attributes.normal, si = g.attributes.skinIndex, sw = g.attributes.skinWeight, m1 = g.attributes.m1, card = g.attributes.hkind, kinds = m1 && !g.attributes.tangent ? m1 : null, base = P.length / 3;
    const merged = !!g.attributes.tangent && !!m1 && m.name !== 'hair'; // head + hair in one draw: the face part is marked (7, 5) in m1
    if (m.name === 'hair' || /^hair(Beard|Shadow)/.test(m.name)) return; // brows, lashes, beards: they are in the picture
    const bones = m.isSkinnedMesh ? m.skeleton.bones.map((b) => jIndex.get(b.name) ?? -1) : null;
    for (let k = 0; k < p.count; k++) {
      v.fromBufferAttribute(p, k); if (m.isSkinnedMesh) m.applyBoneTransform(k, v); v.applyMatrix4(m.matrixWorld).applyMatrix4(inv); P.push(v.x, v.y, v.z);
      N.push(n.getX(k), n.getY(k), n.getZ(k)); C.push(held && m === held.mesh ? held.ranges.findIndex((r) => k >= r.v0 && k < r.v1) + 1 : 0);
      const lash = !!card && card.getX(k) > 0.5 && Math.abs(v.y - eye.y) < 0.022 && v.z > eye.z - 0.02; LASH.push(lash ? 1 : 0);
      const isHair = (!!card && card.getX(k) > 0.5 && !lash) || /^(hair(MH|Groom)|groom$)/.test(m.name) || (merged && !(Math.abs(m1.getX(k) - 7) < 0.1 && Math.abs(m1.getY(k) - 5) < 0.1)); H.push(isHair ? 1 : 0);
      let hw = 0, loose = 0; const js: number[] = [], ws: number[] = [];
      for (let c = 0; c < 4; c++) { let j = PELVIS, w = c === 0 ? 1 : 0; if (bones && si && sw) { j = bones[(si as any).getComponent(k, c)] ?? -1; w = (sw as any).getComponent(k, c); if (j < 0) { j = PELVIS; loose += w; } } if (HEAD.has(JOINTS[j].name)) hw += w; js.push(j); ws.push(w); }
      // skirts hang on spring bones the crowd has no copy of: pelvis at the waist, the nearer thigh taking over toward the hem
      if (loose > 0.5) { const d = Math.min(1, Math.max(0, (hipY - v.y) / 0.45)), t = Math.min(1, Math.max(0, v.x / 0.16 * 0.5 + 0.5)), q = t * t * (3 - 2 * t), leg = 0.75 * d; js.splice(0, 4, PELVIS, jIndex.get('thigh_l')!, jIndex.get('thigh_r')!, PELVIS); ws.splice(0, 4, 1 - leg, leg * q, leg * (1 - q), 0); }
      for (let c = 0; c < 4; c++) { J.push(CROWD_INDEX[crowdJoint(js[c])]); W.push(ws[c]); }
      HD.push(hw > 0.5 || isHair ? 1 : 0);
    }
    // for the hair mask picture (page.ts): which corners are hair
    m.userData.hh = Float32Array.from(H.slice(base));
    const ix = g.index!; for (let k = 0; k < ix.count; k += 3) {
      const a = ix.getX(k), b = ix.getX(k + 1), d = ix.getX(k + 2);
      if (LASH[a + base]) continue;
      // spectacles are in the picture; as mesh they crumple at this budget
      // (all three corners at the eyes and no wider than the face: a hat's side wall or low brim only starts there)
      if (kinds && HD[a + base] && NOT_FACE.has(Math.round(kinds.getX(a))) && [a, b, d].every((q) => { const o = (q + base) * 3, y = P[o + 1] - eye.y; return y > -0.045 && y < 0.034 && Math.abs(P[o]) < 0.095; })) continue;
      I.push(a + base, b + base, d + base);
    }
  });
  return { pos: Float32Array.from(P), nrm: Float32Array.from(N), ji: Uint8Array.from(J), jw: Float32Array.from(W), hair: Uint8Array.from(H), head: Uint8Array.from(HD), carry: Uint8Array.from(C), idx: Uint32Array.from(I) };
}

/** triangle ids nearest the viewer along -dir, orthographic */
function idBuffer(pos: Float32Array, idx: ArrayLike<number>, dir: THREE.Vector3, W: number, H: number, c: THREE.Vector3, hw: number, hh: number, nrm?: Float32Array) {
  const up = Math.abs(dir.y) > 0.9 ? new THREE.Vector3(0, 0, 1) : new THREE.Vector3(0, 1, 0), r = new THREE.Vector3().crossVectors(up, dir).normalize(), u = new THREE.Vector3().crossVectors(dir, r);
  const z = new Float32Array(W * H).fill(-1e9), id = new Int32Array(W * H).fill(-1), S = new Float32Array(pos.length);
  for (let k = 0; k < pos.length; k += 3) { const x = pos[k] - c.x, y = pos[k + 1] - c.y, w = pos[k + 2] - c.z; S[k] = ((x * r.x + y * r.y + w * r.z) / hw * 0.5 + 0.5) * W; S[k + 1] = (0.5 - (x * u.x + y * u.y + w * u.z) / hh * 0.5) * H; S[k + 2] = x * dir.x + y * dir.y + w * dir.z; }
  for (let t = 0; t < idx.length; t += 3) {
    const a = idx[t] * 3, b = idx[t + 1] * 3, d = idx[t + 2] * 3, ax = S[a], ay = S[a + 1], bx = S[b], by = S[b + 1], dx = S[d], dy = S[d + 1], A = (bx - ax) * (dy - ay) - (by - ay) * (dx - ax); if (Math.abs(A) < 1e-9) continue;
    if (nrm && (nrm[a] + nrm[b] + nrm[d]) * dir.x + (nrm[a + 1] + nrm[b + 1] + nrm[d + 1]) * dir.y + (nrm[a + 2] + nrm[b + 2] + nrm[d + 2]) * dir.z <= 0) continue; // linings lie on the cloth, turned away
    for (let y = Math.max(0, Math.ceil(Math.min(ay, by, dy) - 0.5)); y <= Math.min(H - 1, Math.floor(Math.max(ay, by, dy) - 0.5)); y++) for (let x = Math.max(0, Math.ceil(Math.min(ax, bx, dx) - 0.5)); x <= Math.min(W - 1, Math.floor(Math.max(ax, bx, dx) - 0.5)); x++) {
      const px = x + 0.5, py = y + 0.5, w1 = ((px - ax) * (dy - ay) - (py - ay) * (dx - ax)) / A, w2 = ((bx - ax) * (py - ay) - (by - ay) * (px - ax)) / A, w0 = 1 - w1 - w2; if (w0 < -1e-5 || w1 < -1e-5 || w2 < -1e-5) continue;
      const q = w0 * S[a + 2] + w1 * S[b + 2] + w2 * S[d + 2], o = y * W + x; if (q > z[o]) { z[o] = q; id[o] = t / 3; }
    }
  }
  return { id, z, S };
}

export interface Low { pos: Float32Array; nrm: Float32Array; uv: Float32Array; ji: Uint8Array; jw: Float32Array; cut: Float32Array; held: Uint8Array; idx: Uint32Array; stats: Record<string, number> }

export async function lowMesh(s: Soup, views: View[], AW: number, AH: number, budget: { head: number; body: number; held: number; hull: [number, number] }): Promise<Low> {
  await MeshoptSimplifier.ready;
  const solid: number[] = [], hairV: number[] = []; for (let t = 0; t < s.idx.length; t += 3) if (!s.hair[s.idx[t]]) solid.push(s.idx[t], s.idx[t + 1], s.idx[t + 2]); for (let v = 0; v < s.hair.length; v++) if (s.hair[v]) hairV.push(v);
  // visible from any of 42 directions
  let top = 0; for (let k = 1; k < s.pos.length; k += 3) top = Math.max(top, s.pos[k]);
  const lists = [0, 1].map((h) => { const l: number[] = [], at: number[] = []; for (let t = 0; t < solid.length; t += 3) if ((s.carry[solid[t]] ? 1 : 0) === h) { l.push(solid[t], solid[t + 1], solid[t + 2]); at.push(t / 3); } return [l, at] as const; });
  const seen = new Uint8Array(solid.length / 3), c = new THREE.Vector3(0, top / 2, 0); let dirs = 0;
  for (const [el, n] of [[0, 16], [0.6, 12], [-0.6, 12], [1.5707, 1]] as const) for (let k = 0; k < n; k++) { const a = k / n * Math.PI * 2, d = new THREE.Vector3(Math.sin(a) * Math.cos(el), Math.sin(el), Math.cos(a) * Math.cos(el)); dirs++; for (const [list, at] of lists) for (const q of idBuffer(s.pos, list, d, 640, 1024, c, 0.72, 1.15, s.nrm).id) if (q >= 0) seen[at[q]] = 1; }
  // (what is held was photographed apart: the body is whole behind it)
  const vis: number[] = []; for (let t = 0; t < seen.length; t++) if (seen[t]) vis.push(solid[t * 3], solid[t * 3 + 1], solid[t * 3 + 2]);
  // weld by position (0.1 mm): the picture carries the colour, so clothing and UV seams need no split
  const remap = new Map<string, number[]>(), P: number[] = [], N: number[] = [], src: number[] = [], idx: number[] = [];
  // (coincident sheets turned opposite ways stay apart: welded, their normals cancel)
  for (const v of vis) {
    const k = `${s.carry[v]},${Math.round(s.pos[v * 3] * 1e4)},${Math.round(s.pos[v * 3 + 1] * 1e4)},${Math.round(s.pos[v * 3 + 2] * 1e4)}`, at = remap.get(k) ?? remap.set(k, []).get(k)!;
    let n = at.find((q) => N[q * 3] * s.nrm[v * 3] + N[q * 3 + 1] * s.nrm[v * 3 + 1] + N[q * 3 + 2] * s.nrm[v * 3 + 2] > 0);
    if (n === undefined) { n = P.length / 3; at.push(n); P.push(s.pos[v * 3], s.pos[v * 3 + 1], s.pos[v * 3 + 2]); N.push(0, 0, 0); src.push(v); }
    for (let a = 0; a < 3; a++) N[n * 3 + a] += s.nrm[v * 3 + a]; idx.push(n);
  }
  for (let k = 0; k < N.length; k += 3) { const l = Math.hypot(N[k], N[k + 1], N[k + 2]) || 1; N[k] /= l; N[k + 1] /= l; N[k + 2] /= l; }
  const pos = Float32Array.from(P), nrm = Float32Array.from(N), out: number[] = [], part = [0, 0, 0], group = (v: number) => (s.carry[src[v]] ? 2 : s.head[src[v]]);
  // the head's cut edge at the neck stays: it tucks into the collar
  let low0 = 1e9; for (let v = 0; v < src.length; v++) if (s.head[src[v]]) low0 = Math.min(low0, pos[v * 3 + 1]);
  const neck = Uint8Array.from(src, (q, v) => (s.head[q] && pos[v * 3 + 1] < low0 + 0.025 ? 1 : 0));
  // where the head's part goes over into the body's (the head's own neck turns with our neck now): both sides keep that ring as it is. Each simplified by itself, the
  // ring no longer met, and there were dark gaps under the jaw
  const inHead = new Uint8Array(src.length), inBody = new Uint8Array(src.length); for (let t = 0; t < idx.length; t += 3) { const g = group(idx[t]); if (g < 2) for (let k = 0; k < 3; k++) (g ? inHead : inBody)[idx[t + k]] = 1; }
  const ring = Uint8Array.from(src, (_, v) => (inHead[v] && inBody[v] ? 1 : 0)); for (let v = 0; v < neck.length; v++) neck[v] |= ring[v];
  for (const h of [1, 0, 2]) {
    const ix: number[] = []; for (let t = 0; t < idx.length; t += 3) { const a = idx[t], b = idx[t + 1], d = idx[t + 2]; if (a === b || b === d || a === d) continue; if (group(a) === h) ix.push(a, b, d); }
    if (!ix.length) continue;
    const [r] = MeshoptSimplifier.simplifyWithAttributes(Uint32Array.from(ix), pos, 3, nrm, 3, [0.4, 0.4, 0.4], h === 1 ? neck : h === 0 ? ring : null, Math.min(ix.length, [budget.body, budget.head, budget.held][h] * 3), 0.05, h ? [] : ['Prune']); part[h] = r.length / 3; for (const q of r) out.push(q);
  }
  // hair hull: radius of the outer hair in each direction round the head, where there is hair
  const hull = { pos: [] as number[], nrm: [] as number[], idx: [] as number[] };
  if (hairV.length) {
    const hv = views.find((v) => v.head)!, o = new THREE.Vector3(...hv.cx).setY(hv.cx[1] + 0.02), [nu, nv] = budget.hull, bins: number[][] = Array.from({ length: nu * (nv + 1) }, () => []);
    for (const v of hairV) { const x = s.pos[v * 3] - o.x, y = s.pos[v * 3 + 1] - o.y, z = s.pos[v * 3 + 2] - o.z, r = Math.hypot(x, y, z), b = Math.acos(y / r) / Math.PI * nv, a = (Math.atan2(x, z) / (2 * Math.PI) + 1) % 1 * nu; for (const da of [0, 1]) for (const db of [0, 1]) bins[((Math.floor(a) + da) % nu) + nu * Math.min(nv, Math.floor(b) + db)].push(r); }
    const R = bins.map((b) => (b.length > 2 ? b.sort((x, y) => x - y)[Math.floor(b.length * 0.85)] : 0));
    // smooth over filled neighbours; the poles share one radius
    const R2 = R.map((r, i) => { if (!r) return 0; const u = i % nu, v = Math.floor(i / nu); let t = r * 2, w = 2; for (const [du, dv] of [[1, 0], [nu - 1, 0], [0, 1], [0, -1]]) { const vv = v + dv; if (vv < 0 || vv > nv) continue; const q = R[((u + du) % nu) + nu * vv]; if (q) { t += q; w++; } } return t / w; });
    const poleR = R2.slice(0, nu).filter(Boolean); for (let u = 0; u < nu; u++) R2[u] = poleR.length ? poleR.reduce((a, b) => a + b) / poleR.length : 0;
    for (let v = 0; v <= nv; v++) for (let u = 0; u < nu; u++) { const b = v / nv * Math.PI, a = u / nu * 2 * Math.PI, r = R2[u + nu * v], n = [Math.sin(a) * Math.sin(b), Math.cos(b), Math.cos(a) * Math.sin(b)]; hull.pos.push(o.x + n[0] * r, o.y + n[1] * r, o.z + n[2] * r); { const ny = Math.max(n[1], -0.05) + 0.3, l = Math.hypot(n[0], ny, n[2]); hull.nrm.push(n[0] / l, ny / l, n[2] / l); } }
    for (let v = 0; v < nv; v++) for (let u = 0; u < nu; u++) { const a = u + nu * v, b = (u + 1) % nu + nu * v, d = u + nu * (v + 1), e = (u + 1) % nu + nu * (v + 1); if (v > 0 && R2[a] && R2[b] && R2[d]) hull.idx.push(a, d, b); if (R2[b] && R2[d] && R2[e]) hull.idx.push(b, d, e); }
  }
  // all triangles together, then each picks a view
  const nS = pos.length / 3, AP = Float32Array.from([...pos, ...hull.pos]), AN = Float32Array.from([...nrm, ...hull.nrm]), T = Uint32Array.from([...out, ...hull.idx.map((i) => i + nS)]), nT = T.length / 3;
  const carryOf = (q: number) => (q >= nS ? 0 : s.carry[src[q]]), ofView = (v: View) => T.filter((_, k) => carryOf(T[k - (k % 3)]) === (v.carry ?? 0));
  const S = 2, buf = views.map((v) => idBuffer(AP, ofView(v), new THREE.Vector3(Math.sin(v.yaw), 0, Math.cos(v.yaw)), v.rect[2] * S, v.rect[3] * S, new THREE.Vector3(...v.cx), v.half[0], v.half[1]));
  const R = { pos: [] as number[], nrm: [] as number[], uv: [] as number[], ji: [] as number[], jw: [] as number[], cut: [] as number[], held: [] as number[], idx: [] as number[] }, made = new Map<string, number>(); let blind = 0;
  const headJ = CROWD_INDEX[6];
  for (let t = 0; t < nT; t++) {
    const tri = [T[t * 3], T[t * 3 + 1], T[t * 3 + 2]], isHull = tri[0] >= nS, isHead = isHull || s.head[src[tri[0]]] === 1;
    const n = new THREE.Vector3(); for (const v of tri) n.add(new THREE.Vector3(AN[v * 3], AN[v * 3 + 1], AN[v * 3 + 2])); n.normalize();
    let best = -1, bs = -9, bestAny = -1, ba = -9;
    views.forEach((v, k) => {
      if (v.head !== isHead || (v.carry ?? 0) !== carryOf(tri[0])) return;
      const f = n.x * Math.sin(v.yaw) + n.z * Math.cos(v.yaw), { S: sp, z } = buf[k], W = v.rect[2] * S, H = v.rect[3] * S; let see = 0;
      // points across the triangle: how many of them this view sees
      for (const b of BARY) { let x = 0, y = 0, d = 0; for (let e = 0; e < 3; e++) { const w = b[e]; x += sp[tri[e] * 3] * w; y += sp[tri[e] * 3 + 1] * w; d += sp[tri[e] * 3 + 2] * w; } const o = Math.floor(y) * W + Math.floor(x); if (x >= 0 && y >= 0 && x < W && y < H && z[o] - d < 0.012) see++; }
      // seen by no view (under the arm): the outline of the front or back picture, never a view with the arm in the way
      if ((v.carry || Math.abs(Math.cos(v.yaw)) > 0.5) && f > ba) { ba = f; bestAny = k; } const sc = f + (f > 0.15 ? 0.05 * (v.yaw === 0 ? 1 : 0) : 0); const side = Math.abs(Math.cos(v.yaw)) < 0.5; // an arm or a hand in front of the side view paints what is behind it: all points, or not at all
      if (see >= BARY.length * (side && !v.head ? 1 : 0.7) && f > 0.1 && sc > bs) { bs = sc; best = k; }
    });
    if (best < 0) { best = bestAny; blind++; }
    const v = views[best], sp = buf[best].S;
    for (const q of tri) { const key = `${q}|${best}`; let m = made.get(key); if (m === undefined) { m = R.pos.length / 3; made.set(key, m); R.pos.push(AP[q * 3], AP[q * 3 + 1], AP[q * 3 + 2]); R.nrm.push(AN[q * 3], AN[q * 3 + 1], AN[q * 3 + 2]); R.uv.push((v.rect[0] + sp[q * 3] / S) / AW, 1 - (v.rect[1] + sp[q * 3 + 1] / S) / AH); R.cut.push(isHull ? 1 : 0); R.held.push(carryOf(q) ? 1 : 0); for (let c = 0; c < 4; c++) { R.ji.push(isHull ? headJ : s.ji[src[q] * 4 + c]); R.jw.push(isHull ? (c ? 0 : 1) : s.jw[src[q] * 4 + c]); } } R.idx.push(m); }
  }
  return { pos: Float32Array.from(R.pos), nrm: Float32Array.from(R.nrm), uv: Float32Array.from(R.uv), ji: Uint8Array.from(R.ji), jw: Float32Array.from(R.jw), cut: Float32Array.from(R.cut), held: Uint8Array.from(R.held), idx: Uint32Array.from(R.idx),
    stats: { sourceTris: s.idx.length / 3, solid: solid.length / 3, visible: vis.length / 3, head: part[1], body: part[0], held: part[2], hull: hull.idx.length / 3, hairVerts: hairV.length, tris: nT, verts: R.pos.length / 3, blind, dirs } };
}
