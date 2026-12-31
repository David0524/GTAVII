import { skinPanel } from './boxSkin';
import * as THREE from 'three/webgpu';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { GeoBuilder, SLOTS, extractRegions, reslot, splitAtPlanes, type CutPlane, withInnerSkin, type Slot, type V3, clamp, lerp, pw, smooth } from './builder';
import { bumperProfile, photoDetails, photoPress, photoSide, photoTop, PHOTO_SEAM } from './photo';
import { type ModelSpec, type GlassKind, type CargoSpec, sMid } from './spec';

/** Where decals (canvas textures) go; created by decals.ts. */
export interface DecalAnchor {
  kind: 'fare' | 'police' | 'unit' | 'taxiSign' | 'offLamp' | 'dutyLamp' | 'destSign' | 'route' | 'riders' | 'busCab' | 'rollDoor' | 'fleet' | 'boxSide' | 'vanSide' | 'operator' | 'ambulance' | 'fireDept' | 'mail' | 'icecream' | 'coffee' | 'icecreamHatch' | 'coffeeHatch' | 'hatchIce' | 'hatchCoffee' | 'knight' | 'tanker' | 'makerBadge' | 'hack';
  pos: V3; normal: V3; w: number; h: number;
}
export interface WheelMount { x: number; y: number; z: number; front: boolean; side: 1 | -1; dual: boolean; r: number }
export interface BoxCollider { cx: number; cy: number; cz: number; hx: number; hy: number; hz: number }

/** Rim radius / tyre radius: 22.5" truck rims, 16" light-truck rims on tall tyres, car rims. */
export function rimRatio(cls: string) { return cls === 'bus' || cls === 'boxtruck' || cls === 'garbage' ? 0.56 : cls === 'pickup' || cls === 'van' ? 0.53 : 0.62; }

export interface GeneratedModel {
  body: THREE.BufferGeometry;
  hood: THREE.BufferGeometry | null;
  /** LOD0 notchback cars: the deck lid (hinged at its front edge, opens up). */
  trunkLid: { geo: THREE.BufferGeometry; hinge: V3; z1: number } | null;
  /** LOD0 passenger cars: the steering wheel rim and spokes (turns about `axis` through `centre`). */
  steering: { geo: THREE.BufferGeometry; centre: V3; axis: V3 } | null;
  /** LOD0 passenger cars: doors cut from the body (front-hinged; swing open, hang, detach). */
  doors: DoorPart[];
  /** LOD0 only: bumpers as separate meshes (sag, detach); null at LOD1 (merged into the body). */
  bumperF: THREE.BufferGeometry | null;
  bumperR: THREE.BufferGeometry | null;
  /** Hood hinge (rear edge of the hood), local space. */
  hoodPivot: V3;
  wheelR: THREE.BufferGeometry; wheelL: THREE.BufferGeometry;
  wheels: WheelMount[];
  beacon: THREE.BufferGeometry | null;
  decals: DecalAnchor[];
  colliders: BoxCollider[];
  /** Licence-plate mounts (front may be absent on some classes). */
  plates: { pos: V3; normal: V3 }[];
  /** Local-space lamp anchor points (for light cones / glows) */
  lamps: { head: V3[]; tail: V3[] };
  /** Extents in local space. */
  minZ: number; maxZ: number; halfW: number; height: number;
  tris: number;
}

export interface GenOptions {
  lod: 0 | 1;
  vinyl: 'none' | 'full' | 'landau';
  whitewall: boolean;
  wheelStyle: ModelSpec['wheelStyle'];
  /**
   * Hero detail (player car and the near ring): every surface grid refined with a smooth spline,
   * 64-segment wheels with tread and sidewall geometry, finer trims, relief badges, gauges.
   * Only meaningful with lod 0.
   */
  hero?: boolean;
  /** Hero subdivision level: 1 = standard hero (~40k tris), 2 = close-up tier (ultra: denser curvature, 64-segment wheels). */
  heroSub?: number;
  /** The reference cars' close-up detail (ModelSpec.photo, gen/photo.ts); hero meshes on High and Ultra. */
  photo?: boolean;
  /** A hero mesh for traffic beside the camera: every part, without the extra subdivision (`heroSub` 0) and with plain seat rolls (~1/5 of the triangles). */
  lean?: boolean;
}

/** A door cut out of the body: side, z span, hinge point (body space), its own geometry. */
export interface DoorPart {
  side: 1 | -1; z0: number; z1: number; hinge: V3; geo: THREE.BufferGeometry;
  /** Radians about the hinge at fully open, signed; a hinged car door leaves it out (side x DOOR_SWING). A coach's two leaves turn inward. */
  turn?: number;
}
/** A coach's front doorway along the body (s), and the heights of its first step, second step and cab floor. */
export const COACH_DOOR = { s0: 0.46, s1: 1.56, step: 0.45, step2: 0.66, floor: 0.87, well: 0.58, turn: 1.5 };

/** Body cross-section run indices: right side, top, left side, underside. */
interface Section { s: number; side: V3[]; top: V3[]; under: [V3, V3] }

