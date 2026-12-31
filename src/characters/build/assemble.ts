/**
 * Assembles one character's meshes from (body model, appearance, outfit, LOD):
 *   main draw: skin (with covered regions removed), eyes, teeth, garments, trims, shoes,
 *              hats, glasses and hand-held props — one material, one draw call;
 *   hair draw: scalp/hair shells, long-hair curtains, facial hair, brows and lashes.
 * Pure data; runs on the main thread or in a worker.
 */
import { beltHidden, beltLook, beltParts, sizeBuckle } from './belt';
import { hideSkinUnder, OLD_SKIN_HIDE } from './skinHide';
import type { BodyModel, BodyShape } from '../body/BodyModel';
import type { Appearance } from '../body/appearance';
import type { Outfit } from '../wardrobe/outfit';
import { JOINT_INDEX as JI } from '../rig';
import { computeFields, PART, type Fields } from './fields';
import { faceFrame, faceMasks, type FaceFrame } from './face';
import { garmentPieces, emitPiece, fabricMat, lin, denimSeam, type GarmentCtx } from './garments';
import { KIND, MeshBuilder, type GeoArrays, type MatData } from './MeshBuilder';
import { CARD_STYLES } from './hairCards';
import { buildHair, scalpField } from './hair';
import { layerPieces } from './layering';
import { jewellery } from './jewellery';
import { buildAccessories, type CarriedRange } from './accessories';
import { heelRise, pitchFeet, planShoes } from './shoes';
import { fitGarment, type GarmentAsset, type GarmentStyle } from './garmentFit';

export interface Assembled {
  main: GeoArrays;
  hair: GeoArrays | null;
  /** the strand hair LOD for close range (lod 0, card styles) */
  hairNear?: GeoArrays | null;
  /** Rest joints after the shoe lift (feed these to the skeleton). */
  joints: Float32Array;
  lift: number;
  /** built with noScalpHair: the authored hair is the scalp (Character adds it) */
  scalpless?: boolean;
  face: FaceFrame;
  /** a draped kit drawn in main: how its thighs stood when it was hung (skirtRig.ts) */
  hang?: { l: number[]; r: number[] } | null;
  /** the vertices of main that are things held in a hand */
  carried?: CarriedRange[];
  stats: { tris: number; verts: number; hairTris: number; ms: number };
  /** opts.keepShape: the rest body (pre-lift) for fitting modelled garments (build/rbGarment.ts) */
  fitBody?: { pos: Float32Array; nrm: Float32Array; joints: Float32Array; ids: Int32Array };
  /** a substituted head: our skin triangles the cut dropped within 10 cm over its ring (pre-lift positions, 9 floats
   *  each). Never drawn: the head's neck stitch samples our real neck surface and normal under the head from them */
  neckCut?: Float32Array;
}


/** lod: 0 hero, 1 near crowd, 2 mid, 3 far. ultraSkin uses the full-resolution skin at LOD0 (cutscenes). */
/** opts.headCutY: drop our head (skin above this height, eyes, teeth, hair) for a substituted head (evaluation). */
const RB_NOTUCK = typeof location !== 'undefined' && location.search.includes('rbnotuck');
const LT_HEAD_MM = typeof location !== 'undefined' && location.search.includes('ltheadmm=') ? +new URLSearchParams(location.search).get('ltheadmm')! : 0;
const LT_OLDR = typeof location !== 'undefined' && location.search.includes('ltoldr');
const CAP_IN = typeof location !== 'undefined' && location.search.includes('capin');
const OLD_NECK_TOP = typeof location !== 'undefined' && location.search.includes('oldnecktop');
const OLD_HEAD_CULL = typeof location !== 'undefined' && location.search.includes('oldheadcull');
const OLD_SLEEVE = typeof location !== 'undefined' && location.search.includes('oldsleeve');
const OLD_NECK_NRM = typeof location !== 'undefined' && location.search.includes('necknrm0');
const TK = typeof location !== 'undefined' ? new URLSearchParams(location.search).get('tuck')?.split(',').map(Number) : undefined, TUCK_A = TK?.[0] ?? 0.006, TUCK_B = TK?.[1] ?? 0.01;
/** how far under the head's ring our wider neck eases in to it (m) */
const NECK_PULL = typeof location !== 'undefined' && location.search.includes('neckpull=') ? +new URLSearchParams(location.search).get('neckpull')! / 1000 : 0.04;
const NRM_R = (typeof location !== 'undefined' && +(new URLSearchParams(location.search).get('nrmr') ?? 0) || 150) / 1000; // (how far below the ring our neck's normals turn level: over 15 mm the shading broke at the join, 15 dE on an open collar; over 120 it is 1 to 4)
const NECK_TUCK_OFF = typeof location !== 'undefined' && location.search.includes('oldneck');
/** the strand hair LOD (hairNear) at LOD 0: off on Low (perf: 49-97 MB retained, the heap budget's largest new holder); set by the
 *  factory on the main thread and by its workers' init message */
