/**
 * The look as one switch. 'hdr' is where the game goes (the user, 23 and 24 Dec: neutral, "not today's best camera, real life"):
 * what an eye sees, with no camera in between. 'film' is the 1974 stock the game shipped with, later for photo mode and
 * comparison (?look=film). Against 'film', 'hdr':
 *   - has no split tone, rose mids, lifted warm black, cream roll-off, grain, vignette or red halation, and doesn't compute
 *     them (PostFX builds its graph without). Bloom stays, small, for lamps and the sun's glints. There is no lens flare,
 *     depth of field, fringing or motion blur in either;
 *   - AgX with a little contrast and saturation ('hdr') or Khronos Neutral ('hdr-neutral') instead of ACES, which shifts hue
 *     and clips yellow in bright skies;
 *   - daylight: the sun half as strong again, the noon exposure 1.8 times as wide, deep shade lifted before the tone curve;
 *   - neutral haze, sky fill and street bounce (hue only, luminance kept); the sky fades into the haze at the horizon;
 *   - no colours pushed the other way so they would survive the grade: sky chroma x1.3, mercury lamps pre-cooled.
 * Lamp power is the same in both. The cutscenes' own grades (UI's film controls) still apply on top.
 */
import * as THREE from 'three/webgpu';
import type { Atmosphere } from '../world/Atmosphere';
import { MERCURY_RGB } from './lampLight';
import { postUniforms, type PostFX } from './PostFX';

const P = postUniforms;
const FILM = { grade: P.gradeAmount.value, bloom: P.bloomStrength.value, vignette: P.vignette.value, halation: P.halation.value, grain: P.grain.value };
const NEUTRAL = { grade: 0, bloom: 0.05 /* what the eye itself scatters round neon and lamps: more lays a veil over the whole front (look critic, 24 Dec) */, vignette: 0, halation: 0, grain: 0 };
const MERCURY_FILM = MERCURY_RGB.clone();
const MERCURY_TRUE = new THREE.Color(0.73, 0.87, 0.83); // coated mercury vapour, same luminance as the pre-cooled one (0.66, 0.9, 0.84 painted faces green)
const LOOKS = {
  film: { post: FILM, tone: THREE.ACESFilmicToneMapping, punch: null },
  hdr: { post: NEUTRAL, tone: THREE.AgXToneMapping, punch: { pow: 1.1, sat: 1.25 } },
  'hdr-neutral': { post: NEUTRAL, tone: THREE.NeutralToneMapping, punch: null },
} as const;
export type LookName = keyof typeof LOOKS;
/** 'hdr' once the look critic has picked its numbers with the baked light in (oversight, 24 Dec) */
export const DEFAULT_LOOK: LookName = 'film';
export const isLook = (n: string | null): n is LookName => !!n && Object.hasOwn(LOOKS, n);

export function applyLook(name: LookName, postfx: PostFX, atmosphere: Atmosphere) {
  const l = LOOKS[name], film = name === 'film';
  const q = new URLSearchParams(typeof location === 'undefined' ? '' : location.search), num = (k: string, d: number) => (q.has(k) && Number.isFinite(Number(q.get(k))) ? Number(q.get(k)) : d);
  // for boards: ?contrast=1..1.2 (the curve after AgX), ?lift=0..2 (deep shade), ?sun=1..2, ?noon=1..2 (daytime exposure)
  postfx.setBase(l.post, l.tone, l.punch ? { ...l.punch, pow: num('contrast', l.punch.pow) } : null, film ? 0 : num('lift', 1));
  atmosphere.sunK = num('sun', 1.5); atmosphere.noonEv = num('noon', 1.8);
  atmosphere.neutralFill = !film;
  if (atmosphere.hdri) { atmosphere.hdri.saturation.value = film ? 1.3 : 1; atmosphere.hdri.hazeK.value = film ? 0 : 1; }
  MERCURY_RGB.copy(film ? MERCURY_FILM : MERCURY_TRUE);
}
