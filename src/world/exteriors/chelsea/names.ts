/** Narrative's shop names for Chelsea (content/signs_chelsea.json, built by narrative; every name invented, every trade a guess) as painted boards on the fronts' own fascia bands. A front with names gets
 *  no stock board: what the file does not name stays dark. One board part per house, in the house's own group, so no draw more. */
import SIGNS from '../../../../content/signs_chelsea.json';
import { shopEdges, type BuildingSpec } from '../facade';
import { GLYPHS } from '../glyphs';
import type { Kit } from '../kit';
import { letters } from '../props';
import { GLYPHS_MORE } from './glyphsMore';
import { begin, paint, plain, type Lod, type V3 } from './parts';

interface Row { mapIds: number[]; wall?: number; firstBay?: number; bays?: number; sign?: string; small?: string; trade?: string }
const ALL: typeof GLYPHS = { ...GLYPHS, ...GLYPHS_MORE };
/** sign painters' enamel: ground, big letters, small letters */
const PAINTS: [V3, V3, V3][] = [
  [[0.045, 0.085, 0.055], [0.58, 0.5, 0.28], [0.5, 0.48, 0.4]], [[0.025, 0.04, 0.12], [0.6, 0.58, 0.5], [0.62, 0.48, 0.14]], [[0.2, 0.025, 0.022], [0.6, 0.55, 0.42], [0.6, 0.55, 0.42]],
  [[0.5, 0.47, 0.38], [0.22, 0.03, 0.025], [0.05, 0.05, 0.05]], [[0.03, 0.03, 0.032], [0.6, 0.46, 0.15], [0.5, 0.49, 0.44]], [[0.52, 0.5, 0.44], [0.03, 0.05, 0.16], [0.24, 0.03, 0.025]],
  [[0.5, 0.36, 0.07], [0.04, 0.035, 0.03], [0.2, 0.03, 0.025]], [[0.5, 0.485, 0.43], [0.035, 0.09, 0.05], [0.05, 0.05, 0.05]], [[0.1, 0.055, 0.03], [0.58, 0.52, 0.36], [0.5, 0.4, 0.2]], [[0.05, 0.13, 0.17], [0.58, 0.57, 0.5], [0.58, 0.57, 0.5]],
];
/** fronts drawn by hand: which wall, and the shop floor's height */
const BY_HAND: Record<number, [number, number]> = { 920055: [0, 4.2], 920056: [1, 3.8], 1983: [0, 4.0], 1950: [0, 4.0] };

const width = (text: string, h: number, track: number) => ([...text].reduce((n, c) => n + (c === ' ' ? 330 : ALL[c]?.[0] ?? 0) / 1000 + track, -track)) * h;
function line(k: Kit, l: Lod, text: string, c: number, y: number, d: number, h: number, wide: number, track: number) { const q = Math.min(1, wide / width(text, h, track)); letters(k, plain(), text, c, y + (h * (1 - q)) / 2, d, h * q, 0.012, l === 0 ? 1 : 2, track, ALL); }

/** three shops of the 1973 picture (w23n165.ts), named by narrative on December 31 in content/signs_avenues.json (shopsign.the_bosss_old_desk, stir_it_yourself, one_more_winter), which has addresses instead of map ids and is not on this branch yet */
const GILLON: Row[] = [{ mapIds: [934], wall: 0, firstBay: 1, bays: 1, sign: "THE BOSS'S OLD DESK", small: 'DESKS · FILES · CHAIRS THAT STILL TURN' }, { mapIds: [1950], sign: 'STIR IT YOURSELF', small: 'COFFEE 20¢ · SPOON ON REQUEST' }, { mapIds: [1983], sign: 'ONE MORE WINTER', small: 'SOLES · HEELS · HONEST OPINIONS' }];
const ROWS = new Map<number, Row[]>(); for (const r of [...SIGNS.shops, ...SIGNS.plain, ...GILLON] as Row[]) for (const id of r.mapIds) ROWS.set(id, [...(ROWS.get(id) ?? []), r]);
const boards = (of: BuildingSpec, rows: Row[]): BuildingSpec => ({
  id: `${of.id}_names`, name: `${of.name}, name boards`, address: '', gameId: of.gameId, bbox: of.bbox, collapse: 'faces', floors: [{ kind: 'single', h: 0.1 }], cornice: { h: 0, proj: 0 }, roofH: 1, reveal: 0, faces: [], ownFar: true, seat: of.faces.flatMap((f) => [f.a, f.b]),
  build: (k, oy, l, t, part) => {
    begin(k, l, t, of.gameId); if (part === 'distant') return; const P = plain(), D = 0.2;
    rows.forEach((r, n) => {
      const hand = BY_HAND[of.gameId], face = of.faces[r.wall ?? hand?.[0] ?? 0]; if (!face) return; const { fr, L } = t.frameFor(face.a, face.b, oy), e = hand ? [0.3, L - 0.3] : shopEdges(face, L), i = (r.firstBay ?? 1) - 1, j = Math.min(e.length - 1, i + (r.bays ?? e.length - 1)); if (i >= e.length - 1) return;
      const h = hand ? hand[1] : of.floors[0].h, s0 = e[i] + 0.14, s1 = e[j] - 0.14, y0 = h - 0.98, y1 = h - 0.12, H = y1 - y0, c = (s0 + s1) / 2, W = s1 - s0, [ground, ink, ink2] = PAINTS[(of.gameId * 7 + n * 3 + (r.wall ?? 0)) % PAINTS.length]; k.f = fr;
      paint(ground, 0.95); k.box(P, s0, s1, y0, y1, 0.02, D, ['back'], 0.95, 0.6); if (l < 2) { paint(ink2, 0.8); for (const y of [y0 + 0.035, y1 - 0.055]) k.wall(P, s0 + 0.04, s1 - 0.04, y, y + 0.02, D + 0.004); }
      const big = r.sign ?? r.trade ?? '', small = r.sign ? r.small : ''; paint(ink, 1);
      if (small && l < 2) { line(k, l, big, c, y0 + H * 0.42, D + 0.004, H * 0.4, W * 0.9, 0.12); paint(ink2, 1); line(k, 2, small, c, y0 + H * 0.15, D + 0.004, H * 0.17, W * 0.82, 0.2); } else line(k, l, big, c, y0 + H * 0.27, D + 0.004, H * 0.46, W * 0.9, 0.12);
    }); k.resetState();
  },
  proxy: () => {},
});
/** the fronts with their stock boards off where narrative has names, and a board part for each */
export function withNames(specs: BuildingSpec[], groups: Record<string, string[]>): { specs: BuildingSpec[]; groups: Record<string, string[]> } {
  const out: BuildingSpec[] = [], extra = new Map<string, string>(), done = new Set<number>();
  for (const s of specs) { const rows = ROWS.get(s.gameId); if (!rows || !s.faces.length || done.has(s.gameId)) { out.push(s); continue; } done.add(s.gameId);
    const all = Array.from({ length: 40 }, (_, i) => i), q: BuildingSpec = s.build ? s : { ...s, faces: s.faces.map((f) => ({ ...f, named: all })) }, b = boards(q, rows); out.push(q, b); extra.set(s.id, b.id); }
  return { specs: out, groups: Object.fromEntries(Object.entries(groups).map(([k, v]) => [k, v.flatMap((id) => (extra.has(id) ? [id, extra.get(id)!] : [id]))])) };
}
