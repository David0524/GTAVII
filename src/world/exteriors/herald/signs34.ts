/** W 34th was the busiest shopping street in the city: over the shop fronts a board on nearly every building, stacked signs out over the walk, cloth
 *  banners across the second floor. Names from content/brands.json; the rest are trade words. Drawn with the sign sets the fronts already use. */
import type { BuildingSpec, FacadeTools } from '../facade';
import { GLYPHS_SLAB } from '../glyphsSlab';
import type { Kit } from '../kit';
import { letters, lettersWidth } from '../props';
import { begin, paint } from './mercys';

type V3 = [number, number, number];
const RED: V3 = [0.42, 0.045, 0.03], NAVY: V3 = [0.035, 0.05, 0.17], CREAM: V3 = [0.6, 0.55, 0.43], WHITE: V3 = [0.68, 0.66, 0.6], BLACK: V3 = [0.03, 0.028, 0.026], GOLD: V3 = [0.5, 0.35, 0.1], GREEN: V3 = [0.05, 0.16, 0.09], ORANGE: V3 = [0.6, 0.21, 0.03], AQUA: V3 = [0.12, 0.34, 0.36], PLUM: V3 = [0.2, 0.05, 0.13];
/** board over the shop: text, its ground, its letters; stacked sign: text, ground, letters; banner */
const sum = (c: V3) => c[0] + c[1] + c[2], pale = (bg: V3, fg: V3) => sum(bg) > sum(fg); // a pale ground is lit plastic with dark letters on it; on a dark ground the letters are the light
/** the boards' height and the stacked signs' step: photographs of 1974 show them as tall as a floor and running up past the third */
const BH = 1.06, CELL = 1.12;
interface Set { board?: [string, V3, V3]; stack?: [string, V3, V3]; banner?: string }
const SIGNS: Record<number, Set> = {
  2148: { board: ['HOSIERY · LINGERIE', PLUM, CREAM], stack: ['WIGS', RED, WHITE] }, 5341: { stack: ['BAR', BLACK, ORANGE] }, 3065: { board: ['BUSTLE BROGUES', BLACK, GOLD], stack: ['SHOES', NAVY, WHITE] }, 2938: { board: ['LUGGAGE · HANDBAGS', CREAM, RED] },
  603: { board: ['BLOUSES · SEPARATES', RED, WHITE], stack: ['SALE', WHITE, RED] }, 547: { board: ['FABRICS · TRIMMINGS · ZIPPERS', AQUA, WHITE] }, 2462: { board: ['FLEETSHOE', NAVY, ORANGE], stack: ['SHOES', RED, CREAM] }, 1323: { banner: 'LOST OUR LEASE AGAIN', board: ['DRESSES AT A PRICE', CREAM, BLACK] },
  610: { board: ['JEWELRY · LAYAWAY · REGRETS', BLACK, CREAM], stack: ['LOANS', GOLD, BLACK] }, 2529: { board: ['SNAPWELL CAMERAS', ORANGE, BLACK], stack: ['FILM', WHITE, NAVY] }, 1572: { board: ['UNANIMOUS CIGAR STORES', BLACK, GOLD] }, 1958: { board: ["MEN'S SLACKS · SUITS · ALTERATIONS", GREEN, CREAM], stack: ['SUITS', CREAM, GREEN] },
  1607: { board: ['RECORDS · TAPES', PLUM, ORANGE] }, 2599: { board: ['BRIDAL GOWNS UPSTAIRS', WHITE, PLUM], stack: ['FURS', BLACK, GOLD] }, 2598: { stack: ['DRUGS', GREEN, WHITE], banner: 'EVERYTHING MUST GO' },
  2134: { board: ['LUNCH · FOUNTAIN', RED, CREAM] }, 1518: { board: ['BUTTONS · THREAD', CREAM, GREEN] }, 456: { stack: ['HOTEL', BLACK, RED] }, 455: { board: ['UNIFORMS FOR ALL TRADES', NAVY, WHITE] }, 454: { board: ['HATS CLEANED · BLOCKED', GREEN, CREAM], stack: ['HATS', CREAM, BLACK] }, 3404: { board: ['TICKETS · NOVELTIES', ORANGE, WHITE] }, 4129: { stack: ['DANCE', AQUA, CREAM] }, 2350: { board: ['TRUSSES · SURGICAL', CREAM, NAVY] },
};
function build(list: { spec: BuildingSpec; set: Set }[]) {
  return (k: Kit, oy0: number, lod: 0 | 1 | 2, t: FacadeTools) => {
    begin(k, lod, t, 34); for (const { spec, set } of list) {
      // the building's own level (a row steps down the hill), its longest front
      const gr = spec.faces.flatMap((f) => [f.a, f.b]).map(([x, z]) => t.groundAt(x, z)), oy = gr.some((v) => v === null) ? oy0 : gr.reduce((a, v) => a! + v!, 0)! / gr.length + 0.15;
      const f = [...spec.faces].sort((p, q) => Math.hypot(q.b[0] - q.a[0], q.b[1] - q.a[1]) - Math.hypot(p.b[0] - p.a[0], p.b[1] - p.a[1]))[0], { fr, L } = t.frameFor(f.a, f.b, oy), h = spec.floors[0].h, id = spec.gameId; k.f = fr; k.resetState();
      const fit = (text: string, hh: number, w: number, G?: typeof GLYPHS_SLAB) => Math.min(hh, (hh * w) / lettersWidth(text, hh, 0.12, G));
      if (set.board) { // between the shop's cornice and the second-floor sills
        const [text, bg, fg] = set.board, w = Math.min(L - 0.5, 13), a = (L - w) / 2, y = h + 0.06, G = id % 3 === 0 && [...text].every((c) => c === ' ' || GLYPHS_SLAB[c]) ? GLYPHS_SLAB : undefined; paint(bg, 1); k.box('roofkit', a, a + w, y, y + BH, 0, 0.24, ['back'], 1, 0.7); if (pale(bg, fg) && id % 2) k.wall('globe', a + 0.06, a + w - 0.06, y + 0.06, y + BH - 0.06, 0.243);
        const lh = fit(text, 0.68, w - 0.5, G); paint(fg, 1); if (lod < 2) letters(k, id % 2 && !pale(bg, fg) ? 'globe' : 'roofkit', text, L / 2, y + BH / 2 - lh / 2, 0.25, lh, 0.03, 2, 0.12, G);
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
const TRADE: Record<number, number> = { 2148: 5, 3065: 16, 2938: 5, 603: 5, 547: 17, 2462: 16, 1323: 5, 610: 14, 2529: 14, 1572: 20, 1958: 17, 2599: 5, 2598: 23, 2134: 8, 1518: 17, 455: 17, 454: 16, 3404: 12, 2350: 23 };
/** one sign part for each group that has signs, drawn and swapped with it */
export function withSigns(fronts: Record<string, BuildingSpec>, groups: Record<string, string[]>) {
  const F = { ...fronts }, G = { ...groups };
  for (const [id, sp] of Object.entries(F)) if (/^row\d+$/.test(id) && TRADE[sp.gameId]) F[id] = { ...sp, faces: sp.faces.map((f) => (f.kind === 'street' ? { ...f, trade: f.trade ?? TRADE[sp.gameId] } : f)) };
  for (const [g, ids] of Object.entries(groups)) {
    const list = ids.flatMap((id) => (/^row\d+$/.test(id) && SIGNS[fronts[id].gameId] ? [{ spec: fronts[id], set: SIGNS[fronts[id].gameId] }] : [])); if (!list.length) continue;
    const id = `${g}_signs`, own = fronts[ids[0]], bb = list.map((q) => q.spec.bbox), seat: BuildingSpec['seat'] = own.seat ?? own.faces.flatMap((f) => [f.a, f.b]);
    F[id] = { id, name: 'W 34th St signs', address: '', gameId: own.gameId, bbox: [Math.min(...bb.map((b) => b[0])), Math.max(...bb.map((b) => b[1])), Math.min(...bb.map((b) => b[2])), Math.max(...bb.map((b) => b[3]))], collapse: 'faces', seat, floors: [{ kind: 'single', h: 0.12 }], cornice: { h: 0, proj: 0 }, roofH: 1, reveal: 0, faces: [], build: build(list),
      proxy: (k, oy, t) => { for (const { spec, set } of list) if (set.stack) { const f = [...spec.faces].sort((p, q) => Math.hypot(q.b[0] - q.a[0], q.b[1] - q.a[1]) - Math.hypot(p.b[0] - p.a[0], p.b[1] - p.a[1]))[0], { fr, L } = t.frameFor(f.a, f.b, oy); k.f = fr; const s = spec.gameId % 2 ? L - 1.1 : 1.1, y = spec.floors[0].h + 1.3; k.box('shadow', s - 0.12, s + 0.12, y + 0.05, y + set.stack[0].length * CELL + 0.25, 0.4, 1.7, []); } else k.wall('shadow', 0, 0.02, 0, 0.02, -0.5); } };
    G[g] = [...ids, id];
  }
  return { fronts: F, groups: G };
}
