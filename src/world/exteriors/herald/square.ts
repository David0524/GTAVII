/**
 * The rest of Herald Square: Krumpette's (Korvettes in life: the 1902 Saks store, refaced in windowless marble panels in 1967), the Hotel McAlpin
 * and the Marbridge building. Source for content: Library of Congress ppmsca 70777 (the square from above, 1949-67), press accounts of the 1967
 * refacing (vertical marble strips, glass between). Names: content/brands.json and landmarks.json.
 */
import type { BuildingSpec, FaceSpec, FacadeTools } from '../facade';
import { bayKinds, shopEdges } from '../facade';
import { GLYPHS_ITALIC } from '../glyphsItalic';
import { GLYPHS_ROMAN } from '../glyphsRoman';
import type { Kit, MatKey } from '../kit';
import { letters, lettersWidth } from '../props';
import { begin, glowDisc, inset, paint, rnd, showWindows, spread, type Front } from './mercys';
import { MARBRIDGE_H, marbridgeShadow, marbridgeUpper } from './marbridge';
import { BRICK, joints, letterBand, PODIUM, podiumBuild, podiumShadow, roofSpec, SHAFT_H, shaftBuild, shaftFaces, shaftShadow } from './mcalpin';
import { letterGlow, letterRim } from './letterGlow';
import { canopyDress, hotelEntrance, luggageCart, RUN_D, RUN_W, runner } from './lobby';

type P2 = [number, number]; type V3 = [number, number, number]; type Lod = 0 | 1 | 2;
const bboxOf = (p: P2[]): BuildingSpec['bbox'] => [Math.min(...p.map((v) => v[0])), Math.max(...p.map((v) => v[0])), Math.min(...p.map((v) => v[1])), Math.max(...p.map((v) => v[1]))];

// ---------------------------------------------------------------- Krumpette's
const NEON: V3 = [0.2, 0.52, 1.0], VEIN: V3 = [2.35, 2.93, 3.9], SMOKE: V3 = [0.045, 0.043, 0.042];
const KP: P2[] = [[-391.94, -832.09], [-349.58, -832.1], [-346.09, -834.58], [-346.21, -861.96], [-348.17, -872.22], [-354.31, -888.33], [-359.87, -892.57], [-380.21, -892.17]];
const KFRONT: Front = { top: 4.3, band: 4.4, name: null, letter: NEON, h: 0.5, canopy: "KRUMPETTE'S", store: 'krumpettes' };
const K_ROOF = 41.6, K_TOP = 37.3 /* the ribs end here */, K_BASE = 6.2;
/** grey-white marble slabs, about 42% before the street dirt, on the stone set, which has a grain of its own */
const FOOT: V3 = [1.68, 1.91, 2.17]; // (neutral gray by daylight, measured in the game at 18:30 against the flat paint it replaces; at night the lamps mislead)
/** the same marble as smooth slabs: 'fascia' has a satin face and no grain of its own (the stone set made poured concrete of it); every corner is taken from one plain spot of its sheet */
const SLAB: V3 = [0.5, 0.505, 0.55], SATIN: [number, number] = [36 / 1024, 1 - 684 / 1024];
/** the marble's gray veins on one slab: two or three thin lines running the same slant, each breaking and swelling, one of them forking */
function veins(k: Kit, s0: number, s1: number, y0: number, y1: number, d: number, lod: Lod) {
  const um = k.uvMap; k.uvMap = () => SATIN; const n = 1 + Math.floor(rnd() * 2.6), w = s1 - s0, slant = 0.9 + rnd() * 1.6; for (let i = 0; i < n; i++) { let s = s0 + rnd() * w * 0.4, y = y0 + rnd() * (y1 - y0) * 0.8; const g = 0.3 + rnd() * 0.16, m = lod ? 3 : 6, a = 0.004 + rnd() * 0.012; k.col = [g * 0.98, g, g * 1.12];
    for (let q = 0; q < m && s < s1 - 0.02 && y < y1 - 0.02; q++) { const x = Math.min(s1, s + (w / m) * (0.5 + rnd() * 0.9)), v = Math.min(y1, y + (w / m) * slant * (0.2 + rnd() * 1.5)), h0 = a * (0.4 + rnd()), h1 = a * (0.4 + rnd()); k.poly('fascia', [[s, y - h0, d], [x, v - h1, d], [x, v + h1, d], [s, y + h0, d]], [0, 0, 1]); if (rnd() < 0.3) { const fx = Math.min(s1, s + w * 0.22), fy = Math.max(y0, y - 0.05 - rnd() * 0.3); k.poly('fascia', [[s, y - h0 * 0.6, d], [fx, fy, d], [fx, fy + 0.004, d], [s, y + h0 * 0.6, d]], [0, 0, 1]); } s = x; y = v; } }
  k.uvMap = um; k.col = null;
}
const cloud = (s: number, y: number) => 0.9 + 0.07 * Math.sin(s * 0.37 + Math.sin(y * 0.21) * 1.9) + 0.045 * Math.sin(y * 0.53 + s * 0.19 + 1.3) + 0.05 * Math.sin(s * 1.31 - y * 0.77) + 0.045 * Math.sin(y * 1.9 + s * 2.3);
/** the front as a color photograph of the Christmas season of 1974 shows it (Stoessel, on pleasantfamilyshopping.blogspot.com, 2012/12): a plain stone base
 *  with separate framed show windows, over it marble panels the height of the building with a narrow dark slot between each two, no window anywhere; the
 *  name small and blue, low on the wall, and once more upright at the corner */
