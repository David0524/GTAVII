/**
 * Skirt bones for a skirt drawn in the body's own mesh (the crowd: kits and our pieces merged by assemble). That cloth hung
 * on the leg weights, so a stepping knee came through its front: 24 of 24 crowd women in skirts, near ring and mid
 * (tools/characters/skirt-poke.ts; oversight on board 163). Leads' kits, a mesh of their own, have had skirt bones all along.
 *
 * The bones take over joint slots the mesh can spare, so the skeleton keeps its length (a longer one is another program) and
 * the crowd atlas its size:
 *   near ring: the ten outer finger joints (their skin moves to the joint before them);
 *   crowd templates: root, spine_01 and the balls of the feet (to pelvis, spine_02 and foot): four bones, baked per frame.
 * ?oldskirt: the leg weights
 */
import { JOINT_INDEX as JI } from '../rig';
import { KIND, type GeoArrays } from './MeshBuilder';
import { skirtSkin, skirtCoord, evenDirs, SKIRT_SAMPLES, type GarmentAsset, type FitBody, type FitResult } from './garmentFit';

export const OLD_SKIRT = typeof location !== 'undefined' && location.search.includes('oldskirt');
export const OLD_HEM = typeof location !== 'undefined' && location.search.includes('oldhem');
/** how much lower an ankle-length crowd skirt hangs (m) */
const LONG = 0.05;
export type SkirtSkin = NonNullable<FitResult['skin']>;
/** clearance between cloth and leg (m), and the furthest a hem swings out for it */
export const SKIRT_GAP = 0.03, SKIRT_FLARE = 0.52;
/** seated: the cloth's own leg weights (vertices, joints, weights), which drape a long skirt over the knees */
export interface SkirtRig { skin: SkirtSkin; /** a long skirt (near ring): the depth under the pivot of its second joint, and the arc of cloth (m) each side it bends over */ low?: number; /** restNeeds */ rest: Float32Array; slots: number[]; seated: { v: Uint32Array; j: Uint16Array; w: Float32Array } }

const FINGERS = ['thumb', 'index', 'middle', 'ring', 'pinky'];
/** [slot joint, the joint its own skin moves to] */
const NEAR: [number, number][] = (['l', 'r'] as const).flatMap((s) => FINGERS.map((f) => [JI[`${f}_03_${s}`], JI[`${f}_02_${s}`]] as [number, number]));
/** (exported for the baked crowd bodies, crowd/bakedPool.ts) */
export const CROWD: [number, number][] = [[JI.root, JI.pelvis], [JI.spine_01, JI.spine_02], [JI.ball_l, JI.foot_l], [JI.ball_r, JI.foot_r]];
/** four bones, where a stride pushes: the front and the back of each leg */
export const CROWD_DIRS = [28, 152, 208, 332].map((d) => (d * Math.PI) / 180);

