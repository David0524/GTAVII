import type { BuildingSpec } from './exteriors/facade';
import { heightAt } from '../shared/terrain';

const SIDEWALK_H = 0.15; // meshBuilder's kerb height
/** The ground under a hero: the mean terrain height over its footprint corners (meshBuilder seats a shell's roof on
 *  the same mean), plus the kerb. Shared by the hero worker (the build) and the main thread (sign slots). */
export function heroBaseY(spec: BuildingSpec): number {
  const pts: [number, number][] = spec.seat ? [...spec.seat] : spec.roof ? [...spec.roof] : spec.faces.flatMap((f) => [f.a, f.b]);
  return pts.reduce((a, p) => a + heightAt(p[0], p[1]), 0) / Math.max(1, pts.length) + SIDEWALK_H;
}
