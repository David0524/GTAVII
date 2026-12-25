import * as THREE from 'three/webgpu';
import type { GeoBuilder, Slot, V3 } from './builder';
import { clamp, lerp, smooth } from './builder';
import type { ModelSpec } from './spec';

/**
 * Close-up detail for the reference cars (ModelSpec.photo), on the hero mesh of High and Ultra only: rolled arch lips,
 * glass gaskets and reveal mouldings, sprung wipers, a real door mirror and pull handles, a formed bumper, lamp and
 * grille surrounds, a lettered badge. Everything goes into slots the car already draws, so it adds triangles, no draws.
 */
export interface PhotoCtx {
  b: GeoBuilder; m: ModelSpec;
  Z(s: number): number; halfW(s: number): number; topY(s: number): number; sideX(s: number, y: number): number;
  /** Windshield / backlight surface: xf -1..1 across, v 0..1 up. */
  screen(end: 'front' | 'back', xf: number, v: number): V3;
  axles: { s: number; skirt?: boolean }[]; archR: number; doorSeams: number[]; pullAt: (i: number, back: number, y: number) => number;
}

/** Round trim along a smooth path as one swept tube (joints share vertices, unlike GeoBuilder.tubePath's cylinders). */
export function tube(b: GeoBuilder, slot: Slot, pts: V3[], r: number, radial = 6, closed = false, per = 3) {
  const c = new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p)), closed, 'centripetal');
  b.add(slot, new THREE.TubeGeometry(c, Math.max(4, pts.length * per), r, radial, closed));
}

/** The rolled wheel-opening flange: out from the skin a few mm, round, and back in under the fender. */
function archLips({ b, m, Z, sideX, axles, archR }: PhotoCtx) {
  const R = m.wheelR, n = 34;
  for (const a of axles) for (const sx of [1, -1]) {
    if (a.skirt) { // a skirt fills the opening: only its shut line shows
      const r = archR + 0.012, y0 = R * 0.92 + 0.012, t0 = Math.asin((y0 - R) / r);
      b.tubePath('grille', Array.from({ length: n + 1 }, (_, k) => { const t = lerp(t0, Math.PI - t0, k / n), s = a.s + Math.cos(t) * r, y = R + Math.sin(t) * r; return [sx * (sideX(s, y) + 0.001), y, Z(s)] as V3; }), 0.0028, 3);
      continue;
    }
    const rows: V3[][] = [];
    for (let k = 0; k <= n; k++) {
      const t = lerp(-0.1, Math.PI + 0.1, k / n), c = Math.cos(t), sn = Math.sin(t);
      const at = (r: number, out: number): V3 => {
        const s = a.s + c * r, y = Math.max(m.sillY - 0.004, R + sn * r);
        return [sx * (sideX(a.s + c * (archR + 0.004), R + sn * (archR + 0.004)) + out), y, Z(s)];
      };
      rows.push([at(archR + 0.02, 0.0005), at(archR + 0.012, 0.005), at(archR + 0.002, 0.0085), at(archR - 0.006, 0.006), at(archR - 0.0095, 0), at(archR - 0.0095, -0.012), at(archR - 0.006, -0.03)]);
    }
    b.grid(rows, 'paint', { inside: [0, R, Z(a.s)], smooth: false });
  }
}

/** Rubber gasket and a bright reveal moulding round the windshield and the backlight, with rounded corners. */
function screenSeals({ b, m, screen }: PhotoCtx) {
  const fr = m.gh.wsFrame ?? 0.05;
  for (const end of ['front', 'back'] as const) {
    const dz = end === 'front' ? -1 : 1;
    const ring = (grow: number, out: number): V3[] => {
      const x = 1 - fr + grow, v0 = 0.05 - grow * 1.6, v1 = 0.95 + grow * 1.6, cx = 0.075, cv = 0.11, p: V3[] = [];
      const add = (xf: number, v: number) => { const q = screen(end, xf, clamp(v, 0, 1)); p.push([q[0], q[1] + out * 0.6, q[2] + dz * out * 0.8]); };
      const corner = (qx: number, qv: number, a0: number) => { for (let k = 0; k <= 4; k++) { const a = (a0 + k / 8) * Math.PI; add(qx * (x - cx) + Math.cos(a) * cx, (qv > 0 ? v1 - cv : v0 + cv) + Math.sin(a) * cv); } };
      corner(1, 1, 0); for (let k = 1; k < 9; k++) add(lerp(x - cx, cx - x, k / 9), v1);
      corner(-1, 1, 0.5); corner(-1, -1, 1); for (let k = 1; k < 9; k++) add(lerp(cx - x, x - cx, k / 9), v0);
      corner(1, -1, 1.5);
      return p;
    };
    tube(b, 'rubber', ring(-0.004, 0.002), 0.011, 6, true, 2);
    tube(b, 'chrome', ring(0.012, 0.006), 0.0065, 6, true, 2);
  }
}