function krumpettes(i: number) {
  return (k: Kit, oy: number, lod: Lod, t: FacadeTools, part?: string) => {
    const a = KP[i], b = KP[i + 1]; begin(k, lod, t, 4380 + i); const { fr, L: len } = t.frameFor(a, b, oy); k.f = fr; const M: MatKey = 'sash'; // (no joints of its own: the ashlar set showed square seams across the slabs)
    if (part === 'distant') { k.col = [0.44, 0.43, 0.41]; k.uvMap = () => [0, -5]; k.wall('farwall', 0, len, -0.5, K_TOP + 0.35); k.col = [0.13, 0.165, 0.105]; k.wall('farwall', 0, len, K_TOP + 0.35, K_ROOF + 0.35); k.col = [0.2, 0.19, 0.18]; for (let s = 1.6; s < len - 0.4; s += 1.75) k.wall('farwall', s, s + 0.28, K_BASE, K_TOP - 0.4, 0.04); k.uvMap = null; k.col = null; return; }
    // the show windows: three metres of glass in a frame, blank stone between them
    const small = len < 5, n = small ? 0 : Math.max(1, Math.round((len - 1.2) / 5.4)), bays = Array.from({ length: n }, (_, q): [number, number] => { const c = ((q + 0.5) * len) / n; return [c - 1.95, c + 1.95]; });
    showWindows(fr, len, bays, new Map(i === 2 ? [[Math.min(2, n - 1), 'plain' as const]] : i === 4 ? [[1, 'plain' as const]] : i === 6 ? [[1, 'plain' as const]] : []), FOOT, 'stone', KFRONT);
    k.f = fr; paint(FOOT, 0.9); { const n = lod === 2 ? 1 : Math.max(1, Math.round(len / 1.4)); for (let q = 0; q < n; q++) { const a = (q * len) / n, b = ((q + 1) * len) / n, g = (s: number, y: number) => 0.92 * cloud(i * 61 + s, y); k.wall('stone', a, b, 4.35, K_BASE, 0, [g(a, 4.35), g(b, 4.35), g(b, K_BASE), g(a, K_BASE)]); } } if (lod < 2) { paint(SMOKE, 0.9); k.wall('paint', 0, len, 3.95, 3.985, 0.006); for (let s = 1.35; s < len; s += 2.7) k.wall('paint', s, s + 0.02, 3.985, K_BASE, 0.006); }
    // panels of uneven width, the slots between them
    const D = lod === 2 ? 0.0 : -0.34, S = 0.27, cuts: number[] = [0]; while (cuts[cuts.length - 1] < len - 1.7) cuts.push(cuts[cuts.length - 1] + [1.45, 1.75, 1.6, 1.95][Math.floor(rnd() * 4)]); cuts[cuts.length - 1] = len; if (cuts.length > 2 && cuts[cuts.length - 1] - cuts[cuts.length - 2] < 0.9) cuts.splice(cuts.length - 2, 1);
    const broad = len < 15 ? [] : (i === 2 ? [0.3, 0.72] : [0.55]).map((f) => cuts.reduce((m, c, q) => (q && q < cuts.length - 1 && Math.abs(c - f * len) < Math.abs(cuts[m] - f * len) ? q : m), 1)), gap = (q: number) => (broad.includes(q) ? 0.92 : S); // a few slots a good deal wider (Christmas 1974 and a postcard of about 1969)
    paint(SMOKE, 0.9); k.wall('paint', 0, len, K_BASE - 0.9, K_TOP, D - 0.005, [0.6, 0.6, 1, 1]);
    for (let q = 0; q + 1 < cuts.length; q++) {
      const s0 = cuts[q] + (q ? gap(q) / 2 : 0), s1 = cuts[q + 1] - (q + 2 < cuts.length ? gap(q + 1) / 2 : 0), v = 0.88 + rnd() * 0.2; paint([VEIN[0] * v, VEIN[1] * v, VEIN[2] * v], 1);
      if (lod === 2) k.wall(M, s0, s1, K_BASE, K_TOP, 0.03); else { k.box(M, s0, s1, K_BASE, K_TOP, D, 0.05, ['back', 'top', 'front', 'left', 'right'], 1, 0.9); { const keep = k.col; paint([0.16, 0.155, 0.15], 0.7); k.box('paint', s0, s1, K_BASE, K_TOP, D, 0.04, ['back', 'top', 'bottom', 'front'], 1, 1); k.col = keep; paint([VEIN[0] * v, VEIN[1] * v, VEIN[2] * v], 1); k.box(M, s0, s1, K_BASE, K_TOP, 0.04, 0.05, ['back', 'top', 'bottom', 'front'], 1, 0.9); } /* the slots' walls black with soot: at a flat angle they are what draws the uprights */ for (let e = 0; e < 6; e++) { // each slab its own piece of marble, one in ten put in later in another tone; over them the soot lies in clouds, thicker at the top and at the slabs' feet
        const h = (K_TOP - K_BASE) / 6, late = rnd() < 0.12 ? (rnd() < 0.5 ? 0.78 : 1.12) : 1, u = v * (0.8 + rnd() * 0.28) * late, w = (rnd() - 0.5) * 0.07, nx = lod ? 1 : 2, ny = lod ? 2 : 5, y0 = K_BASE + e * h; paint([SLAB[0] * u * (1 + w), SLAB[1] * u, SLAB[2] * u * (1 - w)], 1); k.uvMap = () => SATIN;
        const g = (s: number, y: number) => cloud(i * 61 + s, y) * (1 - 0.2 * Math.exp((y - K_TOP) / 2.5)) * (1 - 0.13 * Math.exp((y0 - y) / 0.5)), X = (q: number) => s0 + ((s1 - s0) * q) / nx, V = (q: number) => y0 + (h * q) / ny;
        for (let q = 0; q < nx; q++) for (let z = 0; z < ny; z++) k.wall('fascia', X(q), X(q + 1), V(z), V(z + 1), 0.05, [g(X(q), V(z)), g(X(q + 1), V(z)), g(X(q + 1), V(z + 1)), g(X(q), V(z + 1))]); k.uvMap = null; if (lod < 2 && y0 < 24) veins(k, s0, s1, y0 + 0.02, y0 + h - 0.02, 0.0525, lod); } } // each slab its own piece of marble
      if (lod < 2) { // the slabs: five to a panel, a hairline between; the rain's gray from the top
        for (let e = 1; e < 6; e++) { const y = K_BASE + (e * (K_TOP - K_BASE)) / 6; paint(SMOKE, 1); { const j = lod ? 0.022 : 0.014; k.wall('paint', s0, s1, y - j, y + j, 0.054); if (!lod) { paint([0.3, 0.31, 0.33], 1); k.wall('paint', s0, s1, y - j - 0.012, y - j, 0.0535); } } } // a hairline, filled with putty long gone black
        const run = (a: number, b: number, y1: number, h: number, q: number, d: number) => { k.rgb = [q, b - a, rnd()]; k.uvMap = (s, y) => [(s - a) / (b - a), (y1 - y) / h]; k.wall('streak', a, b, y1 - h, y1, d); k.rgb = null; k.uvMap = null; };
        run(s0, s1, K_TOP, 7 + rnd() * 16, 0.35 + rnd() * 0.45, 0.058); for (let e = 1; e < 6; e++) if (rnd() < 0.5) { const w = 0.2 + rnd() * 0.8, a = s0 + rnd() * Math.max(0, s1 - s0 - w); run(a, Math.min(s1, a + w), K_BASE + (e * (K_TOP - K_BASE)) / 6, 0.8 + rnd() * 3.6, 0.35 + rnd() * 0.55, 0.0605); } /* the joints weep */ }
    }
    paint(VEIN, 0.95); k.box(M, -0.05, len + 0.05, K_TOP, K_TOP + 0.35, -0.4, 0.12, [], 1, 0.6);
    if (lod < 2) for (let q = 1; q < cuts.length - 1; q++) if (rnd() < 0.8) { const w = gap(q) + 0.1 + rnd() * 0.5, h = 0.5 + rnd() * 1.3, a = cuts[q] - w / 2; k.rgb = [0.35 + rnd() * 0.5, w, rnd()]; k.uvMap = (s, y) => [(s - a) / w, (K_BASE - y) / h]; k.wall('streak', a, a + w, K_BASE - h, K_BASE, 0.012); k.rgb = null; k.uvMap = null; } // what the slots collect runs out at their feet
    // over the ribs the old store's attic in green copper, a floor high, with fine upright seams (a postcard of about 1969, measured by building research 1; the windows of
    // the 1950s closed); how far it stood back is not known
    paint([0.13, 0.165, 0.105], 1); k.wall('roofkit', 0, len, K_TOP + 0.3, K_ROOF, 0, [0.7, 0.7, 1, 1]); if (lod < 2) for (let q = 0.45; q < len; q += 0.9) { paint([0.08, 0.1, 0.066], 1); k.box('roofkit', q - 0.025, q + 0.025, K_TOP + 0.35, K_ROOF, 0, 0.04, ['back', 'top', 'bottom']); } paint([0.15, 0.185, 0.12], 1); k.box('roofkit', -0.05, len + 0.05, K_ROOF, K_ROOF + 0.35, -0.4, 0.14, [], 1, 0.6);
    // the name in blue tubes: low on the long fronts, upright on a slim blade at the Broadway corner
    if (len > 19) { { const c = i === 2 ? len * 0.3 : len / 2, W = lettersWidth("Krumpette's", 1.95, 0.03, GLYPHS_ITALIC); if (lod < 2) { paint([0.2, 0.196, 0.19], 1); letters(k, 'roofkit', "Krumpette's", c + 0.035, 7.3 - 0.07, 0.0615, 1.95, 0, 2, 0.03, GLYPHS_ITALIC); /* their own shade on the stone, under and beside them */ paint([0.09, 0.09, 0.09], 1); for (let q = 0; q < 11; q++) for (const y of [7.55, 8.35]) { const s = c - W / 2 + ((q + 0.55) * W) / 11; k.box('roofkit', s - 0.02, s + 0.02, y - 0.02, y + 0.02, 0.05, 0.135, ['back', 'front']); } } }
      paint([0.6, 0.86, 1.2], 1); letters(k, 'globe', "Krumpette's", i === 2 ? len * 0.3 : len / 2, 7.3, 0.13, 1.95, 0.07, lod, 0.03, GLYPHS_ITALIC); /* a flowing hand in pale blue tubes, as in the photograph */ if (lod < 2) { const c = i === 2 ? len * 0.3 : len / 2, W = lettersWidth("Krumpette's", 1.95, 0.03, GLYPHS_ITALIC) / 2; letterRim(k, { text: "Krumpette's", s: c, y: 7.3, h: 1.95, track: 0.03, G: GLYPHS_ITALIC }, 0.055, 0.134, 0.028, [0.17, 0.175, 0.18], [0.42, 0.43, 0.44]) /* cans of sheet metal, a bright lip holding the face */; letterGlow(k, { text: "Krumpette's", s: c, y: 7.3, h: 1.95, track: 0.03, G: GLYPHS_ITALIC }, [Math.max(0, c - W - 0.9), Math.min(len, c + W + 0.9), 5.95, 10.1], 0.075, 0.15, [0.0105, 0.023, 0.039], lod ? 0.16 : 0.1, 0.62) /* tight on the strokes: half a letter's width away it is gone */; } /* the tubes' light on the marble */ }
    if (i === 5) { const s = len / 2, y0 = 4.9, y1 = 11.6; for (const sd of [1, -1]) { const at = k.w(s + sd * 0.13, 0, sd > 0 ? 1.15 : 0.25), keep = k.f; k.f = { ox: at[0], oy: keep.oy, oz: at[2], tx: -sd * keep.nx, tz: -sd * keep.nz, nx: sd * keep.tx, nz: sd * keep.tz }; paint(NEON, 1); [...'KRUMPETTE', "'S"].forEach((c, q) => letters(k, 'globe', c, 0.45, y1 - 0.75 - q * 0.62, 0.012, 0.46, 0.04, 2)); k.f = keep; } paint(SMOKE, 1); k.box('paint', s - 0.13, s + 0.13, y0, y1, 0.25, 1.15, [], 1, 0.8); }
    paint(null, 1);
  };
}

