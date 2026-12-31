/**
 * Garment geometry: turns an Outfit into cut, offset, hemmed shells on the body's helper
 * surfaces, plus procedural trims (shirt collars, lapels, ties, belts). All pieces are skinned
 * by blending the body's own weights, so they follow every morph and every pose.
 */
import type { BodyModel, BodyShape } from '../body/BodyModel';
import type { Outfit, Fabric, OuterDesc } from '../wardrobe/outfit';
import { hexToRgb, toLinear } from '../wardrobe/palette';
import { JOINT_INDEX as JI } from '../rig';
import { PART, type Fields } from './fields';
import { clipSurface, boundaryEdges, type Field } from './clip';
import { KIND, MeshBuilder, mergeSkin, type MatData } from './MeshBuilder';

export const PATTERN_ID: Record<string, number> = { solid: 0, stripeH: 1, stripeV: 2, pinstripe: 3, plaid: 4, check: 5, houndstooth: 6, paisley: 7, floral: 8, rib: 9, tweed: 10, denim: 11, geometric: 12 };
export const lin = (hex: string) => toLinear(hexToRgb(hex));

export function fabricMat(f: Fabric, kind: number = KIND.cloth, sweat = 0): MatData {
  return { cA: lin(f.color), cB: lin(f.color2), m0: [PATTERN_ID[f.pattern] ?? 0, f.scale, f.rough, f.sheen], m1: [kind, f.fade, f.dirt, sweat] };
}

export interface PieceSpec {
  surface: 'helper-tights' | 'helper-skirt' | 'body';
  fields: Field[];
  offset: (k: number) => number;
  fabric: Fabric;
  kind?: number;
  /** Hem band depth (m) on every cut edge; 0 = none. */
  hem: number;
  /** Covering opaque garment that hides the body skin underneath. */
  hides: boolean;
  /** a long sleeve: where it ends along the arm (1 elbow, 2 wrist) */
  cuff?: number;
  /** Per-vertex extra dirt (hem dust) 0..1. */
  dust?: (k: number) => number;
  sweat?: (k: number) => number;
  /** Per-vertex extra wear (faded cloth) 0..1. */
  wear?: (k: number) => number;
  /** Margin inside the cut used when hiding body skin (m). */
  hideMargin?: number;
  /** Extra displacement in rest space. */
  disp?: (k: number, out: number[]) => void;
  /** Crowd tint slot (see MeshBuilder.slot). */
  slot?: number;
  /** Replacement base positions (e.g. a smoothed shoe last) for some compact vertices. */
  basePos?: Map<number, [number, number, number]>;
  /** Replacement normals (offset direction) for vertices with a basePos. */
  baseNormal?: Map<number, [number, number, number]>;
  /** Replacement skin influences for some vertices (returns false to use the body's). */
  skin?: (k: number, js: number[], ws: number[], w: number) => boolean;
}

/** Taubin λ|μ smoothing over the compact vertices of a surface region (no shrinkage). */
export function taubin(P: Float32Array, tris: Uint32Array, inRegion: (k: number) => boolean, iters: number, pin?: (k: number) => boolean): Map<number, [number, number, number]> {
  const adj = new Map<number, Set<number>>();
  for (let i = 0; i < tris.length; i += 3) for (let c = 0; c < 3; c++) {
    const a = tris[i + c], b = tris[i + (c + 1) % 3];
    if (!inRegion(a) || !inRegion(b)) continue;
    if (!adj.has(a)) adj.set(a, new Set()); if (!adj.has(b)) adj.set(b, new Set());
    adj.get(a)!.add(b); adj.get(b)!.add(a);
  }
  const cur = new Map<number, [number, number, number]>();
  for (const k of adj.keys()) cur.set(k, [P[k * 3], P[k * 3 + 1], P[k * 3 + 2]]);
  for (let it = 0; it < iters * 2; it++) {
    const f = it % 2 === 0 ? 0.5 : -0.53;
    const next = new Map<number, [number, number, number]>();
    for (const [k, nb] of adj) {
      const p = cur.get(k)!;
      if (pin?.(k)) { next.set(k, p); continue; }
      const m = [0, 0, 0];
      for (const n of nb) { const q = cur.get(n)!; m[0] += q[0]; m[1] += q[1]; m[2] += q[2]; }
      const l = nb.size;
      next.set(k, [p[0] + f * (m[0] / l - p[0]), p[1] + f * (m[1] / l - p[1]), p[2] + f * (m[2] / l - p[2])]);
    }
    for (const [k, v] of next) cur.set(k, v);
  }
  return cur;
}

export interface GarmentCtx {
  model: BodyModel; shape: BodyShape; F: Fields; outfit: Outfit; lod: number;
  /** Men: the drape may shave small convex chest detail (never on a bust). */
  male?: boolean;
  /** a kit replaces the top and the jacket: our own cloth's drape is not worked out (it was a fifth of a near person's build, thrown away) */
  noDrape?: boolean;
}

const smooth = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

