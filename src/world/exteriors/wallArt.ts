/** What is painted and pasted on walls, and the gold leaf on upstairs windows: the user's artwork (release Images002), aged by tools/exteriors/wallads.py and
 *  upperletters.py. The orders here are the sheets' orders: append, never reorder. */
import type { Kit } from './kit';
type V3 = [number, number, number];
export const WALL_ART = ['shuffler', 'zissis', 'fumbels', 'chock_nerves', 'halpern', 'moribund', 'silverglass', 'lofts', 'ghost_cigars', 'ghost_harness', 'ghost_corsets', 'ghost_ice_coal',
  'marlbrawl', 'kallis', 'kodger', 'panamity', 'rhinegilt', 'ghoul', 'confused_edison'] as const;
export type WallArt = (typeof WALL_ART)[number];
export const POSTERS = ['wrestling', 'dance_hall', 'tenants_meeting', 'roller', 'moving_man', 'lost_cat', 'operators_meeting', 'rock', 'soul', 'ice', 'block_party', 'open_call', 'horses', 'psychic', 'circus', 'fight_blank'] as const;
export type Poster = (typeof POSTERS)[number];
/** how many of each are on the sheets so far (the rest is ordered: Images003) */
export const WALLS_DONE = 12, POSTERS_DONE = 6;
/** one by lot, for a wall whose sign nobody chose: a ghost on every fourth */
export const wallArtAt = (q: number): WallArt => WALL_ART[q < 0.76 ? Math.floor((q / 0.76) * 8) : 8 + Math.min(3, Math.floor(((q - 0.76) / 0.24) * 4))];
const quad = (k: Kit, s0: number, y0: number, w: number, h: number, d: number, [u, v, du, dv]: number[], kind: number, lean = 0) => {
  const c = Math.cos(lean), n = Math.sin(lean), at = (a: number, b: number): V3 => [s0 + a * w * c - b * h * n, y0 + a * w * n + b * h * c, d], P: [number, number][] = [[0, 0], [1, 0], [1, 1], [0, 1]];
  k.lit('ghostad', P.map(([a, b]) => at(a, b)), P.map((): V3 => [0, 0, 1]), P.map(([a, b]): V3 => [u + a * du, v + b * dv, kind]));
};
/** a painted ad on a brick wall, twice as wide as high: 9 to 13 m reads from 100 m. The wall behind should be brick: its courses show through */
export function paintWall(k: Kit, art: WallArt, s0: number, y0: number, w: number, d = 0.012) { const e = WALL_ART.indexOf(art); quad(k, s0, y0, w, w / 2, d, [(e % 4) / 4, 1 - (Math.floor(e / 4) + 1) / 8, 1 / 4, 1 / 8], 0); }
/** a run of pasted posters along s0..s1 on a hoarding or a shut front, 0.62 by 0.93 m each: the same one several times over, then the next, some gone, none quite level */
export function posterRow(k: Kit, s0: number, s1: number, y0: number, seed: number, which: readonly Poster[] = ['wrestling', 'roller', 'dance_hall', 'moving_man'], d = 0.008) {
  const h = (q: number) => { const v = Math.sin(seed * 7.13 + q * 12.9898) * 43758.5453; return v - Math.floor(v); }, w = 0.62, n = Math.floor((s1 - s0) / (w + 0.015)), a0 = (s0 + s1 - n * (w + 0.015)) / 2; let e = Math.floor(h(0) * which.length), left = 2 + Math.floor(h(1) * 3);
  for (let i = 0; i < n; i++) { if (left-- <= 0) { e = (e + 1) % which.length; left = 1 + Math.floor(h(i + 40) * 4); } if (h(i + 80) < 0.1) continue; const p = POSTERS.indexOf(which[e]); quad(k, a0 + i * (w + 0.015), y0 + (h(i + 120) - 0.5) * 0.05, w, w * 1.5, d + (i % 2) * 0.002, [(p % 8) / 8, 1 - (1280 + (Math.floor(p / 8) + 1) * 384) / 2048, 1 / 8, 384 / 2048], 1, (h(i + 160) - 0.5) * 0.05); }
}
/** gold leaf on glass: 0 to 31 a firm's name and trade, 32 to 39 the user's artwork. [u, v, du, dv] on 'upperletters' */
export const GOLD = ['furs_remodeled', 'buttons', 'patterns', 'furriers_supplies', 'artificial_flowers', 'dentist', 'novelties', 'dance_studio'] as const;
export const goldTile = (e: number): [number, number, number, number] => (e < 32 ? [(e % 8) / 8, 1 - (Math.floor(e / 8) + 1) / 8, 1 / 8, 1 / 8] : [((e - 32) % 4) / 4, 0.5 - (Math.floor((e - 32) / 4) + 1) / 4, 1 / 4, 1 / 4]);
/** one window in three of those with lettering has the artwork */
export const goldAt = (q: number): number => (q < 0.36 ? 32 + Math.min(7, Math.floor((q / 0.36) * 8)) : Math.min(31, Math.floor(((q - 0.36) / 0.64) * 32)));