/** The cowl between hood and glass: a row of dark air slots with the pressed bars between them, along the foot of the windshield. */
function cowl({ b, m, Z, halfW, topY }: PhotoCtx) {
  if (!m.hood) return;
  const g = m.gh, sH = m.hood[1], hw = halfW(g.sA0) * 0.72, step = 0.019, n = Math.floor(hw / step);
  for (let k = -n; k <= n; k++) {
    const x = k * step, xf = x / halfW(g.sA0), s1 = g.sA0 - g.bow * (1 - xf * xf) - 0.03, s0 = Math.max(sH + 0.018, s1 - 0.085);
    if (s1 - s0 < 0.02 || k === 0) continue;
    const s = (s0 + s1) / 2, y = topY(s) + m.crown * (1 - (x / halfW(s)) ** 2) * 0.9;
    b.box('grille', x, y + 0.0005, Z(s), 0.0085, 0.008, s1 - s0);
    b.box('paint', x + step / 2, y + 0.002, Z(s), 0.0075, 0.008, s1 - s0);
  }
}

/** Wipers: a pressed arm from each cowl pivot, and a blade held just off the curved glass. */
function wipers({ b, screen }: PhotoCtx) {
  for (const [x0, x1] of [[-0.5, 0.0], [0.12, 0.62]] as const) {
    const on = (t: number, v: number, off: number): V3 => { const q = screen('front', lerp(x0, x1, t), v); return [q[0], q[1] + off * 0.7, q[2] - off * 0.7]; };
    const pv = on(0, 0.0, 0.012);
    b.add('trim', new THREE.CylinderGeometry(0.011, 0.014, 0.022, 14), new THREE.Matrix4().makeTranslation(pv[0], pv[1], pv[2] - 0.012));
    tube(b, 'trim', [[pv[0], pv[1] + 0.01, pv[2] - 0.012], on(0.2, 0.05, 0.026), on(0.42, 0.085, 0.024), on(0.62, 0.11, 0.016)], 0.0045, 6);
    const blade = [0.12, 0.3, 0.5, 0.7, 0.88, 1.04].map((t) => on(t, 0.075 + 0.05 * t, 0.007));
    tube(b, 'trim', blade.map((p) => [p[0], p[1] + 0.004, p[2] - 0.004] as V3), 0.0034, 5);
    tube(b, 'rubber', blade, 0.003, 5);
  }
}