/** Reweights main's skirt cloth in place; null when there is none. joints: rest joints, as the mesh is built (lift included). */
export function rigSkirt(main: GeoArrays, joints: Float32Array, ring: 'near' | 'crowd', /** a draped kit: how its thighs stood (GarmentAsset.meta.hang) */ hang?: SkirtSkin['hang'] | null): SkirtRig | null {
  const P = main.position, n = main.vertexCount, hipY = (joints[JI.thigh_l * 3 + 1] + joints[JI.thigh_r * 3 + 1]) / 2;
  const cloth: number[] = [], leg: number[] = [];
  for (let v = 0; v < n; v++) {
    const k = main.m1[v * 4], y = P[v * 3 + 1], s = main.slot[v];
    if (y > hipY + 0.05 || y < 0.1) continue;
    if (k === KIND.cloth && s >= 1 && s <= 3) cloth.push(v); // (all the way down: the kits' hems hang past the outfit's nominal length)
    else if (k === KIND.skin || k === KIND.hosiery) leg.push(v);
  }
  if (cloth.length < 24) return null;
  // an ankle-length skirt in the mid ring: four bones leave the lifted ankle through the hem line behind. Its last 25 cm hang
  // LONG lower there, over the ankle. ?oldhem
  if (ring === 'crowd' && !OLD_HEM) {
    let hem = Infinity; for (const v of cloth) hem = Math.min(hem, P[v * 3 + 1]);
    if (hem < 0.3) for (const v of cloth) P[v * 3 + 1] -= Math.min(LONG, Math.max(0, hem - 0.06)) * Math.min(1, Math.max(0, (hem + 0.25 - P[v * 3 + 1]) / 0.25));
  }
  // past the knees one bone from hip to hem is a stiff cone panel: long skirts get four directions, jointed at the knee
  let bottom = Infinity; for (const v of cloth) bottom = Math.min(bottom, P[v * 3 + 1]);
  const kneeY = (joints[JI.calf_l * 3 + 1] + joints[JI.calf_r * 3 + 1]) / 2, long = ring === 'near' && !OLD_HEM && kneeY - bottom > 0.12, D = 4;
  const table = long ? NEAR.slice(0, D * 2) : ring === 'near' ? NEAR : CROWD, slots = table.map((x) => x[0]);
  const take = (ids: number[]) => {
    const pos = new Float32Array(ids.length * 3), sj = new Uint8Array(ids.length * 4), sw = new Uint8Array(ids.length * 4);
    ids.forEach((v, i) => { for (let c = 0; c < 3; c++) pos[i * 3 + c] = P[v * 3 + c]; for (let c = 0; c < 4; c++) { sj[i * 4 + c] = main.skinIndex[v * 4 + c]; sw[i * 4 + c] = Math.round(main.skinWeight[v * 4 + c] * 255); } });
    return { pos, sj, sw };
  };
  const c = take(cloth), l = take(leg);
  const body = { pos: l.pos, nrm: l.pos, joints, ids: Int32Array.from(leg.keys()), skinJ: l.sj, skinW: l.sw } as unknown as FitBody;
  // (a draped kit's cloth is few, large triangles: its radii are taken over them, not at their corners alone, or a knee went through between two)
  const at = new Map(cloth.map((v, i) => [v, i])), tri: number[] = []; for (let i = 0; i < main.index.length; i += 3) { const a = at.get(main.index[i]), b = at.get(main.index[i + 1]), d = at.get(main.index[i + 2]); if (a !== undefined && b !== undefined && d !== undefined) tri.push(a, b, d); }
  const skin = skirtSkin(c.pos, { sj: c.sj, sw: c.sw, idx: Uint32Array.from(tri), spread: true } as unknown as GarmentAsset, body, 1, long ? D : slots.length, 1, ring === 'near' && !long ? evenDirs(slots.length) : CROWD_DIRS); // (all of it: a share left on the leg pulled the cloth back inside)
  // a sample with no cloth vertex near it reads as open (9): sparse skirts had holes there, and a leg behind one never moved the
  // cloth. A skirt is closed all round: filled from round the hem, then from the sample above
  const R = skin.radius, B = skin.bones, low = long ? skin.pivot[1] - kneeY : undefined;
  for (let h = 0; h < SKIRT_SAMPLES; h++) {
    const row = Array.from(R.subarray(h * B, h * B + B));
    for (let k = 0; k < B; k++) if (row[k] > 5) {
      let a = 9, b = 9, da = 0, db = 0; for (let d = 1; d < B && a > 5; d++) { a = row[(k + d) % B]; da = d; } for (let d = 1; d < B && b > 5; d++) { b = row[(k + B - d) % B]; db = d; }
      R[h * B + k] = a > 5 ? (h ? R[(h - 1) * B + k] : 9) : (a * db + b * da) / (da + db);
    }
  }
  // the spared joints' skin moves on, then the cloth takes their slots
  const moved = new Map(table);
  for (let i = 0; i < n * 4; i++) { const to = moved.get(main.skinIndex[i]); if (to !== undefined) main.skinIndex[i] = to; }
  const NJ = skin.nj;
  const seated = { v: Uint32Array.from(cloth), j: new Uint16Array(cloth.length * 4), w: new Float32Array(cloth.length * 4) };
  cloth.forEach((v, i) => { for (let k = 0; k < 4; k++) { seated.j[i * 4 + k] = main.skinIndex[v * 4 + k]; seated.w[i * 4 + k] = main.skinWeight[v * 4 + k]; } });
  cloth.forEach((v, i) => { for (let k = 0; k < 4; k++) { const j = skin.sj[i * 4 + k]; main.skinIndex[v * 4 + k] = j >= NJ ? slots[j - NJ] : moved.get(j) ?? j; main.skinWeight[v * 4 + k] = skin.sw[i * 4 + k]; } });
  if (low !== undefined) cloth.forEach((v, i) => {
    // below the joint a direction's weight moves from its upper bone to its lower one
    const t0 = (skin.pivot[1] - c.pos[i * 3 + 1] - low) / (2 * LOW_BEND) + 0.5, t = t0 <= 0 ? 0 : t0 >= 1 ? 1 : t0 * t0 * (3 - 2 * t0); if (t === 0) return;
    const js: number[] = [], ws: number[] = [];
    for (let k = 0; k < 4; k++) { const j = main.skinIndex[v * 4 + k], w = main.skinWeight[v * 4 + k], b = slots.indexOf(j); if (!w) continue; if (b < 0 || b >= D) { js.push(j); ws.push(w); continue; } if (t < 1) { js.push(j); ws.push(w * (1 - t)); } js.push(slots[b + D]); ws.push(w * t); }
    for (let k = 0; k < 4; k++) { main.skinIndex[v * 4 + k] = js[k] ?? 0; main.skinWeight[v * 4 + k] = ws[k] ?? 0; }
  });
  // skin well up under the cloth can only be seen by coming through it: its triangles go (the kits' hide lists leave patches
  // of thigh in, the simplified LODs most). Near: 12 cm above the hem stays, for a low camera (7 under a long skirt's); crowd: 5 cm, and none inside an ankle-length skirt, whose hem reaches the shoe
  let hem = Infinity; for (const v of cloth) hem = Math.min(hem, P[v * 3 + 1]);
  const above = hem + (long ? 0.07 : ring === 'near' ? 0.12 : hem < 0.25 ? -0.06 : 0.05), isLeg = new Uint8Array(n);
  for (const v of leg) if (P[v * 3 + 1] > above && P[v * 3 + 1] < hipY) { let w = 0; for (let k = 0; k < 4; k++) { const j = main.skinIndex[v * 4 + k]; if (j === JI.thigh_l || j === JI.thigh_r || j === JI.calf_l || j === JI.calf_r || j === JI.pelvis) w += main.skinWeight[v * 4 + k]; } if (w > 0.5) isLeg[v] = 1; }
  const I = main.index; let o = 0;
  for (let i = 0; i < I.length; i += 3) { if (isLeg[I[i]] && isLeg[I[i + 1]] && isLeg[I[i + 2]]) continue; I[o++] = I[i]; I[o++] = I[i + 1]; I[o++] = I[i + 2]; }
  // and what stays drawn under the hem (a triangle across it) tucks in toward the leg's axis by up to 30%
  const tuck0 = hem + (ring === 'near' && !long ? 0.05 : long ? -0.045 : 0.01), tuck1 = above + (long ? 0 : 0.03); // (ankle-length and mid ring: from just under the hem, where a lifted calf met it)
  for (let v = 0; v < n; v++) {
    const y = P[v * 3 + 1]; if (y <= tuck0 || y >= hipY || (main.m1[v * 4] !== KIND.skin && main.m1[v * 4] !== KIND.hosiery)) continue;
    let wl = 0, wr = 0; for (let k = 0; k < 4; k++) { const j = main.skinIndex[v * 4 + k], w = main.skinWeight[v * 4 + k]; if (j === JI.thigh_l || j === JI.calf_l) wl += w; else if (j === JI.thigh_r || j === JI.calf_r) wr += w; }
    if (wl + wr < 0.5) continue;
    const L = wl > wr, a = (L ? JI.thigh_l : JI.thigh_r) * 3, b = (L ? JI.calf_l : JI.calf_r) * 3, c2 = (L ? JI.foot_l : JI.foot_r) * 3, up = y > joints[b + 1], p = up ? a : b, q = up ? b : c2;
    const t = Math.min(1, Math.max(0, (joints[p + 1] - y) / (joints[p + 1] - joints[q + 1] || 1))), k = 0.3 * Math.min(1, (y - tuck0) / Math.max(0.01, tuck1 - tuck0));
    P[v * 3] += (joints[p] + (joints[q] - joints[p]) * t - P[v * 3]) * k; P[v * 3 + 2] += (joints[p + 2] + (joints[q + 2] - joints[p + 2]) * t - P[v * 3 + 2]) * k;
  }
  if (o < I.length) { main.index = I.slice(0, o); main.triangleCount = o / 3; }
  if (hang) (skin as SkirtSkin).hang = hang;
  return { skin, low, rest: hang ? hungNeeds(skin, joints) : restNeeds(skin), slots, seated };
}
/** a draped skirt's needs: it was hung on a standing body and is bound to the rest pose's parted legs, which are no measure of its
 *  room. So the points are first turned to how the thighs stood when it was hung. (Counted as they were, the parted legs excused a
 *  striding thigh through a straight dress.) */