let STRAND_LOD = true;
export function setStrandLod(on: boolean) { STRAND_LOD = on; }
const OLD_MID_HEAD = typeof location !== 'undefined' && location.search.includes('oldmidhead');
const OLD_UNDER = typeof location !== 'undefined' && location.search.includes('oldunder');
export function assemble(model: BodyModel, shape0: BodyShape, app: Appearance, outfit: Outfit, lod: number, ultraSkin = false, opts: { /** a kit draped for its wearer: its hide list is exact */ hung?: boolean; /** a woman's draped kit: open at the neck */ openNeck?: boolean; /** an ICT head's neck radius round its axis: ours eases in to it */ neckPull?: { ringR: (x: number, z: number) => number; axis: [number, number] }; /** card hair on any tier and LOD (cutscene cast on Low) */ cards?: boolean; /** no strand hair LOD (perf: generic NPCs rarely get the close-up that would draw it, and it never freed: 74 MB on High) */ noStrands?: boolean; /** authored hair draws the scalp (Character, build/mhHair.ts): our hair keeps facial hair, brows, lashes */ noScalpHair?: boolean; headCutY?: number; headRing?: (x: number, z: number) => number; headRingR?: (x: number, z: number) => number; headAxis?: [number, number]; keepHair?: boolean; /** keep none of our neck reaching more than this above the seam (default 0.03) */ headBand?: number; headFace?: { browZ: number; hx: number; hz: number; cz: number }; /** modelled garments replace ours: skin is still hidden under our pieces, nothing of ours is emitted */ noGarments?: boolean; keepShape?: boolean; /** a MakeHuman garment: the body vertices it hides, and which of our piece slots still show (e.g. trousers under a coat) */ mhHide?: Uint16Array; keepSlots?: number[]; /** a coat: clip the kept pieces above mid-thigh */ clipKeptAbove?: boolean;
  /** a modelled garment kit drawn in THIS mesh with vertex colours (crowd templates): colour per tint slot
   *  (null keeps the kit's own colour, e.g. a patterned tie); lod picks the kit's simplified index set */
  kit?: { g: GarmentAsset; lod: number; keep?: number[]; style?: GarmentStyle; colour: (slot: number) => [number, number, number] | null } } = {}): Assembled {
  const t0 = performance.now();
  if (opts.kit) opts = { ...opts, mhHide: opts.kit.g.hide, hung: !!opts.kit.g.hung, openNeck: opts.kit.g.meta.hang !== undefined, keepSlots: opts.kit.keep ?? [], clipKeptAbove: /coat/.test(opts.kit.g.meta.id) };
  // heeled shoes stand the body on its heels (foot pitched in the bind pose)
  const shape1 = pitchFeet(model, shape0, heelRise(outfit.shoes));
  // a substituted head: our neck conforms to its neck's cut edge just below the seam (the head's
  // neck then continues it), so the two surfaces neither gap nor poke through each other. Done on
  // the shape itself, so garments (shirt collars, jacket collars) are built round the same neck the
  // skin shows: built round the unconformed neck, collars stood off it as rings.
  const shape = opts.headRing && opts.headRingR && opts.headAxis ? (() => {
    const pos = Float32Array.from(shape1.pos), ring = opts.headRing!, ringR = opts.headRingR!, ax = opts.headAxis!;
    for (let k = 0; k < pos.length / 3; k++) {
      const px = pos[k * 3], py = pos[k * 3 + 1], pz = pos[k * 3 + 2];
      const ry = ring(px, pz), w = Math.min(1, Math.max(0, (py - (ry - 0.035)) / 0.035));
      if (w <= 0 || py >= ry + 0.03) continue;
      const tr = ringR(px, pz) - 0.003, dx = px - ax[0], dz = pz - ax[1], d = Math.hypot(dx, dz) || 1;
      if (tr > 0.02) { const ww = w * w * (3 - 2 * w), nd = d + (tr - d) * ww; pos[k * 3] = ax[0] + (dx / d) * nd; pos[k * 3 + 2] = ax[1] + (dz / d) * nd; }
    }
    return { ...shape1, pos };
  })() : opts.neckPull && opts.headRing && NECK_PULL > 0 ? (() => {
    // an ICT head's neck is thinner than ours at the join, and an open collar shows the step (Mi-sook's back): where ours is wider it eases in to the
    // head's over the last centimetres below the ring, a slope and not a ledge. ?neckpull=0: as it was
    const pos = Float32Array.from(shape1.pos), { ringR, axis } = opts.neckPull!;
    for (let k = 0; k < pos.length / 3; k++) {
      const px = pos[k * 3], py = pos[k * 3 + 1], pz = pos[k * 3 + 2], ry = opts.headRing!(px, pz), w = Math.min(1, (py - ry + NECK_PULL) / NECK_PULL); if (w <= 0 || py > ry + 0.03) continue;
      const dx = px - axis[0], dz = pz - axis[1], d = Math.hypot(dx, dz) || 1, tr = ringR(px, pz) - (TK?.[2] ?? 0.005); if (tr < 0.02 || d <= tr || d > tr + 0.05) continue;
      const nd = d + (tr - d) * w * w * (3 - 2 * w); pos[k * 3] = axis[0] + dx / d * nd; pos[k * 3 + 2] = axis[1] + dz / d * nd;
    }
    return { ...shape1, pos };
  })() : shape1;
  const F = computeFields(model, shape);
  const ff = faceFrame(shape, F);
  const ctx: GarmentCtx = { model, shape, F, outfit, lod, male: app.sex >= 0.5, noDrape: !!opts.mhHide && !(opts.keepSlots ?? []).some((s) => s === 1 || s === 3) };
  const mb = new MeshBuilder();
  const P = shape.pos;
  const gp = garmentPieces(ctx);
  // under a MakeHuman coat our kept pieces (trousers) only need to show below mid-thigh
  const clipY = opts.mhHide && opts.clipKeptAbove ? (shape.joints[JI.calf_l * 3 + 1] + shape.joints[JI.thigh_l * 3 + 1]) / 2 : null;
  const pieces = opts.mhHide ? gp.pieces.filter((p) => (opts.keepSlots ?? []).includes((p as { slot?: number }).slot ?? -1)).map((p) => (clipY === null ? p : { ...p, fields: [...p.fields, (k: number) => clipY - shape.pos[k * 3 + 1]] })) : gp.pieces;
  const trims = opts.mhHide ? [] : gp.trims;
  const shoes = planShoes(model, shape, F, outfit, lod);
  const all = shoes.shaft ? [...pieces, shoes.shaft] : pieces;

  // --- which skin is hidden under opaque garments ---
  const covered = new Uint8Array(F.n), cuffS0 = Math.min(outfit.outer ? Math.max(outfit.outer.sleeve, outfit.top.sleeve) : outfit.top.sleeve, 2), cuffS = lod >= 2 && !opts.mhHide && cuffS0 > 1.6 && !(typeof location !== 'undefined' && location.search.includes('oldhem')) ? cuffS0 : 0; // (where a long sleeve ends along the arm, on our own pieces far off or on Low)
  for (let k = 0; k < F.n; k++) if (shoes.covers(k)) covered[k] = 1;
  // a kit hides the skin under it, but not the neck: a collar stands off the neck, and the cut skin edge inside it read
  // as a torn edge over a dark gap at 85 mm (oversight board 97, the seam test: test/seamCheck.ts). Keep the neck from
  // 4 cm under the neck joint up; the collar draws over it. ?hideneck: the old cut
  const neckKeepY = shape.joints[JI.neck_01 * 3 + 1] - (typeof location !== 'undefined' && location.search.includes('neckkeep=') ? +new URLSearchParams(location.search).get('neckkeep')! / 100 : 0.07), NECK_KEEP = !(typeof location !== 'undefined' && location.search.includes('hideneck'));
  const keepNeck = (k: number) => NECK_KEEP && shape.pos[k * 3 + 1] > neckKeepY && (F.part[k] === PART.head || F.part[k] === PART.neck || F.part[k] === PART.torso);
  // (a hung kit's list was made on its wearer, edges left in. A blouse's or a dress's open neck lies elsewhere on another build: the skin of
  // the opening stays, what the cloth really covers of it goes in hideSkinUnder)
  const nj = JI.neck_01 * 3, openNeck = (k: number) => shape.pos[k * 3 + 1] > shape.joints[nj + 1] - 0.32 && Math.abs(shape.pos[k * 3] - shape.joints[nj]) < 0.09;
  // (and 5 cm of forearm above the hand: on a longer arm, or a bent one, the sleeve ends higher than on the wearer it was cut for, and the hand hung loose
  // under it. What the cuff covers goes in hideSkinUnder)
  const wrist = (k: number) => { for (const h of [JI.hand_l, JI.hand_r]) if (Math.hypot(shape.pos[k * 3] - shape.joints[h * 3], shape.pos[k * 3 + 1] - shape.joints[h * 3 + 1], shape.pos[k * 3 + 2] - shape.joints[h * 3 + 2]) < 0.05) return true; return false; };
  if (opts.mhHide) for (const k of opts.mhHide) if (opts.hung ? !(opts.openNeck && opts.headCutY !== undefined && (keepNeck(k) || openNeck(k))) && !(lod <= 1 && wrist(k)) : !keepNeck(k)) covered[k] = 1;
  // (from 13 m on: the armpit under a draped sleeve, where the coarse body's few triangles bridge arm and ribs through the cloth)
  if (opts.hung && lod >= 2) for (const s of ['l', 'r']) {
    const J = shape.joints, a = JI[`upperarm_${s}`] * 3, b = JI[`lowerarm_${s}`] * 3, c = [0, 1, 2].map((q) => J[a + q] + (J[b + q] - J[a + q]) * 0.36); c[1] -= 0.05; // (the middle of a short sleeve's underside)
    for (let k = 0; k < covered.length; k++) if (Math.hypot(shape.pos[k * 3] - c[0], shape.pos[k * 3 + 1] - c[1], shape.pos[k * 3 + 2] - c[2]) < 0.085) covered[k] = 1;
  }
  // the hide lists leave a patch in at the crotch and the seat, which a stride brings out under a shirt's hem: nobody sees a leg
  // inside full-length trousers. ?oldunder
  // (only where trousers are really worn: a sheet can say trousers while the kit is a skirt or a coat, and the legs were cut away
  // between its hem and the shins: Jung-ho, Nora)
  const kitId = opts.kit?.g.meta.id ?? outfit.modelled?.id ?? '', legsIn = (opts.keepSlots ?? []).includes(2) || !/skirt|dress|coat/.test(kitId);
  if (opts.mhHide && (outfit.bottom.kind === 'trousers' || outfit.bottom.kind === 'jeans') && legsIn && !OLD_UNDER) {
    const J = shape.joints, y0 = J[JI.calf_l * 3 + 1] * 0.5, y1 = J[JI.pelvis * 3 + 1], LEG = new Set([JI.thigh_l, JI.thigh_r, JI.calf_l, JI.calf_r, JI.pelvis]);
    for (let k = 0; k < covered.length; k++) { const y = shape.pos[k * 3 + 1]; if (y < y0 || y > y1) continue; let b = 0; for (let c = 1; c < 4; c++) if (model.skinW[k * 4 + c] > model.skinW[k * 4 + b]) b = c; if (LEG.has(model.skinJ[k * 4 + b])) covered[k] = 1; }
  }
  for (const p of all) {
    if (!p.hides) continue;
    const margin = p.hideMargin ?? 0.012;
    // (a substituted head: our neck stays under collars, as for kits above)
    for (let k = 0; k < F.n; k++) if (!covered[k] && !(opts.headCutY !== undefined && keepNeck(k)) && p.fields.every((f) => f(k) >= margin)) covered[k] = 1;
  }

  // --- skin ---
  const skinBase = lin(app.skin.tone);
  const masks = [0, 0, 0, 0, 0, 0, 0, 0, 0];
  const bodyLod = Math.min(4, lod + (ultraSkin ? 0 : 1));
  // the head and neck one LOD finer than the body (oversight on board 133: at the near ring's LOD 1 the decimated face read
  // as low-poly, its mouth a faceted downturned wedge). Triangles go by their majority part; the seam is at the neck's
  // base, under collars. ?oldheadlod: one LOD for the whole body
  const bodyIdx = ((): ArrayLike<number> => {
    const coarse = model.indices('body', bodyLod);
    // (a lead's or a film's hands are in every talk: the whole arm at full detail, fingers and nails as modelled; what a sleeve covers is not drawn. ?coarsehands)
    const FINE_HANDS = lod === 0 && !(typeof location !== 'undefined' && location.search.includes('coarsehands'));
    if (FINE_HANDS && opts.headCutY !== undefined && bodyLod > 0) {
      const fine = model.indices('body', 0), arm = (s: number) => { const k = model.splitSrc[s], pt = F.part[k]; return (pt === PART.armL || pt === PART.armR) && F.armS[k] >= 0.22; }, all = (I: ArrayLike<number>, i: number) => (arm(I[i]) ? 1 : 0) + (arm(I[i + 1]) ? 1 : 0) + (arm(I[i + 2]) ? 1 : 0), out: number[] = [];
      for (let i = 0; i < fine.length; i += 3) if (all(fine, i) >= 1) out.push(fine[i], fine[i + 1], fine[i + 2]);
      for (let i = 0; i < coarse.length; i += 3) if (all(coarse, i) < 3) out.push(coarse[i], coarse[i + 1], coarse[i + 2]);
      return out;
    }
    if (bodyLod === 0 || lod > (OLD_MID_HEAD ? 1 : 2) || opts.headCutY !== undefined || (typeof location !== 'undefined' && location.search.includes('oldheadlod'))) return coarse; // (a substituted head brings its own face; the mix's seam opened edges at its stitch: tests/neck-seam)
    // (the crowd's mid ring starts from the 15k body's head, 2.9k triangles, and lodPrep brings it down with the face's colours held:
    // from the coarse one the eyes and mouth smeared over a few stretched triangles, a dark patch on every jaw)
    const fine = model.indices('body', lod === 2 ? 1 : bodyLod - 1), out: number[] = [];
    // (the fine/coarse seam's unshared edges open cracks, and a V-neck showed the body's inner back through them at the
    // neck's base as dark spikes: oversight on board 141, the generated column. The fine region now runs down to 25 cm
    // under the neck joint, chest level, under the garment's opening; ?neckseamlod: the seam at the neck's base)
    const seamY = shape.joints[JI.neck_01 * 3 + 1] - (typeof location !== 'undefined' && location.search.includes('neckseamlod') ? 1 : lod === 2 ? 0.1 : 0.25);
    // (the arms change over just below the shoulder, under any sleeve, with a row of both across the seam: at the chest's height
    // it ran across the bare forearms by the elbow, and its cracks were holes you saw the shirt through. ?oldarmseam)
    const armSeam = !(typeof location !== 'undefined' && location.search.includes('oldarmseam')) && lod < 2, isArm = (s: number) => { const pt = F.part[model.splitSrc[s]]; return armSeam && (pt === PART.armL || pt === PART.armR); };
    const headish = (s: number) => { const k = model.splitSrc[s], pt = F.part[k]; if (isArm(s)) return FINE_HANDS || F.armS[k] < 0.22; return pt === PART.head || pt === PART.neck || (pt !== PART.legL && pt !== PART.legR && !(lod === 2 && (pt === PART.armL || pt === PART.armR || pt === PART.torso)) && shape.pos[k * 3 + 1] > seamY); };
    const maj = (I: ArrayLike<number>, i: number) => (headish(I[i]) ? 1 : 0) + (headish(I[i + 1]) ? 1 : 0) + (headish(I[i + 2]) ? 1 : 0), lapF = lod === 2 ? 1 : 2, lapC = lod === 2 ? 3 : 2; // (mid ring: a row of both across the seam, which there runs over the bare neck)
    for (let i = 0; i < fine.length; i += 3) if (maj(fine, i) >= (isArm(fine[i]) || isArm(fine[i + 1]) || isArm(fine[i + 2]) ? 1 : lapF)) out.push(fine[i], fine[i + 1], fine[i + 2]);
    for (let i = 0; i < coarse.length; i += 3) if (maj(coarse, i) < (isArm(coarse[i]) || isArm(coarse[i + 1]) || isArm(coarse[i + 2]) ? 3 : lapC)) out.push(coarse[i], coarse[i + 1], coarse[i + 2]);
    return out;
  })();
  const used = new Int32Array(model.numSplit).fill(-1);
  const sj = [0, 0, 0, 0], sw = [0, 0, 0, 0];
  const legsVisibleSock = outfit.bottom.kind !== 'skirt' && outfit.bottom.kind !== 'shorts' && outfit.socks;
  const age01 = app.age / 90;
  const stubble = app.sex >= 0.5 ? (app.facialHair === 'none' ? 0.35 : 0.6) : 0;
  const scalp = scalpField({ ...ctx, face: ff, app });
  // the scalp tint follows the hair as seen: its base colour mixed toward grey by the grey fraction (white-haired
  // Albertine's near-black base painted dark patches showing between strands at the crown)
  const greyLin = lin('#b8b4ae'), hairLin = lin(app.hair.color).map((c, i) => c + (greyLin[i] - c) * app.hair.grey) as [number, number, number];
  // MakeHuman CC0 skin detail layer: age band × sex × dominant ancestry (render/materials.ts)
  const mac = app.body.macro as unknown as { african: number; asian: number; caucasian: number };
  const ancI = mac.african >= mac.asian && mac.african >= mac.caucasian ? 0 : mac.asian >= mac.caucasian ? 1 : 2;
  const skinLayer = (app.age < 36 ? 0 : app.age < 58 ? 1 : 2) * 6 + (app.sex >= 0.5 ? 1 : 0) * 3 + ancI;
  // the band our neck may run above a substituted head's seam ring, tucked under its neck: ICT heads give it; Rocketbox
  // heads use the cull's own 30 mm
  const RB_BAND = typeof location !== 'undefined' && location.search.includes('rbband=') ? +new URLSearchParams(location.search).get('rbband')! : 0.012;
  const tuckBand = opts.headBand ?? (opts.headRingR && !RB_NOTUCK ? RB_BAND : undefined);
  // Rocketbox: the stepped edge only shows at the nape; at the front, under the jaw, the head's neck ends higher and a
  // tucked, trimmed edge opened gaps. So both the band and the tuck go from the cull's 30 mm / none at the front to
  // tuckBand / full at the back. ICT heads keep theirs all round.
  const rbBack = (x: number, z: number) => {
    if (opts.headBand !== undefined || !opts.headRingR) return 1;
    const ax = shape.joints[JI.neck_01 * 3], az = shape.joints[JI.neck_01 * 3 + 2], d = Math.hypot(x - ax, z - az) || 1;
    return Math.min(1, Math.max(0, (-(z - az) / d + 0.35) / 0.6));
  };
  const bandAt = (x: number, z: number) => (tuckBand === undefined ? 0.03 : opts.headBand !== undefined ? tuckBand : 0.03 + (tuckBand - 0.03) * rbBack(x, z));
  // the level neck top (ICT): our neck's own radius round the neck axis, from neck (not head part) skin between 1 cm under
  // the ring and the band's top, 32 bins. Head-part vertices kept in the band (our chin underside) and vertices snapped
  // down to the top go no further out than it: snapped straight down, a chin underside's vertices stayed forward and
  // stood out under the head's jaw as a flat slab (Gus Wilkie, Gordon Whitlock at 50 mm)
  const LT = !!opts.headRing && opts.headBand !== undefined && !OLD_NECK_TOP && !NECK_TUCK_OFF;
  const ltAx = shape.joints[JI.neck_01 * 3], ltAz = shape.joints[JI.neck_01 * 3 + 2], LTB = 32, ltR = new Float32Array(LTB), ltC = new Float32Array(LTB), ltTop = new Float32Array(LTB);
  const ltBin = (x: number, z: number) => Math.floor(((Math.atan2(x - ltAx, z - ltAz) + Math.PI) / (2 * Math.PI)) * LTB) % LTB;
  let ltDone = false;
  const ltInit = (ring: NonNullable<typeof opts.headRing>) => {
    ltDone = true;
    for (let k = 0; k < F.n; k++) {
      if (F.part[k] !== PART.neck) continue;
      const x = P[k * 3], y = P[k * 3 + 1], z = P[k * 3 + 2], r0 = ring(x, z);
      const b = ltBin(x, z), d = Math.hypot(x - ltAx, z - ltAz);
      if (y >= r0 - 0.01 && y <= r0 + opts.headBand!) ltR[b] = Math.max(ltR[b], d);
      // (and the neck column just under the ring, for our chin underside: above the ring MakeHuman's neck front slopes out
      // to the chin, and the band's max let that underside stand under Gordon's jaw as a ledge)
      if (y >= r0 - 0.015 && y <= r0 - 0.002) ltC[b] = Math.max(ltC[b], d);
    }
    for (const A of [ltR, ltC]) for (let it = 0; it < LTB; it++) for (let b = 0; b < LTB; b++) if (!A[b]) A[b] = Math.max(A[(b + 1) % LTB], A[(b + LTB - 1) % LTB]);
  };
  const skinVert = (s: number) => {
    let v = used[s];
    if (v >= 0) return v;
    const k = model.splitSrc[s];
    for (let c = 0; c < 4; c++) { sj[c] = model.skinJ[k * 4 + c]; sw[c] = model.skinW[k * 4 + c] / 255; }
    faceMasks(k, P, F, ff, masks);
    // under an ICT head our own chin underside stays below its seam ring (it backs the head's edge: the seam test), but
    // shaded as plain neck skin: with the face's masks (stubble, lips, brows) it showed under short-necked heads' jaws as
    // light dotted shards (board 141: Gordon Whitlock, Gus Wilkie). ?oldsleeve keeps the masks
    if (sleeve && F.part[k] === PART.head) masks.fill(0);
    const leg = F.part[k] === PART.legL || F.part[k] === PART.legR;
    let m: MatData;
    const gloved = !!outfit.gloves && (F.part[k] === PART.armL || F.part[k] === PART.armR) && F.armS[k] > 1.93;
    if (gloved) {
      m = { cA: lin(outfit.gloves!), cB: lin(outfit.gloves!), m0: [0, 0.004, 0.75, 0], m1: [KIND.cloth, 0.05, 0.05, 0] };
    } else if (leg && legsVisibleSock && F.legS[k] > shoes.sockFrom) {
      m = { cA: lin(outfit.socks!), cB: lin(outfit.socks!), m0: [9, 0.004, 0.85, 0], m1: [KIND.cloth, 0.1, 0.1, 0] };
    } else if (leg && outfit.hosiery > 0) {
      m = { cA: skinBase, cB: lin('#6a4a38'), m0: [0, 0, 0, 0], m1: [KIND.hosiery, outfit.hosiery, app.skin.melanin, 0] };
    } else {
      const red = app.skin.redness * (F.part[k] === PART.head ? 1 : 0.5);
      const sc = Math.min(1, Math.max(0, (scalp(k) - (opts.noScalpHair ? 0.03 : 0)) / 0.012)) * (1 - app.hair.thinning * 0.6); // (under authored hair the tint stays 3 cm inside our hairline: its edge showed as a grey brim under the authored hairline, seed 12 on board 135)
      // toward the hair's colour, but never lighter than the skin: white hair over dark skin painted a pale patch at the temples (Odessa)
      const tone = sc > 0 ? skinBase.map((c, i) => c + (Math.min(hairLin[i] * 0.7, c * 1.05) - c) * sc * 0.85) as [number, number, number] : skinBase;
      m = { cA: tone, cB: [red, app.skin.freckles, app.skin.ageSpots], m0: [masks[0], masks[1], masks[2] * stubble, masks[8]], m1: [KIND.skin, app.skin.melanin, age01, app.skin.sheen] };
    }
    const isSkin = m.m1[0] === KIND.skin || m.m1[0] === KIND.hosiery;
    let px = P[k * 3], pz = P[k * 3 + 2];
    let py = P[k * 3 + 1];
    // an ICT head: our neck's top is a level edge at the band (ring + headBand), its vertices above it snapped down, not
    // a stepped line of whole triangles dropped. The steps' valleys sat under the head's edge dissolve, which then showed
    // our neck's inside (board 148: the dark fringe; ?nrmview&nohead). ?oldnecktop
    if (LT && isSkin && ring) {
      if (!ltDone) ltInit(ring);
      const top = ring(px, pz) + opts.headBand!;
      const chin = !LT_OLDR && F.part[k] === PART.head && pz - ltAz >= 0 && py > ring(px, pz) - 0.03 && py <= ring(px, pz) + LT_HEAD_MM / 1000;
      if (py > top || chin || (F.part[k] === PART.head && py > ring(px, pz) + LT_HEAD_MM / 1000)) { // (the column radius for every vertex above the ring opened Mi-sook's seam test: 10 body edges)
        const rMax = (chin ? ltC : ltR)[ltBin(px, pz)], dx = px - ltAx, dz = pz - ltAz, d = Math.hypot(dx, dz) || 1;
        // (the chin's pull ramps in over its 3 cm, else the neck folded where it began: a dotted back-face crease on the throat,
        // Gus, Janos)
        const cw = chin && !CAP_IN ? (() => { const t = Math.min(1, Math.max(0, (py - (ring(px, pz) - 0.03)) / 0.03)); return t * t * (3 - 2 * t); })() : 1;
        if (rMax > 0 && d > rMax) { const nd = d + (rMax - d) * cw; px = ltAx + (dx / d) * nd; pz = ltAz + (dz / d) * nd; }
        py = Math.min(py, top);
      }
    }
    // (the neck conform for a substituted head is already in `shape`)
    // an ICT head stitched over our neck (headBand without a ring radius): our neck runs up to headBand above the ring
    // with a triangle-stepped top edge, which poked through the head's thinner neck as a sawtooth collar in close-ups.
    // Tuck it in (up to 12 mm at the top) so the edge always sits under the head's neck.
    // Rocketbox heads (conformed to a ring radius) too: the same stepped edge showed at Teddy's nape as dark spikes
    // over the head's neck at 85 mm (?rbnotuck: the old, ICT-only tuck)
    if (ring && tuckBand !== undefined && isSkin && !NECK_TUCK_OFF) {
      const isRB = opts.headBand === undefined;
      // Rocketbox: the head's neck reaches ~18 mm below the seam ring, so the tuck starts 15 mm below it and is
      // already 4 mm deep at the ring: the stepped edge is then under the head's neck all round the back
      const lo = isRB ? 0.015 : 0;
      const t = Math.min(1, Math.max(0, (py - ring(px, pz) + lo) / (tuckBand + lo)));
      if (t > 0) {
        const ax = shape.joints[JI.neck_01 * 3], az = shape.joints[JI.neck_01 * 3 + 2], dx = px - ax, dz = pz - az, d = Math.hypot(dx, dz) || 1;
        const depth = isRB ? (0.009 * t + 0.006 * t * t) * rbBack(px, pz) : TUCK_A * t + TUCK_B * t * t;
        const nd = Math.max(d * 0.6, d - depth); px = ax + (dx / d) * nd; pz = az + (dz / d) * nd;
      }
    }
    // (the cap's rim: our neck's top edge as built, tucked: the nearest of its vertices to the axis at each angle)
    if (LT && isSkin && ring && py >= ring(px, pz) + opts.headBand! - 0.0015) { const b = ltBin(px, pz), d = Math.hypot(px - ltAx, pz - ltAz); if (!(ltTop[b] > 0) || d < ltTop[b]) ltTop[b] = d; }
    // the simplified bodies: a triangle of the hand reaches far up under the sleeve, straight across the hollow of the wrist, and came through the
    // cuff in a spike. Its covered corners slide down the arm to just inside the cuff. ?oldhem
    if (cuffS && isSkin && (F.part[k] === PART.armL || F.part[k] === PART.armR) && F.armS[k] > 0.9) {
      const L = F.part[k] === PART.armL, e = JI[L ? 'lowerarm_l' : 'lowerarm_r'] * 3, h = JI[L ? 'hand_l' : 'hand_r'] * 3, J = shape.joints, D = [J[h] - J[e], J[h + 1] - J[e + 1], J[h + 2] - J[e + 2]], l2 = D[0] ** 2 + D[1] ** 2 + D[2] ** 2;
      const a0 = ((px - J[e]) * D[0] + (py - J[e + 1]) * D[1] + (pz - J[e + 2]) * D[2]) / l2, at = Math.max(0, a0), to = Math.max(at, cuffS - 1 - 0.14), q = [px - J[e] - D[0] * at, py - J[e + 1] - D[1] * at, pz - J[e + 2] - D[2] * at], r = Math.hypot(q[0], q[1], q[2]) || 1, f = Math.min(r, 0.021) / r;
      if (a0 < cuffS - 1.01) { px = J[e] + D[0] * to + q[0] * f; py = J[e + 1] + D[1] * to + q[1] * f; pz = J[e + 2] + D[2] * to + q[2] * f; }
    }
    v = mb.vertex([px, py, pz], null, sj, sw, m, [masks[3], masks[6]], isSkin ? [model.splitUV[s * 2], model.splitUV[s * 2 + 1], skinLayer + 1 + masks[7] * 0.9] : undefined); // (the fraction: the T-zone mask, continuous so it interpolates; render/materials.ts) // layer + 1: 0 means "no skin detail" (a mesh without uv1 stays clean)
    used[s] = v;
    return v;
  };
  const cutY = opts.headCutY, ring = opts.headRing;
  // an ICT head (headBand, no ring radius): our head part's face masks are dropped (skinVert). ?oldsleeve: before it
  const sleeve = !!ring && opts.headBand !== undefined && !OLD_SLEEVE && !NECK_TUCK_OFF;
  const neckCut: number[] = [];
  const skinStart = mb.count, skinI0 = mb.indexCount;
  for (let i = 0; i < bodyIdx.length; i += 3) {
    const a = bodyIdx[i], b = bodyIdx[i + 1], c = bodyIdx[i + 2];
    const cv = covered[model.splitSrc[a]] + covered[model.splitSrc[b]] + covered[model.splitSrc[c]];
    // (from 13 m on, the body's large triangles: a draped kit's list keeps the edges by itself, so two corners under it are enough; at the armpits the third stood out through the shirt)
    if (cv === 3 || (cv === 2 && opts.hung && lod >= 2)) continue;
    // a substituted head: drop our skin above its neck seam (following the seam's slant when known)
    if (cutY !== undefined) {
      const above = (x: number, h: number) => { const k = model.splitSrc[x]; return ring ? P[k * 3 + 1] > ring(P[k * 3], P[k * 3 + 2]) + h : F.part[k] === PART.head || P[k * 3 + 1] > cutY; };
      // fully past the seam, or reaching beyond the conformed band (it would poke through the head)
      const keepCut = () => { if (!ring) return; const ks = [a, b, c].map((x) => model.splitSrc[x]); if (ks.every((k) => P[k * 3 + 1] < ring(P[k * 3], P[k * 3 + 2]) + 0.1)) for (const k of ks) neckCut.push(P[k * 3], P[k * 3 + 1], P[k * 3 + 2]); };
      const levelTop = ring && opts.headBand !== undefined && !OLD_NECK_TOP && !NECK_TUCK_OFF;
      if ([a, b, c].every((x) => above(x, levelTop ? opts.headBand! : 0.003)) || (ring && !levelTop && [a, b, c].some((x) => { const k = model.splitSrc[x]; return above(x, bandAt(P[k * 3], P[k * 3 + 2])); }))) { keepCut(); continue; }
      // our own jaw underside and skull base lie almost flat just above the ring: a kept triangle reaching onto them
      // stuck out sideways under the stitched head as a flap (Delphine's sawtooth collar). Our head part never stays.
      // (ICT, level top: rbBack is 1 all round there, so this cut our whole neck front low as steps; snapped instead)
      if (ring && tuckBand !== undefined && !NECK_TUCK_OFF && !levelTop && [a, b, c].some((x) => { const k = model.splitSrc[x]; return F.part[k] === PART.head && above(x, 0.003) && rbBack(P[k * 3], P[k * 3 + 2]) > 0.5; })) continue;
      // under an ICT head none of our head part stays: where its seam ring rises under a short-necked head's chin our own
      // chin underside fell below the ring and stayed, coarse, under the head's jaw as light and dark shards (board 141:
      // Gordon Whitlock, Gus Wilkie). The head's edge drops onto our neck instead (rocketbox.ts NECK_DROP). ?oldsleeve keeps it
      // ...but only above the ring: culled below it they opened holes under the head's edge dissolve, which showed our
      // neck's inside (back faces) as a dark fringe at 50 mm (board 148, ?nrmview). Below the ring they stay, shaded radial
      // (the neck normals below). ?oldheadcull: all of them culled
      if (sleeve && [a, b, c].every((x) => F.part[model.splitSrc[x]] === PART.head) && (OLD_HEAD_CULL || (!levelTop && [a, b, c].some((x) => above(x, 0))))) continue; // (level top: snapped down with the rest)
    }
    mb.tri(skinVert(a), skinVert(b), skinVert(c));
  }
  smoothSkinNormals(mb, model, used, F, skinStart, skinI0);
  // an ICT head over our neck: our neck's top under it keeps our hidden jaw's and skull base's normals (facing down and
  // back), and where the head's neck ends high (under a short-necked head's chin) that strip lit as light and dark
  // triangle teeth: the 'neck-stitch fragments' of board 141 (Gordon Whitlock, Gus Wilkie). From 15 mm under the ring up,
  // its normals turn to the neck's own: radial, level. ?necknrm0
  if (ring && opts.headBand !== undefined && !OLD_NECK_NRM) {
    const arr = (mb as unknown as { nrm: { a: Float32Array } }).nrm.a, pa = (mb as unknown as { pos: { a: Float32Array } }).pos.a;
    const ax = shape.joints[JI.neck_01 * 3], az = shape.joints[JI.neck_01 * 3 + 2];
    for (let s = 0; s < used.length; s++) {
      const v = used[s]; if (v < skinStart) continue;
      const k = model.splitSrc[s], x = P[k * 3], y = P[k * 3 + 1], z = P[k * 3 + 2];
      const t = Math.min(1, Math.max(0, (y - ring(x, z) + NRM_R) / (NRM_R - 0.003)));
      if (t <= 0) continue;
      const dx = pa[v * 3] - ax, dz = pa[v * 3 + 2] - az, d = Math.hypot(dx, dz) || 1;
      let nx = arr[v * 3] + (dx / d - arr[v * 3]) * t, ny = arr[v * 3 + 1] * (1 - t), nz = arr[v * 3 + 2] + (dz / d - arr[v * 3 + 2]) * t;
      const l = Math.hypot(nx, ny, nz) || 1; arr[v * 3] = nx / l; arr[v * 3 + 1] = ny / l; arr[v * 3 + 2] = nz / l;
    }
  }

  // the level top's cap (ICT): a skin-coloured lid just inside our neck's tucked top edge, facing out like the neck wall
  // at its angle. Through the head's edge dissolve, and past the nape's silhouette, a ray that cleared our neck's rim
  // saw its inside (back faces: ?neckdbg yellow, tools/characters/neck-backfaces.ts, 23 of 29 heads after the level top).
  // ?nocap
  if (LT && ring && !(typeof location !== 'undefined' && location.search.includes('nocap'))) {
    if (!ltDone) ltInit(ring);
    const nj = JI.neck_01, cm: MatData = { cA: skinBase, cB: [app.skin.redness * 0.5, 0, 0], m0: [0, 0, 0, 0], m1: [KIND.skin, app.skin.melanin, age01, app.skin.sheen] };
    // angles where the top had no vertex take their neighbours' rim, not the band's max (which can reach the trapezius:
    // the lid stuck out behind the neck as thin flat spikes, Ricky, Claudette)
    if (!CAP_IN && ltTop.some((v) => v > 0)) for (let it = 0; it < LTB; it++) for (let b = 0; b < LTB; b++) if (!(ltTop[b] > 0)) { const l = ltTop[(b + LTB - 1) % LTB], r2 = ltTop[(b + 1) % LTB]; const v = l > 0 && r2 > 0 ? (l + r2) / 2 : Math.max(l, r2); if (v > 0) ltTop[b] = v; }
    const rimAt = (b: number) => {
      const a = ((b + 0.5) / LTB) * 2 * Math.PI - Math.PI, dx = Math.sin(a), dz = Math.cos(a), d = ltR[b] || 0.05;
      const r = (ltTop[b] > 0 ? Math.min(ltTop[b], Math.max(0.6 * d, d - 0.012)) : Math.max(0.6 * d, d - 0.012)) + (CAP_IN ? -0.002 : 0.001) /* (1 mm over the tucked edge, at its height: set 2 mm inside and 0.5 mm under it, the rim inner wall showed above the lid at the nape, Janos. ?capin) */, x = ltAx + dx * r, z = ltAz + dz * r;
      return { p: [x, ring(x, z) + opts.headBand! - (CAP_IN ? 0.0005 : 0), z], n: [dx, 0, dz] };
    };
    const cy = (() => { let y = 0; for (let b = 0; b < LTB; b++) y += rimAt(b).p[1]; return y / LTB - 0.002; })();
    for (let b = 0; b < LTB; b++) {
      const A = rimAt(b), B = rimAt((b + 1) % LTB), nm = [(A.n[0] + B.n[0]) / 2, 0, (A.n[2] + B.n[2]) / 2], l = Math.hypot(nm[0], nm[2]) || 1;
      const nn = [nm[0] / l, 0, nm[2] / l];
      const va = mb.vertex(A.p, A.n, [nj, 0, 0, 0], [1, 0, 0, 0], cm, [0, 0], [0.5, 0.5, skinLayer + 1]);
      const vb = mb.vertex(B.p, B.n, [nj, 0, 0, 0], [1, 0, 0, 0], cm, [0, 0], [0.5, 0.5, skinLayer + 1]);
      const vc = mb.vertex([ltAx, cy, ltAz], nn, [nj, 0, 0, 0], [1, 0, 0, 0], cm, [0, 0], [0.5, 0.5, skinLayer + 1]);
      // wound to face up (it is seen from above, over the rim)
      const ux = B.p[0] - A.p[0], uz = B.p[2] - A.p[2], wx = ltAx - A.p[0], wz = ltAz - A.p[2];
      if (uz * wx - ux * wz > 0) mb.tri(va, vb, vc); else mb.tri(va, vc, vb);
      // and a second lid 1 mm under it facing down (seen from below, looking up into the neck past the head's edge)
      const d1 = [A.p[0], A.p[1] - 0.001, A.p[2]], d2 = [B.p[0], B.p[1] - 0.001, B.p[2]];
      const wa = mb.vertex(d1, A.n, [nj, 0, 0, 0], [1, 0, 0, 0], cm, [0, 0], [0.5, 0.5, skinLayer + 1]);
      const wb = mb.vertex(d2, B.n, [nj, 0, 0, 0], [1, 0, 0, 0], cm, [0, 0], [0.5, 0.5, skinLayer + 1]);
      const wc = mb.vertex([ltAx, cy - 0.001, ltAz], nn, [nj, 0, 0, 0], [1, 0, 0, 0], cm, [0, 0], [0.5, 0.5, skinLayer + 1]);
      if (uz * wx - ux * wz > 0) mb.tri(wa, wc, wb); else mb.tri(wa, wb, wc);
      // (their rims joined: between them ran a 1 mm slit, seen from behind through the nape's edge)
      if (uz * wx - ux * wz > 0) { mb.tri(va, wa, vb); mb.tri(vb, wa, wb); } else { mb.tri(va, vb, wa); mb.tri(vb, wb, wa); }
    }
  }

  mb.slot = 0;
  // --- eyes and teeth ---
  if (lod <= 2 && cutY === undefined) {
    eyes(model, shape, app, lod, mb);
    if (lod <= 1) teeth(model, shape, app, lod, mb);
  }

  // --- garments, trims, shoes ---
  let pieceEnd: [number, number] | null = null; // the pieces' vertex and index ends (trims come after: collars over lapels stay out)
  if (!opts.noGarments) {
    for (const p of all) emitPiece(ctx, mb, p);
    pieceEnd = [mb.count, mb.indexCount];
    shoes.emit(mb);
  }
  if (!opts.noGarments && !opts.mhHide) {
    if (lod <= 1) for (const tr of trims) tr(mb);
  }

  // --- a modelled garment kit (crowd templates: fitted to this body, vertex-coloured, simplified per LOD) ---
  if (opts.kit) {
    const { g, colour } = opts.kit, ids = new Set<number>(); const bi = model.indices('body', 0); for (let i = 0; i < bi.length; i++) ids.add(model.splitSrc[bi[i]]);
    const fit = fitGarment(g, { pos: shape.pos, nrm: F.normals.get('body')!, joints: Float32Array.from(shape.joints), ids: Int32Array.from(ids), skinJ: model.skinJ, skinW: model.skinW }, opts.kit.style ?? {});
    const belt = beltLook(outfit), bp = belt ? beltParts(g) : null; if (bp && belt!.buckle) sizeBuckle(bp, fit.pos, belt!.size);
    let idx = (opts.kit.lod >= 3 ? g.idx_l3 : opts.kit.lod >= 2 ? g.idx_l2 : null) ?? fit.idx ?? g.idx; const gone = bp ? beltHidden(g, belt!) : null; if (gone && (gone(1) || gone(2))) { const I0 = idx; idx = I0.filter((_: number, i: number) => !gone(bp![I0[i - (i % 3)]])) as typeof idx; }
    const vc = g.vcol, sl = g.slot;
    // the kit's own luminance per slot (folds, seams, buttons) modulates the outfit's fabric colour
    const lum = (v: number) => vc ? (0.2126 * vc[v * 3] + 0.7152 * vc[v * 3 + 1] + 0.0722 * vc[v * 3 + 2]) / 255 : 0.5;
    const mean = new Map<number, [number, number]>();
    for (let i = 0; i < idx.length; i++) { const v = idx[i], k = sl ? sl[v] : 3, m = mean.get(k) ?? [0, 0]; m[0] += lum(v); m[1]++; mean.set(k, m); }
    const map = new Map<number, number>(), sj = [0, 0, 0, 0], sw = [0, 0, 0, 0];
    const s2l = (c: number) => { const x = c / 255; return x <= 0.04045 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4; };
    // (a few faces on the outer slot with no coat: Teddy's shirtsleeves carry a wristwatch, which took the shirt's colour)
    let outerN = 0; if (sl) for (let v = 0; v < sl.length; v++) if (sl[v] === 3) outerN++; const watch = outerN > 0 && outerN < 100;
    const emit = (v: number) => {
      let o = map.get(v); if (o !== undefined) return o;
      const k = sl ? sl[v] : 3, base = watch && k === 3 ? [0.05, 0.035, 0.025] as [number, number, number] : bp?.[v] ? (bp[v] === 1 ? belt!.band : belt!.buckle ?? belt!.band) : colour(k), m = mean.get(k)!, r0 = lum(v) / Math.max(0.02, m[0] / m[1]), r = r0 < 0.45 ? 1 : Math.min(1.3, Math.max(0.7, r0)); // far darker than its slot: a hole or gutter in the texture, not shading
      const denim = k === 2 && outfit.bottom.kind === 'jeans' && lod <= 1;
      const c: [number, number, number] = base ? [base[0] * r, base[1] * r, base[2] * r] : vc ? [s2l(vc[v * 3]), s2l(vc[v * 3 + 1]), s2l(vc[v * 3 + 2])] : [0.2, 0.2, 0.2];
      for (let q = 0; q < 4; q++) { sj[q] = (fit.follow?.sj ?? g.sj)[v * 4 + q]; sw[q] = fit.follow ? fit.follow.sw[v * 4 + q] : g.sw[v * 4 + q] / 255; }
      mb.slot = k === 5 ? 5 : k;
      o = mb.vertex([fit.pos[v * 3], fit.pos[v * 3 + 1], fit.pos[v * 3 + 2]], [fit.nrm[v * 3], fit.nrm[v * 3 + 1], fit.nrm[v * 3 + 2]], sj, sw, { cA: c, cB: denim ? denimSeam(shape.joints, [fit.pos[v * 3], fit.pos[v * 3 + 1], fit.pos[v * 3 + 2]]) : c, m0: [denim ? 11 : 0, denim ? 0.0035 : 1, denim ? 0.9 : 0.8, 0], m1: [KIND.cloth, 0, 0.03, 0] });
      map.set(v, o); return o;
    };
    const OLD_KIT_HEM = typeof location !== 'undefined' && location.search.includes('oldkithem');
    const noTie = !!(sl && !colour(5)); // the kit's tie only when the outfit wears one
    // near ring: the cloth turned in at every cut edge (cuffs, hems, neckline), so an edge shows a thickness, not a sheet of paper
    // (not a tailored suit: its collars, lapels and pockets are doubled already, and their edges came out as jagged dark lines)
    if (lod <= 1 && !OLD_KIT_HEM && outerN < 100) {
      const weld = new Map<string, number>(), id = new Int32Array(fit.pos.length / 3).fill(-1);
      const wid = (v: number) => { if (id[v] < 0) { const s = `${Math.round(fit.pos[v * 3] * 5e3)},${Math.round(fit.pos[v * 3 + 1] * 5e3)},${Math.round(fit.pos[v * 3 + 2] * 5e3)}`; let w = weld.get(s); if (w === undefined) { w = weld.size; weld.set(s, w); } id[v] = w; } return id[v]; };
      for (const v of idx) wid(v);
      const cut = new Map<string, [number, number] | null>();
      for (let i = 0; i < idx.length; i += 3) for (let c = 0; c < 3; c++) { const a = idx[i + c], b = idx[i + (c + 1) % 3], x = id[a], y = id[b], s = x < y ? `${x},${y}` : `${y},${x}`; cut.set(s, cut.has(s) ? null : [a, b]); }
      const inn = new Map<number, number>(), T = 0.004;
      const inner = (v: number) => { let o = inn.get(v); if (o === undefined) { const e = emit(v), p = mb.posAt(e), N = fit.nrm, k = sl ? sl[v] : 3; for (let q = 0; q < 4; q++) { sj[q] = (fit.follow?.sj ?? g.sj)[v * 4 + q]; sw[q] = fit.follow ? fit.follow.sw[v * 4 + q] : g.sw[v * 4 + q] / 255; }
        const base = colour(k) ?? [0.2, 0.2, 0.2]; mb.slot = k; o = mb.vertex([p[0] - N[v * 3] * T, p[1] - N[v * 3 + 1] * T, p[2] - N[v * 3 + 2] * T], [-N[v * 3], -N[v * 3 + 1], -N[v * 3 + 2]], sj, sw, { cA: [base[0] * 0.7, base[1] * 0.7, base[2] * 0.7], cB: [base[0] * 0.7, base[1] * 0.7, base[2] * 0.7], m0: [0, 1, 0.9, 0], m1: [KIND.cloth, 0, 0.03, 0] }); inn.set(v, o); } return o; };
      for (const e of cut.values()) { if (!e || g.role?.[e[0]] || (app.sex >= 0.5 && fit.pos[e[0] * 3 + 1] > shape.joints[JI.neck_01 * 3 + 1] - 0.2 && Math.abs(fit.pos[e[0] * 3] - shape.joints[JI.neck_01 * 3]) < 0.12) || (sl && (sl[e[0]] > 3 || sl[e[1]] > 3))) continue; const [a, b] = e; if (opts.kit.style?.skirt && (!sl || sl[a] === 2 || fit.pos[a * 3 + 1] < shape.joints[JI.pelvis * 3 + 1])) continue; /* a swinging skirt keeps its single edge */
        if (sl && sl[a] === 1 && fit.pos[a * 3 + 1] < shape.joints[JI.spine_01 * 3 + 1] + 0.06 && Math.abs(fit.pos[a * 3] - shape.joints[JI.pelvis * 3]) < 0.25) continue; /* a hem in or on the waistband */
        const ia = inner(a), ib = inner(b); mb.tri(emit(b), emit(a), ia); mb.tri(emit(b), ia, ib); }
    }
    for (let i = 0; i < idx.length; i += 3) { if (noTie && (sl![idx[i]] === 5 || sl![idx[i + 1]] === 5 || sl![idx[i + 2]] === 5)) continue; mb.tri(emit(idx[i]), emit(idx[i + 1]), emit(idx[i + 2])); }
  }

  // --- hats, glasses, props ---
  mb.slot = 5;
  const carried = buildAccessories({ ...ctx, face: ff, app, subHead: opts.headFace }, mb);
  if (app.jewels && lod <= 1) jewellery(mb, app.jewels, shape.pos, shape.joints, model.skinJ, model.skinW, F.n, /raincoat|trench|overcoat/.test(outfit.outer?.kind ?? ''));

  // white/grey hair over an ICT head: no root shell under strands (it read as white sheets, a flap at the nape: Odessa);
  // the head's own scalp between thin white strands is right at her age

  const wantHair = lod <= 3 && (cutY === undefined || opts.keepHair);
  const capped = opts.headBand !== undefined;
  const hair = wantHair ? buildHair({ ...ctx, face: ff, app, covered, capped, noScalp: !!opts.noScalpHair, cards: opts.cards }) : null;
  // LOD 0 card styles also get the strand LOD (close-ups; Character switches by camera distance)
  const hairNear = STRAND_LOD && !opts.noStrands && !opts.noScalpHair && wantHair && lod === 0 && CARD_STYLES.has(app.hair.style) ? buildHair({ ...ctx, face: ff, app, covered, strands: true, capped }) : null;

  // --- shoe sole lift ---
  const lift = shoes.lift;
  mb.translate(lift);
  const joints = Float32Array.from(shape.joints);
  for (let j = 0; j < joints.length; j += 3) if (j > 0) joints[j + 1] += lift;
  const main = mb.finish();
  // inner pieces pushed under the outer ones where their local order broke (shirt shards through jacket backs)
  if (!(typeof location !== 'undefined' && location.search.includes('nolayer2'))) if (pieceEnd) layerPieces(main, pieceEnd[0], pieceEnd[1], outfit.top.tucked);
  if (!OLD_SKIN_HIDE) hideSkinUnder(main, joints, lod >= 2 && !OLD_MID_HEAD);
  if (hair) for (let i = 1; i < hair.position.length; i += 3) hair.position[i] += lift;
  const fitBody = opts.keepShape ? (() => { const ids = new Set<number>(); const bi = model.indices('body', 0); for (let i = 0; i < bi.length; i++) ids.add(model.splitSrc[bi[i]]); return { pos: shape.pos, nrm: F.normals.get('body')!, joints: Float32Array.from(shape.joints), ids: Int32Array.from(ids) }; })() : undefined;
  return { hang: opts.kit?.g.meta.hang, scalpless: !!opts.noScalpHair && wantHair, fitBody, main, hair, hairNear, joints, lift, face: ff, carried: carried.length ? carried : undefined, neckCut: neckCut.length ? Float32Array.from(neckCut) : undefined, stats: { tris: main.triangleCount, verts: main.vertexCount, hairTris: hair?.triangleCount ?? 0, ms: performance.now() - t0 } };
}

