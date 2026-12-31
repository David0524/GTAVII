/**
 * The story's own signs, whole pictures from signs/story.png (made by tools/exteriors/storysigns.py): the name boards, marquees and blades of
 * the places missions go to. Whoever owns the building hangs them. One material, 'storysign': one more draw for the front that has one.
 *   storyBoard   flat over a shop front, with the depth of a real board      storyMarquee   a canopy with its face, returns, soffit and chains
 *   storyBlade   out from the wall on brackets, the same picture on both sides       storyGlass     painted on the inside of a pane
 * Bulbs, tubes and lit faces shine after dark and go out with the power; a painted board only takes the street's light. On Low, 'storysign' is not
 * drawn: the board's body stands there in the sign's own color.
 */
import type { Kit } from './kit';
import { STORY_CELLS, type StoryCell, type StorySignId } from './storyCells';
type V3 = [number, number, number]; type Lod = 0 | 1 | 2;
/** the sign's plain color, for its sides and for Low */
const BODY: Partial<Record<StorySignId, V3>> = { ashgrove: [0.2, 0.2, 0.19], arden: [0.02, 0.09, 0.035], iron_gate: [0.03, 0.018, 0.013], kallis: [0.012, 0.012, 0.014], krause: [0.3, 0.035, 0.03], lucky_quarter: [0.5, 0.26, 0.02], moretti: [0.045, 0.07, 0.03],
  royal_cafeteria: [0.22, 0.012, 0.014], seoul_star: [0.55, 0.5, 0.38], wmhc: [0.22, 0.12, 0.045], mercys_banner: [0.35, 0.015, 0.015], komodo_photo: [0.3, 0.36, 0.4], comet: [0.28, 0.03, 0.02], cormorant: [0.12, 0.17, 0.13], gilded_lyre: [0.2, 0.15, 0.07],
  pharaoh: [0.24, 0.18, 0.1], velvet_moon: [0.05, 0.02, 0.06], garden: [0.24, 0.2, 0.17], corwin: [0.09, 0.015, 0.014], shamrock: [0.012, 0.014, 0.012], chelsea: [0.02, 0.015, 0.013] };
/** how the picture lights up: [over 2 = wired, how bright a texel must be to shine, how strongly] */
const WIRED: Record<StoryCell['kind'], V3> = { painted: [1, 1, 0], glass: [1, 1, 0], bulbs: [3, 0.86, 1], neon: [3, 0.3, 1.1], face: [3, 0.2, 0.42] };

/** width over height of the sign itself: size it by one of the two */
export const storyAspect = (id: StorySignId): number => STORY_CELLS[id].aspect;

/** the picture (or the part `cut` of it, shares x0 y0 x1 y1) on the plane at depth d */
function face(k: Kit, id: StorySignId, s0: number, s1: number, y0: number, y1: number, d: number, light: V3, cut: [number, number, number, number] = [0, 0, 1, 1]) {
  const c: StoryCell = STORY_CELLS[id], [u0, v0, u1, v1] = c.uv; k.rgb = light;
  // turned: the picture lies on its left side in the sheet, its top to the left
  k.uvMap = (s, y) => { const a = cut[0] + ((s - s0) / (s1 - s0)) * (cut[2] - cut[0]), b = cut[1] + ((y - y0) / (y1 - y0)) * (cut[3] - cut[1]); return c.turned ? [u0 + (1 - b) * (u1 - u0), v0 + a * (v1 - v0)] : [u0 + a * (u1 - u0), v0 + b * (v1 - v0)]; };
  k.wall('storysign', s0, s1, y0, y1, d); k.rgb = null; k.uvMap = null;
}
/** a name board, its left end at s and its foot at y, w wide; returns its height. `depth`: how far it stands off the wall at d (0: a banner or a plate) */
export function storyBoard(k: Kit, id: StorySignId, s: number, y: number, w: number, lod: Lod, o: { d?: number; depth?: number } = {}): number {
  const c: StoryCell = STORY_CELLS[id], h = w / c.aspect, d = o.d ?? 0, t = o.depth ?? 0.12; k.resetState(0.9); k.col = BODY[id] ?? [0.1, 0.1, 0.1];
  if (t > 0) k.box('roofkit', s, s + w, y, y + h, d, d + t, lod === 2 ? ['back'] : ['back', 'front']); else if (lod === 2) k.wall('roofkit', s, s + w, y, y + h, d + 0.01);
  if (lod < 2) face(k, id, s, s + w, y, y + h, d + t + (t > 0 ? 0 : 0.01), WIRED[c.kind]); k.resetState(); return h;
}
export interface BoardRect { s0: number; s1: number; y0: number; y1: number; d: number; rows: number }
/** a marquee: the picture on its front, `depth` out from the wall, plain returns with a lit board on each, a soffit with rows of bulbs, two chains.
 *  Returns the empty board on the front, for the film's title (letters() on 'roofkit', near-black, a hand in front of `d`). */