export function generate(m: ModelSpec, o: GenOptions): GeneratedModel {
  const b = new GeoBuilder();
  const hoodB = new GeoBuilder();
  if (o.hero) { b.sub = hoodB.sub = o.heroSub ?? 1; b.tubeSegs = hoodB.tubeSegs = Math.max(5, 6 + 2 * ((o.heroSub ?? 1) - 1)); }
  const lod = o.lod;
  const ph = o.hero && o.photo ? m.photo : undefined;
  // separate panels that meet at a shallow angle (shoulder, end rolls, end faces) shade as one
  b.crease = hoodB.crease = CREASE;
  const mid = sMid(m);
  const Z = (s: number) => s - mid;
  const L = m.L;
  const R = m.wheelR;

  // ---------------------------------------------------------------- plan & profile functions
  const halfW = (s: number) => {
    let inset = 0;
    const cf = m.cornerF, cr = m.cornerR;
    if (s < cf) { const t = (cf - s) / cf; inset = cf * 0.55 * (1 - Math.sqrt(Math.max(0, 1 - t * t))); }
    if (s > L - cr) { const t = (s - (L - cr)) / cr; inset = Math.max(inset, cr * 0.55 * (1 - Math.sqrt(Math.max(0, 1 - t * t)))); }
    let hw = m.W / 2 - inset;
    const hip = m.shape?.hip;
    if (hip) { const t = (s - hip.s) / hip.w; hw *= 1 + hip.amount * Math.exp(-t * t * 2.2); }
    return hw;
  };
  const axles: { s: number; skirt: boolean }[] = [];
  const rearS = m.sF + m.wheelbase;
  if (m.sF < L) axles.push({ s: m.sF, skirt: false });
  if (rearS < L) axles.push({ s: rearS, skirt: !!m.skirts });
  const archR = R + m.archGap;
  const bottomY = (s: number) => {
    // reference cars: the underside sweeps up behind each bumper instead of hanging below it
    let y = m.photo ? m.sillY + 0.1 * Math.max(1 - smooth(0.05, 0.6, s), smooth(L - 0.9, L - 0.05, s)) : m.sillY;
    for (const a of axles) {
      const d = Math.abs(s - a.s);
      if (d < archR) {
        let ay = R + Math.sqrt(archR * archR - d * d);
        if (a.skirt) ay = Math.min(ay, R * 0.92);
        y = Math.max(y, ay);
      }
    }
    return y;
  };
  const topY = (s: number) => pw(m.top, s);
  const beltAt = (s: number) => Math.min(m.beltY, topY(s));
  /** Longitudinal setback of the front/rear faces with height (raked nose/tail). */
  const rake = (s: number, y: number) => {
    const y0 = m.sillY, yt = topY(s);
    const hn = clamp((y - y0) / Math.max(0.1, yt - y0), 0, 1);
    return m.noseRake * hn * (1 - smooth(0, 0.35, s)) - m.tailRake * hn * smooth(L - 0.35, L, s);
  };
  /**
   * LOD0 rolled end edges: the last couple of centimetres of the body curl in toward the end face
   * (a quarter circle of radius ROLL), so the nose and tail edges catch a highlight instead of
   * meeting the end face at a razor edge.
   */
  const ROLL = lod === 0 ? 0.018 : 0.03; // LOD1: one coarser curl (a station at ROLL), still no razor edge at 5 m
  const endRoll = (s: number) => {
    if (!ROLL) return 0;
    const d = Math.min(s, L - s);
    if (d >= ROLL) return 0;
    const t = (ROLL - d) / ROLL;
    return ROLL * (1 - Math.sqrt(Math.max(0, 1 - t * t)));
  };

  // Heights where the side needs an edge (stripes, wood, two-tone, trim) for crisp boundaries.
  /** Shut-line grooves pressed into the hero skin: depth, and the rocker gap under the doors. */
  const GROOVE = 0.011, rockY = m.sillY + 0.062;
  const photoRows = (y0: number, yb: number) => { const l = Math.min(m.photo!.line, yb - 0.05); return [y0, y0 + 0.02, rockY - 0.005, rockY, rockY + 0.005, lerp(y0, l, 0.3), lerp(y0, l, 0.55), lerp(y0, l, 0.8), l - 0.03, l, l + 0.016, lerp(l, yb, 0.62), yb - 0.03, yb]; };
  const extraY: number[] = [];
  if (m.stripe) extraY.push(...m.stripe);
  if (m.wood) extraY.push(m.wood.y0, m.wood.y1);
  if (m.trim.side) extraY.push(m.trim.side.y - 0.02, m.trim.side.y + 0.02);
  // Row order from the nominal (mid-body) heights.
  const nominal = (lod0: boolean) => {
    if (ph) return [...photoRows(m.sillY, m.beltY), ...extraY];
    const yb = m.beltY, c = lerp(m.sillY, m.beltY, m.crease);
    return [m.sillY, m.sillY + 0.05, lerp(m.sillY + 0.05, c, 0.5), c, lerp(c, yb - 0.07, 0.5), ...(lod0 ? extraY : []), yb - 0.07, yb - 0.025, yb];
  };
  const order = nominal(true).map((y, k) => [y, k]).sort((a, b) => a[0] - b[0] || a[1] - b[1]).map((e) => e[1]);
  const SIDE_ORDER = (n: number) => (n === order.length ? order : [...Array(n).keys()]);

  const sideX = (s: number, y: number) => {
    // The section profile is the same at every station, arch or not: the arch only cuts the skin
    // off below its lip. (An arch-specific profile squeezed the crease-to-shoulder curve into the
    // few centimetres above a tall arch, and the fender top over the wheel shaded crumpled.)
    const hw = halfW(s), y0 = m.sillY, yb = beltAt(s);
    if (m.photo) {
      // the skin flares a centimetre toward each wheel opening
      let fl = 0; for (const a of axles) fl = Math.max(fl, 1 - smooth(archR, archR + 0.09, Math.hypot(s - a.s, Math.max(0, y - R))));
      const line = Math.min(m.photo.line, yb - 0.05), pr = m.photo.press ?? 0;
      // a pressed line: the skin steps in just under the widest point and comes back out down the door, easing off at the ends
      const step = pr && y < line ? pr * smooth(line - 0.002, line - 0.03, y) * smooth(lerp(y0, line, 0.3), lerp(y0, line, 0.8), y) * smooth(0.25, 0.7, s) * (1 - smooth(L - 0.6, L - 0.2, s)) : 0;
      return hw * pw(photoSide(y0, yb, line), y) + 0.009 * fl - step;
    }
    const creaseY = lerp(m.sillY, m.beltY, m.crease);
    const arch = false;
    const sh = m.shape ?? {};
    const tuck = sh.tuck ?? 0.92, tumble = sh.tumble ?? 0.994, round = sh.round ?? 0;
    const cY = Math.max(y0 + 0.02, Math.min(Math.max(y0 + 0.06, creaseY), yb - 0.09));
    const w05 = arch ? 0.998 : lerp(tuck, 1, 0.81);
    // convex lower side: the mid point between sill and crease bulges out by `round`
    const lowY = lerp(y0 + 0.05, cY, 0.5), lowLin = lerp(w05, 1, 0.5);
    const low = arch ? 0.999 : lerp(lowLin, 1, round * 0.85);
    const upY = lerp(cY, yb - 0.07, 0.5), up = lerp(1, tumble, 0.42);
    // fender-top peak over the front fender only (fades out at the cowl)
    const peak = 1 + (sh.peak ?? 0) * (1 - smooth(m.gh.sA0 - 0.3, m.gh.sA0 + 0.2, s));
    // over a tall arch (its top near the belt) the key heights cross each other; keep them in order,
    // or the profile folds back on itself and the fender top over the wheel shades crumpled
    const kp: [number, number][] = [[y0, arch ? 0.992 : tuck], [y0 + 0.05, w05], [lowY, low], [cY, 1], [upY, up], [yb - 0.07, tumble], [yb - 0.025, peak], [yb, 0.968]];
    for (let k = kp.length - 2; k >= 0; k--) kp[k][0] = Math.min(kp[k][0], kp[k + 1][0] - 1e-4 * (kp.length - k));
    for (let k = 1; k < kp.length; k++) kp[k][0] = Math.max(kp[k][0], kp[k - 1][0] + 1e-4);
    return hw * pw(kp, y);
  };

  /** Hood and deck-lid spans, and their cross shut lines (hero reference cars). */
  const DECK: [number, number] = [m.gh.sC0 + 0.12, L - 0.1];
  const LID_X = [...(m.hood ?? []), ...DECK];
  const lidAt = (s: number) => (!!m.hood && s > m.hood[0] - 0.001 && s < m.hood[1] + 0.001) || (s > DECK[0] - 0.001 && s < DECK[1] + 0.001);
  const section = (s: number): Section => {
    const hw = halfW(s), y0 = bottomY(s), yt = topY(s), yb = Math.min(beltAt(s), yt);
    const creaseY = lerp(m.sillY, m.beltY, m.crease);
    // Every station gets the same rows in the same order (the order they have mid-body), clamped
    // into [y0, yb] and kept monotonic. Dropping rows at the arches (as before) shifted row
    // indices between neighbouring stations, twisting the quads into visible shading bands.
    const cY = Math.max(y0 + 0.02, Math.min(Math.max(y0 + 0.06, creaseY), yb - 0.09));
    const raw = ph ? [...photoRows(y0, yb), ...extraY] : [y0, y0 + 0.05, lerp(y0 + 0.05, cY, 0.5), creaseY, lerp(cY, yb - 0.07, 0.5), ...extraY, yb - 0.07, yb - 0.025, yb];
    let prev = -Infinity;
    const ys = SIDE_ORDER(raw.length).map((k) => {
      let y = clamp(raw[k], y0, yb);
      if (y < prev + 0.0015) y = prev + 0.0015;
      return (prev = y);
    });
    const e = endRoll(s);
    // hero reference cars: the door gaps are grooves in the skin (across at the seams, along the rocker)
    const dip = ph ? (doorSeams.some((d) => Math.abs(d - s) < 0.0008) ? GROOVE : 0) : 0;
    const inDoors = ph && doorSeams.length > 1 && s > doorSeams[0] - 0.001 && s < doorSeams[doorSeams.length - 1] + 0.001;
    const side: V3[] = ys.map((y, k) => [sideX(s, y) - e - Math.max(dip, inDoors && y0 < rockY - 0.02 && SIDE_ORDER(raw.length)[k] === 3 ? GROOVE : 0), y, Z(s + rake(s, y))]);
    if (ph) {
      const lid = lidAt(s), press = m.hood ? photoPress(s, m.hood) : 0;
      const cross = lid && LID_X.some((d) => Math.abs(d - s) < 0.0008) ? GROOVE : 0;
      const pts = photoTop(ph.seam, lid ? GROOVE : 0, press, m.crown);
      const half: V3[] = [[side[side.length - 1][0], yb, side[side.length - 1][2]], ...pts.map(([f, h], k) => [f > 0 ? hw * f - e - (k < 1 ? dip : 0) : 0, Math.max(k < 2 ? yb + 0.002 : 0, yt + h - e - (k >= PHOTO_SEAM - 1 ? Math.max(0, cross - (k === PHOTO_SEAM - 1 && lid ? GROOVE : 0)) : 0)), Z(s + rake(s, yt))] as V3)];
      return { s, side, top: [...half, ...half.slice(0, -1).reverse().map((p) => [-p[0], p[1], p[2]] as V3)], under: [[-side[0][0], side[0][1], side[0][2]], side[0]] };
    }
    const crown = m.crown * (yt > yb + 0.02 ? 1 : 0);
    const topPts: [number, number][] = lod === 0
      ? [[0.968, yb], [0.95, yt], [0.74, yt + crown * 0.5], [0.4, yt + crown * 0.88], [0, yt + crown]]
      : [[0.968, yb], [0.95, yt], [0.74, yt + crown * 0.5], [0.4, yt + crown * 0.88], [0, yt + crown]]; // LOD1: the same rounded shoulder
    const half = topPts.map(([f, y], k) => [f > 0 ? hw * f - e : 0, k === 0 ? y : y - e, Z(s + rake(s, y))] as V3);
    const top = [...half, ...half.slice(0, -1).reverse().map((p) => [-p[0], p[1], p[2]] as V3)];
    return { s, side, top, under: [[-side[0][0], side[0][1], side[0][2]], side[0]] };
  };

  // ---------------------------------------------------------------- door seams (shared by stations, trim, door split)
  const doorSeams: number[] = [];
  const truckCabDoors = TRUCK_CAB.has(m.cls) && !!m.trim.doors;
  if (truckCabDoors) {
    // trucks: one cab door per side, from behind the front arch (or the windshield base) to the end of the side glass
    const g2 = m.gh;
    const beltS = (u: number) => lerp(g2.sA0, g2.sC0, u);
    const glassEnd = [...g2.bands].reverse().find((b2, i, arr) => b2.k === 'pillar' && arr[i + 1]?.k === 'glass');
    const s0 = Math.max(g2.sA0 + 0.03, m.sF + archR + 0.03);
    let s1 = glassEnd ? beltS(glassEnd.u) + 0.04 : g2.sC0 - 0.08;
    s1 = Math.min(g2.sC0 - 0.05, Math.max(s1, s0 + 0.7));
    if (s1 - s0 > 0.45) doorSeams.push(s0, s1);
  } else if (m.trim.doors) {
    const g2 = m.gh;
    const beltS = (u: number) => lerp(g2.sA0, g2.sC0, u);
    const bandCentres = g2.bands.map((b2, i) => ({ ...b2, c: (b2.u + (g2.bands[i + 1]?.u ?? 1)) / 2 }));
    const bPillar = bandCentres.find((b2, i) => i > 0 && b2.k === 'pillar' && b2.c < 0.8);
    const lastGlass = [...g2.bands].reverse().find((b2) => b2.k === 'glass' || b2.k === 'opera');
    doorSeams.push(g2.sA0 + 0.03);
    if (bPillar) doorSeams.push(beltS(bPillar.c));
    // the rear door ends at the post behind its own window, over the wheel (its lower edge follows the arch: doorArch)
    const nb = bPillar ? g2.bands.findIndex((x) => x.k === 'pillar' && x.u > bPillar.c) : -1;
    const post = nb < 0 ? 1 : g2.bands[nb + 1]?.k === 'glass' ? (g2.bands[nb].u + g2.bands[nb + 1].u) / 2 : g2.bands[nb].u;
    doorSeams.push(bPillar ? Math.min(rearS + 0.08, beltS(post) + (g2.bands[nb + 1]?.k === 'glass' ? 0 : 0.05)) : beltS(lastGlass && lastGlass.k === 'opera' ? lastGlass.u : 0.6));
  }

  /** The shut line round the rear wheel arch, top to sill (car space y, z), when the last door reaches over the wheel. */
  const doorArch: [number, number][] = [];
  if (doorSeams.length > 2 && doorSeams[2] > rearS - archR - 0.05) {
    const rr = archR + 0.042, a0 = Math.acos(clamp((doorSeams[2] - rearS) / rr, -1, 1)), a1 = Math.PI + Math.asin(clamp((R - m.sillY + 0.07) / rr, -1, 1)), n = 10;
    for (let k = 0; k <= n; k++) { const a = lerp(a0, a1, k / n); doorArch.push([R + Math.sin(a) * rr, Z(rearS + Math.cos(a) * rr)]); }
  }
  /** Where a door's pull sits (station): 16-17 cm ahead of its rear edge, or ahead of the arch where the door narrows over it. */
  const pullAt = (i: number, back: number, y: number) => {
    if (i !== 2 || !doorArch.length) return doorSeams[i] - back;
    const h = y - 0.06 - R, rr = archR + 0.042;
    return Math.min(doorSeams[i] - back, h < rr ? rearS - Math.sqrt(rr * rr - h * h) - 0.1 : 99);
  };

  // ---------------------------------------------------------------- stations
  const st = new Set<number>(), SEAM_W = ph ? 0.004 : 0.006;
  if (lod === 0) for (const sd of doorSeams) { st.add(sd); st.add(sd - SEAM_W); st.add(sd + SEAM_W); } // doors cut cleanly along their seams
  else for (const sd of doorSeams) { st.add(sd - 0.004); st.add(sd + 0.004); } // LOD1: a dark 8 mm cell at each door seam (no cut)
  if (lod === 0 && PASSENGER.has(m.cls)) for (const sd of ph ? LID_X : DECK) { st.add(sd); st.add(sd - SEAM_W); st.add(sd + SEAM_W); } // deck lid seams
  const n = Math.max(lod === 0 ? 14 : 8, Math.round(L / (lod === 0 ? 0.42 : 0.6)));
  for (let i = 0; i <= n; i++) st.add(L * i / n);
  for (const a of axles) {
    if (ph) for (let i = 0; i <= 26; i++) st.add(a.s + archR * Math.cos((i / 26) * Math.PI));
    const k = ph || lod === 1 ? 0 : 8;
    for (let i = -k; i <= k; i++) st.add(a.s + (archR * i) / Math.max(k, 1));
    // the coarse car: even steps round the arch (four even steps along the body cut it square)
    if (!ph && lod === 1) for (let i = 0; i <= 8; i++) st.add(a.s + archR * Math.cos((i / 8) * Math.PI));
    st.add(a.s - archR - 0.01); st.add(a.s + archR + 0.01);
  }
  for (const [s] of m.top) st.add(s);
  if (m.bed) { st.add(m.bed.s0); st.add(m.bed.s1); }
  if (m.hood) { st.add(m.hood[0]); st.add(m.hood[1]); }
  st.add(m.gh.sA0); st.add(m.gh.sC0);
  const step = stepRange(m); // a walk-in's open cab doorway: the skin stops at its edges
  if (step) for (const s of step) st.add(s);
  if (lod === 0) for (const s of [0.03, 0.08, 0.16, L - 0.03, L - 0.08, L - 0.16]) st.add(s);
  // the rolled end edges, and the plan-view corners (the fender caps) sampled densely enough to read round
  if (lod === 0) for (const s of [0.005, 0.01, ROLL]) { st.add(s); st.add(L - s); }
  else { st.add(ROLL); st.add(L - ROLL); }
  for (const f of lod === 0 ? [0.04, 0.1, 0.18, 0.28, 0.4, 0.55, 0.72, 0.88] : [0.15, 0.4, 0.7]) { st.add(m.cornerF * f); st.add(L - m.cornerR * f); }
  if (m.wood) { st.add(m.wood.s0); st.add(m.wood.s1); }
  // Seam stations (door and deck-lid cuts, ±6 mm) must survive: other stations too close to a seam
  // are dropped instead (a dropped seam station left the cut ragged: slivers hanging in the gap)
  const keep = new Set<number>([0, L, ...(m.bed ? [m.bed.s0, m.bed.s1] : [])].map((s) => Math.round(s * 1000) / 1000));
  if (lod === 1) for (const sd of doorSeams) for (const k of [sd - 0.004, sd + 0.004]) keep.add(Math.round(k * 1000) / 1000);
  if (lod === 1 && !ph) for (const a of axles) { // the arch keeps its ends and its curve (dropped ends left a slanted cut behind the wheel)
    for (let i = 0; i <= 8; i++) keep.add(Math.round((a.s + archR * Math.cos((i / 8) * Math.PI)) * 1000) / 1000);
    for (const k of [-1, 1]) keep.add(Math.round((a.s + k * (archR + 0.01)) * 1000) / 1000);
  }
  if (lod === 0) for (const sd of [...doorSeams, ...(PASSENGER.has(m.cls) ? (ph ? LID_X : DECK) : [])]) for (const k of [sd - SEAM_W, sd, sd + SEAM_W]) keep.add(Math.round(k * 1000) / 1000);
  // a row just outside each groove: its lip's leaning normal otherwise shaded the whole next cell, a white band 10 cm wide beside the doors
  if (ph) for (const sd of [...doorSeams, ...LID_X]) for (const k of [sd - SEAM_W - 0.01, sd + SEAM_W + 0.01]) { const v = Math.round(k * 1000) / 1000; if (v > 0 && v < L) { st.add(v); keep.add(v); } }
  const minGap = lod === 0 ? 0.004 : 0.07;
  const cand = [...new Set([...st].filter((s) => s >= 0 && s <= L).map((s) => Math.round(s * 1000) / 1000))].sort((a, b) => a - b);
  const stations: number[] = [];
  for (const s of cand) {
    if (keep.has(s)) { while (stations.length && !keep.has(stations[stations.length - 1]) && s - stations[stations.length - 1] <= minGap) stations.pop(); stations.push(s); continue; }
    if (stations.length && s - stations[stations.length - 1] <= minGap) continue;
    if (cand.some((k) => keep.has(k) && k > s && k - s <= minGap)) continue;
    stations.push(s);
  }
  const secs = stations.map(section);

  // Side rows must have equal vertex counts along a grid: resample each section's side to the
  // maximum count by duplicating the top vertex (degenerate quads, invisible).
  const sideN = Math.max(...secs.map((c) => c.side.length));
  for (const c of secs) while (c.side.length < sideN) c.side.splice(c.side.length - 1, 0, c.side[c.side.length - 1]);

  const inside: V3 = [0, (m.sillY + m.beltY) / 2, Z(L / 2)];
  const sCell = (i: number) => (stations[i] + stations[i + 1]) / 2;
  const lowerSlot = (s: number, y: number): Slot => {
    if (lod === 1 && doorSeams.some((sd) => Math.abs(s - sd) < 0.0045)) return 'shut'; // the seam cell
    if (ph && (doorSeams.some((sd) => Math.abs(s - sd) < 0.0041) || (Math.abs(y - rockY) < 0.0051 && s > doorSeams[0] && s < doorSeams[doorSeams.length - 1]))) return 'grille';
    if (m.wood && s > m.wood.s0 && s < m.wood.s1 && y > m.wood.y0 && y < m.wood.y1) return 'wood';
    if (m.twoTone?.(s, y)) return 'paint2';
    return 'paint';
  };
  // Right and left sides
  for (const sideSign of [1, -1]) {
    const rows = secs.map((c) => c.side.map((p) => [p[0] * sideSign, p[1], p[2]] as V3));
    b.grid(rows, (i, j) => {
      if (step && sCell(i) > step[0] && sCell(i) < step[1]) return null; // stepCab closes the sill below it
      const yc = (rows[i][j][1] + rows[i][j + 1][1]) / 2;
      return lowerSlot(sCell(i), yc);
    }, { inside });
  }
  // Top (hood cells go to the hood builder)
  const topRows = secs.map((c) => c.top);
  const nTop = topRows[0].length;
  const jS = ph ? PHOTO_SEAM : 1; // first column of the hood and deck panels
  const isHood = (i: number, j: number) => lod === 0 && !!m.hood && sCell(i) > m.hood[0] && sCell(i) < m.hood[1] && j >= jS && j < nTop - 1 - jS;
  /** Hero reference cars: the walls of the hood and deck shut-line grooves. */
  const topGroove = (i: number, j: number) => {
    if (!ph || !lidAt(sCell(i))) return !!ph && j >= jS && j < nTop - 1 - jS && LID_X.some((d) => Math.abs(d - sCell(i)) < 0.0041);
    return j === jS || j === jS - 1 || j === nTop - 1 - jS || j === nTop - 2 - jS || (j > jS && j < nTop - 2 - jS && LID_X.some((d) => Math.abs(d - sCell(i)) < 0.0041));
  };
  // passenger cars with a modelled cabin: no painted deck across the cabin at the belt (it hid the
  // seats and dash from outside the glass); the cabin shell and floor close it instead
  const openCabin = (i: number, j: number) => lod === 0 && PASSENGER.has(m.cls) && sCell(i) > m.gh.sA0 + 0.01 && sCell(i) < m.gh.sC0 - 0.01 && j >= 1 && j < nTop - 2;
  const inStep = (i: number, j: number) => !!step && sCell(i) > m.gh.sA0 + 0.01 && sCell(i) < step[1] && (sCell(i) > step[0] || (j >= 1 && j < nTop - 2));
  const inBed = (i: number, j: number) => !!m.bed && sCell(i) > m.bed.s0 && sCell(i) < m.bed.s1 && j >= 1 && j < nTop - 2;
  b.grid(topRows, (i, j) => (isHood(i, j) || openCabin(i, j) || inStep(i, j) || inBed(i, j) ? null : topGroove(i, j) || (ph && doorSeams.some((d) => Math.abs(d - sCell(i)) < 0.0041) && (j < 2 || j > nTop - 4)) ? 'grille' : m.twoTone?.(sCell(i), 9) ? 'paint2' : 'paint'), { inside });
  if (m.hood) hoodB.grid(topRows, (i, j) => (isHood(i, j) ? (topGroove(i, j) ? 'shut' : m.twoTone?.(sCell(i), 9) ? 'paint2' : 'paint') : null), { inside });
  // Underside
  b.grid(secs.map((c) => c.under), 'under', { facing: [0, -1, 0] });
  // Pickup bed: inner side walls under the top rails, a floor, the bulkhead behind the cab, the
  // tailgate's inner face and the rear wheel tubs
  if (m.bed) {
    const bd = m.bed, ns = lod === 0 ? 16 : 4, wf = 0.95;
    const ss = Array.from({ length: ns + 1 }, (_, k) => lerp(bd.s0, bd.s1, k / ns));
    const yTop = (s: number) => beltAt(s) - 0.004;
    for (const sx of [1, -1]) b.grid(ss.map((s) => [[sx * wf * halfW(s), bd.floorY, Z(s)], [sx * wf * halfW(s), yTop(s), Z(s)]] as V3[]), 'paint', { facing: [-sx, 0, 0] });
    b.grid(ss.map((s) => [[-wf * halfW(s), bd.floorY, Z(s)], [wf * halfW(s), bd.floorY, Z(s)]] as V3[]), 'shut', { facing: [0, 1, 0] });
    for (const [s, f] of [[bd.s0, 1], [bd.s1, -1]] as const) {
      const x = wf * halfW(s);
      b.grid([[[-x, bd.floorY, Z(s)], [x, bd.floorY, Z(s)]], [[-x, yTop(s), Z(s)], [x, yTop(s), Z(s)]]], 'paint', { facing: [0, 0, f] });
    }
    if (lod === 0) {
      // floor ribs, and the tubs over the rear wheels
      for (let k = 1; k < 8; k++) { const x = -wf * halfW(bd.s1) + (2 * wf * halfW(bd.s1) * k) / 8; b.rbox('shut', x, bd.floorY + 0.008, Z((bd.s0 + bd.s1) / 2), 0.035, 0.016, bd.s1 - bd.s0 - 0.04, 0.006); }
      const tubTop = R + archR + 0.03;
      if (tubTop > bd.floorY) for (const sx of [1, -1]) {
        const tw = m.tireW + 0.12;
        b.rbox('paint', sx * (wf * halfW(rearS) - tw / 2), (bd.floorY + tubTop) / 2, Z(rearS), tw, tubTop - bd.floorY, archR * 2 + 0.06, 0.03);
      }
    }
  }
  // Shoulder join (side top vertex to top first vertex are the same point: hard crease, nothing to fill).
  // End caps
  // End faces: rows straight across from each right-side point to its mirror (no fan from the
  // centre: its long slivers to the shoulder and the corners shaded as crumpled facets)
  for (const [c, f] of [[secs[0], -1], [secs[secs.length - 1], 1]] as const) {
    const nHalf = (c.top.length + 1) / 2;
    const right: V3[] = [...c.side, ...c.top.slice(1, nHalf)];
    const across = lod === 0 ? 6 : 2;
    const rows = right.map((p) => Array.from({ length: across + 1 }, (_, k) => [lerp(p[0], -p[0], k / across), p[1], p[2]] as V3));
    b.grid(rows, 'paint', { facing: [0, 0, f] });
  }
  // Wheelhouse liners: an arched shell over the tyre (just inside the arch lip) and a back wall,
  // so you never see through the body, and nothing cuts across the tyre (the old liner boxes'
  // bottom faces sat at hub height and covered the top of the tyre up close)
  if (lod === 0) for (const a of axles) {
    const liner: Slot = 'under';
    // (under a skirt the side tucks in over the wheel: the shell stops short of it, or its edge stood out as a ring)
    const wx = a.skirt ? Math.min(m.W / 2 - 0.05, ...[-0.95, -0.6, 0, 0.6, 0.95].map((k) => sideX(a.s + archR * k, R + archR * Math.sqrt(1 - k * k)) - 0.03)) : m.W / 2 - 0.05, rr = archR - 0.012, zc = Z(a.s), nA = o.hero ? 20 : 10;
    for (const sx of [1, -1]) {
      const xs = [sx * (wx - 0.34), sx * (wx - 0.015)];
      const arc = (x: number, r: number) => Array.from({ length: nA + 1 }, (_, k) => { const t = Math.PI * (-0.04 + 1.08 * k / nA); return [x, R + Math.sin(t) * r, zc + Math.cos(t) * r] as V3; });
      b.grid(xs.map((x) => arc(x, rr)), liner, { facing: [0, -1, 0] });
      b.grid([arc(xs[0], 0.001), arc(xs[0], rr)], liner, { facing: [sx, 0, 0] });
    }
  }

  // ---------------------------------------------------------------- greenhouse
  greenhouse(b, m, o, Z, halfW, lod);
  if (lod === 0 && PASSENGER.has(m.cls)) cabin(b, m, Z, halfW, !!o.hero, !!o.lean);
  if (lod === 0 && PASSENGER.has(m.cls) && m.hood) engineBay(b, m, Z, halfW, topY);
  if (lod === 0 && TRUCK_CAB.has(m.cls) && m.trim.doors) truckCab(b, m, Z, halfW, doorSeams);
  if (step) stepCab(b, m, Z, halfW, step, lod);
  if (REAR_DOORS.has(m.cls)) rearDoors(b, m, Z, halfW, lod);

  // ---------------------------------------------------------------- cargo modules
  for (const c of m.cargo ?? []) { cargo(b, c, Z, lod, m.cls === 'boxtruck'); if (c.skirt !== undefined) boxSkirt(b, m, c, c.skirt, Z, lod); }
  // mud flaps behind the rear wheels of trucks with a body on the frame
  if (lod === 0 && m.cargo?.some((c) => c.kind === 'box' || c.kind === 'packer' || c.kind === 'flatbed' || c.kind === 'tank')) {
    const sR = m.sF + m.wheelbase + m.wheelR + 0.14, xR = (m.trackR ?? m.track) / 2;
    for (const sx of [-1, 1]) b.box('rubber', sx * xR, 0.42, Z(sR), m.dualRear ? 0.55 : 0.32, 0.58, 0.015);
  }
  if (m.frameRails) {
    const f = m.frameRails;
    const len = f.s1 - f.s0;
    for (const sx of [-1, 1]) b.box('under', sx * 0.45, f.y, Z((f.s0 + f.s1) / 2), 0.1, 0.22, len);
    // fuel tank + battery box
    b.box('trim', 0.82, f.y - 0.05, Z(f.s0 + 0.9), 0.5, 0.45, 1.1);
    b.box('under', -0.82, f.y - 0.05, Z(f.s0 + 0.6), 0.45, 0.4, 0.6);
  }

  // ---------------------------------------------------------------- front: grille, lamps, bumper
  const faceZ = (s: number, y: number) => Z(s + rake(s, y));
  const hwF = halfW(0.0);
  const g = m.grille;
  const gz = faceZ(0, (g.y0 + g.y1) / 2) - 0.012 - (g.prow ?? 0);
  {
    const gw = g.hw, gh = g.y1 - g.y0, gy = (g.y0 + g.y1) / 2;
    const crate = lod === 0 && g.kind === 'egg';
    const fr = 0.028;
    const frameSlot: Slot = g.kind === 'truck' || g.kind === 'bus' ? 'trim' : 'chrome';
    if (crate) {
      // a real egg-crate at LOD0: the grille sits on the body's front face (no opening behind it),
      // so the crate is built forward of the face: a black back plate on the face, a lattice of dark
      // blades 5 cm deep in front of it (each cell a recess that shades itself), a deeper surround
      b.box('under', 0, gy, gz + 0.006, gw * 2, gh, 0.008);
      const cw = 0.042, ch = 0.036, nv = Math.max(4, Math.round((gw * 2) / cw)), nh = Math.max(2, Math.round(gh / ch));
      for (let i = 1; i < nv; i++) b.box('trim', -gw + (2 * gw * i) / nv, gy, gz - 0.022, 0.005, gh - fr, 0.05);
      for (let j = 1; j < nh; j++) b.box('trim', 0, g.y0 + (gh * j) / nh, gz - 0.022, gw * 2 - fr, 0.005, 0.05);
    } else b.box('grille', 0, gy, gz + 0.03, gw * 2, gh, 0.05);
    const fd = crate ? 0.065 : 0.04, fz = crate ? gz - 0.02 : gz;
    if (lod === 0) { // rolled surround: one rounded frame, its outer edges radiused
      const ow = gw * 2 + fr, oh = gh, rr = 0.01;
      const ring = (hx: number, hy: number, r: number, z: number): V3[] => {
        const out: V3[] = [];
        for (const [qx, qy, a0] of [[1, 1, 0], [-1, 1, 0.5], [-1, -1, 1], [1, -1, 1.5]] as const)
          for (let k = 0; k <= 3; k++) { const t = (a0 + k / 6) * Math.PI; out.push([qx * (hx - r) + Math.cos(t) * r, gy + qy * (hy - r) + Math.sin(t) * r, z]); }
        return out;
      };
      const zb = fz + fd / 2, zf = fz - fd / 2, ix = gw - fr / 2, iy = gh / 2 - fr;
      // outer wall, rolled front lip, flat front, inner wall back into the crate
      b.grid([ring(ow / 2, oh / 2, rr, zb), ring(ow / 2, oh / 2, rr, zf + rr), ring(ow / 2 - rr * 0.3, oh / 2 - rr * 0.3, rr * 0.75, zf + rr * 0.3), ring(ow / 2 - rr, oh / 2 - rr, rr * 0.2, zf),
        ring(ix + 0.004, iy + 0.004, 0.006, zf), ring(ix, iy, 0.004, zf + 0.006), ring(ix, iy, 0.004, zb)], frameSlot, { closeJ: true, facing: [0, 0, -1], smooth: false });
    } else {
      b.box(frameSlot, 0, g.y1 - fr / 2, fz, gw * 2 + fr, fr, fd);
      b.box(frameSlot, 0, g.y0 + fr / 2, fz, gw * 2 + fr, fr, fd);
      b.box(frameSlot, gw, gy, fz, fr, gh, fd);
      b.box(frameSlot, -gw, gy, fz, fr, gh, fd);
    }
    const bars = lod === 0 ? g.bars : Math.min(2, g.bars);
    const barSlot: Slot = g.kind === 'bus' ? 'trim' : 'chrome';
    if (g.kind === 'vert' || g.kind === 'egg') for (let i = 1; i < bars; i++) b.box(barSlot, -gw + (2 * gw * i) / bars, gy, gz + 0.008, 0.012, gh - fr, 0.03);
    if (g.kind === 'horiz' || g.kind === 'egg' || g.kind === 'bus' || g.kind === 'truck') {
      const hb = g.kind === 'egg' ? 2 : bars;
      for (let i = 1; i < hb; i++) b.box(g.kind === 'truck' ? 'chrome' : barSlot, 0, g.y0 + (gh * i) / hb, gz + 0.006, gw * 2, g.kind === 'truck' ? 0.03 : 0.014, 0.03);
    }
    if (g.prow) { // stand-up grille: side blades back to the face
      for (const sx of [-1, 1]) b.box('chrome', sx * gw, gy, gz + (g.prow ?? 0) / 2 + 0.01, 0.02, gh, (g.prow ?? 0) + 0.02);
      b.box('chrome', 0, g.y1 + 0.01, gz + (g.prow ?? 0) / 2, gw * 2 + 0.03, 0.02, (g.prow ?? 0) + 0.03);
    }
  }
  const head: V3[] = [];
  {
    const h = m.headlamps;
    const centers: number[] = [];
    const xo = hwF - h.xOut;
    if (h.kind === 'quadRound' || h.kind === 'quadRect') centers.push(xo, xo - h.size * 1.22);
    else centers.push(xo);
    const hz = faceZ(0, h.y) - 0.01;
    // housing panel
    const hsSlot = h.housing ?? (ph ? 'satin' : 'grille');
    const span = Math.abs(centers[0] - centers[centers.length - 1]);
    for (const sx of [-1, 1]) {
      const cx = sx * (centers[0] + centers[centers.length - 1]) / 2;
      if (lod === 0) b.rbox(hsSlot, cx, h.y, hz + 0.02, span + h.size * 1.3, h.size * 1.3, 0.05, 0.014);
      else b.box(hsSlot, cx, h.y, hz + 0.02, span + h.size * 1.3, h.size * 1.3, 0.05);
      for (const c of centers) {
        const x = sx * c;
        head.push([x, h.y, hz - 0.03]);
        if (lod === 1) { // round lamps stay round (a 12-sided lens) so the face reads the same across the swap
          if (h.kind === 'quadRound' || h.kind === 'dualRound') b.add('headlamp', new THREE.CylinderGeometry(h.size / 2, h.size / 2, 0.03, 12, 1, false).rotateX(Math.PI / 2), new THREE.Matrix4().makeTranslation(x, h.y, hz - 0.02));
          else {
            // the lens uv drawn in toward the centre: a rectangular lamp's glow reaches its corners (LOD1 lamp shader)
            const bx = new THREE.BoxGeometry(h.size, h.size, 0.03), u = bx.getAttribute('uv');
            for (let i = 0; i < u.count; i++) u.setXY(i, 0.5 + (u.getX(i) - 0.5) * 0.7, 0.5 + (u.getY(i) - 0.5) * 0.7);
            b.add('headlamp', bx, new THREE.Matrix4().makeTranslation(x, h.y, hz - 0.02));
          }
          continue;
        }
        if ((h.kind === 'quadRound' || h.kind === 'dualRound') && lod === 0) {
          // sealed beam: a rolled chrome bezel, a parabolic chrome reflector with the bulb at its
          // focus, and a domed prismatic lens over it (glass: the reflector shows through up close)
          const r = h.size / 2, segs = o.hero ? 28 : 16;
          const ring = (rad: number, z: number): V3[] => Array.from({ length: segs }, (_, k) => { const t = (k / segs) * Math.PI * 2; return [x + Math.cos(t) * rad, h.y + Math.sin(t) * rad, z] as V3; });
          b.grid([ring(r * 0.97, hz - 0.006), ring(r * 1.06, hz - 0.017), ring(r * 1.17, hz - 0.019), ring(r * 1.25, hz - 0.006), ring(r * 1.27, hz + 0.012)], 'chrome', { closeJ: true, facing: [0, 0, -1] });
          const bowl: V3[][] = [];
          for (let k = 0; k <= 5; k++) { const f = 0.12 + (0.86 * k) / 5; bowl.push(ring(r * f, hz + 0.004 + 0.05 * (1 - f * f))); }
          b.grid(bowl, 'chrome', { closeJ: true, facing: [0, 0, -1] });
          b.add('white', new THREE.SphereGeometry(0.011, 8, 6), new THREE.Matrix4().makeTranslation(x, h.y, hz + 0.03)); // bulb
          const dome: V3[][] = [];
          for (let k = 0; k <= 4; k++) { const f = k === 0 ? 0.02 : k / 4; dome.push(ring(r * 0.98 * f, hz - 0.006 - 0.012 * (1 - f * f))); }
          b.grid(dome, 'headlamp', { closeJ: true, facing: [0, 0, -1] });
        } else if (h.kind === 'quadRound' || h.kind === 'dualRound') {
          const r = h.size / 2, segs = lod === 0 ? 12 : 6;
          const rot = new THREE.Matrix4().makeRotationX(Math.PI / 2);
          const bez = new THREE.CylinderGeometry(r * 1.18, r * 1.22, 0.035, segs, 1, true);
          b.add('chrome', bez, new THREE.Matrix4().makeTranslation(x, h.y, hz - 0.012).multiply(rot));
          b.add('chrome', new THREE.SphereGeometry(r * 0.98, segs, 2, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), new THREE.Matrix4().makeTranslation(x, h.y, hz + 0.02).multiply(new THREE.Matrix4().makeRotationX(-Math.PI / 2)).multiply(new THREE.Matrix4().makeScale(1, 0.45, 1))); // reflector bowl
          const lens = new THREE.SphereGeometry(r, segs, lod === 0 ? 3 : 1, 0, Math.PI * 2, 0, Math.PI / 2);
          b.add('headlamp', lens, new THREE.Matrix4().makeTranslation(x, h.y, hz - 0.005).multiply(new THREE.Matrix4().makeRotationX(-Math.PI / 2)).multiply(new THREE.Matrix4().makeScale(1, 0.35, 1)));
        } else {
          const w = h.size * 1.15, hh = h.size * 0.85;
          b.rbox('chrome', x, h.y, hz - 0.01, w + 0.03, hh + 0.03, 0.03, 0.01);
          b.rbox('headlamp', x, h.y, hz - 0.03, w, hh, 0.02, 0.008);
        }
      }
      // parking / turn lamps (amber) below the headlamps, in the grille line
      if (lod === 0) {
        const ix = sx * (centers[0] + 0.02), iy = m.bumper.y + m.bumper.h + 0.05, iz = faceZ(0, m.bumper.y + 0.1) - 0.015;
        b.rbox('indicator', ix, iy, iz, 0.16, 0.05, 0.02, 0.008);
        if (ph) { // a bright bezel round the lens, and the lens's own flutes
          b.box('chrome', ix, iy + 0.028, iz, 0.172, 0.006, 0.028); b.box('chrome', ix, iy - 0.028, iz, 0.172, 0.006, 0.028);
          for (const e of [-1, 1]) b.box('chrome', ix + e * 0.083, iy, iz, 0.006, 0.056, 0.028);
          for (let k = -4; k <= 4; k++) b.box('indicator', ix + k * 0.017, iy, iz - 0.0105, 0.009, 0.044, 0.003);
        }
      }
      else b.box('indicator', sx * (centers[0] + 0.02), m.bumper.y + m.bumper.h + 0.05, faceZ(0, m.bumper.y + 0.1) - 0.015, 0.16, 0.05, 0.02);
    }
  }
  const bodies = (m.cargo ?? []).filter((c) => c.kind === 'box' || c.kind === 'packer' || c.kind === 'flatbed' || c.kind === 'tank');
  const lastCargo = bodies.length ? bodies[bodies.length - 1] : null;
  // LOD0 bumpers are their own meshes, so they can sag and come off; LOD1 keeps them in the body
  const bumpFB = lod === 0 ? new GeoBuilder() : b, bumpRB = lod === 0 ? new GeoBuilder() : b;
  if (o.hero) { bumpFB.sub = bumpRB.sub = o.heroSub ?? 1; bumpFB.tubeSegs = bumpRB.tubeSegs = Math.max(5, 6 + 2 * ((o.heroSub ?? 1) - 1)); }
  bumper(bumpFB, m.bumper, 'front', m, Z, halfW, lod, undefined, !!ph);
  bumper(bumpRB, m.rearBumper ?? m.bumper, 'rear', m, Z, halfW, lod, lastCargo ? { s: lastCargo.s1, hw: lastCargo.hw } : undefined, !!ph);

  // ---------------------------------------------------------------- rear lamps
  const tail: V3[] = [];
  {
    const t = m.taillamps;
    const tz = (y: number) => (lastCargo ? Z(lastCargo.s1) : Z(L + rake(L, y))) + 0.012;
    const hwR = (lastCargo ? lastCargo.hw : halfW(L)) - 0.03;
    const ty = (t.y0 + t.y1) / 2, th = t.y1 - t.y0;
    const addLamp = (x: number, w: number) => {
      if (lod === 0) b.box('chrome', x, ty, tz(ty) - 0.004, w + 0.03, th + 0.03, 0.02);
      b.box('taillamp', x, ty, tz(ty) + 0.004, w, th, 0.02);
      tail.push([x, ty, tz(ty) + 0.02]);
    };
    if (t.kind === 'band') {
      const w = hwR - 0.12;
      for (const sx of [-1, 1]) addLamp(sx * (0.12 + w / 2), w);
      b.box('reverse', 0, ty, tz(ty) + 0.004, 0.2, th * 0.6, 0.02);
    } else if (t.kind === 'corner' || t.kind === 'block') {
      const w = t.kind === 'corner' ? 0.32 : 0.42;
      for (const sx of [-1, 1]) { addLamp(sx * (hwR - w / 2), w); b.box('reverse', sx * (hwR - w - 0.1), ty, tz(ty) + 0.004, 0.1, th * 0.7, 0.02); }
    } else if (t.kind === 'vertical') {
      for (const sx of [-1, 1]) addLamp(sx * (hwR - 0.06), 0.1);
    } else if (t.kind === 'truck') {
      for (const sx of [-1, 1]) for (const k of [0, 1]) {
        const x = sx * (hwR - 0.12 - k * 0.2);
        b.box(k ? 'indicator' : 'taillamp', x, ty, tz(ty) + 0.004, 0.14, Math.min(0.14, th), 0.03);
        if (!k) tail.push([x, ty, tz(ty) + 0.02]);
      }
    }
  }

  // ---------------------------------------------------------------- trim
  // LOD1 keeps the side moulding, rocker strip and wheel lips (coarse) so the car's lines don't
  // vanish at the swap; door shut lines and handles are LOD0 only
  {
    const sideRun = (y: number, slot: Slot, prof0: [number, number][]) => {
      const prof: [number, number][] = lod === 0 ? prof0 : [prof0[0], [prof0[1][0], 0], prof0[prof0.length - 1]];
      for (const sx of [1, -1]) {
        let run: V3[] = [];
        const flush = () => { if (run.length > 1) b.sweep(slot, sx > 0 ? run : run.slice().reverse(), prof); run = []; };
        let lastS = -9;
        for (const s of stations) {
          if (s < 0.12 || s > L - 0.12 || bottomY(s) > y - 0.03 || beltAt(s) < y + 0.02) { flush(); lastS = -9; continue; }
          if (s - lastS < (lod === 0 ? 0.4 : 0.9) && bottomY(s + 0.05) <= y - 0.03 && s < L - 0.5) continue;
          run.push([sx * (sideX(s, y) - 0.002), y, Z(s)]); lastS = s;
        }
        flush();
      }
    };
    if (m.trim.side) sideRun(m.trim.side.y, m.trim.side.kind === 'chrome' ? 'chrome' : 'rubber', [[0, -0.016], [0.012, -0.012], [0.014, 0.012], [0, 0.016]]);
    if (m.trim.rocker) sideRun(m.sillY + 0.045, 'chrome', [[0, -0.03], [0.008, -0.025], [0.008, 0.025], [0, 0.03]]);
    // wheel-lip mouldings follow the arch edge
    if (m.trim.wheelLip) for (const a of axles) for (const sx of [1, -1]) {
      const pts: V3[] = [];
      // sampled finely enough that the chrome reads as a smooth curve up close (was 8 points)
      const nK = o.hero ? 40 : lod === 0 ? 18 : 7;
      for (let k = 0; k <= nK; k++) {
        const s0 = a.s - archR + (2 * archR * k) / nK;
        const y = bottomY(s0);
        if (y <= m.sillY + 0.005 && k > 0 && k < nK) continue;
        pts.push([sx * (sideX(s0, y + 0.01) + 0.004), y + 0.008, Z(s0)]);
      }
      if (pts.length > 2) b.tubePath('chrome', pts, 0.011, o.hero ? 8 : lod === 0 ? 5 : 3);
    }
    // door shut lines + handles: front edge at the A-pillar foot, a seam at the B-pillar, the rear edge ahead of the rear arch
    if (m.trim.doors && lod === 0 && !ph) {
      const seams = doorSeams.length ? doorSeams : [m.gh.sA0 + 0.03];
      for (const sx of [1, -1]) {
        for (const sSeam of seams) {
          const pts: V3[] = [];
          const nk = o.hero ? 10 : 2;
          for (let k = 0; k <= nk; k++) { const y = lerp(Math.max(bottomY(sSeam), m.sillY) + 0.04, m.beltY - 0.012, k / nk); pts.push([sx * (sideX(sSeam, y) + 0.0015), y, Z(sSeam)]); }
          b.tubePath('grille', pts, o.hero ? 0.0028 : 0.0035, 3);
        }
        // handles just ahead of each door's rear edge, below the belt
        for (let i = 1; i < seams.length; i++) {
          const hs = doorSeams.length ? pullAt(i, 0.16, m.beltY - 0.07) : seams[i] - 0.16, hx = sx * (sideX(hs, m.beltY - 0.07) + 0.01);
          b.box('chrome', hx, m.beltY - 0.07, Z(hs), 0.02, 0.028, 0.17);
          if (o.hero) { // recessed pull cup and the lock barrel
            b.box('grille', hx - sx * 0.006, m.beltY - 0.084, Z(hs), 0.012, 0.012, 0.13);
            b.add('chrome', new THREE.CylinderGeometry(0.009, 0.009, 0.012, 12).rotateZ(Math.PI / 2), new THREE.Matrix4().makeTranslation(hx + sx * 0.004, m.beltY - 0.07, Z(hs) + 0.11));
          }
        }
      }
    }
    if (ph) photoDetails({ b, m, Z, halfW, topY, sideX, screen: (end, xf, v) => screenPoint(m, o, Z, halfW, end, xf, v), axles, archR, doorSeams, pullAt });
    else if (o.hero) heroDetails(b, m, Z, halfW, topY, stations, rearS, archR);
  }

  // ---------------------------------------------------------------- extras
  const decals: DecalAnchor[] = [];
  let beacon: THREE.BufferGeometry | null = null;
  const bb = new GeoBuilder(); // emergency lights (animated separately: taillamp slot -> beacon material)
  const gh = m.gh;
  const roofTop = gh.roofY + gh.crown;
  const roofMidZ = Z((gh.sA1 + gh.sC1) / 2);
  for (const e of m.extras) {
    if (e === 'taxiLight') {
      const bx = (sl: Slot, y: number, w: number, h: number, d: number, r: number) => (ph ? b.rbox(sl, 0, y, roofMidZ - 0.1, w, h, d, r) : b.box(sl, 0, y, roofMidZ - 0.1, w, h, d));
      // after the cabs in references/ 549869, 549873, 554293, 554331: a small dark box under a bright metal lid that
      // overhangs both faces; TAXI or the medallion number in the middle, OFF and DUTY on lamps of their own either side
      bx('trim', roofTop + 0.012, 0.5, 0.024, 0.15, 0.006);
      bx('trim', roofTop + 0.082, 0.48, 0.124, 0.13, 0.008);
      bx('chrome', roofTop + 0.15, 0.53, 0.01, 0.22, 0.004);
      for (const f of [-1, 1]) {
        const y = roofTop + 0.084, z = roofMidZ - 0.1 + f * 0.067;
        decals.push({ kind: 'taxiSign', pos: [0, y, z], normal: [0, 0, f], w: 0.22, h: 0.11 });
        for (const sx of [-1, 1]) decals.push({ kind: sx * f < 0 ? 'offLamp' : 'dutyLamp', pos: [sx * 0.17, y, z], normal: [0, 0, f], w: 0.118, h: 0.11 });
      }
    } else if (e === 'bubble') {
      const segs = lod === 0 ? 14 : 8;
      bb.add('chrome', new THREE.CylinderGeometry(0.12, 0.13, 0.05, segs), new THREE.Matrix4().makeTranslation(0, roofTop + 0.025, roofMidZ - 0.15));
      bb.add('taillamp', new THREE.SphereGeometry(0.11, segs, 6, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.Matrix4().makeTranslation(0, roofTop + 0.05, roofMidZ - 0.15).multiply(new THREE.Matrix4().makeScale(1, 1.5, 1)));
    } else if (e === 'lightBar') {
      // period twin-beacon bar on the cab roof, plus a siren can in the middle
      const segs = lod === 0 ? 12 : 6, z = Z(gh.sA1 + 0.25);
      bb.add('chrome', new THREE.BoxGeometry(gh.roofHalfW * 1.6, 0.06, 0.22), new THREE.Matrix4().makeTranslation(0, roofTop + 0.03, z));
      for (const sx of [-1, 1]) bb.add('taillamp', new THREE.SphereGeometry(0.1, segs, 5, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.Matrix4().makeTranslation(sx * gh.roofHalfW * 0.62, roofTop + 0.06, z).multiply(new THREE.Matrix4().makeScale(1, 1.6, 1)));
      bb.add('chrome', new THREE.CylinderGeometry(0.09, 0.09, 0.16, segs), new THREE.Matrix4().makeTranslation(0, roofTop + 0.11, z).multiply(new THREE.Matrix4().makeRotationX(Math.PI / 2)));
    } else if (e === 'boxBeacons') {
      const c = m.cargo?.find((k) => k.kind === 'box');
      if (c) for (const sx of [-1, 1]) for (const ss of [c.s0 + 0.12, c.s1 - 0.12]) bb.add('taillamp', new THREE.SphereGeometry(0.08, 8, 4, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.Matrix4().makeTranslation(sx * (c.hw - 0.12), c.y1, Z(ss)).multiply(new THREE.Matrix4().makeScale(1, 1.4, 1)));
    } else if (e === 'coneSign') {
      // roof sign: a giant cone with a swirl of soft-serve (original shape, no character or face)
      const c = m.cargo?.find((k) => k.kind === 'box');
      const y = (c ? c.y1 : roofTop) + 0.05, z = Z(c ? c.s0 + 0.6 : gh.sA1 + 0.6);
      b.add('paint2', new THREE.ConeGeometry(0.22, 0.7, lod === 0 ? 12 : 6), new THREE.Matrix4().makeTranslation(0, y + 0.35, z).multiply(new THREE.Matrix4().makeRotationX(Math.PI)));
      for (let k = 0; k < (lod === 0 ? 3 : 1); k++) b.add('white', new THREE.SphereGeometry(0.24 - k * 0.06, lod === 0 ? 12 : 6, 6), new THREE.Matrix4().makeTranslation(0, y + 0.75 + k * 0.16, z));
    } else if (e === 'cupSign') {
      // roof sign: a steaming paper cup on a saucer (original shape, no logo)
      const c = m.cargo?.find((k) => k.kind === 'box');
      const y = (c ? c.y1 : roofTop) + 0.04, z = Z(c ? c.s0 + 0.55 : gh.sA1 + 0.6), seg = lod === 0 ? 20 : 8;
      b.add('chrome', new THREE.CylinderGeometry(0.05, 0.07, 0.1, 8), new THREE.Matrix4().makeTranslation(0, y + 0.05, z));
      b.add('white', new THREE.CylinderGeometry(0.34, 0.3, 0.05, seg), new THREE.Matrix4().makeTranslation(0, y + 0.12, z));
      b.add('paint2', new THREE.CylinderGeometry(0.26, 0.19, 0.48, seg), new THREE.Matrix4().makeTranslation(0, y + 0.39, z));
      b.add('white', new THREE.CylinderGeometry(0.265, 0.262, 0.1, seg), new THREE.Matrix4().makeTranslation(0, y + 0.47, z));
      b.add('interior', new THREE.CylinderGeometry(0.24, 0.24, 0.012, seg), new THREE.Matrix4().makeTranslation(0, y + 0.632, z));
      if (lod === 0) {
        // handle and three wisps of steam (white, stacked tori)
        b.add('white', new THREE.TorusGeometry(0.1, 0.025, 6, 12, Math.PI * 1.2), new THREE.Matrix4().makeTranslation(0.24, y + 0.4, z).multiply(new THREE.Matrix4().makeRotationZ(-Math.PI * 0.6)));
        for (let k = 0; k < 3; k++) for (let j = 0; j < 3; j++) b.add('white', new THREE.SphereGeometry(0.045 - j * 0.008, 8, 6), new THREE.Matrix4().makeTranslation((k - 1) * 0.1 + Math.sin(j * 1.7 + k) * 0.04, y + 0.7 + j * 0.1, z));
      }
    } else if (e === 'serviceWindow') {
      const c = m.cargo?.find((k) => k.kind === 'box');
      // kerb-side hatch (+x), low enough that the lettering runs above it
      const s0 = c ? c.s0 + 0.5 : 2, len = 1.3, x = (c ? c.hw : m.W / 2) + 0.006, yb = (c ? c.y0 : m.beltY) + 0.65, wh = 0.6;
      b.box('interior', x, yb + wh / 2, Z(s0 + len / 2), 0.012, wh, len);
      b.box('chrome', x + 0.03, yb - 0.02, Z(s0 + len / 2), 0.1, 0.04, len + 0.1); // counter
      b.box('paint2', x + 0.25, yb + wh + 0.08, Z(s0 + len / 2), 0.5, 0.03, len + 0.2, 0, 0, -0.25); // awning
      if (m.livery === 'coffee') {
        // urn, a stack of paper cups and a tray of rolls on the counter
        const seg = lod === 0 ? 14 : 6;
        b.add('chrome', new THREE.CylinderGeometry(0.11, 0.11, 0.36, seg), new THREE.Matrix4().makeTranslation(x - 0.02, yb + 0.18, Z(s0 + 0.25)));
        b.add('interior', new THREE.CylinderGeometry(0.06, 0.08, 0.04, seg), new THREE.Matrix4().makeTranslation(x - 0.02, yb + 0.38, Z(s0 + 0.25)));
        b.add('white', new THREE.CylinderGeometry(0.04, 0.03, 0.22, seg), new THREE.Matrix4().makeTranslation(x + 0.02, yb + 0.11, Z(s0 + 0.55)));
        b.box('trim', x + 0.0, yb + 0.03, Z(s0 + 0.95), 0.16, 0.03, 0.34);
        for (let k = 0; k < (lod === 0 ? 5 : 2); k++) b.add('paint2', new THREE.SphereGeometry(0.045, 8, 5), new THREE.Matrix4().makeTranslation(x + (k % 2) * 0.05 - 0.02, yb + 0.07, Z(s0 + 0.83 + k * 0.06)).multiply(new THREE.Matrix4().makeScale(1, 0.6, 1.3)));
      }
    } else if (e === 'bell' && lod === 0) {
      b.add('chrome', new THREE.SphereGeometry(0.1, 10, 6, 0, Math.PI * 2, 0, Math.PI * 0.6), new THREE.Matrix4().makeTranslation(-0.5, m.bumper.y + m.bumper.h + 0.12, Z(0) - m.bumper.depth * 0.5).multiply(new THREE.Matrix4().makeRotationX(Math.PI)));
    } else if (e === 'roofRack' && lod === 0) {
      for (const sx of [-1, 1]) b.sweep('chrome', [[sx * (gh.roofHalfW - 0.08), roofTop - 0.005, Z(gh.sA1 + 0.35)], [sx * (gh.roofHalfW - 0.08), roofTop + 0.04, Z(gh.sA1 + 0.45)], [sx * (gh.roofHalfW - 0.08), roofTop + 0.04, Z(gh.sC1 - 0.1)], [sx * (gh.roofHalfW - 0.08), roofTop - 0.02, Z(gh.sC1)]], [[-0.012, -0.012], [0.012, -0.012], [0.012, 0.012], [-0.012, 0.012]]);
      for (let k = 0; k < 3; k++) b.box('chrome', 0, roofTop + 0.045, Z(lerp(gh.sA1 + 0.6, gh.sC1 - 0.25, k / 2)), gh.roofHalfW * 2 - 0.16, 0.015, 0.03);
    } else if (e === 'mirrorsBoth' && lod === 0 && m.cls === 'bus') {
      // transit-coach mirrors on long chrome arms from the front corners, out and forward
      for (const sx of [-1, 1]) {
        const x0 = sx * (halfW(0.35) - 0.02), yTop = gh.roofY - 0.28, z0 = Z(0.35);
        const hx = sx * (halfW(0.35) + 0.32), hy = m.beltY + 0.95, hz = Z(-0.32);
        b.tubePath('chrome', [[x0, yTop, z0], [x0 + sx * 0.12, yTop + 0.04, z0 - 0.25], [hx, yTop - 0.02, hz + 0.08], [hx, hy + 0.2, hz]], 0.016, 6);
        b.box('trim', hx, hy, hz, 0.06, 0.38, 0.22, sx * 0.25);
        b.box('glass', hx - sx * 0.032, hy, hz, 0.005, 0.34, 0.18, sx * 0.25);
      }
    } else if ((e === 'mirrorL' || e === 'mirrorsBoth') && !ph) {
      const big = !['sedan', 'police', 'coupe', 'compact', 'wagon', 'taxi'].includes(m.cls);
      for (const sx of e === 'mirrorsBoth' ? [-1, 1] : [-1]) {
        const x = sx * (halfW(gh.sA0) - gh.beltInset + (big ? 0.18 : 0.06));
        const y = m.beltY + (big ? 0.35 : 0.09), z = Z(gh.sA0 + 0.12);
        if (big) {
          // a west coast mirror: a tall head on a frame of two arms, its glass facing back
          const xb = sx * (halfW(gh.sA0) - gh.beltInset), za = z - 0.03;
          b.box('trim', x, y, za, 0.17, 0.36, 0.03);
          b.box('chrome', x, y, za + 0.018, 0.145, 0.33, 0.008);
          for (const dy of [-0.2, 0.2]) b.box('trim', (x + xb) / 2, y + dy, za, Math.abs(x - xb) + 0.04, 0.018, 0.018);
        }
        else { b.box('chrome', x, y, z, 0.1, 0.07, 0.04); b.box('chrome', x - sx * 0.04, y - 0.05, z, 0.02, 0.06, 0.02); }
      }
    } else if (e === 'spotlight' && lod === 0) {
      const x = -(halfW(gh.sA0) - gh.beltInset + 0.05), y = m.beltY + 0.16, z = Z(gh.sA0 + 0.05);
      b.add('chrome', new THREE.CylinderGeometry(0.07, 0.06, 0.12, 10), new THREE.Matrix4().makeTranslation(x, y, z).multiply(new THREE.Matrix4().makeRotationX(Math.PI / 2)));
      b.add('headlamp', new THREE.CircleGeometry(0.06, 10), new THREE.Matrix4().makeTranslation(x, y, z - 0.061).multiply(new THREE.Matrix4().makeRotationY(Math.PI)));
    } else if (e === 'antenna' && lod === 0) {
      b.add('chrome', new THREE.CylinderGeometry(0.003, 0.005, 0.8, 4), new THREE.Matrix4().makeTranslation(halfW(0.6) - 0.15, topY(0.6) + 0.4, Z(0.6)));
    } else if (e === 'destSign') {
      const [v0, v1] = gh.signBand ?? [0.82, 0.97];
      const y0 = lerp(m.beltY, gh.roofY, v0), y1 = lerp(m.beltY, gh.roofY, v1);
      const s = lerp(gh.sA0, gh.sA1, (v0 + v1) / 2);
      decals.push({ kind: 'destSign', pos: [0, (y0 + y1) / 2, Z(s - gh.bow) - 0.02], normal: [0, 0, -1], w: gh.roofHalfW * 1.5, h: (y1 - y0) * 0.9 });
      // the route number card behind the windscreen's kerb-side corner, lit like the roll sign
      const yr = m.beltY + 0.2, sr = lerp(gh.sA0, gh.sA1, 0.18);
      decals.push({ kind: 'route', pos: [halfW(sr) * 0.55, yr, Z(sr) + 0.12], normal: [0, 0, -1], w: 0.42, h: 0.26 });
      // and the same line on the curb side, at the top of the first window behind the front door
      decals.push({ kind: 'destSign', pos: [gh.roofHalfW - 0.05, lerp(m.beltY, gh.roofY, 0.68), Z(gh.sA1 + 1.24 + 0.88)], normal: [1, 0, 0], w: 0.96, h: 0.12 });
      // seated riders: an opaque interior card inside each side's window run (the side glass is see-through on a coach)
      const w0 = gh.sA1 + 1.24, w1 = gh.sC1 - 0.4, yc = lerp(m.beltY, gh.roofY, 0.42), hc = (gh.roofY - m.beltY) * 0.86;
      // and behind the windscreen: the driver, the fare box and the aisle running back (one card, 1.6 m in)
      const sCab = gh.sA1 + 1.6, yCab0 = m.beltY - 0.45, yCab1 = gh.roofY - 0.06;
      decals.push({ kind: 'busCab', pos: [0, (yCab0 + yCab1) / 2, Z(sCab)], normal: [0, 0, -1], w: gh.roofHalfW * 2 * 0.98, h: yCab1 - yCab0 });
      for (const sx of [1, -1]) decals.push({ kind: 'riders', pos: [sx * (gh.roofHalfW - 0.1), yc, Z((w0 + w1) / 2)], normal: [sx, 0, 0], w: w1 - w0, h: hc });
      // rear engine louvres
      for (let k = 0; k < 6; k++) b.box('trim', 0, 0.62 + k * 0.08, Z(L) + 0.012, m.W * 0.62, 0.03, 0.02);
    } else if (e === 'busDoor') {
      // two-leaf glazed doors (front and centre): aluminium frames, upper and lower glass with a
      // mid-rail, rubber centre seal, a dark step well; the leaves reach the side-window line
      const yTop = m.beltY + (m.gh.roofY - m.beltY) * (m.gh.winV[1] - 0.02), yBot = m.sillY - 0.08;
      for (const [s0, s1] of [[COACH_DOOR.s0, COACH_DOOR.s1], [6.3, 7.4]] as const) {
        if (lod === 0 && s0 < 1) { coachEntry(b, m, Z, halfW, yTop); continue; } // up close the front door opens
        const x = halfW((s0 + s1) / 2) + 0.012;
        b.box('under', x - 0.01, (yBot + yTop) / 2, Z((s0 + s1) / 2), 0.012, yTop - yBot + 0.04, s1 - s0 + 0.04); // opening recess
        const leaf = (s1 - s0) / 2;
        for (let k = 0; k < 2; k++) {
          const a0 = s0 + k * leaf, a1 = a0 + leaf, zc = Z((a0 + a1) / 2), mid = lerp(yBot, yTop, 0.42);
          const fr = (y: number, h: number, z: number, d: number) => b.box('chrome', x + 0.006, y, z, 0.03, h, d);
          fr(yTop - 0.03, 0.06, zc, leaf); fr(yBot + 0.05, 0.1, zc, leaf); fr(mid, 0.05, zc, leaf);
          fr((yBot + yTop) / 2, yTop - yBot, Z(a0) + 0.025, 0.05); fr((yBot + yTop) / 2, yTop - yBot, Z(a1) - 0.025, 0.05);
          b.box('glass', x + 0.002, (mid + yTop) / 2, zc, 0.01, yTop - mid - 0.08, leaf - 0.08);
          b.box('glass', x + 0.002, (yBot + mid) / 2 + 0.04, zc, 0.01, mid - yBot - 0.16, leaf - 0.08);
        }
        b.box('rubber', x + 0.02, (yBot + yTop) / 2, Z((s0 + s1) / 2), 0.03, yTop - yBot - 0.04, 0.03); // centre seal
        b.box('under', x - 0.25, yBot + 0.02, Z((s0 + s1) / 2), 0.5, 0.04, s1 - s0); // step well
      }
    }
  }
  if (bb.pos.length) beacon = bb.build();
  // windscreen wipers, parked along the base of the glass (two arms; split screens get one each)
  if ((lod === 0 || (!PASSENGER.has(m.cls) && m.cls !== 'bus')) && gh.sA0 > 0.01 && !ph) {
    const big = m.cls === 'bus' || !PASSENGER.has(m.cls);
    const baseHw = halfW(gh.sA0) - gh.beltInset;
    const len = big ? baseHw * 0.78 : baseHw * 0.62;
    const yb = m.beltY + (big ? 0.06 : 0.025), zb = big && m.cls !== 'bus' ? Z(lerp(gh.sA0, gh.sA1, 0.06 / (gh.roofY - m.beltY)) - gh.bow) - 0.012 : Z(gh.sA0) + (big ? 0.04 : 0.03); // trucks: clear of the bowed glass
    for (const [px, dir] of (big ? [[-baseHw * 0.08, -1], [baseHw * 0.9, -1]] : [[-baseHw * 0.55, 1], [baseHw * 0.05, 1]]) as [number, number][]) {
      b.box('trim', px + (dir * len) / 2, yb, zb, len, 0.012, 0.012);         // arm + blade
      b.box('rubber', px + (dir * len) / 2, yb + 0.006, zb + 0.008, len * 0.92, 0.008, 0.008);
      b.add('trim', new THREE.CylinderGeometry(0.014, 0.016, 0.03, 8), new THREE.Matrix4().makeTranslation(px, yb - 0.01, zb)); // pivot
    }
  }
  // clearance lamps along the front edge of a tall roof: three close together, one at each corner
  if (ROOF_LAMPS.has(m.cls)) for (const x of [-0.92, -0.16, 0, 0.16, 0.92]) {
    const hx = x * gh.roofHalfW, zl = Z(gh.sA1 - gh.bow * (1 - x * x)) + 0.07;
    b.box('indicator', hx, roofTop - gh.crown * x * x + 0.012, zl, 0.085, 0.04, 0.045);
    if (lod === 0) b.box('chrome', hx, roofTop - gh.crown * x * x - 0.004, zl, 0.11, 0.014, 0.065);
  }
  // coach wheel wells: a dark box inside the body over each axle, so the arch openings read deep (not see-through)
  if (m.cls === 'bus' || m.cls === 'boxtruck') for (const a of axles) {
    const hwA = halfW(a.s) - 0.06, inner = Math.min(m.track, m.trackR ?? m.track) / 2 - m.tireW * (m.dualRear ? 1.6 : 0.7);
    b.box('under', 0, (0.12 + R + archR) / 2, Z(a.s), inner * 2, R + archR - 0.12, archR * 2.05); // inboard wall behind the tyres
    b.box('under', 0, R + archR - 0.025, Z(a.s), hwA * 2, 0.04, archR * 2.05); // the well's ceiling, above the tyre
  }
  // coach front: a chrome band across the headlamp line, and a chrome nose strip
  if (m.cls === 'bus' && lod === 0) {
    const fz = Z(0) - 0.004, hw2 = halfW(0.02);
    b.box('chrome', 0, m.headlamps.y + m.headlamps.size * 0.75, fz, hw2 * 1.9, 0.03, 0.012);
    b.box('chrome', 0, m.beltY - 0.04, fz - 0.002, hw2 * 1.9, 0.025, 0.012);
  }
  const sideOf = (c: { hw: number }) => c.hw + 0.012;
  const box0 = m.cargo?.find((k) => k.kind === 'box');
  if (m.cls === 'ambulance' && box0) {
    for (const sx of [1, -1]) decals.push({ kind: 'ambulance', pos: [sx * sideOf(box0), box0.y0 + 0.95, Z((box0.s0 + box0.s1) / 2)], normal: [sx, 0, 0], w: (box0.s1 - box0.s0) * 0.7, h: 0.34 });
    decals.push({ kind: 'ambulance', pos: [0, box0.y1 - 0.45, Z(box0.s1) + 0.015], normal: [0, 0, 1], w: box0.hw * 1.6, h: 0.3 });
  }
  if (m.cls === 'fire' || m.cls === 'ladder') for (const sx of [1, -1]) decals.push({ kind: 'fireDept', pos: [sx * (sideX(gh.sA0 + 0.5, m.beltY - 0.35) + 0.01), m.beltY - 0.35, Z(gh.sA0 + 0.5)], normal: [sx, 0, 0], w: 0.9, h: 0.45 });
  if (m.cls === 'mail') for (const sx of [1, -1]) decals.push({ kind: 'mail', pos: [sx * (halfW(m.L * 0.6) + 0.01), m.beltY + 0.45, Z(m.L * 0.6)], normal: [sx, 0, 0], w: 1.4, h: 0.4 });
  if (m.cls === 'icecream' && box0 && m.extras.includes('serviceWindow')) {
    // the lit interior seen through the serving hatch (matches the hatch in extras: s0+0.5..+1.8, y0+0.65..+1.25)
    decals.push({ kind: m.livery === 'coffee' ? 'hatchCoffee' : 'hatchIce', pos: [box0.hw + 0.013, box0.y0 + 0.65 + 0.3, Z(box0.s0 + 0.5 + 0.65)], normal: [1, 0, 0], w: 1.28, h: 0.58 });
  }
  if (m.cls === 'icecream' && box0) for (const sx of [1, -1]) {
    // one picture over the whole side (gen/vendorSide.ts); the kerb side (+x) has the serving hatch
    const kerb = sx > 0 && m.extras.includes('serviceWindow'), livery = m.livery ?? 'icecream';
    decals.push({ kind: kerb ? `${livery}Hatch` : livery, pos: [sx * sideOf(box0), (box0.y0 + box0.y1) / 2, Z((box0.s0 + box0.s1) / 2)], normal: [sx, 0, 0], w: box0.s1 - box0.s0 - 0.02, h: box0.y1 - box0.y0 - 0.02 });
  }
  if (m.cls === 'taxi') {
    if (m.photo) {
      // on the curved panels of a reference car: each decal lies along the skin at its own height
      const on = (kind: DecalAnchor['kind'], s: number, y: number, w: number, h: number) => {
        for (const sx of [1, -1]) {
          const a = sideX(s, y - h * 0.4), c = sideX(s, y + h * 0.4), mid2 = Math.max(sideX(s, y), (a + c) / 2), n = Math.hypot(h * 0.8, c - a);
          decals.push({ kind, pos: [sx * (mid2 + 0.007), y, Z(s)], normal: [sx * h * 0.8 / n, -(c - a) / n, 0], w, h });
        }
      };
      on('fare', lerp(doorSeams[1], Math.min(doorSeams[2], rearS - archR - 0.05), 0.52), 0.655, 0.43, 0.215);
      on('unit', m.sF + archR + 0.22, 0.755, 0.36, 0.135);
      on('knight', (doorSeams[0] + doorSeams[1]) / 2, 0.645, 0.3, 0.3);
    } else {
    const sFare = lerp(gh.sA0, gh.sC0, 0.7); // middle of the rear door
    for (const sx of [1, -1]) decals.push({ kind: 'fare', pos: [sx * (sideX(sFare, 0.62) + 0.008), 0.62, Z(sFare)], normal: [sx, 0, 0], w: 0.42, h: 0.21 });
    for (const sx of [1, -1]) decals.push({ kind: 'unit', pos: [sx * (sideX(1.4, 0.68) + 0.008), 0.68, Z(1.4)], normal: [sx, 0, 0], w: 0.34, h: 0.11 });
    // Stalemate Cab knight roundel on each front door
    const sDoor = gh.sA1 + 0.5;
    for (const sx of [1, -1]) decals.push({ kind: 'knight', pos: [sx * (sideX(sDoor, 0.6) + 0.009), 0.6, Z(sDoor)], normal: [sx, 0, 0], w: 0.36, h: 0.36 });
    }
  }
  if (m.cls === 'police') {
    for (const sx of [1, -1]) decals.push({ kind: 'police', pos: [sx * (sideX(2.6, 0.6) + 0.008), 0.6, Z(2.6)], normal: [sx, 0, 0], w: 0.82, h: 0.2 });
    for (const sx of [1, -1]) decals.push({ kind: 'unit', pos: [sx * (sideX(4.6, 0.66) + 0.008), 0.66, Z(4.6)], normal: [sx, 0, 0], w: 0.34, h: 0.12 });
  }
  if (m.cls === 'bus') {
    for (const sx of [1, -1]) decals.push({ kind: 'operator', pos: [sx * (halfW(5) + 0.008), 0.95, Z(5)], normal: [sx, 0, 0], w: 2.4, h: 0.26 });
    decals.push({ kind: 'fleet', pos: [0, 0.95, Z(0) - 0.02], normal: [0, 0, -1], w: 0.5, h: 0.16 });
  }
  // Interstellar Harvester grille badge (medium and heavy trucks)
  if (m.cls === 'taxi') { // the hack license, in its holder on the dash top (interior(): same place), facing the riders
    const [dx, , dz] = m.seats.driver, a = 0.12;
    decals.push({ kind: 'hack', pos: [-dx * 0.75, m.beltY + 0.172 + Math.sin(a) * 0.008, dz - 0.58 + Math.cos(a) * 0.0075], normal: [0, Math.sin(a), Math.cos(a)], w: 0.112, h: 0.142 });
  }
  if (m.displayName.startsWith('Interstellar')) decals.push({ kind: 'makerBadge', pos: [0, m.grille.y1 + 0.07, faceZ(0, m.grille.y1 + 0.07) - 0.025], normal: [0, 0, -1], w: 0.26, h: 0.16 });
  if (m.cls === 'garbage' || m.cls === 'boxtruck') {
    const c = m.cargo?.[0];
    if (c && c.kind === 'tank') for (const sx of [1, -1]) decals.push({ kind: 'tanker', pos: [sx * (c.hw + 0.012), (c.y0 + c.y1) / 2, Z((c.s0 + c.s1) / 2)], normal: [sx, 0, 0], w: (c.s1 - c.s0) * 0.6, h: (c.s1 - c.s0) * 0.15 });
    if (c && c.kind !== 'flatbed' && c.kind !== 'tank') for (const sx of [1, -1]) {
      if (m.cls === 'garbage') decals.push({ kind: 'operator', pos: [sx * (c.hw + 0.058), (c.y0 + c.y1) / 2, Z((c.s0 + c.s1) / 2 - 0.6)], normal: [sx, 0, 0], w: (c.s1 - c.s0) * 0.6, h: 0.5 });
    }
    // the box's rear: a roll-up door (slats, a pull handle, the stencilled no-riders line)
    if (c && c.kind === 'box') decals.push({ kind: 'rollDoor', pos: [0, (c.y0 + c.y1) / 2 - 0.05, Z(c.s1) + 0.012], normal: [0, 0, 1], w: c.hw * 2 - 0.16, h: c.y1 - c.y0 - 0.2 });
  }
  // a commercial body's sides: riveted sheet, wear and lettering in one layer, leaned with the side (gen/boxSkin)
  const sp = skinPanel(m);
  if (sp) for (const sx of [1, -1]) {
    const dy = sp.y1 - sp.y0, dx = sp.hw0 - sp.hw1, l = Math.hypot(dx, dy);
    decals.push({ kind: sp.region === 'box' ? 'boxSide' : 'vanSide', pos: [sx * ((sp.hw0 + sp.hw1) / 2 + 0.01), (sp.y0 + sp.y1) / 2, (sp.z0 + sp.z1) / 2], normal: [sx * dy / l, dx / l, 0], w: sp.z1 - sp.z0, h: l });
  }

  // ---------------------------------------------------------------- wheels
  const wheels: WheelMount[] = [];
  const trR = m.trackR ?? m.track;
  for (const a of [m.sF, rearS]) for (const side of [1, -1] as const) {
    const front = a === m.sF;
    const tr = front ? m.track : trR;
    wheels.push({ x: (side * tr) / 2, y: R, z: Z(a), front, side, dual: !front && !!m.dualRear, r: R });
  }
  const wheelR = wheel(m, o, 1);
  const wheelL = wheel(m, o, -1);

  // ---------------------------------------------------------------- colliders
  const fDepth = m.bumper.depth, rDepth = (m.rearBumper ?? m.bumper).depth;
  const maxTop = Math.max(...m.top.map((t) => t[1]));
  const lowY0 = m.sillY - 0.08;
  const colliders: BoxCollider[] = [{
    cx: 0, cy: (lowY0 + maxTop) / 2, cz: Z((L + rDepth - fDepth) / 2), hx: m.W / 2, hy: (maxTop - lowY0) / 2, hz: (L + fDepth + rDepth) / 2,
  }, {
    cx: 0, cy: (m.beltY + gh.roofY) / 2 + 0.02, cz: Z((gh.sA0 + gh.sA1 + gh.sC1 + gh.sC0) / 4), hx: (gh.roofHalfW + halfW(gh.sA0) - gh.beltInset) / 2, hy: (gh.roofY - m.beltY) / 2, hz: ((gh.sC0 + gh.sC1) / 2 - (gh.sA0 + gh.sA1) / 2) / 2,
  }];
  for (const c of m.cargo ?? []) if (!c.dressing) colliders.push({ cx: 0, cy: (c.y0 + c.y1) / 2, cz: Z((c.s0 + c.s1) / 2), hx: c.hw, hy: (c.y1 - c.y0) / 2, hz: (c.s1 - c.s0) / 2 });
  // flatbed: stake sides and headboard hold the load (low walls; the tailgate is open dressing)
  for (const c of m.cargo ?? []) if (c.kind === 'flatbed') {
    for (const sx of [-1, 1]) colliders.push({ cx: sx * (c.hw - 0.03), cy: c.y1 + FLAT_STAKE / 2, cz: Z((c.s0 + c.s1) / 2), hx: 0.03, hy: FLAT_STAKE / 2, hz: (c.s1 - c.s0) / 2 });
    colliders.push({ cx: 0, cy: c.y1 + 0.55, cz: Z(c.s0 + 0.04), hx: c.hw, hy: 0.55, hz: 0.04 });
  }

  if (doorArch.length && lod === 0) {
    // the shut line round the arch, and behind it the jamb that covers the wheel housing when the door is open
    const inX = halfW((m.gh.sA0 + m.gh.sC0) / 2) - m.gh.beltInset - 0.1;
    for (const sx of [1, -1]) {
      const at = ([y, z]: [number, number], out: number): V3 => [sx * (sideX(z - Z(0), Math.max(y, m.sillY)) + out), Math.max(y, m.sillY + 0.02), z];
      b.tubePath('grille', doorArch.filter(([y]) => y > m.sillY).map((p) => at(p, 0.0012)), o.hero ? 0.0026 : 0.0032, 3);
      b.grid(doorArch.map(([y, z]) => { const p = at([y - 0.012, z + 0.012], -0.012); return [p, [sx * inX, p[1], p[2]] as V3]; }), 'under', { facing: [0, 0.6, -0.8] });
    }
  }
  if (lod === 0 && doorSeams.length >= 2 && PASSENGER.has(m.cls)) {
    // door shut faces: the painted edge of each door with its latch, and on the body the post, striker, hinges and sill plate
    const inX = halfW((m.gh.sA0 + m.gh.sC0) / 2) - m.gh.beltInset - 0.04, yT = m.beltY - 0.012, y0 = m.sillY + 0.02, nY = 8;
    const face = (sx: number, s: number, dz: number, f: 1 | -1, yb: number, out: number) => b.grid(Array.from({ length: nY + 1 }, (_, k) => {
      const y = lerp(yb, yT, k / nY); return [[sx * (sideX(s, y) - out), y, Z(s) + dz], [sx * inX, y, Z(s) + dz]] as V3[];
    }), 'paint', { facing: [0, 0, f] });
    for (const sx of [1, -1]) for (let i = 0; i < doorSeams.length - 1; i++) {
      const s0 = doorSeams[i], s1 = doorSeams[i + 1], over = i === 1 && doorArch.length > 0, yb = over ? Math.max(y0, doorArch[0][0] + 0.01) : y0;
      face(sx, s0, 0.007, -1, y0, 0.006); face(sx, s1, -0.007, 1, yb, 0.006);
      const yL = over ? Math.max(yb + 0.05, m.beltY - 0.13) : m.beltY - 0.24, xL = sideX(s1, yL) - 0.045;
      b.box('trim', sx * xL, yL, Z(s1) - 0.006, 0.05, 0.1, 0.006); b.box('chrome', sx * xL, yL, Z(s1) - 0.0045, 0.022, 0.05, 0.004);   // latch
      b.box('chrome', sx * xL, yL, Z(s1) + 0.006, 0.03, 0.03, 0.006);                                                                    // striker on the post
      if (over) b.grid(doorArch.filter(([y]) => y > y0).map(([y, z]) => [[sx * (sideX(z - Z(0), y) - 0.006), y + 0.006, z - 0.006], [sx * inX, y + 0.006, z - 0.006]] as V3[]), 'paint', { facing: [0, -0.6, 0.8] });
      // the body's side of the gap: the post ahead with its hinges, the sill plate
      face(sx, s0, -0.007, 1, y0, 0.03); if (!over) face(sx, s1, 0.007, -1, y0, 0.03);
      for (const y of [m.beltY - 0.16, m.sillY + 0.16]) b.box('trim', sx * (sideX(s0, y) - 0.06), y, Z(s0) - 0.004, 0.05, 0.075, 0.012);
      const e1 = over ? Math.min(s1, rearS - archR - 0.05) : s1; if (e1 - s0 > 0.2) b.box('chrome', sx * (inX + 0.005), m.sillY + 0.012, Z((s0 + e1) / 2), 0.07, 0.008, e1 - s0 - 0.04);
    }
  }
  let body = b.build();
  if (m.stripe) { // a belt stripe cut straight along the side: laid out by the panel's grid, it ran up and down over the wheel arches
    const [y0, y1] = m.stripe, paint = SLOTS.indexOf('paint'), zA = Z(0.42), zB = Z(L - 0.3), cut = splitAtPlanes(body, [{ axis: 1, v: y0 }, { axis: 1, v: y1 }, { axis: 2, v: zA }, { axis: 2, v: zB }]);
    body.dispose(); body = cut;
    reslot(body, 'paint2', (cx, cy, cz, slot) => slot === paint && cy > y0 && cy < y1 && cz > zA && cz < zB && Math.abs(cx) > m.W * 0.4);
  }
  const coachDoors: DoorPart[] = [];
  if (lod === 0 && m.extras.includes('busDoor')) {
    const { s0, s1 } = COACH_DOOR, z0 = Z(s0), z1 = Z(s1), yTop = m.beltY + (m.gh.roofY - m.beltY) * (m.gh.winV[1] - 0.02);
    const skin = new Set((['paint', 'paint2', 'roof', 'vinyl', 'chrome', 'trim', 'shut', 'glass', 'glassF', 'glassB', 'glassL', 'glassR'] as Slot[]).map((k) => SLOTS.indexOf(k)));
    const cut = splitAtPlanes(body, [{ axis: 2, v: z0 }, { axis: 2, v: z1 }, { axis: 1, v: yTop }, { axis: 0, v: 1.02 }, { axis: 2, v: Z(m.gh.sA1 + 1.6) }]);
    body.dispose();
    const x = extractRegions(cut, [(cx, cy, cz, slot) => skin.has(slot) && (cx > 1.02 && cy < yTop && cz > z0 && cz < z1
      || slot === SLOTS.indexOf('paint') && Math.abs(cy - m.beltY) < 0.03 && Math.abs(cx) < 1.02 && cz > Z(0.3) && cz < Z(m.gh.sA1 + 1.6))]); // and the lower body's lid, which lay across the cab at the belt
    cut.dispose(); x.parts[0].dispose(); body = x.rest;
    coachDoors.push(...coachLeaves(Z, halfW, yTop));
  }
  // ---------------------------------------------------------------- doors: cut out of the body (LOD0 passenger cars)
  const doors: DoorPart[] = [...coachDoors];
  if (lod === 0 && (PASSENGER.has(m.cls) || truckCabDoors) && doorSeams.length >= 2) {
    const gh2 = m.gh;
    const hwCab = truckCabDoors ? halfW((doorSeams[0] + doorSeams[1]) / 2) * 0.86 : halfW((gh2.sA0 + gh2.sC0) / 2) - gh2.beltInset - 0.06;
    const regions: { side: 1 | -1; z0: number; z1: number; sFront: number; front: boolean; last: boolean }[] = [];
    for (const side of [1, -1] as const) for (let i = 0; i < doorSeams.length - 1; i++) regions.push({ side, z0: Z(doorSeams[i]), z1: Z(doorSeams[i + 1]), sFront: doorSeams[i], front: i === 0, last: i === 1 });
    // above the belt the door has its window, the window's frame and the mirror; its edges lean with the posts
    const windows = doorSeams.length > 0, trimSlots = new Set([SLOTS.indexOf('chrome'), SLOTS.indexOf('trim')]);
    const hwBelt = halfW((gh2.sA0 + gh2.sC0) / 2) - gh2.beltInset;
    /** Along the glasshouse (0 windshield post .. 1 rear post) and how far out its side is, at a height. */
    const along = (y: number, z: number) => { const v = clamp((y - m.beltY) / (gh2.roofY - m.beltY), 0, 1), f = lerp(gh2.sA0, gh2.sA1, v); return { u: (z - Z(0) - f) / (lerp(gh2.sC0, gh2.sC1, v) - f), out: lerp(hwBelt, gh2.roofHalfW, v * 0.65 + v * v * 0.35), v }; };
    const bB = gh2.bands.findIndex((x, i) => i > 0 && x.k === 'pillar'), nB = gh2.bands.findIndex((x, i) => i > bB && x.k === 'pillar'), after = gh2.bands[nB + 1];
    const lastU = nB > 0 && after ? (gh2.bands[nB].u + after.u) / 2 : 1; // the window behind the rear door stays with the body
    /** What is screwed to a door inside: armrest, pull, window crank, lock knob (cabin()). */
    const hipZ = m.seats.driver[2], near = (a: number, b: number, e: number) => Math.abs(a - b) < e;
    const fitting = (x: number, y: number, z: number, k: Slot) => PASSENGER.has(m.cls) && x > hwCab - 0.03 && x < hwCab + 0.045 && (
      k === 'seat' ? near(y, m.beltY - 0.16, 0.026) && (near(z, hipZ - 0.1, 0.201) || near(z, hipZ + 0.85, 0.201))
      : k === 'chrome' && (near(y, m.beltY - 0.07, 0.012) && (near(z, hipZ - 0.35, 0.05) || near(z, hipZ + 0.6, 0.05)) || near(y, m.beltY - 0.03, 0.006) || near(y, m.beltY + 0.02, 0.022) && x > hwCab + 0.02));
    const uOf = (z: number) => (z - Z(0) - gh2.sA0) / (gh2.sC0 - gh2.sA0);
    const inArch = (y: number, z: number) => doorArch.length > 0 && doorArch.every((p, i) => { const q = doorArch[i + 1]; return !q || (q[1] - p[1]) * (y - p[0]) - (q[0] - p[0]) * (z - p[1]) > 0; });
    const glassSlots = new Set([SLOTS.indexOf('glassL'), SLOTS.indexOf('glassR')]); const underSlot = SLOTS.indexOf('under');
    // cut along every seam first, so long interior triangles (door cards, sills) end at the seams
    const doorTop = m.beltY + Math.max(0.015, gh2.winV[0] * (gh2.roofY - m.beltY) + 0.001); // up to the glass
    const archCuts: CutPlane[] = doorArch.slice(1).map((q, i) => {
      const p = doorArch[i], dy = q[0] - p[0], dz = q[1] - p[1], l = Math.hypot(dy, dz), n: [number, number] = [dz / l, -dy / l];
      return { axis: 1, v: p[0] * n[0] + p[1] * n[1], slant: { n, x: hwCab, z0: Math.min(p[1], q[1]) - 0.03, z1: Math.max(p[1], q[1]) + 0.03 } };
    });
    const cut = splitAtPlanes(body, [...new Set(regions.flatMap((r) => [r.z0, r.z1]))].map((v): CutPlane => ({ axis: 2, v })).concat(<CutPlane[]>[{ axis: 1, v: m.sillY - 0.06 }, ...archCuts, { axis: 1, v: doorTop }, { axis: 1, v: gh2.roofY - 0.06 }, { axis: 0, v: hwCab + 0.012 }, { axis: 0, v: -(hwCab + 0.012) }]));
    body.dispose(); body = cut;
    const split = extractRegions(body, regions.map((r) => (cx: number, cy: number, cz: number, slot: number) => {
      if (cz > r.z0 && cz < r.z1 && fitting(cx * r.side, cy, cz, SLOTS[slot])) return true;
      if (windows && cx * r.side > 0 && cy > m.beltY && cy < gh2.roofY - 0.035 && (glassSlots.has(slot) || trimSlots.has(slot))) {
        const g = along(cy, cz), u0 = r.front ? 0 : uOf(r.z0), u1 = r.last ? lastU : uOf(r.z1) + (doorSeams.length === 2 ? 0.006 : 0);
        if (g.v > 0.1 && (g.u < 0.02 || g.u > 0.985)) return false;                      // the windshield's and backlight's own mouldings
        return cx * r.side > g.out - 0.02 && g.u > u0 && g.u < u1 && (cy > m.beltY + 0.03 || (cz > r.z0 && cz < r.z1));
      }
      if (cx * r.side < hwCab + 0.012) return false;
      if (r.last && inArch(cy, cz)) return false;
      if (cz < Math.min(r.z0, r.z1) + 0.002 || cz > Math.max(r.z0, r.z1) - 0.002) return false;
      if (cy < m.sillY - 0.06) return false;
      if (m.photo && slot === underSlot) return false;       // the underside stays with the car (and costs the door no draw)
      if (cy <= doorTop) return true;                 // skin, handle, shut lines, door card below the belt
      return glassSlots.has(slot) && cy < gh2.roofY - 0.06;   // and the door's side glass
    }));
    body = split.rest;
    regions.forEach((r, i) => {
      const geo = split.parts[i];
      if (!geo.index || geo.index.count < 3) return;
      const hingeZ = Math.min(r.z0, r.z1); // the front seam (the car faces -z): doors open front-hinged
      doors.push({ side: r.side, z0: Math.min(r.z0, r.z1), z1: Math.max(r.z0, r.z1), geo: withInnerSkin(geo, 'interior', truckCabDoors ? 0.02 : 0.03, [-r.side, 0, 0], /* inward; only the outer panel gets a skin, the card, armrest and pull stay where the cabin put them */ { skip: ['glass', 'glassF', 'glassB', 'glassL', 'glassR', 'chrome', 'interior', 'seat', 'trim'], rim: truckCabDoors ? 'shut' : 'paint' }), hinge: [r.side * (sideX(r.sFront, (m.sillY + m.beltY) / 2) + 0.01), (m.sillY + m.beltY) / 2, hingeZ] });
    });
  }
  // ---------------------------------------------------------------- deck (trunk) lid: its own part on notchbacks
  let trunkLid: GeneratedModel['trunkLid'] = null;
  if (lod === 0 && PASSENGER.has(m.cls) && m.cls !== 'wagon' && !m.cargo) {
    const deck0 = m.gh.sC0 + 0.12, deck1 = L - 0.1;
    if (topY((deck0 + deck1) / 2) < m.gh.roofY - 0.3 && deck1 - deck0 > 0.6) {
      const zA = Z(deck0), zB = Z(deck1);
      // only the lid's own panels (and the badge on it): the shut-line tubes along the cut and the
      // parcel shelf under the backlight used to come along, and their open ends grew 3 cm rim
      // walls and an offset copy, which read as a raised lip and a step all round the lid
      const lidSlots = new Set(['paint', 'paint2', 'vinyl', 'chrome'].map((k) => SLOTS.indexOf(k as Slot)));
      const chromeSlot = SLOTS.indexOf('chrome');
      const tl = extractRegions(body, [(cx, cy, cz, slot) => {
        if (!lidSlots.has(slot)) return false;
        if (cz < zA + 0.002 || cz > zB - 0.002) return false;
        const sC = cz - Z(0);
        if (slot === chromeSlot && (Math.abs(cx) > halfW(sC) * (ph ? 0.72 : 0.8) || cz < zA + 0.04 || cz > zB - 0.04)) return false;
        return Math.abs(cx) < halfW(sC) * (ph ? ph.seam - 0.004 : 0.9) && cy > topY(sC) - 0.06 && cy < topY(sC) + m.crown + 0.03;
      }]);
      if (tl.parts[0].index && tl.parts[0].index.count >= 3) { body = tl.rest; trunkLid = { geo: withInnerSkin(tl.parts[0], 'paint', 0.03, [0, -1, 0], /* the skin goes along `dir`: down, under the lid */ { skip: ['chrome', 'taillamp', 'indicator', 'reverse'], rim: 'shut' }), hinge: [0, topY(deck0), zA], z1: zB }; }
    }
  }
  // ---------------------------------------------------------------- steering wheel: its own part so it can turn
  let steering: GeneratedModel['steering'] = null;
  if (lod === 0 && (PASSENGER.has(m.cls) || truckCabDoors)) {
    const d = m.seats.driver, car = PASSENGER.has(m.cls);
    const c: V3 = car ? [d[0], m.beltY + WHEEL_UP, d[2] - 0.42] : [d[0], d[1] + 0.32, d[2] - 0.45];
    const tilt = car ? 0.45 : 0.75;
    const ax: V3 = [0, Math.sin(tilt), Math.cos(tilt)]; // column axis toward the driver (rotationX(-tilt) of +z)
    const sw = extractRegions(body, [(cx, cy, cz) => {
      const dx = cx - c[0], dy = cy - c[1], dz = cz - c[2];
      const along = dx * ax[0] + dy * ax[1] + dz * ax[2];
      const r2 = dx * dx + dy * dy + dz * dz - along * along;
      const rr = car ? 0.215 : 0.265;
      return Math.abs(along) < 0.045 && r2 < rr * rr;
    }]);
    if (sw.parts[0].index && sw.parts[0].index.count >= 3) { body = sw.rest; steering = { geo: sw.parts[0], centre: c, axis: ax }; }
  }
  // the medallion: a ten-sided tin plate with a rolled rim, riveted to a cab's hood (references/ 549859, 554293)
  if (m.cls === 'taxi' && lod === 0 && m.hood && hoodB.pos.length) {
    const z = Z(lerp(m.hood[0], m.hood[1], 0.62)), P = hoodB.pos;
    let y = 0, best = Infinity;
    for (let i = 0; i < P.length; i += 3) { const d = Math.hypot(P[i], P[i + 2] - z); if (d < best) { best = d; y = P[i + 1]; } }
    const plate = (r: number, h: number, up: number) => new THREE.CylinderGeometry(r * 0.96, r, h, 10).translate(0, y + up, z);
    hoodB.add('satin', plate(0.062, 0.007, 0.003)); hoodB.add('satin', plate(0.05, 0.004, 0.0075)); hoodB.add('trim', plate(0.02, 0.003, 0.0105));
  }
  // the hood gets an underside (it's seen from the front once it springs open)
  const hood = lod === 0 && m.hood && hoodB.pos.length ? withInnerSkin(hoodB.build(), 'paint', 0.03, [0, -1, 0], { rim: 'shut' }) : null;
  const tris = (g2: THREE.BufferGeometry | null) => (g2 ? (g2.index ? g2.index.count : g2.getAttribute('position').count) / 3 : 0);
  let maxZ = Z(L) + rDepth;
  for (const c of m.cargo ?? []) maxZ = Math.max(maxZ, Z(c.s1));
  return {
    body, hood, doors, steering, trunkLid, bumperF: lod === 0 && bumpFB.pos.length ? bumpFB.build() : null, bumperR: lod === 0 && bumpRB.pos.length ? bumpRB.build() : null, hoodPivot: m.hood ? [0, topY(m.hood[1]), Z(m.hood[1])] : [0, 0, 0],
    wheelR, wheelL, wheels, beacon, decals, colliders,
    lamps: { head, tail }, plates: plateMounts(m, Z, lastCargo),
    minZ: Z(0) - fDepth, maxZ, halfW: m.W / 2, height: Math.max(roofTop, ...(m.cargo ?? []).map((c) => c.y1)),
    tris: tris(body) + tris(hood) + doors.reduce((a, d) => a + tris(d.geo), 0) + (steering ? tris(steering.geo) : 0) + (trunkLid ? tris(trunkLid.geo) : 0) + (tris(wheelR) * (wheels.length + (m.dualRear ? 2 : 0))) + tris(beacon),
  };
}

// ======================================================================= engine bay
/** A V8 under the hood (seen once the hood is off): block, valve covers, air cleaner, radiator, battery, hoses. */
function engineBay(b: GeoBuilder, m: ModelSpec, Z: (s: number) => number, halfW: (s: number) => number, topY: (s: number) => number) {
  const [h0, h1] = m.hood!;
  const s0 = h0 + 0.22, s1 = h1 - 0.12, sc = (s0 + s1) / 2, len = s1 - s0;
  const yTop = topY(sc) - 0.1, yBot = m.sillY + 0.08;
  const hw = halfW(sc) * 0.8;
  b.box('under', 0, yBot, Z(sc), hw * 2, 0.02, len + 0.2); // bay floor (dark)
  for (const sx of [-1, 1]) b.box('under', sx * hw, (yTop + yBot) / 2, Z(sc), 0.02, yTop - yBot, len + 0.2); // inner fender walls
  const blkW = Math.min(0.62, hw * 0.9), blkH = Math.min(0.42, yTop - yBot - 0.12), blkL = Math.min(0.75, len * 0.55);
  const zc = Z(sc + 0.05), yb = yTop - blkH / 2 - 0.08;
  b.box('trim', 0, yb, zc, blkW * 0.6, blkH, blkL);                     // block
  for (const sx of [-1, 1]) {
    b.box('trim', sx * blkW * 0.33, yb + blkH * 0.1, zc, blkW * 0.28, blkH * 0.6, blkL, 0, 0, sx * 0.5);   // heads (V)
    b.box('paint2', sx * blkW * 0.42, yb + blkH * 0.42, zc, blkW * 0.18, 0.05, blkL * 0.92, 0, 0, sx * 0.5); // valve covers
    b.tubePath('trim', [[sx * blkW * 0.5, yb + blkH * 0.2, zc - blkL * 0.45], [sx * blkW * 0.58, yb - blkH * 0.3, zc - blkL * 0.3], [sx * blkW * 0.6, yb - blkH * 0.5, zc + blkL * 0.4]], 0.025, 6); // exhaust manifold
  }
  b.add('chrome', new THREE.CylinderGeometry(0.23, 0.24, 0.08, 24), new THREE.Matrix4().makeTranslation(0, yb + blkH / 2 + 0.06, zc)); // air cleaner
  b.add('trim', new THREE.CylinderGeometry(0.05, 0.05, 0.04, 12), new THREE.Matrix4().makeTranslation(0, yb + blkH / 2 + 0.12, zc));
  const rz = Z(h0 + 0.1);
  b.box('grille', 0, (yTop + yBot) / 2 + 0.02, rz, hw * 1.5, yTop - yBot - 0.08, 0.06);         // radiator core
  b.box('trim', 0, yTop - 0.04, rz, hw * 1.5 + 0.04, 0.04, 0.08);                             // radiator tank
  b.add('trim', new THREE.CylinderGeometry(0.2, 0.2, 0.02, 16).rotateX(Math.PI / 2), new THREE.Matrix4().makeTranslation(0, yb + 0.02, rz + 0.12)); // fan
  b.tubePath('rubber', [[0.15, yTop - 0.06, rz + 0.05], [0.12, yb + blkH * 0.4, zc - blkL / 2 - 0.02]], 0.022, 8); // top hose
  b.box('interior', -hw * 0.75, yTop - 0.12, Z(h1 - 0.35), 0.18, 0.2, 0.26);                  // battery
  b.box('white', -hw * 0.75, yTop - 0.01, Z(h1 - 0.35), 0.16, 0.01, 0.06);
}

// ======================================================================= hero details
/**
 * Hood and deck-lid shut lines, invented relief badges (a hood crest, a deck-lid crest, fender
 * emblems): chrome extrusions with a bevel. Shapes are made up for this game: no real marques.
 */
function heroDetails(b: GeoBuilder, m: ModelSpec, Z: (s: number) => number, halfW: (s: number) => number, topY: (s: number) => number, stations: number[], rearS: number, archR: number) {
  const L = m.L;
  const gap = (pts: V3[]) => { if (pts.length > 1) b.tubePath('grille', pts, 0.0026, 3); };
  // hood shut lines: along both fender edges, and across the cowl
  if (m.hood) {
    const [h0, h1] = m.hood;
    for (const sx of [1, -1]) gap(stations.filter((s) => s >= h0 && s <= h1).map((s) => [sx * halfW(s) * 0.952, topY(s) + 0.002, Z(s)] as V3));
    const sc = h1;
    gap([-1, -0.5, 0, 0.5, 1].map((f) => [f * halfW(sc) * 0.952, topY(sc) + m.crown * (1 - f * f) * 0.9 + 0.002, Z(sc)] as V3));
  }
  // deck lid: a rectangle on the rear deck of notchback cars
  const deck0 = m.gh.sC0 + 0.12, deck1 = L - 0.1;
  const isNotch = topY((deck0 + deck1) / 2) < m.gh.roofY - 0.3 && deck1 - deck0 > 0.6 && m.cls !== 'wagon' && !m.cargo;
  if (isNotch) {
    // on the real cut (the lid is the top grid inside the shoulder columns, at 0.95 of the half-width)
    for (const sx of [1, -1]) gap(stations.filter((s) => s >= deck0 && s <= deck1).map((s) => [sx * halfW(s) * 0.952, topY(s) + 0.002, Z(s)] as V3));
    for (const sc of [deck0, deck1]) gap([-1, -0.5, 0, 0.5, 1].map((f) => [f * halfW(sc) * 0.952, topY(sc) + m.crown * (1 - (f * 0.95) ** 2) * 0.9 + 0.002, Z(sc)] as V3));
  }
  // crest: a shield with a chevron (invented), bevelled chrome
  const crest = new THREE.Shape();
  crest.moveTo(-0.035, 0.03); crest.lineTo(0.035, 0.03); crest.lineTo(0.035, -0.005); crest.quadraticCurveTo(0.03, -0.03, 0, -0.04); crest.quadraticCurveTo(-0.03, -0.03, -0.035, -0.005); crest.closePath();
  const crestGeo = () => new THREE.ExtrudeGeometry(crest, { depth: 0.004, bevelEnabled: true, bevelThickness: 0.003, bevelSize: 0.003, bevelSegments: 2, curveSegments: 6 });
  const chevron = new THREE.Shape();
  chevron.moveTo(-0.022, 0.008); chevron.lineTo(0, -0.012); chevron.lineTo(0.022, 0.008); chevron.lineTo(0.022, 0.016); chevron.lineTo(0, -0.004); chevron.lineTo(-0.022, 0.016); chevron.closePath();
  const chevGeo = () => new THREE.ExtrudeGeometry(chevron, { depth: 0.006, bevelEnabled: false });
  // hood front, lying on the hood (faces up, nose toward -z)
  const sF = 0.22, yF = topY(sF) + m.crown * 0.9;
  const onHood = new THREE.Matrix4().makeTranslation(0, yF + 0.002, Z(sF)).multiply(new THREE.Matrix4().makeRotationX(-Math.PI / 2));
  b.add('chrome', crestGeo(), onHood.clone());
  b.add('grille', chevGeo(), onHood.clone().multiply(new THREE.Matrix4().makeTranslation(0, 0.004, 0.006)));
  if (isNotch) {
    const sR = L - 0.22, yR = topY(sR) + m.crown * 0.85;
    const onDeck = new THREE.Matrix4().makeTranslation(0, yR + 0.002, Z(sR)).multiply(new THREE.Matrix4().makeRotationX(-Math.PI / 2)).multiply(new THREE.Matrix4().makeRotationZ(Math.PI));
    b.add('chrome', crestGeo(), onDeck.clone());
  }
  // fender emblem: three stacked chrome bars behind the front arch (both sides; cars only)
  const sE = m.sF + archR + 0.25, yE = lerp(m.sillY, m.beltY, 0.62);
  if (PASSENGER.has(m.cls)) for (const sx of [1, -1]) for (let k = 0; k < 3; k++) {
    const len = 0.12 - k * 0.025;
    b.box('chrome', sx * (halfW(sE) + 0.004), yE + k * 0.016, Z(sE + len / 2), 0.006, 0.008, len);
  }
  void rearS;
}

// ======================================================================= cabin (visible through the glass)
/** Crease angle for welding normals across body panels (see GeoBuilder.crease). */
const CREASE = 42;
export const PASSENGER = new Set<ModelSpec['cls']>(['sedan', 'police', 'coupe', 'compact', 'wagon', 'taxi']);
/** Trucks with a conventional cab (separate cab doors): box trucks, refuse, fire apparatus, ambulance, ice cream. */
/** Models one can see into: a cabin is modeled behind the glass (cars, trucks with cab doors, walk-ins with an open doorway, coaches). */
export const seesInside = (m: ModelSpec) => PASSENGER.has(m.cls) || (TRUCK_CAB.has(m.cls) && !!m.trim.doors) || m.cls === 'bus' || !!stepRange(m);
export const TRUCK_CAB = new Set<ModelSpec['cls']>(['boxtruck', 'garbage', 'fire', 'ladder', 'ambulance', 'icecream', 'pickup', 'van']);
/**
 * Truck cab interior (seen through the open door and the glass): floor, back wall, inner side
 * walls, a bench seat, the dash with a gauge pod, the column and a big flat bus-style steering wheel
 * (radius 0.24, tilted 0.75 rad: the pose Vehicle.steeringWheelPose reports for trucks).
 */
/** Classes whose body ends in two hinged rear doors, and those with clearance lamps on the cab roof. */
const REAR_DOORS = new Set<ModelSpec['cls']>(['van', 'stepvan', 'mail']), ROOF_LAMPS = new Set<ModelSpec['cls']>(['van', 'stepvan', 'boxtruck']);
/** The rear doors' windows: fractions of the half width and of the height above the belt. */
const REAR_WIN = { x0: 0.13, x1: 0.76, v0: 0.36, v1: 0.84 };
/** Where a walk-in's side doorway starts and ends (m from the nose), or null. */
export function stepRange(m: ModelSpec): [number, number] | null {
  const g = m.gh, i = g.bands.findIndex((x) => x.k === 'door');
  return i < 0 || !m.extras.includes('stepDoor') ? null : [lerp(g.sA0, g.sC0, g.bands[i].u), lerp(g.sA0, g.sC0, g.bands[i + 1]?.u ?? 1)];
}
/** Behind a coach's front door: the step well, the cab floor, the inside of the front end and the rails to climb by. */
function coachEntry(b: GeoBuilder, m: ModelSpec, Z: (s: number) => number, halfW: (s: number) => number, yTop: number) {
  const { s0, s1, step, step2, floor, well } = COACH_DOOR, sm = (s0 + s1) / 2, len = s1 - s0, x = halfW(sm) - 0.01, xi = x - well;
  const f0 = 0.34, f1 = m.gh.sA1 + 1.6, roof = m.gh.roofY - 0.07; // the cab, back to the picture of the aisle
  const slab = (slot: Slot, xa: number, xb: number, y: number, sa: number, sb: number, h = 0.03) => b.box(slot, (xa + xb) / 2, y - h / 2, Z((sa + sb) / 2), xb - xa, h, sb - sa);
  slab('rubber', xi, x, step, s0, s1);
  slab('rubber', xi, x - 0.29, step2, s0 + 0.08, s1 - 0.08);                    // clear of the leaves, which stand at the well's ends
  for (const [y, xn] of [[step, x], [step2, x - 0.29], [floor, xi]] as const) b.box('satin', xn - 0.012, y + 0.001, Z(sm), 0.03, 0.014, len - (y === step ? 0 : 0.16)); // worn nosings
  b.box('interior', x - 0.3, (step + step2) / 2, Z(sm), 0.012, step2 - step, len - 0.16);
  b.box('interior', xi - 0.006, (step + floor) / 2, Z(sm), 0.012, floor - step, len);
  for (const s of [s0 - 0.012, s1 + 0.012]) b.box('interior', (x + xi) / 2, (step + floor) / 2, Z(s), well, floor - step, 0.02);
  slab('rubber', -x + 0.03, xi, floor, f0, f1); slab('rubber', xi, x - 0.02, floor, f0, s0); slab('rubber', xi, x - 0.02, floor, s1, f1);
  b.box('interior', -x + 0.05, (floor + m.beltY) / 2, Z((f0 + f1) / 2), 0.03, m.beltY - floor, f1 - f0);
  b.box('interior', 0, (floor + m.beltY) / 2, Z(f0), halfW(f0) * 2 - 0.12, m.beltY - floor, 0.03);
  b.box('white', 0, roof, Z((f0 + f1) / 2), m.gh.roofHalfW * 2 - 0.12, 0.02, f1 - f0);
  // the driver's place: a pedestal seat, the big flat wheel on its column, the fare box by the steps
  const [dx, hy, dz] = m.seats.driver, cy = hy - 0.05;
  b.box('satin', dx, (floor + cy - 0.1) / 2, dz, 0.16, cy - 0.1 - floor, 0.2);
  b.box('seat', dx, cy - 0.05, dz - 0.02, 0.48, 0.1, 0.46); b.box('seat', dx, cy + 0.3, dz + 0.24, 0.46, 0.56, 0.09, 0, -0.14);
  const tilt = 0.5, wy = cy + 0.2, wz = dz - 0.5, M = (y: number) => new THREE.Matrix4().makeTranslation(dx, wy, wz).multiply(new THREE.Matrix4().makeRotationX(-Math.PI / 2 + tilt)).multiply(new THREE.Matrix4().makeTranslation(0, 0, y));
  b.add('trim', new THREE.TorusGeometry(0.255, 0.014, 8, 36), M(0)); b.add('trim', new THREE.CylinderGeometry(0.05, 0.05, 0.03, 12).rotateX(Math.PI / 2), M(-0.03));
  for (const a of [0.3, Math.PI - 0.3, -Math.PI / 2]) b.add('trim', new THREE.BoxGeometry(0.25, 0.022, 0.012).translate(0.125, 0, 0), M(-0.015).multiply(new THREE.Matrix4().makeRotationZ(a)));
  b.add('trim', new THREE.CylinderGeometry(0.03, 0.035, wy - floor, 10).translate(0, -(wy - floor) / 2, 0), new THREE.Matrix4().makeTranslation(dx, wy - 0.03, wz).multiply(new THREE.Matrix4().makeRotationX(0.35)));
  b.box('satin', xi - 0.14, floor + 0.42, Z(s0 + 0.12), 0.2, 0.84, 0.2); b.box('glass', xi - 0.14, floor + 0.93, Z(s0 + 0.12), 0.16, 0.18, 0.16); b.box('chrome', xi - 0.14, floor + 1.03, Z(s0 + 0.12), 0.19, 0.025, 0.19);
  // the frame round the hole in the side
  const xf = halfW(sm);
  for (const s of [s0 - 0.022, s1 + 0.022]) b.box('chrome', xf - 0.005, (step + yTop) / 2, Z(s), 0.05, yTop - step + 0.06, 0.044);
  b.box('chrome', xf - 0.005, yTop + 0.022, Z(sm), 0.05, 0.044, len + 0.088);
  b.box('rubber', xf - 0.02, step - 0.035, Z(sm), 0.05, 0.04, len);
  // a pole from floor to roof at the well's inner back corner, a rail across the top of the steps, a panel behind them
  const pole = (px: number, s: number, ya: number, yb: number) => b.add('chrome', new THREE.CylinderGeometry(0.016, 0.016, yb - ya, 10), new THREE.Matrix4().makeTranslation(px, (ya + yb) / 2, Z(s)));
  pole(xi - 0.03, s1 + 0.05, floor, roof); pole(xi - 0.03, s0 - 0.03, floor, floor + 0.85);
  b.box('satin', (xi + x) / 2 - 0.02, floor + 0.36, Z(s1 + 0.05), well - 0.04, 0.72, 0.018);
  b.box('chrome', (xi + x) / 2 - 0.02, floor + 0.74, Z(s1 + 0.05), well - 0.04, 0.03, 0.03);
}
/** The front door's two glazed leaves, each hung at its outer edge: they turn inward and stand at the ends of the step well. */
function coachLeaves(Z: (s: number) => number, halfW: (s: number) => number, yTop: number): DoorPart[] {
  const { s0, s1, step, turn } = COACH_DOOR, x = halfW((s0 + s1) / 2) - 0.004, half = (s1 - s0) / 2, yB = step + 0.012, yT = yTop - 0.008;
  return [0, 1].map((k): DoorPart => {
    const b = new GeoBuilder(), a0 = s0 + k * half + 0.006, a1 = s0 + (k + 1) * half - 0.006, zc = Z((a0 + a1) / 2), w = a1 - a0, mid = lerp(yB, yT, 0.42);
    const bar = (y: number, h: number, z: number, d: number) => b.box('chrome', x, y, z, 0.034, h, d);
    bar(yT - 0.03, 0.06, zc, w); bar(yB + 0.05, 0.1, zc, w); bar(mid, 0.05, zc, w);
    bar((yB + yT) / 2, yT - yB, Z(a0) + 0.022, 0.044); bar((yB + yT) / 2, yT - yB, Z(a1) - 0.022, 0.044);
    b.box('glass', x, (mid + yT) / 2 - 0.0175, zc, 0.008, yT - mid - 0.085, w - 0.088);
    b.box('glass', x, (yB + mid) / 2 + 0.0375, zc, 0.008, mid - yB - 0.125, w - 0.088);
    b.box('rubber', x, (yB + yT) / 2, Z(k ? a0 : a1), 0.028, yT - yB, 0.02);                 // the soft edge where the leaves meet
    b.box('chrome', x - 0.05, lerp(yB, yT, 0.42) + 0.06, zc, 0.02, 0.025, w - 0.12);         // push bar inside
    const hz = Z(k ? a1 : a0) + (k ? -0.012 : 0.012);
    return { side: 1, z0: Z(a0), z1: Z(a1), hinge: [x, (yB + yT) / 2, hz], geo: b.build(), turn: k ? turn : -turn };
  });
}

/** What shows through a walk-in's open doorways: the step, floor, bulkhead, dash, wheel and seats. Both levels: moving traffic shows it too. */
function stepCab(b: GeoBuilder, m: ModelSpec, Z: (s: number) => number, halfW: (s: number) => number, [d0, d1]: [number, number], lod: 0 | 1) {
  const g = m.gh, d = m.seats.driver, sm = (d0 + d1) / 2, hw = halfW(sm) - 0.03, top = g.roofY - 0.06;
  const stepY = m.sillY + 0.06, floor = stepY + 0.24, well = 0.26, len = d1 - d0, back = d1 + 0.02, front = g.sA0 + 0.04;
  for (const sx of [-1, 1]) {
    b.box('paint', sx * (halfW(sm) - 0.02), (m.sillY + stepY) / 2, Z(sm), 0.035, stepY - m.sillY, len);          // sill under the doorway
    b.box('satin', sx * (hw - well / 2), stepY, Z(sm), well, 0.02, len);                                          // tread plate
    b.box('trim', sx * (hw - 0.004), stepY + 0.006, Z(sm), 0.03, 0.022, len);                                     // its worn nosing
    b.box('trim', sx * (hw - well), (stepY + floor) / 2, Z(sm), 0.02, floor - stepY, len);                        // riser
    for (const s of [d0 - 0.012, d1 + 0.012]) b.box('paint', sx * (hw - well / 2), (stepY + floor) / 2, Z(s), well, floor - stepY + 0.02, 0.024); // ends of the well
    b.box('interior', sx * (hw - 0.04), (floor + top) / 2, Z((front + 0.2 + d0) / 2), 0.02, top - floor, d0 - front - 0.2); // side ahead of the doorway
    // the doorway's rubber edge and a grab rail on its rear post
    b.box('rubber', sx * (hw + 0.005), (m.beltY + top) / 2 - 0.12, Z(d0 + 0.012), 0.03, top - m.beltY - 0.3, 0.024);
    b.box('chrome', sx * (hw - 0.03), m.beltY + 0.3, Z(d1 - 0.05), 0.022, 0.6, 0.022);
  }
  b.box('satin', 0, floor, Z((front + back) / 2), 2 * (hw - well), 0.025, back - front);                          // floor plate
  b.box('interior', 0, (floor + m.beltY) / 2 - 0.05, Z((front + d0) / 2), 2 * hw - 0.02, m.beltY - floor - 0.05, d0 - front - 0.02); // engine cover and wheel boxes under the dash
  b.box('paint', 0, (floor + top) / 2, Z(back + 0.012), 2 * hw - 0.02, top - floor, 0.024);                       // bulkhead to the load space
  b.box('trim', 0, (floor + top) / 2, Z(back - 0.006), 0.62, top - floor - 0.1, 0.014);                           // its sliding door
  b.box('interior', 0, top, Z((front + 0.25 + back) / 2), 2 * hw - 0.02, 0.02, back - front - 0.25);              // roof lining
  const hip = d[1];
  for (const [x, w] of [[d[0], 0.48], [m.seats.passenger[0], 0.4]] as const) {
    b.box('seat', x, hip - 0.12, d[2] + 0.02, w, 0.12, 0.44);
    b.box('seat', x, hip + 0.2, d[2] + 0.25, w * 0.95, 0.52, 0.1, 0, -0.14);
    b.box('trim', x, (floor + hip - 0.18) / 2, d[2] + 0.04, 0.12, hip - 0.18 - floor, 0.12);                      // pedestal
  }
  const dashZ = Math.min(Z(d0) - 0.02, d[2] - 0.62);
  b.box('trim', 0, m.beltY + 0.02, dashZ, 2 * hw - 0.1, 0.24, 0.24);                                              // dash
  // a big flat wheel on an upright column
  const seg = lod === 0 ? 24 : 12, W = new THREE.Matrix4().makeTranslation(d[0], hip + 0.2, d[2] - 0.38).multiply(new THREE.Matrix4().makeRotationX(-1.05));
  b.add('rubber', new THREE.TorusGeometry(0.24, 0.017, lod === 0 ? 8 : 4, seg), W.clone());
  for (const a of [Math.PI / 2, Math.PI * 7 / 6, Math.PI * 11 / 6]) b.add('trim', new THREE.BoxGeometry(0.23, 0.024, 0.014).translate(0.115, 0, 0).applyMatrix4(new THREE.Matrix4().makeRotationZ(a)), W.clone());
  b.add('trim', new THREE.CylinderGeometry(0.028, 0.036, 0.55, lod === 0 ? 10 : 5).translate(0, -0.275, 0).applyMatrix4(new THREE.Matrix4().makeRotationX(Math.PI / 2)), W.clone());
}
/** A van's two rear doors: the split and outer gaps, hinges, handle, window rubbers, plate and its lamp. */
function rearDoors(b: GeoBuilder, m: ModelSpec, Z: (s: number) => number, halfW: (s: number) => number, lod: 0 | 1) {
  const g = m.gh, hb = halfW(g.sC0 - 0.02) - g.beltInset, segs = lod === 0 ? 5 : 3;
  /** A point on the tail: xf of the half width, y up, `o` proud of the sheet. */
  const P = (xf: number, y: number, o = 0): V3 => {
    const v = clamp((y - m.beltY) / (g.roofY - m.beltY), 0, 1);
    return [xf * lerp(hb, g.roofHalfW, v), y, Z(lerp(g.sC0, g.sC1, v) + (y > m.beltY ? g.bow * (1 - xf * xf) : 0)) + o];
  };
  const V = (v: number) => lerp(m.beltY, g.roofY, v), y0 = Math.max(m.sillY + 0.08, (m.rearBumper ?? m.bumper).y + 0.2), y1 = V(0.94), X = 0.88;
  const line = (slot: Slot, pts: V3[], r: number) => b.tubePath(slot, pts, r, segs);
  const across = (y: number, a = -X, c = X) => [0, 0.25, 0.5, 0.75, 1].map((t) => P(lerp(a, c, t), y));
  for (const x of [-X, 0, X]) line('shut', [P(x, y0), P(x, m.beltY - 0.001), P(x, m.beltY + 0.001), P(x, y1)], x ? 0.007 : 0.009);
  line('shut', across(y0), 0.007); line('shut', across(y1), 0.007);
  for (const sx of [-1, 1]) {
    const a = sx * REAR_WIN.x0, c = sx * REAR_WIN.x1, w0 = V(REAR_WIN.v0), w1 = V(REAR_WIN.v1), mid = (a + c) / 2;
    line('rubber', [P(a, w0), P(mid, w0), P(c, w0), P(c, w1), P(mid, w1), P(a, w1), P(a, w0)], 0.015);
    for (const t of [0.1, 0.5, 0.9]) { // strap hinges: a leaf on the door, the knuckle on the post
      const y = lerp(y0, y1, t), h = P(sx * X, y);
      b.box('paint', h[0] - sx * 0.05, y, P(sx * (X - 0.05), y)[2] + 0.008, 0.1, 0.05, 0.014);
      b.add('trim', new THREE.CylinderGeometry(0.013, 0.013, 0.08, lod === 0 ? 8 : 4), new THREE.Matrix4().makeTranslation(h[0], y, h[2] + 0.012));
    }
  }
  // the handle on the right leaf beside the split: a plate, and an L bar hanging from it
  const hy = m.beltY + 0.05, hz = P(0.08, hy)[2];
  b.box('chrome', 0.075, hy, hz + 0.008, 0.06, 0.1, 0.014);
  b.box('chrome', 0.075, hy + 0.01, hz + 0.024, 0.02, 0.02, 0.026);
  b.box('chrome', 0.12, hy + 0.01, hz + 0.034, 0.11, 0.022, 0.012);
  // plate lamp over the plate; LOD0's plate itself is its own part, so moving traffic gets the blank
  const rb = m.rearBumper ?? m.bumper, py = rb.y + rb.h + 0.1, pz = Z(m.L);
  b.box('chrome', 0, py + 0.105, pz + 0.025, 0.12, 0.028, 0.05);
  if (lod === 1) b.box('indicator', 0, py, pz + 0.016, 0.3, 0.15, 0.008);
}
function truckCab(b: GeoBuilder, m: ModelSpec, Z: (s: number) => number, halfW: (s: number) => number, doors: number[]) {
  const g = m.gh, d = m.seats.driver;
  const s0 = g.sA0 + 0.05, s1 = g.sC0 - 0.06, sc = (s0 + s1) / 2, len = s1 - s0;
  const hw = halfW(sc) * 0.84, floor = m.sillY + 0.04, top = g.roofY - 0.05;
  b.box('interior', 0, floor, Z(sc), hw * 2, 0.03, len);
  // back wall: full height behind a blank back, only up to the belt behind a rear window (pickup)
  const wallTop = g.backlight === 'glass' || g.backlight === undefined ? m.beltY + 0.12 : top;
  b.box('interior', 0, (floor + wallTop) / 2, Z(s1), hw * 2, wallTop - floor, 0.03);
  // lower side walls, open at the doors: there the door brings its own card, armrest and pull
  const dr: [number, number] = doors.length > 1 ? [doors[0], doors[1]] : [s1, s1], hwDoor = doors.length > 1 ? halfW((dr[0] + dr[1]) / 2) * 0.86 : hw;
  for (const sx of [-1, 1]) {
    for (const [a, c] of [[s0, Math.min(s1, dr[0])], [Math.max(s0, dr[1]), s1]]) if (c - a > 0.02) b.box('interior', sx * hw, (floor + m.beltY) / 2, Z((a + c) / 2), 0.02, m.beltY - floor, c - a);
    if (doors.length < 2) continue;
    const zc = Z((dr[0] + dr[1]) / 2), w = dr[1] - dr[0];
    b.box('interior', sx * (hwDoor + 0.03), (floor + m.beltY) / 2, zc, 0.014, m.beltY - floor - 0.04, w - 0.03);
    b.box('trim', sx * (hwDoor + 0.035), m.beltY - 0.2, zc + 0.05, 0.04, 0.045, Math.min(0.36, w * 0.5));
    b.box('chrome', sx * (hwDoor + 0.022), m.beltY - 0.1, zc - w * 0.2, 0.014, 0.022, 0.1);
  }
  // headliner under the roof only (from the windshield top back): on raked screens a full-length
  // one poked forward through the glass like a visor
  const hl0 = g.sA1 + 0.03, hl1 = Math.min(s1, g.sC1);
  if (hl1 > hl0) b.box('white', 0, top, Z((hl0 + hl1) / 2), hw * 2, 0.02, hl1 - hl0);
  const hip = d[1], zb = d[2] + 0.15;
  b.box('seat', 0, hip - 0.12, zb - 0.2, hw * 1.9, 0.14, 0.5);                                 // bench cushion
  b.box('seat', 0, hip + 0.22, zb + 0.08, hw * 1.9, 0.6, 0.12, 0, -0.15);                       // back
  b.box('interior', 0, hip - 0.4, zb - 0.2, hw * 1.9, (hip - 0.19) - floor, 0.45);              // seat box
  // dash: 0.75 m ahead of the hip, but never ahead of the windshield at its top edge
  const sW = (y: number) => lerp(g.sA0, g.sA1, clamp((y - m.beltY) / (g.roofY - m.beltY), 0, 1));
  const dy = Math.min(hip + 0.12, m.beltY - 0.02);
  const dashZ = Math.max(d[2] - 0.75, Z(sW(dy + 0.16)) + 0.17);
  b.box('interior', 0, dy, dashZ, hw * 2, 0.32, 0.3);                                          // dash
  b.box('trim', d[0], dy + 0.18, dashZ + 0.14, 0.4, 0.12, 0.05, 0, -0.2);                      // gauge pod
  for (const dx of [-0.1, 0.1]) b.add('gauge', new THREE.CircleGeometry(0.045, 16), new THREE.Matrix4().makeTranslation(d[0] + dx, dy + 0.18, dashZ + 0.167));
  // column + wheel (wheel gets cut out as its own part so it can turn), clear of the dash face
  const wc = new THREE.Vector3(d[0], d[1] + 0.32, Math.max(d[2] - 0.45, dashZ + 0.24));
  const wheelM = new THREE.Matrix4().makeTranslation(wc.x, wc.y, wc.z).multiply(new THREE.Matrix4().makeRotationX(-0.75));
  b.add('trim', new THREE.TorusGeometry(0.24, 0.018, 6, 20), wheelM.clone());
  for (const a of [Math.PI / 2, Math.PI / 2 + Math.PI * 2 / 3, Math.PI / 2 - Math.PI * 2 / 3]) b.add('trim', new THREE.BoxGeometry(0.22, 0.022, 0.012).translate(0.11, 0, 0).applyMatrix4(new THREE.Matrix4().makeRotationZ(a)), wheelM.clone());
  b.add('trim', new THREE.CylinderGeometry(0.03, 0.035, 0.6, 8), new THREE.Matrix4().makeTranslation(wc.x, wc.y - 0.2, wc.z - 0.22).multiply(new THREE.Matrix4().makeRotationX(Math.PI / 2 - 0.75)));
}
/** A car's steering wheel: its centre above the belt. */
export const WHEEL_UP = 0.02;
/** A car seat cushion's top below the hip joint (the sitter sinks in). */
export const CUSHION_DOWN = 0.03;
/** A car's cabin floor above the sill's lower edge. */
export const CAR_FLOOR = 0.03;
function cabin(b: GeoBuilder, m: ModelSpec, Z: (s: number) => number, halfW: (s: number) => number, hero = false, lean = false) {
  const g = m.gh, belt = m.beltY;
  const hw = halfW((g.sA0 + g.sC0) / 2) - g.beltInset - 0.06;
  const d = m.seats.driver;
  // layout from the driver's H-point (z = d[2]): wheel 0.42 m ahead, dash face 0.6 m ahead,
  // seat back just behind the hip; the rear bench one row (0.95 m) back, under the roof
  const front = Z(g.sA0), rearLimit = Z(g.sC0) - 0.2;
  const hip = d[2], dashFace = hip - 0.6;
  const dashD = Math.max(0.2, dashFace - (front + 0.02));
  // dash: lower body, padded top with a rolled lip over the instruments, a glovebox line
  // (its front edge clear of the glass: up to the belt it may reach the cowl, above that the glass leans back over it)
  const back = Math.min(dashD * 0.6, 0.12 + (g.sA1 - g.sA0) * 0.12);
  b.box('interior', 0, belt - 0.12, dashFace - dashD / 2, hw * 2, 0.16, dashD);
  b.box('interior', 0, belt + 0.01, dashFace - (dashD - back) / 2, hw * 2 - 0.08, 0.1, dashD - back);
  if (hero) {
    // the pad rises from the cowl to the lip, under the curved glass (a flat slab cut through its corners)
    const xs = [-1, -0.6, 0, 0.6, 1];
    b.grid([[0.0, -0.03], [0.02, 0.02], [0.45, 0.05], [0.85, 0.07], [1, 0.05]].map(([t, h]) => xs.map((x) => [x * hw, belt + h, lerp(front + 0.05 - g.bow * (1 - x * x), dashFace + 0.03, t)] as V3)), 'trim', { facing: [0, 1, 0] });
  } else b.box('trim', 0, belt + 0.075, dashFace - (dashD - back) / 2 + 0.04, hw * 2 - 0.08, 0.04, dashD - back);
  b.box('trim', 0, belt + 0.05, dashFace + 0.015, hw * 2, 0.05, 0.05); // padded lip
  if (hero) {
    // padded crash pad: a rounded roll along the lip and over the cluster hood, in the interior colour
    b.add('interior', new THREE.CylinderGeometry(0.045, 0.045, hw * 2, 16).rotateZ(Math.PI / 2), new THREE.Matrix4().makeTranslation(0, belt + 0.06, dashFace + 0.01));
    b.add('interior', new THREE.CylinderGeometry(0.06, 0.06, 0.52, 16, 1, false, 0, Math.PI).rotateZ(Math.PI / 2).rotateX(-Math.PI / 2), new THREE.Matrix4().makeTranslation(d[0], belt + 0.075, dashFace - 0.03)); // cluster hood
    // defroster grille: a slotted strip at the windshield base
    for (const sx of [-1, 1]) for (let k = 0; k < 14; k++) b.box('grille', sx * (0.1 + k * 0.028), belt + 0.041, dashFace - dashD + 0.16, 0.012, 0.004, 0.08);
    // simulated woodgrain strip across the dash face, chrome-edged
    const wx0 = -d[0] * 0.25 + 0.2, wx1 = hw - 0.06, wcx = (wx0 + wx1) / 2, ww = wx1 - wx0; // passenger side, clear of the cluster and radio
    b.box('wood', wcx, belt - 0.005, dashFace + 0.008, ww, 0.045, 0.006);
    for (const dy of [-0.025, 0.017]) b.box('chrome', wcx, belt - 0.005 + dy, dashFace + 0.01, ww, 0.004, 0.006);
  }
  if (hero) b.box('grille', -d[0] * 0.95, belt - 0.12, dashFace + 0.002, 0.36, 0.004, 0.004); // glovebox shut line
  // steering wheel on its column, tilted toward the driver
  const wz = hip - 0.42, wy = belt + WHEEL_UP;
  const wheelM = new THREE.Matrix4().makeTranslation(d[0], wy, wz).multiply(new THREE.Matrix4().makeRotationX(-0.45));
  b.add('trim', new THREE.TorusGeometry(0.19, hero ? 0.018 : 0.016, lean ? 6 : hero ? 14 : 4, lean ? 32 : hero ? 64 : 12), wheelM.clone());
  const colLen = Math.hypot(wz - dashFace, 0.12) + 0.05;
  const colM = new THREE.Matrix4().makeTranslation(d[0], wy - 0.06, (wz + dashFace) / 2).multiply(new THREE.Matrix4().makeRotationX(Math.PI / 2 - 0.45));
  if (hero) {
    // turned column: a flared boot at the dash, a slim tube, a ribbed collar and a shroud under the wheel
    const h = colLen / 2, prof: [number, number][] = [[0.0, -h], [0.05, -h], [0.046, -h + 0.02], [0.03, -h + 0.06], [0.027, -h + 0.1], [0.027, h - 0.12],
      [0.031, h - 0.11], [0.031, h - 0.1], [0.028, h - 0.095], [0.032, h - 0.085], [0.032, h - 0.075], [0.038, h - 0.068], [0.04, h - 0.062], [0, h - 0.06]];
    b.add('trim', new THREE.LatheGeometry(prof.map(([rr, yy]) => new THREE.Vector2(rr, yy)), 28), colM.clone());
    // turn-signal stalk on the left: a tapered chrome arm with a black tip
    const sm = colM.clone().multiply(new THREE.Matrix4().makeTranslation(0, h - 0.07, 0)).multiply(new THREE.Matrix4().makeRotationZ(Math.PI / 2 + 0.2));
    b.add('chrome', new THREE.CylinderGeometry(0.004, 0.006, 0.15, 10).translate(0, 0.105, 0), sm.clone());
    b.add('trim', new THREE.CapsuleGeometry(0.007, 0.03, 3, 10).translate(0, 0.19, 0), sm.clone());
  } else b.add('trim', new THREE.CylinderGeometry(0.025, 0.03, colLen, 6), colM);
  if (hero) {
    // three-spoke wheel with a horn pad, and the instrument cluster: two big dials, two small, chrome bezels
    for (const a of [Math.PI / 2, Math.PI / 2 + 2.3, Math.PI / 2 - 2.3]) b.add('trim', new THREE.BoxGeometry(0.17, 0.022, 0.012).translate(0.085, 0, 0).applyMatrix4(new THREE.Matrix4().makeRotationZ(a)), wheelM.clone());
    // hub: a domed pad (the maker's badge is a decal on its face, Vehicle.ts) and a chrome horn ring
    b.add('trim', new THREE.CylinderGeometry(0.05, 0.056, 0.03, 36).rotateX(Math.PI / 2), wheelM.clone());
    b.add('chrome', new THREE.TorusGeometry(0.05, 0.004, 6, 36), wheelM.clone().multiply(new THREE.Matrix4().makeTranslation(0, 0, 0.016)));
    b.add('chrome', new THREE.TorusGeometry(0.125, 0.005, 6, 48, Math.PI * 1.2).rotateZ(-Math.PI * 1.1), wheelM.clone().multiply(new THREE.Matrix4().makeTranslation(0, 0, 0.012)));
    const panelZ = dashFace + 0.004, panelY = belt - 0.02;
    for (const [dx, r] of [[-0.1, 0.06], [0.06, 0.06], [0.19, 0.036], [-0.23, 0.036]] as [number, number][]) {
      const x = d[0] + dx;
      const face = new THREE.Matrix4().makeTranslation(x, panelY, panelZ).multiply(new THREE.Matrix4().makeRotationX(-0.12));
      b.add('chrome', new THREE.TorusGeometry(r, 0.006, 6, 24), face.clone());
      b.add('gauge', new THREE.CircleGeometry(r * 0.96, 24).translate(0, 0, -0.002), face.clone()); // faces the driver (+z)
      // ticks and numerals are in the dial face texture (materials.ts dialFace)
      b.add('needle', new THREE.BoxGeometry(0.004, r * 0.8, 0.002).translate(0, r * 0.38, 0.003).applyMatrix4(new THREE.Matrix4().makeRotationZ(-1.1 + dx * 3)), face.clone());
    }
    // centre stack: radio with a chrome face and two knobs, heater slider panel below
    b.box('chrome', 0.05, belt - 0.06, dashFace + 0.006, 0.18, 0.05, 0.01);
    for (const dx of [-0.02, 0.12]) b.add('trim', new THREE.CylinderGeometry(0.012, 0.012, 0.02, 10).rotateX(Math.PI / 2), new THREE.Matrix4().makeTranslation(dx, belt - 0.06, dashFace + 0.02));
    b.box('trim', 0.05, belt - 0.13, dashFace + 0.006, 0.2, 0.035, 0.01);
    // pedals and the column-shift lever
    for (const dx of [-0.08, 0.06]) b.box('rubber', d[0] + dx, m.sillY + 0.18, dashFace + 0.12, 0.08, 0.1, 0.02, 0, 0.5);
    b.add('chrome', new THREE.CylinderGeometry(0.0045, 0.008, 0.22, 12).rotateZ(Math.PI / 2 - 0.3), new THREE.Matrix4().makeTranslation(d[0] + 0.14, wy - 0.07, wz + 0.1));
    b.add('trim', new THREE.SphereGeometry(0.019, 16, 12).scale(1.3, 1, 1), new THREE.Matrix4().makeTranslation(d[0] + 0.25, wy - 0.035, wz + 0.1)); // shift knob
    // shift quadrant (P R N D 2 1) on top of the column, just behind the wheel hub
    b.add('trim', new THREE.BoxGeometry(0.1, 0.004, 0.022), new THREE.Matrix4().makeTranslation(d[0], wy - 0.02, wz + 0.16).multiply(new THREE.Matrix4().makeRotationX(-0.45)));
    b.add('needle', new THREE.BoxGeometry(0.003, 0.006, 0.02), new THREE.Matrix4().makeTranslation(d[0] + 0.02, wy - 0.017, wz + 0.16).multiply(new THREE.Matrix4().makeRotationX(-0.45))); // pointer
    // dash: two round vents at the ends, a pull-out ashtray, a lighter
    for (const sx of [-1, 1]) {
      b.add('chrome', new THREE.TorusGeometry(0.04, 0.006, 6, 18), new THREE.Matrix4().makeTranslation(sx * (hw - 0.12), belt - 0.03, dashFace + 0.005));
      b.add('grille', new THREE.CircleGeometry(0.036, 18), new THREE.Matrix4().makeTranslation(sx * (hw - 0.12), belt - 0.03, dashFace + 0.003));
    }
    b.box('chrome', 0.05, belt - 0.18, dashFace + 0.006, 0.12, 0.03, 0.012); // ashtray
    b.add('chrome', new THREE.CylinderGeometry(0.01, 0.01, 0.015, 10).rotateX(Math.PI / 2), new THREE.Matrix4().makeTranslation(0.16, belt - 0.18, dashFace + 0.01)); // lighter
  }
  // bench seats with headrests (mandatory on new cars from 1969); the back leans 12°
  // the inside of the glasshouse at a body z: seats must stay under it (a coupe's rear bench sits
  // under the sloping back light and used to poke through the glass)
  const mid = -Z(0);
  const ghTop = (z: number) => {
    const s = z + mid;
    if (s <= g.sA1) return lerp(belt, g.roofY, clamp((s - g.sA0) / Math.max(0.05, g.sA1 - g.sA0), 0, 1));
    if (s <= g.sC1) return g.roofY;
    return lerp(g.roofY, belt, clamp((s - g.sC1) / Math.max(0.05, g.sC0 - g.sC1), 0, 1));
  };
  // the cushion lies just under the sitter's hip joint. The back's top stays where it is and its foot runs on forward
  // at the back's lean, so the cushion moves forward with it
  const seatY = d[1] - CUSHION_DOWN, fwd = Math.max(0, belt - 0.165 - seatY) * Math.tan(0.21);
  const bench = (backTop: number, headrests: boolean) => {
    const back = backTop - fwd;
    // a used bench sags where people sit: each passenger's panel dips ~1.2 cm toward its middle
    // (deepest a third of the way back), the bolsters and front lip hold their shape
    const px = Math.abs(d[0]), panelW = 0.5;
    const sag = (x: number, z: number) => {
      const pz = clamp(1 - ((z - (back - 0.3)) / 0.24) ** 2, 0, 1);
      let pxs = 0; for (const sx of [-1, 1]) pxs = Math.max(pxs, 1 - ((x - sx * px) / (panelW / 2)) ** 2);
      return 0.012 * Math.max(0, pxs) * pz;
    };
    const sagGeo = (geo: THREE.BufferGeometry) => {
      const p = geo.getAttribute('position');
      for (let i = 0; i < p.count; i++) p.setY(i, p.getY(i) - sag(p.getX(i), p.getZ(i)));
      p.needsUpdate = true; geo.computeVertexNormals(); return geo;
    };
    // plain vinyl (bolsters, the centre strip, the front lip) gets the same seam shading as the rolls:
    // uv.x drops toward -1 at the welted panel edges, uv.y = 2 + nearness to the seat-to-back crease
    const seamUV = (geo: THREE.BufferGeometry, crease: (x: number, y: number, z: number) => number) => {
      const p = geo.getAttribute('position'), uv = geo.getAttribute('uv');
      for (let i = 0; i < p.count; i++) {
        const x = p.getX(i);
        let e = 1; for (const sx of [-1, 1]) e = Math.min(e, Math.abs(Math.abs(x - sx * px) - panelW / 2 - 0.004));
        uv.setXY(i, 1 - 1.6 * Math.exp(-e / 0.01), 2 + crease(x, p.getY(i), p.getZ(i)));
      }
      return geo;
    };
    // foam under vinyl has no square edges: every edge of the box rolls over a radius
    // (the mesh's rows bunch up in the rounding, 3 to a radius: the flat between needs few)
    const soften = (w: number, h: number, dp: number, r: number, nx: number, ny: number, nz: number) => {
      const geo = new THREE.BoxGeometry(w, h, dp, nx, ny, nz);
      const bunch = (x: number, size: number, n: number) => {
        const k = Math.round((x / size + 0.5) * n), t = Math.min(k, n - k), hs = size / 2;
        const from = t <= 3 ? hs - r * (1 - Math.cos((t / 3) * Math.PI / 2)) : (hs - r) * (1 - (t - 3) / (n / 2 - 3));
        return k * 2 < n ? -from : from;
      };
      { const q = geo.getAttribute('position'); for (let i = 0; i < q.count; i++) { q.setY(i, bunch(q.getY(i), h, ny)); q.setZ(i, bunch(q.getZ(i), dp, nz)); } }
      const p = geo.getAttribute('position'), v = new THREE.Vector3(), c = new THREE.Vector3(), half = new THREE.Vector3(w / 2 - r, h / 2 - r, dp / 2 - r);
      for (let i = 0; i < p.count; i++) {
        v.fromBufferAttribute(p, i); c.copy(v).clamp(half.clone().negate(), half); v.sub(c);
        if (v.lengthSq() > 1e-10) v.setLength(r);
        v.add(c); p.setXYZ(i, v.x, v.y, v.z);
      }
      return geo;
    };
    if (hero) b.add('seat', sagGeo(seamUV(soften(hw * 2, 0.15, 0.52, 0.045, lean ? 10 : 48, 6, lean ? 8 : 18).translate(0, seatY - 0.075, back - 0.27), (_x, _y, z) => clamp(1 - (back - 0.07 - z) / 0.08, 0, 1))), new THREE.Matrix4());
    else b.box('seat', 0, seatY - 0.075, back - 0.27, hw * 2, 0.15, 0.52); // cushion
    // the back's top leans 0.06 m rearward: check the glass there, keep 7 cm of clearance
    const bottom = seatY - 0.085, top = Math.min(belt + 0.33, ghTop(backTop + 0.06) - 0.07);
    const hb = Math.max(0.25, top - bottom);
    const backM = new THREE.Matrix4().makeTranslation(0, bottom + hb / 2, backTop - fwd / 2).multiply(new THREE.Matrix4().makeRotationX(-0.21));
    // the side glass leans in above the belt (tumblehome): taper the back's upper corners so they
    // stay inside it (a full-width box showed through the glass beside the B-pillar as a flat slab)
    const kTop = clamp((hw - g.beltInset - 0.12) / hw, 0.6, 1);
    const taper = (geo: THREE.BufferGeometry) => {
      const p = geo.getAttribute('position');
      for (let i = 0; i < p.count; i++) { const t = clamp((p.getY(i) + hb / 2) / hb, 0, 1); p.setX(i, p.getX(i) * lerp(1, kTop, t * t)); }
      p.needsUpdate = true; geo.computeVertexNormals(); return geo;
    };
    if (hero) b.add('seat', taper(seamUV(soften(hw * 2, hb, 0.13, 0.05, lean ? 10 : 48, lean ? 8 : 10, 6), (_x, y) => clamp(1 - (y + hb / 2) / 0.08, 0, 1))), backM.clone());
    else b.add('seat', taper(new THREE.BoxGeometry(hw * 2, hb, 0.13, 6, 4, 1)), backM.clone());
    if (hero) {
      // tuck-and-roll: each passenger's panel is a row of sewn rolls running across the seat, with a
      // plain bolster round it, piping along the cushion's front edge, a chrome side-trim on the back
      const rollR = 0.022;
      // a soft sewn roll: a flattened cylinder (crown 55% of its half-width) so neighbours meet in a
      // tight seam; uv carries the roll's shading terms for the seat material (uv.x: 1 at the crown,
      // -1 in the seam; uv.y: 2 + how close the roll sits to the seat-to-back crease)
      const roll = (crown: 'y' | '-z', crease: number) => {
        const g0 = new THREE.CylinderGeometry(rollR, rollR, panelW, lean ? 8 : 16, lean ? 2 : 8, lean).rotateZ(Math.PI / 2);
        const p = g0.getAttribute('position'), uv = g0.getAttribute('uv');
        for (let i = 0; i < p.count; i++) {
          const c = crown === 'y' ? p.getY(i) / rollR : -p.getZ(i) / rollR;
          uv.setXY(i, c, 2 + crease);
          if (crown === 'y') p.setY(i, p.getY(i) * 0.55); else p.setZ(i, p.getZ(i) * 0.55);
        }
        return g0;
      };
      for (const sx of [-1, 1]) {
        const x0 = sx * px;
        // rolls overlap (spacing < diameter) and sit sunk into the panel, so only their crowns show
        for (let k = 0; k < 11; k++) { // cushion rolls, front to back
          const z = back - 0.5 + 0.04 + k * 0.038;
          b.add('seat', sagGeo(roll('y', Math.max(0, (k - 7) / 3)).translate(x0, seatY - rollR * 0.2, z)), new THREE.Matrix4());
        }
        // welted seams: piping down both sides of the panel on the cushion, and along the top of the
        // back's sewn panel, so the rolls read as stitched-in rather than moulded
        for (const ex of [-1, 1]) {
          b.add('trim', sagGeo(new THREE.CylinderGeometry(0.006, 0.006, 0.46, 6, 6).rotateX(Math.PI / 2).translate(x0 + ex * (panelW / 2 + 0.004), seatY + 0.002, back - 0.29)), new THREE.Matrix4());
          b.add('trim', new THREE.CylinderGeometry(0.006, 0.006, hb - 0.04, 6).translate(ex * (panelW / 2 + 0.004), 0, -0.066), backM.clone().multiply(new THREE.Matrix4().makeTranslation(x0, 0, 0)));
        }
        b.add('trim', new THREE.CylinderGeometry(0.006, 0.006, panelW + 0.01, 6).rotateZ(Math.PI / 2).translate(0, hb / 2 - 0.02, -0.066), backM.clone().multiply(new THREE.Matrix4().makeTranslation(x0, 0, 0)));
        const nB = Math.max(6, Math.round((hb - 0.1) / 0.038));
        for (let k = 0; k < nB; k++) { // back rolls, bottom to top, on the back's front face
          const yl = -hb / 2 + 0.05 + k * ((hb - 0.1) / (nB - 1));
          b.add('seat', roll('-z', Math.max(0, 1 - k / 3)).translate(0, yl, -0.065 + rollR * 0.2), backM.clone().multiply(new THREE.Matrix4().makeTranslation(x0, 0, 0)));
        }
      }
      b.add('trim', new THREE.CylinderGeometry(0.008, 0.008, hw * 2, 6).rotateZ(Math.PI / 2), new THREE.Matrix4().makeTranslation(0, seatY, back - 0.53)); // piping
      if (headrests) {
        // the back's rear face (what rear passengers see): vertical pleats in two panels, piping round
        // the top edge, and a chrome-ended grab strap across the top
        for (const sx of [-1, 1]) for (let k = 0; k < 9; k++) {
          const xk = sx * (0.12 + k * 0.045);
          const pl = new THREE.CylinderGeometry(0.024, 0.024, hb * 0.72, lean ? 8 : 16, lean ? 1 : 4, lean);
          { const pp = pl.getAttribute('position'), pu = pl.getAttribute('uv'); for (let i = 0; i < pp.count; i++) { pu.setXY(i, pp.getZ(i) / 0.024, 2 + clamp(1 - (pp.getY(i) + hb * 0.36) / 0.06, 0, 1) * 0.6); pp.setZ(i, pp.getZ(i) * 0.5); } }
          b.add('seat', pl.translate(0, 0, 0.065), backM.clone().multiply(new THREE.Matrix4().makeTranslation(xk, -0.02, 0)));
        }
        b.add('trim', new THREE.CylinderGeometry(0.007, 0.007, hw * 2 * kTop - 0.12, 6).rotateZ(Math.PI / 2).translate(0, hb / 2 - 0.016, 0.051), backM.clone()); // top piping
        b.add('trim', new THREE.BoxGeometry(hw * 1.2, 0.022, 0.012).translate(0, hb / 2 - 0.07, 0.078), backM.clone()); // grab strap
        for (const sx of [-1, 1]) b.add('chrome', new THREE.BoxGeometry(0.03, 0.03, 0.014).translate(sx * hw * 0.6, hb / 2 - 0.07, 0.08), backM.clone());
      }
      for (const sx of [-1, 1]) b.add('chrome', taper(new THREE.BoxGeometry(0.006, hb * 0.8, 0.02, 1, 4, 1).translate(sx * (hw - 0.005), 0, 0)), backM.clone()); // side trims
    }
    if (headrests && ghTop(backTop + 0.12) - 0.05 > belt + 0.5) for (const sx of [-1, 1]) b.box('seat', sx * Math.abs(d[0]), belt + 0.4, backTop + 0.07, 0.26, 0.2, 0.1, 0, -0.21);
  };
  const frontBack = hip + 0.22;
  bench(frontBack, true);
  const rearBack = Math.min(hip + 0.95 + 0.22, rearLimit);
  if (rearBack - frontBack > 0.6) bench(rearBack, false);
  // parcel shelf behind the rear seat and the headliner
  if (m.cls !== 'wagon' && rearLimit - rearBack > 0.05) b.box('interior', 0, belt + 0.03, (rearBack + rearLimit) / 2 + 0.08, hw * 2, 0.03, rearLimit - rearBack + 0.1);
  const rows: V3[][] = [];
  for (const u of [0, 0.5, 1]) {
    const s = lerp(g.sA1 + 0.05, g.sC1 - 0.05, u);
    rows.push([-1, -0.5, 0, 0.5, 1].map((xf) => [xf * (g.roofHalfW - 0.04), g.roofY - 0.025 + g.crown * (1 - xf * xf) * 0.8, Z(s)] as V3));
  }
  b.grid(rows, 'white', { facing: [0, -1, 0] });
  if (hero) {
    // cabin shell: inner door cards with armrests and pulls, floor with the transmission hump, firewall
    const sill = m.sillY + CAR_FLOOR, len = rearLimit - front;
    const zr = Z(m.sF + m.wheelbase), ra = m.wheelR + m.archGap + 0.03, z0 = Math.min(rearLimit, zr - ra), z1 = Math.min(rearLimit, zr + ra);
    /** Where trim at height y must end ahead of the rear wheel's opening. */
    const clear = (y: number) => zr - Math.sqrt(Math.max(0, ra * ra - Math.max(0, y - m.wheelR) ** 2));
    for (const sx of [-1, 1]) {
      // the side wall arches over the rear wheel (a wagon's cabin runs past it: the wall stood in the wheel opening)
      const wall = (za: number, zb: number, y0: number) => { if (zb - za > 0.002 && belt - y0 > 0.01) b.box('interior', sx * (hw + 0.035), (y0 + belt) / 2, (za + zb) / 2, 0.03, belt - y0, zb - za); };
      wall(front, z0, sill); wall(z1, rearLimit, sill);
      if (z1 > z0) b.grid([0, 1].map((top) => Array.from({ length: 17 }, (_, k) => { const z = lerp(z0, z1, k / 16); return [sx * (hw + 0.02), top ? belt : Math.min(belt, Math.max(sill, m.wheelR + Math.sqrt(Math.max(0, ra * ra - (z - zr) ** 2)))), z] as V3; })), 'interior', { facing: [-sx, 0, 0] });
      for (const zz of [hip - 0.1, hip + 0.85]) {
        b.box('seat', sx * (hw + 0.005), belt - 0.16, zz, 0.06, 0.05, 0.4); // armrest
        b.box('chrome', sx * (hw + 0.018), belt - 0.07, zz - 0.25, 0.01, 0.02, 0.09); // door pull
      }
      b.box('chrome', sx * (hw + 0.02), belt - 0.03, hip - 0.25, 0.012, 0.008, 0.14); // window crank
    }
    // a wagon's wheel tubs, seen from the cargo floor: without them the tires stood bare behind the back seat
    if (rearLimit > zr) for (const sx of [-1, 1]) {
      const xo = sx * (hw + 0.02), xi = sx * ((m.trackR ?? m.track) / 2 - m.tireW / 2 - 0.05), N = 12, rt = ra - 0.005;
      const arc = (x: number, r: number) => Array.from({ length: N + 1 }, (_, k) => { const t = Math.PI * k / N; return [x, Math.max(sill, m.wheelR + Math.sin(t) * r), Math.min(rearLimit, zr + Math.cos(t) * r)] as V3; });
      b.grid([arc(xi, rt), arc(xo, rt)], 'interior', { facing: [0, 1, 0] });
      b.grid([arc(xi, 0.001), arc(xi, rt)], 'interior', { facing: [-sx, 0, 0] });
    }
    // door lock knobs on the sill top at the back of each door, and lap-belt buckles on the benches
    for (const sx of [-1, 1]) for (const zz of [hip + 0.1, hip + 1.0]) if (zz < rearLimit - 0.1) {
      b.add('chrome', new THREE.CylinderGeometry(0.006, 0.007, 0.04, 8), new THREE.Matrix4().makeTranslation(sx * (hw + 0.03), belt + 0.02, zz));
    }
    for (const bz of [hip + 0.02, hip + 0.97]) if (bz < rearLimit - 0.2) for (const sx of [-1, 1]) {
      // lap belt: a webbing strap out of the seat crease, lying forward over the cushion, ending in a
      // small dull tongue plate (5 x 2.5 cm) in a dark latch housing, tipped up against the roll
      // webbing rises out of the crease (its root buried 4 cm down between cushion and back), lies
      // over the roll crowns, and ends in the latch: a rounded housing with a black press button and the
      // tongue's slot; the satin tongue (5 x 2.5 cm, a cut-out window, bent 15 deg) sits in it
      const cz = bz + 0.135 - fwd, yc = seatY + 0.013, x = sx * 0.08;
      b.add('webbing', new THREE.BoxGeometry(0.034, 0.0025, 0.06).translate(0, 0, -0.03).applyMatrix4(new THREE.Matrix4().makeRotationX(-1.1)), new THREE.Matrix4().makeTranslation(x, yc - 0.045, cz + 0.012)); // down into the crease
      b.add('webbing', new THREE.BoxGeometry(0.034, 0.0025, 0.075, 1, 1, 6).translate(0, 0, -0.0375).applyMatrix4(new THREE.Matrix4().makeRotationX(-0.05)), new THREE.Matrix4().makeTranslation(x, yc, cz - 0.002));
      const lm = new THREE.Matrix4().makeTranslation(x, yc + 0.007, cz - 0.095).multiply(new THREE.Matrix4().makeRotationX(-0.18));
      b.add('trim', new RoundedBoxGeometry(0.036, 0.014, 0.042, 3, 0.005), lm.clone());                                    // latch housing
      b.add('rubber', new RoundedBoxGeometry(0.016, 0.004, 0.012, 2, 0.0015).translate(0, 0.0075, 0.004), lm.clone()); // press button
      b.add('under', new THREE.BoxGeometry(0.028, 0.004, 0.002).translate(0, 0, -0.0215), lm.clone());                 // tongue slot
      const tongue = new THREE.Shape([new THREE.Vector2(-0.0125, 0), new THREE.Vector2(0.0125, 0), new THREE.Vector2(0.0125, 0.042), new THREE.Vector2(0.008, 0.05), new THREE.Vector2(-0.008, 0.05), new THREE.Vector2(-0.0125, 0.042)]);
      tongue.holes.push(new THREE.Path([new THREE.Vector2(-0.007, 0.012), new THREE.Vector2(0.007, 0.012), new THREE.Vector2(0.007, 0.026), new THREE.Vector2(-0.007, 0.026)]));
      const tg = new THREE.ExtrudeGeometry(tongue, { depth: 0.0025, bevelEnabled: true, bevelThickness: 0.0005, bevelSize: 0.0006, bevelSegments: 1, curveSegments: 2 });
      { const tp = tg.getAttribute('position'); for (let i = 0; i < tp.count; i++) { const v = tp.getY(i); if (v > 0.03) tp.setZ(i, tp.getZ(i) + (v - 0.03) * 0.27); } } // the bend
      b.add('satin', tg.rotateX(Math.PI / 2).translate(0, 0.003, -0.021).rotateY(Math.PI), lm.clone());
    }
    if (m.cls === 'taxi') {
      // fare meter on a stalk at the dash top, right of the cluster, its window facing the back seat,
      // with the period "flag" arm on top (up = for hire)
      const mx = d[0] + 0.32, my = belt + 0.175, mz = dashFace + 0.02;
      b.add('chrome', new THREE.CylinderGeometry(0.01, 0.012, 0.1, 8), new THREE.Matrix4().makeTranslation(mx, belt + 0.11, mz));
      b.add('trim', new RoundedBoxGeometry(0.2, 0.11, 0.12, 3, 0.014), new THREE.Matrix4().makeTranslation(mx, my, mz));
      b.box('meter', mx, my + 0.008, mz + 0.061, 0.16, 0.06, 0.002);   // fare window: segment digits, lit while the engine runs
      b.box('chrome', mx, my - 0.03, mz + 0.061, 0.17, 0.008, 0.002);
      b.box('chrome', mx + 0.09, my + 0.075, mz, 0.01, 0.05, 0.01);    // flag arm
      b.box('indicator', mx + 0.09, my + 0.105, mz, 0.05, 0.032, 0.005); // the flag
      // partition: a black-painted frame round a (bright metal mirrors the open sky from inside the dark cabin: a white outline in the back window) clear panel from the front seat back up to the headliner, a
      // sliding money tray at the centre
      const pz = hip + 0.22 + 0.12, py0 = belt + 0.22, py1 = g.roofY - 0.07;
      if (py1 > py0 + 0.15) {
        // the see-through pane slot of the back window: the glass material tells it by its z (SHAPE partition) and
        // keeps it whole when the window goes
        b.box('glassB', 0, (py0 + py1) / 2, pz, hw * 1.7, py1 - py0, 0.006);
        for (const x of [-hw * 0.85, 0, hw * 0.85]) b.box('trim', x, (py0 + py1) / 2, pz, 0.02, py1 - py0, 0.02);
        for (const y of [py0, py1]) b.box('trim', 0, y, pz, hw * 1.7, 0.02, 0.02);
        b.box('interior', 0, belt + 0.12, pz, hw * 1.8, 0.2, 0.03);      // painted steel lower panel above the seat back (interior colour, so the cabin fill reaches it)
        for (const y of [belt + 0.02, belt + 0.22]) b.box('trim', 0, y, pz + 0.017, hw * 1.8, 0.012, 0.006); // bright metal edges on the panel
        b.box('trim', 0, belt + 0.2, pz + 0.03, 0.22, 0.015, 0.12);    // money tray
        b.box('trim', 0, belt + 0.215, pz + 0.088, 0.22, 0.016, 0.004); // tray lip
        for (const sx of [-1, 1]) b.box('trim', sx * 0.108, belt + 0.215, pz + 0.03, 0.004, 0.016, 0.12);
      }
    }
    if (m.cls === 'taxi') {
      // the hack license: driver's card in a metal holder on the right of the dash top, facing the back seat
      const hx = -d[0] * 0.75, hz = dashFace + 0.02, tilt = new THREE.Matrix4().makeTranslation(hx, belt + 0.172, hz).multiply(new THREE.Matrix4().makeRotationX(-0.12));
      b.add('satin', new RoundedBoxGeometry(0.128, 0.158, 0.012, 2, 0.005), tilt);
      // fleet cabs had ribbed rubber mats, not carpet
      for (const sx of [-1, 1]) for (const [z0, z1] of [[dashFace + 0.05, frontBack - 0.42 - fwd], [frontBack + 0.1, rearBack - 0.52 - fwd]]) {
        if (z1 - z0 < 0.12) continue;
        const x = sx * (0.12 + (hw - 0.12) / 2), w = hw - 0.16;
        b.box('rubber', x, sill + 0.019, (z0 + z1) / 2, w, 0.008, z1 - z0);
        for (let k = 0; k < 9; k++) b.box('rubber', x + ((k - 4) / 9) * w * 0.94, sill + 0.025, (z0 + z1) / 2, 0.012, 0.008, (z1 - z0) * 0.92);
      }
    }
    b.box('interior', 0, sill, (front + z0) / 2, hw * 2 + 0.1, 0.03, z0 - front);
    if (rearLimit > z0) b.box('interior', 0, sill, (z0 + rearLimit) / 2, (m.trackR ?? m.track) - m.tireW - 0.08, 0.03, rearLimit - z0); // between the wheels
    if (rearLimit > z1) b.box('interior', 0, sill + 0.001, (z1 + rearLimit) / 2, hw * 2 + 0.1, 0.03, rearLimit - z1); // full width again behind them
    b.box('interior', 0, sill + 0.09, (front + rearLimit) / 2, 0.24, 0.16, len * 0.9);
    b.box('interior', 0, (sill + belt) / 2, front + 0.04, hw * 2 + 0.1, belt - sill, 0.03);
    // door cards: a chrome strip at the belt, pleated vinyl inserts, a carpeted kick panel, a map pocket
    for (const sx of [-1, 1]) {
      const xi = sx * (hw + 0.018);
      b.box('chrome', xi, belt - 0.03, (front + rearLimit) / 2, 0.006, 0.012, len * 0.96);
      for (const zc of [hip - 0.15, hip + 0.8]) {
        if (zc > rearLimit - 0.2) continue;
        const strip = (slot: Slot, x: number, y: number, z: number, w: number, h: number, l: number) => { const a = z - l / 2, e = Math.min(z + l / 2, clear(y - h / 2)); if (e - a > 0.04) b.box(slot, x, y, (a + e) / 2, w, h, e - a); };
        for (let k = 0; k < 5; k++) strip('seat', xi, belt - 0.22 - k * 0.045, zc, 0.012, 0.03, 0.62);
        strip('interior', xi, sill + 0.1, zc, 0.02, 0.16, 0.66); // kick panel
        strip('trim', xi - sx * 0.008, sill + 0.2, zc + 0.12, 0.01, 0.07, 0.3); // map pocket lip
      }
    }
    // headliner: lengthwise seams over the bows, a dome light, two padded sun visors
    for (const xf of [-0.5, 0, 0.5]) b.box('interior', xf * (g.roofHalfW - 0.04), g.roofY - 0.03 + g.crown * (1 - xf * xf) * 0.8 - 0.004, Z((g.sA1 + g.sC1) / 2), 0.006, 0.004, (g.sC1 - g.sA1) * 0.9);
    b.box('dome', 0, g.roofY - 0.035, Z((g.sA1 + g.sC1) / 2), 0.16, 0.012, 0.08);
    for (const sx of [-1, 1]) b.box('interior', sx * (g.roofHalfW * 0.48), g.roofY - 0.06, Z(g.sA1) + 0.16, g.roofHalfW * 0.7, 0.025, 0.17, 0, 0.25);
    // rear-view mirror: a stalk from the header, a day/night tab, the glass facing back
    b.add('chrome', new THREE.CylinderGeometry(0.008, 0.008, 0.07, 6), new THREE.Matrix4().makeTranslation(0, g.roofY - 0.06, Z(g.sA1) + 0.1));
    b.box('trim', 0, g.roofY - 0.115, Z(g.sA1) + 0.12, 0.25, 0.065, 0.025);
    b.box('chrome', 0, g.roofY - 0.115, Z(g.sA1) + 0.134, 0.235, 0.055, 0.004); // the silvered glass
    b.box('chrome', 0, g.roofY - 0.152, Z(g.sA1) + 0.12, 0.03, 0.012, 0.015); // day/night tab
  }
}

// ======================================================================= greenhouse
/**
 * LOD1's greenhouse with the glass grown over the frames by the width of LOD0's dark gaskets and chrome (1.2 cm at the pillars, 2.5 cm at the sill and rail):
 * without them the paint between the panes read as one thick bright band.
 */
function slimFrames(m: ModelSpec): ModelSpec['gh'] {
  const g = m.gh, d = 0.012 / Math.max(1, g.sC0 - g.sA0), dv = 0.025 / Math.max(0.3, g.roofY - m.beltY);
  const bands = g.bands.map((b, i) => (b.k === 'glass' && b.u > 0 ? { ...b, u: b.u - d } : g.bands[i - 1]?.k === 'glass' && b.k !== 'glass' ? { ...b, u: Math.min(1, b.u + d) } : b));
  for (let i = 1; i < bands.length; i++) if (bands[i].u - bands[i - 1].u < 0.004) return { ...g, winV: [Math.max(0.01, g.winV[0] - dv), Math.min(0.98, g.winV[1] + dv)] };
  return { ...g, bands, winV: [Math.max(0.01, g.winV[0] - dv), Math.min(0.98, g.winV[1] + dv)] };
}

/** Greenhouse half-width at height v (0 belt .. 1 roof edge); a hero reference car's side rolls in under the roof rail. */
function ghHalf(m: ModelSpec, o: GenOptions, halfW: (s: number) => number, v: number, g = m.gh) {
  const hwBelt = halfW((g.sA0 + g.sC0) / 2) - g.beltInset, roll = o.hero && o.photo && m.photo ? clamp((v - 0.9) / 0.1, 0, 1) : 0;
  return lerp(hwBelt, g.roofHalfW, v * 0.65 + v * v * 0.35) - 0.022 * roll * roll;
}
/** Roof crown across the car: a parabola, or on a hero reference car a flatter middle that rolls over at the rails. */
const ghCrown = (o: GenOptions, m: ModelSpec, xf: number) => (o.hero && o.photo && m.photo ? 1 - 0.55 * xf * xf - 0.45 * Math.abs(xf) ** 7 : 1 - xf * xf);
/** A point on the windshield or the backlight. */
function screenPoint(m: ModelSpec, o: GenOptions, Z: (s: number) => number, halfW: (s: number) => number, end: 'front' | 'back', xf: number, v: number): V3 {
  const g = m.gh, front = end === 'front';
  return [xf * ghHalf(m, o, halfW, v), lerp(m.beltY, g.roofY, v) + g.crown * ghCrown(o, m, xf) * v * v * v, Z((front ? lerp(g.sA0, g.sA1, v) : lerp(g.sC0, g.sC1, v)) + (front ? -1 : 1) * g.bow * (1 - xf * xf))];
}
function greenhouse(b: GeoBuilder, m: ModelSpec, o: GenOptions, Z: (s: number) => number, halfW: (s: number) => number, lod: 0 | 1) {
  const g = lod === 1 && PASSENGER.has(m.cls) ? slimFrames(m) : m.gh;
  const vinyl = o.vinyl;
  const ph = o.hero && o.photo ? m.photo : undefined;
  const hwAt = (v: number) => ghHalf(m, o, halfW, v, g);
  const crownF = (xf: number) => ghCrown(o, m, xf);
  const yAt = (v: number) => lerp(m.beltY, g.roofY, v);
  const pillarSlot = (u: number): Slot => (vinyl === 'landau' && u > 0.55 ? 'vinyl' : 'roof');

  // u breakpoints
  const us = new Set<number>([0, 1]);
  for (const band of g.bands) us.add(band.u);
  if (g.bands.some((x) => x.k === 'door')) us.add(0.9);
  const bandAt = (u: number): { k: GlassKind; u0: number; u1: number } => {
    let k: GlassKind = 'pillar', u0 = 0, u1 = 1;
    for (let i = 0; i < g.bands.length; i++) if (u >= g.bands[i].u) { k = g.bands[i].k; u0 = g.bands[i].u; u1 = g.bands[i + 1]?.u ?? 1; }
    return { k, u0, u1 };
  };
  for (const band of g.bands) if (band.k === 'opera') {
    const u1 = g.bands[g.bands.indexOf(band) + 1]?.u ?? 1;
    us.add(lerp(band.u, u1, 0.28)); us.add(lerp(band.u, u1, 0.72));
  }
  if (lod === 0) { const sorted = [...us].sort((a, b2) => a - b2); for (let i = 0; i < sorted.length - 1; i++) { const d = sorted[i + 1] - sorted[i]; const k = Math.ceil(d / 0.1); for (let j = 1; j < k; j++) us.add(sorted[i] + (d * j) / k); } }
  const uList = [...us].sort((a, b2) => a - b2);
  const vs = new Set<number>([0, 1, g.winV[0], g.winV[1]]);
  if (lod === 0) { vs.add(0.5); vs.add(0.4); vs.add(0.72); }
  if (ph) { vs.add(0.93); vs.add(0.965); vs.add(0.99); }
  if (g.signBand) { vs.add(g.signBand[0]); vs.add(g.signBand[1]); }
  const vList = [...vs].sort((a, b2) => a - b2);

  let paneSlot: Slot = 'glassR';
  const sideCell = (uc: number, vc: number): Slot | null => {
    const { k, u0, u1 } = bandAt(uc);
    const inWin = vc > g.winV[0] && vc < g.winV[1];
    if (k === 'glass') return inWin ? paneSlot : pillarSlot(uc);
    if (k === 'door') return vc < g.winV[1] ? null : pillarSlot(uc); // open: stepCab builds what shows through
    if (k === 'opera') { const t = (uc - u0) / (u1 - u0); return t > 0.28 && t < 0.72 && vc > 0.4 && vc < 0.72 ? paneSlot : pillarSlot(uc); }
    return pillarSlot(uc);
  };
  // a walk-in's doorway stands upright: the windshield's rake is spent ahead of it, the tail's behind it
  const doorU = g.bands.find((x) => x.k === 'door')?.u;
  const sAt = (u: number, v: number) => doorU === undefined ? lerp(lerp(g.sA0, g.sC0, u), lerp(g.sA1, g.sC1, u), v)
    : lerp(g.sA0, g.sC0, u) + v * ((g.sA1 - g.sA0) * Math.max(0, 1 - u / doorU) + (g.sC1 - g.sC0) * Math.max(0, (u - 0.9) / 0.1));
  const inside: V3 = [0, m.beltY - 0.3, Z((g.sA0 + g.sC0) / 2)];
  for (const sx of [1, -1]) {
    paneSlot = sx > 0 ? 'glassR' : 'glassL';
    const rows = uList.map((u) => vList.map((v) => [sx * hwAt(v), yAt(v), Z(sAt(u, v))] as V3));
    b.grid(rows, (i, j) => sideCell((uList[i] + uList[i + 1]) / 2, (vList[j] + vList[j + 1]) / 2), { inside });
    // cars with a cabin: an inner skin on the opaque pillar panels (one-sided faces vanished from
    // inside, so the C-pillars and sail panels looked missing from the seats)
    if (lod === 0 && PASSENGER.has(m.cls)) {
      const inner = rows.map((r) => r.map((p) => [p[0] - sx * 0.012, p[1], p[2]] as V3));
      b.grid(inner, (i, j) => {
        const sl = sideCell((uList[i] + uList[i + 1]) / 2, (vList[j] + vList[j + 1]) / 2);
        return sl === paneSlot ? null : 'interior';
      }, { inside: [sx * 10, m.beltY, Z((g.sA0 + g.sC0) / 2)] });
    }
  }
  // windshield + backlight: columns across the width (xf -1..1)
  const nx = lod === 0 ? 10 : 4;
  const edge = ph ? [0.985, 0.93, 0.87] : [];
  const xfs: number[] = [];
  const fr = (g.wsFrame ?? 0.05) * (lod === 1 && PASSENGER.has(m.cls) ? 0.6 : 1);
  for (let i = 0; i <= nx; i++) xfs.push(-1 + (2 * i) / nx);
  xfs.push(-1 + fr, 1 - fr); for (const e of edge) xfs.push(e, -e); if (g.splitWindshield) xfs.push(-0.02, 0.02);
  const xList = [...new Set(xfs.map((x) => Math.round(x * 1e4) / 1e4))].sort((a, b2) => a - b2);
  const glassV = (v: number) => v > 0.05 && v < (g.signBand ? g.signBand[0] : 0.95);
  // rear door windows need edges of their own: on LOD1's few columns the rule below made the whole end one black pane
  const own = REAR_DOORS.has(m.cls), xBack = own ? [-1, -REAR_WIN.x1, -REAR_WIN.x0, 0, REAR_WIN.x0, REAR_WIN.x1, 1] : xList, vBack = own ? [0, REAR_WIN.v0, REAR_WIN.v1, 1] : vList;
  for (const end of ['front', 'back'] as const) {
    const vs2 = end === 'back' ? vBack : vList, xs2 = end === 'back' ? xBack : xList;
    const rows = vs2.map((v) => xs2.map((xf) => {
      const sEdge = end === 'front' ? lerp(g.sA0, g.sA1, v) : lerp(g.sC0, g.sC1, v);
      const bowS = (end === 'front' ? -1 : 1) * g.bow * (1 - xf * xf);
      return [xf * hwAt(v), yAt(v) + g.crown * crownF(xf) * v * v * v, Z(sEdge + bowS)] as V3;
    }));
    b.grid(rows, (i, j) => {
      const vc = (vs2[i] + vs2[i + 1]) / 2, xc = (xs2[j] + xs2[j + 1]) / 2;
      // the roll sign's band: dark under LOD0's lit decal; at LOD1 (instanced) the 'white' slot, drawn as the lamps' lit sign
      if (g.signBand && vc > g.signBand[0] && vc < g.signBand[1]) return lod === 1 && end === 'front' && m.cls === 'bus' ? 'white' : 'trim';
      const kind = end === 'front' ? 'glass' : g.backlight ?? 'glass';
      const pane: Slot = end === 'front' ? 'glassF' : 'glassB';
      const inFrame = Math.abs(xc) < 1 - fr && glassV(vc);
      // a split screen's centre post only between the panes (above the sign it showed as a black square)
      if (kind === 'glass') { if (g.splitWindshield && end === 'front' && Math.abs(xc) < 0.02 && glassV(vc)) return 'trim'; return inFrame ? pane : end === 'back' ? pillarSlot(1) : 'roof'; }
      if (kind === 'twoWindows' && own) return Math.abs(xc) > REAR_WIN.x0 && Math.abs(xc) < REAR_WIN.x1 && vc > REAR_WIN.v0 && vc < REAR_WIN.v1 ? pane : 'roof';
      if (kind === 'twoWindows') return Math.abs(xc) > 0.06 && Math.abs(xc) < 0.82 && vc > 0.3 && vc < 0.88 ? pane : 'roof';
      return pillarSlot(1);
    }, { inside });
  }
  // roof
  const nu = lod === 0 ? 8 : 3;
  const roofRows: V3[][] = [];
  for (let i = 0; i <= nu; i++) {
    const u = i / nu;
    roofRows.push(xList.map((xf) => {
      const s = lerp(g.sA1 - g.bow * (1 - xf * xf), g.sC1 + g.bow * (1 - xf * xf), u);
      return [xf * hwAt(1), g.roofY + g.crown * crownF(xf), Z(s)] as V3;
    }));
  }
  b.grid(roofRows, (i) => (vinyl === 'full' || (vinyl === 'landau' && i >= nu / 2) ? 'vinyl' : 'roof'), { inside });
  // window surrounds and belt moulding
  const frame = m.trim.windowFrame;
  if (frame && lod === 0) for (const sx of [1, -1]) {
    const P = (u: number, v: number): V3 => [sx * (hwAt(v) + 0.007), yAt(v), Z(lerp(lerp(g.sA0, g.sC0, u), lerp(g.sA1, g.sC1, u), v))];
    for (let i = 0; i < g.bands.length; i++) {
      const band = g.bands[i];
      if (band.k !== 'glass' && band.k !== 'opera') continue;
      let u0 = band.u, u1 = g.bands[i + 1]?.u ?? 1, v0 = g.winV[0], v1 = g.winV[1];
      if (band.k === 'opera') { const w = u1 - u0; u0 += w * 0.28; u1 -= w * 0.28; v0 = 0.4; v1 = 0.72; }
      const ring: V3[] = [];
      const n = 3;
      for (let k = 0; k <= n; k++) ring.push(P(lerp(u0, u1, k / n), v0));
      ring.push(P(u1, v1));
      for (let k = 1; k <= n; k++) ring.push(P(lerp(u1, u0, k / n), v1));
      ring.push(P(u0, v0));
      b.tubePath(frame, ring, 0.009, 3);
    }
    // belt moulding along the base of the glass
    const belt: V3[] = [];
    const u0 = stepRange(m) ? (stepRange(m)![1] - g.sA0) / (g.sC0 - g.sA0) : 0; // not across an open doorway
    for (let k = 0; k <= 4; k++) belt.push([sx * (hwAt(0) + 0.012), yAt(0) + 0.006, Z(lerp(g.sA0, g.sC0, lerp(u0, 1, k / 4)))]);
    b.tubePath(frame, belt, 0.011, 4);
  }
  if (g.drip && lod === 0) for (const sx of [1, -1]) {
    const path: V3[] = [];
    for (let k = 0; k <= 8; k++) { const u = k / 8; path.push([sx * (g.roofHalfW + 0.006), g.roofY - 0.004, Z(lerp(g.sA1, g.sC1, u))]); }
    b.sweep('chrome', sx > 0 ? path : path.reverse(), [[-0.006, -0.012], [0.008, -0.012], [0.008, 0.006], [-0.006, 0.006]]);
  }
}

// ======================================================================= cargo modules
/** Stake-side height above a flatbed deck (m). */
export const FLAT_STAKE = 0.55;
/** Height of a box body's rub rail above its floor: clear below the side lettering (fleet decal). */
export function boxRubRail(c: CargoSpec): number { const h = c.y1 - c.y0, w = (c.s1 - c.s0) * 0.8, dh = Math.min(w / 4, h * 0.6); return Math.max(0.2, h / 2 + 0.1 - dh / 2 - 0.08); }
/** The lower body of a walk-in box: side panels down to `low`, a flat-topped opening at the rear wheel, the tail closed. */
function boxSkirt(b: GeoBuilder, m: ModelSpec, c: CargoSpec, low: number, Z: (s: number) => number, lod: 0 | 1) {
  const sR = m.sF + m.wheelbase, R = m.wheelR, r = R + 0.085, top = c.y0 + 0.004, x = c.hw, lid = c.y0 - 0.012, n = lod === 0 ? 20 : 8;
  // the lower edge from the front corner to the tail, round the wheel
  const a0 = Math.asin(Math.max(-1, Math.min(1, (low - R) / r))), edge: [number, number][] = [[c.s0, low]];
  for (let k = 0; k <= n; k++) { const t = Math.PI - a0 - (Math.PI - 2 * a0) * (k / n); edge.push([sR + Math.cos(t) * r, Math.min(lid, R + Math.sin(t) * r)]); }
  edge.push([c.s1, low]);
  for (const sx of [1, -1]) {
    const line = (xx: number, y?: number) => edge.map(([s, e]) => [sx * xx, y ?? e, Z(s)] as V3);
    b.grid([line(x, top), line(x)], c.slot, { facing: [sx, 0, 0] });
    b.grid([line(x), line(x - 0.03)], c.slot, { facing: [0, -1, 0] }); // the folded edge
    // the wheel box: dark, so nothing is seen through the body
    const arch = edge.slice(1, -1), rim = (xx: number) => arch.map(([s, e]) => [sx * xx, e, Z(s)] as V3);
    b.grid([rim(x - 0.03), rim(x - 0.42)], 'under', { facing: [0, -1, 0] });
    b.grid([rim(x - 0.42), arch.map(([s]) => [sx * (x - 0.42), low - 0.1, Z(s)] as V3)], 'under', { facing: [sx, 0, 0] });
    for (const [s0, s1] of [[c.s0, edge[1][0]], [edge[edge.length - 2][0], c.s1]]) if (s1 - s0 > 0.15) b.box('trim', sx * (x + 0.004), low + 0.02, Z((s0 + s1) / 2), 0.016, 0.03, s1 - s0 - 0.02); // rub strip
  }
  for (const [s, f] of [[c.s0, -1], [c.s1, 1]] as const) b.grid([[[-x, top, Z(s)], [x, top, Z(s)]], [[-x, low, Z(s)], [x, low, Z(s)]]], c.slot, { facing: [0, 0, f] });
}

function cargo(b: GeoBuilder, c: CargoSpec, Z: (s: number) => number, lod: 0 | 1, rollUp = false) {
  if (c.kind === 'ladder') {
    // two rails with rungs, rising from y0 at s1 (base) to y1 at s0 (tip)
    const len = c.s1 - c.s0, rise = c.y1 - c.y0, ang = Math.atan2(rise, len);
    const mid = (c.y0 + c.y1) / 2, zc = Z((c.s0 + c.s1) / 2);
    for (const sx of [-1, 1]) b.box(c.slot, sx * c.hw, mid, zc, 0.07, 0.16, Math.hypot(len, rise), 0, ang);
    const n = lod === 0 ? Math.floor(len / 0.35) : Math.floor(len / 1.2);
    for (let i = 1; i < n; i++) { const t = i / n; b.box(c.slot, 0, lerp(c.y1, c.y0, t), Z(lerp(c.s0, c.s1, t)), c.hw * 2, 0.035, 0.035); }
    return;
  }
  if (c.kind === 'turntable') {
    b.add(c.slot, new THREE.CylinderGeometry(c.hw, c.hw * 1.05, c.y1 - c.y0, lod === 0 ? 16 : 8), new THREE.Matrix4().makeTranslation(0, (c.y0 + c.y1) / 2, Z((c.s0 + c.s1) / 2)));
    return;
  }
  if (c.kind === 'tank') {
    // gasoline tank: an elliptical barrel with domed heads, a catwalk and rail on top, a rear ladder and hose box
    const ry = (c.y1 - c.y0) / 2, yc = (c.y0 + c.y1) / 2, n = lod === 0 ? 24 : 10;
    const ring = (s: number, k: number): V3[] => { const o: V3[] = []; for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2; o.push([Math.cos(a) * c.hw * k, yc + Math.sin(a) * ry * k, Z(s)]); } return o; };
    const rows: V3[][] = [];
    const dome = lod === 0 ? [0.55, 0.82, 0.95, 1] : [0.7, 1];
    dome.forEach((k, i) => rows.push(ring(c.s0 + 0.28 * (i / (dome.length - 1)), k)));
    [...dome].reverse().forEach((k, i) => rows.push(ring(c.s1 - 0.28 * (1 - i / (dome.length - 1)), k)));
    b.grid(rows, c.slot, { closeJ: true, inside: [0, yc, Z((c.s0 + c.s1) / 2)] });
    b.cap(rows[0], c.slot, [0, 0, -1]); b.cap(rows[rows.length - 1], c.slot, [0, 0, 1]);
    if (c.band) for (const sx of [-1, 1]) b.box(c.band[2], sx * (c.hw + 0.004), yc - ry * 0.55, Z((c.s0 + c.s1) / 2), 0.012, 0.12, c.s1 - c.s0 - 0.5);
    b.box('trim', 0, c.y1 + 0.03, Z((c.s0 + c.s1) / 2), 0.5, 0.04, c.s1 - c.s0 - 0.6); // catwalk
    if (lod === 0) {
      for (let k = 0; k < 4; k++) b.add('chrome', new THREE.CylinderGeometry(0.16, 0.16, 0.06, 12), new THREE.Matrix4().makeTranslation(0, c.y1 + 0.06, Z(lerp(c.s0 + 0.7, c.s1 - 0.7, k / 3)))); // manhole lids
      for (const sx of [-1, 1]) b.box('chrome', sx * 0.3, c.y1 + 0.28, Z((c.s0 + c.s1) / 2), 0.03, 0.03, c.s1 - c.s0 - 0.8); // rails
      for (let k = 0; k < 5; k++) b.box('chrome', 0.5, c.y0 + 0.2 + k * 0.32, Z(c.s1) + 0.06, 0.4, 0.03, 0.03); // rear ladder rungs
      for (const sx of [-1, 1]) b.box('trim', sx * (c.hw - 0.15), c.y0 - 0.2, Z(lerp(c.s0, c.s1, 0.55)), 0.4, 0.35, 1.6); // hose boxes
    }
    // saddle cradles down to the frame
    for (const s of [c.s0 + 0.6, (c.s0 + c.s1) / 2, c.s1 - 0.6]) b.box('trim', 0, c.y0 + 0.05, Z(s), c.hw * 1.4, 0.18, 0.18);
    return;
  }
  if (c.kind === 'flatbed') {
    const zc = Z((c.s0 + c.s1) / 2), len = c.s1 - c.s0, hw = c.hw;
    b.box(c.slot, 0, (c.y0 + c.y1) / 2 - 0.02, zc, hw * 2, c.y1 - c.y0 - 0.04, len); // steel frame
    // planks (alternate tones read as separate boards), crossmember ends, rub rails
    const nPl = lod === 0 ? 9 : 1;
    for (let i = 0; i < nPl; i++) b.box(i % 2 ? 'wood' : 'interior', -hw + (hw * 2 * (i + 0.5)) / nPl, c.y1 - 0.02, zc, (hw * 2) / nPl - 0.008, 0.04, len - 0.04);
    for (const sx of [-1, 1]) b.box('trim', sx * (hw + 0.01), c.y1 - 0.06, zc, 0.03, 0.08, len);
    // stake sides: posts in pockets, two boards each side
    const nPost = lod === 0 ? 5 : 3;
    for (const sx of [-1, 1]) {
      for (let k = 0; k < nPost; k++) b.box('trim', sx * (hw - 0.03), c.y1 + FLAT_STAKE / 2 - 0.05, Z(lerp(c.s0 + 0.15, c.s1 - 0.15, k / (nPost - 1))), 0.05, FLAT_STAKE + 0.1, 0.06);
      for (const y of [0.2, 0.42]) b.box('wood', sx * (hw - 0.005), c.y1 + y, zc, 0.03, 0.14, len - 0.1);
    }
    // headboard (cab guard) of steel slats
    for (let k = 0; k < (lod === 0 ? 5 : 2); k++) b.box('trim', 0, c.y1 + 0.12 + k * 0.22, Z(c.s0 + 0.04), hw * 2, 0.12, 0.05);
    for (const sx of [-1, 1]) b.box('trim', sx * (hw - 0.04), c.y1 + 0.55, Z(c.s0 + 0.04), 0.07, 1.1, 0.07);
    // tailgate (low, hinged at the deck) with chains
    b.box('wood', 0, c.y1 + 0.17, Z(c.s1) - 0.02, hw * 2 - 0.12, 0.3, 0.04);
    if (lod === 0) for (const sx of [-1, 1]) b.tubePath('chrome', [[sx * (hw - 0.06), c.y1 + 0.3, Z(c.s1) - 0.03], [sx * (hw - 0.05), c.y1 + 0.22, Z(c.s1) - 0.08], [sx * (hw - 0.04), c.y1 + 0.32, Z(c.s1 - 0.25)]], 0.008, 4);
    return;
  }
  if (c.band) for (const sx of [-1, 1]) b.box(c.band[2], sx * (c.hw + 0.006), (c.band[0] + c.band[1]) / 2, Z((c.s0 + c.s1) / 2), 0.012, c.band[1] - c.band[0], c.s1 - c.s0 - 0.02);
  const r = 0.06;
  // rounded-corner rectangular section lofted along s
  const sec = (s: number, y0: number, y1: number, hw: number): V3[] => {
    const pts: [number, number][] = [[hw, y0], [hw, y1 - r], [hw - r * 0.3, y1 - r * 0.3], [hw - r, y1], [-hw + r, y1], [-hw + r * 0.3, y1 - r * 0.3], [-hw, y1 - r], [-hw, y0]];
    return pts.map(([x, y]) => [x, y, Z(s)]);
  };
  const rows: V3[][] = [];
  if (c.kind === 'box') {
    rows.push(sec(c.s0, c.y0, c.y1, c.hw), sec(c.s1, c.y0, c.y1, c.hw));
  } else {
    // packer: body, then a rear hopper that rises and drops its sill to the loading lip
    const hs = c.s1 - 1.4;
    const n = lod === 0 ? 6 : 2;
    rows.push(sec(c.s0, c.y0, c.y1 - 0.15, c.hw * 0.97));
    rows.push(sec(c.s0 + 0.25, c.y0, c.y1, c.hw));
    rows.push(sec(hs, c.y0, c.y1, c.hw));
    for (let i = 1; i <= n; i++) {
      const t = i / n;
      rows.push(sec(lerp(hs, c.s1, t), lerp(c.y0, c.y0 - 0.35, smooth(0.2, 1, t)), lerp(c.y1, c.y1 + 0.15, Math.sin(t * Math.PI * 0.6)) - (t > 0.85 ? (t - 0.85) * 2.5 : 0), c.hw * 1.01));
    }
  }
  const inside: V3 = [0, (c.y0 + c.y1) / 2, Z((c.s0 + c.s1) / 2)];
  // separate grids per face run so corners shade crisp (side | rounded top | side | bottom)
  const run = (j0: number, j1: number, slot: Slot) => b.grid(rows.map((r) => { const o: V3[] = []; for (let j = j0; j <= j1; j++) o.push(r[j % r.length]); return o; }), slot, { inside });
  run(0, 1, c.slot); run(1, 6, c.slot); run(6, 7, c.slot); run(7, 8, 'under');
  b.cap(rows[0], c.slot, [0, 0, -1]);
  if (c.kind === 'packer') packerRear(b, c, Z, rows[rows.length - 1], lod); else b.cap(rows[rows.length - 1], c.slot, [0, 0, 1]);
  const ribs = lod === 0 ? c.ribs ?? 0 : 0;
  for (let i = 1; i < ribs; i++) {
    const s = lerp(c.s0 + 0.1, c.kind === 'packer' ? c.s1 - 1.5 : c.s1 - 0.1, i / ribs);
    // ~4.5 cm standoff, 5 cm face: in the body's colour family (painted aluminium), subtle vertical lines, not bars
    for (const sx of [-1, 1]) b.box(c.ribSlot ?? c.slot, sx * (c.hw + 0.022), (c.y0 + c.y1) / 2, Z(s), 0.045, c.y1 - c.y0 - 0.04, 0.05);
  }
  if (c.kind === 'box' && lod === 0 && c.y1 - c.y0 > 1.6) {
    // a van body's build (oversight: the promoted box read as a plain box): a bottom rail, a rub rail at mid
    // height and a top rail on each side, roof-edge marker lamps (amber along the sides, red ID lamps at the rear),
    // rear corner posts with door hinges and a grab handle
    const len = c.s1 - c.s0, zc = Z((c.s0 + c.s1) / 2), h = c.y1 - c.y0;
    const RUB = boxRubRail(c);
    for (const sx of [-1, 1]) {
      // aluminium extrusions (chrome slot reads as bright metal); the rub rail sits under the lettering
      b.box('chrome', sx * (c.hw + 0.03), c.y0 + 0.07, zc, 0.06, 0.14, len - 0.02);
      b.box('chrome', sx * (c.hw + 0.034), c.y0 + RUB, zc, 0.05, 0.07, len - 0.1);
      b.box('chrome', sx * (c.hw + 0.02), c.y1 - 0.05, zc, 0.04, 0.1, len - 0.02);
      for (const t of [0.04, 0.5, 0.96]) b.box('indicator', sx * (c.hw + 0.035), c.y1 - 0.16, Z(lerp(c.s0, c.s1, t)), 0.03, 0.05, 0.1);
      b.box('trim', sx * (c.hw - 0.05), (c.y0 + c.y1) / 2, Z(c.s1) + 0.035, 0.1, h, 0.07); // corner post
      if (!rollUp) for (const t of [0.12, 0.38, 0.62, 0.88]) b.box('chrome', sx * (c.hw - 0.12), lerp(c.y0, c.y1, t), Z(c.s1) + 0.05, 0.1, 0.07, 0.03); // hinges
      b.box('taillamp', sx * (c.hw - 0.05), c.y1 - 0.12, Z(c.s1) + 0.075, 0.07, 0.06, 0.02); // rear corner markers
    }
    for (const x of [-0.18, 0, 0.18]) b.box('taillamp', x, c.y1 - 0.1, Z(c.s1) + 0.04, 0.1, 0.05, 0.02); // ID lamps
    b.box('trim', 0, c.y1 - 0.04, Z(c.s1) + 0.035, c.hw * 2, 0.08, 0.06); // rear header
    b.box('chrome', c.hw - 0.2, c.y0 + 0.65, Z(c.s1) + 0.06, 0.03, 0.5, 0.03); // grab handle
    // lock hasp on the door's latch side: a staple plate, the hinged hasp over it and a padlock body
    b.box('chrome', 0.16, c.y0 + 0.34, Z(c.s1) + 0.03, 0.07, 0.12, 0.012);
    b.box('chrome', 0.16, c.y0 + 0.38, Z(c.s1) + 0.038, 0.035, 0.1, 0.01);
    b.box('trim', 0.16, c.y0 + 0.27, Z(c.s1) + 0.045, 0.045, 0.055, 0.022);
    // tow eyes under the rear sill, each in the dark recess of the frame end
    for (const sx of [-1, 1]) {
      b.box('under', sx * 0.45, c.y0 - 0.2, Z(c.s1) - 0.03, 0.26, 0.22, 0.02);
      b.add('trim', new THREE.TorusGeometry(0.045, 0.014, 6, 12), new THREE.Matrix4().makeTranslation(sx * 0.45, c.y0 - 0.22, Z(c.s1) - 0.005));
    }
  }
  if (c.kind === 'box') { // rear door seam + hinges + latch bar (a roll-up door has none)
    if (!rollUp) b.box('trim', 0, (c.y0 + c.y1) / 2, Z(c.s1) + 0.012, 0.02, c.y1 - c.y0 - 0.08, 0.02);
    if (!rollUp) for (const sx of [-1, 1]) b.box('chrome', sx * 0.25, (c.y0 + c.y1) / 2, Z(c.s1) + 0.02, 0.03, c.y1 - c.y0 - 0.25, 0.03);
    b.box('trim', 0, c.y0 + 0.05, Z(c.s1) + 0.05, c.hw * 2, 0.1, 0.12);
  } else {
    // hopper lip, the cylinders that drive the packer blade, and a flat board over the ribs for the lettering
    b.box('trim', 0, c.y0 - 0.32, Z(c.s1) - 0.05, c.hw * 2, 0.12, 0.2);
    const n = lod === 0 ? 10 : 5;
    for (const sx of [-1, 1]) {
      const x = sx * (c.hw + 0.075), a: V3 = [x, c.y1 - 0.2, Z(c.s1 - 1.25)], e: V3 = [x, c.y0 + 0.1, Z(c.s1 - 0.62)], m2: V3 = [x, lerp(a[1], e[1], 0.62), lerp(a[2], e[2], 0.62)];
      b.tubePath('trim', [a, m2], 0.055, n); b.tubePath('chrome', [m2, e], 0.03, n);
      for (const p of [a, e]) b.box('trim', x - sx * 0.03, p[1], p[2], 0.1, 0.14, 0.14);
      b.box(c.slot, sx * (c.hw + 0.03), (c.y0 + c.y1) / 2, Z((c.s0 + c.s1) / 2 - 0.6), 0.05, 0.62, (c.s1 - c.s0) * 0.62);
    }
  }
}

/**
 * The back of a rear loader: a loading sill, the open hopper (about 1.5 cubic yards, the least a 20-yard body carries by the
 * federal specification) with the packer blade behind it, the riding steps and their grab rails. No photograph in the repo yet.
 */
function packerRear(b: GeoBuilder, c: CargoSpec, Z: (s: number) => number, end: V3[], lod: 0 | 1) {
  const ys = end.map((p) => p[1]), yb = Math.min(...ys), yt = Math.max(...ys), z = Z(c.s1), hw = c.hw * 1.01, jamb = 0.13;
  const y0 = yb + 0.42, y1 = Math.min(y0 + 1.15, yt - 0.35), ix = hw - jamb;
  b.box(c.slot, 0, (y1 + yt) / 2, z - 0.02, hw * 2, yt - y1, 0.04);                       // tailgate above the opening
  b.box(c.slot, 0, (yb + y0) / 2, z - 0.02, hw * 2, y0 - yb, 0.04);                       // and below it, where the lamps sit
  b.box('trim', 0, y0, z + 0.005, hw * 2, 0.07, 0.12);                                    // worn loading sill
  b.box('trim', 0, y1, z - 0.02, ix * 2, 0.06, 0.08);
  for (const sx of [-1, 1]) {
    b.box(c.slot, sx * (hw - jamb / 2), (y0 + y1) / 2, z - 0.02, jamb, y1 - y0, 0.04);
    b.box('trim', sx * (ix + 0.01), (y0 + y1) / 2, z - 0.5, 0.02, y1 - y0 + 0.3, 1.0);    // hopper sides
  }
  // tray: down from the sill, round, and up to the blade
  const tray: [number, number][] = [[0, y0], [-0.12, y0 - 0.16], [-0.38, y0 - 0.27], [-0.66, y0 - 0.2], [-0.88, y0 + 0.02], [-0.96, y0 + 0.22]];
  b.grid(tray.map(([dz, y]) => [[-ix, y, z + dz] as V3, [ix, y, z + dz] as V3]), 'trim', { inside: [0, y0 - 2, z - 0.45], facing: [0, 1, 0.2] });
  // blade: a plate leaning over the tray, two stiffeners and a hard edge
  const blade = Math.atan2(0.42, y1 - y0 - 0.1), by = (y0 + 0.16 + y1 + 0.06) / 2, bz = z - 0.72, bl = Math.hypot(0.42, y1 - y0 - 0.1);
  b.box(c.slot, 0, by, bz, ix * 2 - 0.04, bl, 0.04, 0, blade);
  b.box('chrome', 0, y0 + 0.17, z - 0.9, ix * 2 - 0.04, 0.07, 0.05, 0, blade);
  if (lod === 1) return;
  for (const x of [-0.62, 0, 0.62]) b.box(c.slot, x, by, bz + 0.045, 0.06, bl - 0.12, 0.06, 0, blade);
  for (const y of [lerp(y1, yt, 0.35), lerp(y1, yt, 0.75)]) b.box(c.slot, 0, y, z + 0.02, hw * 2 - 0.1, 0.07, 0.05);
  // what is in it: a few tied bags against the sill
  for (const [x, dz, r, k] of [[-0.6, -0.3, 0.27, 0.8], [-0.12, -0.42, 0.31, 0.72], [0.42, -0.34, 0.28, 0.85], [0.74, -0.56, 0.24, 0.9]] as const) {
    const bag = new THREE.IcosahedronGeometry(r, 3), bp = bag.getAttribute('position');
    for (let i = 0; i < bp.count; i++) { // lumps from what is inside, gathers up to the knot
      const X = bp.getX(i) / r, Y = bp.getY(i) / r, W = bp.getZ(i) / r, f2 = 1 + 0.09 * Math.sin(X * 5 + x * 9) * Math.sin(W * 4.3 + 1) + 0.05 * Math.sin(Y * 7 + X * 3) + (Y > 0.2 ? 0.05 * Y * Math.cos(Math.atan2(W, X) * 9) : 0);
      bp.setXYZ(i, bp.getX(i) * f2, bp.getY(i) * f2, bp.getZ(i) * f2);
    }
    bag.computeVertexNormals();
    b.add('rubber', bag.scale(1, k, 0.9), new THREE.Matrix4().makeTranslation(x, y0 - 0.2 + r * k, z + dz));
    b.add('rubber', new THREE.ConeGeometry(0.05, 0.12, 7), new THREE.Matrix4().makeTranslation(x, y0 - 0.17 + r * k * 2, z + dz));
  }
  for (const sx of [-1, 1]) {
    // riding step on two hangers, and the rail to hold
    const x = sx * (hw - 0.24), sy = Math.max(0.42, yb - 0.38);
    b.box('satin', x, sy, z + 0.12, 0.44, 0.035, 0.3);
    for (const d of [-0.2, 0.2]) b.box('trim', x + d, (sy + yb) / 2, z + 0.0, 0.03, yb - sy, 0.04);
    const g = sx * (hw - jamb / 2);
    b.tubePath('chrome', [[g, y0 + 0.12, z], [g, y0 + 0.14, z + 0.09], [g, y1 + 0.2, z + 0.09], [g, y1 + 0.22, z]], 0.015, 6);
  }
}

// ======================================================================= bumpers
function bumper(b: GeoBuilder, bp: NonNullable<ModelSpec['rearBumper']>, end: 'front' | 'rear', m: ModelSpec, Z: (s: number) => number, halfW: (s: number) => number, lod: 0 | 1, over?: { s: number; hw: number }, photo = false) {
  const L = m.L;
  const sEdge = end === 'front' ? 0 : over ? over.s : L;
  const dir = end === 'front' ? -1 : 1; // outward along s
  const hw = over ? over.hw - 0.02 : halfW(sEdge === 0 ? 0.05 : L - 0.05) + 0.015;
  const d = bp.depth;
  const wrapS = bp.wrap;
  const h = bp.h;
  const slot: Slot = bp.kind === 'chrome' || bp.kind === '5mph' ? 'chrome' : bp.kind === 'painted' ? 'trim' : 'rubber';
  if (lod === 1) {
    const pts: [number, number][] = [];
    const side = (ds: number) => (over ? hw : Math.max(hw, halfW(end === 'front' ? ds : L - ds) + 0.01)); // clear of the fender it wraps
    const half: [number, number][] = [[-side(wrapS), wrapS], [-hw + 0.005, 0], [-hw + 0.12, -d * 0.85], [0, -d]];
    for (const p of half) pts.push(p);
    for (const p of half.slice(0, -1).reverse()) pts.push([-p[0], p[1]]);
    const path: V3[] = pts.map(([x, ds]) => [end === 'front' ? x : -x, bp.y, Z(end === 'front' ? sEdge + ds : sEdge - ds)]);
    b.sweep(slot, path, [[0, 0], [0.03, 0.02], [0.03, h - 0.02], [0, h], [-0.06, h], [-0.06, 0]]);
    // a passenger car's face at 5-20 m: the over-riders with their rubber, and the plate (blank: too small to read)
    if (PASSENGER.has(m.cls)) {
      const fz = Z(sEdge) + dir * (d + 0.03);
      if (slot === 'chrome') for (const sx of [-1, 1]) {
        b.box('chrome', sx * hw * 0.42, bp.y + h * 0.55, fz + dir * 0.02, 0.065, h * 1.3, 0.05);
        b.box('rubber', sx * hw * 0.42, bp.y + h * 0.55, fz + dir * 0.048, 0.036, h * 1.05, 0.012);
      }
      const p = plateMounts(m, Z, null).find((q) => q.normal[2] * dir > 0);
      if (p) b.box('indicator', p.pos[0], p.pos[1], p.pos[2], 0.3, 0.15, 0.012);
    }
    return;
  }
  // LOD0: a rolled section swept along a smooth plan (straight along the side, an elliptical corner,
  // the face across), its ends rounded off rather than cut flat
  const ax = Math.min(0.28, hw * 0.3), sideS = wrapS * 0.35, by = sideS + d;
  const half: { x: number; ds: number; sc: number }[] = [];
  const tipR = 0.022;
  for (const th of [80, 55, 28]) { const t = (th * Math.PI) / 180; half.push({ x: -hw + 0.01 + tipR * 0.3 * Math.sin(t), ds: wrapS + tipR * Math.sin(t), sc: Math.cos(t) }); }
  half.push({ x: -hw + 0.01, ds: wrapS, sc: 1 });
  half.push({ x: -hw + 0.02, ds: lerp(wrapS, sideS, 0.5), sc: 1 });
  for (let k = 0; k <= 8; k++) { const t = (k / 8) * Math.PI / 2; half.push({ x: -hw + 0.03 + ax * (1 - Math.cos(t)), ds: sideS - by * Math.sin(t), sc: 1 }); }
  const x0 = -hw + 0.03 + ax;
  for (let k = 1; k <= 4; k++) { const x = lerp(x0, 0, k / 4); half.push({ x, ds: -d - 0.012 * (1 - (x / x0) ** 2), sc: 1 }); }
  const all = [...half, ...half.slice(0, -1).reverse().map((p) => ({ ...p, x: -p.x }))];
  if (photo) {
    // the wrap runs along the fender 2 cm clear of it, following the body's plan (it sank into the sheet metal behind the corner)
    for (const p of all) if (p.ds > 0) p.x = Math.sign(p.x) * Math.max(Math.abs(p.x), halfW(end === 'front' ? p.ds : L - p.ds) * 0.985 + 0.012);
  }
  const path: V3[] = all.map((p) => [end === 'front' ? p.x : -p.x, bp.y, Z(end === 'front' ? sEdge + p.ds : sEdge - p.ds)]);
  // section [outward, up]: a full face bowed 1.4 cm, rolled lips top and bottom curling back
  const prof: [number, number][] = [];
  const back = bp.kind === '5mph' ? -0.08 : -0.05, lip = 0.014;
  const bow = bp.kind === 'chrome' ? 0.014 : bp.kind === '5mph' ? 0.02 : 0.008;
  prof.push([back, h * 0.08]);
  for (let k = 0; k <= 3; k++) { const t = (k / 3) * Math.PI / 2; prof.push([0.018 - lip * Math.cos(t), lip - lip * Math.sin(t)]); }
  for (let k = 1; k <= 5; k++) { const u = k / 6; prof.push([0.018 + lip * 0.3 + bow * Math.sin(Math.PI * u), lerp(lip, h - lip, u)]); }
  for (let k = 0; k <= 3; k++) { const t = (k / 3) * Math.PI / 2; prof.push([0.018 - lip * Math.sin(t) + lip * 0.3 * Math.cos(t), h - lip + lip * Math.sin(t)]); }
  prof.push([back, h * 0.94]);
  if (photo) prof.splice(0, prof.length, ...bumperProfile(h));
  const pc: [number, number] = [-0.01, h * 0.5];
  const rows: V3[][] = path.map((pt, i) => {
    const a = path[Math.max(0, i - 1)], c = path[Math.min(path.length - 1, i + 1)];
    let tx = c[0] - a[0], tz = c[2] - a[2];
    const tl = Math.hypot(tx, tz) || 1; tx /= tl; tz /= tl;
    const nx = tz, nz = -tx;
    const sc = all[i].sc;
    return prof.map(([o, u]) => { const oo = pc[0] + (o - pc[0]) * sc, uu = pc[1] + (u - pc[1]) * Math.max(sc, 0.25); return [pt[0] + nx * oo, pt[1] + uu, pt[2] + nz * oo] as V3; });
  });
  b.grid(rows, slot, { closeJ: true, inside: [0, bp.y + h / 2, Z(sEdge) - dir * 0.5] });
  for (const i of [0, rows.length - 1]) b.cap(rows[i], slot, [0, 0, 0].map((_, k) => rows[i][0][k] - rows[i === 0 ? 1 : rows.length - 2][0][k]) as V3);
  const faceZ = Z(sEdge) + dir * (d + 0.012);
  if (photo) {
    // chrome over-riders with a rubber face, standing on the bar; a rubber strip along the ridge
    b.sweep('rubber', path.slice(5, -5), [[0.046, h * 0.44], [0.058, h * 0.455], [0.06, h * 0.5], [0.058, h * 0.545], [0.046, h * 0.56]]);
    for (const sx of [-1, 1]) {
      const gx = sx * hw * 0.4;
      b.rbox('chrome', gx, bp.y + h * 0.6, faceZ + dir * 0.034, 0.075, h * 1.34, 0.075, 0.024);
      b.rbox('rubber', gx, bp.y + h * 0.6, faceZ + dir * 0.073, 0.04, h * 1.08, 0.014, 0.006);
    }
  } else if (bp.kind === '5mph') {
    const mid = path.slice(4, -4);
    b.sweep('rubber', mid, [[0.03 + bow, h * 0.38], [0.048 + bow, h * 0.42], [0.048 + bow, h * 0.58], [0.03 + bow, h * 0.62]]);
    // impact guards: rubber-faced uprights
    for (const sx of [-1, 1]) b.rbox('rubber', sx * hw * 0.42, bp.y + h * 0.5, faceZ + dir * 0.035, 0.085, h * 1.08, 0.06, 0.018);
  } else if (bp.kind === 'chrome' && PASSENGER.has(m.cls)) {
    // bumper guards (overriders): chrome uprights with a black rubber face strip
    for (const sx of [-1, 1]) {
      const gx = sx * hw * 0.42;
      b.rbox('chrome', gx, bp.y + h * 0.55, faceZ + dir * 0.02, 0.065, h * 1.3, 0.05, 0.02);
      b.rbox('rubber', gx, bp.y + h * 0.55, faceZ + dir * 0.046, 0.03, h * 1.05, 0.012, 0.005);
    }
  }
  // brackets (dark) back to the body
  for (const sx of [-1, 1]) b.box('under', sx * hw * 0.5, bp.y + h * 0.4, Z(sEdge) + dir * d * 0.5, 0.08, h * 0.5, d);
}

// ======================================================================= wheels
function wheel(m: ModelSpec, o: GenOptions, side: 1 | -1): THREE.BufferGeometry {
  const b = new GeoBuilder();
  const R = m.wheelR, w = m.tireW;
  const segs = o.lean ? 32 : o.hero ? ((o.heroSub ?? 1) > 1 ? 64 : 48) : o.lod === 0 ? (o.wheelStyle === 'truck' ? 32 : 18) : 16; // (a truck's wheel stands at eye level: 18 sides showed)
  if (o.hero) return heroWheel(b, m, o, side, segs);
  const rim = R * rimRatio(m.cls);
  const mir = side < 0;
  const tire: [number, number][] = o.lod === 0
    ? [[rim * 0.98, -w / 2], [R - 0.035, -w / 2 - 0.005], [R - 0.008, -w / 2 + 0.02], [R, -w / 4], [R, w / 4], [R - 0.008, w / 2 - 0.02], [R - 0.035, w / 2 + 0.005], [rim * 0.98, w / 2]]
    : [[rim, -w / 2], [R - 0.03, -w / 2], [R, 0], [R - 0.03, w / 2], [rim, w / 2]];
  b.latheX('rubber', tire, segs, [0, 0, 0], mir);
  // inboard back of the wheel, so far-side wheels seen under the body never look hollow
  if (m.sillY > 0.4) b.latheX('under', [[rim * 0.99, -w / 2 + 0.004], [0.001, -w / 2 + 0.004]], segs, [0, 0, 0], mir, w);
  const style = o.wheelStyle;
  if (o.lod === 1) { // shallow disc in the cover colour, plus the whitewall: LOD1 must read like LOD0 at 40 m
    // the same bright and dark parts as LOD0's style: a dark gap at the rim, the dish, then the cover or cap
    const cap = style === 'hubcap' ? 0.72 : style === 'dogdish' ? 0.5 : style === 'fullcover' || style === 'wire' || style === 'mag' || m.cls === 'bus' ? 0.88 : 0;
    b.latheX(cap > 0.8 ? 'under' : cap ? 'trim' : 'white', [[rim, w / 2 - 0.004], [rim * cap || 0.001, w / 2 + 0.008]], segs, [0, 0, 0], mir, -w);
    if (cap) b.latheX('chrome', [[rim * cap, w / 2 + 0.008], [rim * cap * 0.68, w / 2 + 0.028]], segs, [0, 0, 0], mir, -w);
    if (cap) b.latheX('trim', [[rim * cap * 0.68, w / 2 + 0.028], [rim * cap * 0.5, w / 2 + 0.018]], segs, [0, 0, 0], mir, -w); // the cover's recessed ring
    if (cap) b.latheX('chrome', [[rim * cap * 0.5, w / 2 + 0.018], [0.001, w / 2 + 0.045]], segs, [0, 0, 0], mir, -w);
    if (o.whitewall) b.latheX('white', [[rim + 0.012, w / 2 + 0.004], [R - 0.04, w / 2 + 0.004]], segs, [0, 0, 0], mir, -w);
    return b.build();
  }
  const face = w / 2;
  // period wide whitewall band, slightly proud of the black sidewall
  if (o.whitewall) b.latheX('white', [[rim + 0.018, face + 0.006], [R - 0.045, face + 0.008], [R - 0.04, face + 0.004]], segs, [0, 0, 0], mir, -w);
  if (style === 'fullcover' || style === 'wire') {
    // full wheel cover: rolled outer lip, a recessed concentric groove, a domed centre cap
    b.latheX('chrome', [[rim, face - 0.005], [rim * 0.9, face + 0.018], [rim * 0.72, face + 0.01], [rim * 0.6, face + 0.028], [rim * 0.3, face + 0.03], [rim * 0.22, face + 0.05], [0.001, face + 0.056]], segs, [0, 0, 0], mir, -w);
  } else if (style === 'mag') {
    magFace(b, rim, face, segs, mir, w, false);
  } else if (style === 'hubcap' || style === 'dogdish') {
    b.latheX('trim', [[rim, face - 0.005], [rim * 0.9, face + 0.004], [rim * 0.55, face + 0.012], [0.001, face + 0.012]], segs, [0, 0, 0], mir, -w);
    const cr = style === 'dogdish' ? rim * 0.5 : rim * 0.72;
    b.latheX('chrome', [[cr, face + 0.012], [cr * 0.8, face + 0.03], [cr * 0.3, face + 0.04], [0.001, face + 0.041]], segs, [0, 0, 0], mir, -w);
  } else { // truck steel: deep dish with a hub (a coach's is bright steel)
    if (m.cls === 'bus') b.latheX('chrome', [[rim, face - 0.01], [rim * 0.85, face - 0.04], [rim * 0.5, face - 0.05], [rim * 0.35, face - 0.02], [rim * 0.2, face + 0.03], [0.001, face + 0.04]], segs, [0, 0, 0], mir, -w);
    else truckDish(b, rim, face, segs, mir, w);
    if (m.cls !== 'bus') { // (oversight: bare truck wheels) six hand holes in the dish, eight lug nuts round the hub, a bright hub cap
      const X = (x: number) => (mir ? -x : x);
      for (let k = 0; k < 6; k++) {
        const t = (k / 6) * Math.PI * 2 + Math.PI / 6, rr = rim * 0.66;
        const hole = new THREE.CylinderGeometry(rim * 0.08, rim * 0.08, 0.006, 12).rotateZ(Math.PI / 2);
        hole.scale(1, 1.45, 1); hole.rotateX(t);
        b.add('under', hole, new THREE.Matrix4().makeTranslation(X(face - 0.042), Math.cos(t) * rr, Math.sin(t) * rr));
      }
      for (let k = 0; k < 8; k++) {
        const t = (k / 8) * Math.PI * 2, rr = rim * 0.28;
        b.add('chrome', new THREE.CylinderGeometry(0.013, 0.015, 0.03, 6).rotateZ(Math.PI / 2), new THREE.Matrix4().makeTranslation(X(face + 0.012), Math.cos(t) * rr, Math.sin(t) * rr));
      }
      b.latheX('chrome', [[rim * 0.16, face + 0.034], [rim * 0.12, face + 0.05], [0.001, face + 0.054]], 16, [0, 0, 0], mir, -w);
    }
  }
  return b.build();
}

/**
 * Hero wheel: 48 segments; the tyre is real geometry. Crown: two circumferential grooves and
 * 24 staggered transverse blocks per shoulder (period bias-ply rib pattern). Shoulders rounded, sidewall with
 * a moulded bead ring and a raised lettering band (blank: no real tyre brands).
 */
function heroWheel(b: GeoBuilder, m: ModelSpec, o: GenOptions, side: 1 | -1, segs: number): THREE.BufferGeometry {
  const R = m.wheelR, w = m.tireW, mir = side < 0;
  const rim = R * rimRatio(m.cls);
  const face = w / 2;
  // profile across the tyre [radius, x]: bead, sidewall (lettering band), shoulder, crown with grooves
  const xs = (t: number) => -w / 2 + t * w;
  const prof: { r: number; x: number; crown: number }[] = [];
  const P = (r: number, x: number, crown = 0) => prof.push({ r, x, crown });
  P(rim * 0.985, -w / 2 + 0.004); P(rim + 0.012, -w / 2 - 0.004); P(rim + 0.03, -w / 2 - 0.008);
  P(lerp(rim, R, 0.45), -w / 2 - 0.012); P(lerp(rim, R, 0.56), -w / 2 - 0.016); P(lerp(rim, R, 0.67), -w / 2 - 0.012);
  P(R - 0.03, -w / 2 - 0.006); P(R - 0.012, -w / 2 + 0.008); P(R - 0.003, xs(0.12), 1);
  // crown: grooves at 1/3 and 2/3
  for (const [t, groove] of [[0.3, 0], [0.315, 1], [0.35, 1], [0.365, 0], [0.635, 0], [0.65, 1], [0.685, 1], [0.7, 0]] as [number, number][]) P(R - (groove ? 0.009 : 0), xs(t), groove ? 2 : 1);
  P(R - 0.003, xs(0.88), 1); P(R - 0.012, w / 2 - 0.008); P(R - 0.03, w / 2 + 0.006);
  P(lerp(rim, R, 0.67), w / 2 + 0.012); P(lerp(rim, R, 0.56), w / 2 + 0.016); P(lerp(rim, R, 0.45), w / 2 + 0.012);
  P(rim + 0.03, w / 2 + 0.008); P(rim + 0.012, w / 2 + 0.004); P(rim * 0.985, w / 2 - 0.004);
  // transverse blocks: crown rows (not the grooves) sink 4 mm in a staggered 48-pitch pattern
  const pitch = segs / 2;
  const rows: V3[][] = prof.map((pp) => {
    const row: V3[] = [];
    for (let k = 0; k < segs; k++) {
      const t = (k / segs) * Math.PI * 2;
      let r = pp.r;
      if (pp.crown === 1) {
        // one block per two segments, staggered between the shoulders and the centre rib
        const cell = Math.floor((k / segs) * pitch * 2) + (pp.x > w * 0.2 ? 1 : pp.x < -w * 0.2 ? 0 : 1);
        if (cell % 2 === 1) r -= 0.004;
      }
      row.push([mir ? -pp.x : pp.x, Math.cos(t) * r, Math.sin(t) * r]);
    }
    return row;
  });
  b.grid(rows, 'rubber', { closeJ: true, inside: [0, 0, 0], smooth: false });
  if (m.sillY > 0.4) b.latheX('under', [[rim * 0.99, -w / 2 + 0.004], [0.001, -w / 2 + 0.004]], segs, [0, 0, 0], mir, w);
  // rim lip (steel, visible inside the cover's edge)
  b.latheX('trim', [[rim * 0.985, face - 0.004], [rim * 1.01, face + 0.004], [rim * 0.97, face + 0.008], [rim * 0.93, face]], segs, [0, 0, 0], mir, -w);
  const style = o.wheelStyle;
  if (o.whitewall) b.latheX('white', [[rim + 0.018, face + 0.0125], [lerp(rim, R, 0.45), face + 0.0155], [R - 0.05, face + 0.0145], [R - 0.044, face + 0.011]], segs, [0, 0, 0], mir, -w);
  if (style === 'fullcover' || style === 'wire') {
    // a stamped cover: rolled lip, a dark slotted ring bridged by bright vanes (thin ones for wires), a stepped dish, a
    // domed centre with a painted medallion. The dark between the vanes is what makes it read as a cover: a plain
    // turned disc mirrors the road and comes out as a grey plate
    const X = (x: number) => (mir ? -x : x), wire = style === 'wire', n = wire ? 36 : 24, r0 = rim * (wire ? 0.4 : 0.56), r1 = rim * 0.86;
    b.latheX('chrome', [[rim * 0.97, face + 0.002], [rim * 0.95, face + 0.016], [rim * 0.9, face + 0.021], [r1, face + 0.012]], segs, [0, 0, 0], mir, -w);
    b.latheX('grille', [[r1, face + 0.004], [r0, face + 0.012]], segs, [0, 0, 0], mir, -w);
    for (let k = 0; k < n; k++) {
      const t = (k / n) * Math.PI * 2, rr = (r0 + r1) / 2;
      const m4 = new THREE.Matrix4().makeRotationX(t).multiply(new THREE.Matrix4().makeTranslation(X(face + 0.014), rr, 0)).multiply(new THREE.Matrix4().makeRotationX(wire ? (k % 2 ? 0.3 : -0.3) : 0.12));
      b.add('chrome', new THREE.BoxGeometry(0.008, r1 - r0 + 0.008, wire ? 0.0045 : 0.012), m4);
    }
    b.latheX('chrome', [[r0, face + 0.012], [r0 * 0.97, face + 0.026], [r0 * 0.88, face + 0.03], [r0 * 0.78, face + 0.022], [r0 * 0.5, face + 0.034], [r0 * 0.45, face + 0.05], [r0 * 0.3, face + 0.058], [0.001, face + 0.061]], segs, [0, 0, 0], mir, -w);
    b.latheX('grille', [[r0 * 0.27, face + 0.0592], [r0 * 0.2, face + 0.0612]], 20, [0, 0, 0], mir, -w); // the medallion's painted ring
  } else if (style === 'mag') {
    magFace(b, rim, face, segs, mir, w, true);
  } else if (style === 'hubcap' || style === 'dogdish') {
    b.latheX('trim', [[rim * 0.93, face], [rim * 0.9, face + 0.004], [rim * 0.55, face + 0.012], [0.001, face + 0.012]], segs, [0, 0, 0], mir, -w);
    const cr = style === 'dogdish' ? rim * 0.5 : rim * 0.72;
    b.latheX('chrome', [[cr, face + 0.012], [cr * 0.92, face + 0.026], [cr * 0.8, face + 0.032], [cr * 0.5, face + 0.04], [cr * 0.3, face + 0.042], [0.001, face + 0.043]], segs, [0, 0, 0], mir, -w);
    // stamped detail (generic, no maker's pattern): a raised ring at two thirds out and radial ribs between it and
    // the centre, so the cap breaks the lamps into points and streaks instead of one smear
    b.latheX('chrome', [[cr * 0.72, face + 0.031], [cr * 0.7, face + 0.049], [cr * 0.63, face + 0.05], [cr * 0.6, face + 0.036]], segs, [0, 0, 0], mir, -w); // proud enough to read at 2 m
    if (style === 'hubcap') for (let k = 0; k < 10; k++) {
      const t = (k / 10) * Math.PI * 2 + Math.PI / 10, rr = cr * 0.45, len = cr * 0.26;
      const m4 = new THREE.Matrix4().makeRotationX(t).premultiply(new THREE.Matrix4().makeTranslation(mir ? -(face + 0.047) : face + 0.047, Math.cos(t) * rr, Math.sin(t) * rr));
      b.add('chrome', new THREE.BoxGeometry(0.018, len, 0.016), m4); // the box's length (y) turned onto the spoke
    }
    // lug nuts
    for (let k = 0; k < 5; k++) {
      const t = (k / 5) * Math.PI * 2, rr = rim * 0.38;
      b.add('chrome', new THREE.CylinderGeometry(0.011, 0.013, 0.02, 6).rotateZ(Math.PI / 2), new THREE.Matrix4().makeTranslation(mir ? -(face + 0.016) : face + 0.016, Math.cos(t) * rr, Math.sin(t) * rr));
    }
  } else if (m.cls === 'bus') {
    // a coach's disc wheel: bright steel, dished in to a raised hub, eight hand holes, ten lug nuts on the hub
    b.latheX('chrome', [[rim * 0.93, face - 0.01], [rim * 0.85, face - 0.035], [rim * 0.5, face - 0.045], [rim * 0.36, face - 0.02], [rim * 0.3, face + 0.02], [0.001, face + 0.03]], segs, [0, 0, 0], mir, -w);
    for (let k = 0; k < 8; k++) {
      const t = (k / 8) * Math.PI * 2 + Math.PI / 8, rr = rim * 0.66;
      const hole = new THREE.CylinderGeometry(rim * 0.075, rim * 0.075, 0.006, 14).rotateZ(Math.PI / 2);
      hole.scale(1, 1.5, 1); hole.rotateX(t);
      b.add('under', hole, new THREE.Matrix4().makeTranslation(mir ? -(face - 0.036) : face - 0.036, Math.cos(t) * rr, Math.sin(t) * rr));
    }
    for (let k = 0; k < 10; k++) {
      const t = (k / 10) * Math.PI * 2, rr = rim * 0.24;
      b.add('chrome', new THREE.CylinderGeometry(0.013, 0.015, 0.03, 6).rotateZ(Math.PI / 2), new THREE.Matrix4().makeTranslation(mir ? -(face + 0.03) : face + 0.03, Math.cos(t) * rr, Math.sin(t) * rr));
    }
  } else {
    truckDish(b, rim, face, segs, mir, w);
    for (let k = 0; k < 8; k++) {
      const t = (k / 8) * Math.PI * 2, rr = rim * 0.3;
      b.add('chrome', new THREE.CylinderGeometry(0.014, 0.016, 0.03, 6).rotateZ(Math.PI / 2), new THREE.Matrix4().makeTranslation(mir ? -(face - 0.035) : face - 0.035, Math.cos(t) * rr, Math.sin(t) * rr));
    }
  }
  return b.build();
}

/** A truck's disc wheel: painted steel (white, under its road dirt) with a split lock ring round the edge, dished in to a dark greasy hub. */
function truckDish(b: GeoBuilder, rim: number, face: number, segs: number, mir: boolean, w: number) {
  b.latheX('white', [[rim, face - 0.004], [rim * 0.955, face + 0.008], [rim * 0.93, face - 0.002]], segs, [0, 0, 0], mir, -w);
  b.latheX('under', [[rim * 0.93, face - 0.002], [rim * 0.915, face - 0.012]], segs, [0, 0, 0], mir, -w);
  b.latheX('white', [[rim * 0.915, face - 0.012], [rim * 0.85, face - 0.04], [rim * 0.5, face - 0.05], [rim * 0.38, face - 0.024]], segs, [0, 0, 0], mir, -w);
  b.latheX('trim', [[rim * 0.38, face - 0.024], [rim * 0.34, face - 0.012], [rim * 0.2, face + 0.03], [0.001, face + 0.04]], segs, [0, 0, 0], mir, -w);
}

/**
 * Slotted mag wheel (period aftermarket cast aluminium, generic: no real maker's pattern): a
 * polished lip, a shallow dished face with five dark oval slots, five lug nuts and a small cap.
 */
function magFace(b: GeoBuilder, rim: number, face: number, segs: number, mir: boolean, w: number, hero: boolean) {
  b.latheX('chrome', [[rim * 1.0, face - 0.004], [rim * 0.97, face + 0.01], [rim * 0.9, face + 0.006], [rim * 0.78, face - 0.01], [rim * 0.4, face - 0.004], [rim * 0.22, face + 0.012], [0.001, face + 0.016]], segs, [0, 0, 0], mir, -w);
  const x = mir ? -(face - 0.004) : face - 0.004;
  for (let k = 0; k < 5; k++) {
    const t = (k / 5) * Math.PI * 2 + Math.PI / 5, rr = rim * 0.6;
    const sl = new THREE.CylinderGeometry(rim * 0.1, rim * 0.1, 0.006, hero ? 12 : 8).rotateZ(Math.PI / 2);
    sl.scale(1, 1.9, 1);
    sl.rotateX(t);
    b.add('under', sl, new THREE.Matrix4().makeTranslation(x + (mir ? -0.0035 : 0.0035), Math.cos(t) * rr, Math.sin(t) * rr));
  }
  for (let k = 0; k < 5; k++) {
    const t = (k / 5) * Math.PI * 2, rr = rim * 0.3;
    b.add('chrome', new THREE.CylinderGeometry(0.01, 0.012, 0.018, 6).rotateZ(Math.PI / 2), new THREE.Matrix4().makeTranslation(mir ? -(face + 0.004) : face + 0.004, Math.cos(t) * rr, Math.sin(t) * rr));
  }
}

// ======================================================================= plates
function plateMounts(m: ModelSpec, Z: (s: number) => number, lastCargo: { s1: number } | null): { pos: V3; normal: V3 }[] {
  const fb = m.bumper, rb = m.rearBumper ?? m.bumper;
  // clear of the LOD0 bumper's bowed face (centre bow + rolled lip), see bumper()
  const out = (k: string) => (k === '5mph' ? 0.09 : k === 'chrome' ? 0.057 : 0.05);
  const front: { pos: V3; normal: V3 } = { pos: [0, fb.y + fb.h * 0.5, Z(0) - fb.depth - out(fb.kind)], normal: [0, 0, -1] };
  const rearS = lastCargo ? lastCargo.s1 : m.L;
  const rear: { pos: V3; normal: V3 } = lastCargo
    ? { pos: [0.55, rb.y + rb.h + 0.12, Z(rearS) + 0.03], normal: [0, 0, 1] }
    : { pos: [0, rb.y + rb.h + 0.1, Z(rearS) + 0.02], normal: [0, 0, 1] };
  return m.cls === 'bus' ? [rear] : [front, rear];
}