/** Skin normals computed in compact space (welded across UV seams), then gathered. */
function smoothSkinNormals(mb: MeshBuilder, model: BodyModel, used: Int32Array, F: Fields, from: number, i0: number) {
  // the body's LOD0 compact normals are smooth and seam-free; use them directly
  const N = F.normals.get('body')!;
  void i0;
  const arr = (mb as unknown as { nrm: { a: Float32Array } }).nrm.a;
  for (let s = 0; s < used.length; s++) {
    const v = used[s]; if (v < from) continue;
    const k = model.splitSrc[s];
    arr[v * 3] = N[k * 3]; arr[v * 3 + 1] = N[k * 3 + 1]; arr[v * 3 + 2] = N[k * 3 + 2];
  }
}

function eyes(model: BodyModel, shape: BodyShape, app: Appearance, lod: number, mb: MeshBuilder) {
  // Our own eyeballs (UV spheres) sized from MakeHuman's eye helpers; iris faces +Z at rest and
  // the eye joints rotate them (look-at). Sclera, iris, pupil and the wet highlight are shaded.
  const P = shape.pos, J = shape.joints;
  // very dark irises read as a black disc against the pupil: keep the iris visibly brown
  const iris = lin(app.eyeColor).map((c, i) => Math.max(c, lin('#4a2c18')[i] * 0.9)) as [number, number, number];
  // sclera is never paper-white: a warm off-white, a little darker with age
  const sclera = lin(app.age > 60 ? '#c4b8a4' : '#d2c8b8');
  const seg = lod === 0 ? 20 : 12, rings = lod === 0 ? 14 : 8;
  for (const [g, joint] of [['helper-l-eye', JI.eye_l], ['helper-r-eye', JI.eye_r]] as const) {
    const c = [J[joint * 3], J[joint * 3 + 1], J[joint * 3 + 2]];
    const idx = model.indices(g, 0);
    let r = 0; for (let i = 0; i < idx.length; i++) { const k = model.splitSrc[idx[i]]; r += Math.hypot(P[k * 3] - c[0], P[k * 3 + 1] - c[1], P[k * 3 + 2] - c[2]); }
    r = (r / idx.length) * 1.03; // slightly over the helper so the lids rest on the ball (no dark gap at the rims)
    const base = mb.count;
    for (let i = 0; i <= rings; i++) {
      const th = (i / rings) * Math.PI; // 0 = front (+Z)
      for (let j = 0; j <= seg; j++) {
        const ph = (j / seg) * Math.PI * 2;
        const d = [Math.sin(th) * Math.cos(ph), Math.sin(th) * Math.sin(ph), Math.cos(th)];
        // corneal bulge over the iris
        const bulge = th < 0.45 ? 0.08 * r * Math.cos((th / 0.45) * Math.PI / 2) : 0;
        mb.vertex([c[0] + d[0] * (r + bulge), c[1] + d[1] * (r + bulge), c[2] + d[2] * (r + bulge)], d, [joint, 0, 0, 0], [1, 0, 0, 0],
          { cA: iris, cB: sclera, m0: [th, 0.42, 0.15, 0.05], m1: [KIND.eye, d[1], -d[0] * (Math.sign(c[0] - (J[JI.eye_l * 3] + J[JI.eye_r * 3]) / 2) || 1), 0] }); // m1.y up, m1.z toward the nose (render/materials.ts)
      }
    }
    const w = seg + 1;
    for (let i = 0; i < rings; i++) for (let j = 0; j < seg; j++) { const a = base + i * w + j; mb.tri(a, a + w, a + 1); mb.tri(a + 1, a + w, a + w + 1); }
  }
}
// eyes: push indices one at a time (triangles come straight from the index list)
const pending: number[] = [];
function idxPush(mb: MeshBuilder, v: number) { pending.push(v); if (pending.length === 3) { mb.tri(pending[0], pending[1], pending[2]); pending.length = 0; } }

