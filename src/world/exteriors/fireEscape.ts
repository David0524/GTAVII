/**
 * Modelled fire-escape kit (pure data): the NYC wrought-iron balcony type of the 1880s–1920s.
 *   - a platform per floor: flat-bar grating on angle frames, carried on diagonal wall brackets;
 *   - a railing: top rail, mid rail, square balusters at ~0.14 m;
 *   - a stair between platforms, alternating direction (stringers + treads);
 *   - a counterweighted drop ladder from the lowest platform, hung clear of the sidewalk.
 * Everything is in the current face frame (s along, y up, d out) and goes to the 'iron' material.
 * ~2.1 k triangles per level for a 3.5 m balcony (budget in docs/plans/exteriors_slice.md §4).
 */
import type { Kit } from './kit';

export function fireEscape(k: Kit, cx: number, width: number, levels: number[], groundFloorH: number, simpleAll = false) {
  const D = 1.05, s0 = cx - width / 2, s1 = cx + width / 2, railH = 0.92, bal = 0.14;
  const t = 0.022; // baluster section
  k.grime = 0.85;
  levels.forEach((y0, i) => {
    const simple = simpleAll || i >= 2; // grating slats and every baluster on the two platforms over the sidewalk only
    const y = y0 + 0.08; // platform just below the sills
    // frame: angle iron around the edge, flat-bar grating as thin slats front-to-back
    k.box('iron', s0, s1, y - 0.07, y, D - 0.05, D, []);
    k.box('iron', s0, s1, y - 0.07, y, 0.02, 0.07, []);
    k.box('iron', s0, s0 + 0.05, y - 0.07, y, 0.02, D, []);
    k.box('iron', s1 - 0.05, s1, y - 0.07, y, 0.02, D, []);
    if (!simple) for (let s = s0 + 0.08; s < s1 - 0.06; s += 0.065) k.box('iron', s, s + 0.012, y - 0.04, y, 0.07, D - 0.05, ['back', 'bottom']);
    // brackets: diagonal struts from the wall below to the platform's front edge
    for (const s of [s0 + 0.15, s1 - 0.15]) k.bar('iron', [s, y - 0.75, 0.0], [s, y - 0.06, D - 0.1], 0.04);
    // railing: posts, top and mid rails on the three open sides
    const rail = (a: [number, number], b: [number, number]) => {
      k.bar('iron', [a[0], y + railH, a[1]], [b[0], y + railH, b[1]], 0.035);
      k.bar('iron', [a[0], y + 0.15, a[1]], [b[0], y + 0.15, b[1]], 0.025);
      const L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.round(L / bal));
      for (let j = 0; j <= n; j += simple ? Math.max(1, n) : 1) { const u = j / n; const p: [number, number] = [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u]; k.bar('iron', [p[0], y, p[1]], [p[0], y + railH, p[1]], j === 0 || j === n ? 0.045 : t); }
    };
    rail([s0, D], [s1, D]); rail([s0, 0.05], [s0, D]); rail([s1, D], [s1, 0.05]);
    // stair up to the next platform, alternating direction, through a hatch near one end
    const next = levels[i + 1];
    if (next !== undefined) {
      const dir = i % 2 === 0 ? 1 : -1, yA = y, yB = next + 0.08;
      const sA = dir > 0 ? s0 + 0.35 : s1 - 0.35, sB = dir > 0 ? s1 - 0.7 : s0 + 0.7;
      const dIn = 0.18, dOut = 0.62;
      k.bar('iron', [sA, yA, dIn], [sB, yB, dIn], 0.05);
      k.bar('iron', [sA, yA, dOut], [sB, yB, dOut], 0.05);
      const steps = Math.max(6, Math.round((yB - yA) / 0.22));
      for (let j = 1; j < steps; j += simple ? 2 : 1) {
        const u = j / steps, s = sA + (sB - sA) * u, yy = yA + (yB - yA) * u;
        k.box('iron', Math.min(s, s + 0.16 * dir), Math.max(s, s + 0.16 * dir), yy - 0.02, yy, dIn, dOut, []);
      }
      // stair handrail
      k.bar('iron', [sA, yA + 0.85, dOut + 0.03], [sB, yB + 0.85, dOut + 0.03], 0.03);
    }
  });
  // drop ladder from the lowest platform, its foot ~2.4 m over the sidewalk (counterweight bar on top)
  if (levels.length) {
    const y = levels[0] + 0.08, foot = Math.min(2.6, groundFloorH - 1.2), ls = s1 - 0.75, d = D - 0.25;
    k.bar('iron', [ls, foot, d], [ls, y + 1.0, d], 0.04);
    k.bar('iron', [ls + 0.42, foot, d], [ls + 0.42, y + 1.0, d], 0.04);
    for (let yy = foot + 0.15; yy < y + 0.95; yy += 0.3) k.bar('iron', [ls, yy, d], [ls + 0.42, yy, d], 0.025);
    k.box('iron', ls - 0.05, ls + 0.47, y + 1.0, y + 1.12, d - 0.05, d + 0.05, []);
  }
  k.grime = 1;
}

/** The same escape as a far shadow sees it, about forty triangles a level: the platform as four slats, the rails and a few balusters, the stair as
 *  its stringers and every third tread. Two-sided quads (the casters are). */
export function fireEscapeShadow(k: Kit, cx: number, width: number, levels: number[]) {
  const D = 1.05, s0 = cx - width / 2, s1 = cx + width / 2, H = 0.92;
  const flat = (a: number, b: number, y: number, d0: number, d1: number) => k.poly('shadowiron', [[a, y, d1], [b, y, d1], [b, y, d0], [a, y, d0]], [0, 1, 0]);
  levels.forEach((y0, i) => {
    const y = y0 + 0.08; for (let j = 0; j < 4; j++) flat(s0, s1, y, 0.06 + j * 0.26, 0.06 + j * 0.26 + 0.13);
    k.wall('shadowiron', s0, s1, y + H - 0.03, y + H + 0.03, D); k.wall('shadowiron', s0, s1, y - 0.07, y + 0.03, D);
    for (let j = 0; j <= 5; j++) { const s = s0 + ((s1 - s0 - 0.04) * j) / 5; k.wall('shadowiron', s, s + 0.04, y, y + H, D); }
    for (const s of [s0, s1]) k.poly('shadowiron', [[s, y + H - 0.03, 0], [s, y + H - 0.03, D], [s, y + H + 0.03, D], [s, y + H + 0.03, 0]], [1, 0, 0]);
    const next = levels[i + 1]; if (next === undefined) return;
    const dir = i % 2 === 0 ? 1 : -1, yB = next + 0.08, sA = dir > 0 ? s0 + 0.35 : s1 - 0.35, sB = dir > 0 ? s1 - 0.7 : s0 + 0.7;
    for (const d of [0.18, 0.62]) k.poly('shadowiron', [[sA, y - 0.05, d], [sB, yB - 0.05, d], [sB, yB + 0.05, d], [sA, y + 0.05, d]], [0, 0, 1]);
    for (let j = 1; j < 6; j++) { const u = j / 6, s = sA + (sB - sA) * u; flat(s - 0.13, s + 0.13, y + (yB - y) * u, 0.18, 0.62); }
  });
}