/** Chrome door mirror on a raked pedestal, driver's side. */
function doorMirror({ b, m, Z, sideX }: PhotoCtx) {
  const s = m.gh.sA0 + 0.36, y = m.beltY, x = -(sideX(s, y - 0.03) - 0.012);
  b.rbox('chrome', x, y + 0.004, Z(s), 0.046, 0.012, 0.085, 0.005);
  tube(b, 'chrome', [[x, y + 0.006, Z(s)], [x - 0.018, y + 0.035, Z(s) - 0.008], [x - 0.034, y + 0.062, Z(s) - 0.012]], 0.009, 8);
  // shell: a flattened, tapered bowl; its open side (toward the driver) holds the glass in a bright rim
  const c: V3 = [x - 0.05, y + 0.1, Z(s) - 0.01], rows: V3[][] = [];
  for (let k = 0; k <= 6; k++) {
    const t = (k / 6) * Math.PI / 2, rr = k === 6 ? 0.02 : Math.cos(t), zz = -0.05 * Math.sin(t), row: V3[] = [];
    for (let i = 0; i < 24; i++) { const a = (i / 24) * Math.PI * 2, ca = Math.cos(a), sa = Math.sin(a), e = 0.55; row.push([c[0] + Math.sign(ca) * Math.abs(ca) ** e * 0.078 * rr, c[1] + Math.sign(sa) * Math.abs(sa) ** e * 0.046 * rr, c[2] + zz]); }
    rows.push(row);
  }
  b.grid(rows, 'chrome', { closeJ: true, facing: [0, 0, -1], smooth: false });
  const face = rows[0].map((p) => [lerp(p[0], c[0], 0.07), lerp(p[1], c[1], 0.09), c[2] - 0.004] as V3);
  b.grid([rows[0], rows[0].map((p) => [lerp(p[0], c[0], 0.05), lerp(p[1], c[1], 0.07), c[2] + 0.002] as V3), face], 'chrome', { closeJ: true, facing: [0, 0, 1], smooth: false });
  b.cap(face, 'chrome', [0, 0, 1]);
}

/** Pull handles: a dished cup behind a chrome grip on two feet, and the lock barrel. */
function handles({ b, m, Z, sideX, doorSeams, pullAt }: PhotoCtx) {
  const y = m.beltY - 0.1;
  for (const sx of [1, -1]) for (let i = 1; i < doorSeams.length; i++) {
    const s = pullAt(i, 0.17, y - 0.03), x = sideX(s, y);
    b.rbox('grille', sx * (x + 0.001), y, Z(s), 0.005, 0.034, 0.135, 0.002);
    const g: V3[] = [[-0.088, 0.004], [-0.078, 0.02], [-0.05, 0.027], [0, 0.029], [0.05, 0.027], [0.078, 0.02], [0.088, 0.004]].map(([dz, o]) => [sx * (x + o), y + 0.006, Z(s) + dz]);
    const rows = g.map((p) => Array.from({ length: 10 }, (_, k) => { const a = (k / 10) * Math.PI * 2; return [p[0] + sx * Math.cos(a) * 0.0055, p[1] + Math.sin(a) * 0.0125, p[2]] as V3; }));
    b.grid(rows, 'chrome', { closeJ: true, smooth: 'i' });
    for (const dz of [-0.092, 0.092]) b.rbox('chrome', sx * (x + 0.003), y + 0.004, Z(s) + dz, 0.009, 0.034, 0.024, 0.0035);
    b.add('chrome', new THREE.CylinderGeometry(0.0095, 0.011, 0.007, 16).rotateZ(-sx * Math.PI / 2), new THREE.Matrix4().makeTranslation(sx * (sideX(s, y - 0.045) + 0.003), y - 0.045, Z(s) + 0.06));
  }
}