/** Builds the garment piece list for an outfit. */
export function garmentPieces(ctx: GarmentCtx): { pieces: PieceSpec[]; trims: ((mb: MeshBuilder) => void)[] } {
  const { shape, F, outfit } = ctx;
  const P = shape.pos;
  const Y = (k: number) => P[k * 3 + 1];
  const y = F.y;
  const pieces: PieceSpec[] = [];
  const trims: ((mb: MeshBuilder) => void)[] = [];
  const isArm = (k: number) => F.part[k] === PART.armL || F.part[k] === PART.armR;
  const isLeg = (k: number) => F.part[k] === PART.legL || F.part[k] === PART.legR;
  const isHead = (k: number) => F.part[k] === PART.head;
  // fields (metres-ish; ≥ 0 inside)
  const ARM_M = 0.3, LEG_M = 0.45;
  const sleeve = (s: number): Field => (k) => (isArm(k) ? (s - F.armS[k]) * ARM_M : isLeg(k) || isHead(k) ? -1 : 1);
  const noArms: Field = (k) => (isArm(k) ? (F.armS[k] < 0.02 ? (0.02 - F.armS[k]) * ARM_M : -1) : 1);
  const legHem = (s: number): Field => (k) => (isLeg(k) ? (s - F.legS[k]) * LEG_M : isArm(k) || isHead(k) ? -1 : 1);
  const above = (yy: number): Field => (k) => Y(k) - yy;
  const below = (yy: number): Field => (k) => yy - Y(k);
  /** A top that ends at `hem` above the legs' fork is cut level there: where the body's parts change from trunk to thigh runs up over the hips, a
   *  staircase of large triangles on the simplified bodies, and every shirt worn out had a torn hem on Low. ?oldhem */
  const overLegs = (f: Field, hem: number): Field => (!OLD_HEM && hem > y.crotch + 0.02 ? (k) => (isLeg(k) ? 1 : f(k)) : f);
  const noLegs: Field = (k) => (isLeg(k) ? Math.min(-0.001, (y.crotch + 0.02 - Y(k))) : 1);
  /** Neckline: depth at the front (m), back height above the neck joint. */
  const neckline = (front: number, back = 0.0, width = 1.6): Field => (k) => {
    const c = Math.max(0, Math.cos(F.az[k]));
    const fr = Math.pow(c, width);
    return y.neck + back - fr * (front + back) - Y(k) + (isHead(k) ? -1 : 0);
  };
  const sweatMask = (k: number) => {
    // underarms, centre back and chest (heat), stronger on the torso
    const a = Math.abs(F.az[k]);
    let s = 0;
    if (F.part[k] === PART.torso) {
      s += smooth(y.shoulder - 0.2, y.shoulder - 0.08, Y(k)) * (1 - smooth(y.shoulder - 0.03, y.shoulder + 0.02, Y(k))) * smooth(1.1, 1.5, a) * (1 - smooth(1.7, 2.0, a));
      s += smooth(2.5, 3.0, a) * smooth(y.waist, y.chest, Y(k)) * 0.8;
      s += (1 - smooth(0, 0.4, a)) * smooth(y.chest - 0.1, y.chest, Y(k)) * (1 - smooth(y.chest + 0.05, y.neck, Y(k))) * 0.5;
    }
    if (isArm(k) && F.armS[k] < 0.25) s += (1 - F.armS[k] / 0.25) * smooth(1.2, 2.2, Math.abs(F.az[k])) * 0.6;
    return Math.min(1, s) * outfit.sweat;
  };
  // Drape: shirts and jackets hang off the shoulders and chest instead of printing every muscle.
  // Their base surface is a Taubin-smoothed copy of the torso (close LODs only; arms stay exact so cuffs cut cleanly).
  // Smoothing may only move cloth outwards (bridge hollows); convex shapes stay, so the shell
  // never sinks inside the body and skin can't show through.
  const drape = ctx.lod <= 2 && !ctx.noDrape ? (() => {
    // at LOD 0 the shoulder caps (upper arm, armS < 0.45) are draped too: on the 7k body the sleeve head followed the deltoid
    // and the doctor's, guard's and bellhop's shoulders bulged like padded armour (oversight on board 116; ?shoulderdrape0)
    // (LOD 1 drapes as LOD 0 does now that it is cut from the same body LOD: on it the finer body printed its muscles through)
    const fineDrape = ctx.lod === 0 || (ctx.lod === 1 && !OLD_CLOTH_LOD);
    const armCap = (k: number) => fineDrape && SHOULDER_DRAPE && (F.part[k] === PART.armL || F.part[k] === PART.armR) && F.armS[k] < 0.45;
    // and the rest of the sleeve, down to just above the wrist (pinned there so cuffs still cut cleanly): sleeves followed the
    // biceps and forearm muscles at near range (oversight on board 135; ?armdrape0)
    const isArmK = (k: number) => F.part[k] === PART.armL || F.part[k] === PART.armR;
    const armRest = (k: number) => fineDrape && ARM_DRAPE && isArmK(k) && F.armS[k] >= 0.45 && F.armS[k] < 0.9;
    const sm = taubin(P, F.tris('body', garmentBodyLod(ctx.lod)), (k) => F.part[k] === PART.torso || F.part[k] === PART.neck || armCap(k) || armRest(k), fineDrape ? DRAPE_IT0 : 12, (k) => F.part[k] === PART.neck || (ARM_DRAPE && isArmK(k) && F.armS[k] >= 0.86));
    const Nb = F.normals.get('body')!;
    for (const [k, q] of sm) {
      const d = (q[0] - P[k * 3]) * Nb[k * 3] + (q[1] - P[k * 3 + 1]) * Nb[k * 3 + 1] + (q[2] - P[k * 3 + 2]) * Nb[k * 3 + 2];
      // mostly outwards (bridge hollows), but small convex details (nipples, muscle edges) may be
      // shaved by up to 12 mm on the torso: the skin under a shirt is culled, so nothing pokes through
      // (the male chest is fixed in the body base; shaving everywhere left dimples). At LOD 0 the full-resolution body's
      // nipples and pectoral edges printed through a shirt (the guard, the nurse: oversight's LOD 0 occupants), so there the
      // front of the chest may be shaved by up to CHEST_SHAVE: cloth spans them; the skin under it is culled
      const front = fineDrape && F.part[k] === PART.torso && Math.abs(F.az[k]) < 1.1 && P[k * 3 + 1] > y.waist + 0.08 && P[k * 3 + 1] < y.chest + 0.08;
      // shoulder caps (LOD 0) may also come in: the drape only ever moved cloth out, which keeps a convex deltoid (padded armour)
      const out = front ? Math.max(-CHEST_SHAVE, d) : armCap(k) ? Math.max(-SHOULDER_SHAVE, d) : armRest(k) ? Math.max(-0.006, d) : Math.max(0, d);
      if (DRAPE_DBG) { DRAPE_DBG.n++; if (front) { DRAPE_DBG.f++; DRAPE_DBG.minD = Math.min(DRAPE_DBG.minD, d); } }
      sm.set(k, [P[k * 3] + Nb[k * 3] * out, P[k * 3 + 1] + Nb[k * 3 + 1] * out, P[k * 3 + 2] + Nb[k * 3 + 2] * out]);
    }
    // cloth hangs from the chest apex toward the waist instead of tucking under the pectorals
    // (which shaded as a bust on men): per azimuth, below the apex the radius may not drop faster
    // than a straight fall to the waist
    const J = ctx.shape.joints, cx = J[JI.spine_02 * 3], cz = J[JI.spine_02 * 3 + 2], NB = 32;
    const binOf = (x: number, z: number) => Math.floor(((Math.atan2(x - cx, z - cz) / (2 * Math.PI) + 1) % 1) * NB) % NB;
    const apexR = new Float32Array(NB), apexY = new Float32Array(NB), waistR = new Float32Array(NB);
    for (const [k0, q] of sm) {
      if (F.part[k0] !== PART.torso && F.part[k0] !== PART.neck) continue; // (shoulder caps: not the torso's apex or waist)
      const b = binOf(q[0], q[2]), r = Math.hypot(q[0] - cx, q[2] - cz);
      if (q[1] > y.chest - 0.09 && q[1] < y.chest + 0.04 && r > apexR[b]) { apexR[b] = r; apexY[b] = q[1]; }
      if (Math.abs(q[1] - y.waist) < 0.02) waistR[b] = Math.max(waistR[b], r);
    }
    // across the chest the cloth spans the groove between the pectorals as a straight chord
    // (per 2 cm row: the front arc's radius may not dip below the chord between its two peaks)
    {
      const rows = new Map<number, { k: number; a: number; r: number }[]>();
      for (const [k, q] of sm) {
        if (F.part[k] !== PART.torso || q[1] < y.chest - 0.12 || q[1] > y.chest + 0.08) continue;
        const a = Math.atan2(q[0] - cx, q[2] - cz);
        if (Math.abs(a) > 0.9) continue;
        const row = Math.round(q[1] / 0.02);
        (rows.get(row) ?? rows.set(row, []).get(row)!).push({ k, a, r: Math.hypot(q[0] - cx, q[2] - cz) });
      }
      for (const pts of rows.values()) {
        let L: { a: number; r: number } | null = null, Rr: { a: number; r: number } | null = null;
        for (const p of pts) { if (p.a < -0.08 && (!L || p.r > L.r)) L = p; if (p.a > 0.08 && (!Rr || p.r > Rr.r)) Rr = p; }
        if (!L || !Rr) continue;
        // chord between the two peaks in the horizontal plane: radius along azimuth a
        const lx = Math.sin(L.a) * L.r, lz = Math.cos(L.a) * L.r, rx = Math.sin(Rr.a) * Rr.r, rz = Math.cos(Rr.a) * Rr.r;
        for (const p of pts) {
          if (p.a <= L.a || p.a >= Rr.a) continue;
          const dx = Math.sin(p.a), dz = Math.cos(p.a);
          // intersect the ray (dx, dz) with the segment L-R
          const ex = rx - lx, ez = rz - lz, den = dx * ez - dz * ex;
          if (Math.abs(den) < 1e-6) continue;
          const tRay = (lx * ez - lz * ex) / den;
          if (tRay > p.r) { const q = sm.get(p.k)!; const f = tRay / p.r; sm.set(p.k, [cx + (q[0] - cx) * f, q[1], cz + (q[2] - cz) * f]); }
        }
      }
    }
    for (const [k, q] of sm) {
      if (F.part[k] !== PART.torso) continue;
      const b = binOf(q[0], q[2]);
      if (!apexR[b] || !waistR[b] || q[1] >= apexY[b] || q[1] <= y.waist) continue;
      const t = (apexY[b] - q[1]) / Math.max(0.05, apexY[b] - y.waist);
      const need = apexR[b] + (waistR[b] - apexR[b]) * Math.pow(t, 1.6), r = Math.hypot(q[0] - cx, q[2] - cz);
      if (r < need && r > 1e-4) { const f = need / r; sm.set(k, [cx + (q[0] - cx) * f, q[1], cz + (q[2] - cz) * f]); }
    }
    if (DRAPE_DBG) console.log('CHAR drape', ctx.lod, JSON.stringify(DRAPE_DBG), y.waist.toFixed(3), y.chest.toFixed(3));
    return sm;
  })() : undefined;
  (ctx as GarmentCtx & { drape?: typeof drape }).drape = drape;
  // the drape's own normals: offsets along the body's normals re-made what the smoothing removed (they fan out round a
  // nipple or a pectoral edge, so the shirt printed them: the guard and the nurse at LOD 0). Area-weighted over the drape
  const drapeN = drape && DRAPE_N ? (() => {
    const acc = new Map<number, [number, number, number]>(), T = F.tris('body', garmentBodyLod(ctx.lod));
    const at = (k: number) => drape.get(k) ?? [P[k * 3], P[k * 3 + 1], P[k * 3 + 2]];
    for (let i = 0; i < T.length; i += 3) {
      const a = T[i], b = T[i + 1], c = T[i + 2];
      if (!drape.has(a) && !drape.has(b) && !drape.has(c)) continue;
      const A = at(a), B = at(b), C = at(c), ux = B[0] - A[0], uy = B[1] - A[1], uz = B[2] - A[2], vx = C[0] - A[0], vy = C[1] - A[1], vz = C[2] - A[2];
      const n: [number, number, number] = [uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx];
      for (const k of [a, b, c]) { if (!drape.has(k)) continue; const q = acc.get(k) ?? [0, 0, 0]; q[0] += n[0]; q[1] += n[1]; q[2] += n[2]; acc.set(k, q); }
    }
    const Nb = F.normals.get('body')!;
    for (const [k, q] of acc) {
      const l = Math.hypot(q[0], q[1], q[2]);
      // facing the same way as the body there (a winding flip would turn it inward)
      if (l < 1e-12) { acc.delete(k); continue; }
      const sg = q[0] * Nb[k * 3] + q[1] * Nb[k * 3 + 1] + q[2] * Nb[k * 3 + 2] < 0 ? -1 : 1;
      acc.set(k, [sg * q[0] / l, sg * q[1] / l, sg * q[2] / l]);
    }
    return acc;
  })() : undefined;

  // ---- top ---------------------------------------------------------------------------------------
  const t = outfit.top;
  // where the bottoms start (low-rise 1970s jeans sit well under the waist): an untucked top must reach past it, or a
  // band of bare belly showed between the hem and the waistband
  const bottomTop = y.waist + outfit.bottom.rise + (outfit.dress ? 0.01 : 0);
  // (a tucked shirt on the simplified bodies ends just inside the waistband: its tail, 6 cm down, stood out through belt and trousers between their few corners: Teddy's back on Low)
  const topHem = outfit.dress ? y.waist - 0.02 : t.tucked ? (ctx.lod >= 2 ? Math.max(y.waist - 0.07, bottomTop - 0.002) : y.waist - 0.07) : Math.min(Math.max(y.crotch + 0.05, y.hip - 0.07), bottomTop - 0.05);
  const neckFront = t.collar === 'v' ? 0.16 : t.collar === 'scoop' ? 0.09 : t.collar === 'crew' || t.collar === 'mock' ? 0.035 : t.collar === 'polo' ? 0.05 + t.open * 0.03 : 0.04 + t.open * 0.035;
  const neckBack = t.collar === 'mock' ? 0.05 : t.collar === 'spread' || t.collar === 'polo' ? 0.025 : 0.0;
  const topOff = 0.005 + t.fit * 0.7;
  // a long sleeve on the simplified bodies stands off the wrist: the arm's few long triangles run on up under the cuff, and came through it in spikes
  const cuffRoom = (k: number) => (ctx.lod >= 2 && !OLD_HEM && isArm(k) ? 0.011 * smooth(1.25, 1.9, F.armS[k]) : 0);
  pieces.push({
    surface: 'helper-tights', fabric: t.fabric, hem: 0.004, hides: true, slot: 1, cuff: t.sleeve > 1.6 ? Math.min(2, t.sleeve) : 0, basePos: drape, baseNormal: drapeN,
    // under a long-sleeved jacket or coat only the shirt's cuff is kept (none if the shirt sleeve is
    // shorter): the sleeve poked through the coat sleeve's inner elbow as light patches by the hips
    fields: [neckline(neckFront, neckBack), overLegs(sleeve(t.sleeve), topHem), above(topHem), overLegs(noLegs, topHem),
      ...(outfit.outer && outfit.outer.sleeve > 1.5 ? [(k: number) => (isArm(k) ? F.armS[k] - (Math.min(outfit.outer!.sleeve, 1.94) - 0.04) : 1)] : []),
      // and none of its back (the jacket covers it all; only the front opening, the collar trim and the cuffs show): its cut
      // armholes, relaxed into chords over the concave back of the armpit, flew out through the jacket as pale shards
      ...(outfit.outer && outfit.outer.sleeve > 1.5 && outfit.outer.kind !== 'vest' && !SHIRT_BACK ? [(k: number) => (isArm(k) ? 1 : 1.3 - Math.abs(F.az[k]))] : [])],
    offset: (k) => {
      const o = topOff + (isArm(k) ? t.fit * 0.6 + smooth(0, 1.0, F.armS[k]) * 0.004 + (t.sleeve > 1.6 ? cuffRoom(k) : 0) : t.fit * (0.5 + 0.5 * smooth(y.waist, y.chest, Y(k))));
      if (outfit.dress || isArm(k)) return o;
      const bOff = 0.006 + outfit.bottom.fit + (Y(k) < y.hip ? 0.004 : 0); // the bottoms' offset at this height
      // untucked over the bottoms: clear of the waistband
      if (!t.tucked && Y(k) < bottomTop + 0.03) return Math.max(o, bOff + 0.008 * smooth(bottomTop + 0.03, bottomTop, Y(k)));
      // tucked: under the waistband (the shirt sat outside it, over the trousers, and the belt showed through in wedges)
      if (t.tucked && Y(k) < bottomTop + 0.01) return Math.max(0.003, Math.min(o, bOff - 0.004 * smooth(bottomTop + 0.01, bottomTop - 0.01, Y(k))));
      return o;
    },
    sweat: sweatMask,
  });
  // without a tie, a big 1970s collar is worn spread out over the jacket's lapels
  const overLapel = !outfit.tie && !!outfit.outer && outfit.outer.lapel > 0;
  if (t.collar === 'spread' || t.collar === 'polo') trims.push((mb) => (mb.slot = 1, shirtCollar(ctx, mb, t.fabric, t.collarPoint * (t.collar === 'polo' ? 0.7 : 1) * (overLapel ? 0.95 : outfit.outer ? 0.5 : 0.85), 0.004 + t.fit * 0.3 + (overLapel ? 0.016 : 0), neckBack, !!outfit.tie)));
  if (ctx.lod <= 1 && ['dressShirt', 'printShirt', 'workShirt', 'uniformShirt', 'blouse'].includes(t.kind)) {
    const yTop = y.neck - neckFront - 0.012, yBot = topHem + 0.03;
    const ys: number[] = []; const closedJacket = !!outfit.outer && outfit.outer.open < 0.5 && outfit.outer.kind !== 'vest';
    for (let yy = yTop; yy > yBot; yy -= 0.085) if (!closedJacket || yy > y.waist + 0.1) ys.push(yy);
    const bcol = t.kind === 'workShirt' || t.kind === 'uniformShirt' ? '#2a2622' : '#e8e2d4';
    trims.push((mb) => { mb.slot = 1; if (!closedJacket) frontLine(ctx, mb, t.fabric, 0.11, y.neck - neckFront, topHem + 0.01, topOff + t.fit + 0.0015); buttons(ctx, mb, ys, 0.0, topOff + t.fit + 0.002, bcol, 0.0055); });
  }
  // a dress's band neck (older women, cast.ts): low, from the bodice's cut up to just past the neck's base, following the
  // body at each height (the 5 cm turtleneck band rose to Albertine's jaw and left skin between it and the bodice)
  if (t.collar === 'mock' && outfit.dress) trims.push((mb) => (mb.slot = 1, dressBand(ctx, mb, t.fabric, topOff + 0.006)));
  else if (t.collar === 'mock') trims.push((mb) => (mb.slot = 1, neckBand(ctx, mb, t.fabric, topOff + 0.004, 0.05)));

  // ---- bottom ------------------------------------------------------------------------------------
  const b = outfit.bottom;
  const waistTop = y.waist + b.rise + (outfit.dress ? 0.01 : 0);
  if (b.kind === 'skirt') {
    const hemY = y.knee - b.length;
    const top = outfit.dress ? y.waist + DRESS_SKIRT_TOP : waistTop;
    pieces.push({
      surface: 'helper-skirt', fabric: outfit.dress ? t.fabric : b.fabric, hem: 0.004, hides: false, slot: outfit.dress ? 1 : 2,
      fields: [below(top), above(hemY)],
      // a dress: the skirt's top eased out over the bodice it overlaps at the waist (the bodice sat further off the body
      // there, so its hem showed as a shelf round the waist: the nurse's waist crease, board 112)
      offset: (k) => 0.006 + b.fit + b.flare * Math.pow(Math.max(0, (y.hip - Y(k)) / Math.max(0.2, y.hip - hemY)), 1.3)
        + (outfit.dress ? Math.max(0, topOff + t.fit * (0.5 + 0.5 * smooth(y.waist, y.chest, Y(k))) + 0.0015 - 0.006 - b.fit) * smooth(y.hip, y.waist - 0.02, Y(k)) : 0),
      dust: (k) => smooth(hemY + 0.15, hemY, Y(k)) * 0.4,
    });
  } else {
    const hemS = b.kind === 'shorts' ? b.length : b.length;
    // Full-length trousers don't follow the foot: below the calf the leg becomes a straight tube
    // continuing the shin, cut by a hem plane that sits low at the heel and breaks on the shoe's vamp.
    const full = b.kind !== 'shorts' && b.length >= 2.0;
    // (what the offsets below add at the hem; the tube narrows to the cut's own hem: jeans and trousers under coats were 37 cm across, 42 flared)
    const legFit = OLD_CUT ? b.fit : Math.min(b.fit, 0.012), hemAdd = 0.006 + legFit + 0.012 + 0.004 + b.flare * 0.6, size = Math.min(1.08, Math.max(0.84, (Y0(ctx, 'calf_l') - Y0(ctx, 'foot_l')) / 0.42));
    const tube = full ? trouserTube(ctx, OLD_CUT ? 0 : (0.076 + b.flare * 0.68) * size - hemAdd) : null;
    const backY = 0.075 - (b.length - 2.0) * 0.28, frontY = backY + 0.038;
    const hemField: Field = full ? (k) => {
      if (!isLeg(k)) return isArm(k) || isHead(k) ? -1 : 1;
      const q = tube!.pos.get(k); if (!q) return 1;
      const fwd = tube!.fwd.get(k) ?? 0;
      return (q[1] - (backY + (frontY - backY) * Math.max(0, fwd))) * 1.5;
    } : legHem(hemS);
    pieces.push({
      surface: 'helper-tights', fabric: b.fabric, hem: 0.005, hides: true, slot: 2, basePos: tube?.pos, baseNormal: tube?.nrm, skin: tube?.skin,
      fields: [below(waistTop), noArms, hemField],
      offset: (k) => {
        const base = 0.006 + b.fit + (full ? (legFit - b.fit) * (isLeg(k) ? smooth(0.5, 1, F.legS[k]) : 0) : 0) + (full && !OLD_LEG && isLeg(k) ? 0.012 * smooth(0.4, 0.95, F.legS[k]) : 0); // (eased at the knee: skin-tight there, the leg pinched above its flare)
        if (!isLeg(k)) return base + (Y(k) < y.hip ? 0.004 : 0);
        const s = F.legS[k];
        // (full length: the tube below is straight already, so the flare opens evenly from the knee; ramped over the lower shin
        // it bulged out above the ankle like a bell on every pair of jeans)
        // straight from the knee, flaring over the lower shin to the hem (a 1974 bell-bottom); the old ramp from the knee
        // (smooth 1.0→2.05, ^1.4) widened the whole calf into a balloon (oversight)
        return base + 0.004 * smooth(0, 0.3, s) + (full && !OLD_LEG ? b.flare * 0.6 * Math.min(1, Math.max(0, (s - 1.05) / 0.95)) : b.flare * Math.pow(smooth(1.35, 2.05, s), 2.2)) + (b.kind === 'shorts' ? 0.01 : 0);
      },
      dust: (k) => (isLeg(k) ? smooth(1.6, 2.1, F.legS[k]) : 0),
      // jeans fade where they rub: the fronts of the thighs, the knees, the seat and the hem
      wear: b.kind !== 'jeans' ? undefined : (k) => {
        const s = F.legS[k], nz = F.normals.get('body')![k * 3 + 2], front = smooth(0.25, 0.9, nz), back = smooth(0.35, 0.9, -nz);
        if (!isLeg(k)) return back * 0.3 * smooth(y.waist, y.hip, Y(k));
        return front * (0.45 * smooth(0.05, 0.3, s) * (1 - smooth(0.75, 0.95, s)) + 0.5 * Math.exp(-(((s - 1.02) / 0.13) ** 2))) + back * 0.3 * (1 - smooth(0.1, 0.4, s)) + 0.35 * smooth(1.93, 2.02, s);
      },
      sweat: (k) => (F.part[k] === PART.torso ? sweatMask(k) * 0.4 : 0),
    });
  }
  // a dress's self-fabric waistband (shirtwaist and nurse's dresses): covers the join of the straight-falling bodice and
  // the skirt flaring over the hips, which read as a crease with the skirt's top rim on it (the nurse, board 112)
  if (outfit.dress && b.kind === 'skirt' && WAISTBAND) {
    const wo = Math.max(topOff + t.fit * 0.5, 0.006 + b.fit) + 0.006;
    pieces.push({ surface: 'helper-tights', fabric: t.fabric, slot: 1, hem: 0.003, hides: false, fields: [below(y.waist + 0.012), above(y.waist - 0.016), noArms, noLegs], offset: () => wo });
  }
  // an untucked top hides the belt (drawn, it poked through the shirt's front as dark or beige wedges on the crowd)
  if (b.belt && !outfit.dress && (t.tucked || topHem > waistTop - 0.036)) {
    const bt = waistTop - 0.004, bb = waistTop - 0.036;
    pieces.push({ surface: 'helper-tights', fabric: b.belt, kind: KIND.leather, slot: 5, hem: 0.003, hides: false, fields: [below(bt), above(bb), noArms, noLegs], offset: () => 0.006 + b.fit + (ctx.lod >= 2 ? 0.011 : 0.004) });
  }

  // ---- outer layer -------------------------------------------------------------------------------
  const o = outfit.outer;
  if (o) addOuter(ctx, o, pieces, trims, { sleeve, noLegs, overLegs, cuffRoom, above, below, neckline, sweatMask, isArm, topOff: topOff + t.fit * 0.75 + 0.003, drape, drapeN });

  // ---- tie ---------------------------------------------------------------------------------------
  if (outfit.tie && !(o && o.open < 0.5 && o.lapel === 0)) trims.push((mb) => (mb.slot = 5, tie(ctx, mb, outfit.tie!, topOff + t.fit + 0.004)));
  // test view (?characters=1 ...&baretop=1): no top, collar, tie or outer layer, to judge the body base under the cloth
  if (typeof location !== 'undefined' && location.search.includes('baretop')) return { pieces: pieces.filter((p) => p.slot !== 1 && p.slot !== 3), trims: [] };
  return { pieces, trims };
}

