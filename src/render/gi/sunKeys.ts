/** Sun directions for the bake's keyframes (pure: shared by tools/gi and the runtime's tests). */
import { TRUE_NORTH } from '../../shared/geo';
import { sunPosition } from '../../world/Clock';

export const GI_DATE = '1974-06-21';
/** clock minutes: sunrise + 20 min, 09:00, 12:00, 15:00, 18:00, sunset − 20 min (the 21 June path; design note) */
export const GI_SUN_KEYS = [345, 540, 720, 900, 1080, 1211];
/** unit vector toward the sun, world space (Atmosphere.compassToWorld without three) */
export function sunVector(date: string, minutes: number): [number, number, number] {
  const { azimuth, elevation } = sunPosition(date, minutes), a = (azimuth * Math.PI) / 180, e = (elevation * Math.PI) / 180;
  const [nx, nz] = TRUE_NORTH, ex = -nz, ez = nx, h = Math.cos(e);
  return [(Math.cos(a) * nx + Math.sin(a) * ex) * h, Math.sin(e), (Math.cos(a) * nz + Math.sin(a) * ez) * h];
}