/** Stroke letters (invented marque lettering), unit box 0..0.62 x 0..1. */
const GLYPH: Record<string, [number, number][][]> = {
  A: [[[0, 0], [0.31, 1], [0.62, 0]], [[0.13, 0.36], [0.49, 0.36]]], B: [[[0, 0], [0, 1], [0.42, 1], [0.56, 0.86], [0.56, 0.66], [0.42, 0.53], [0, 0.53]], [[0.42, 0.53], [0.6, 0.38], [0.6, 0.15], [0.44, 0], [0, 0]]],
  C: [[[0.6, 0.82], [0.44, 1], [0.16, 1], [0, 0.8], [0, 0.2], [0.16, 0], [0.44, 0], [0.6, 0.18]]], D: [[[0, 0], [0, 1], [0.38, 1], [0.6, 0.76], [0.6, 0.24], [0.38, 0], [0, 0]]],
  E: [[[0.56, 1], [0, 1], [0, 0], [0.56, 0]], [[0, 0.52], [0.46, 0.52]]], F: [[[0.56, 1], [0, 1], [0, 0]], [[0, 0.52], [0.46, 0.52]]], N: [[[0, 0], [0, 1], [0.6, 0], [0.6, 1]]],
  O: [[[0.16, 0], [0, 0.2], [0, 0.8], [0.16, 1], [0.46, 1], [0.62, 0.8], [0.62, 0.2], [0.46, 0], [0.16, 0]]], R: [[[0, 0], [0, 1], [0.42, 1], [0.58, 0.84], [0.58, 0.64], [0.42, 0.5], [0, 0.5]], [[0.34, 0.5], [0.6, 0]]],
  S: [[[0.58, 0.84], [0.44, 1], [0.15, 1], [0, 0.85], [0, 0.67], [0.14, 0.54], [0.46, 0.46], [0.6, 0.33], [0.6, 0.15], [0.45, 0], [0.14, 0], [0, 0.16]]], T: [[[0, 1], [0.62, 1]], [[0.31, 1], [0.31, 0]]],
};
/** Raised chrome lettering: `at(u, v)` places a point `u` metres along the word and `v` up. */
function lettering(b: GeoBuilder, word: string, h: number, pitch: number, at: (u: number, v: number) => V3) {
  const w0 = (word.length - 1) * pitch / 2 + 0.31 * h * 0.62;
  [...word].forEach((ch, i) => {
    for (const st of GLYPH[ch] ?? []) for (let k = 1; k < st.length; k++) {
      const p = st[k - 1], q = st[k], P = at(i * pitch - w0 + p[0] * h, p[1] * h), Q = at(i * pitch - w0 + q[0] * h, q[1] * h);
      const a = new THREE.Vector3(...P), c = new THREE.Vector3(...Q), len = a.distanceTo(c);
      b.add('chrome', new THREE.CylinderGeometry(h * 0.075, h * 0.075, len + h * 0.08, 4, 1, true), new THREE.Matrix4().compose(a.clone().add(c).multiplyScalar(0.5), new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), c.sub(a).normalize()), new THREE.Vector3(1, 1, 1)));
    }
  });
}

/** Side marker lamps, the marque across the hood lip and the deck, the model name on the front fenders. */
function badges({ b, m, Z, halfW, topY, sideX, archR }: PhotoCtx) {
  const name = m.displayName.split(' ')[0].toUpperCase(), model = m.displayName.split(' ')[1].toUpperCase();
  const sB = m.sF + archR + 0.33, yB = 0.655;
  // (a cab carries its fleet number there: two lines of small letters on one fender read as a smudge)
  if (m.cls !== 'taxi') for (const sx of [1, -1]) lettering(b, model, 0.03, 0.03, (u, v) => { const s = sB + (sx > 0 ? -u : u), y = yB + v; return [sx * (sideX(s, y) + 0.004), y, Z(s)]; });
  // on the header panel above the grille
  lettering(b, name, 0.026, 0.05, (u, v) => { const y = topY(0) - 0.062 + v; return [-u, y, Z(m.noseRake * clamp((y - m.sillY) / (topY(0) - m.sillY), 0, 1)) - 0.004]; });
  for (const sx of [1, -1]) for (const [s, slot] of [[0.34, 'indicator'], [m.L - 0.3, 'taillamp']] as const) {
    const y = 0.64, x = sideX(s, y), rot = -sx * Math.atan2(halfW(s + 0.05) - halfW(s - 0.05), 0.1);
    b.rbox('chrome', sx * (x + 0.001), y, Z(s), 0.012, 0.052, 0.15, 0.004, -rot);
    b.rbox(slot, sx * (x + 0.005), y, Z(s), 0.012, 0.036, 0.132, 0.004, -rot);
  }
}