function addOuter(ctx: GarmentCtx, o: OuterDesc, pieces: PieceSpec[], trims: ((mb: MeshBuilder) => void)[], h: {
  sleeve: (s: number) => Field; noLegs: Field; overLegs: (f: Field, hem: number) => Field; cuffRoom: Field; above: (y: number) => Field; below: (y: number) => Field; neckline: (f: number, b?: number, w?: number) => Field; sweatMask: (k: number) => number; isArm: (k: number) => boolean; topOff: number; drape?: Map<number, [number, number, number]>; drapeN?: Map<number, [number, number, number]>;
}) {
  const { F, shape } = ctx;
  const P = shape.pos, y = F.y;
  const Y = (k: number) => P[k * 3 + 1];
  const buttonY = y.waist + (o.kind === 'trench' || o.kind === 'overcoat' ? 0.02 : 0.05);
  const gorgeY = y.neck - 0.06;
  const hemY = y.waist - o.length;
  const knit = o.kind === 'cardigan';
  const wedge = o.lapel > 0 || knit || o.kind === 'smock' || o.kind === 'uniformJacket' || o.kind === 'workJacket' || o.kind === 'windbreaker' || o.kind === 'leather';
  /** Half-angle of the front opening at height yy (radians on the torso). */
  const openAngle = (yy: number) => {
    if (!wedge) return 0;
    if (yy >= buttonY) {
      const tt = Math.min(1, (yy - buttonY) / Math.max(0.05, gorgeY - buttonY));
      return (o.lapel > 0 || knit ? 0.06 + tt * 0.42 : 0.02 + tt * 0.05) + o.open * 0.12;
    }
    // below the button: cutaway on suit jackets, straight on coats, hanging open when unbuttoned
    const below = Math.min(1, (buttonY - yy) / 0.3);
    return o.open > 0.5 ? 0.2 + below * 0.1 : o.kind === 'suitJacket' || o.kind === 'sportCoat' || o.kind === 'leisureJacket' ? 0.03 + below * 0.35 : 0.015;
  };
  const front: Field = (k) => (h.isArm(k) ? 1 : Math.abs(F.az[k]) - openAngle(Y(k)));
  const off = h.topOff + (knit ? 0.002 : 0.006);
  const thick = o.kind === 'overcoat' || o.kind === 'trench' ? 0.006 : 0.004;
  const sleeveS = Math.min(o.sleeve, 1.94);
  const jacketBottom = Math.max(y.crotch + 0.04, Math.min(hemY, y.waist - 0.04));
  pieces.push({
    surface: 'helper-tights', fabric: o.fabric, hem: thick, hides: true, slot: 3, cuff: sleeveS > 1.6 ? sleeveS : 0, basePos: h.drape, baseNormal: h.drapeN, kind: o.kind === 'leather' ? KIND.leather : KIND.cloth,
    fields: [h.neckline(0.02, 0.035), h.overLegs(h.sleeve(sleeveS), jacketBottom), h.above(jacketBottom), h.overLegs(h.noLegs, jacketBottom), front],
    offset: (k) => off + (h.isArm(k) ? -0.001 + 0.003 * Math.min(1, F.armS[k]) + (sleeveS > 1.6 ? h.cuffRoom(k) + (h.cuffRoom(k) > 0 ? 0.002 : 0) : 0) : 0.004 * smooth(y.waist, y.chest, Y(k)) + 0.006 * (1 - smooth(y.waist - 0.1, y.waist + 0.05, Y(k)))),
    sweat: (k) => h.sweatMask(k) * 0.5,
  });
  // tails / coat skirt from the skirt helper, overlapping the torso piece at the waist: only for real
  // coats hanging well below the crotch. The helper follows each thigh, so on hip-length jackets the
  // short skirt split into two puffy pillows around the thighs; the torso piece already ends there.
  if (hemY < y.crotch - 0.08) {
    pieces.push({
      surface: 'helper-skirt', fabric: o.fabric, hem: thick, hides: false, slot: 3, kind: o.kind === 'leather' ? KIND.leather : KIND.cloth,
      fields: [h.below(y.waist - 0.0), h.above(hemY), front],
      offset: (k) => off + 0.012 + Math.max(0, (y.hip - Y(k))) * (o.kind === 'trench' ? 0.1 : 0.06),
      dust: (k) => smooth(hemY + 0.2, hemY, Y(k)) * 0.5,
    });
  }
  if (o.belted) {
    pieces.push({ surface: 'helper-tights', fabric: o.fabric, hem: 0.003, hides: false, slot: 3, fields: [h.below(y.waist + 0.02), h.above(y.waist - 0.02), h.noLegs, front, (k) => (h.isArm(k) ? -1 : 1)], offset: () => off + 0.012 });
  }
  if (o.lapel > 0) trims.push((mb) => (mb.slot = 3, lapels(ctx, mb, o, off + 0.017, buttonY, gorgeY, openAngle)));
  // uniform trim: a double row of brass buttons, gold piping round the hem and a standing collar band
  if (o.trim?.buttons === 'double' && ctx.lod <= 2) {
    // (on the jacket's surface: it stands up to ~1 cm off at the waist, so at the stock button offset they were inside it)
    const ys = [buttonY + 0.17, buttonY + 0.11, buttonY + 0.05, buttonY - 0.01].filter((yy) => yy > jacketBottom + 0.015);
    trims.push((mb) => { mb.slot = 5; for (const az of [-0.13, 0.13]) buttons(ctx, mb, ys, az, off + 0.017, o.trim!.color ?? '#d4a94a', 0.009, true); });
  }
  if (o.trim?.piping) {
    const pip = { ...o.fabric, color: o.trim.piping, color2: o.trim.piping, pattern: 'solid' as const, rough: 0.35, sheen: 0.5 };
    trims.push((mb) => { mb.slot = 5; hemBand(ctx, mb, pip, jacketBottom, off + 0.017, 0.01); });
  }
  if (ctx.lod <= 1 && o.open < 0.5 && !o.trim?.buttons && ['suitJacket', 'sportCoat', 'leisureJacket', 'overcoat', 'trench', 'uniformJacket', 'raincoat'].includes(o.kind)) {
    const high = o.kind === 'uniformJacket' && o.lapel === 0; // a closed uniform buttons to the neck; with lapels (ushers) it buttons at the waist
    const n = o.kind === 'overcoat' || o.kind === 'trench' || o.kind === 'raincoat' ? 3 : high ? 4 : 2;
    const ys = Array.from({ length: n }, (_, i) => buttonY - i * 0.1 + (high ? 0.2 : 0));
    trims.push((mb) => { mb.slot = 3; buttons(ctx, mb, ys, -0.02, off + 0.008, shade(o.fabric.color, 0.5), o.kind === 'overcoat' ? 0.011 : 0.0085, true); });
  }
}

