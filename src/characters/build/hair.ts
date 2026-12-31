/**
 * Hair: shell layers over MakeHuman's long-hair helper (scalp to mid-back), cut and shaped per
 * period style; facial hair and eyebrows as short shells on the face; lashes from the lash
 * helper cards. One alpha-tested draw (see render/materials.ts, hair material).
 */
import type { Appearance, HairStyle } from '../body/appearance';
import { JOINT_INDEX as JI } from '../rig';
import { clipSurface, type Field } from './clip';
import { PART } from './fields';
import type { FaceFrame } from './face';
import { faceMasks } from './face';
import type { GarmentCtx } from './garments';
import { lin } from './garments';
import { KIND, MeshBuilder, mergeSkin, type GeoArrays } from './MeshBuilder';
import { buildCards, CARD_STYLES, cardHairline, headMap } from './hairCards';
import { Rng } from '../util/rng';

type V3 = [number, number, number];
const OLD_CROP = typeof location !== 'undefined' && location.search.includes('oldcrop');
const OLD_MOUSTACHE = typeof location !== 'undefined' && location.search.includes('oldmoustache');
/** ?mousshell: the moustache as shells (before the cards; oversight on board 139: "a smudge is worse than none") */
/** card hair (textured strand cards over the shells): off on Low, where without MSAA their alpha cut hard and white or
 *  light hair read as spiky white blobs (oversight on interiors' mad_occupants_reshoot_v2, the cigar store at Low); the
 *  shells alone are a solid cap there. setCardHair from the factory and the build worker */
let CARD_HAIR = true;
export function setCardHair(on: boolean) { CARD_HAIR = on; }
const MOUS_ON = typeof location !== 'undefined' && /[?&]mous(&|=|$)/.test(location.search);
const MOUS_SHELL = typeof location !== 'undefined' && location.search.includes('mousshell');
const OLD_AFRO_EDGE = typeof location !== 'undefined' && location.search.includes('oldafroedge');
const sm = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

interface StyleShape {
  /** Lowest hair point at the back/sides (m relative to the eye line; negative = below). */
  length: number;
  /** Shell thickness at a vertex given (up 0..1, front 0..1, side 0..1). */
  thick: (up: number, front: number, side: number) => number;
  /** Fringe/hairline: how far the hair comes down the forehead (m above the brow). */
  fringe: number;
  /** the hairline comes this much lower at the temples (m) */ arch?: number;
  density: number;
  /** Strand noise frequency (higher = finer/curlier). */
  freq: number;
  layers: number;
  /** Afro-style volume: target radius beyond the scalp (m), applied radially from the head centre. */
  sphere?: number;
  /** Close-cropped coily hair: the round-volume grid, but the outer surface follows the scalp at this thickness (m) at
   *  the sides and back, plus the second value on top (a rounded crop, not a sphere round the head centre). */
  crop?: [number, number];
}
const STYLES: Record<HairStyle, StyleShape> = {
  bald: { length: 0.0, thick: () => 0.002, fringe: 0.08, density: 0.25, freq: 900, layers: 1 },
  // (freq 700, density 0.9: centimetre gaps showed the scalp, and grey stubble on a dark scalp read as a black-and-white leopard
  // pattern under every police cap: board 119, oversight P1. Stubble is fine and close: ~3x the frequency, fuller cover)
  buzz: { length: -0.01, thick: () => 0.003, fringe: 0.045, density: 1.12, freq: 2200, layers: 2 },
  short: { length: -0.035, thick: (u) => 0.006 + 0.008 * u, fringe: 0.045, density: 1, freq: 420, layers: 5 },
  sidePart: { length: -0.03, thick: (u, f) => 0.007 + 0.012 * u + 0.006 * f * u, fringe: 0.05, density: 1, freq: 380, layers: 6 },
  slick: { length: -0.04, thick: (u) => 0.005 + 0.007 * u, fringe: 0.06, density: 1, freq: 520, layers: 4 },
  combOver: { length: -0.03, thick: (u) => 0.003 + 0.004 * u, fringe: 0.07, density: 0.55, freq: 600, layers: 3 },
  pompadour: { length: -0.04, thick: (u, f) => 0.008 + 0.012 * u + 0.03 * f * u, fringe: 0.055, density: 1, freq: 380, layers: 7 },
  shag: { length: -0.11, thick: (u, _f, s) => 0.014 + 0.016 * u + 0.008 * s, fringe: 0.012, density: 0.95, freq: 300, layers: 8 },
  earLength: { length: -0.07, thick: (u, _f, s) => 0.012 + 0.012 * u + 0.006 * s, fringe: 0.02, density: 1, freq: 320, layers: 7 },
  feathered: { length: -0.1, thick: (u, f, s) => 0.016 + 0.018 * u + 0.012 * s + 0.006 * f, fringe: 0.03, density: 0.95, freq: 300, layers: 8 },
  curlyMid: { length: -0.05, thick: (u) => 0.015 + 0.01 * u, fringe: 0.04, density: 1, freq: 1500, layers: 8, sphere: 0.04 },
  afro: { length: -0.105, thick: () => 0.01, fringe: 0.04, density: 1, freq: 2200, layers: 10, sphere: 0.07 },
  afroShort: { length: -0.035, thick: () => 0.008, fringe: 0.045, density: 1, freq: 2600, layers: 6, sphere: 0.025, crop: [0.009, 0.008] },
  longStraight: { length: -0.36, thick: (u, _f, s) => 0.008 + 0.006 * u + 0.006 * s, fringe: 0.05, density: 1, freq: 260, layers: 7 },
  bob: { length: -0.1, thick: (u, _f, s) => 0.012 + 0.012 * u + 0.012 * s, fringe: 0.02, density: 1, freq: 300, layers: 7 },
  ponytail: { length: -0.05, thick: (u) => 0.006 + 0.006 * u, fringe: 0.055, density: 1, freq: 360, layers: 5 },
  braid: { length: -0.05, thick: (u) => 0.006 + 0.005 * u, fringe: 0.055, density: 1, freq: 500, layers: 5 },
  updo: { length: -0.03, thick: (u, f) => 0.012 + 0.03 * u * (1 - f * 0.6), fringe: 0.05, density: 1, freq: 400, layers: 7 },
  // set and sprayed: soft, dense volume (low-frequency noise; the roller bumps are geometry)
  setCurls: { length: -0.06, thick: (u, _f, s) => 0.022 + 0.018 * u + 0.008 * s, fringe: 0.035, density: 1.6, freq: 220, layers: 6 },
  cornrows: { length: -0.04, thick: () => 0.004, fringe: 0.05, density: 1, freq: 120, layers: 3 },
  flip: { length: -0.13, thick: (u, _f, s) => 0.014 + 0.014 * u + 0.012 * s, fringe: 0.03, density: 1, freq: 300, layers: 7 },
  // 1974 additions: a turned-under pageboy with full bangs, a short pixie crop, long centre-parted hair, and a
  // pressed-and-curled ear-length set
  pageboy: { length: -0.1, thick: (u, _f, s) => 0.012 + 0.01 * u + 0.01 * s, fringe: 0.012, density: 1, freq: 320, layers: 7 },
  pixie: { length: -0.03, thick: (u) => 0.006 + 0.007 * u, fringe: 0.025, density: 1, freq: 420, layers: 5 },
  centerPart: { length: -0.34, thick: (u, _f, s) => 0.007 + 0.005 * u + 0.006 * s, fringe: 0.05, density: 1, freq: 260, layers: 7 },
  pressedCurl: { length: -0.04, thick: (u, _f, s) => 0.016 + 0.014 * u + 0.006 * s, fringe: 0.04, density: 1.4, freq: 240, layers: 6 },
};