function teeth(model: BodyModel, shape: BodyShape, app: Appearance, lod: number, mb: MeshBuilder) {
  const P = shape.pos;
  // in the mouth's shadow (x0.22): the base mesh's lips rest a hair apart, and full-bright teeth showed through as a white line,
  // a grimace on every generated face at close range (board 119, oversight); ?brightteeth for the old
  const tk = typeof location !== 'undefined' && location.search.includes('brightteeth') ? 1 : 0.22;
  const col = lin(app.age > 55 ? '#c8b894' : '#ddd2bc').map((c) => c * tk) as [number, number, number];
  for (const g of ['helper-upper-teeth', 'helper-lower-teeth']) {
    const idx = model.indices(g, lod);
    const map = new Map<number, number>();
    const base = mb.count, i0 = mb.indexCount;
    const sj = [0, 0, 0, 0], sw = [0, 0, 0, 0];
    for (let i = 0; i < idx.length; i++) {
      const s = idx[i];
      let v = map.get(s);
      if (v === undefined) {
        const k = model.splitSrc[s];
        for (let c = 0; c < 4; c++) { sj[c] = model.skinJ[k * 4 + c]; sw[c] = model.skinW[k * 4 + c] / 255; }
        v = mb.vertex([P[k * 3], P[k * 3 + 1], P[k * 3 + 2]], null, sj, sw, { cA: col, cB: col, m0: [0, 0, 0.35, 0], m1: [KIND.teeth, 0, 0, 0] });
        map.set(s, v);
      }
      idxPush(mb, v);
    }
    mb.computeNormals(base, mb.count, i0);
  }
}

export { fabricMat };