/** Lower trouser legs as straight tubes continuing the shin (positions for leg vertices below mid-calf). */
const OLD_HEM = typeof location !== 'undefined' && location.search.includes('oldhem');
const OLD_CUT = typeof location !== 'undefined' && location.search.includes('oldcut');
const Y0 = (ctx: GarmentCtx, j: string) => ctx.shape.joints[JI[j] * 3 + 1];
/** hemR: the tube's radius at the hem (m; 0: as wide as at the knee), never tighter than the ankle */
function trouserTube(ctx: GarmentCtx, hemR = 0): { pos: Map<number, [number, number, number]>; nrm: Map<number, [number, number, number]>; fwd: Map<number, number>; skin: (k: number, js: number[], ws: number[], w: number) => boolean } {
  const { F, shape } = ctx;
  const P = shape.pos, J = shape.joints;
  const pos = new Map<number, [number, number, number]>(), fwd = new Map<number, number>(), nrm = new Map<number, [number, number, number]>();
  const Nb = F.normals.get('body')!;
  const calfJ = new Map<number, number>();
  const S0 = OLD_LEG ? 1.66 : 0.92, S1 = OLD_LEG ? 1.8 : 1.3;
  for (const side of ['l', 'r'] as const) {
    const part = side === 'l' ? PART.legL : PART.legR;
    const A = [J[JI[`calf_${side}`] * 3], J[JI[`calf_${side}`] * 3 + 1], J[JI[`calf_${side}`] * 3 + 2]];
    const B = [J[JI[`foot_${side}`] * 3], J[JI[`foot_${side}`] * 3 + 1], J[JI[`foot_${side}`] * 3 + 2]];
    const ax = [B[0] - A[0], B[1] - A[1], B[2] - A[2]], al = Math.hypot(ax[0], ax[1], ax[2]) || 1;
    const u = ax.map((v) => v / al);
    const loc = (k: number) => { const d = [P[k * 3] - A[0], P[k * 3 + 1] - A[1], P[k * 3 + 2] - A[2]]; const t = d[0] * u[0] + d[1] * u[1] + d[2] * u[2]; const r = [d[0] - u[0] * t, d[1] - u[1] * t, d[2] - u[2] * t]; return { t, r }; };
    // shin radius just above where the tube starts (the tube never gets narrower than the ankle bones)
    // (the ankle term uses a percentile just above the ankle bones: the heel would make every leg a bell)
    let R0 = 0, n0 = 0, Rk = 0, nk = 0; const ra: number[] = [];
    for (let k = 0; k < F.n; k++) {
      if (F.part[k] !== part) continue;
      const s = F.legS[k];
      if (s > 1.0 && s < 1.12) { Rk += Math.hypot(...loc(k).r); nk++; }
      if (s > 1.62 && s < 1.7) { R0 += Math.hypot(...loc(k).r); n0++; }
      if (s > 1.84 && s < 1.93) ra.push(Math.hypot(...loc(k).r));
    }
    ra.sort((a, b) => a - b);
    const Ra = ra.length ? ra[Math.floor(ra.length * 0.85)] : 0;
    R0 = Math.max(n0 ? R0 / n0 : 0.05, Ra + 0.003);
    // a straight leg falls from the knee: as wide at the hem as at the knee, never following the calf in and out
    Rk = nk ? Rk / nk : R0; const Rh = OLD_LEG ? R0 : hemR > 0 ? Math.max((ra[ra.length >> 1] ?? 0.04) + 0.004, hemR) /* (the median: the 85th percentile caught the heel, 6-9 cm, and made every leg a bell) */ : Math.max(R0, Rk);
    for (let k = 0; k < F.n; k++) {
      if (F.part[k] !== part || F.legS[k] < S0) continue;
      const { t, r } = loc(k);
      let rl = Math.hypot(r[0], r[1], r[2]);
      let dir = rl > 1e-5 ? r.map((v) => v / rl) : [0, 0, 1];
      // foot vertices ahead of the ankle: wrap onto the tube's front
      if (F.legS[k] > 2.0) { dir = [dir[0] * 0.4, 0, dir[2] * 0.4 + 0.6]; const l = Math.hypot(dir[0], dir[1], dir[2]) || 1; dir = dir.map((v) => v / l); rl = Rh; }
      const w = Math.min(1, Math.max(0, (F.legS[k] - S0) / (S1 - S0)));
      const ww = w * w * (3 - 2 * w);
      const tt = Math.min(t, al + 0.03);
      // cloth, not a rubber tube: a pressed crease front and back, soft uneven vertical folds,
      // and the break (fabric bunching where the hem rests on the shoe)
      const fx = -u[0] * u[2], fy = -u[1] * u[2], fz = 1 - u[2] * u[2], fl = Math.hypot(fx, fy, fz) || 1;
      const fa = [fx / fl, fy / fl, fz / fl], sa = [u[1] * fa[2] - u[2] * fa[1], u[2] * fa[0] - u[0] * fa[2], u[0] * fa[1] - u[1] * fa[0]];
      const phi = Math.atan2(dir[0] * sa[0] + dir[1] * sa[1] + dir[2] * sa[2], dir[0] * fa[0] + dir[1] * fa[1] + dir[2] * fa[2]);
      const crease = 0.0035 * (Math.exp(-((phi / 0.13) ** 2)) + 0.7 * Math.exp(-(((Math.abs(phi) - Math.PI) / 0.15) ** 2)));
      const seedF = side === 'l' ? 1.3 : 4.1;
      const folds = 0.0028 * Math.sin(phi * 3 + seedF + tt * 9) * Math.sin(tt * 14 + seedF * 2) + 0.0018 * Math.sin(phi * 5 - tt * 21 + seedF);
      const hemT = Math.max(0, Math.min(1, (tt - (al - 0.07)) / 0.07));
      const brk = 0.006 * hemT * Math.max(0, Math.cos(phi)) * (0.5 + 0.5 * Math.sin(tt * 110 + seedF));
      const Rt = OLD_LEG ? R0 : Math.max(Rk + (Rh - Rk) * Math.min(1, Math.max(0, F.legS[k] - 1)), F.legS[k] < 1.9 ? rl : 0);
      const rr = rl + (Rt + (crease + folds + brk) * Math.min(1, R0 / 0.05) - rl) * ww;
      const q: [number, number, number] = [A[0] + u[0] * tt + dir[0] * rr, A[1] + u[1] * tt + dir[1] * rr, A[2] + u[2] * tt + dir[2] * rr];
      // keep the original position where blending hasn't started
      pos.set(k, [P[k * 3] + (q[0] - P[k * 3]) * ww, P[k * 3 + 1] + (q[1] - P[k * 3 + 1]) * ww, P[k * 3 + 2] + (q[2] - P[k * 3 + 2]) * ww]);
      fwd.set(k, dir[2]);
      const nb = [Nb[k * 3] + (dir[0] - Nb[k * 3]) * ww, Nb[k * 3 + 1] + (dir[1] - Nb[k * 3 + 1]) * ww, Nb[k * 3 + 2] + (dir[2] - Nb[k * 3 + 2]) * ww];
      const nl = Math.hypot(nb[0], nb[1], nb[2]) || 1;
      nrm.set(k, [nb[0] / nl, nb[1] / nl, nb[2] / nl]);
      // the tube hangs from the shin: calf-skinned, so the hem doesn't fold with the toes
      if (F.legS[k] > 1.85) calfJ.set(k, JI[`calf_${side}`]);
    }
  }
  const skin = (k: number, js: number[], ws: number[], w: number) => { const j = calfJ.get(k); if (j === undefined) return false; js.push(j); ws.push(w); return true; };
  return { pos, nrm, fwd, skin };
}

