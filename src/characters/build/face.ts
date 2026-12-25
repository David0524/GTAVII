/**
 * Face landmarks and masks, derived geometrically from the evaluated head (no UV dependence),
 * so they follow every face shape. Masks drive the skin shader (lips, brows, stubble, wrinkles)
 * and the facial hair shells.
 */
import type { BodyShape } from '../body/BodyModel';
import { JOINT_INDEX as JI } from '../rig';
import { PART, type Fields } from './fields';

export interface FaceFrame {
  eyeL: number[]; eyeR: number[]; eyeDist: number;
  noseTip: number[]; mouth: number[]; chin: number[]; headCenter: number[]; headRadius: number;
  browY: number;
  /** the nose base (subnasale) height, when found */
  noseBase?: number;
}

/** Face landmarks. The mouth is the lip seam found from the lips' surfaces (a window 0.62 eye-distances under the nose tip when
 *  none is found); the teeth helpers are no guide to it (they sit ~1 cm above the lips on most faces: mouth shapes move the
 *  lips, not the teeth). */
export function faceFrame(shape: BodyShape, F: Fields): FaceFrame {
  const P = shape.pos, J = shape.joints;
  const eyeL = [J[JI.eye_l * 3], J[JI.eye_l * 3 + 1], J[JI.eye_l * 3 + 2]], eyeR = [J[JI.eye_r * 3], J[JI.eye_r * 3 + 1], J[JI.eye_r * 3 + 2]];
  const eyeDist = Math.hypot(eyeL[0] - eyeR[0], eyeL[1] - eyeR[1], eyeL[2] - eyeR[2]);
  const eyeY = (eyeL[1] + eyeR[1]) / 2;
  let nose = [0, 0, -1e9];
  let minY = 1e9, maxY = -1e9, cx = 0, cz = 0, cn = 0;
  for (let k = 0; k < F.n; k++) {
    if (F.part[k] !== PART.head) continue;
    const x = P[k * 3], yy = P[k * 3 + 1], z = P[k * 3 + 2];
    minY = Math.min(minY, yy); maxY = Math.max(maxY, yy); cx += x; cz += z; cn++;
    if (Math.abs(x) < 0.012 && yy < eyeY && yy > eyeY - eyeDist * 1.2 && z > nose[2]) nose = [x, yy, z];
  }
  // the nose base: the first dip of the midline profile (the front-most surface per 1.5 mm) under the tip, refined below
  const BIN = 0.0015, top = nose[1] - eyeDist * 0.15, bot = nose[1] - eyeDist * 1.5, nb = Math.ceil((top - bot) / BIN);
  const prof = new Float32Array(nb).fill(-Infinity);
  for (let k = 0; k < F.n; k++) { if (F.part[k] !== PART.head) continue; const x = P[k * 3], yy = P[k * 3 + 1]; if (Math.abs(x) > 0.004 || yy > top || yy < bot) continue; const b = Math.min(nb - 1, Math.floor((top - yy) / BIN)); prof[b] = Math.max(prof[b], P[k * 3 + 2]); }
  for (let b = 1; b < nb; b++) if (!Number.isFinite(prof[b])) prof[b] = prof[b - 1];
  const sm3 = Array.from(prof, (_v, b) => (prof[Math.max(0, b - 1)] + prof[b] * 2 + prof[Math.min(nb - 1, b + 1)]) / 4);
  let seamY: number | undefined, noseBase: number | undefined;
  { let s0 = 1; while (s0 < nb - 1 && !(sm3[s0] <= sm3[s0 - 1] && sm3[s0] < sm3[s0 + 1])) s0++; // the dip under the nose
    noseBase = top - (s0 + 0.5) * BIN; }
  // the lip seam from the lips' own surfaces: just inside closed lips the upper lip's underside faces down and the lower lip's
  // top faces up; the seam is between the most forward such pair on the midline. The profile's bumps alone (the lips stand
  // ~1-2 mm proud on this mesh, about its noise) put the seam on the philtrum: the lip tint and the moustache rode ~1 cm high
  // (board 130)
  let dnAll: number[][] = [];
  { const N = F.normals.get('body');
    if (N) {
      const dn: number[][] = [], up: number[][] = [];
      dnAll = dn;
      for (let k = 0; k < F.n; k++) {
        if (F.part[k] !== PART.head) continue;
        const x = P[k * 3], yy = P[k * 3 + 1], z = P[k * 3 + 2];
        if (Math.abs(x) > 0.005 || yy > nose[1] - 0.003 || yy < nose[1] - eyeDist * 1.2 || z < nose[2] - eyeDist * 0.6) continue;
        const ny = N[k * 3 + 1];
        if (ny < -0.5) dn.push([yy, z]); else if (ny > 0.5) up.push([yy, z]);
      }
      let best = -Infinity;
      // (pairs from 0.28 eye-distances under the tip: the nostrils' undersides and sills pair up the same way, further forward)
      const lipTop = nose[1] - eyeDist * 0.28;
      for (const a of dn) for (const b of up) { if (a[0] > lipTop) continue; const g = a[0] - b[0]; if (g < -0.0005 || g > 0.006) continue; const sc = a[1] + b[1]; if (sc > best) { best = sc; seamY = (a[0] + b[0]) / 2; } }
    }
    // the nose base (subnasale): the lowest down-facing midline point at least 6 mm over the seam (the columella's underside);
    // the profile's first dip under the tip often sat on the columella itself
    if (seamY !== undefined) { let nbY = Infinity; for (const a of dnAll) if (a[0] > seamY + 0.006 && a[0] < nose[1] - 0.003) nbY = Math.min(nbY, a[0]); if (Number.isFinite(nbY)) noseBase = nbY; }
    if (noseBase !== undefined && seamY !== undefined && noseBase < seamY + 0.004) noseBase = undefined;
  }
  if (typeof location !== 'undefined' && location.search.includes('oldmouth')) { seamY = undefined; noseBase = undefined; } // (comparison)
  const mouthY = seamY ?? nose[1] - eyeDist * 0.62, win = seamY !== undefined ? 0.05 : 0.12;
  let mouth = [0, mouthY, -1e9], chin = [0, 1e9, 0];
  for (let k = 0; k < F.n; k++) {
    if (F.part[k] !== PART.head) continue;
    const x = P[k * 3], yy = P[k * 3 + 1], z = P[k * 3 + 2];
    if (Math.abs(x) < 0.006 && Math.abs(yy - mouthY) < eyeDist * win && z > mouth[2]) mouth = [0, seamY ?? yy, z];
    if (Math.abs(x) < 0.01 && z > nose[2] - eyeDist * 1.1 && yy < chin[1] && yy > nose[1] - eyeDist * 2.2) chin = [0, yy, z];
  }
  const headCenter = [cx / cn, (minY + maxY) / 2 + 0.02, cz / cn - 0.005];
  return { eyeL, eyeR, eyeDist, noseTip: nose, mouth, chin, headCenter, headRadius: (maxY - minY) / 2, browY: eyeY + eyeDist * 0.32, noseBase };
}