export function storyMarquee(k: Kit, id: 'comet' | 'cormorant' | 'gilded_lyre' | 'pharaoh' | 'velvet_moon' | 'garden', s: number, y: number, w: number, lod: Lod, o: { depth?: number; d?: number } = {}): BoardRect {
  const c: StoryCell = STORY_CELLS[id], h = w / c.aspect, d0 = o.d ?? 0, D = d0 + (o.depth ?? 2.6), [b0, c0, b1, c1] = c.board!, top = y + Math.min(h, h * (c1 + 0.06)), r: BoardRect = { s0: s + w * b0, s1: s + w * b1, y0: y + h * c0, y1: y + h * c1, d: D, rows: 3 };
  const col = BODY[id]!; k.resetState(0.9); k.col = col; k.box('roofkit', s + 0.02, s + w - 0.02, y, top, d0, D - 0.01, lod === 2 ? ['back', 'bottom'] : ['back', 'front', 'bottom']);
  k.col = [0.2, 0.19, 0.17]; k.grime = 0.8; k.poly('roofkit', [[s, y, d0], [s, y, D], [s + w, y, D], [s + w, y, d0]], [0, -1, 0]);
  if (lod < 2) {
    face(k, id, s, s + w, y, y + h, D, c.kind === 'painted' ? [3, 0.6, 1] : WIRED[c.kind]); face(k, id, r.s0, r.s1, r.y0, r.y1, D + 0.004, WIRED.face, [b0, c0, b1, c1]); k.resetState();
    // the returns: the front's empty board again
    const F = k.f, L = D - d0 - 0.3;
    if (L > 0.6) for (const e of [-1, 1]) { const at = e > 0 ? s + w : s, dd = e > 0 ? D : d0; k.f = { ...F, ox: F.ox + F.tx * at + F.nx * dd, oz: F.oz + F.tz * at + F.nz * dd, tx: -e * F.nx, tz: -e * F.nz, nx: e * F.tx, nz: e * F.tz }; const p = Math.min(1, L / (r.s1 - r.s0)); face(k, id, 0.15, 0.15 + L, r.y0, r.y1, 0.012, WIRED.face, [b0, c0, b0 + (b1 - b0) * p, c1]); }
    k.f = F; k.resetState();
    // bulbs under it, on the lamp glass every street lamp has; chains to the wall
    const nx = Math.max(3, Math.round(w / (lod === 0 ? 0.45 : 0.9))), nz = Math.max(2, Math.round((D - d0) / (lod === 0 ? 0.6 : 1.2))); k.col = [1, 0.86, 0.6];
    for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) { const x = s + ((i + 0.5) * w) / nx, z = d0 + ((j + 0.5) * (D - d0)) / nz; k.poly('globe', [[x - 0.05, y - 0.012, z - 0.05], [x - 0.05, y - 0.012, z + 0.05], [x + 0.05, y - 0.012, z + 0.05], [x + 0.05, y - 0.012, z - 0.05]], [0, -1, 0]); }
    k.col = null; k.grime = 0.6; for (const x of [s + w * 0.12, s + w * 0.88]) k.bar('iron', [x, top, D - 0.25], [x, top + (D - d0) * 0.75, d0], 0.045);
  }
  k.resetState(); return r;
}
/** a blade sign out from the wall at s, its foot at y, h high; the near edge stands `gap` off the wall; returns how far out it reaches */
export function storyBlade(k: Kit, id: 'corwin' | 'shamrock' | 'chelsea', s: number, y: number, h: number, lod: Lod, o: { gap?: number; thick?: number } = {}): number {
  const w = h * STORY_CELLS[id].aspect, d0 = o.gap ?? 0.3, d1 = d0 + w, t = (o.thick ?? 0.24) / 2, F = k.f; k.resetState(0.85); k.col = BODY[id]!; k.box('roofkit', s - t, s + t, y, y + h, d0, d1, lod === 2 ? [] : ['left', 'right']);
  if (lod < 2) { for (const e of [-1, 1]) { const dd = e > 0 ? d1 : d0; k.f = { ...F, ox: F.ox + F.tx * (s + e * t) + F.nx * dd, oz: F.oz + F.tz * (s + e * t) + F.nz * dd, tx: -e * F.nx, tz: -e * F.nz, nx: e * F.tx, nz: e * F.tz }; face(k, id, 0, w, y, y + h, 0, WIRED.neon); }
    k.f = F; k.resetState(0.6); for (let q = y + h * 0.12; q < y + h; q += Math.max(1.2, Math.min(3.5, h * 0.38))) { k.bar('iron', [s, q, 0], [s, q, d0], 0.06); for (const e of [-0.7, 0.7]) k.bar('iron', [s + e, q + 0.5, 0], [s, q, d0 + w * 0.6], 0.025); } }
  k.f = F; k.resetState(); return d1;
}
/** lettering on a pane, w wide, centered on s, its foot at y, on the glass at depth d */
export function storyGlass(k: Kit, id: 'earls_shine' | 'feld_frocks' | 'luncheonette' | 'hanyang', s: number, y: number, w: number, d: number, lod: Lod): number {
  const h = w / STORY_CELLS[id].aspect; if (lod < 2) face(k, id, s - w / 2, s + w / 2, y, y + h, d + 0.006, WIRED.glass); k.resetState(); return h;
}