/** Without cards (Low) the solid shell is all there is: combed forward it hung over the brow in a straight edge, and a woman of 36 with a set, or a man with a
 *  parting, read as a teenager with a bowl cut (oversight, 25 Dec). There it is combed back: the forehead stays clear. ?lowfringe: as it was */
const CLEAR_BROW = 0.072, LOW_FRINGE = typeof location !== 'undefined' && location.search.includes('lowfringe');
export const shapeOf = (style: HairStyle): StyleShape => { const st = STYLES[style]; return CARD_HAIR || LOW_FRINGE || st.fringe >= CLEAR_BROW ? st : { ...st, fringe: CLEAR_BROW, arch: 0.02 }; };
/** ?oldbuzzlook: the grey buzz as the solid shell cap of board 121 */
const OLD_BUZZ_LOOK = typeof location !== 'undefined' && location.search.includes('oldbuzzlook');
export interface HairCtx extends GarmentCtx { face: FaceFrame; app: Appearance; covered: Uint8Array; /** strand LOD (close range): cards become strand clumps, no root shell */ strands?: boolean; /** keep the root shell under strands (an ICT head: no painted scalp; conformHairTo lays the shell on its scalp) */ rootShell?: boolean; /** a baked head with its own opaque scalp cap: no root shell */ capped?: boolean; /** authored hair (build/mhHair.ts) draws the scalp: only facial hair, brows and lashes here */ noScalp?: boolean; /** card hair whatever the tier's setting and the body LOD (cutscene cast on Low: Character cine) */ cards?: boolean }

/** Scalp coverage field for skin tinting under the hair (≥ 0 under hair). */
export function scalpField(ctx: Omit<HairCtx, 'covered'>): (k: number) => number {
  const { shape, app, face: ff } = ctx;
  const P = shape.pos;
  const st = shapeOf(app.hair.style);
  const hc = ff.headCenter;
  const eyeY = (ff.eyeL[1] + ff.eyeR[1]) / 2;
  const s = ff.eyeDist / 0.064;
  if (app.hair.style === 'bald') return () => -1;
  return (k) => {
    if (ctx.F.part[k] !== PART.head) return -1;
    const yy = P[k * 3 + 1];
    const fr = Math.max(0, (P[k * 3 + 2] - hc[2]) / (ff.headRadius * 0.9));
    const sd = Math.min(1, Math.abs(P[k * 3] - hc[0]) / (ff.headRadius * 0.85));
    // the tint stops 2 cm short of the shells' hairline so it never shows as a smudge below the hair
    const fringeY = ff.browY + (Math.max(st.fringe, 0.03) + 0.02) * s + app.hair.recession * 0.05 * s * (0.4 + sd) - (st.arch ?? 0) * s * sd * sd;
    // the eye sockets of a flat, wide face sit behind fr 0.35: without the second branch they took
    // the hair tint at eye level and read as black rings (board 80: Mi-sook, Marjorie)
    // (the same (1 - fr) blend as the shells' hairline in buildHair: no 13 mm step at fr 0.35)
    const frontCut = OLD_AFRO_EDGE ? (fr > 0.35 ? yy - fringeY + (1 - fr) * 0.02 : fr > 0.05 && sd < 0.7 ? yy - fringeY : 1)
      : fr > 0.35 || (fr > 0.05 && sd < 0.7) ? yy - fringeY + (st.sphere ? 0 : (1 - fr) * 0.02 * sm(0.25, 0.45, fr)) : 1;
    const earCut = sd > 0.75 && fr < 0.6 ? yy - (eyeY + 0.015 * s) : 1;
    return Math.min(frontCut, earCut, yy - (eyeY - 0.02 * s));
  };
}

