/**
 * The look as one switch (HDR audit, 2026-12-23). 'hdr' is the default since 2026-12-25, but for Low (lookName.ts); 'film', the 1974
 * look the game shipped with, is there with ?look=film. 'hdr' takes out everything that imitates film stock or pre-compensates for it:
 *   - PostFX grade (split tone, rose mids, lifted warm black, cream roll-off), grain, vignette, red halation;
 *   - ACES filmic, which shifts hue and clips yellow in bright skies -> AgX with a little contrast and saturation ('hdr') or Khronos Neutral ('hdr-neutral');
 *   - the warm haze, sky fill and street bounce (hue only, luminance kept);
 *   - the sky fades into the haze at the horizon (film keeps the hard edge it shipped with);
 *   - colours pushed the other way so they would survive the grade: sky chroma ×1.3, mercury lamps pre-cooled.
 * Sun, noon exposure and eye adaptation: applyLook below. Lamp power is not changed here. The cutscenes keep their exposure in it, not their color
 * tints (PostFX.applyFilm). Not covered: the lens colour baked into the street-lamp glare sprites.
 */
import * as THREE from 'three/webgpu';
import type { Atmosphere } from '../world/Atmosphere';
import { MERCURY_RGB } from './lampLight';
import { postUniforms, type PostFX } from './PostFX';
import type { LookName } from './lookName';
export { isLook, type LookName } from './lookName';

const P = postUniforms;
const FILM = { grade: P.gradeAmount.value, bloom: P.bloomStrength.value, vignette: P.vignette.value, halation: P.halation.value, grain: P.grain.value };
const NEUTRAL = { grade: 0, bloom: 0.05 /* what the eye itself scatters round neon and lamps: more lays a veil over the whole front, none looks painted (docs/look/bloom.jpg) */, vignette: 0, halation: 0, grain: 0 };
const MERCURY_FILM = MERCURY_RGB.clone();
const MERCURY_TRUE = new THREE.Color(0.75, 0.88, 0.82); // coated mercury vapour as an eye half adapted to it sees it, same luminance as the pre-cooled one (0.66, 0.9, 0.84 left the asphalt green)
const LOOKS = {
  film: { post: FILM, tone: THREE.ACESFilmicToneMapping, punch: null },
  hdr: { post: NEUTRAL, tone: THREE.AgXToneMapping, punch: { pow: 1.2, sat: 1.25 } },
  'hdr-neutral': { post: NEUTRAL, tone: THREE.NeutralToneMapping, punch: null },
} as const satisfies Record<LookName, unknown>;
/** the light the HDR look is seen in: the levels the baked light was tuned for, with noon opened x1.8 at high sun only
 *  (Atmosphere.noonOpen; oversight 2026-12-24, docs/look/CRITIQUE.md). The film look keeps the shipped ones. ?sun= and ?adapt= still win. */
const Q = new URLSearchParams(typeof location !== 'undefined' ? location.search : '');
export const lookLevels = { adapt: false };

export function applyLook(name: LookName, postfx: PostFX, atmosphere: Atmosphere) {
  const l = LOOKS[name], film = name === 'film';
  postfx.setBase(l.post, l.tone, l.punch);
  atmosphere.neutralFill = !film;
  if (!Q.has('sun')) atmosphere.sunK = film ? 1 : 1.5;
  atmosphere.noonOpen = film || Q.get('daylook') === '0' ? 1 : 1.8; lookLevels.adapt = !film;
  if (atmosphere.hdri) { atmosphere.hdri.saturation.value = film ? 1.3 : 1; atmosphere.hdri.hazeK.value = film ? 0 : 1; }
  MERCURY_RGB.copy(film ? MERCURY_FILM : MERCURY_TRUE);
}
