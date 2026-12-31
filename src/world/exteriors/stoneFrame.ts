/** Window dress as the painted-stone fronts of the 1880s have it, drawn at High too (the kit's own surround leaves only the sill there): bands at the sides, a lintel,
 *  a flat arch or a round one, a sill; a stone post between a pair; brick rolls over the head; bars that divide a wide show window. After the Park Service's photograph
 *  of W 23rd and Fifth, 1979. */
import type { Kit, MatKey } from './kit';
import type { Hole } from './facade';
type V3 = [number, number, number];
export interface FrameSpec {
  /** its stone, `band` m wide, `proj` m proud */ mat: MatKey; band?: number; proj?: number;
  /** a flat (segmental) arch that rises this much, m: the opening stays a rectangle, brick fills its two upper corners */ seg?: number;
  /** a stone post in the gap of a pair */ post?: boolean;
  /** half-round raised brick over the head */ roll?: boolean;
  /** only the windows of every so many-th bay (0 counted) */ every?: number;
  /** upright bars and one transom of painted wood in a wide window */ bars?: number;
}
const tone = (h: { s0: number; y0: number }) => { const v = Math.sin(h.s0 * 12.9898 + h.y0 * 78.233) * 43758.5453; return 0.64 + 0.38 * (v - Math.floor(v)); }; // no two frames weathered alike
export function stoneFrame(k: Kit, holes: Hole[], F: FrameSpec, wall: MatKey, depth: number, lod: 0 | 1 | 2, paired: boolean) {
  const M = F.mat, p = F.proj ?? 0.07, B = F.band ?? 0.24;
  if (lod === 2) { k.grime = 0.95; for (const h of holes) { k.wall(M, h.s0 - B * 0.6, h.s1 + B * 0.6, h.y1 + (h.arch ? (h.s1 - h.s0) / 2 : 0), h.y1 + (h.arch ? (h.s1 - h.s0) / 2 : 0) + B, 0.02); k.wall(M, h.s0 - B * 0.6, h.s1 + B * 0.6, h.y0 - 0.16, h.y0, 0.02); } return; }
  holes.forEach((h, i) => { const tn = tone(h);
    const inner = paired ? (i % 2 ? 'l' : 'r') : '', bl = inner === 'l' ? 0 : B, br = inner === 'r' ? 0 : B, c = (h.s0 + h.s1) / 2, r = (h.s1 - h.s0) / 2; k.grime = 0.97 * tn;
    if (bl) k.box(M, h.s0 - bl, h.s0, h.y0, h.y1 - (F.seg ?? 0), 0, p, ['back', 'top', 'bottom'], tn, tn * 0.79); if (br) k.box(M, h.s1, h.s1 + br, h.y0, h.y1 - (F.seg ?? 0), 0, p, ['back', 'top', 'bottom'], tn, tn * 0.79);
    if (paired && F.post && !(i % 2) && holes[i + 1]) { k.box(M, h.s1, holes[i + 1].s0, h.y0, h.y1, 0, p + 0.03, ['back', 'top', 'bottom'], tn, tn * 0.76); }
    if (paired && !(i % 2) && holes[i + 1]) k.box(M, h.s0 - B - 0.08, holes[i + 1].s1 + B + 0.08, h.y0 - 0.17, h.y0, 0, p + 0.09, ['back'], tn, tn * 0.38); else if (!paired) k.box(M, h.s0 - B - 0.08, h.s1 + B + 0.08, h.y0 - 0.17, h.y0, 0, p + 0.09, ['back'], tn, tn * 0.38);
    // the head
    const N = lod ? 8 : 14, arc = (q: number, d: number): V3[] => { if (h.arch) return Array.from({ length: N + 1 }, (_, v): V3 => { const a = Math.PI * (1 - v / N); return [c + (r + q) * Math.cos(a), h.y1 + (r + q) * Math.sin(a), d]; }); const e = F.seg!, R = (r * r + e * e) / (2 * e), a0 = Math.asin(r / R); return Array.from({ length: N + 1 }, (_, v): V3 => { const a = a0 * ((2 * v) / N - 1); return [c + (R + q) * Math.sin(a), h.y1 - R + (R + q) * Math.cos(a), d]; }); };
    if (h.arch || F.seg) {
      if (F.seg && !h.arch) { const a = arc(0, 0); k.grime = 0.92; k.strip(wall, a, a.map(([s]): V3 => [s, h.y1, 0])); k.grime = 0.45; k.strip(wall, a, a.map(([s, y]): V3 => [s, y, -depth]), true); }
      k.grime = 0.97 * tn; k.strip(M, arc(0, p), arc(B, p)); k.grime = 0.85; k.strip(M, arc(B, p), arc(B, 0)); k.grime = 0.5; k.strip(M, arc(0, 0), arc(0, p));
      if (h.arch) for (const e of [-1, 1]) k.box(M, c + e * (r + B / 2) - B / 2 - 0.04, c + e * (r + B / 2) + B / 2 + 0.04, h.y1 - 0.14, h.y1 + 0.02, 0, p + 0.05, ['back'], tn, tn * 0.50);
      k.grime = 0.97 * tn; const yk = h.arch ? h.y1 + r : h.y1; k.box(M, c - 0.15, c + 0.15, yk - 0.02, yk + B + 0.1, 0, p + 0.06, ['back'], tn, tn * 0.59);
    } else if (!(paired && i % 2)) { const b = paired && holes[i + 1] ? holes[i + 1].s1 : h.s1; k.box(M, h.s0 - B, b + (paired ? B : br), h.y1, h.y1 + B * 1.1, 0, p, ['back'], tn, tn * 0.50); }
    if (F.roll && !(paired && i % 2)) { // (over the pair as one)
      const b = paired && holes[i + 1] ? holes[i + 1].s1 : h.s1, m = (h.s0 + b) / 2, R = (b - h.s0) / 2 + B * 0.4, y = h.y1 + B * 1.1, n = lod ? 10 : 16, ring = (q: number, d: number): V3[] => Array.from({ length: n + 1 }, (_, v): V3 => { const a = Math.PI * (1 - v / n); return [m + q * Math.cos(a), y + q * 0.52 * Math.sin(a), d]; });
      k.grime = 0.95; k.strip(wall, ring(R - 0.14, 0.03), ring(R - 0.05, 0.1)); k.grime = 0.75; k.strip(wall, ring(R - 0.05, 0.1), ring(R + 0.06, 0.0)); }
    if (F.bars) { const d = -depth + 0.03, top = (s: number) => (h.arch ? h.y1 + Math.sqrt(Math.max(0, r * r - (s - c) ** 2)) : h.y1); k.col = [0.16, 0.12, 0.085]; k.grime = 1;
      for (let q = 1; q <= F.bars; q++) { const s = h.s0 + (2 * r * q) / (F.bars + 1); k.box('paint', s - 0.055, s + 0.055, h.y0, top(s) - 0.02, d, d + 0.07, ['back', 'top', 'bottom']); }
      const y = h.arch ? h.y1 - 0.05 : h.y0 + (h.y1 - h.y0) * 0.68; k.box('paint', h.s0, h.s1, y - 0.06, y + 0.06, d, d + 0.08, ['back', 'left', 'right']); k.col = null; }
  });
  k.grime = 1;
}