/** shadow stand-ins: the street floor behind its show windows, the sign band as a slab, the shaft behind its glass, the parapet */
function krumpettesShadow(i: number) {
  const low = inset(KP, 1.8), high = inset(KP, 0.5);
  return (k: Kit, oy: number, t: FacadeTools) => {
    const run = (r: P2[], y0: number, y1: number) => { const { fr, L } = t.frameFor(r[i], r[i + 1], oy); k.f = fr; k.wall('shadow', 0, L, y0, y1); };
    run(low, -0.6, 4.5); run(high, 4.3, K_ROOF + 0.35);
    const { fr, L } = t.frameFor(KP[i], KP[i + 1], oy); k.f = fr; k.box('shadow', 0, L, 4.4, 6.2, -1.8, -0.1, []); k.box('shadow', 0, L, K_ROOF - 0.1, K_ROOF + 0.35, -0.5, 0.3, []);
    const door = ({ 2: 3, 4: 1, 6: 2 } as Record<number, number>)[i]; if (door !== undefined) { const [a, b] = spread(0.35, L - 0.35, 4.6)[door], c = (a + b) / 2; k.box('shadow', c - 3.15, c + 3.15, 3.55, 3.95, 0, 3.15, []); }
  };
}

// ---------------------------------------------------------------- Hotel McAlpin
const MC_BASE: P2[] = [[-255.63, -893.1], [-316.52, -893.01], [-315.55, -870.86], [-307.1, -848.66], [-300.9, -832.98], [-255.35, -833.04]];
/** the shaft's outline with its two light courts open to Broadway, reversed so that its walls face out */
const MC_SHAFT: P2[] = ([[-255.11, -889.76], [-255.05, -877.64], [-263.16, -877.56], [-263.01, -861.8], [-254.97, -861.88], [-254.95, -851.8], [-264.85, -852.39], [-264.71, -847.08], [-254.89, -847.14], [-254.83, -832.3], [-300.34, -832.23], [-306.29, -847.66], [-278.06, -847.43], [-278.27, -854.37], [-308.74, -853.98], [-314.9, -869.94], [-278.36, -870.08], [-278.49, -876.37], [-315.91, -876.25], [-315.97, -892.27], [-255.12, -892.42]] as P2[]);
const MC_TINT: BuildingSpec['tint'] = { acunit: [0.42, 0.41, 0.39] /* forty summers of soot */, brick: BRICK /* dark umber: 0.41 / 0.31 / 0.26 of the podium's stone, measured on four color photographs of 2020 to 2026 (oversight), a little soot: about 0.19 / 0.135 / 0.10 */, terracotta_buff: [0.88, 0.83, 0.78], limestone: [0.95, 0.94, 0.95], limestone_smooth: [0.92, 0.92, 0.95], stone: [0.95, 1.05, 1.2], iron: [0.075, 0.052, 0.03], shopfront: [0.2, 0.135, 0.075] /* statuary bronze (MC_METAL), not the street's green enamel */ };
/** the shop storey's painted iron is polished bronze here (flat color past the street's distance: the bronze has no far version) */
const MC_METAL: BuildingSpec['swap'] = { 0: { shopfront: 'bronze', iron: 'roofkit' }, 1: { shopfront: 'bronze', iron: 'roofkit' }, 2: { shopfront: 'roofkit', iron: 'roofkit' } };
/** What the shops sold. No photograph or list of 1974 was found: a drugstore and a candy shop stood at street level in the hotel's early photographs
 *  (Daytonian in Manhattan), the men's clothier is on the period views; the rest is a GUESS: the trades a big hotel let its street floor to. No grocery. */
