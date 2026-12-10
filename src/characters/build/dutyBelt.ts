import { MeshBuilder, KIND, type MatData, type GeoArrays } from './MeshBuilder';
import { JOINT_INDEX as JI } from '../rig';
import { lin } from './garments';
import { box } from './accessories';

type V3 = [number, number, number];
const leather = (hex: string, gloss = 0.3): MatData => ({ cA: lin(hex), cB: lin(hex), m0: [0, 0, 0.45, gloss], m1: [KIND.leather, 0.1, 0.2, 0] });
const brass: MatData = { cA: lin('#a8946a'), cB: lin('#a8946a'), m0: [0, 0, 0.3, 0.8], m1: [KIND.metal, 0, 0, 0] };

/**
 * The duty belt over a uniform kit (oversight: "Sam Browne belt, .38 holster"): a 5.5 cm black leather band laid on the
 * fitted kit itself at its waistband (the kit's own radius, sampled per angle round the waist, 3 mm proud), a brass
 * buckle, belt keepers, and on police a closed holster at the right hip (the weapon rig puts the revolver there when
 * armed) and a cuff case at the left back. The 1974 NYPD had dropped the shoulder strap; the belt is the duty belt.
 * `pos`: the fitted kit's positions (pre-lift), `slot` its per-vertex tint slots (2 = trousers).
 */
export function dutyBelt(pos: Float32Array, slot: ArrayLike<number>, lift: number, police: boolean, pelvis: [number, number], colours?: { shirt: string; tie: string | null }): GeoArrays | null {
  const n = pos.length / 3;
  // the trousers' waistband: the top of the slot-2 vertices (98th percentile, not the max: a stray belt loop)
  const ys: number[] = []; for (let v = 0; v < n; v++) if (slot[v] === 2) ys.push(pos[v * 3 + 1]);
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
    if ((slot[v] !== 2 && slot[v] !== 1 && slot[v] !== 5) || Math.abs(pos[v * 3 + 1] - yc) > H + 0.006) continue; // the shirt bloused over the waistband too (under it, the belt was buried)
    if (Math.hypot(pos[v * 3] - cx, pos[v * 3 + 2] - cz) > rMax) continue;
    const dx = pos[v * 3] - cx, dz = pos[v * 3 + 2] - cz, a = Math.floor(((Math.atan2(dx, dz) + Math.PI) / (2 * Math.PI)) * NA) % NA;
    R[a] = Math.max(R[a], Math.hypot(dx, dz));
  }
  for (let it = 0; it < NA; it++) for (let a = 0; a < NA; a++) if (!R[a]) R[a] = R[(a + 1) % NA] || R[(a + NA - 1) % NA];
  // smoothed (a belt is stiff: it bridges the cloth's folds)
  const Rs = Float32Array.from(R, (_r, a) => Math.max(R[a], (R[(a + 1) % NA] + R[(a + NA - 1) % NA] + R[a] * 2) / 4) + 0.003);
  if (typeof location !== 'undefined' && location.search.includes('beltdbg')) console.log('CHAR BELT', cx.toFixed(3), cz.toFixed(3), yc.toFixed(3), rMax.toFixed(3), Array.from(Rs, (x) => x.toFixed(2)).join(' '));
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
  { const [p, o, u, s] = frame(front); box(mb, [p[0] + o[0] * 0.004, p[1], p[2] + o[2] * 0.004], s, u, o, 0.019, 0.024, 0.003, brass, JI.pelvis); }
  for (const k of [-9, 9, -20, 20]) { const [p, o, u, s] = frame(front + k); box(mb, [p[0] + o[0] * 0.003, p[1], p[2] + o[2] * 0.003], s, u, o, 0.006, H + 0.003, 0.002, L, JI.pelvis); }
  if (police) {
    // right hip (the character's right: -x when facing +z): a closed holster hanging from the belt, a cuff case at the left back
    const hr = Math.round(NA / 4); // angle -pi/2: -x
    { const [p, o, u, s] = frame(hr); box(mb, [p[0] + o[0] * 0.022, p[1] - 0.07, p[2] + o[2] * 0.022], s, u, o, 0.03, 0.085, 0.018, leather('#141210', 0.5), JI.pelvis); }
    const cr = Math.round(NA * 0.85); // left, toward the back
    { const [p, o, u, s] = frame(cr); box(mb, [p[0] + o[0] * 0.014, p[1] - 0.012, p[2] + o[2] * 0.014], s, u, o, 0.032, 0.034, 0.012, leather('#141210', 0.5), JI.pelvis); }
  }
  // the tie ends at the belt (1974 patrol: tucked or clipped at the waist; it ran on through the belt, oversight): its
  // vertices below the belt's top are pulled up behind it, so the tip sits hidden under the band (pos is the kit's fit,
  // changed in place before its mesh is built)
  let tTop = -1;
  for (let v = 0; v < n; v++) if (slot[v] === 5) { if (pos[v * 3 + 1] < yc + H - 0.004) pos[v * 3 + 1] = yc + H - 0.004 - (yc + H - 0.004 - pos[v * 3 + 1]) * 0.02; if (tTop < 0 || pos[v * 3 + 1] > pos[tTop * 3 + 1]) tTop = v; }
  if (colours && tTop >= 0) {
    const sjN = [JI.neck_01, JI.spine_03, 0, 0], swN = [0.5, 0.5, 0, 0];
    const cloth = (hex: string): MatData => ({ cA: lin(hex), cB: lin(hex), m0: [0, 0, 0.75, 0.05], m1: [KIND.cloth, 0, 0, 0] });
    const kx = pos[tTop * 3], ky = pos[tTop * 3 + 1], kz = pos[tTop * 3 + 2];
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
      const m = cloth(colours.shirt), b0 = mb.count, i0 = mb.indexCount;
      const pIn: V3 = [kx + sd * 0.014, ky + 0.012, 0], pOut: V3 = [kx + sd * 0.05, ky + 0.004, 0], pTip: V3 = [kx + sd * 0.034, ky - 0.05, 0];
      const pts = [pIn, pOut, pTip].map((p): V3 => [p[0], p[1] + lift, Math.max(front(p[0], p[1]), kz - 0.01) + 0.0035]);
      for (const p of pts) mb.vertex(p, null, sjN, swN, m);
      if (sd < 0) mb.tri(b0, b0 + 1, b0 + 2); else mb.tri(b0, b0 + 2, b0 + 1); // (front face toward +z)
      // and its back face (the leaf is seen edge-on from the side)
      for (const p of pts) mb.vertex([p[0], p[1], p[2] - 0.0012], null, sjN, swN, m);
      if (sd < 0) mb.tri(b0 + 3, b0 + 5, b0 + 4); else mb.tri(b0 + 3, b0 + 4, b0 + 5);
      mb.computeNormals(b0, mb.count, i0);
    }
  }
  return mb.finish();
}
