/** The trades' boards over the shops of Fifth, Madison and E 31st St: narrative's names (content/signs_fifth.json), one sheet-metal board with
 *  raised letters on about every other house. The Empire State's own shops carry theirs already (./empire). */
import type { BuildingSpec, FacadeTools } from '../facade';
import type { Kit } from '../kit';
import { letters } from '../props';

type V3 = [number, number, number]; type P2 = [number, number];
/** building → its board on the avenue, spread from 27th to 34th; none the Empire State's shops already have */
const AVENUE: Record<number, string> = {
  708: 'OVERWOUND TOYS', 645: 'WHOOPS NOVELTY', 434: 'LASTCHANCE AUDIO', 444: 'PERPETUAL SALE', 2834: 'THREADCOUNTESS', 2218: 'MAGIC ENOUGH', 2922: 'MUST GO RADIO', // Fifth, east side
  2597: 'JACK & NO BOX', 1482: 'DAMPWORTH LINENS', 1390: 'THE COLD SHEET', 2460: 'KNOTSFAR RUGS', 3130: 'UNDERFOOT RUGS', // west side
  696: 'LOOMQUIST CLOTH', 335: 'HOTEL PELLAMORE', 319: "TWEEDLEBAUM'S", 1291: 'BOLT UPRIGHT', 1706: 'TRIPLICATE', 654: 'SWATCHWELL', 615: "COLLARSBY'S", 599: 'CARBON & CLIP', 3482: 'HOTEL ASHWICK', // Madison
};
/** E 31st St, the toy importers, house by house */
const ST31 = ['KWON TIN TOY CO.', 'TICKING TIGER', 'LUCKY FROG CO.', 'ONE GROSS ONLY', 'PAPER MOONRISE', 'SQUEAK & SONS'];
/** board and letters: cream and green-black, bottle green and gold, oxblood and cream, navy and bone, mustard and black, enamel white and red */
const PAINT: [V3, V3][] = [[[0.5, 0.47, 0.38], [0.05, 0.09, 0.05]], [[0.05, 0.1, 0.07], [0.52, 0.42, 0.18]], [[0.26, 0.05, 0.04], [0.58, 0.54, 0.44]], [[0.045, 0.06, 0.11], [0.56, 0.54, 0.48]], [[0.5, 0.38, 0.1], [0.05, 0.045, 0.04]], [[0.48, 0.48, 0.46], [0.36, 0.04, 0.035]]];
interface Board { a: P2; b: P2; s: number; y: number; w: number; text: string; out: number; paint: number }
let n31 = 0;

/** the boards of one run of street front, as a part of its group; null when it has none */
export function boardPart(run: string, built: { id: number; spec: BuildingSpec; i: number }[]): BuildingSpec | null {
  const avenue = /^f5_(fifth|mad)[ew]_/.test(run), toys = /^f5_st31[ns]_fm/.test(run); if (!avenue && !toys) return null; const list: Board[] = [];
  for (const { id, spec, i } of built) {
    const f = spec.faces[i], L = Math.hypot(f.b[0] - f.a[0], f.b[1] - f.a[1]), text = avenue ? AVENUE[id] : ST31[n31];
    if (!text || L < 6 || spec.floors.length < 3 || spec.floors[0].kind !== 'shop') continue;
    if (toys) n31++; const w = Math.min(L - 1, text.length * 0.5 + 0.9);
    list.push({ a: f.a, b: f.b, s: L / 2, y: spec.floors[0].h + spec.floors[1].h - 0.5, w, text, out: spec.piers ? 0.26 : 0.16, paint: (id + list.length) % PAINT.length });
  }
  if (!list.length) return null;
  const xs = list.flatMap((g) => [g.a[0], g.b[0]]), zs = list.flatMap((g) => [g.a[1], g.b[1]]), own = built.find((q) => q.spec.faces[q.i].a === list[0].a)!;
  return { id: `${run}_names`, name: 'trade boards', address: '', gameId: own.id, bbox: [Math.min(...xs), Math.max(...xs), Math.min(...zs), Math.max(...zs)], collapse: 'faces', floors: [{ kind: 'single', h: 0.1 }], cornice: { h: 0, proj: 0 }, roofH: 1, reveal: 0, faces: [], seat: own.spec.faces.flatMap((q) => [q.a, q.b]),
    build: (k: Kit, oy: number, lod: 0 | 1 | 2, t: FacadeTools) => { for (const g of list) {
      const M = lod === 2 ? 'paint' : 'roofkit', [ground, ink] = PAINT[g.paint], h = 0.85, size = Math.min(0.46, (g.w * 0.9) / (g.text.length * 0.92)); k.f = t.frameFor(g.a, g.b, oy).fr; k.resetState();
      k.col = ground; k.box(M, g.s - g.w / 2, g.s + g.w / 2, g.y, g.y + h, 0, g.out, ['back'], 0.95, 0.75); k.col = ink; k.grime = 1; letters(k, M, g.text, g.s, g.y + (h - size) / 2, g.out + 0.004, size, 0.02, 2, 0.16); k.resetState();
    } } };
}