/** ?noshellsnap: the root shell under strands stays on the hair helper (comparison) */
/** strand LOD: no root shell (it read as a translucent sheet under fine strands); the skin's scalp tint shows between strands. ?keepshell for comparison */
const NO_ROOT_SHELL = !(typeof location !== 'undefined' && location.search.includes('keepshell'));
const SNAP_SHELL = !(typeof location !== 'undefined' && location.search.includes('noshellsnap'));
export function buildHair(ctx: HairCtx): GeoArrays | null {
  const { model, shape, F, app, face: ff, lod } = ctx;
  const mb = new MeshBuilder();
  const P = shape.pos;
  const st = shapeOf(app.hair.style);
  const hat = ctx.outfit.hat;
  // hero/near LODs draw strand cards over a single scalp shell; crowds keep the shell stack
  const cardOn = CARD_HAIR || !!ctx.cards;
  const cards = cardOn && (lod <= 1 || !!ctx.cards) && CARD_STYLES.has(app.hair.style) && !(typeof location !== 'undefined' && location.search.includes('nocards'));
  // under cards: a solid scalp, a mid and an outer volume shell (the cards carry the strands)
  // under cards a single scalp shell: stacked mid/outer shells showed as horizontal scan lines at
  // grazing angles (their layer edges); the cards carry the volume
  const layerCount = cards ? 1 : Math.max(1, Math.round(st.layers * [1, 0.6, 0.35, 0.2][lod]));
  const cardHL = cards ? cardHairline(ctx) : null;
  const hmap = cards ? headMap({ ...ctx, face: ff }) : null;
  const col = lin(app.hair.color);
  const tip = col.map((c) => Math.min(1, c * 1.25 + 0.02)) as [number, number, number];
  const hc = ff.headCenter;
  const eyeY = (ff.eyeL[1] + ff.eyeR[1]) / 2;
  const s = ff.eyeDist / 0.064;

  // ---- scalp / hair shells on the hair helper --------------------------------------------------
  if (!ctx.noScalp && (app.hair.style !== 'bald' || app.hair.thinning < 0.95)) {
    // a buzz cut grows from the head itself: the body's own head triangles and normals, cut at the hairline and the hat band.
    // On MakeHuman's hair helper (a bowl off the skull, ~200 vertices at this LOD) it stood off the head and showed below a
    // police cap's band at the back as a flap (board 120; oversight: hair off the skull is the floating-heads class). ?oldbuzz
    const buzzScalp = app.hair.style === 'buzz' && !(typeof location !== 'undefined' && location.search.includes('oldbuzz'));
    // Low (CARD_HAIR off): the shells grow from our own skull, not the MakeHuman hair helper, whose Low LODs (2-3, all
    // body_low.bin keeps) are decimated into separate hanging strips that read as white spiky blobs (oversight, the cigar
    // store at Low). A solid cap with the style's thickness; long hair loses its length on Low. Afros keep their grid.
    const scalpCap = buzzScalp || (!cardOn && !st.sphere);
    const cap = scalpCap ? (() => { const bt = F.tris('body', Math.min(4, lod + 1)), out: number[] = []; for (let i = 0; i < bt.length; i += 3) if (F.part[bt[i]] === PART.head && F.part[bt[i + 1]] === PART.head && F.part[bt[i + 2]] === PART.head) out.push(bt[i], bt[i + 1], bt[i + 2]); return Uint32Array.from(out); })() : F.tris('helper-hair', Math.min(lod, 2));
    const Nh = scalpCap ? F.normals.get('body')! : F.normals.get('helper-hair')!;
    // buzz look (m1.w = 5, render/materials.ts): salt-and-pepper stubble dots over the skin, not a painted cap (oversight,
    // board 121)
    const buzzLook = buzzScalp && !cards && !OLD_BUZZ_LOOK;
    const front = (k: number) => Math.max(0, (P[k * 3 + 2] - hc[2]) / (ff.headRadius * 0.9));
    const up = (k: number) => Math.min(1, Math.max(0, (P[k * 3 + 1] - eyeY) / (ff.headRadius * 1.2)));
    const side = (k: number) => Math.min(1, Math.abs(P[k * 3] - hc[0]) / (ff.headRadius * 0.85));
    // a buzz cut shows its natural temple recession (no fringe hides it; oversight on board 121)
    const rec = app.hair.style === 'buzz' && !OLD_BUZZ_LOOK ? Math.max(app.hair.recession, 0.3) : app.hair.recession;
    const hatLine = hat && hat.kind !== 'pillbox' && hat.kind !== 'bellhopCap' ? ff.browY + (hat.kind === 'policeCap' || hat.kind === 'peakedCap' ? 0.02 : 0.03) * s : Infinity; // (a peaked cap sits low: accessories.ts)
    // hairline: forehead (front), temples (recession), around the ears, the nape/length cut
    // the hairline at a position (the afro grid evaluates it at its own points: board 130) and at a body vertex
    const hairlineAt = (x: number, yy: number, z: number) => {
      const fr = Math.max(0, (z - hc[2]) / (ff.headRadius * 0.9)), sd = Math.min(1, Math.abs(x - hc[0]) / (ff.headRadius * 0.85));
      // natural hair (afro, curls): the hairline arcs up at the temples rather than a straight fringe cut
      const fringeY = ff.browY + st.fringe * s + rec * 0.05 * s * (0.4 + sd) - (st.arch ?? 0) * s * sd * sd + (st.sphere ? 0.012 * s * sd * sd : 0) /* (0.03: the centre sat 3 cm under the temples, a peak of hair down the forehead: board 130) */;
      // the eye sockets of a flat, wide face sit behind fr 0.35: without the second branch they took
    // the hair tint at eye level and read as black rings (board 80: Mi-sook, Marjorie)
    // (the (1 - fr) lowering now blends in over fr 0.25-0.45: switched on at 0.35 it stepped the hairline 13 mm where a forehead
    // crosses fr 0.35, a square-sided tongue of hair down the middle of the forehead: seed 15 on board 130, ?oldafroedge. Natural
    // hair takes none of it: fr follows the brow ridge's curvature row to row, and the hairline broke into islands; its temple
    // arc is in fringeY)
    const frontCut = OLD_AFRO_EDGE ? (fr > 0.35 ? yy - fringeY + (1 - fr) * 0.02 : fr > 0.05 && sd < 0.7 ? yy - fringeY : 1)
      : fr > 0.35 || (fr > 0.05 && sd < 0.7) ? yy - fringeY + (st.sphere ? 0 : (1 - fr) * 0.02 * sm(0.25, 0.45, fr)) : 1;
      // ears: hair stays above/behind the ear unless the style is long
      const earCut = st.length > -0.06 && sd > 0.75 && fr > -0.1 && fr < 0.6 ? yy - (eyeY + 0.01 * s) : 1;
      const lenCut = yy - (eyeY + st.length * app.hair.length * s);
      return Math.min(frontCut, earCut, lenCut);
    };
    const hairline: Field = cardHL ? (k) => P[k * 3 + 1] - cardHL(Math.atan2(P[k * 3] - hc[0], P[k * 3 + 2] - hc[2])) : (k) => hairlineAt(P[k * 3], P[k * 3 + 1], P[k * 3 + 2]);
    const crown: Field = (k) => {
      // balding crown for thinning > 0.6 (comb-over keeps a thin layer instead)
      if (app.hair.thinning < 0.6 || app.hair.style === 'combOver') return 1;
      const top = up(k) > 0.85 && front(k) > -0.2 ? -1 : 1;
      return top;
    };
    const fields = [hairline, crown];
    if (hat) fields.push((k) => (P[k * 3 + 1] < hatLine + 0.01 ? 1 : -1));
    const vol0 = app.hair.volume;
    // (a close crop keeps its own grid under a hat: the helper-shell fallback stood off the skull and puffed out under the brim)
    if (st.sphere && vol0 > 0.1 && (!hat || (st.crop && !OLD_CROP))) {
      // ---- afro / curly volume on its own dense grid ------------------------------------------
      // Shells grown off the helper-hair mesh stretched its coarse triangles into flat facets (with
      // a fold down the middle) once the volume passed a few cm. Here a latitude/longitude grid around
      // a raised centre takes, per direction, the scalp radius, skin weights and hairline from the
      // nearest helper vertex, and the layers grow radially into a smooth round mass with coil clumps.
      const c: V3 = [hc[0], hc[1] + 0.03, hc[2] - 0.025];
      // sources: the helper-hair scalp plus the back half of our own head (the helper stops above the
      // nape, which left the afro ending in a slab with bare scalp under it)
      const ids = [...new Set(Array.from(cap))];
      for (let k = 0; k < F.n; k++) if (F.part[k] === PART.head && P[k * 3 + 2] < hc[2] - 0.01 && P[k * 3 + 1] < eyeY + 0.02) ids.push(k);
      const dirOf = (k: number) => { const d = [P[k * 3] - c[0], P[k * 3 + 1] - c[1], P[k * 3 + 2] - c[2]]; const l = Math.hypot(d[0], d[1], d[2]) || 1; return { d: [d[0] / l, d[1] / l, d[2] / l], l }; };
      const pre = ids.map((k) => ({ k, ...dirOf(k) }));
      const NT = lod === 0 ? 40 : lod === 1 ? 26 : 16, NP = NT * 2;
      const grid: { k: number; l: number; d: number[]; hl: number }[] = [];
      for (let i = 0; i <= NT; i++) for (let j = 0; j < NP; j++) {
        const th = (i / NT) * Math.PI * 0.88, ph = (j / NP) * Math.PI * 2; // from the crown down to ~140°
        const d = [Math.sin(th) * Math.sin(ph), Math.cos(th), Math.sin(th) * Math.cos(ph)];
        let best = pre[0], bd = -2;
        for (const q of pre) { const dd = q.d[0] * d[0] + q.d[1] * d[1] + q.d[2] * d[2]; if (dd > bd) { bd = dd; best = q; } }
        // directions the helper doesn't reach (face, below the hairline) get no hair
        // where the helper's coverage ends (the nape, behind the ears) the hair thins out over the last
        // few degrees instead of stopping as a wall (it read as a floating helmet brim)
        // (the hairline itself is taken at the grid point after the radius smoothing, below)
        const hlv = bd > 0.965 ? Math.min(cardHL || OLD_AFRO_EDGE ? hairline(best.k) : 1, crown(best.k), (bd - 0.965) * 1.5) : -1;
        grid.push({ k: best.k, l: best.l, d, hl: hlv });
      }
      // smooth the scalp radius across the grid: nearest-vertex picks jump between neighbours, which
      // stood out as flat sheets behind the ears
      const raw = grid.map((g) => g.l);
      for (let it = 0; it < 4; it++) {
        const ls = grid.map((g) => g.l);
        for (let i = 0; i <= NT; i++) for (let j = 0; j < NP; j++) {
          const a = i * NP + j; let sum = ls[a] * 2, n = 2;
          for (const [di, dj] of [[0, 1], [0, -1], [1, 0], [-1, 0]]) { const ii = i + di; if (ii < 0 || ii > NT) continue; sum += ls[ii * NP + ((j + dj + NP) % NP)]; n++; }
          grid[a].l = sum / n;
        }
      }
      // never further out than the scalp itself (smoothing lifted the shells off the nape: a floating brim)
      grid.forEach((g, i) => { g.l = Math.min(g.l, raw[i]); });
      // the hairline where the smoothed scalp actually is (at the nearest helper vertex, or at its raw radius, it jumped where
      // the nearest vertex changed: a tongue of hair with square sides down the forehead, board 130)
      if (!cardHL && !OLD_AFRO_EDGE) grid.forEach((g) => { if (g.hl >= -0.5) g.hl = Math.min(g.hl, hairlineAt(c[0] + g.d[0] * g.l, c[1] + g.d[1] * g.l, c[2] + g.d[2] * g.l)); });
      const R = ff.headRadius * 0.95 + st.sphere * vol0;
      for (let L = 0; L < layerCount; L++) {
        const h = layerCount === 1 ? 0.5 : L / (layerCount - 1);
        // one vertex per grid sample; the hairline cuts the grid's triangles at its zero crossing (whole cells in or out
        // stepped the edge a cell, ~1 cm, at a time: a rectangular notch at the temples and the forehead, board 130)
        type GS = { k: number; l: number; d: number[]; hl: number };
        const emit = (g: GS) => {
          const up = Math.max(0, g.d[1]), fr = Math.max(0, g.d[2]) * (1 - up);
          // outer radius: a rounded mass, fuller on top, pulled in over the face and at the hairline
          const outer = st.crop && !OLD_CROP ? g.l + (st.crop[0] + st.crop[1] * up) * (0.6 + 0.4 * vol0) * (1 - 0.3 * fr) : Math.max(g.l + 0.006, R * (0.92 + 0.12 * up) * (1 - 0.18 * fr));
          const taper = sm(0, 0.05, g.hl);
          let r = g.l + (outer - g.l) * taper * (0.08 + 0.92 * h) + 0.002;
          // under a hat: pressed flat to the scalp from just below the band up (the crown is hidden anyway)
          if (hat) { const y = c[1] + g.d[1] * r; r = g.l + (r - g.l) * (1 - sm(hatLine - 0.03, hatLine - 0.005, y) * 0.85); }
          const pos: V3 = [c[0] + g.d[0] * r, c[1] + g.d[1] * r, c[2] + g.d[2] * r];
          const js2: number[] = [], ws2: number[] = [];
          for (let q = 0; q < 4; q++) { const ww = model.skinW[g.k * 4 + q]; if (ww) { js2.push(model.skinJ[g.k * 4 + q]); ws2.push(ww / 255); } }
          const sj2 = [0, 0, 0, 0], sw2 = [0, 0, 0, 0]; mergeSkin(js2, ws2, sj2, sw2);
          const u = Math.atan2(g.d[0], g.d[2]) * ff.headRadius, vv = Math.acos(Math.max(-1, Math.min(1, g.d[1]))) * ff.headRadius;
          return mb.vertex(pos, g.d as V3, sj2, sw2, { cA: col, cB: tip, m0: [h, st.density * taper ** 0.7, st.freq, app.hair.texture], m1: [KIND.hair, 0, app.hair.grey, 2] }, [u, vv]);
        };
        const base = mb.count;
        for (const g of grid) emit(g);
        const cut = new Map<number, number>();
        const edgeV = (a: number, b: number) => {
          const key = Math.min(a, b) * grid.length + Math.max(a, b);
          let v = cut.get(key);
          if (v === undefined) {
            const A = grid[a], B = grid[b], t = A.hl / (A.hl - B.hl);
            const d = [0, 1, 2].map((q) => A.d[q] + (B.d[q] - A.d[q]) * t), dl = Math.hypot(d[0], d[1], d[2]) || 1;
            v = emit({ k: A.hl >= 0 ? A.k : B.k, l: A.l + (B.l - A.l) * t, d: d.map((x) => x / dl), hl: 0 });
            cut.set(key, v);
          }
          return v;
        };
        const tri = (a: number, b: number, cc: number) => {
          const ids = [a, b, cc], inside = ids.map((q) => grid[q].hl >= 0);
          const nIn = inside.filter(Boolean).length;
          if (nIn === 0) return;
          const vs = ids.map((q) => base + q);
          // under a hat the crown is hidden: no hair above the band (it poked through shallow caps)
          if (hat && vs.every((q) => mb.posAt(q)[1] > hatLine + 0.005)) return;
          if (nIn === 3) { mb.tri(vs[0], vs[1], vs[2]); return; }
          // Sutherland-Hodgman against hl >= 0, in winding order
          const poly: number[] = [];
          for (let e = 0; e < 3; e++) {
            const p0 = ids[e], p1 = ids[(e + 1) % 3];
            if (inside[e]) poly.push(base + p0);
            if (inside[e] !== inside[(e + 1) % 3]) poly.push(edgeV(p0, p1));
          }
          for (let q = 1; q + 1 < poly.length; q++) mb.tri(poly[0], poly[q], poly[q + 1]);
        };
        for (let i = 0; i < NT; i++) for (let j = 0; j < NP; j++) {
          const a = i * NP + j, b = i * NP + (j + 1) % NP, cc = (i + 1) * NP + j, d = (i + 1) * NP + (j + 1) % NP;
          if (OLD_AFRO_EDGE) {
            if (Math.min(grid[a].hl, grid[b].hl, grid[cc].hl, grid[d].hl) < 0) continue; // nothing past the hairline (no brim over the forehead or cheeks)
            if (hat && [a, b, cc, d].every((q) => mb.posAt(base + q)[1] > hatLine + 0.005)) continue;
            mb.tri(base + a, base + cc, base + b); mb.tri(base + b, base + cc, base + d);
          } else { tri(a, cc, b); tri(b, cc, d); }
        }
      }
    } else {
    const res = clipSurface(cap, fields);
    const sj = [0, 0, 0, 0], sw = [0, 0, 0, 0];
    const js: number[] = [], ws: number[] = [];
    const vol = app.hair.volume;
    // on a baked head the scalp cap (heads/scalpHair.ts scalpCapMesh) replaces the root shell under cards and strands
    for (let L = 0; L < (cards && (ctx.capped || (ctx.strands && NO_ROOT_SHELL && !ctx.rootShell)) ? 0 : layerCount); L++) {
      // (buzz with one layer, LOD 1+: that layer is the stubble root over the scalp, render/materials.ts)
      const h = cards ? 0 : layerCount === 1 ? (buzzLook ? 0 : 0.5) : L / (layerCount - 1);
      const base = mb.count, i0 = mb.indexCount;
      const map = res.verts.map((v) => {
        const pos = [0, 0, 0], nrm = [0, 0, 0];
        js.length = 0; ws.length = 0;
        let u = 0, vv = 0;
        for (let i = 0; i < v.ids.length; i++) {
          const k = v.ids[i], w = v.w[i];
          let th = st.thick(up(k), front(k), side(k)) * vol;
          if (app.hair.style === 'setCurls') {
            // set-and-sprayed rows of roller curls: a bumpy, rounded surface
            const uk = Math.atan2(P[k * 3] - hc[0], P[k * 3 + 2] - hc[2]) * ff.headRadius, vk = hc[1] + ff.headRadius - P[k * 3 + 1];
            th *= 0.7 + 0.55 * Math.abs(Math.sin((uk / 0.034) * Math.PI) * Math.sin((vk / 0.03) * Math.PI + (Math.floor(vk / 0.03) % 2) * 1.5));
          }
          let dir = [Nh[k * 3], Nh[k * 3 + 1], Nh[k * 3 + 2]];
          if (st.sphere && vol <= 0.1) {
            // close-cropped natural hair (a teeny-weeny afro): an even ~1 cm layer on the scalp that
            // tapers to nothing at the hairline: no bowl, no helmet edge
            th = (0.009 + 0.004 * up(k)) * sm(0, 0.03, hairline(k));
          } else if (st.sphere) {
            // afro: grow towards a rounded volume around the head centre
            // grown from a raised centre: up and out, not forward over the brow; rounded at the ears
            const d = [P[k * 3] - hc[0], P[k * 3 + 1] - (hc[1] + 0.035), P[k * 3 + 2] - (hc[2] - 0.02)];
            const l = Math.hypot(d[0], d[1], d[2]) || 1;
            d[1] = Math.max(d[1], -0.15 * l); // never grows downward over the face or ears
            dir = [d[0] / l, d[1] / l, d[2] / l];
            const fr = front(k) * (1 - up(k));
            th = Math.max(0, ff.headRadius * 0.95 + st.sphere * vol * (0.55 + 0.45 * up(k)) * (1 - 0.55 * fr) - l * 0.95) + 0.006;
            // rounded edge: the volume rises from zero at the hairline
            th *= 0.12 + 0.88 * sm(0, 0.045, hairline(k));
            const dl = Math.hypot(d[0], d[1], d[2]) || 1; dir = [d[0] / dl, d[1] / dl, d[2] / dl];
          }
          // (buzz on the body's own scalp: the root layer at 15% of ~2.5 mm sat ~0.4 mm off the skin and lost the depth test to it,
          // so the stubble dots never showed; 1.2 mm floor)
          const o = buzzScalp ? 0.0012 + th * 0.85 * h : th * (0.15 + 0.85 * h) * (cards ? 0.6 : 1);
          for (let c = 0; c < 3; c++) { pos[c] += (P[k * 3 + c] + dir[c] * o) * w; nrm[c] += Nh[k * 3 + c] * w; }
          for (let c = 0; c < 4; c++) { const ww = model.skinW[k * 4 + c]; if (ww) { js.push(model.skinJ[k * 4 + c]); ws.push((ww / 255) * w); } }
          // strand coordinates: around the head (u) and down from the crown (v), in metres
          if (scalpCap) {
            // on the body's closed head the atan2 seam at the back is inside the hair: triangles across it interpolated the
            // whole circle (a strip down the back). Around the x axis the wrap points down into the neck, where no hair is
            u += (P[k * 3] - hc[0]) * w;
            vv += (Math.PI / 2 + Math.atan2(hc[2] - P[k * 3 + 2], P[k * 3 + 1] - hc[1])) * ff.headRadius * w;
          } else {
            u += Math.atan2(P[k * 3] - hc[0], P[k * 3 + 2] - hc[2]) * ff.headRadius * w;
            vv += (hc[1] + ff.headRadius - P[k * 3 + 1]) * w;
          }
        }
        mergeSkin(js, ws, sj, sw);
        const nl = Math.hypot(nrm[0], nrm[1], nrm[2]) || 1;
        // strand LOD: the root shell lies on the scalp (2.5 mm). Built on MakeHuman's hair helper it stood centimetres
        // off the head and hung below the ear: under fine strands it showed as a translucent sheet (Odessa, Mayhew)
        if (cards && ctx.strands && SNAP_SHELL) {
          const d = [pos[0] - hmap!.c[0], pos[1] - hmap!.c[1], pos[2] - hmap!.c[2]], dl = Math.hypot(d[0], d[1], d[2]) || 1;
          const q = hmap!.at([d[0] / dl, d[1] / dl, d[2] / dl], 0.0025); pos[0] = q[0]; pos[1] = q[1]; pos[2] = q[2];
        }
        // under cards the scalp shell fades in over the first 12 mm inside the hairline (no hard edge)
        let soft = 1;
        // buzz: density fades over the last 12.5 mm inside the hairline (a soft edge, not a painted line)
        if (buzzLook) { let fy = 0; for (let i = 0; i < v.ids.length; i++) fy += hairline(v.ids[i]) * v.w[i]; soft = sm(0, 0.0125, fy); }
        if (cardHL) { let fy = 0; for (let i = 0; i < v.ids.length; i++) fy += hairline(v.ids[i]) * v.w[i]; soft = ctx.strands ? sm(0.004, 0.03, fy) : 0.35 + 0.65 * sm(0, 0.012, fy); } // under strands: gone at the hairline (its edge read as a dark band)
        // under strands the shell is the opaque cap: the hair's own colour in shadow (inside the mass), so no scalp shows
        // and a light grey shell no longer reads as a lit white sheet between strands (Odessa, oversight board 89)
        const capCol = ctx.strands ? (col.map((x) => x * 0.42) as typeof col) : col;
        return mb.vertex(pos, [nrm[0] / nl, nrm[1] / nl, nrm[2] / nl], sj, sw, {
          cA: capCol, cB: ctx.strands ? capCol : tip,
          // under cards the shells are the hair mass: dense, low-frequency, the cards carry the strands
          // (Low, CARD_HAIR off: dense enough that every layer is solid, a cap with the cut's silhouette; at its usual density the
          // outer layers' straight-strand noise cut hard into white strips without MSAA)
          m0: [h, soft * st.density * (cardHL ? 3 : 1) * (cardOn ? 1 : 3) * (app.hair.style === 'combOver' ? 0.6 : 1) * (1 - app.hair.thinning * 0.4), st.freq * (cardHL ? 0.35 : 1), app.hair.texture],
          // m1.w: 1 cornrows, 2 coily clumps (afro, curls)
          m1: [KIND.hair, 0, ctx.strands ? 0 : app.hair.grey, buzzLook ? 5 : app.hair.style === 'cornrows' ? 1 : ['afro', 'afroShort', 'curlyMid', 'setCurls'].includes(app.hair.style) ? 2 : 0],
        }, [u, vv]);
      });
      for (let i = 0; i < res.tris.length; i += 3) mb.tri(map[res.tris[i]], map[res.tris[i + 1]], map[res.tris[i + 2]]);
      void base; void i0;
    }
  }
  }

  if (cards && !ctx.noScalp) buildCards({ ...ctx, face: ff, app, strands: !!ctx.strands }, mb, hmap ?? headMap({ ...ctx, face: ff }));

  // ---- facial hair, brows (shells on the face) ---------------------------------------------------
  if (lod <= 2) {
    const fh = app.facialHair;
    // a moustache (alone or with sideburns) is strand cards in the scalp hair's colour and card texture, combed down and
    // out over the lip with soft card alpha: as shells it read as a dark smudge on the lip (oversight, seed 15)
    const mousCards = lod <= 1 && !OLD_MOUSTACHE && !MOUS_SHELL && (fh === 'moustache' || fh === 'moustacheSideburns');
    // generated moustaches are OFF until they read as hair (oversight on board 140: "a smudge is worse than none"): no
    // moustache shells or cards; sideburns stay. ?mous: the cards (dev), ?mousshell / ?oldmoustache: the shells
    const mousOff = (fh === 'moustache' || fh === 'moustacheSideburns') && !MOUS_ON && !MOUS_SHELL && !OLD_MOUSTACHE;
    const want = (m: number[]) => {
      const beard = fh === 'beard' ? m[2] : fh === 'goatee' ? m[2] * (1 - sm(0.025 * s, 0.035 * s, Math.abs(0))) : 0;
      const mous = fh === 'moustache' || fh === 'moustacheSideburns' || fh === 'horseshoe' || fh === 'beard' || fh === 'goatee' ? m[4] : 0;
      const side = fh === 'sideburns' || fh === 'moustacheSideburns' || fh === 'beard' ? m[5] : 0;
      return { beard: Math.max(beard, mousCards || mousOff ? 0 : mous, side), brow: m[1], mous };
    };
    const masks = [0, 0, 0, 0, 0, 0, 0];
    const cache = new Map<number, { beard: number; brow: number; mous: number }>();
    const mOf = (k: number) => { let r = cache.get(k); if (!r) { faceMasks(k, P, F, ff, masks); r = want(masks); if (fh === 'horseshoe') { const dx = Math.abs(P[k * 3]) - 0.024 * s; r.beard = Math.max(r.beard, masks[2] * sm(-0.004, 0.002, dx) * sm(ff.chin[1] - 0.005, ff.chin[1] + 0.02, P[k * 3 + 1])); } cache.set(k, r); } return r; };
    const bodyTris = F.tris('body', Math.min(4, lod + 1));
    const headTris: number[] = [];
    for (let i = 0; i < bodyTris.length; i += 3) if (F.part[bodyTris[i]] === PART.head || F.part[bodyTris[i]] === PART.neck) headTris.push(bodyTris[i], bodyTris[i + 1], bodyTris[i + 2]);
    const T = Uint32Array.from(headTris);
    const Nb = F.normals.get('body')!;
    const groups: { field: Field; th: number; layers: number; density: number; freq: number; color: [number, number, number]; sub: number }[] = [];
    // (near bodies: grown hair by hair instead, hair/beard.ts; Character adds it)
    if (lod >= 2 && fh !== 'none' && fh !== 'stubble' && !((mousCards || mousOff) && fh === 'moustache')) groups.push({ field: (k) => mOf(k).beard - 0.25, th: fh === 'beard' ? 0.012 : 0.0055, layers: lod === 0 ? 4 : fh === 'beard' ? 2 : 3, density: fh === 'beard' ? 1 : OLD_MOUSTACHE ? 0.92 : 0.8, freq: fh === 'beard' ? 900 : OLD_MOUSTACHE ? 1300 : 2400, color: lin(app.facialHairColor), sub: 1 }); // (a moustache: three sparser layers, the skin showing between strands; at 0.92 it read as a black blob, board 133)
    if (false) groups.push({ field: (k) => mOf(k).brow - 0.45, th: 0.0018, layers: lod === 0 ? 3 : 2, density: 0.9, freq: 1400, color: lin(app.facialHairColor).map((c) => c * 0.85) as [number, number, number], sub: 2 });
    const sj = [0, 0, 0, 0], sw = [0, 0, 0, 0];
    const js: number[] = [], ws: number[] = [];
    for (const g of groups) {
      const res = clipSurface(T, [g.field]);
      for (let L = 0; L < g.layers; L++) {
        // (a layer at h = 0 is the shader's solid root, and the moustache read as a black blob: oversight on board 130. A moustache
        // starts at 0.35: the inner layers of a shell stack are near-solid by design, and on the lip that read as a slab; a full
        // beard keeps its dense base)
        const h0 = fh === 'beard' ? 0.1 : 0.35, h = g.layers === 1 ? 0.5 : h0 + (1 - h0) * L / (g.layers - 1);
        const map = res.verts.map((v) => {
          const pos = [0, 0, 0], nrm = [0, 0, 0];
          js.length = 0; ws.length = 0;
          let u = 0, vv = 0, fv = 0;
          for (let i = 0; i < v.ids.length; i++) {
            const k = v.ids[i], w = v.w[i];
            fv += g.field(k) * w;
            const o = g.th * (0.1 + 0.9 * h);
            for (let c = 0; c < 3; c++) { pos[c] += (P[k * 3 + c] + Nb[k * 3 + c] * o) * w; nrm[c] += Nb[k * 3 + c] * w; }
            for (let c = 0; c < 4; c++) { const ww = model.skinW[k * 4 + c]; if (ww) { js.push(model.skinJ[k * 4 + c]); ws.push((ww / 255) * w); } }
            u += P[k * 3] * w; vv += -P[k * 3 + 1] * w;
          }
          mergeSkin(js, ws, sj, sw);
          const nl = Math.hypot(nrm[0], nrm[1], nrm[2]) || 1;
          // thinning out over the region's outer edge (it ended as a cut-out shape)
          return mb.vertex(pos, [nrm[0] / nl, nrm[1] / nl, nrm[2] / nl], sj, sw, { cA: g.color, cB: g.color, m0: [h, g.density * sm(0, OLD_MOUSTACHE || fh === 'beard' ? 0.3 : 0.5, fv), g.freq, app.hair.texture], m1: [KIND.hair, g.sub, app.hair.grey, 0] }, [u, vv]);
        });
        for (let i = 0; i < res.tris.length; i += 3) mb.tri(map[res.tris[i]], map[res.tris[i + 1]], map[res.tris[i + 2]]);
      }
    }
    if (mousCards && !mousOff) {
      // roots scattered by area over the moustache mask (its weight thins them toward the edges)
      const rng = new Rng((app.seed ^ 0x6d6f7573) >>> 0);
      // light (grey, white, blond) hair: 0.55x the width at 1.8x the count, so the cards read as fine strands; at full width
      // white cards over dark skin read as flakes (board 141: Walter Hollis, Ezekiel Barber)
      const hc0 = lin(app.hair.color), lum0 = 0.3 * hc0[0] + 0.6 * hc0[1] + 0.1 * hc0[2], lt = sm(0.12, 0.35, lum0 + (0.45 - lum0) * app.hair.grey);
      const N = Math.round((lod === 0 ? 520 : 300) * (1 + 0.8 * lt)), L0 = 0.0075 * s, W = (lod === 0 ? 0.0034 : 0.0042) * s * (1 - 0.45 * lt), segs = lod === 0 ? 3 : 2;
      const col = lin(app.hair.color), tip = col.map((x) => Math.min(1, x * 1.15 + 0.01)) as [number, number, number];
      const tris: number[] = [], wts: number[] = [];
      let total = 0;
      for (let i = 0; i < T.length; i += 3) {
        const a = T[i], b = T[i + 1], c = T[i + 2];
        const m = (mOf(a).mous + mOf(b).mous + mOf(c).mous) / 3;
        if (m < 0.2) continue;
        const e1 = [P[b * 3] - P[a * 3], P[b * 3 + 1] - P[a * 3 + 1], P[b * 3 + 2] - P[a * 3 + 2]], e2 = [P[c * 3] - P[a * 3], P[c * 3 + 1] - P[a * 3 + 1], P[c * 3 + 2] - P[a * 3 + 2]];
        const ar = 0.5 * Math.hypot(e1[1] * e2[2] - e1[2] * e2[1], e1[2] * e2[0] - e1[0] * e2[2], e1[0] * e2[1] - e1[1] * e2[0]);
        const w = ar * sm(0.2, 0.6, m); tris.push(i); wts.push(w); total += w;
      }
      let ci = 1000;
      for (let t = 0; t < tris.length && total > 0; t++) {
        const n = Math.floor((wts[t] / total) * N + rng.next());
        const ids = [T[tris[t]], T[tris[t] + 1], T[tris[t] + 2]];
        for (let q = 0; q < n; q++) {
          let b1 = rng.next(), b2 = rng.next(); if (b1 + b2 > 1) { b1 = 1 - b1; b2 = 1 - b2; }
          const bw = [1 - b1 - b2, b1, b2];
          const p = [0, 0, 0], nr = [0, 0, 0]; js.length = 0; ws.length = 0;
          let mm = 0;
          for (let v = 0; v < 3; v++) {
            const k = ids[v], w = bw[v]; mm += mOf(k).mous * w;
            for (let c = 0; c < 3; c++) { p[c] += P[k * 3 + c] * w; nr[c] += Nb[k * 3 + c] * w; }
            for (let c = 0; c < 4; c++) { const ww = model.skinW[k * 4 + c]; if (ww) { js.push(model.skinJ[k * 4 + c]); ws.push((ww / 255) * w); } }
          }
          mergeSkin(js, ws, sj, sw);
          const nl = Math.hypot(nr[0], nr[1], nr[2]) || 1; nr[0] /= nl; nr[1] /= nl; nr[2] /= nl;
          // combed down and out from the philtrum (the outer hairs fan toward the mouth corners), on the skin's tangent plane
          const x = p[0], out = Math.sign(x) * (0.15 + 0.75 * sm(0.002 * s, 0.024 * s, Math.abs(x))) + (rng.next() - 0.5) * 0.35;
          const d0 = [out, -1, 0.15], dn = d0[0] * nr[0] + d0[1] * nr[1] + d0[2] * nr[2];
          const d = [d0[0] - nr[0] * dn, d0[1] - nr[1] * dn, d0[2] - nr[2] * dn], dl = Math.hypot(d[0], d[1], d[2]) || 1; d[0] /= dl; d[1] /= dl; d[2] /= dl;
          const bt = [nr[1] * d[2] - nr[2] * d[1], nr[2] * d[0] - nr[0] * d[2], nr[0] * d[1] - nr[1] * d[0]];
          // roots kept 2 mm above the lip seam and tips at most 1 mm over it (on the coarser LOD 1 face the mask reaches the
          // vermilion and the cards hung onto the lip)
          const seamY = ff.mouth[1];
          if (p[1] < seamY + 0.002 * s) continue;
          const reach = d[1] < -0.2 ? (p[1] - (seamY - 0.001 * s)) / -d[1] : Infinity;
          const len = Math.min(reach, L0 * (0.75 + 0.5 * rng.next()) * (0.55 + 0.45 * sm(0.2, 0.7, mm))), layer = rng.next();
          const rows: number[][] = [];
          for (let i = 0; i <= segs; i++) {
            const tt = i / segs, w = W * (1 - 0.45 * tt);
            // lifted off the skin toward the tip (the lip curves away under a moustache; the root sits just above the skin)
            const lift = (0.0004 + 0.0007 * layer + 0.0018 * tt) * s;
            const row: number[] = [];
            for (const side of [-0.5, 0.5]) {
              const v: [number, number, number] = [0, 0, 0];
              for (let c = 0; c < 3; c++) v[c] = p[c] + d[c] * len * tt + nr[c] * lift + bt[c] * w * side;
              row.push(mb.vertex(v, [nr[0], nr[1], nr[2]], sj, sw, { cA: col, cB: tip, m0: [layer, 1, tt, app.hair.texture], m1: [KIND.hair, 4, app.hair.grey * 0.35, 0] }, [ci + side + 0.5, tt]));
            }
            rows.push(row);
          }
          for (let i = 0; i + 1 < rows.length; i++) { mb.tri(rows[i][0], rows[i + 1][0], rows[i + 1][1]); mb.tri(rows[i][0], rows[i + 1][1], rows[i][1]); }
          ci++;
        }
      }
    }
  }

  // ---- lashes ------------------------------------------------------------------------------------
  if (lod <= 1) {
    const idx = model.indices('lashes', lod);
    const map = new Map<number, number>();
    const sj = [JI.Head, 0, 0, 0], sw = [1, 0, 0, 0];
    const base = mb.count, i0 = mb.indexCount;
    const lc = lin('#1a1412');
    // upper lashes only: the helper's lower lashes land ~1 cm under the eye once the face targets apply (dark marks on
    // the cheeks of our generated heads: Mayhew, Mei-lin at 85 mm)
    const eyeYl = (ff.eyeL[1] + ff.eyeR[1]) / 2;
    for (let i = 0; i < idx.length; i += 3) {
      let my = 0; for (let c = 0; c < 3; c++) my += P[model.splitSrc[idx[i + c]] * 3 + 1] / 3;
      if (my < eyeYl - 0.001) continue;
      const tri = [0, 1, 2].map((c) => {
        const sIdx = idx[i + c];
        let v = map.get(sIdx);
        if (v === undefined) { const k = model.splitSrc[sIdx]; v = mb.vertex([P[k * 3], P[k * 3 + 1], P[k * 3 + 2]], null, sj, sw, { cA: lc, cB: lc, m0: [0.55, 0.62, 2600, 0], m1: [KIND.hair, 2, 0, 0] }, [model.splitUV[sIdx * 2], model.splitUV[sIdx * 2 + 1]]); map.set(sIdx, v); }
        return v;
      });
      mb.tri(tri[0], tri[1], tri[2]);
    }
    mb.computeNormals(base, mb.count, i0);
  }
  if (!mb.count) return null;
  const out = mb.finish();
  // greying at the temples: the grey gathers at the sides (over and in front of the ears, the sideburns) and the
  // crown stays dark; spread evenly, 30% grey strands read as light grey all over on black hair
  if (app.hair.greyAt === 'temples' && app.hair.grey > 0) {
    const R = ff.headRadius || 0.1;
    for (let v = 0; v < out.vertexCount; v++) {
      const x = out.position[v * 3] - hc[0], y = out.position[v * 3 + 1] - eyeY, z = out.position[v * 3 + 2] - hc[2];
      const side = Math.abs(x) / R, up = y / R, front = z / R;
      const sub = Math.round(out.m1[v * 4 + 1]);
      const temple = sm(0.45, 0.8, side) * (1 - sm(0.25, 0.85, up)) * (0.55 + 0.45 * sm(-0.6, 0.1, front));
      // facial hair: a little grey at the corners only
      const w = sub === 1 ? 0.35 : sub === 2 ? 0.2 : Math.min(1, temple * 2.6);
      out.m1[v * 4 + 2] = Math.min(0.85, app.hair.grey * w * 1.4);
    }
  }
  return out;
}