const mcDoors: Record<number, { s: number; w: number; kindId?: number }[]> = { 0: [{ s: 4.3, w: 0.95, kindId: 9 } /* interiors have a florist's room here */, { s: 12.9, w: 0.95, kindId: 11 }, { s: 27.56, w: 1.6, kindId: 6 } /* the story's lunch counter (interiors' room, s 23.6 to 31.6) */, { s: 41.3, w: 0.95, kindId: 12 }, { s: 45.5, w: 0.95, kindId: 5 }, { s: 54.2, w: 0.95, kindId: 23 }], 1: [{ s: 6.9, w: 0.95, kindId: 11 }, { s: 11.8, w: 0.95, kindId: 1 }], 2: [{ s: 3, w: 0.95, kindId: 11 }, { s: 11, w: 0.95, kindId: 1 }, { s: 20.8, w: 0.95, kindId: 6 }] };
/** the bays without a door of their own on W 34th: the shop beside goes on, or a small trade of the hotel's; every awning the hotel's own dark canvas */
const mcDress = (kinds: (number | undefined)[]): FaceSpec['dress'] => kinds.map((kind) => ({ kind, awning: 'plain', color: [0.05, 0.085, 0.06] }));
/** the shop storey's bays on W 34th St. (4.22 m); two of them are the hotel's own entrance (lobby.ts), clear of the lunch counter's room beside it */
const SHOP_W = (60.89 - 1.814) / 14, ENT0 = 0.907 + 3 * SHOP_W + 0.28, ENT1 = 0.907 + 5 * SHOP_W - 0.28, ENTC = (ENT0 + ENT1) / 2;
const mcCorn = { h: 0.3, proj: 0.16, frieze: 'limestone_smooth', corbel: 'limestone_smooth', cap: 'limestone_smooth' } as BuildingSpec['cornice'];
function mcalpinBase(): BuildingSpec {
  const r = MC_BASE, face = (i: number): FaceSpec => ({ a: r[i], b: r[i + 1], kind: 'street', shopBay: 4.2, margin: 0.907, hipA: true, hipB: true, doors: mcDoors[i] ?? [] });
  const L = Math.hypot(r[1][0] - r[0][0], r[1][1] - r[0][1]), at = (s: number): P2 => [r[0][0] + ((r[1][0] - r[0][0]) * s) / L, r[0][1] + ((r[1][1] - r[0][1]) * s) / L], D = mcDoors[0];
  const east: FaceSpec = { ...face(0), b: at(ENT0), hipB: false, shopEdges: [0, 1, 2, 3].map((i) => 0.907 + i * SHOP_W), doors: D.filter((d) => d.s < ENT0), quiet: [4.5, 13.6], dress: mcDress([9, 3, 11]) };
  const west: FaceSpec = { ...face(0), a: at(ENT1), hipA: false, shopEdges: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map((i) => 0.28 + i * SHOP_W), doors: D.filter((d) => d.s > ENT1).map((d) => ({ ...d, s: d.s - ENT1 })), quiet: [0.2, 8.8], dress: mcDress([6, 6, 22, 17, 12, 5, 5, 23, 23]) };
  return { id: 'mcalpin_base', name: 'Hotel McAlpin, shops', address: '50 West 34th Street', gameId: 5652, bbox: bboxOf(r), collapse: 'faces', seat: MC_BASE, floors: [{ kind: 'shop', h: 4.7, mat: 'limestone_smooth', trim: 'limestone_smooth' }], cornice: mcCorn, roofH: 5, reveal: 0.34, tint: MC_TINT, swap: MC_METAL, ...({ plainShops: true } as object) /* (kit 1.5) the hotel's one bronze ground floor: no shop paints its own */, ownBoards: true, ownSigns: true, faces: [east, face(1), face(2), face(3), face(4), west], blades: [2], phase: 2 };
}
function mcalpinPodium(): BuildingSpec {
  const r = MC_BASE, faces: FaceSpec[] = r.slice(0, -1).map((a, i) => ({ a, b: r[i + 1], kind: 'street' }));
  return { id: 'mcalpin_mid', name: 'Hotel McAlpin, base', address: '50 West 34th Street', gameId: 5652, bbox: bboxOf(r), collapse: 'faces', seat: MC_BASE, lift: 4.7, floors: [{ kind: 'single', h: 12.9 }], cornice: { h: 0, proj: 0 }, roofH: 12.9, reveal: 0.34, tint: MC_TINT, faces, blades: [], ownFar: true, build: podiumBuild(r), proxy: podiumShadow(r) };
}
function mcalpinShaft(): BuildingSpec {
  return { id: 'mcalpin_shaft', name: 'Hotel McAlpin, shaft', address: '50 West 34th Street', gameId: 5652, bbox: bboxOf(MC_SHAFT), collapse: 'faces', seat: MC_BASE, lift: PODIUM, floors: [{ kind: 'single', h: SHAFT_H }],
    cornice: { h: 0, proj: 0 }, roofH: SHAFT_H, reveal: 0.22, tint: MC_TINT, faces: shaftFaces(MC_SHAFT), blades: [], ownFar: true, build: shaftBuild(MC_SHAFT), proxy: shaftShadow(MC_SHAFT) };
}
/** the map's own records of the hotel's roof (outlines and heights): each is cut away whole; what the 1912 photograph shows stands in their place */
const MC_ROOF: { id: number; h: number; from: number; ring: P2[] }[] = [
  { id: 5657, h: 99.2, from: 86.6, ring: [[-277.8, -845.9], [-278, -856.7], [-306.2, -856.7], [-310.5, -867.7], [-278.1, -867.5], [-278.2, -877.7], [-314.2, -877.4], [-314.3, -889.8], [-263.9, -889.8], [-263.8, -880.1], [-270.3, -880.1], [-270.4, -867.3], [-270.4, -861.8], [-270.4, -847], [-270.4, -846]] },
  { id: 5661, h: 92.0, from: 86.6, ring: [[-270.2, -833.5], [-299.1, -833.5], [-303.7, -845.7], [-277.8, -845.9], [-270.4, -846]] },
  { id: 5658, h: 105.0, from: 86.6, ring: [[-263, -861.8], [-270.4, -861.8], [-270.4, -867.3], [-263.1, -867.4]] },
  { id: 5659, h: 105.0, from: 86.6, ring: [[-255, -860.2], [-255, -851.8], [-261.8, -851.7], [-261.9, -852.4], [-262.1, -858.9], [-259.4, -859], [-259.4, -861.8], [-255, -861.9]] },
  { id: 5660, h: 105.0, from: 86.6, ring: [[-254.8, -833.6], [-270.2, -833.5], [-270.4, -846], [-270.4, -847], [-264.7, -847.1], [-254.9, -847.1]] },
];
/** the band over the shops: polished dark granite between bronze beads, two slabs a bay, each shop's trade on it in raised gilt letters. The names follow what the windows show (bayKinds) */
export const TRADE: Record<number, string> = { 1: 'BAR', 3: 'BEAUTY SALON', 5: "MEN'S WEAR", 6: 'LUNCHEONETTE', 9: 'FLOWERS', 11: 'LIQUORS', 12: 'CIGARS', 14: 'LOANS', 16: 'SHOE REPAIR', 17: 'TAILOR', 21: 'HARDWARE', 22: 'JEWELER', 23: 'DRUGS' };
/** three of them signed in script, the rest in Roman capitals */
export const SCRIPT: Record<number, string> = { 3: 'Beauty Salon', 9: 'Flowers', 22: 'Jewelers' };
function shopBand(k: Kit, oy: number, lod: Lod, t: FacadeTools) {
  const spec = mcalpinBase(), y0 = 3.76, y1 = 4.56;
  spec.faces.forEach((face, fI) => {
    const { fr, L } = t.frameFor(face.a, face.b, oy), e = shopEdges(face, L), kinds = bayKinds(spec, fI); k.f = fr; k.resetState();
    for (let i = 0; i + 1 < e.length; i++) {
      const a = e[i], b = e[i + 1], m = (a + b) / 2;
      if (lod < 2) for (const [p, q] of [[a, m], [m, b]]) { const v = 0.85 + rnd() * 0.3; paint([0.034 * v, 0.031 * v, 0.031 * v], 1); k.box('bronze', p + 0.004, q - 0.004, y0, y1, 0.16, 0.185, ['back'], 1, 0.9); }
      // a honed sill in the recess under the glass, sloping with the sidewalk (the pavement and the room's floor fought there in waves)
      if (lod < 2) { const g = (q: number, d: number) => { const w = k.w(q, 0, d), v = t.groundAt(w[0], w[2]); return v === null ? 0 : v + 0.15 - oy; }, p = a + 0.27, q = b - 0.27, N = 3; paint([0.8, 0.8, 0.82], 0.75);
        for (let u = 0; u < N; u++) { const s0 = p + ((q - p) * u) / N, s1 = p + ((q - p) * (u + 1)) / N, up = spec.faces[fI].doors?.some((e) => e.s > a && e.s < b) ? 0.03 : 0.09, y00 = g(s0, 0) + up, y11 = g(s1, 0) + up; k.poly('limestone_smooth', [[s0, y00, 0.05], [s1, y11, 0.05], [s1, y11, -0.32], [s0, y00, -0.32]], [0, 1, 0]); k.poly('limestone_smooth', [[s0, y00 - 0.12, 0.05], [s1, y11 - 0.12, 0.05], [s1, y11, 0.05], [s0, y00, 0.05]], [0, 0, 1]); } }
      if (kinds[i] === 12 && kinds[i - 1] !== 12) { // the cigar chain's own box of red plastic, lit from inside, over the hotel's band: every store of theirs has one (GUESS)
        const s0 = a + 0.06, s1 = b - 0.06, z0 = 3.68, z1 = 4.66; paint([0.3, 0.3, 0.3], 1); k.box('roofkit', s0, s1, z0, z1, 0.16, 0.46, ['back'], 1, 0.6); paint([0.5, 0.045, 0.03], 1); k.wall('globe', s0 + 0.05, s1 - 0.05, z0 + 0.05, z1 - 0.05, 0.463);
        for (const [t, y, hh] of [['UNANIMOUS', 4.16, 0.38], ['CIGAR STORES', 3.81, 0.25]] as const) { const h = Math.min(hh, (hh * (b - a - 0.6)) / lettersWidth(t, hh, 0.1)); paint([0.95, 0.88, 0.66], 1); letters(k, 'globe', t, m, y, 0.466, h, 0, 2, 0.1); } continue; }
      if (kinds[i] === kinds[i - 1]) continue; let j = i; while (kinds[j + 1] === kinds[i]) j++;
      const word = SCRIPT[kinds[i]] ?? TRADE[kinds[i]], G = SCRIPT[kinds[i]] ? GLYPHS_ITALIC : GLYPHS_ROMAN, tr = SCRIPT[kinds[i]] ? 0.04 : 0.13; if (!word) continue; const c = (a + e[j + 1]) / 2 + (fI === 5 && i === 0 ? 0.8 : 0) /* out from behind the canopy */, age = Math.abs(Math.sin((i + 3) * 41.3 + fI * 17.7) * 9137.1) % 1 /* every tenant's letters of another year and size: new leaf, dull leaf, bronze paint, cream paint */, h0 = (SCRIPT[kinds[i]] ? 0.5 : 0.42) * (0.62 + 0.54 * (Math.abs(Math.sin((i + 5) * 23.9 + fI * 7.1) * 5711.3) % 1)), h = Math.min(h0, (h0 * (e[j + 1] - a - (j > i ? 2.4 : 0.7))) / lettersWidth(word, h0, tr, G));
      const y = (y0 + y1) / 2 - h * 0.36, tubes = kinds[i] === 1 || (kinds[i] === 11 && fI === 0); /* the bar's and one liquor store's letters are lit: open tubes in a channel */ if (lod < 2) { paint([0.004, 0.004, 0.004], 1); letters(k, 'roofkit', word, c, y - 0.022, 0.1865, h, 0, 2, tr, G); }
      paint(age < 0.35 ? [0.7, 0.49, 0.19] : age < 0.6 ? [0.42, 0.31, 0.15] : age < 0.8 ? [0.33, 0.19, 0.09] : [0.62, 0.57, 0.44], 1); letters(k, 'roofkit', word, c, y, lod === 2 ? 0.17 : 0.2, h, 0.035, lod, tr, G); if (tubes && lod < 2) { const um = k.uvMap; k.uvMap = () => [0, 2500]; k.col = kinds[i] === 1 ? [1.3, 0.24, 0.1] : [0.9, 0.62, 0.3]; letters(k, 'globe', word, c, y, 0.237, h, 0, 2, tr, G); k.uvMap = um; }
    }
    // the limestone piers: greasy at hand height, splashed at the foot, a drip here and there from the band
    if (lod < 2) for (const p of e) { const a = p - 0.27, b = p + 0.27, w = k.w(p, 0, 0.2), v = t.groundAt(w[0], w[2]), g = v === null ? 0 : v + 0.15 - oy; const run = (y1: number, h: number, q: number, up: boolean, d: number) => { k.rgb = [q, b - a, rnd()]; k.uvMap = (s, y) => [(s - a) / (b - a), up ? (y - y1 + h) / h : (y1 - y) / h]; k.wall('streak', a, b, y1 - h, y1, d); k.rgb = null; k.uvMap = null; };
      run(g + 0.55 + rnd() * 0.35, 0.55 + rnd() * 0.35, 0.8 + rnd() * 0.3, true, 0.124); run(g + 1.55 + rnd() * 0.15, 0.75, 0.3 + rnd() * 0.3, false, 0.1255); run(g + 1.5, 0.6 + rnd() * 0.3, 0.25 + rnd() * 0.25, true, 0.127); if (rnd() < 0.6) run(3.68, 0.5 + rnd() * 1.4, 0.4 + rnd() * 0.4, false, 0.1285); }
    if (lod < 2) { paint([0.42, 0.29, 0.13], 0.9); const s0 = e[0], s1 = e[e.length - 1]; for (const y of [y0 - 0.05, y1]) k.box('bronze', s0, s1, y, y + 0.05, 0.16, 0.215, ['back']); }
  });
  k.resetState();
}
const FL_ROD = 3.38;
/** the corner store's name, content/brands.json brand.bland_clothes: drawn letter by letter from this, and it may still change (narrative) */
const CLOTHIER = 'BLAND CLOTHES';
/** the canopy's bulbs, lit at noon too: brighter than any white paint in the shade */
const BULB: V3 = [3.1, 2.3, 1.25];
/** the vertical sign at the Broadway corner and the bronze canopy */
function mcalpinSigns(k: Kit, oy: number, lod: Lod, t: FacadeTools) {
  // open single letters, dark, one under the other, no panel: a color postcard of about 1969 (after the panel of the Sheraton years, 1965 white, 1968 red; read by building
  // research 1 and 2). Nothing is known for 1970 to 1978, so this is the last state known; the tubes that light them after dark, gray glass by day, are a GUESS
  begin(k, lod, t, 34); const { fr } = t.frameFor(MC_BASE[1], MC_BASE[2], oy), out = 3.1, s = 3.2, W = 2.05, HH = 2.4, GAP = 0.34, y1 = 40.6, CAN: V3 = [0.055, 0.05, 0.046], GAS: V3 = [1.45, 0.2, 0.08], RIM: V3 = [0.6, 0.035, 0.016], CORE: V3 = [1.75, 0.98, 0.72]; /* a tube is nearly white in the middle, deep red at its rim */
  const arc = (cx: number, cy: number, rx: number, ry: number, a: number, b: number, n: number): P2[] => Array.from({ length: n + 1 }, (_, i): P2 => { const g = ((a + ((b - a) * i) / n) * Math.PI) / 180; return [cx + rx * Math.cos(g), cy + ry * Math.sin(g)]; });
  const LINES: Record<string, P2[][]> = { M: [[[0, 0], [0, 1], [0.5, 0.36], [1, 1], [1, 0]]], C: [arc(0.5, 0.5, 0.5, 0.5, 48, 312, lod ? 6 : 10)], A: [[[0, 0], [0.5, 1], [1, 0]], [[0.2, 0.36], [0.8, 0.36]]], L: [[[0.08, 1], [0.08, 0], [0.92, 0]]], P: [[[0.06, 0], [0.06, 1], ...arc(0.6, 0.74, 0.36, 0.26, 90, -90, lod ? 4 : 7), [0.06, 0.48]]], I: [[[0.5, 0], [0.5, 1]]], N: [[[0, 0], [0, 1], [1, 0], [1, 1]]] };
  let last = y1; for (const sd of [1, -1]) { // lettered on both sides: a frame turned to run out from the wall
    const o: P2 = [fr.ox + fr.tx * s + fr.nx * (sd > 0 ? out : out - W), fr.oz + fr.tz * s + fr.nz * (sd > 0 ? out : out - W)];
    k.f = { ox: o[0], oy: fr.oy, oz: o[1], tx: -sd * fr.nx, tz: -sd * fr.nz, nx: sd * fr.tx, nz: sd * fr.tz };
    let y = y1 - 0.5; [...'MCALPIN'].forEach((c, i) => { const h = i === 1 ? 1.6 : HH, w = i === 1 ? 1.5 : W; y -= h; for (const line of LINES[c]) for (let q = 0; q + 1 < line.length; q++) { const [a, b] = [line[q], line[q + 1]].map(([u, v]): P2 => [(W - w) / 2 + 0.14 + u * (w - 0.28), y + 0.14 + v * (h - 0.28)]);
      // (each side is drawn toward its own street only: seen from behind, one set of letters cluttered the other)
      const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, ux = (b[0] - a[0]) / l, uy = (b[1] - a[1]) / l, strip = (m: MatKey, w: number, d: number) => { const h = w / 2, p = (e: P2, along: number, across: number): V3 => [e[0] + ux * along - uy * across, e[1] + uy * along + ux * across, d]; k.poly(m, [p(a, -h, -h), p(b, h, -h), p(b, h, h), p(a, -h, h)], [0, 0, 1]); };
      paint([0.3, 0.29, 0.265], 1); strip('roofkit', 0.63, 0.094); /* the bent rim of the metal channel, catching light */ paint(CAN, 1); strip('roofkit', 0.56, 0.1); if (lod < 2) { k.uvMap = () => [0, 2500]; k.col = RIM; strip('globe', 0.3, 0.154); k.col = GAS; strip('globe', 0.19, 0.16); k.col = CORE; strip('globe', 0.085, 0.166); k.uvMap = null; } } y -= GAP; last = y; });
  }
  k.f = fr; if (lod < 2) { paint([0.05, 0.046, 0.042], 0.9); for (const d of [out - W + 0.1, out - 0.1]) k.bar('iron', [s, last + 0.3, d], [s, y1, d], 0.06);
    { // their light on the brick they stand out from: seven letters as one upright line of red, 2.5 m from the wall; laid on additively, gone well inside the sheet
      const q = t.frameFor([-315.97, -892.27], [-315.91, -876.25], oy), c = s - 0.74, D2 = 1.7 * 1.7, a = 0.05, b = 8.4, lo = last - 5, hi = y1 + 4.5, nx = lod ? 8 : 14, ny = lod ? 10 : 18, um = k.uvMap; k.f = q.fr; const buf = k.buf('neon'), v0 = buf.vc;
      const e = (u: number) => { const x = Math.min(1, Math.max(0, u)); return x * x * (3 - 2 * x); }; for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) { const x = a + ((b - a) * i) / nx, y = lo + ((hi - lo) * j) / ny, r2 = (x - c) ** 2 + D2, r = Math.sqrt(r2), g = (D2 / r2) * 0.5 * ((y1 - y) / Math.hypot(y1 - y, r) + (y - last) / Math.hypot(y - last, r)), v = Math.max(0, g) * e((b - x) / 3) * e(Math.min(y - lo, hi - y) / 3);
        buf.p.push(...k.w(x, y, 0.035)); buf.n.push(...k.wd(0, 0, 1)); buf.uv.push(436 / 1024, 1 - 638 / 1024); buf.c.push(0.0052 * v, 0.0006 * v, 0.00025 * v); }
      for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const z = v0 + j * (nx + 1) + i; buf.idx.push(z, z + 1, z + nx + 2, z, z + nx + 2, z + nx + 1); } k.uvMap = um; k.f = fr; } // two pipes carry them, a rod and two stays at each floor
    for (let y = last + 0.5; y < y1; y += FL_ROD) { k.bar('iron', [s, y, -0.42], [s, y, out - 0.1], 0.045); for (const e of [-1.5, 1.5]) k.bar('iron', [s + e, y + 0.9, -0.42], [s, y, out * 0.7], 0.03); }
    k.bar('iron', [s, y1 + 1.3, -0.42], [s, y1 + 1.3, out - 0.2], 0.07); k.bar('iron', [s, y1 + 1.3, out - 0.2], [s, y1 + 0.75, out - 0.2], 0.06); k.lathe('roofkit', [s, y1 + 0.45, out - 0.2], [0, 1, 0], [[0.3, 0], [0.26, 0.12], [0.08, 0.32]], lod ? 6 : 10, [false, true]); } // the lamp bracket over them
  k.resetState();
  letterBand(k, 22, 0.35, 15.4, CLOTHIER, lod, 0.78); { const q = t.frameFor(MC_BASE[0], MC_BASE[1], oy); k.f = q.fr; letterBand(k, q.L, q.L - 13.2, q.L - 0.35, CLOTHIER, lod); }
  shopBand(k, oy, lod, t);
  const f2 = t.frameFor(MC_BASE[0], MC_BASE[1], oy); k.f = f2.fr; k.resetState(); paint([0.09, 0.066, 0.04], 1); const c = ENTC; hotelEntrance(k, ENT0, ENT1, 4.7, lod, t); joints(k, 0.02, 3.74, 0.1025, () => [[ENT0 - 0.02, ENT0 + 0.75], [ENT1 - 0.75, ENT1 + 0.02]], lod, 0.62, 9); paint([0.05, 0.036, 0.022], 1); k.box('roofkit', c - 3.9, c + 3.9, 3.85, 4.45, 0, 3.4, ['back', 'bottom'], 1, 0.6); paint([0.5, 0.42, 0.3], 0.9); k.poly('roofkit', [[c - 3.9, 3.85, 0], [c + 3.9, 3.85, 0], [c + 3.9, 3.85, 3.4], [c - 3.9, 3.85, 3.4]], [0, -1, 0]);
  if (lod < 2) canopyDress(k, c, lod);
  if (lod < 2) { // the band is made of sheets: seams with a cover strip every meter and a bit, a bead along the top and the foot rubbed bright, dents and rain marks (no photograph shows its sides: GUESS)
    const B: V3 = [0.125, 0.092, 0.055], keep = k.f, ends: [Kit['f'], number][] = [[keep, 0]]; for (const e of [-1, 1]) { const p = k.w(c + e * 3.9, 0, e > 0 ? 3.4 : 0); ends.push([{ ox: p[0], oy: keep.oy, oz: p[2], tx: -e * keep.nx, tz: -e * keep.nz, nx: e * keep.tx, nz: e * keep.tz }, 1]); }
    for (const [f, side] of ends) { k.f = f; const a = side ? 0 : c - 3.9, L = side ? 3.4 : 7.8, d = side ? 0 : 3.4, n = side ? 3 : 7; paint(B, 1); for (const [y, h] of [[3.85, 0.035], [4.415, 0.045]] as const) k.box('roofkit', a, a + L, y, y + h, d, d + 0.022, ['back'], 1, 0.6);
      for (let i = 0; i <= n; i++) { const s = Math.min(a + L - 0.018, Math.max(a + 0.018, a + (i * L) / n)); paint(B, 0.9); k.box('roofkit', s - 0.018, s + 0.018, 3.885, 4.415, d, d + 0.009, ['back', 'top', 'bottom'], 1, 0.8); if (i === n) continue; const v = 0.8 + rnd() * 0.45; paint([0.09 * v, 0.066 * v, 0.04 * v], 1); k.wall('roofkit', s + 0.018, s + L / n - 0.018, 3.885, 4.415, d + 0.003);
        const h = 0.18 + rnd() * 0.34, w = L / n - 0.05; k.rgb = [0.35 + rnd() * 0.5, w, rnd()]; k.uvMap = (q, y) => [(q - s - 0.02) / w, (4.415 - y) / h]; k.wall('streak', s + 0.02, s + 0.02 + w, 4.415 - h, 4.415, d + 0.005); k.rgb = null; k.uvMap = null; } }
    k.f = keep; k.resetState(); }
  // frosted bulbs along the face and round both ends, three of them dead
  k.resetState(); k.col = BULB; const bulb = (q: number, y: number, d: number, dir: V3, dead: boolean) => { k.col = dead ? [0.1, 0.085, 0.065] : BULB; k.lathe(dead ? 'roofkit' : 'globe', [q, y, d], dir, lod ? [[0.022, 0], [0.036, 0.03], [0, 0.066]] : [[0.016, 0], [0.028, 0.012], [0.036, 0.03], [0.034, 0.046], [0.022, 0.06], [0, 0.066]], lod ? 6 : 10, [false, false]); if (!lod && !dead) glowDisc(k, [q + dir[0] * 0.02, y, d + dir[2] * 0.02], 0.13, 0.75, dir); /* its halo on the bronze behind it */ };
  for (const y of [3.92, 4.38]) { if (lod === 2) { k.col = BULB; k.wall('globe', c - 3.8, c + 3.8, y - 0.02, y + 0.02, 3.41); continue; } const n = lod ? 26 : 39; for (let i = 0; i < n; i++) bulb(c - 3.8 + (i * 7.6) / (n - 1), y, 3.4, [0, 0, 1], y < 4 ? i === 9 || i === 21 : i === 17); const m = lod ? 11 : 16; for (const e of [-1, 1]) for (let i = 0; i < m; i++) bulb(c + e * 3.9, y, 0.25 + (i * 3.0) / (m - 1), [e, 0, 0], e > 0 && y > 4 && i === 4); }
  for (const [s0, s1] of [[ENT0, ENT0 + 0.75], [ENT1 - 0.75, ENT1]]) { k.resetState(); k.rgb = [1.3, 3.9, 0]; k.uvMap = (q, y) => [Math.abs(q - c), 0.9 + (3.8 - y) * 0.85]; k.wall('pavespill', s0, s1, 0.1, 3.8, 0.108); } // and up the jambs
  k.resetState(); k.rgb = [1.7, 3.9, 0]; k.uvMap = (q, _y, d) => [Math.abs(q - c), 0.8 + (d < 2.2 ? (2.2 - d) * 0.55 : (d - 2.2) * 0.4)]; /* no mullion, brightest under the lamps, gone 8.7 m out, over the curb and in the roadway (it ended at 5.2 m in a line) */ for (const [s0, s1, d0] of [[c - 6, c - RUN_W, 0.02], [c + RUN_W, c + 6, 0.02], [c - RUN_W, c + RUN_W, RUN_D]]) for (const [a, b] of [[0.02, 2.2], [2.2, 5.2], [5.2, 8.7]]) if (b > d0) t.pavePool(k, s0, s1, Math.max(a, d0), b); /* round the carpet, which has its own (runner) */ k.rgb = null; k.uvMap = null; // the canopy's lamps on the sidewalk
 
  // raised gilt letters 5 cm off the canopy's face on pins, lit after dark, their shadow on it below
  const nm = 'HOTEL MCALPIN', hh = 0.34; if (lod < 2) { paint([0.012, 0.009, 0.006], 1); letters(k, 'roofkit', nm, c + 0.015, 3.948, 3.403, hh, 0, 2, 0.12); }
  paint([1.25, 0.86, 0.36], 1); letters(k, 'globe', nm, c, 3.98, 3.435, hh, 0.045, lod, 0.12); /* (a true metal here mirrored the dark street and was lost on the bronze) */ paint(null, 1);
  if (lod < 2) { runner(k, c, lod); luggageCart(k, ENT1 - 0.62, 0.72, lod); }
}