// --- trims ---------------------------------------------------------------------------------------
/** Radial map of the torso (tights helper) for placing trims on the body surface. */
/** The neck alone (no trapezius/shoulders), around the neck joint: shirt collars stand on this. */
function neckRadius(ctx: GarmentCtx) { return torsoRadius(ctx, true); }

export function torsoRadius(ctx: GarmentCtx, neckOnly = false, src?: Map<number, [number, number, number]>) {
  const { F, shape } = ctx;
  const P = shape.pos, J = shape.joints;
  const NB = 48, y0 = neckOnly ? F.y.neck - 0.07 : F.y.crotch, y1 = F.y.neck + 0.08, NY = neckOnly ? 15 : 40;
  const r = new Float32Array(NB * NY);
  const T = F.tris('helper-tights', 0);
  // with a cloth surface (the drape), profile its own points; otherwise the tights helper
  const used = src ? new Set<number>(src.keys()) : new Set<number>(T);
  const cj = neckOnly ? JI.neck_01 : JI.spine_02, cx = J[cj * 3], cz = J[cj * 3 + 2];
  for (const k of used) {
    if (neckOnly ? F.part[k] !== PART.neck : F.part[k] !== PART.torso && F.part[k] !== PART.neck) continue;
    const q = src?.get(k), px = q ? q[0] : P[k * 3], py = q ? q[1] : P[k * 3 + 1], pz = q ? q[2] : P[k * 3 + 2];
    const yy = py; if (yy < y0 || yy > y1) continue;
    const a = Math.atan2(px - cx, pz - cz);
    const bi = Math.floor(((a / (2 * Math.PI) + 1) % 1) * NB), yi = Math.min(NY - 1, Math.floor(((yy - y0) / (y1 - y0)) * NY));
    const d = Math.hypot(px - cx, pz - cz);
    r[yi * NB + bi] = Math.max(r[yi * NB + bi], d);
  }
  // fill holes by neighbour averaging
  for (let it = 0; it < 6; it++) for (let yi = 0; yi < NY; yi++) for (let bi = 0; bi < NB; bi++) {
    if (r[yi * NB + bi] > 0) continue;
    let s = 0, n = 0;
    for (const [dy, db] of [[0, 1], [0, -1], [1, 0], [-1, 0]]) { const yy = yi + dy, bb = (bi + db + NB) % NB; if (yy < 0 || yy >= NY) continue; const v = r[yy * NB + bb]; if (v > 0) { s += v; n++; } }
    if (n) r[yi * NB + bi] = s / n;
  }
  /** Surface point at (height, azimuth) pushed out by `off`. */
  const at = (yy: number, a: number, off: number): [number, number, number] => {
    const fy = Math.min(NY - 1.001, Math.max(0, ((yy - y0) / (y1 - y0)) * NY - 0.5));
    const fb = (((a / (2 * Math.PI) + 1) % 1) * NB - 0.5 + NB) % NB;
    const y0i = Math.floor(fy), b0 = Math.floor(fb), ty = fy - y0i, tb = fb - b0;
    const g = (yi: number, bi: number) => r[Math.min(NY - 1, yi) * NB + (bi % NB)];
    const rr = (g(y0i, b0) * (1 - tb) + g(y0i, b0 + 1) * tb) * (1 - ty) + (g(y0i + 1, b0) * (1 - tb) + g(y0i + 1, b0 + 1) * tb) * ty;
    const d = rr + off;
    return [cx + Math.sin(a) * d, yy, cz + Math.cos(a) * d];
  };
  return { at, center: [cx, cz] as [number, number] };
}
export const torsoSkin = (ctx: GarmentCtx, yy: number, outJ: number[], outW: number[]) => {
  const J = ctx.shape.joints;
  const levels: [number, number][] = [[JI.pelvis, J[JI.pelvis * 3 + 1]], [JI.spine_01, J[JI.spine_01 * 3 + 1]], [JI.spine_02, J[JI.spine_02 * 3 + 1]], [JI.spine_03, J[JI.spine_03 * 3 + 1]], [JI.neck_01, J[JI.neck_01 * 3 + 1]]];
  let i = 0; while (i < levels.length - 2 && yy > levels[i + 1][1]) i++;
  const t = Math.min(1, Math.max(0, (yy - levels[i][1]) / (levels[i + 1][1] - levels[i][1])));
  mergeSkin([levels[i][0], levels[i + 1][0]], [1 - t, t], outJ, outW);
};

/** Builds a quad-strip ribbon: rows of points (each row = [outer…inner]) skinned along the torso. */
/**
 * A grid of rows as a cloth strip. With `thick` (m) it becomes a slab: a back face offset behind
 * the front along its normals and an edge band all round, so collars, lapels and ties have real
 * thickness and a rounded-reading edge instead of a paper cut-out.
 */
function ribbon(ctx: GarmentCtx, mb: MeshBuilder, rows: [number, number, number][][], m: MatData, flip = false, thick = 0, shade?: (col: number, w: number) => number) {
  const base = mb.count, i0 = mb.indexCount;
  const sj: number[] = [0, 0, 0, 0], sw: number[] = [0, 0, 0, 0];
  // shade: per-column colour factor (contact shadow / ambient occlusion where pieces meet)
  const shaded = (c: number, w: number): MatData => { const k = shade ? shade(c, w) : 1; return k === 1 ? m : { ...m, cA: m.cA.map((x) => x * k) as MatData['cA'], cB: m.cB.map((x) => x * k) as MatData['cB'] }; };
  for (const row of rows) row.forEach((p, c) => { torsoSkin(ctx, p[1], sj, sw); mb.vertex(p, null, sj, sw, shaded(c, row.length)); });
  const w = rows[0].length, h = rows.length;
  const quad = (a: number, b: number, d: number, e: number, f: boolean) => { if (f) { mb.tri(a, d, b); mb.tri(b, d, e); } else { mb.tri(a, b, d); mb.tri(b, e, d); } };
  for (let r = 0; r + 1 < h; r++) for (let c = 0; c + 1 < w; c++) { const a = base + r * w + c; quad(a, a + 1, a + w, a + w + 1, flip); }
  mb.computeNormals(base, mb.count, i0);
  if (thick <= 0) return;
  // back face: every front vertex pushed back along its normal, triangles reversed
  const back = mb.count, bi0 = mb.indexCount;
  for (let v = 0; v < w * h; v++) {
    const p = mb.posAt(base + v), n = mb.normalAt(base + v);
    torsoSkin(ctx, p[1], sj, sw);
    mb.vertex([p[0] - n[0] * thick, p[1] - n[1] * thick, p[2] - n[2] * thick], null, sj, sw, m);
  }
  for (let r = 0; r + 1 < h; r++) for (let c = 0; c + 1 < w; c++) { const a = back + r * w + c; quad(a, a + 1, a + w, a + w + 1, !flip); }
  // edge band round the boundary (front edge to back edge)
  const ring: number[] = [];
  for (let c = 0; c < w; c++) ring.push(c);
  for (let r = 1; r < h; r++) ring.push(r * w + w - 1);
  for (let c = w - 2; c >= 0; c--) ring.push((h - 1) * w + c);
  for (let r = h - 2; r >= 1; r--) ring.push(r * w);
  for (let i = 0; i < ring.length; i++) {
    const a = ring[i], b = ring[(i + 1) % ring.length];
    quad(base + a, base + b, back + a, back + b, !flip);
  }
  mb.computeNormals(back, mb.count, bi0);
}

