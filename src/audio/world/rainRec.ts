/**
 * Recorded rain by surface (CC0 loops, see docs/licenses/ASSETS.md), blended with the rain synthesis's own surfaces:
 * where a surface's recording is resident it takes RAIN_SHARE of that surface's power and the synthesis keeps the rest
 * (the synthesis stays the fallback: no recording, everything as before). Each recording is level-matched to its
 * synthesized surface at the same weight and intensity (RAIN_K, measured: tools/audio/realism-check.ts H); a loop has
 * one density, so its level follows the synthesis's measured slope with intensity (RAIN_P).
 */
export const RAIN_SURFACES = ['pavement', 'puddle', 'metal', 'canvas'] as const;
export const RAIN_SHARE = 0.5;
/** Gain at weight 1 and rain 0.7 (realism-check H: recording vs synthesis, each alone, at rain 0.3 / 0.7 / 1.0). */
export const RAIN_K: Record<string, number> = { pavement: 0.092, puddle: 0.133, metal: 0.299, canvas: 0.27, roof: 1.48 };
/** Level slope: gain ~ (rain / 0.7)^P, from the synthesis's own rise from rain 0.3 to 1.0 (13.2, 9.7, 6.3, 9.4 dB). */
export const RAIN_P: Record<string, number> = { pavement: 1.26, puddle: 0.93, metal: 0.6, canvas: 0.9, roof: 1 };
/** Rain on the player's own coat and shoulders (no umbrella, outdoors), relative to full rain: about 10 dB under the rain bed. */
export const CLOTH_K = 0.15;
/** Gain of surface `s`'s recorded loop at synth weight `w` and intensity `rain` (share: 1 = the recording alone, tests). */
export const recRainGain = (s: string, w: number, rain: number, share = RAIN_SHARE) => (RAIN_K[s] ?? 1) * w * Math.sqrt(share) * (Math.max(0, rain) / 0.7) ** (RAIN_P[s] ?? 1);
/** Heavy rain hushes the street: slower traffic, wet air and the wash over it. 1 up to steady rain, -3 dB in a downpour. */
export const rainHush = (rain: number) => 1 - 0.3 * Math.max(0, Math.min(1, (rain - 0.4) / 0.6));