// ---------------------------------------------------------------- the Marbridge building
const MB: P2[] = [[-270.4, -983.87], [-294.61, -983.79], [-317.3, -983.72], [-316.94, -925.69], [-314.41, -923.19], [-270.86, -923.33]];
const MB_TINT: BuildingSpec['tint'] = { limestone_smooth: [0.83, 0.73, 0.68], limestone: [0.85, 0.75, 0.69] /* warm pinkish tan, sooted */, brick_paint: [1.9, 1.6, 1.7], shopfront: [0.62, 0.37, 0.5] /* black enamel */ };
/** the shops; the eleven storeys over them are marbridge.ts */
function marbridge(): BuildingSpec {
  const D: Record<number, [number, number][]> = { 0: [[4, 12], [12.1, 17], [23.3, 4]], 1: [[4.2, 5], [8.8, 10]], 2: [[6.9, 2], [18.6, 12], [25.8, 8], [33, 5], [40.1, 12], [47.3, 7], [54.5, 8]], 4: [[7.9, 17], [12.1, 7], [22.93, 13], [34.9, 12]] };
  return { id: 'marbridge', name: 'Marbridge building', address: '1328 Broadway', gameId: 457, bbox: bboxOf(MB), collapse: 'faces', seat: MB, floors: [{ kind: 'shop', h: 4.9, mat: 'brick_paint', trim: 'limestone_smooth' }], cornice: mcCorn, roofH: 5.2, reveal: 0.28, tint: MB_TINT,
    faces: MB.slice(0, -1).map((a, i) => ({ a, b: MB[i + 1], kind: 'street' as const, bay: 3.9, margin: i === 3 ? 0.3 : 0.6, shopBay: i === 4 ? 4.2 : 3.8, hipA: true, hipB: true, doors: (D[i] ?? []).map(([s, kindId]) => ({ s, w: kindId === 13 ? 1.6 : 0.95, kindId })) })), blades: [5], phase: 1 };
}
const mbUp: BuildingSpec = { id: 'marbridge_up', name: 'Marbridge building, over the shops', address: '1328 Broadway', gameId: 457, bbox: bboxOf(MB), collapse: 'faces', seat: MB, lift: 5.2, floors: [{ kind: 'single', h: MARBRIDGE_H }], cornice: { h: 0, proj: 0 }, roofH: MARBRIDGE_H, reveal: 0.28, tint: MB_TINT, faces: MB.slice(0, -1).map((a, i) => ({ a, b: MB[i + 1], kind: 'street' as const })), blades: [],
  lots: [{ a: [-270.87, -923.6], b: [-271.03, -949.11], from: 44.4 }, { a: [-270.18, -949.11], b: [-270.4, -983.87], from: 44.4 }], ownFar: true, build: marbridgeUpper(MB), proxy: marbridgeShadow(MB) };