/** Tail lamps: a domed lens over each, ribbed by three thin bright bars; the headlamp panels get a bright rolled frame. */
function lampTrim({ b, m, Z, halfW }: PhotoCtx) {
  const t = m.taillamps, zR = Z(m.L - m.tailRake) + 0.022, y = (t.y0 + t.y1) / 2, hh = t.y1 - t.y0, w = halfW(m.L) - 0.15;
  if (t.kind === 'band') for (const sx of [-1, 1]) {
    const cx = sx * (0.12 + w / 2);
    b.rbox('taillamp', cx, y, zR + 0.004, w - 0.004, hh - 0.004, 0.026, 0.011);
    for (const k of [-0.25, 0, 0.25]) b.rbox('chrome', cx, y + k * hh, zR + 0.0165, w - 0.012, 0.0035, 0.006, 0.0015);
    b.rbox('chrome', cx, y, zR + 0.0165, 0.004, hh - 0.012, 0.006, 0.0015);
  }
  const h = m.headlamps, xo = halfW(0) - h.xOut, cx = xo - h.size * 0.61, fw = h.size * 1.22 + h.size * 1.3, fh = h.size * 1.3;
  const zF = Z(m.noseRake * clamp((h.y - m.sillY) / (m.top[0][1] - m.sillY), 0, 1)) - 0.018;
  for (const sx of [-1, 1]) {
    const p: V3[] = [];
    for (const [qx, qy, a0] of [[1, 1, 0], [-1, 1, 0.5], [-1, -1, 1], [1, -1, 1.5]] as const) for (let k = 0; k <= 3; k++) { const a = (a0 + k / 6) * Math.PI; p.push([sx * cx + qx * (fw / 2 - 0.02) + Math.cos(a) * 0.02, h.y + qy * (fh / 2 - 0.02) + Math.sin(a) * 0.02, zF]); }
    tube(b, 'chrome', p, 0.0065, 6, true, 2);
  }
}

export function photoDetails(c: PhotoCtx) { lampTrim(c); archLips(c); screenSeals(c); cowl(c); wipers(c); doorMirror(c); handles(c); badges(c); }

/** Formed bumper section [outward, up] for a face of height h: a ledge on top, a rolled brow, a ridge, a tucked-in lower face. */
export function bumperProfile(h: number): [number, number][] {
  const key: [number, number][] = [[-0.09, 0.06], [-0.03, 0.02], [-0.004, 0], [0.012, 0.03], [0.022, 0.14], [0.03, 0.3], [0.036, 0.4], [0.047, 0.45], [0.051, 0.5], [0.047, 0.56], [0.036, 0.61], [0.034, 0.72], [0.03, 0.84], [0.018, 0.94], [0, 0.985], [-0.03, 1], [-0.09, 1]];
  return key.map(([o, u]) => [o, u * h]);
}

/** Side profile of a reference car: [height, fraction of the half-width], sill to belt. The character line is the widest point. */
export function photoSide(y0: number, yb: number, line: number): [number, number][] {
  const k = (t: number) => lerp(y0, line, t);
  return [[y0, 0.905], [y0 + 0.045, 0.94], [k(0.3), 0.964], [k(0.55), 0.979], [k(0.8), 0.988], [line - 0.03, 0.992], [line, 1], [line + 0.016, 0.992], [lerp(line, yb, 0.62), 0.977], [yb - 0.03, 0.968], [yb, 0.95]];
}

/**
 * Half of the top section, side to centre: [fraction of half-width, height over the panel line]. A fender with its own
 * crown, the hood (deck) shut line at `seam`, and a hood with a raised centre between two pressed lines (`press` 0..1).
 */
export function photoTop(seam: number, gap: number, press: number, crown: number): [number, number][] {
  const e = 0.0055, c = (f: number) => crown * (1 - f * f);
  return [[0.918, c(0.918) + 0.004], [0.87, c(0.87) + 0.006], [seam + e, c(seam) + 0.002], [seam, c(seam) + 0.002 - gap], [seam - e, c(seam) + 0.002], [0.7, c(0.7) + 0.002],
    [0.5, c(0.5)], [0.43, c(0.43) + 0.007 * press], [0.4, c(0.4) + 0.013 * press], [0.2, c(0.2) + 0.013 * press], [0, c(0) + 0.013 * press]];
}
/** Column of the shut-line groove in the top section ([0] is the side's top point). */
export const PHOTO_SEAM = 4;
/** Fade of the pressed hood lines toward the nose and the cowl. */
export const photoPress = (s: number, hood: [number, number]) => smooth(hood[0], hood[0] + 0.25, s) * (1 - smooth(hood[1] - 0.25, hood[1], s));
