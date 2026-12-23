/**
 * Horse skeleton (ours, generated): rest positions in metres, model space. The horse faces -z, +y is up,
 * +x is its right (the same frame as the cars: yaw 0 heads -z). Ground is y = 0 under the hooves.
 *
 * Every bone is built with an identity rest rotation, so a bone's direction is implied by where its
 * child sits. The gait solver (gait.ts) works in model space and turns directions into local rotations.
 *
 * Two builds: 'light' (a 16-hand riding/police type, about 1.62 m at the withers) and 'draft' (the
 * heavier carriage type: taller, deeper, thicker legs, bigger hooves).
 */
export type HorseBuild = 'light' | 'draft';
export type V3 = [number, number, number];

/**
 * The face's length: points more than 0.2 m down the face from the poll are moved further down it, so the
 * head is long and tapered for its neck. `headStretch` maps a rest offset from the poll (dy, dz, unscaled)
 * to where it now sits; body, tack, gait and coat all go through it so they stay in register.
 */
export const HEAD_STRETCH = 0.2;
export function headStretch(dy: number, dz: number): [number, number] {
  const a = -0.835 * dy - 0.551 * dz, f = 0.551 * dy - 0.835 * dz;
  const a2 = a + Math.max(0, a - 0.2) * HEAD_STRETCH;
  return [-0.835 * a2 + 0.551 * f, -0.551 * a2 - 0.835 * f];
}

export interface BoneDef { name: string; parent: number; pos: V3 }

export const LEGS = ['FL', 'FR', 'HL', 'HR'] as const;
export type LegId = (typeof LEGS)[number];

/** Bone indices (the same for both builds). */
export const B = {
  root: 0, pelvis: 1, spine1: 2, spine2: 3, chest: 4, neck1: 5, neck2: 6, neck3: 7, head: 8, jaw: 9, earL: 10, earR: 11,
  tail1: 12, tail2: 13, tail3: 14, tail4: 15, tail5: 16,
} as const;
/** Per leg: [upper0, upper1, mid, cannon, pastern, hoof]. Fore: scapula, humerus, forearm. Hind: (pelvis), femur, tibia. */
export const LEG_BONES: Record<LegId, number[]> = { FL: [], FR: [], HL: [], HR: [] };

export interface BuildDims {
  /** Overall scale (height). */
  k: number;
  /** Width multiplier for the body masses. */
  wide: number;
  /** Leg thickness multiplier. */
  leg: number;
  /** Hoof size multiplier. */
  hoof: number;
  /** Fetlock feathering (0 none .. 1 heavy). */
  feather: number;
}
export const BUILDS: Record<HorseBuild, BuildDims> = {
  light: { k: 1, wide: 1, leg: 1, hoof: 1, feather: 0 },
  draft: { k: 1.05, wide: 1.16, leg: 1.28, hoof: 1.22, feather: 0.55 },
};

export function bones(build: HorseBuild): BoneDef[] {
  const { k } = BUILDS[build];
  const s = (p: V3): V3 => [p[0] * (build === 'draft' ? 1.08 : 1), p[1] * k, p[2] * k];
  const out: BoneDef[] = [];
  const add = (name: string, parent: number, pos: V3) => { out.push({ name, parent, pos: s(pos) }); return out.length - 1; };
  add('root', -1, [0, 0, 0]);
  add('pelvis', 0, [0, 1.36, 0.42]);
  add('spine1', 1, [0, 1.40, 0.08]);
  add('spine2', 2, [0, 1.43, -0.24]);
  add('chest', 3, [0, 1.40, -0.50]);
  add('neck1', 4, [0, 1.20, -0.72]);
  add('neck2', 5, [0, 1.44, -0.95]);
  add('neck3', 6, [0, 1.67, -1.13]);
  add('head', 7, [0, 1.88, -1.27]);
  add('jaw', 8, [0, 1.70, -1.30]);
  add('earL', 8, [-0.055, 1.92, -1.25]);
  add('earR', 8, [0.055, 1.92, -1.25]);
  add('tail1', 1, [0, 1.47, 0.86]);
  add('tail2', 12, [0, 1.40, 0.95]);
  add('tail3', 13, [0, 1.26, 1.00]);
  add('tail4', 14, [0, 1.10, 1.02]);
  add('tail5', 15, [0, 0.94, 1.03]);
  for (const side of [-1, 1]) {
    const n = side < 0 ? 'L' : 'R';
    const sc = add(`scap${n}`, B.chest, [0.15 * side, 1.46, -0.40]);
    const hu = add(`humerus${n}`, sc, [0.18 * side, 1.14, -0.80]);
    const fa = add(`forearm${n}`, hu, [0.17 * side, 0.94, -0.62]);
    const ca = add(`cannonF${n}`, fa, [0.17 * side, 0.53, -0.63]);
    const pa = add(`pasternF${n}`, ca, [0.17 * side, 0.17, -0.63]);
    const ho = add(`hoofF${n}`, pa, [0.17 * side, 0.075, -0.675]);
    LEG_BONES[`F${n}` as LegId] = [sc, hu, fa, ca, pa, ho];
  }
  for (const side of [-1, 1]) {
    const n = side < 0 ? 'L' : 'R';
    const fe = add(`femur${n}`, B.pelvis, [0.21 * side, 1.24, 0.60]);
    const ti = add(`tibia${n}`, fe, [0.23 * side, 0.98, 0.30]);
    const ca = add(`cannonH${n}`, ti, [0.17 * side, 0.56, 0.68]);
    const pa = add(`pasternH${n}`, ca, [0.17 * side, 0.17, 0.63]);
    const ho = add(`hoofH${n}`, pa, [0.17 * side, 0.075, 0.585]);
    LEG_BONES[`H${n}` as LegId] = [B.pelvis, fe, ti, ca, pa, ho];
  }
  return out;
}

/** Withers height of a build (m), for riders and the shots. */
export const withers = (build: HorseBuild) => 1.55 * BUILDS[build].k;
