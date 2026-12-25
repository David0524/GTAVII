/**
 * What a fire escape is to the player: thin boxes to stand on and be held back by, and its ladders for movement to climb. Made from the same measures
 * the ironwork is drawn with (fireEscape.ts escapeLayout), so the two cannot part. Form agreed with movement (24 Dec): a stair of 50 degrees or less is a
 * ramp; a steeper one (all of today's) is a ladder that leans, without boxes; nothing for its strings. World coordinates, y absolute.
 */
import type { BuildingSpec } from './facade';
import { escapesOf, frameFor } from './facade';
import { FIRST, OVER, RUNG } from './fireEscape';
type V3 = [number, number, number];
export interface EscapeBox { x: number; y: number; z: number; hx: number; hy: number; hz: number; yaw: number; /** the ramp's lean along the wall */ roll?: number }
/** a: the middle of the ladder at its foot; b: where the feet stand after getting off; n: from the ladder to the climber (x, z); first rung over a, rungs
 *  apart, how far the rails go on over the platform. The names are those of interiors' TraversalMark */
export interface EscapeLadder { kind: 'drop_ladder' | 'fe_stair'; a: V3; b: V3; n: [number, number]; first: number; rung: number; over: number; /** the sidewalk under a hanging ladder */ ground?: number; /** width between the rails */ w: number }
export interface EscapeParts { boxes: EscapeBox[]; ladders: EscapeLadder[]; /** middle of it, for distances */ x: number; z: number }

/** `oy`: the building's street level; `ground(x, z)`: the sidewalk's height there */
export function escapeParts(spec: BuildingSpec, oy: number, ground: (x: number, z: number) => number): EscapeParts[] {
  return spec.faces.flatMap((face) => { const { fr } = frameFor(face, oy); return escapesOf(spec, face).map((E): EscapeParts => {
    const at = (s: number, y: number, d: number): V3 => [fr.ox + fr.tx * s + fr.nx * d, oy + y, fr.oz + fr.tz * s + fr.nz * d], yaw = Math.atan2(-fr.tz, fr.tx), boxes: EscapeBox[] = [], ladders: EscapeLadder[] = [];
    const box = (s0: number, s1: number, y0: number, y1: number, d0: number, d1: number) => { if (s1 - s0 < 0.02 || d1 - d0 < 0.02) return; const [x, y, z] = at((s0 + s1) / 2, (y0 + y1) / 2, (d0 + d1) / 2); boxes.push({ x, y, z, hx: (s1 - s0) / 2, hy: (y1 - y0) / 2, hz: (d1 - d0) / 2, yaw }); };
    for (const l of E.levels) {
      const { y, hatch: h, gap: g, stair } = l, D = E.depth, floor = (a: number, b: number, c: number, d: number) => box(a, b, y - 0.07, y, c, d);
      if (h) { floor(E.s0, h[0], 0, D); floor(h[1], E.s1, 0, D); floor(h[0], h[1], h[3], D); floor(h[0], h[1], 0, h[2]); } else floor(E.s0, E.s1, 0, D);
      const rail = (a: number, b: number, c: number, d: number) => box(a, b, y, y + E.rail, c, d);
      if (g) { rail(E.s0, g[0], D - 0.02, D + 0.02); rail(g[1], E.s1, D - 0.02, D + 0.02); } else rail(E.s0, E.s1, D - 0.02, D + 0.02);
      rail(E.s0 - 0.02, E.s0 + 0.02, 0, D); rail(E.s1 - 0.02, E.s1 + 0.02, 0, D);
      if (stair) {
        const { dir, sA, sB, yA, yB } = stair, run = Math.abs(sB - sA), rise = yB - yA, m = (E.in + E.out) / 2, w = E.out - E.in;
        if (Math.atan2(rise, run) <= (50 * Math.PI) / 180) { const [x, y2, z] = at((sA + sB) / 2, (yA + yB) / 2 - 0.05, m); boxes.push({ x, y: y2, z, hx: Math.hypot(run, rise) / 2, hy: 0.04, hz: w / 2, yaw, roll: Math.atan2(rise, run) * dir }); }
        else ladders.push({ kind: 'fe_stair', a: at(sA, yA, m), b: at(sB + dir * 0.35, yB, m), n: [-dir * fr.tx, -dir * fr.tz], first: rise / Math.max(6, Math.round(rise / 0.22)), rung: rise / Math.max(6, Math.round(rise / 0.22)), over: 0, w });
      }
    }
    if (E.ladder) { const L = E.ladder, m = (L.s0 + L.s1) / 2, a = at(m, L.foot, L.d); ladders.push({ kind: 'drop_ladder', a, b: at(m, L.deck, E.depth - 0.45), n: [fr.nx, fr.nz], first: FIRST, rung: RUNG, over: OVER, ground: ground(a[0], a[2]), w: L.s1 - L.s0 }); }
    const [x, , z] = at((E.s0 + E.s1) / 2, 0, 0.5); return { boxes, ladders, x, z };
  }); });
}

/** Colliders within NEAR of the player, gone past FAR; the ladders of those are `ladders` for movement to read */
const NEAR = 60, FAR = 75;
export class NearEscapes {
  private parts: (EscapeParts & { id: string; off: (() => void) | null })[] = []; private known = new Set<string>(); private wait = 0;
  ladders: EscapeLadder[] = [];
  constructor(private specs: Record<string, BuildingSpec>, private groups: Record<string, string[]>, private add: (b: EscapeBox[]) => () => void, private ground: (x: number, z: number) => number) {}
  /** `standing`: the fronts standing now, with their street level */
  update(x: number, z: number, dt: number, standing: () => Iterable<{ id: string; oy: number }>) {
    if ((this.wait -= dt) > 0) return; this.wait = 0.5; let moved = false; const now = new Set<string>();
    for (const h of standing()) { now.add(h.id); if (this.known.has(h.id)) continue; this.known.add(h.id); for (const p of this.groups[h.id] ?? [h.id]) if (this.specs[p]) for (const q of escapeParts(this.specs[p], h.oy, this.ground)) this.parts.push({ ...q, id: h.id, off: null }); }
    for (const p of this.parts) { const d = Math.hypot(p.x - x, p.z - z), want = now.has(p.id) && d < (p.off ? FAR : NEAR); if (want === !!p.off) continue; moved = true; if (want) p.off = this.add(p.boxes); else { p.off!(); p.off = null; } }
    if (this.known.size > now.size) { this.parts = this.parts.filter((p) => now.has(p.id)); for (const k of this.known) if (!now.has(k)) this.known.delete(k); }
    if (moved) this.ladders = this.parts.filter((p) => p.off).flatMap((p) => p.ladders);
  }
}