export function hungNeeds(skin: SkirtSkin, joints: ArrayLike<number>, lift = 0) {
  const pts = Float32Array.from(skin.pts);
  for (let i = 0; i < skin.ptsJ.length; i++) {
    const j = skin.ptsJ[i], s = j === JI.thigh_l || j === JI.calf_l ? 'l' : j === JI.thigh_r || j === JI.calf_r ? 'r' : null; if (!s) continue;
    const [qx, qy, qz, qw] = skin.hang?.[s] ?? [0, 0, 0, 1], h = JI[`thigh_${s}`] * 3, x = pts[i * 3] - joints[h], y = pts[i * 3 + 1] + lift - joints[h + 1], z = pts[i * 3 + 2] - joints[h + 2];
    const tx = 2 * (qy * z - qz * y), ty = 2 * (qz * x - qx * z), tz = 2 * (qx * y - qy * x);
    pts[i * 3] = joints[h] + x + qw * tx + qy * tz - qz * ty; pts[i * 3 + 1] = joints[h + 1] - lift + y + qw * ty + qz * tx - qx * tz; pts[i * 3 + 2] = joints[h + 2] + z + qw * tz + qx * ty - qy * tx;
  }
  const need = restNeeds({ ...skin, pts }); for (let i = 0; i < need.length; i++) need[i] = Math.min(need[i], 0.2);
  return need;
}

