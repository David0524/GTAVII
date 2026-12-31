import { sMid, type ModelSpec } from './gen/spec';
import type { WearShape } from './gen/materials';
import { rimRatio } from './gen/body';

/**
 * Per-car shape data for the shared paint / glass / tyre shaders (all local space): arch lips,
 * rocker line, cargo box, door shut lines (side seams), windscreen base (wiper pivots) and the
 * tyre radii (sidewall lettering band).
 */
export function wearShape(g: { wheels: { z: number; y: number; r: number }[]; halfW: number; doors?: { z0: number; z1: number }[] }, spec: ModelSpec): WearShape {
  const arches: { z: number; y: number; r: number }[] = [];
  for (const w of g.wheels) if (!arches.some((a) => Math.abs(a.z - w.z) < 0.3)) arches.push({ z: w.z, y: w.y, r: w.r + 0.05 });
  const c = spec.cargo?.find((k) => k.kind === 'box' || k.kind === 'packer');
  const mid = sMid(spec);
  // step vans and the mail van are one tall body: treat the part behind the cab as the box
  const box = c ? { y0: c.y0, y1: c.y1, hw: c.hw, z0: c.s0 - mid, z1: c.s1 - mid }
    : spec.cls === 'stepvan' || spec.cls === 'mail' ? { y0: spec.sillY, y1: spec.gh.roofY, hw: spec.W / 2, z0: spec.gh.sA1 - mid + 0.4, z1: spec.L - mid }
      // a city bus is one long box too, but only below the windows: rain streaks down the painted flanks and dirty
      // corners. Up to the roof, the streaks and top-edge soot hung as a black fringe on the cream band (Madison Sq)
      : spec.cls === 'bus' ? { y0: spec.sillY, y1: spec.beltY + 0.3, hw: spec.W / 2, z0: -mid + 0.15, z1: spec.L - mid - 0.15 } : undefined;
  const seams: number[] = [];
  for (const d of g.doors ?? []) for (const z of [d.z0, d.z1]) if (!seams.some((s) => Math.abs(s - z) < 0.02)) seams.push(z);
  const glassFront = !!spec.trim.doors || ['sedan', 'police', 'coupe', 'compact', 'wagon', 'taxi'].includes(spec.cls);
  return {
    arches: arches.slice(0, 3), halfW: g.halfW, sillY: spec.sillY, box,
    seams: seams.sort((a, b) => a - b).slice(0, 8), belt: spec.beltY, // front to back: handles sit ahead of every seam but the first
    cabin: { f0: spec.gh.sA0 - mid, f1: spec.gh.sA1 - mid, r1: spec.gh.sC1 - mid, r0: spec.gh.sC0 - mid, belt: spec.beltY, roof: spec.gh.roofY },
    screen: glassFront ? { y: spec.beltY, z: spec.gh.sA0 - mid, hw: spec.W / 2 - 0.12 } : undefined,
    fleet: ['sedan', 'police', 'coupe', 'compact', 'wagon', 'taxi'].includes(spec.cls) ? 0 : ['van', 'pickup', 'ambulance', 'fire', 'ladder'].includes(spec.cls) ? 0.5 : 1,
    wheel: { r: spec.wheelR, rim: spec.wheelR * rimRatio(spec.cls) },
  };
}