function shirtCollar(ctx: GarmentCtx, mb: MeshBuilder, f: Fabric, point: number, off: number, backH: number, closed = false) {
  // stand (against the neck) → fold → fall (lying out over the collarbones), points spreading onto the chest
  const tr = torsoRadius(ctx), nr = neckRadius(ctx);
  const y = ctx.F.y;
  const m = fabricMat(f);
  void backH;
  for (const side of [1, -1]) {
    const rows: [number, number, number][][] = [];
    const steps = ctx.lod === 0 ? 14 : 8;
    for (let i = 0; i <= steps; i++) {
      const u = i / steps; // 0 = centre back … 1 = collar point
      // buttoned under a tie the stand closes at the throat; worn open the neckline drops at the front
      const a = side * (Math.PI - u * (Math.PI - (closed ? 0.04 : 0.1)));
      // the back of the band sits up on the neck (it hides the nape); it drops toward the front
      const baseY = y.neck + 0.012 * (1 - u) - 0.004 - (closed ? 0.008 : 0.035) * u * u;
      const foldY = baseY + 0.034 - 0.01 * u;                // stand ~3.4 cm at the back (oversight: ~3.5)
      // fall depth 40 mm at the back; `point` is the whole point length at the tip (1970s: 70–125 mm)
      const leaf = 0.036 + 0.004 * u + (u > 0.6 ? ((u - 0.6) / 0.4) ** 1.4 * Math.max(0, point - 0.046) : 0);
      const spread = u > 0.6 ? (u - 0.6) * 0.4 * side : 0;
      const standBase = nr.at(baseY, a, off + 0.001);
      const fold = nr.at(foldY, a, off + 0.004);
      // the fall folds down over the stand and hugs it (outer edge only a little proud of the neck);
      // only the points flare out onto the chest. It never goes inside the body below.
      // rotate outward (keeping the fall's length) until its edge clears the body below
      let flare = 0.12 + 0.8 * Math.max(0, (u - 0.6) / 0.4), outer: [number, number, number] = fold;
      const ra = a + spread;
      for (let it = 0; it < 12; it++, flare *= 1.35) {
        const dir = [Math.sin(ra) * flare, -1, Math.cos(ra) * flare], dl = Math.hypot(dir[0], dir[1], dir[2]);
        outer = [fold[0] + (dir[0] / dl) * leaf, fold[1] + (dir[1] / dl) * leaf, fold[2] + (dir[2] / dl) * leaf];
        // around the neck the fall only has to clear the stand; the points must clear the chest
        if (u <= 0.75) {
          const sc = nr.center;
          // clear the stand base, but never ask for more than the fall can reach (at the nape the
          // neck flares into the trapezius faster than a 4 cm fall can follow: it would go flat)
          const rf = Math.hypot(fold[0] - sc[0], fold[2] - sc[1]), rb = Math.hypot(standBase[0] - sc[0], standBase[2] - sc[1]);
          // a folded collar's fall hangs close over its stand: just proud of the fold line
          if (Math.hypot(outer[0] - sc[0], outer[2] - sc[1]) >= Math.min(rb + 0.004, rf + 0.007) || flare > 0.3 + 0.6 * u) break;
        } else {
          const sc = tr.center, surf = tr.at(outer[1], Math.atan2(outer[0] - sc[0], outer[2] - sc[1]), off + 0.006);
          if (Math.hypot(outer[0] - sc[0], outer[2] - sc[1]) >= Math.hypot(surf[0] - sc[0], surf[2] - sc[1])) break;
        }
      }
      // soft roll: the stand rises against the neck, rolls over a rounded top (not a crease) and the
      // fall bulges a little before its edge turns back toward the body (cloth folded over itself)
      const rad: [number, number, number] = [Math.sin(ra), 0, Math.cos(ra)];
      const L = (p: [number, number, number], q: [number, number, number], t: number): [number, number, number] => [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t, p[2] + (q[2] - p[2]) * t];
      const add = (p: [number, number, number], d: [number, number, number], k: number): [number, number, number] => [p[0] + d[0] * k, p[1] + d[1] * k, p[2] + d[2] * k];
      const fallDir: [number, number, number] = [outer[0] - fold[0], outer[1] - fold[1], outer[2] - fold[2]];
      const s1 = add(L(standBase, fold, 0.45), rad, 0.0006);
      const s2 = add(L(standBase, fold, 0.82), rad, 0.0018);
      const apex = add(add(fold, rad, 0.0045), [0, 1, 0], 0.0022);
      const f1 = add(add(fold, fallDir, 0.12), rad, 0.0068);
      const f2 = add(add(fold, fallDir, 0.5), rad, 0.0042);
      const f3 = add(add(fold, fallDir, 0.86), rad, 0.0012);
      rows.push(ctx.lod <= 1 ? [outer, f3, f2, f1, apex, s2, s1, standBase] : [outer, f2, apex, standBase]);
    }
    // contact shadow where the stand meets the neck (last column), soft toward the fold
    ribbon(ctx, mb, rows, m, side < 0, ctx.lod <= 1 ? 0.0025 : 0, (c, w) => (c === w - 1 ? 0.7 : c === w - 2 ? 0.86 : 1));
  }
}

/** Small domed buttons on the torso front (az ≈ 0), skinned to the spine. */
/** The outermost already-built vertex near (height yy, azimuth a) round (cx, cz): the garment surface itself, for trims that
 *  sit on an outer layer (a jacket stands up to ~5 cm further out than the draped torso profile at the bust). */
function builtRadius(mb: MeshBuilder, cx: number, cz: number, yy: number, a: number, maxR = Infinity, slot = 3): { r: number; v: number } {
  // a horizontal ray from the torso axis at height yy toward azimuth a, against the outer layer's built triangles (slot 3;
  // its vertices are 2-3 cm apart at close LODs, so a vertex search missed the surface between them): the outermost hit
  const B = mb as unknown as { pos: { a: Float32Array }; sl: { a: Float32Array }; idx: { a: Uint32Array; n: number } }, P = B.pos.a, SL = B.sl.a, I = B.idx.a;
  const dx = Math.sin(a), dz = Math.cos(a);
  let best = 0, bv = -1;
  for (let i = 0; i < B.idx.n; i += 3) {
    const i0 = I[i], i1 = I[i + 1], i2 = I[i + 2];
    if (SL[i0] !== slot || SL[i1] !== slot || SL[i2] !== slot) continue;
    const y0 = P[i0 * 3 + 1], y1 = P[i1 * 3 + 1], y2 = P[i2 * 3 + 1];
    if (Math.min(y0, y1, y2) > yy || Math.max(y0, y1, y2) < yy) continue;
    const ax = P[i0 * 3], az0 = P[i0 * 3 + 2];
    const e1x = P[i1 * 3] - ax, e1y = y1 - y0, e1z = P[i1 * 3 + 2] - az0, e2x = P[i2 * 3] - ax, e2y = y2 - y0, e2z = P[i2 * 3 + 2] - az0;
    const px = -dz * e2y, py = dz * e2x - dx * e2z, pz = dx * e2y, det = e1x * px + e1y * py + e1z * pz;
    if (Math.abs(det) < 1e-12) continue;
    const inv = 1 / det, sx = cx - ax, sy = yy - y0, sz = cz - az0, u = (sx * px + sy * py + sz * pz) * inv;
    if (u < 0 || u > 1) continue;
    const qx = sy * e1z - sz * e1y, qy = sz * e1x - sx * e1z, qz = sx * e1y - sy * e1x, v = (dx * qx + dz * qz) * inv;
    if (v < 0 || u + v > 1) continue;
    const t = (e2x * qx + e2y * qy + e2z * qz) * inv;
    if (t > best && t < maxR) { best = t; bv = 1 - u - v >= Math.max(u, v) ? i0 : u >= v ? i1 : i2; }
  }
  return { r: best, v: bv };
}
/** A built vertex's skin (joints, weights): a trim on a garment moves with that garment, not with the spine at its height. */
function builtSkin(mb: MeshBuilder, v: number, outJ: number[], outW: number[]) {
  const B = mb as unknown as { sj: { a: Float32Array }; sw: { a: Float32Array } };
  for (let q = 0; q < 4; q++) { outJ[q] = B.sj.a[v * 4 + q]; outW[q] = B.sw.a[v * 4 + q]; }
}

function buttons(ctx: GarmentCtx, mb: MeshBuilder, ys: number[], az: number, off: number, color: string, r: number, onBuilt = false) {
  const tr = torsoRadius(ctx, false, (ctx as GarmentCtx & { drape?: Map<number, [number, number, number]> }).drape); // on the cloth surface, not the body
  const m = fabricMat({ color, color2: color, pattern: 'solid', scale: 0.02, rough: 0.3, sheen: 0, fade: 0, dirt: 0 } as Fabric, KIND.leather);
  const sj = [0, 0, 0, 0], sw = [0, 0, 0, 0];
  const seg = ctx.lod === 0 ? 10 : 6;
  for (const yy of ys) {
    let c = tr.at(yy, az, off);
    // on an outer layer: on the built garment's own surface (2.5 mm proud), never inside it
    let hit = -1;
    if (onBuilt) { const rc = Math.hypot(c[0] - tr.center[0], c[2] - tr.center[1]), b = builtRadius(mb, tr.center[0], tr.center[1], yy, az, rc + 0.08); hit = b.v; if (b.r + 0.0015 > rc) c = [tr.center[0] + Math.sin(az) * (b.r + 0.0015), yy, tr.center[1] + Math.cos(az) * (b.r + 0.0015)]; }
    const n = [Math.sin(az), 0, Math.cos(az)], t = [Math.cos(az), 0, -Math.sin(az)];
    torsoSkin(ctx, yy, sj, sw);
    if (hit >= 0) builtSkin(mb, hit, sj, sw);
    const base = mb.count;
    mb.vertex([c[0] + n[0] * 0.0025, c[1], c[2] + n[2] * 0.0025], n, sj, sw, m);
    for (let i = 0; i < seg; i++) {
      const a = (i / seg) * Math.PI * 2, ca = Math.cos(a) * r, sa = Math.sin(a) * r;
      const p = [c[0] + t[0] * ca, c[1] + sa, c[2] + t[2] * ca];
      const nn = [n[0] * 0.6 + t[0] * Math.cos(a) * 0.8, Math.sin(a) * 0.8, n[2] * 0.6 + t[2] * Math.cos(a) * 0.8];
      mb.vertex(p, nn, sj, sw, m);
    }
    for (let i = 0; i < seg; i++) mb.tri(base, base + 1 + i, base + 1 + ((i + 1) % seg));
  }
}

/** A thin seam/placket line down the front at azimuth az, from y0 down to y1. */
function frontLine(ctx: GarmentCtx, mb: MeshBuilder, f: Fabric, az: number, y0: number, y1: number, off: number) {
  const tr = torsoRadius(ctx, false, (ctx as GarmentCtx & { drape?: Map<number, [number, number, number]> }).drape);
  const m = fabricMat({ ...f, color: shade(f.color, 0.62), color2: shade(f.color2, 0.62) });
  const rows: [number, number, number][][] = [];
  const n = 10;
  for (let i = 0; i <= n; i++) { const yy = y0 + (y1 - y0) * (i / n); rows.push([tr.at(yy, az - 0.008, off), tr.at(yy, az + 0.008, off)]); }
  ribbon(ctx, mb, rows, m);
}
const shade = (hex: string, k: number) => '#' + [1, 3, 5].map((i) => Math.round(parseInt(hex.slice(i, i + 2), 16) * k).toString(16).padStart(2, '0')).join('');

function neckBand(ctx: GarmentCtx, mb: MeshBuilder, f: Fabric, off: number, h: number) {
  const tr = torsoRadius(ctx), y = ctx.F.y;
  const rows: [number, number, number][][] = [];
  for (let i = 0; i <= 24; i++) { const a = -Math.PI + (i / 24) * 2 * Math.PI; rows.push([tr.at(y.neck + h, a, off - 0.004), tr.at(y.neck - 0.01, a, off)]); }
  ribbon(ctx, mb, rows, fabricMat(f), true);
}

/** A band round the torso at hem height (piping, h tall), on the cloth surface. */
/** a dress's skirt starts this far over the waist, eased onto the bodice (?dresstop= cm): from 2 cm its top edge stood off the
 *  flat bodice as a crease round the waist (the nurse, board 112) */