/** half the band of cloth a long skirt bends over at its second joint (m) */
const LOW_BEND = 0.16;
/** the angle from straight down at which the cloth along bone k sits, rho metres from the pivot; -1 past its hem (or none there) */
function clothAngle(k: number, rho: number, pivotY: number, R: Float32Array, H: Float32Array, B: number) {
  let r0 = 0, p0 = 0;
  for (let s = 0; s < SKIRT_SAMPLES; s++) {
    const r = R[s * B + k], d = pivotY - H[s]; if (r > 5) return -1;
    const q = Math.sqrt(r * r + d * d), p = Math.atan2(r, d);
    if (rho <= q) return s ? p0 + (p - p0) * Math.max(0, (rho - r0) / Math.max(1e-4, q - r0)) : p;
    r0 = q; p0 = p;
  }
  return rho < r0 + 0.03 ? p0 : -1;
}
/** a leg point in direction a (in bones), r out from the pivot's axis and d under it: the two bones it lies between swing out
 *  until the cloth blended across them clears it. A bone turns about the pivot, so the cloth that meets the point is the cloth
 *  as far from the pivot as the point is (a lifted thigh is high and far forward: comparing radii at one height left it out) */
export function clearLeg(out: Float32Array, a: number, r: number, d: number, pivotY: number, R: Float32Array, H: Float32Array, dirs: number[], cap: number, rest = 0, /** per bone, the room left between cloth and leg (rad), where no point asks */ room?: Float32Array) {
  const B = dirs.length;
  const k0 = Math.floor(a) % B, k1 = (k0 + 1) % B, w1 = a - Math.floor(a), w0 = 1 - w1, rho = Math.sqrt(r * r + d * d);
  let c0 = clothAngle(k0, rho, pivotY, R, H, B), c1 = clothAngle(k1, rho, pivotY, R, H, B);
  if (c0 < 0 && c1 < 0) return; if (c0 < 0) c0 = c1; if (c1 < 0) c1 = c0;
  const need = Math.atan2(r, d) - (c0 * w0 + c1 * w1) - rest; if (need <= 0) { if (room) { if (w1 < 0.75) room[k0] = Math.min(room[k0], -need); if (w1 > 0.25) room[k1] = Math.min(room[k1], -need); } return; }
  if (room) { if (w1 < 0.75) room[k0] = 0; if (w1 > 0.25) room[k1] = 0; }
  const s0 = Math.min(1, 2 * w0), s1 = Math.min(1, 2 * w1), span = (dirs[k1] - dirs[k0] + Math.PI * 2) % (Math.PI * 2),
    // (each bone pushes along its own direction: between two, the blend falls short by the cosines)
    ang = Math.min(cap, need / (w0 * s0 * Math.cos(w1 * span) + w1 * s1 * Math.cos(w0 * span)));
  out[k0] = Math.max(out[k0], ang * s0); out[k1] = Math.max(out[k1], ang * s1);
}

