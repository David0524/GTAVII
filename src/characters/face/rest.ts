/**
 * How each person's face rests when nothing plays on it, from the sheet's own words (content/cast: appearance.face). ICT's neutral has the
 * mouth's corners a little down, so everybody frowned the same frown. Weights of the shared shapes; blink: how often against the average.
 */
import type { Mix } from './shapes';
export interface Rest { mix: Mix; blink?: number }
const AT_EASE: Mix = { mouthSmile_: 0.1, browInnerUp_: 0.05 };
const R: Record<string, Rest> = {
  teddy_arce: { mix: { eyeBlink_: 0.14, browDown_: 0.12, browInnerUp_: 0.12, mouthSmile_L: 0.09, mouthPress_: 0.06 } }, // tired eyes with deep lids
  nick_varelas: { mix: { cheekRaiser_: 0.1, eyeSquint_: 0.05, eyeSquint_L: 0.1, eyeBlink_: -0.09, eyeWide_: 0.42, eyeWide_L: -0.06, mouthSmile_: 0.08, mouthSmile_L: 0.12, mouthDimple_L: 0.14, mouthPress_R: 0.1, browDown_: 0.06, browDown_L: 0.1, browOuterUp_R: 0.16, jawOpen: 0.03, mouthLowerDown_: 0.05, mouthFrown_R: 0.09 } }, // laugh lines that go hard; the left side does the talking
  delphine_moore: { mix: { eyeSquint_: 0.06, mouthPress_: 0.07, mouthSmile_: 0.06, browOuterUp_R: 0.1 }, blink: 0.8 }, // watchful
  carl_mayhew: { mix: { mouthSmile_: 0.26, mouthSmile_L: 0.08, cheekSquint_: 0.16, cheekPuff_: 0.05, eyeSquint_: 0.12 }, blink: 1.3 }, // a quick wet smile
  howard_lisle: { mix: { mouthPress_: 0.22, mouthRollLower: 0.1, browOuterUp_: 0.05, mouthSmile_: 0.04 }, blink: 0.35 }, // eyes that don't blink much
  gordon_whitlock: { mix: { mouthSmile_: 0.24, mouthDimple_: 0.12, browInnerUp_: 0.12, eyeSquint_: 0.05 } }, // a banker's smile
  jung_ho_baek: { mix: { mouthSmile_: 0.08, eyeBlink_: 0.05 }, blink: 0.7 }, eleni_varelas: { mix: { mouthPress_: 0.12, mouthSmile_R: 0.07, eyeBlink_: 0.08 } }, // doesn't give much away
  odessa_pruitt: { mix: { mouthSmile_: 0.12, cheekRaiser_: 0.08, eyeSquint_: 0.1, browOuterUp_L: 0.12 } }, carmen_arce: { mix: { mouthSmile_: 0.22, cheekRaiser_: 0.15, eyeSquint_: 0.1 } },
  augie_lomax: { mix: { eyeSquint_: 0.24, browDown_: 0.16, jawLeft: 0.12, mouthPress_L: 0.18 } }, ruth_calloway: { mix: { browDown_: 0.1, eyeSquint_: 0.08, mouthSmile_: 0.08, mouthPress_: 0.06 } },
  ricky_vail: { mix: { browInnerUp_: 0.2, eyeWide_: 0.12, mouthStretch_: 0.07, jawOpen: 0.02 }, blink: 1.8 }, // darting eyes
  mi_sook_baek: { mix: { mouthPress_: 0.16, mouthShrugLower: 0.08, eyeSquint_: 0.12, mouthSmile_: 0.06 } }, // set for bargaining
  delroy_tate: { mix: { mouthSmile_: 0.2, eyeBlink_: 0.18, cheekRaiser_: 0.08 } }, nora_finch: { mix: { mouthRollLower: 0.2, browOuterUp_: 0.1, mouthSmile_L: 0.1, eyeWide_: 0.05 }, blink: 1.3 }, // chewed lower lip
  marcus_teague: { mix: { mouthPress_: 0.08, mouthSmile_: 0.07, eyeSquint_: 0.06 } }, claudette_bijou: { mix: { mouthSmile_: 0.07, browOuterUp_: 0.08 }, blink: 0.7 }, // a level gaze
  rita_haines: { mix: { mouthSmile_: 0.18, cheekRaiser_: 0.1, browOuterUp_: 0.1 } }, lonnie_gage: { mix: { eyeBlink_: 0.2, mouthSmile_R: 0.12, mouthPress_R: 0.12 }, blink: 0.6 }, // flat eyes
  stavros_kallis: { mix: { eyeBlink_: 0.2, mouthSmile_: 0.14, mouthPress_: 0.12 } }, anna_moretti: { mix: { mouthSmile_: 0.15, browOuterUp_: 0.12, eyeSquint_: 0.08 } }, mei_lin_chow: { mix: { mouthSmile_: 0.12, eyeBlink_: 0.06 } }, // a calm mouth
  sam_feld: { mix: { browInnerUp_: 0.28, mouthSmile_L: 0.1, mouthPress_R: 0.14, eyeBlink_: 0.07 } }, // sad clever eyes, a cigar in the corner
  marjorie_kell: { mix: { mouthPucker: 0.2, mouthPress_: 0.12, browOuterUp_: 0.16 } }, // pursed lips
  jimmy_brannock: { mix: { mouthSmile_L: 0.3, mouthDimple_L: 0.2, eyeSquint_: 0.12 } }, // a smirk that stays
  pat_kearney: { mix: { browDown_: 0.12, mouthPress_: 0.1, eyeSquint_: 0.08, mouthSmile_: 0.05 } }, gus_wilkie: { mix: { eyeBlink_: 0.16, eyeSquint_: 0.12, mouthSmile_: 0.05, jawForward: 0.06 } }, // small tired eyes
  bernard_ostrow: { mix: { mouthSmile_: 0.2, cheekRaiser_: 0.12, browInnerUp_: 0.2 } }, // kind eyes
  walter_hollis: { mix: { mouthSmile_: 0.2, cheekRaiser_: 0.16, eyeSquint_: 0.12 } }, walter_feeney: { mix: { mouthSmile_: 0.08, browInnerUp_: 0.14, mouthPress_: 0.05 }, blink: 0.7 }, // a patient mouth
  ignatz_hallisey: { mix: { eyeSquint_: 0.38, cheekSquint_: 0.18, mouthSmile_: 0.1, browDown_: 0.08 } }, otto_krause: { mix: { mouthPress_: 0.14, jawForward: 0.05, mouthSmile_: 0.04 } }, // squinting; a firm jaw
  ezekiel_barber: { mix: { mouthSmile_: 0.17, browInnerUp_: 0.14, cheekRaiser_: 0.08 } }, augustus_kitt: { mix: { eyeSquint_: 0.2, mouthSmile_R: 0.13, browDown_L: 0.1 } }, janos_tibor: { mix: { eyeSquint_: 0.3, browDown_: 0.08, mouthSmile_: 0.07 } },
  marty_fence: { mix: { eyeBlink_: 0.22, mouthPress_: 0.14, mouthSmile_: 0.05 } }, myrna_pelletier: { mix: { browOuterUp_: 0.22, mouthPress_: 0.1, eyeSquint_: 0.1 } }, lou_ferraro: { mix: { mouthSmile_: 0.14, eyeWide_: 0.1, browInnerUp_: 0.16 } }, // huge eyes, a gentle mouth
  pier17_detective: { mix: { eyeBlink_: 0.16, browDown_: 0.12, mouthSmile_L: 0.06 } }, harold_cho: { mix: { mouthSmile_: 0.34, cheekSquint_: 0.18, eyeSquint_: 0.1, mouthDimple_: 0.1 } }, albertine_cho: { mix: { mouthPress_: 0.13, eyeSquint_: 0.08 }, blink: 0.75 }, // rarely smiles but means it
};
/** ICT holds its eyes wide open: at rest the upper lid lies over the top of the iris (docs/refs/faces.md), the lower one a little up */
const LIDS: Mix = { eyeBlink_: 0.09, eyeSquint_: 0.04, mouthSmile_: 0.11 };
/** a person's own habit, further from the neutral than first written: at 1 m all 37 read as one closed mouth (oversight, 31 Dec); the lids' settings stay */
for (const q of Object.values(R)) for (const k in q.mix) if (/^(mouth|brow|cheek|jaw)/.test(k)) q.mix[k] = Math.min(0.5, q.mix[k] * 1.5);
for (const r of [...Object.values(R).map((q) => q.mix), AT_EASE]) for (const k in LIDS) r[k] = Math.min(0.42, (r[k] ?? 0) + LIDS[k]);
/** what a stranger's face does by itself: passers-by had none and stood at the scan's neutral, eyes held open (the look critic's "mask with blank eyes") */
const HABITS: Mix[] = [
  { mouthPress_: 0.2, browDown_: 0.12 }, { browDown_: 0.26, eyeSquint_: 0.14, mouthShrugLower: 0.1 }, { mouthSmile_: 0.12, cheekRaiser_: 0.1, eyeSquint_: 0.05 },
  { browInnerUp_: 0.24, mouthRollLower: 0.12 }, { browOuterUp_: 0.18, mouthPress_: 0.14 }, { mouthFrown_: 0.16, browDown_: 0.08, eyeBlink_: 0.07 },
  { jawOpen: 0.035, mouthLowerDown_: 0.05, eyeBlink_: 0.05 }, { mouthPucker: 0.14, browDown_: 0.1 }, { eyeSquint_: 0.24, cheekSquint_: 0.12, browDown_: 0.1 }, { eyeBlink_: 0.1, mouthShrugLower: 0.08, browInnerUp_: 0.08 },
];
/** the resting face of a passer-by, from the seed: one habit, and the two halves never the same */
export function restOfSeed(seed: number): Rest {
  let s = (seed ^ 0x51ed270b) >>> 0; const rnd = () => { s = (Math.imul(s ^ (s >>> 15), 0x2c1b3c6d) + 0x297a2d39) >>> 0; s ^= s >>> 12; return (s >>> 0) / 4294967296; }; rnd();
  const mix: Mix = {}, h = HABITS[Math.floor(rnd() * HABITS.length)], k = 0.75 + rnd() * 0.5, put = (n: string, x: number) => { mix[n] = Math.min(0.42, (mix[n] ?? 0) + x); };
  for (const n in h) put(n, h[n] * k); for (const n in LIDS) put(n, LIDS[n] * (0.8 + rnd() * 0.6));
  const S = () => (rnd() < 0.5 ? 'L' : 'R'); put(`browOuterUp_${S()}`, rnd() * 0.16); put(`browDown_${S()}`, rnd() * 0.12); put(`mouthSmile_${S()}`, 0.03 + rnd() * 0.09); put(`eyeBlink_${S()}`, 0.02 + rnd() * 0.05); put(`mouthPress_${S()}`, rnd() * 0.12); put(`cheekSquint_${S()}`, rnd() * 0.08);
  return { mix, blink: 0.7 + rnd() * 0.7 };
}
/** ?samerest: everyone at the bare neutral */
export function restOf(hero: string | undefined): Rest { return typeof location !== 'undefined' && location.search.includes('samerest') ? { mix: {} } : R[(hero ?? '').replace(/^char\./, '')] ?? { mix: AT_EASE }; }
