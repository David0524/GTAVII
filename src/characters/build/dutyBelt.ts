import { MeshBuilder, KIND, type MatData, type GeoArrays } from './MeshBuilder';
import { JOINT_INDEX as JI } from '../rig';
import { lin } from './garments';
import { box } from './accessories';
import { buckle, cuffCase, figures, holster, metalOf } from './beltGear';

type V3 = [number, number, number];
const leather = (hex: string, gloss = 0.3): MatData => ({ cA: lin(hex), cB: lin(hex), m0: [0, 0, 0.45, gloss], m1: [KIND.leather, 0.1, 0.2, 0] });

/** a patrolman's shield, 4.6 x 5.4 cm: shouldered top, round flanks, a point below, a raised boss in the middle; generic, no crest or lettering. o: its back's middle; ex, ey, nz: across, up, out */
function shield(mb: MeshBuilder, o: V3, ex: V3, ey: V3, nz: V3, m: MatData, joint: number) {
  const half: [number, number][] = [[0, 1], [0.28, 0.9], [0.62, 0.98], [0.86, 0.78], [1, 0.42], [0.96, 0], [0.78, -0.42], [0.42, -0.78], [0, -1]], line = [...half, ...half.slice(1, -1).reverse().map(([x, y]): [number, number] => [-x, y])], N = line.length;
  const put = (x: number, y: number, z: number) => mb.vertex([0, 1, 2].map((k) => o[k] + ex[k] * x * 0.023 + ey[k] * y * 0.027 + nz[k] * z) as V3, null, [joint, 0, 0, 0], [1, 0, 0, 0], m);
  const b0 = mb.count, i0 = mb.indexCount;
  for (const [s, z] of [[1, 0], [1, 0.0016], [0.93, 0.0026], [0.8, 0.0019], [0.42, 0.0026], [0.36, 0.0042]]) for (const [x, y] of line) put(x * s, y * s, z); // back edge, front edge, raised rim, field, the boss
  put(0, 0, 0.005);
  for (let r = 0; r < 5; r++) for (let i = 0; i < N; i++) { const a = b0 + r * N + i, b = b0 + r * N + ((i + 1) % N); mb.tri(a, a + N, b); mb.tri(b, a + N, b + N); }
  for (let i = 0; i < N; i++) mb.tri(b0 + 5 * N + i, b0 + 6 * N, b0 + 5 * N + ((i + 1) % N));
  mb.computeNormals(b0, mb.count, i0);
}

/**
 * The duty belt over a uniform kit (oversight: "Sam Browne belt, .38 holster"): a 5.5 cm black leather band laid on the
 * fitted kit itself at its waistband (the kit's own radius, sampled per angle round the waist, 3 mm proud), a brass
 * buckle, belt keepers, and on police a closed holster at the right hip (the weapon rig puts the revolver there when
 * armed) and a cuff case at the left back. The 1974 NYPD had dropped the shoulder strap; the belt is the duty belt.
 * `pos`: the fitted kit's positions (pre-lift), `slot` its per-vertex tint slots (2 = trousers).
 */
