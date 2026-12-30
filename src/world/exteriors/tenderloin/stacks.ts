/** The makers' names painted down the side walls of the lofts, one under another, each floor's firm its own sign: names and stacking from narrative's content/signs_walls.json (branch
 *  claude/sharp-maxwell-jnb6hr, all invented; change them there), hung on the real side wall of the house at that address wherever it stands clear over its neighbor. Forty years old in 1974:
 *  pale lead paint on sooty brick, some over a dark ground, no two of one stack alike. */
import type { BuildingSpec } from '../facade';
import { withFar } from './roofs';
import { drawSign, type WallSign } from './signs';

type P2 = [number, number]; type V3 = [number, number, number];
export const STACKS: [id: number, side: 'E' | 'W', stack: string[][]][] = [
  [2425, 'W', [["N. TANZHAUS", "MFG. FURRIER"], ["F. DAUNENFELD", "MUFF BED CO."], ["FADENSCHEIN & LUX"], ["E. L. SORGENFREI", "FUR LININGS", "AND TRIMMINGS"], ["NACHTIGALL & CO.", "FURS"]]], // 109 W 27th St
  [2884, 'E', [["OTTO HUNDERTMARK", "LADIES' DRESSES"], ["KRISTELLER GLENVIL & CO.", "FURS"], ["SABLEMAN & ERMINSKY", "FURRIERS"], ["PFENNIG GROSCHEN", "& CO.", "LADIES' FURS"], ["GROSCHEN ENGELHAUPT", "& CO.", "FURS & SKINS"], ["GROSCHEN ENGELHAUPT", "& CO.", "FURRIERS' SUPPLIES"]]], // 115-117 W 27th St
  [1966, 'E', [["L. ETTINGHAUS & CO.", "CLOAKS & SUITS"], ["S. GUTMACHER & CO.", "WAISTS & DRESSES"], ["WINTERFELDT & BRO.", "CLOAKS & SUITS"], ["H. ROTHMANTEL & SONS", "MFG. FURRIERS"], ["HALBMOND & STERNLICHT", "LADIES' COATS"], ["KREIDE & FERTIG", "FURS READY TO DELIVER"], ["STORCH"], ["WELL-TO-DO SKIRT CO."]]], // 153 W 27th St
  [2743, 'E', [["LOUIS HERZBLATT & SON", "FURS"], ["KNOPFLOCH & BRANDEL", "CLOAKS & SUITS"], ["PHINEAS OLDROOT NURSERIES", "ORCHIDS"]]], // 37-39 W 28th St
  [2743, 'W', [["K. ABENDSCHEIN & CO.", "DRESSES"], ["VLADIVOSTOK & HARBINGER", "MANCHURIAN FURS"], ["OLSHEVITZ, PINSKER & TROY", "DRESSES & COSTUMES"]]], // 37-39 W 28th St
  [1396, 'E', [["W. B. FELDSTECHER", "COATS & SUITS"], ["OTTERBEIN & ZOBEL", "FURRIERS"], ["PERFECTLY FINE PLEATING"], ["CONWAY PLACE LADIES' APPAREL", "MFG. CO."], ["ROSENDORN BROS. CO."]]], // 44 W 28th St
  [1396, 'W', [["M. GLUCKLICH & WEINKELLER", "FURRIERS"], ["TULIP & LACE CO.", "LADIES' UNDERWEAR"], ["PERFECTLY FINE PLEATING"]]], // 44 W 28th St
  [44, 'E', [["READY BY NOON DRESS CO."], ["CLEMENS GULDENER BLOUSES"], ["SAUMFREY & TROTT", "SUITS & COATS"]]], // 45 W 29th St
  [1183, 'W', [["HIGHER GROUND", "SUSPENDERS · GARTERS · BELTS"]]], // 46-50 W 29th St
  [1299, 'E', [["HOLLOWAY-STAHL & CO.", "REAL ESTATE"], ["DORNBUSCH & SON", "CLOAKS"], ["T. LINDENAU & WALLACH", "FURS & SKINS"], ["M. TAUBENSCHLAG", "FURS & SKINS"], ["N. SILBERZAHN & PODOLSKY", "FURRIERS' SUPPLIES", "AND SILKS"], ["CHERNIGOV BROS.", "SHOWROOM"], ["OSCAR LOFFELHOLZ", "& BRO. INC.", "FUR DRESSERS · BLEACHERS"]]], // 115-123 W 29th St
  [2032, 'E', [["SOLLY DANNENBAUMER", "FURRIERS"], ["THEODORE K. BRAUNFELS", "EXCLUSIVE FURS"], ["MOROZNIK & FEUERSTEIN", "MFG. FURRIERS"], ["LUCHS & GELBWASSER", "MFG. FUR"], ["C. ANISETTE", "MFG. FUR"]]], // 130-132 W 29th St
  [1273, 'W', [["ODESSKY BROS. & PELZ", "FURRIERS"], ["TWEEDY & FLAHERTY"], ["FELIX GOLDAMMER"], ["LAST MONTH'S LITERATURE"], ["GEO. W. HINKELDEY", "GOOD ENOUGH WAIST"]]], // 134-140 W 29th St
  [2483, 'W', [["ZOBELMANN", "& CO.", "FURRIERS"], ["NADELOHR'S"], ["SCHLEPPER", "&", "LANTERNER", "MFG. FURRIERS"], ["SILBERFUCHS", "MFG. FURRIER"], ["WIESEL", "VOGELSANG", "FURS"]]], // 143 W 29th St
  [1750, 'E', [["C & D MINOR FUR CO."], ["NATHAN BENJAMINOFF", "FURS & SKINS"], ["D & H BERGAMOT", "MFG. FURRIERS"], ["MARDER & ILTIS"], ["KIESEL & FELDSPAR"]]], // 158 W 29th St
  [1555, 'E', [["DROMEDARY FUR TRADING"], ["THE LEVELSON BROTHERS", "PICTURE FRAMES"], ["BUCHSTAB & LILIENDUFT", "DRESSES"], ["FREDERICK S. GOTTLOB", "COATS"], ["H. M. ROCKABILT", "SILVERSMITH"]]], // 110-112 W 30th St
  [1000, 'E', [["NOW WITH BRASS CORNERS", "SPECIALS MADE TO ORDER", "SUIT CASES · TELESCOPE CASES", "FIBER GOODS MFG. CO.", "KLONDIKE 5-0166"]]], // 120 W 31st St
];
const DARK: V3[] = [[0.07, 0.06, 0.055], [0.1, 0.045, 0.035], [0.05, 0.065, 0.085]], PALE: V3[] = [[0.62, 0.6, 0.53], [0.52, 0.49, 0.41], [0.68, 0.67, 0.63], [0.56, 0.47, 0.3]];
type Lot = NonNullable<BuildingSpec['lots']>[number];
/** the pieces of a house's east or west wall that stand 6 m and more over the neighbor, in one line from the street back, and how long they are together */
function clear(spec: BuildingSpec, side: 'E' | 'W', street: { a: P2; b: P2 }): { lots: Lot[]; a: P2; b: P2; from: number } | null {
  const L = Math.hypot(street.b[0] - street.a[0], street.b[1] - street.a[1]), nx = -(street.b[1] - street.a[1]) / L, nz = (street.b[0] - street.a[0]) / L, back = (p: P2) => -((p[0] - street.a[0]) * nx + (p[1] - street.a[1]) * nz);
  const all = (spec.lots ?? []).filter((w) => { const l = Math.hypot(w.b[0] - w.a[0], w.b[1] - w.a[1]); return !w.fill && l > 1.4 && spec.roofH - w.from > 6 && (-(w.b[1] - w.a[1]) / l) * (side === 'E' ? 1 : -1) > 0.95; }).sort((p, q) => Math.min(back(p.a), back(p.b)) - Math.min(back(q.a), back(q.b)));
  let run: Lot[] = []; const len = (r: Lot[]) => r.reduce((s, w) => s + Math.hypot(w.b[0] - w.a[0], w.b[1] - w.a[1]), 0);
  for (const w of all) { const p = run[run.length - 1]; if (!p) run = [w]; else if (Math.abs((p.a[0] + p.b[0] - w.a[0] - w.b[0]) / 2) < 0.35 && Math.abs(Math.min(back(w.a), back(w.b)) - Math.max(back(p.a), back(p.b))) < 0.3) run.push(w); else if (len(run) < 6) run = [w]; else break; if (len(run) > 13) break; }
  if (len(run) < 5) return null; const ends = run.flatMap((w) => [w.a, w.b]).sort((p, q) => back(p) - back(q)), near = ends[0], far = ends[ends.length - 1], fwd = (run[0].b[1] - run[0].a[1]) * (far[1] - near[1]) > 0;
  return { lots: run, a: fwd ? near : far, b: fwd ? far : near, from: Math.max(...run.map((w) => w.from)) };
}
export function stackPart(id: number, spec: BuildingSpec, n: number): BuildingSpec | null {
  const [, side, stack] = STACKS[n], street = [...spec.faces].sort((p, q) => Math.hypot(q.b[0] - q.a[0], q.b[1] - q.a[1]) - Math.hypot(p.b[0] - p.a[0], p.b[1] - p.a[1]))[0], w = clear(spec, side, street); if (!w) return null;
  for (const l of w.lots) l.plain = true;
  const L = Math.hypot(w.b[0] - w.a[0], w.b[1] - w.a[1]), nearA = Math.hypot(w.a[0] - street.a[0], w.a[1] - street.a[1]) < Math.hypot(w.b[0] - street.a[0], w.b[1] - street.a[1]) || Math.hypot(w.a[0] - street.b[0], w.a[1] - street.b[1]) < Math.hypot(w.b[0] - street.b[0], w.b[1] - street.b[1]);
  const W = Math.min(L - 1.4, 11.5), top = spec.roofH - 1.7, room = top - w.from - 1.3, tall = stack.map((q) => 0.75 + 0.45 * q.length), unit = Math.min(3.4, room / tall.reduce((s, q) => s + q + 0.16, 0)), list: WallSign[] = []; let y = top;
  stack.forEach((lines, i) => { const r = (q: number) => { const v = Math.sin(id * 3.1 + i * 7.7 + q) * 43758.5; return v - Math.floor(v); }, h = tall[i] * unit, wide = Math.min(W, Math.max(W * (0.7 + 0.3 * r(1)), h * 1.6)), s = 0.7 + wide / 2 + (W - wide) * r(2); y -= h; // paint of the thirties is paler than its elders'
    list.push({ a: w.a, b: w.b, s: nearA ? s : L - s, y, w: wide, h, lines, style: 'ghost', bare: r(3) < 0.55, ground: DARK[Math.floor(r(4) * 3)], ink: PALE[Math.floor(r(5) * 4)].map((v) => v * (0.72 + 0.28 * r(6))) as V3, out: 0.07 }); y -= 0.16 * unit; });
  return { id: `tl${id}_stack${side}`, name: 'painted firms', address: '', gameId: id, bbox: [Math.min(w.a[0], w.b[0]), Math.max(w.a[0], w.b[0]), Math.min(w.a[1], w.b[1]), Math.max(w.a[1], w.b[1])], collapse: 'faces', floors: [{ kind: 'single', h: 0.1 }], cornice: { h: 0, proj: 0 }, roofH: 1, reveal: 0, faces: [], seat: spec.faces.flatMap((f) => [f.a, f.b]), ownFar: true, ownSigns: true,
    // paint casts nothing; one quad flat on the wall, or the far version would cast every letter
    proxy: (k, oy, t) => { k.f = t.frameFor(w.a, w.b, oy).fr; k.wall('shadow', L / 2 - 0.5, L / 2 + 0.5, w.from + 2, w.from + 3, 0.04); }, build: withFar((k, oy, lod, t) => { for (const g of list) drawSign(k, oy, lod, t, g); }, 0.3) };
}
