/** Sun directions for the bake's keyframes (pure: shared by tools/gi and the runtime's tests). */
import { TRUE_NORTH } from '../../shared/geo';
import { sunPosition } from '../../world/Clock';

export const GI_DATE = '1974-06-21';
/** clock minutes: sunrise + 20 min, every hour from 07:00 to 19:00, sunset − 20 min (the 21 June path). Until 2026-12-30 there were six, three hours apart: between them the
 *  sunlit patches of road lay in the wrong place, and a person beside one had up to half too much or too little light from below. A file says which it has */
export const GI_SUN_KEYS = [345, 420, 480, 540, 600, 660, 720, 780, 840, 900, 960, 1020, 1080, 1140, 1211];
/** unit vector toward the sun, world space (Atmosphere.compassToWorld without three) */
export function sunVector(date: string, minutes: number): [number, number, number] {
  const { azimuth, elevation } = sunPosition(date, minutes), a = (azimuth * Math.PI) / 180, e = (elevation * Math.PI) / 180;
  const [nx, nz] = TRUE_NORTH, ex = -nz, ez = nx, h = Math.cos(e);
  return [(Math.cos(a) * nx + Math.sin(a) * ex) * h, Math.sin(e), (Math.cos(a) * nz + Math.sin(a) * ez) * h];
}