const kr = KP.slice(0, -1).map((a, i): BuildingSpec => ({ id: `krumpettes_${i}`, name: "Krumpette's", address: '1311 Broadway', gameId: 4380, bbox: bboxOf([a, KP[i + 1]]), collapse: 'faces', floors: [{ kind: 'single', h: 41 }], cornice: { h: 0, proj: 0 }, roofH: 42, reveal: 0.3, tint: { limestone_smooth: [0.9, 0.92, 0.96] }, seat: KP, ownSigns: true, faces: [{ a, b: KP[i + 1], kind: 'street' }], ownFar: true, build: krumpettes(i), proxy: krumpettesShadow(i) }));
const mcSigns: BuildingSpec = { id: 'mcalpin_signs', name: 'Hotel McAlpin, signs', address: '', gameId: 5652, bbox: bboxOf([MC_BASE[1], MC_BASE[2]]), collapse: 'faces', floors: [{ kind: 'single', h: 0.12 }], cornice: { h: 0, proj: 0 }, roofH: 17, reveal: 0, seat: MC_BASE, faces: [], build: mcalpinSigns,
  proxy: (k, oy, t) => { k.f = t.frameFor(MC_BASE[1], MC_BASE[2], oy).fr; k.box('shadow', 3.05, 3.35, 21.9, 40.1, 1.4, 2.45, []); k.f = t.frameFor(MC_BASE[0], MC_BASE[1], oy).fr; k.box('shadow', ENTC - 3.85, ENTC + 3.85, 3.9, 4.4, 0, 3.35, []); } };
export const SQUARE: Record<string, BuildingSpec> = Object.fromEntries([...kr, mcalpinBase(), mcalpinPodium(), mcalpinShaft(), ...MC_ROOF.map((o) => roofSpec(o, MC_TINT, MC_BASE)), mcSigns, marbridge(), mbUp].map((s) => [s.id, s]));
export const SQUARE_GROUPS: Record<string, string[]> = { krumpettes_s: ['krumpettes_0', 'krumpettes_1'], krumpettes_e: ['krumpettes_2', 'krumpettes_3'], krumpettes_n: ['krumpettes_4', 'krumpettes_5', 'krumpettes_6'], mcalpin: ['mcalpin_base', 'mcalpin_mid', 'mcalpin_signs'], mcalpin_shaft: ['mcalpin_shaft', ...MC_ROOF.map((o) => `mcalpin_roof_${o.id}`)], marbridge: ['marbridge', 'marbridge_up'] };