const sm = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

/** Per-vertex face masks: [lips, brows, beard area, forehead lines, moustache, sideburn, crow's feet + nasolabial, T-zone, eyelids]
 *  (the last two only when `out` has room for them). */
const dy0 = (dy: number) => (dy > 0 ? 0.014 : 0.008); // eyelid band half-height above / below the eye centre (m)
export function faceMasks(k: number, P: Float32Array, F: Fields, ff: FaceFrame, out: number[]) {
  out.fill(0);
  const part = F.part[k];
  if (part !== PART.head && part !== PART.neck) return;
  const x = P[k * 3], y = P[k * 3 + 1], z = P[k * 3 + 2];
  const s = ff.eyeDist / 0.064;
  const front = z - ff.headCenter[2];
  // lips: ellipse around the mouth on the front surface
  const lx = x / (0.026 * s), ly = (y - ff.mouth[1]) / (0.011 * s);
  out[0] = front > 0.04 * s ? 1 - sm(0.75, 1.1, Math.hypot(lx, ly)) : 0;
  // brows
  for (const e of [ff.eyeL, ff.eyeR]) {
    const bx = (x - e[0]) / (0.025 * s), by = (y - ff.browY + Math.abs(x - e[0]) * 0.12) / (0.0055 * s);
    if (front > 0.012 * s) out[1] = Math.max(out[1], (1 - sm(0.6, 1.1, Math.hypot(bx * (1 + 0.3 * Math.sign(x - e[0]) * Math.sign(e[0])), by))) * (1 - sm(0.8, 1.2, Math.abs(bx))));
  }
  // beard area: below the cheekbone line, above the neck crease, front and sides, minus lips
  const cheekLine = ff.noseTip[1] - 0.006 * s - Math.abs(x) * 0.25;
  const beard = sm(cheekLine + 0.004, cheekLine - 0.012 * s, y) * sm(ff.chin[1] - 0.055 * s, ff.chin[1] - 0.02 * s, y) * sm(-0.05 * s, -0.005, front + Math.abs(x) * 0.4);
  out[2] = Math.max(0, beard * (1 - out[0] * 1.5));
  // wrinkle region weights packed as one value: forehead / crow's feet / nasolabial
  const forehead = sm(ff.browY + 0.008 * s, ff.browY + 0.02 * s, y) * (1 - sm(ff.browY + 0.05 * s, ff.browY + 0.07 * s, y)) * (front > 0.045 * s ? 1 : 0);
  let crow = 0;
  for (const e of [ff.eyeL, ff.eyeR]) { const dx = Math.abs(x) - (Math.abs(e[0]) + 0.026 * s), dy = y - e[1]; crow = Math.max(crow, 1 - sm(0.004, 0.014 * s, Math.hypot(dx, dy))); }
  const nl = (() => { const t = (ff.noseTip[1] - y) / Math.max(1e-3, ff.noseTip[1] - ff.mouth[1]); if (t < 0 || t > 1.1) return 0; const lineX = (0.018 + 0.012 * t) * s; return 1 - sm(0.002, 0.007 * s, Math.abs(Math.abs(x) - lineX)); })() * (front > 0.04 * s ? 1 : 0);
  out[3] = forehead; out[6] = Math.max(crow, nl);
  // T-zone (out[7], an oilier, shinier band): the forehead's centre and the nose's bridge, tip and wings
  if (out.length > 7) {
    const fh = sm(ff.browY - 0.004 * s, ff.browY + 0.012 * s, y) * (1 - sm(ff.browY + 0.055 * s, ff.browY + 0.075 * s, y)) * (1 - sm(0.025 * s, 0.045 * s, Math.abs(x)));
    const nose = sm(ff.noseTip[1] - 0.012 * s, ff.noseTip[1] - 0.004 * s, y) * (1 - sm(ff.eyeL[1] + 0.004 * s, ff.eyeL[1] + 0.014 * s, y)) * (1 - sm(0.012 * s, 0.024 * s, Math.abs(x)));
    out[7] = front > 0.035 * s ? Math.max(fh, nose) : 0;
    // eyelids (out[8]): a band round each eye opening, upper lid fuller (a little pinker and darker than the cheek)
    let lid = 0;
    for (const e of [ff.eyeL, ff.eyeR]) { const dx = (x - e[0]) / (0.017 * s), dy = (y - e[1]) / (dy0(y - e[1]) * s); lid = Math.max(lid, 1 - sm(0.9, 1.4, Math.hypot(dx, dy))); }
    out[8] = front > 0.03 * s ? lid : 0;
  }
  // moustache: from just over the lip seam (it drapes over the upper lip's edge) up to the nose base. (A fixed ellipse 14 mm over
  // the mouth, minus the whole lip mask and capped at the nose, left a 2 mm band once the seam was found right: board 133)
  if (ff.noseBase !== undefined) {
    const lo = ff.mouth[1] + 0.0035 * s, hi = ff.noseBase, cy = (lo + hi) / 2, hh = Math.max(0.005 * s, (hi - lo) / 2 + 0.002 * s);
    const mx = x / (0.029 * s), my = (y - cy - Math.abs(x) * 0.25) / hh; // the ends droop a little toward the corners
    out[4] = front > 0.035 * s ? (1 - sm(0.9, 1.25, Math.hypot(mx, my))) * sm(lo - 0.003 * s, lo, y + Math.abs(x) * 0.3) * (1 - sm(hi - 0.001 * s, hi + 0.0015 * s, y)) : 0;
  } else {
    const mx = x / (0.028 * s), my = (y - (ff.mouth[1] + 0.014 * s)) / (0.009 * s);
    out[4] = front > 0.035 * s ? (1 - sm(0.7, 1.1, Math.hypot(mx, my))) * (1 - out[0]) : 0;
  }
  // sideburns: in front of the ear, from temple down to about the mouth line
  const side = Math.abs(x) - ff.headRadius * 0.62;
  out[5] = sm(-0.012, 0, side) * sm(ff.mouth[1] - 0.005, ff.mouth[1] + 0.015, y) * (1 - sm(ff.eyeL[1] + 0.01, ff.eyeL[1] + 0.03, y)) * sm(-0.03 * s, -0.005, front) * (1 - sm(0.035 * s, 0.05 * s, front));
}