/** ?chestshave= mm: how far the LOD 0 drape may shave the front of the chest */
const CHEST_SHAVE = (typeof location !== 'undefined' && location.search.includes('chestshave=') ? +new URLSearchParams(location.search).get('chestshave')! : 6) / 1000;
/** ?drapen0: offsets along the body's normals (the old way) */
const DRAPE_N = !(typeof location !== 'undefined' && location.search.includes('drapen0'));
/** Taubin passes for the LOD 0 drape (?drapeit=): the full-resolution body needs ~3x LOD 1's to smooth the same physical
 *  size away (at 40 a nipple survived under a shirt) */
const DRAPE_IT0 = typeof location !== 'undefined' && location.search.includes('drapeit=') ? +new URLSearchParams(location.search).get('drapeit')! : 120;
const DRAPE_DBG = typeof location !== 'undefined' && location.search.includes('drapedbg') ? { n: 0, f: 0, minD: 0 } : null;
/** ?shouldershave= mm: how far the LOD 0 drape may bring the shoulder caps in */
const SHOULDER_SHAVE = (typeof location !== 'undefined' && location.search.includes('shouldershave=') ? +new URLSearchParams(location.search).get('shouldershave')! : 12) / 1000;
const ARM_DRAPE = !(typeof location !== 'undefined' && location.search.includes('armdrape0'));
const SHOULDER_DRAPE = !(typeof location !== 'undefined' && location.search.includes('shoulderdrape0'));
const WAISTBAND = !(typeof location !== 'undefined' && location.search.includes('nowaistband'));
const DRESS_SKIRT_TOP = (typeof location !== 'undefined' && location.search.includes('dresstop=') ? +new URLSearchParams(location.search).get('dresstop')! : 6) / 100;

function hemBand(ctx: GarmentCtx, mb: MeshBuilder, f: Fabric, hemY: number, off: number, h: number) {
  const tr = torsoRadius(ctx, false, (ctx as GarmentCtx & { drape?: Map<number, [number, number, number]> }).drape);
  const rows: [number, number, number][][] = [];
  const [cx, cz] = tr.center;
  const on = (yy: number, a: number, o: number): [number, number, number] => { const p = tr.at(yy, a, o), rp = Math.hypot(p[0] - cx, p[2] - cz), rb = builtRadius(mb, cx, cz, yy, a, rp + 0.06).r + 0.0015; return rb > rp ? [cx + Math.sin(a) * rb, yy, cz + Math.cos(a) * rb] : p; };
  for (let i = 0; i <= 32; i++) { const a = -Math.PI + (i / 32) * 2 * Math.PI; rows.push([on(hemY + h, a, off), on(hemY, a, off + 0.001)]); }
  ribbon(ctx, mb, rows, fabricMat(f), true);
}

function dressBand(ctx: GarmentCtx, mb: MeshBuilder, f: Fabric, off: number) {
  const tr = torsoRadius(ctx, true), y = ctx.F.y;
  const H: [number, number][] = [[0.016, off + 0.004], [0.004, off + 0.003], [-0.02, off + 0.002], [-0.045, off + 0.001], [-0.068, off]];
  const rows: [number, number, number][][] = [];
  for (let i = 0; i <= 32; i++) { const a = -Math.PI + (i / 32) * 2 * Math.PI; rows.push(H.map(([dy, o]) => tr.at(y.neck + dy, a, o))); }
  ribbon(ctx, mb, rows, fabricMat(f), true);
}

function lapels(ctx: GarmentCtx, mb: MeshBuilder, o: OuterDesc, off: number, buttonY: number, gorgeY: number, openAngle: (y: number) => number) {
  const tr = torsoRadius(ctx, false, (ctx as GarmentCtx & { drape?: Map<number, [number, number, number]> }).drape);
  // on the coat's built surface (raycast, slot 3), never inside it: on the draped profile a faceted coat front cut through
  // the lapels and they read as torn (the doctor, board 115)
  const onCoat = (yy: number, a: number, o: number, gap: number): [number, number, number] => {
    const p = tr.at(yy, a, o), [cx, cz] = tr.center, rp = Math.hypot(p[0] - cx, p[2] - cz), b = builtRadius(mb, cx, cz, yy, a, rp + 0.06);
    return b.v >= 0 && b.r + gap > rp ? [cx + Math.sin(a) * (b.r + gap), yy, cz + Math.cos(a) * (b.r + gap)] : p;
  };
  const lc = o.trim?.lapelColor;
  const m = fabricMat(lc ? { ...o.fabric, color: lc, color2: lc, pattern: 'solid', sheen: 0.6, rough: 0.35 } : o.fabric);
  const y = ctx.F.y;
  for (const side of [1, -1]) {
    const rows: [number, number, number][][] = [];
    const steps = 12;
    for (let i = 0; i <= steps; i++) {
      const u = i / steps;
      const yy = buttonY + (gorgeY - buttonY) * u;
      const edge = openAngle(yy) * side;
      // lapel width profile: grows from the button to a peak at ~75%, then the notch
      const w = o.lapel * (u < 0.8 ? Math.pow(u / 0.8, 0.8) : 1 - (u - 0.8) / 0.2 * 0.55);
      const r = 0.15;
      const inner = onCoat(yy, edge, off + 0.002, 0.002);
      const outer = onCoat(yy - w * 0.15, edge + side * (w / r), off + 0.003, 0.003);
      rows.push([outer, [(outer[0] + inner[0]) / 2, (outer[1] + inner[1]) / 2, (outer[2] + inner[2]) / 2], inner]);
    }
    // collar continues around the back
    for (let i = 1; i <= 8; i++) {
      const u = i / 8;
      const a = side * (openAngle(gorgeY) + u * (Math.PI - openAngle(gorgeY)));
      // a jacket collar stands up the neck over the shirt collar (about 1.5 cm of shirt shows above
      // it at the back), rolling over to the fall that lies on the shoulders
      const nr = neckRadius(ctx), k = Math.min(1, u * 1.6);
      const top = nr.at(y.neck + 0.024 * k + 0.01 * (1 - k), a, 0.028);
      const low = tr.at(y.neck - 0.035 + u * 0.01, a, off + 0.006);
      const roll: [number, number, number] = [(top[0] + low[0]) / 2, (top[1] + low[1]) / 2 + 0.004, (top[2] + low[2]) / 2];
      const rr = Math.hypot(roll[0] - nr.center[0], roll[2] - nr.center[1]), rk = (rr + 0.006) / rr;
      rows.push([low, [nr.center[0] + (roll[0] - nr.center[0]) * rk, roll[1], nr.center[1] + (roll[2] - nr.center[1]) * rk], top]);
    }
    // a soft AO line along the jacket collar's top edge, where it meets the shirt collar
    ribbon(ctx, mb, rows, m, side > 0, ctx.lod <= 1 ? 0.004 : 0, (c, w) => (c === w - 1 ? 0.62 : 1));
  }
}

function tie(ctx: GarmentCtx, mb: MeshBuilder, t: Fabric & { width: number; bow?: boolean }, off: number) {
  // the long tie lies on the built shirt (slot 1) where a ray finds it: on the draped profile it stood clear of a faceted
  // shirt front and read as floating (the guard, board 115)
  const trS = torsoRadius(ctx, false, (ctx as GarmentCtx & { drape?: Map<number, [number, number, number]> }).drape);
  const onShirt = (yy: number, a: number, o: number, gap: number): [number, number, number] => {
    const p = trS.at(yy, a, o), [cx, cz] = trS.center, b = builtRadius(mb, cx, cz, yy, a, Math.hypot(p[0] - cx, p[2] - cz) + 0.05, 1);
    return b.v >= 0 ? [cx + Math.sin(a) * (b.r + gap), yy, cz + Math.cos(a) * (b.r + gap)] : p;
  };
  const tr = torsoRadius(ctx, false, (ctx as GarmentCtx & { drape?: Map<number, [number, number, number]> }).drape);
  const y = ctx.F.y;
  const m = fabricMat(t, KIND.cloth);
  if (t.bow) {
    // a bow tie at the collar: two wings pinched at a knot (ushers, bellhops), ~10 cm across, 4 cm tall at the tips
    const yc = y.neck - 0.004, r = 0.16, half = t.width / 2;
    const cols = 9, rows: [number, number, number][][] = [];
    for (let i = 0; i <= cols; i++) {
      const u = i / cols * 2 - 1, au = Math.abs(u), hh = 0.006 + 0.016 * Math.pow(au, 0.8);
      rows.push([tr.at(yc + hh, (u * half) / r, off + 0.012 - au * 0.004), tr.at(yc - hh, (u * half) / r, off + 0.012 - au * 0.004)]);
    }
    ribbon(ctx, mb, rows, m, false, 0.006);
    return;
  }
  const top = y.neck + 0.005, bottom = y.waist + 0.03;
  const rows: [number, number, number][][] = [];
  const steps = 14;
  for (let i = 0; i <= steps; i++) {
    const u = i / steps;
    const yy = top + (bottom - top) * u;
    const w = (u < 0.05 ? 0.035 : 0.03 + (t.width - 0.03) * Math.pow(u, 0.7)) / 2;
    const r = 0.16;
    if (i === steps) { rows.push([onShirt(yy - w * 0.9, 0, off + 0.006, 0.006), onShirt(yy - w * 0.9, 0, off + 0.006, 0.006)]); continue; }
    rows.push([onShirt(yy, -w / r, off + 0.004 + u * 0.004, 0.004 + u * 0.003), onShirt(yy, w / r, off + 0.004 + u * 0.004, 0.004 + u * 0.003)]);
  }
  ribbon(ctx, mb, rows, m, false, ctx.lod <= 1 ? 0.005 : 0);
  // the knot: a tapered four-in-hand block under the collar points, proud of the blade
  if (ctx.lod <= 1) {
    const krows: [number, number, number][][] = [];
    for (let i = 0; i <= 4; i++) {
      const u = i / 4, yy = top - 0.004 - u * 0.04, hw = (0.024 - u * 0.007) / 0.16;
      krows.push([tr.at(yy, -hw, off + 0.016 - u * 0.004), tr.at(yy, 0, off + 0.02 - u * 0.004), tr.at(yy, hw, off + 0.016 - u * 0.004)]);
    }
    ribbon(ctx, mb, krows, m, false, 0.012);
  }
}

/**
 * Body LOD that tight garments are cut from: heroes use LOD1 (15k) so shirts shade smoothly
 * (LOD2's facets read as rounded blobs on the chest: the male "bust"); others one step coarser.
 */
const SHIRT_BACK = typeof location !== 'undefined' && location.search.includes('shirtback');
/** the most a cut-loop vertex may move when its loop is relaxed (m) */
const LOOP_CAP = 0.004;
const LOOP_CAP_OFF = typeof location !== 'undefined' && location.search.includes('noloopcap');
/** Which body LOD a character LOD cuts its garments from. LOD 0 took the 15k body (1), whose chest detail (nipples, pectoral
 *  edges) printed through every shirt; the 7k body (2) keeps the silhouette and drops that relief (?glod0= to compare) */