export function dutyBelt(pos: Float32Array, slot: ArrayLike<number>, lift: number, police: boolean, pelvis: [number, number], colours?: { shirt: string; tie: string | null }, joints?: Float32Array, /** a draped shirt, with a collar and a tied tie of its own */ dressed = false): GeoArrays | null {
  const n = pos.length / 3;
  // the trousers' waistband: the top of the slot-2 vertices (98th percentile, not the max: a stray belt loop)
  // front and back sectors only: the suit's kept UV rects carry a sleeve fragment at the sides (in the shirt sleeve) whose
  // height lifted the percentile and the belt with it, above the waistband on a heavier man (shirt below the belt, seed 12)
  const ys: number[] = []; for (let v = 0; v < n; v++) if (slot[v] === 2 && Math.abs(pos[v * 3 + 2] - pelvis[1]) > Math.abs(pos[v * 3] - pelvis[0]) * 1.2) ys.push(pos[v * 3 + 1]);
  if (ys.length < 50) return null;
  ys.sort((a, b) => a - b);
  const yc = ys[Math.floor(ys.length * 0.98)] - 0.022, H = 0.0275;
  // centred on the pelvis joint: the slot-2 vertices at belt height aren't all trousers (the suit's kept UV rects carry a
  // sleeve fragment hidden in the shirt sleeve), and their mean sat 15 cm off to one side
  const cx = pelvis[0], cz = pelvis[1];
  // radius per angle: the outermost kit surface in the band (shirt bloused over the waistband included)
  const NA = 64, R = new Float32Array(NA);
  // trousers only (the sleeves hang at belt height: sampled with them the belt took the arms' radius), and nothing past
  // 1.4x the median (a stray pocket flap)
  const rs: number[] = [];
  for (let v = 0; v < n; v++) if (slot[v] === 2 && Math.abs(pos[v * 3 + 1] - yc) <= H + 0.006) { const r = Math.hypot(pos[v * 3] - cx, pos[v * 3 + 2] - cz); if (r < 0.25) rs.push(r); }
  rs.sort((a, b) => a - b); const rMax = (rs[rs.length >> 1] ?? 0.2) * 1.4;
  for (let v = 0; v < n; v++) {
    if ((slot[v] !== 2 && slot[v] !== 1 && slot[v] !== 5) || Math.abs(pos[v * 3 + 1] - yc) > H + (slot[v] === 2 ? 0.006 : 0.03)) continue; // the shirt bloused over the waistband too (under it, the belt was buried); the shirt's rows are ~4 cm apart, so its
    // vertices are taken 3 cm past the band: triangles crossing it from just outside showed through as gaps (board 123)
    // the cap only at the sides, where the sleeves hang: front and back, a draped shirt (women: garmentFit drapeFront) stands
    // further out than 1.4x the trousers and, skipped, showed through gaps in the band (board 123)
    { const ddx = Math.abs(pos[v * 3] - cx), ddz = Math.abs(pos[v * 3 + 2] - cz); if (Math.hypot(ddx, ddz) > (ddz > ddx * 1.5 ? 0.25 : rMax)) continue; }
    const dx = pos[v * 3] - cx, dz = pos[v * 3 + 2] - cz, a = Math.floor(((Math.atan2(dx, dz) + Math.PI) / (2 * Math.PI)) * NA) % NA;
    R[a] = Math.max(R[a], Math.hypot(dx, dz));
  }
  for (let it = 0; it < NA; it++) for (let a = 0; a < NA; a++) if (!R[a]) R[a] = R[(a + 1) % NA] || R[(a + NA - 1) % NA];
  // smoothed (a belt is stiff: it bridges the cloth's folds)
  const Rs = Float32Array.from(R, (_r, a) => Math.max(R[a], (R[(a + 1) % NA] + R[(a + NA - 1) % NA] + R[a] * 2) / 4) + 0.003);
  if (typeof location !== 'undefined' && location.search.includes('beltdbg')) console.log('CHAR BELT', ys.length, cx.toFixed(3), cz.toFixed(3), yc.toFixed(3), rMax.toFixed(3), Array.from(Rs, (x) => x.toFixed(2)).join(' '));
  const at = (a: number, dr: number, y: number): V3 => { const t = (a / NA) * 2 * Math.PI - Math.PI, r = Rs[((a % NA) + NA) % NA] + dr; return [cx + Math.sin(t) * r, y + lift, cz + Math.cos(t) * r]; };
  const mb = new MeshBuilder(); mb.slot = 5;
  const sj = [JI.pelvis, 0, 0, 0], sw = [1, 0, 0, 0], L = leather('#141210', 0.45);
  // band: outer face, top and bottom edges (4 mm thick); the inside is never seen
  const rings: [number, number][] = [[-0.004, -H], [0, -H], [0, H], [-0.004, H]];
  const base = mb.count, i0 = mb.indexCount;
  for (const [dr, dy] of rings) for (let a = 0; a <= NA; a++) mb.vertex(at(a, dr, yc + dy), null, sj, sw, L, [a / NA, dy > 0 ? 1 : 0]);
  for (let r = 0; r < rings.length - 1; r++) for (let a = 0; a < NA; a++) { const p = base + r * (NA + 1) + a, q = p + NA + 1; mb.tri(p, q, p + 1); mb.tri(p + 1, q, q + 1); }
  mb.computeNormals(base, mb.count, i0);
  // the frame at an angle: out (radial), up, along
  const frame = (a: number): [V3, V3, V3, V3] => { const p = at(a, 0, yc), t = (a / NA) * 2 * Math.PI - Math.PI, o: V3 = [Math.sin(t), 0, Math.cos(t)]; return [p, o, [0, 1, 0], [o[2], 0, -o[0]]]; };
  const front = NA / 2; // angle 0 (+z) sits at index NA/2
  { const [p, o, u, s] = frame(front); buckle(mb, { o: [p[0] + o[0] * 0.001, p[1], p[2] + o[2] * 0.001], s, u, n: o }, 0.026, 0.0295, JI.pelvis); }
  for (const k of [-9, 9, -20, 20]) { const [p, o, u, s] = frame(front + k); box(mb, [p[0] + o[0] * 0.003, p[1], p[2] + o[2] * 0.003], s, u, o, 0.006, H + 0.003, 0.002, L, JI.pelvis); }
  if (police) {
    // right hip (the character's right: -x when facing +z): a closed holster hanging from the belt, a cuff case at the left back
    const hr = Math.round(NA / 4); // angle -pi/2: -x
    { const [p, o, u, s] = frame(hr); holster(mb, { o: [p[0], p[1] - 0.012, p[2]], s, u, n: o }, JI.pelvis); }
    const cr = Math.round(NA * 0.85); // left, toward the back
    { const [p, o, u, s] = frame(cr); cuffCase(mb, { o: p, s, u, n: o }, JI.pelvis); }
  }
  // the shirt tucks in: below the band its torso vertices sit just inside the trousers (a sliver of shirt showed under the
  // buckle: board 120). Front and back sectors only (the sleeves hang at the sides); trousers radius per angle at that height
  if (!(typeof location !== 'undefined' && location.search.includes('notuck'))) {
    // per angle and per 1 cm of height (the hips widen below the waist: one radius per angle over the band left the shirt
    // inside the hip but outside the waist, seed 12)
    const yb = yc - H, HB = 17, y0 = yb - 0.15, Rt = new Float32Array(NA * HB);
    const ang = (dx: number, dz: number) => Math.floor(((Math.atan2(dx, dz) + Math.PI) / (2 * Math.PI)) * NA) % NA;
    const hb = (y: number) => Math.max(0, Math.min(HB - 1, Math.floor((y - y0) / 0.01)));
    for (let v = 0; v < n; v++) if (slot[v] === 2 && pos[v * 3 + 1] < y0 + HB * 0.01 && pos[v * 3 + 1] > y0) { const dx = pos[v * 3] - cx, dz = pos[v * 3 + 2] - cz, r = Math.hypot(dx, dz); if (r < rMax) { const c = hb(pos[v * 3 + 1]) * NA + ang(dx, dz); Rt[c] = Math.max(Rt[c], r); } }
    for (let h = 0; h < HB; h++) for (let it = 0; it < NA; it++) for (let a = 0; a < NA; a++) { const c = h * NA + a; if (!Rt[c]) Rt[c] = Rt[h * NA + (a + 1) % NA] || Rt[h * NA + (a + NA - 1) % NA]; }
    for (let h = 1; h < HB; h++) for (let a = 0; a < NA; a++) if (!Rt[h * NA + a]) Rt[h * NA + a] = Rt[(h - 1) * NA + a];
    for (let h = HB - 2; h >= 0; h--) for (let a = 0; a < NA; a++) if (!Rt[h * NA + a]) Rt[h * NA + a] = Rt[(h + 1) * NA + a];
    for (let v = 0; v < n; v++) {
      if (slot[v] !== 1 || pos[v * 3 + 1] > yb + 0.004 || pos[v * 3 + 1] < y0) continue;
      const dx = pos[v * 3] - cx, dz = pos[v * 3 + 2] - cz; if (Math.abs(dz) < Math.abs(dx) * 1.2) continue;
      const a = ang(dx, dz), h = hb(pos[v * 3 + 1]), r = Math.hypot(dx, dz);
      // the narrowest trousers radius at this angle from here up to the band (a sliver above stays hidden too)
      let rt = Infinity; for (let hh = h; hh < HB; hh++) if (Rt[hh * NA + a]) rt = Math.min(rt, Rt[hh * NA + a]);
      if (!Number.isFinite(rt) || r > rt + 0.08) continue; // (a heavier man's shirt stands up to ~6 cm proud of the trousers under the buckle)
      const target = rt - 0.006; if (r > target) { const k = target / r; pos[v * 3] = cx + dx * k; pos[v * 3 + 2] = cz + dz * k; }
    }
  }
  // the tie ends at the belt (1974 patrol: tucked or clipped at the waist; it ran on through the belt, oversight): its
  // vertices below the belt's top are pulled up behind it, so the tip sits hidden under the band (pos is the kit's fit,
  // changed in place before its mesh is built)
  let tTop = -1;
  for (let v = 0; v < n; v++) if (slot[v] === 5) { if (pos[v * 3 + 1] < yc + H - 0.004) pos[v * 3 + 1] = yc + H - 0.004 - (yc + H - 0.004 - pos[v * 3 + 1]) * 0.02; if (tTop < 0 || pos[v * 3 + 1] > pos[tTop * 3 + 1]) tTop = v; }
  if (colours && tTop >= 0 && !dressed) {
    const sjN = [JI.neck_01, JI.spine_03, 0, 0], swN = [0.5, 0.5, 0, 0];
    const cloth = (hex: string): MatData => ({ cA: lin(hex), cB: lin(hex), m0: [0, 0, 0.75, 0.05], m1: [KIND.cloth, 0, 0, 0] });
    // centred on the tie's top 2 cm (the single highest tie vertex sat to one side: the knot landed beside the kit's own as a
    // dark block, oversight's "collar tone")
    let sx = 0, sn = 0; for (let v = 0; v < n; v++) if (slot[v] === 5 && pos[v * 3 + 1] > pos[tTop * 3 + 1] - 0.02) { sx += pos[v * 3]; sn++; }
    const kx = sn ? sx / sn : pos[tTop * 3], ky = pos[tTop * 3 + 1], kz = pos[tTop * 3 + 2];
    // the shirt's front surface at (x, y): its furthest-forward vertex near there
    const front = (x: number, y: number) => { let z = -Infinity; for (let v = 0; v < n; v++) if ((slot[v] === 1 || slot[v] === 5) && Math.abs(pos[v * 3] - x) < 0.012 && Math.abs(pos[v * 3 + 1] - y) < 0.012) z = Math.max(z, pos[v * 3 + 2]); return Number.isFinite(z) ? z : kz; };
    // the knot: a tapered four-in-hand at the tie's top, a little proud of the collar
    if (colours.tie) {
      const m = cloth(colours.tie), b0 = mb.count, i0 = mb.indexCount, zf = Math.max(kz, front(kx, ky - 0.012)) + 0.004;
      const ring = (y: number, hw: number, d: number): V3[] => [[kx - hw, y, zf - d], [kx - hw * 0.8, y, zf], [kx + hw * 0.8, y, zf], [kx + hw, y, zf - d]];
      const rows = [ring(ky + 0.004 + lift, 0.016, 0.01), ring(ky - 0.014 + lift, 0.013, 0.008), ring(ky - 0.03 + lift, 0.008, 0.006)];
      for (const r of rows) for (const p of r) mb.vertex(p, null, sjN, swN, m);
      for (let r = 0; r < rows.length - 1; r++) for (let k = 0; k < 3; k++) { const a = b0 + r * 4 + k, c = a + 4; mb.tri(a, c, a + 1); mb.tri(a + 1, c, c + 1); }
      mb.computeNormals(b0, mb.count, i0);
    }
    // collar points: two leaves from the collar's front edge either side of the knot, down and out over the shirt (the kit's
    // collar is a stand band: no points read as a mandarin collar, the biggest uniform cue at close range)
    for (const sd of [-1, 1]) {
      // (a touch lighter than the outfit colour: the kit shirt beside it takes its texture's shading lift, ~1.1)
      const m = cloth(colours.shirt), b0 = mb.count, i0 = mb.indexCount; m.cA = m.cA.map((c) => c * 1.1) as typeof m.cA; m.cB = m.cA;
      const pIn: V3 = [kx + sd * 0.014, ky + 0.012, 0], pOut: V3 = [kx + sd * 0.05, ky + 0.004, 0], pTip: V3 = [kx + sd * 0.034, ky - 0.05, 0];
      const pts = [pIn, pOut, pTip].map((p): V3 => [p[0], p[1] + lift, Math.max(front(p[0], p[1]), front((p[0] + kx) / 2, p[1]), kz - 0.01) + 0.0055]);
      for (const p of pts) mb.vertex(p, null, sjN, swN, m);
      if (sd < 0) mb.tri(b0, b0 + 1, b0 + 2); else mb.tri(b0, b0 + 2, b0 + 1); // (front face toward +z)
      // and its back face (the leaf is seen edge-on from the side)
      for (const p of pts) mb.vertex([p[0], p[1], p[2] - 0.0012], null, sjN, swN, m);
      if (sd < 0) mb.tri(b0 + 3, b0 + 5, b0 + 4); else mb.tri(b0 + 3, b0 + 4, b0 + 5);
      mb.computeNormals(b0, mb.count, i0);
    }
  }
  // police: the shield on the left breast and the shoulder patch on the left sleeve (the wearer's left: +x facing +z). Our trims
  // on the kit's own surface (its outermost vertex there, 2-3 mm proud), generic: no crest or lettering
  if (police && colours && tTop >= 0) {
    const ky = pos[tTop * 3 + 1];
    const near = (x: number, y: number, r: number, axis: 0 | 2) => { let best = -1, bd = -Infinity; for (let v = 0; v < n; v++) { if (slot[v] !== 1) continue; if (Math.abs(pos[v * 3 + 1] - y) > r || (axis === 2 ? Math.abs(pos[v * 3] - x) > r : pos[v * 3] < 0.05)) continue; const d = pos[v * 3 + axis]; if (d > bd) { bd = d; best = v; } } return best; };
    // nickel read black as metal (no environment to reflect in most scenes): a light, low-roughness grey reads as plated
    const nickel: MatData = { cA: lin('#c9c9c2'), cB: lin('#c9c9c2'), m0: [0, 0, 0.32, 0.6], m1: [KIND.leather, 0, 0, 0] };
    const sjC = [JI.spine_03, 0, 0, 0], swC = [1, 0, 0, 0];
    // the shield: on the chest, 7 cm left of the tie and 11 cm below the knot
    const b = near(pos[tTop * 3] + 0.1, ky - 0.125, 0.012, 2);
    if (dressed) {
      // a draped shirt has folds and few points: the shield lies on the plane through the chest there, over the pocket
      const X = pos[tTop * 3] + 0.1, Y = ky - 0.088, P: V3[] = [];
      for (let v = 0; v < n; v++) if (slot[v] === 1 && Math.hypot(pos[v * 3] - X, pos[v * 3 + 1] - Y) < 0.05 && pos[v * 3 + 2] > pelvis[1]) P.push([pos[v * 3] - X, pos[v * 3 + 1] - Y, pos[v * 3 + 2]]);
      if (P.length > 2) {
        const top = Math.max(...P.map((p) => p[2])), Q = P.filter((p) => p[2] > top - 0.05), k = Q.length, S = (f: (p: V3) => number) => Q.reduce((s, p) => s + f(p), 0);
        const mx = S((p) => p[0]) / k, my = S((p) => p[1]) / k, mz = S((p) => p[2]) / k, xx = S((p) => (p[0] - mx) ** 2) + 1e-6, yy = S((p) => (p[1] - my) ** 2) + 1e-6, xy = S((p) => (p[0] - mx) * (p[1] - my)), xz = S((p) => (p[0] - mx) * (p[2] - mz)), yz = S((p) => (p[1] - my) * (p[2] - mz)), det = xx * yy - xy * xy;
        const bx = (xz * yy - yz * xy) / det, by = (yz * xx - xz * xy) / det, out = Math.max(...Q.filter((p) => Math.hypot(p[0], p[1]) < 0.045).map((p) => p[2] - mz - bx * (p[0] - mx) - by * (p[1] - my)), 0), l = Math.hypot(bx, by, 1), nz: V3 = [-bx / l, -by / l, 1 / l];
        const lx = Math.hypot(nz[2], nz[0]), ex: V3 = [nz[2] / lx, 0, -nz[0] / lx], ey: V3 = [nz[1] * ex[2], nz[2] * ex[0] - nz[0] * ex[2], -nz[1] * ex[0]];
        shield(mb, [X, Y + lift, mz - bx * mx - by * my + Math.min(out, 0.012) + 0.005], ex, ey, nz, metalOf('#cfc6b0', 0.34), JI.spine_03);
        const o: V3 = [X, Y + lift, mz - bx * mx - by * my + Math.min(out, 0.012) + 0.005]; figures(mb, { o: [0, 1, 2].map((k) => o[k] - ey[k] * 0.0135 + nz[k] * 0.0031) as V3, s: ex, u: ey, n: nz }, String(1000 + Math.abs(Math.round(X * 1e6 + Y * 7e6)) % 9000), 0.0055, JI.spine_03);
      }
    } else if (b >= 0) box(mb, [pos[b * 3], pos[b * 3 + 1] + lift, pos[b * 3 + 2] + 0.004], [1, 0, 0], [0, 1, 0], [0, 0, 1], 0.019, 0.023, 0.0018, nickel, JI.spine_03);
    // the patch: on the outside of the left upper arm, a quarter of the way from the shoulder to the elbow (the joints: in the
    // bind pose the arms are out, and the outermost shirt vertex at a height was down the forearm)
    if (joints) {
      const sJ: V3 = [joints[JI.upperarm_l * 3], joints[JI.upperarm_l * 3 + 1], joints[JI.upperarm_l * 3 + 2]], eJ: V3 = [joints[JI.lowerarm_l * 3], joints[JI.lowerarm_l * 3 + 1], joints[JI.lowerarm_l * 3 + 2]];
      const c: V3 = [sJ[0] + (eJ[0] - sJ[0]) * 0.28, sJ[1] + (eJ[1] - sJ[1]) * 0.28, sJ[2] + (eJ[2] - sJ[2]) * 0.28];
      const ax0: V3 = [eJ[0] - sJ[0], eJ[1] - sJ[1], eJ[2] - sJ[2]], al = Math.hypot(...ax0) || 1, axd: V3 = [ax0[0] / al, ax0[1] / al, ax0[2] / al];
      // outward: the sleeve's vertex near the section, furthest out on the arm's outer side (away from the body: +y up and out)
      let best = -1, bd = -Infinity;
      for (let v = 0; v < n; v++) {
        if (slot[v] !== 1) continue;
        const d: V3 = [pos[v * 3] - c[0], pos[v * 3 + 1] - c[1], pos[v * 3 + 2] - c[2]], t = d[0] * axd[0] + d[1] * axd[1] + d[2] * axd[2];
        if (Math.abs(t) > 0.012) continue;
        const r: V3 = [d[0] - axd[0] * t, d[1] - axd[1] * t, d[2] - axd[2] * t], rl = Math.hypot(...r); if (rl > 0.09) continue;
        const score = r[0] * 0.3 + r[1] * 1 + r[2] * 0.2; // the arm's outer face in the bind pose: up and a little out
        if (score > bd) { bd = score; best = v; }
      }
      if (best >= 0) {
        const pv: V3 = [pos[best * 3], pos[best * 3 + 1], pos[best * 3 + 2]], t = (pv[0] - c[0]) * axd[0] + (pv[1] - c[1]) * axd[1] + (pv[2] - c[2]) * axd[2];
        const on: V3 = [pv[0] - c[0] - axd[0] * t, pv[1] - c[1] - axd[1] * t, pv[2] - c[2] - axd[2] * t], ol = Math.hypot(...on) || 1, nrm: V3 = [on[0] / ol, on[1] / ol, on[2] / ol];
        const side: V3 = [axd[1] * nrm[2] - axd[2] * nrm[1], axd[2] * nrm[0] - axd[0] * nrm[2], axd[0] * nrm[1] - axd[1] * nrm[0]];
        // (over the folds round it, or they cut through the patch)
        let fold = 0; for (let v = 0; v < n; v++) if (slot[v] === 1) { const d: V3 = [pos[v * 3] - pv[0], pos[v * 3 + 1] - pv[1], pos[v * 3 + 2] - pv[2]]; if (Math.hypot(...d) < 0.042) fold = Math.max(fold, d[0] * nrm[0] + d[1] * nrm[1] + d[2] * nrm[2]); }
        for (let i = 0; i < 3; i++) pv[i] += nrm[i] * Math.min(fold, dressed ? 0.009 : 0);
        const at0 = (k: number): V3 => [pv[0] + nrm[0] * k, pv[1] + nrm[1] * k + lift, pv[2] + nrm[2] * k];
        box(mb, at0(0.0022), side, axd, nrm, 0.03, 0.036, 0.0012, { cA: lin('#d8d2c0'), cB: lin('#d8d2c0'), m0: [0, 0, 0.8, 0], m1: [KIND.cloth, 0, 0, 0] }, JI.upperarm_l);
        box(mb, at0(0.0034), side, axd, nrm, 0.025, 0.031, 0.0012, { cA: lin('#1e2a4a'), cB: lin('#1e2a4a'), m0: [0, 0, 0.8, 0], m1: [KIND.cloth, 0, 0, 0] }, JI.upperarm_l);
      }
    }
    void sjC; void swC;
  }
  return mb.finish();
}
