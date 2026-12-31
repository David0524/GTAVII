/** W 34th was the busiest shopping street in the city: over the shop fronts a board on nearly every building, stacked signs out over the walk, cloth
 *  banners across the second floor. Names from content/brands.json; the rest are trade words. Drawn with the sign sets the fronts already use. */
import type { BuildingSpec, FacadeTools } from '../facade';
import { GLYPHS_SLAB } from '../glyphsSlab';
import type { Kit } from '../kit';
import { letters, lettersWidth } from '../props';
import { SHOP_KIND_ID } from '../../../interiors/windowRooms';
import { begin, paint } from './mercys';
import { onPaint } from './real34';

type V3 = [number, number, number];
const RED: V3 = [0.42, 0.045, 0.03], NAVY: V3 = [0.035, 0.05, 0.17], CREAM: V3 = [0.6, 0.55, 0.43], WHITE: V3 = [0.68, 0.66, 0.6], BLACK: V3 = [0.03, 0.028, 0.026], GOLD: V3 = [0.5, 0.35, 0.1], GREEN: V3 = [0.05, 0.16, 0.09], ORANGE: V3 = [0.6, 0.21, 0.03], AQUA: V3 = [0.12, 0.34, 0.36], PLUM: V3 = [0.2, 0.05, 0.13];
/** board over the shop: text, its ground, its letters; stacked sign: text, ground, letters; banner */
const sum = (c: V3) => c[0] + c[1] + c[2], pale = (bg: V3, fg: V3) => sum(bg) > sum(fg); // a pale ground is lit plastic with dark letters on it; on a dark ground the letters are the light
/** the boards' height and the stacked signs' step: photographs of 1974 show them as tall as a floor and running up past the third */
const BH = 1.06, CELL = 1.12;
/** a sign painted on a side wall: the wall (it faces along (-tz, tx)), where it starts, its foot over the shops' level, width and height, its lines from the top */
interface Painted { a: [number, number]; b: [number, number]; s: number; y: number; w: number; h: number; bg: V3; lines: [string, number, V3][] }
interface Set { board?: [string, V3, V3]; /** a small line under the board's name */ small?: string; /** the board lies on the shop's own fascia instead of over its cornice (windows with air conditioners stand right above) */ low?: boolean; /** the face the signs hang on (else the longest) */ face?: number; /** the front's own blank sign panel (foot over the shop, height, how far it stands out): the board's letters go on it, no board of ours */ panel?: [number, number, number]; stack?: [string, V3, V3]; banner?: string; walls?: Painted[] }
const SIGNS: Record<number, Set> = {
  2148: { board: ['HOSIERY · LINGERIE', PLUM, CREAM], stack: ['WIGS', RED, WHITE] }, 5341: { stack: ['BAR', BLACK, ORANGE] }, 3065: { board: ['BUSTLE BROGUES', BLACK, GOLD], stack: ['SHOES', NAVY, WHITE] }, 2938: { board: ['LUGGAGE · HANDBAGS', CREAM, RED], panel: [0.1, 2.0, 0.3] },
  603: { board: ['FLEETSHOE', NAVY, CREAM] }, 547: { board: ['FABRICS · TRIMMINGS · ZIPPERS', AQUA, WHITE] }, 2462: { board: ['SHOES FOR THE FAMILY', NAVY, ORANGE], stack: ['SHOES', RED, CREAM] }, 1323: { banner: 'LOST OUR LEASE AGAIN', board: ['DRESSES AT A PRICE', CREAM, BLACK] },
  610: { board: ['JEWELRY · LAYAWAY · REGRETS', BLACK, CREAM], stack: ['LOANS', GOLD, BLACK] }, 2529: { board: ['SNAPWELL CAMERAS', ORANGE, BLACK], stack: ['FILM', WHITE, NAVY] }, 1572: { board: ['UNANIMOUS CIGAR STORES', BLACK, GOLD] }, 1958: { board: ["MEN'S SLACKS · SUITS · ALTERATIONS", GREEN, CREAM], stack: ['SUITS', CREAM, GREEN], walls: [ // a tall handbag ad seen from W 33rd (city photograph of block 809 lot 70); words ours
    { a: [-514.47, -832.82], b: [-514.61, -865.86], s: 2, y: 7.5, w: 11, h: 11.2, bg: [0.45, 0.43, 0.37], lines: [['HANDBAGS', 1.8, [0.42, 0.05, 0.035]], ['THE LARGEST', 1.2, [0.05, 0.05, 0.06]], ['SELECTION', 1.2, [0.05, 0.05, 0.06]], ['IN THE CITY', 1.2, [0.05, 0.05, 0.06]]] }] },
  1607: { board: ['RECORDS · TAPES', PLUM, ORANGE] }, 2599: { board: ['BRIDAL GOWNS UPSTAIRS', WHITE, PLUM], stack: ['FURS', BLACK, GOLD], walls: [ // both side walls of 156-160 carried a furrier's painted signs, proven for 1951 and 1986 (14to42.net, by building research 2); the words here are ours
    { a: [-549, -862.67], b: [-549.13, -892.71], s: 8, y: 30, w: 19, h: 13, bg: [0.33, 0.3, 0.24], lines: [['FURS', 4.2, [0.05, 0.05, 0.06]], ['THREE GENERATIONS', 1.5, [0.3, 0.05, 0.035]], ['STORAGE · REPAIRS', 1.5, [0.05, 0.05, 0.06]]] },
    { a: [-567.79, -892.69], b: [-567.79, -870.49], s: 2, y: 28, w: 17, h: 15, bg: [0.05, 0.055, 0.075], lines: [['ONE OF THE', 1.4, [0.42, 0.4, 0.33]], ['CITY\'S GREAT', 1.9, [0.42, 0.4, 0.33]], ['FURRIERS', 3.0, [0.45, 0.34, 0.1]]] }] }, 920170: { stack: ['DRUGS', GREEN, WHITE] }, 920169: { board: ['SPORT SHIRTS · SLACKS', GOLD, RED], stack: ['SHIRTS', RED, GOLD] },
  2134: { board: ['LUNCH · FOUNTAIN', RED, CREAM] }, 1518: { board: ['BUTTONS · THREAD', CREAM, GREEN] }, 920069: { board: ['UNIFORMS FOR ALL TRADES', NAVY, WHITE] }, 920070: { board: ['HATS CLEANED · BLOCKED', GREEN, CREAM] }, 3404: { board: ['TICKETS · NOVELTIES', ORANGE, WHITE] }, 4129: { stack: ['DANCE', AQUA, CREAM] }, 680: { board: ['SECOND BEST HUMIDOR', GREEN, GOLD], small: 'CIGARS · EGG CREAMS · NOT TOGETHER', face: 1, low: true } /* narrative's name for a cigar store with a soda counter, proven for 1974 */, 2350: { board: ['TRUSSES · SURGICAL', CREAM, NAVY] },
};
function build(list: { spec: BuildingSpec; set: Set }[]) {
  return (k: Kit, oy0: number, lod: 0 | 1 | 2, t: FacadeTools) => {
    begin(k, lod, t, 34); for (const { spec, set } of list) for (const w of set.walls ?? []) { // thin old paint: the bricks' courses show through it in bands
      const gr = spec.faces.flatMap((f) => [f.a, f.b]).map(([x, z]) => t.groundAt(x, z)), oy = gr.some((v) => v === null) ? oy0 : gr.reduce((a, v) => a! + v!, 0)! / gr.length + 0.15, { fr } = t.frameFor(w.a, w.b, oy); k.f = fr; k.resetState();
      const N = lod === 2 ? 1 : 7; for (let i = 0; i < N; i++) { const v = N === 1 ? 1 : 0.86 + ((i * 0.618) % 1) * 0.24; paint(onPaint(w.bg[0] * v, w.bg[1] * v, w.bg[2] * v), 0.95); k.wall('brick_paint', w.s + (i * w.w) / N, w.s + ((i + 1) * w.w) / N, w.y, w.y + w.h, 0.085); }
      const tot = w.lines.reduce((a, [, h]) => a + h, 0), gap = (w.h - tot) / (w.lines.length + 1); let y = w.y + w.h; for (const [text, h, c] of w.lines) { y -= gap + h; const hh = Math.min(h, (h * (w.w - 1.2)) / lettersWidth(text, h, 0.12)); paint(onPaint(...c), 1); letters(k, 'brick_paint', text, w.s + w.w / 2, y + (h - hh) / 2, 0.089, hh, 0.003, 2, 0.12); }
      if (lod < 2) for (let i = 0; i < 5; i++) { const s = w.s + ((i + 0.3 + ((i * 0.37) % 0.4)) * w.w) / 5, l = w.h * (0.5 + ((i * 0.73) % 0.5)); k.rgb = [0.5, 1.6, (i * 0.31) % 1]; k.uvMap = (q, v) => [(q - s) / 1.6, (w.y + w.h - v) / l]; k.wall('streak', s, Math.min(w.s + w.w, s + 1.6), w.y + w.h - l, w.y + w.h, 0.097); } k.rgb = null; k.uvMap = null;
    }
    for (const { spec, set } of list) {
      // the building's own level (a row steps down the hill), its longest front
      const gr = spec.faces.flatMap((f) => [f.a, f.b]).map(([x, z]) => t.groundAt(x, z)), oy = gr.some((v) => v === null) ? oy0 : gr.reduce((a, v) => a! + v!, 0)! / gr.length + 0.15;
      const f = set.face !== undefined ? spec.faces[set.face] : [...spec.faces].sort((p, q) => Math.hypot(q.b[0] - q.a[0], q.b[1] - q.a[1]) - Math.hypot(p.b[0] - p.a[0], p.b[1] - p.a[1]))[0], { fr, L } = t.frameFor(f.a, f.b, oy), h = spec.floors[0].h, id = spec.gameId; k.f = fr; k.resetState();
      const fit = (text: string, hh: number, w: number, G?: typeof GLYPHS_SLAB) => Math.min(hh, (hh * w) / lettersWidth(text, hh, 0.12, G));
      if (set.board) { // between the shop's cornice and the second-floor sills
        const [text, bg, fg] = set.board, w = Math.min(L - 0.5, 13), a = (L - w) / 2, y = set.low ? h - BH - 0.08 : h + 0.06, G = id % 3 === 0 && [...text].every((c) => c === ' ' || GLYPHS_SLAB[c]) ? GLYPHS_SLAB : undefined, own = set.panel; if (!own) { paint(bg, 1); k.box('roofkit', a, a + w, y, y + BH, 0, 0.24, ['back'], 1, 0.7); if (pale(bg, fg) && id % 2) k.wall('globe', a + 0.06, a + w - 0.06, y + 0.06, y + BH - 0.06, 0.243); }
        const lh = fit(text, own ? own[1] * 0.5 : set.small ? 0.52 : 0.68, w - 0.8, G), mid = own ? h + own[0] + own[1] / 2 : y + BH / 2 + (set.small ? 0.16 : 0), out = own ? own[2] + 0.01 : 0.25; paint(fg, 1); if (lod < 2) letters(k, id % 2 && !pale(bg, fg) ? 'globe' : 'roofkit', text, L / 2, mid - lh / 2, out, lh, 0.03, 2, 0.12, G); if (set.small && lod < 2) letters(k, 'roofkit', set.small, L / 2, y + 0.13, 0.25, fit(set.small, 0.2, w - 0.8), 0.012, 2, 0.12);
      }
      if (set.banner) { // painted cloth tied across the second-floor windows, sagging a little
        const w = Math.min(L - 1, 8), a = (L - w) / 2, y = h + 1.55, N = lod === 2 ? 1 : 6, dip = (q: number) => -0.22 * Math.sin(Math.PI * q); paint(WHITE, 0.95);
        for (let i = 0; i < N; i++) { const p = i / N, q = (i + 1) / N; k.poly('roofkit', [[a + p * w, y + dip(p), 0.3], [a + q * w, y + dip(q), 0.3], [a + q * w, y + 1.05 + dip(q), 0.27], [a + p * w, y + 1.05 + dip(p), 0.27]], [0, 0, 1], i % 2 ? 0.9 : 1); }
        if (lod < 2) { const lh = fit(set.banner, 0.55, w - 0.7); paint(RED, 1); letters(k, 'roofkit', set.banner, L / 2, y + 0.1, 0.33, lh, 0.004, 2, 0.12); paint(BLACK, 1); for (const s of [a, a + w]) for (const v of [0, 1.05]) k.bar('iron', [s, y + v, 0.28], [s + (s < L / 2 ? -0.3 : 0.3), y + v + 0.1, 0.02], 0.015); }
      }
      if (set.stack) { // a box on a bracket, its letters one under another on both sides
        const [text, bg, fg] = set.stack, n = text.length, cell = CELL, s = id % 2 ? L - 1.1 : 1.1, y0 = h + 1.3, H = n * cell + 0.3, d0 = 0.35, d1 = 1.75; paint(bg, 1); k.box('roofkit', s - 0.16, s + 0.16, y0, y0 + H, d0, d1, [], 1, 0.75);
        if (lod < 2) { paint(BLACK, 1); for (const y of [y0 + 0.3, y0 + H - 0.3]) k.bar('iron', [s, y, 0], [s, y, d0], 0.06); k.bar('iron', [s, y0 + H + 0.9, 0], [s, y0 + H, d1 - 0.2], 0.025); }
        for (const sd of [1, -1]) { const at = k.w(s + sd * 0.165, 0, sd > 0 ? d1 : d0), keep = k.f; k.f = { ox: at[0], oy: keep.oy, oz: at[2], tx: -sd * keep.nx, tz: -sd * keep.nz, nx: sd * keep.tx, nz: sd * keep.tz }; if (pale(bg, fg)) { paint(bg, 1); k.wall('globe', 0.05, d1 - d0 - 0.05, y0 + 0.05, y0 + H - 0.05, 0); } paint(fg, 1); [...text].forEach((c, i) => letters(k, pale(bg, fg) ? 'roofkit' : 'globe', c, (d1 - d0) / 2, y0 + H - 0.2 - (i + 1) * cell + 0.12, 0.005, 0.84, 0.02, 2)); k.f = keep; }
      }
    }
    paint(null, 1);
  };
}
/** what each signed shop sells (SHOP_KIND_ID), so that its window agrees with its board: clothing 5, tailor 17, shoes and hats 16, pawn and cameras 14,
 *  cigars 20, drugstore 23, newsstand 12, diner 8 */