/** what clearLeg would ask of each point in the rest pose, where the cloth hangs clear as it is: the margin and the sampling's
 *  coarseness. Only what a pose asks beyond it swings the cloth (else a skirt stood out like a cone on a woman standing still) */
export function restNeeds(skin: SkirtSkin) {
  const { pts, pivot, radius: R, heights: H, dirs } = skin, B = dirs.length, out = new Float32Array(pts.length / 3);
  for (let i = 0; i < out.length; i++) {
    const x = pts[i * 3] - pivot[0], z = pts[i * 3 + 2] - pivot[2], d = pivot[1] - pts[i * 3 + 1]; if (d < 0.03) continue;
    // (asked of both bones alike, so the angle itself, not its split)
    const r = Math.sqrt(x * x + z * z) + SKIRT_GAP, a = skirtCoord(x, z, dirs), k0 = Math.floor(a) % B, k1 = (k0 + 1) % B, w1 = a - Math.floor(a), rho = Math.sqrt(r * r + d * d);
    let c0 = clothAngle(k0, rho, pivot[1], R, H, B), c1 = clothAngle(k1, rho, pivot[1], R, H, B); if (c0 < 0 && c1 < 0) continue; if (c0 < 0) c0 = c1; if (c1 < 0) c1 = c0;
    out[i] = Math.max(0, Math.atan2(r, d) - (c0 * (1 - w1) + c1 * w1));
  }
  return out;
}

/** how far a posture is from upright walking (0..1): thighs raised past a run's, or the pelvis tipped. The cloth then goes
 *  with the thighs (a lap, a lying body): it does not hang from the hips. */
export function lapWeight(cosThighL: number, cosThighR: number, pelvisUp: number) {
  const st = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
  return Math.max(st(0.42, 0.1, Math.min(cosThighL, cosThighR)), st(0.75, 0.45, pelvisUp));
}
/** near ring: puts the cloth on its leg weights (seated) or back on the skirt bones; `hung` keeps the latter */
export function seatSkirt(geo: { attributes: Record<string, unknown> }, rig: SkirtRig, sit: boolean, hung: { j: Uint16Array; w: Float32Array }) {
  type At = { getComponent(i: number, c: number): number; setComponent(i: number, c: number, x: number): void; needsUpdate: boolean };
  const J = geo.attributes.skinIndex as At, W = geo.attributes.skinWeight as At, { v, j, w } = rig.seated;
  for (let i = 0; i < v.length; i++) for (let c = 0; c < 4; c++) {
    if (sit) { hung.j[i * 4 + c] = J.getComponent(v[i], c); hung.w[i * 4 + c] = W.getComponent(v[i], c); }
    J.setComponent(v[i], c, (sit ? j : hung.j)[i * 4 + c]); W.setComponent(v[i], c, (sit ? w : hung.w)[i * 4 + c]);
  }
  J.needsUpdate = true; W.needsUpdate = true;
}
/** a skirt bone's share of the left thigh by its direction (sin of its angle; sideL: the sign of x on the left) */
export const thighShare = (sin: number, sideL: number) => Math.min(1, Math.max(0, 0.5 + sin * sideL * 0.8));

/**
 * The crowd's skirt bones for one baked frame: S holds the frame's skin matrices (3x4 rows per crowd joint, world x inverse
 * bind); writes the bones' into their slots. The collision half of SkirtBones (no spring: a baked loop has no history).
 */