const GLOD0 = typeof location !== 'undefined' && location.search.includes('glod0=') ? +new URLSearchParams(location.search).get('glod0')! : 2;
export function garmentBodyLod(lod: number) { return lod === 0 ? GLOD0 : lod === 1 && !OLD_CLOTH_LOD ? 2 : Math.min(4, lod + 2); } // (LOD 1 on the body's LOD 3 read as crumpled, faceted shells in the near ring: oversight on board 135; ?oldclothlod)
const OLD_CLOTH_LOD = typeof location !== 'undefined' && location.search.includes('oldclothlod');

/** ?oldjeans: our own trouser legs as they were (the calf's shape down to the shin, then a bell) */
const OLD_LEG = typeof location !== 'undefined' && location.search.includes('oldjeans');
/** Denim's second colour carries its side seams instead (render/materials.ts pattern 11): how far in front of or behind the
 *  leg's axis a point is, and whether it is on a leg at all. */
export function denimSeam(J: ArrayLike<number>, q: ArrayLike<number>): [number, number, number] {
  const s = q[0] >= J[JI.pelvis * 3] ? 'l' : 'r', H = JI[`thigh_${s}`] * 3, K = JI[`calf_${s}`] * 3, A = JI[`foot_${s}`] * 3, y = q[1];
  const [a, b] = y > J[K + 1] ? [H, K] : [K, A], t = Math.min(1.2, Math.max(0, (J[a + 1] - y) / Math.max(1e-3, J[a + 1] - J[b + 1])));
  const on = Math.min(1, Math.max(0, (J[H + 1] + 0.06 - y) / 0.03));
  return [Math.min(1, Math.max(0, 0.5 + 6 * (q[2] - J[a + 2] - (J[b + 2] - J[a + 2]) * t))), on, 0];
}
/** Emits one clipped piece into the builder; returns the fields used for hiding body skin. */
export function emitPiece(ctx: GarmentCtx, mb: MeshBuilder, p: PieceSpec) {
  const { model, shape, F } = ctx;
  // Close LODs cut tight garments from the (denser, smoother) body surface itself; far LODs
  // use the low-poly tights helper. Normals always come from the smooth LOD0 surface.
  const useBody = p.surface === 'helper-tights' && ctx.lod <= 2;
  const surface = useBody ? 'body' : p.surface;
  // body LODs: 0 full, 1 15k, 2 7k, 3 2.6k, 4 900 (character LOD n skins with body n+1)
  const tris = F.tris(surface, useBody ? garmentBodyLod(ctx.lod) : surface === 'body' ? Math.min(4, ctx.lod + 1) : ctx.lod);
  const N = F.normals.get(surface)!;
  const res = clipSurface(tris, p.fields);
  const P = shape.pos;
  const offCache = new Map<number, number>();
  const offOf = (k: number) => { let o = offCache.get(k); if (o === undefined) { o = p.offset(k); offCache.set(k, o); } return o; };
  mb.slot = p.slot ?? 1;
  const base = mb.count, i0 = mb.indexCount;
  const sj = [0, 0, 0, 0], sw = [0, 0, 0, 0];
  const js: number[] = [], ws: number[] = [];
  const disp = [0, 0, 0];
  // fold mask for the cloth shader (uv = [strength, ring coordinate]): concentric creases round
  // the elbows and the backs of the knees, horizontal bunching at the waist
  const J = shape.joints, jp = (n: string) => [J[JI[n] * 3], J[JI[n] * 3 + 1], J[JI[n] * 3 + 2]];
  const elbows = [jp('lowerarm_l'), jp('lowerarm_r')], knees = [jp('calf_l'), jp('calf_r')];
  const waistY = F.y.waist;
  const folds = (q: number[]): [number, number] => {
    let best = 0, coord = 0;
    for (const e of elbows) { const d = Math.hypot(q[0] - e[0], q[1] - e[1], q[2] - e[2]); const w = 1 - smooth(0.03, 0.1, d); if (w > best) { best = w; coord = d; } }
    for (const k of knees) { const d = Math.hypot(q[0] - k[0], q[1] - k[1], q[2] - k[2]); const w = (1 - smooth(0.04, 0.12, d)) * (q[2] < k[2] + 0.02 ? 1 : 0.4); if (w > best) { best = w; coord = d; } }
    const dw = Math.abs(q[1] - waistY); const ww = (1 - smooth(0.02, 0.07, dw)) * 0.7; if (ww > best) { best = ww; coord = q[1]; }
    return [best, coord];
  };
  const resolve = (v: { ids: number[]; w: number[] }, extraOff: number) => {
    const pos = [0, 0, 0];
    js.length = 0; ws.length = 0;
    let dust = 0, sweat = 0, wear = 0;
    for (let i = 0; i < v.ids.length; i++) {
      const k = v.ids[i], w = v.w[i];
      const o = offOf(k) + extraOff;
      const bp = p.basePos?.get(k);
      const bn = p.baseNormal?.get(k);
      for (let c = 0; c < 3; c++) pos[c] += ((bp ? bp[c] : P[k * 3 + c]) + (bn ? bn[c] : N[k * 3 + c]) * o) * w;
      if (p.disp) { p.disp(k, disp); for (let c = 0; c < 3; c++) pos[c] += disp[c] * w; }
      if (!p.skin?.(k, js, ws, w)) for (let c = 0; c < 4; c++) { const ww = model.skinW[k * 4 + c]; if (ww) { js.push(model.skinJ[k * 4 + c]); ws.push((ww / 255) * w); } }
      if (p.dust) dust += p.dust(k) * w;
      if (p.sweat) sweat += p.sweat(k) * w;
      if (p.wear) wear += p.wear(k) * w;
    }
    mergeSkin(js, ws, sj, sw);
    const m = fabricMat(p.fabric, p.kind ?? KIND.cloth, sweat);
    m.m1[2] = Math.min(1, p.fabric.dirt * (0.5 + dust) + dust * 0.25);
    if (p.fabric.pattern === 'denim') m.cB = denimSeam(J, pos);
    if (wear > 0) m.m1[1] = Math.min(1, m.m1[1] + wear);
    return mb.vertex(pos, null, sj, sw, m, p.kind === undefined || p.kind === KIND.cloth ? folds(pos) : [0, 0]);
  };
  const map = res.verts.map((v) => resolve(v, 0));
  for (let i = 0; i < res.tris.length; i += 3) mb.tri(map[res.tris[i]], map[res.tris[i + 1]], map[res.tris[i + 2]]);
  // hem bands: turn every cut edge inwards by the cloth thickness
  const bEdges = boundaryEdges(res.tris);
  const inner = new Map<number, number>();
  if (p.hem > 0) {
    const innerOf = (vi: number) => { let j = inner.get(vi); if (j === undefined) { j = resolve(res.verts[vi], -p.hem); inner.set(vi, j); } return j; };
    for (const [a, b] of bEdges) {
      const ia = innerOf(a), ib = innerOf(b);
      mb.tri(map[b], map[a], ia); mb.tri(map[b], ia, ib);
    }
  }
  // finished edges: the cut follows the body's triangles and zigzags; relax each cut loop along
  // itself (the outer surface and its hem band move together), so hems read as clean seams
  {
    const nb = new Map<number, number[]>();
    for (const [a, b] of bEdges) { (nb.get(a) ?? nb.set(a, []).get(a)!).push(b); (nb.get(b) ?? nb.set(b, []).get(b)!).push(a); }
    const orig = new Map<number, [number[], number[] | null]>();
    for (const v of nb.keys()) { const iv = inner.get(v); orig.set(v, [mb.posAt(map[v]), iv === undefined ? null : mb.posAt(iv)]); }
    // Taubin (shrink/inflate alternating): 6 plain passes left visible zigzag on sleeve hems, and more
    // plain passes would shrink the openings
    // (not on the simplified bodies: a cuff there is six or eight points, and smoothing pulled it into a torn edge, up to 3 cm; the cut itself is level)
    for (let it = 0; it < (ctx.lod >= 2 && !OLD_HEM ? 0 : 16); it++) {
      const moves: [number, number[]][] = [];
      const f = it % 2 === 0 ? 0.5 : -0.53;
      for (const [v, ns] of nb) {
        if (ns.length !== 2) continue;
        const pv = mb.posAt(map[v]), pa = mb.posAt(map[ns[0]]), pb = mb.posAt(map[ns[1]]);
        moves.push([v, [0, 1, 2].map((c) => ((pa[c] + pb[c]) * 0.5 - pv[c]) * f)]);
      }
      for (const [v, d] of moves) {
        for (const vi of [map[v], inner.get(v)]) { if (vi === undefined) continue; const q = mb.posAt(vi); mb.setPos(vi, [q[0] + d[0], q[1] + d[1], q[2] + d[2]]); }
      }
    }
    // a long sleeve's cuff there goes onto a ring round the wrist: the body's few triangles run from the elbow straight to the thumb, and the opening cut
    // from them folded into a slit
    if (ctx.lod >= 2 && !OLD_HEM && p.cuff) for (const s of ['l', 'r']) {
      const e = jp(`lowerarm_${s}`), h = jp(`hand_${s}`), D = [0, 1, 2].map((c) => h[c] - e[c]), l2 = D[0] ** 2 + D[1] ** 2 + D[2] ** 2, to = p.cuff - 1.03;
      for (const v of nb.keys()) {
        const q = mb.posAt(map[v]), d = [0, 1, 2].map((c) => q[c] - e[c]), at = (d[0] * D[0] + d[1] * D[1] + d[2] * D[2]) / l2; if (at < 0.6 || at > 1.4) continue;
        const r = [0, 1, 2].map((c) => d[c] - D[c] * at), l = Math.hypot(r[0], r[1], r[2]); if (l > 0.09 || l < 1e-4) continue;
        for (const [vi, R] of [[map[v], 0.033 + (p.slot === 3 ? 0.004 : 0)], [inner.get(v), 0.029]] as [number | undefined, number][]) if (vi !== undefined) mb.setPos(vi, [0, 1, 2].map((c) => e[c] + D[c] * to + (r[c] / l) * R) as [number, number, number]);
      }
    }
    // a loop over a concave patch relaxes into chords that leave the surface: the shirt's armhole under a jacket
    // (sleeves cut away) flew out through the jacket's back as pale shards. Cap each loop vertex's total move.
    if (!LOOP_CAP_OFF && !(ctx.lod >= 2 && !OLD_HEM)) for (const v of nb.keys()) {
      const o0 = orig.get(v)!;
      for (const vi of [map[v], inner.get(v)]) {
        if (vi === undefined) continue;
        const q = mb.posAt(vi), o = vi === map[v] ? o0[0] : o0[1]; if (!o) continue;
        const d = [q[0] - o[0], q[1] - o[1], q[2] - o[2]], l = Math.hypot(d[0], d[1], d[2]);
        if (l > LOOP_CAP) { const f = LOOP_CAP / l; mb.setPos(vi, [o[0] + d[0] * f, o[1] + d[1] * f, o[2] + d[2] * f]); }
      }
    }
  }
  mb.computeNormals(base, mb.count, i0);
  return res;
}