const MENS = SHOP_KIND_ID.menswear ?? 5; // (shirts, slacks and ties: interiors 256118f89; plain clothing until that is in)
const TRADE: Record<number, number> = { 2148: 5, 3065: MENS, 2938: 5, 603: MENS, 547: 17, 2462: 16, 1323: 5, 610: 14, 2529: 14, 1572: 20, 1958: MENS, 2599: 5, 920170: 23, 920169: MENS, 920167: 1, 920176: 8, 680: 20, 2134: 8, 1518: 17, 920069: 17, 920070: 16, 3404: 12, 2350: 23, 920131: 14 };
/** one store, one name: these show their own board only, not the planned one of the shop room behind (interiors gave the rooms the boards' trades on 12-31) */
const ONE_NAME = [680, 920131, 2148, 3065, 2938, 603, 2462, 1323, 547, 1518, 610, 2529, 1572];
/** one sign part for each group that has signs, drawn and swapped with it */
export function withSigns(fronts: Record<string, BuildingSpec>, groups: Record<string, string[]>) {
  const F = { ...fronts }, G = { ...groups };
  for (const [id, sp] of Object.entries(F)) if (/^row\d+$/.test(id) && TRADE[sp.gameId]) F[id] = { ...sp, faces: sp.faces.map((f) => (f.kind === 'street' ? { ...f, trade: f.trade ?? TRADE[sp.gameId] } : f)) };
  for (const [id, sp] of Object.entries(F)) if (/^row\d+$/.test(id) && ONE_NAME.includes(sp.gameId)) F[id] = { ...F[id], ownSigns: true };
  for (const [id, sp] of Object.entries(F)) if (sp.gameId && SIGNS[sp.gameId]?.walls && sp.lots) F[id] = { ...sp, lots: sp.lots.map((w) => (w.fill ? w : { ...w, plain: true })) }; // no other old sign or window under ours
  for (const [g, ids] of Object.entries(groups)) {
    const list = ids.flatMap((id) => (/^row\d+$/.test(id) && SIGNS[fronts[id].gameId] ? [{ spec: fronts[id], set: SIGNS[fronts[id].gameId] }] : [])); if (!list.length) continue;
    const id = `${g}_signs`, own = fronts[ids[0]], bb = list.map((q) => q.spec.bbox), seat: BuildingSpec['seat'] = own.seat ?? own.faces.flatMap((f) => [f.a, f.b]);
    F[id] = { id, name: 'W 34th St signs', address: '', gameId: own.gameId, bbox: [Math.min(...bb.map((b) => b[0])), Math.max(...bb.map((b) => b[1])), Math.min(...bb.map((b) => b[2])), Math.max(...bb.map((b) => b[3]))], collapse: 'faces', seat, floors: [{ kind: 'single', h: 0.12 }], cornice: { h: 0, proj: 0 }, roofH: 1, reveal: 0, faces: [], build: build(list),
      proxy: (k, oy, t) => { for (const { spec, set } of list) if (set.stack) { const f = [...spec.faces].sort((p, q) => Math.hypot(q.b[0] - q.a[0], q.b[1] - q.a[1]) - Math.hypot(p.b[0] - p.a[0], p.b[1] - p.a[1]))[0], { fr, L } = t.frameFor(f.a, f.b, oy); k.f = fr; const s = spec.gameId % 2 ? L - 1.1 : 1.1, y = spec.floors[0].h + 1.3; k.box('shadow', s - 0.12, s + 0.12, y + 0.05, y + set.stack[0].length * CELL + 0.25, 0.4, 1.7, []); } else k.wall('shadow', 0, 0.02, 0, 0.02, -0.5); } };
    G[g] = [...ids, id];
  }
  return { fronts: F, groups: G };
}