export function bakeSkirt(S: Float32Array, idx: ArrayLike<number>, rig: SkirtRig, joints: Float32Array) {
  const { pivot, pts, ptsJ, radius: R, heights: H, bones: B } = rig.skin, at = (j: number) => idx[j] * 12;
  const xf = (o: number, x: number, y: number, z: number, out: number[]) => { for (let k = 0; k < 3; k++) out[k] = S[o + k * 4] * x + S[o + k * 4 + 1] * y + S[o + k * 4 + 2] * z + S[o + k * 4 + 3]; return out; };
  const piv = xf(at(JI.pelvis), pivot[0], pivot[1], pivot[2], [0, 0, 0]), p = [0, 0, 0], out = new Float32Array(B);
  let hmin = Infinity; for (const h of H) hmin = Math.min(hmin, h);
  const cap = Math.min(0.75, Math.atan2(SKIRT_FLARE, Math.max(0.2, pivot[1] - hmin)));
  for (let i = 0; i < ptsJ.length; i++) {
    xf(at(ptsJ[i]), pts[i * 3], pts[i * 3 + 1], pts[i * 3 + 2], p);
    const x = p[0] - piv[0], z = p[2] - piv[2], depth = piv[1] - p[1]; if (depth < 0.03) continue;
    clearLeg(out, skirtCoord(x, z, rig.skin.dirs), Math.sqrt(x * x + z * z) + SKIRT_GAP, depth, pivot[1], R, H, rig.skin.dirs, cap, rig.rest[i]);
  }
  const kn = [JI.thigh_l, JI.thigh_r].map((j, i) => { const c = i ? JI.calf_r : JI.calf_l, a = xf(at(j), joints[j * 3], joints[j * 3 + 1], joints[j * 3 + 2], [0, 0, 0]), b = xf(at(j), joints[c * 3], joints[c * 3 + 1], joints[c * 3 + 2], [0, 0, 0]); return (a[1] - b[1]) / (Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]) || 1); });
  const lap = lapWeight(kn[0], kn[1], S[at(JI.pelvis) + 5]), tl = at(JI.thigh_l), tr = at(JI.thigh_r), sideL = Math.sign(joints[JI.thigh_l * 3]) || 1;
  // a lap: a long skirt would stand out straight past the knees on the thighs' matrices (no knee in it): it shortens to just
  // past them (the near ring goes back to the leg weights: seatSkirt)
  const kneeY = (joints[JI.calf_l * 3 + 1] + joints[JI.calf_r * 3 + 1]) / 2, sy = Math.min(1, (pivot[1] - kneeY + 0.07) / Math.max(0.1, pivot[1] - hmin));
// ...and a wide hem gathers to a lap's width
  let hemR = 0; for (let k = 0; k < B; k++) hemR += Math.min(1, R[(SKIRT_SAMPLES - 1) * B + k]) / B;
  const long = sy < 0.9, sc = [long ? Math.min(1, 0.2 / hemR) : 1, long ? sy * 0.95 : sy, long ? Math.min(1, 0.1 / hemR) : 1]; // (z, front to back, is the lap's thickness)
  const lapM = (o: number, i: number, q: number) => (q < 3 ? S[o + i * 4 + q] * sc[q] : S[o + i * 4 + 3] + [0, 1, 2].reduce((t, c) => t + S[o + i * 4 + c] * pivot[c] * (1 - sc[c]), 0));
  const M = new Float32Array(B * 12);
  for (let k = 0; k < B; k++) {
    // rotation by -out about the tangent (cos th, 0, -sin th), about the pivot
    const th = rig.skin.dirs[k], ax = Math.cos(th), az = -Math.sin(th), c = Math.cos(-out[k]), s = Math.sin(-out[k]), t = 1 - c, o = k * 12;
    const r = [t * ax * ax + c, -s * az, t * ax * az, s * az, c, -s * ax, t * ax * az, s * ax, t * az * az + c], sh = thighShare(Math.sin(th), sideL);
    for (let i = 0; i < 3; i++) {
      const row = [r[i * 3], r[i * 3 + 1], r[i * 3 + 2], piv[i] - (r[i * 3] * pivot[0] + r[i * 3 + 1] * pivot[1] + r[i * 3 + 2] * pivot[2])];
      for (let q = 0; q < 4; q++) M[o + i * 4 + q] = row[q] * (1 - lap) + lap * (lapM(tl, i, q) * sh + lapM(tr, i, q) * (1 - sh));
    }
  }
  for (let k = 0; k < B; k++) S.set(M.subarray(k * 12, k * 12 + 12), at(rig.slots[k]));
}
