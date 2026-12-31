/**
 * What a face does, in ICT-FaceKit's own shapes (public/characters/rb/face_shapes.bin, tools/faces/build-shapes.ts).
 * Speech: the 15 visemes of docs/CUTSCENE_PERFORMANCE.md. Expressions: that contract's names. `_` at the end = both sides.
 * Weights are for ordinary talk, not for shouting: an open vowel drops the jaw about 13 mm.
 */
export type Mix = Record<string, number>;
export const VISEME_MIX: Record<string, Mix> = {
  sil: {},
  PP: { mouthPress_: 0.45, mouthRollLower: 0.28, mouthRollUpper: 0.2, jawOpen: 0.01 },
  FF: { mouthRollLower: 0.42, mouthUpperUp_: 0.22, mouthShrugLower: 0.12, jawOpen: 0.05 },
  TH: { jawOpen: 0.12, mouthLowerDown_: 0.28, mouthUpperUp_: 0.16 },
  DD: { jawOpen: 0.1, mouthLowerDown_: 0.3, mouthUpperUp_: 0.16, mouthStretch_: 0.08 },
  kk: { jawOpen: 0.16, mouthLowerDown_: 0.22, mouthUpperUp_: 0.12 },
  CH: { mouthFunnel: 0.42, mouthPucker: 0.12, jawOpen: 0.07, mouthLowerDown_: 0.1 },
  SS: { jawOpen: 0.035, mouthStretch_: 0.2, mouthLowerDown_: 0.32, mouthUpperUp_: 0.14, mouthSmile_: 0.08 },
  nn: { jawOpen: 0.09, mouthLowerDown_: 0.2, mouthUpperUp_: 0.08 },
  RR: { mouthFunnel: 0.24, mouthPucker: 0.2, jawOpen: 0.11 },
  aa: { jawOpen: 0.38, mouthLowerDown_: 0.22, mouthUpperUp_: 0.14 },
  E: { jawOpen: 0.22, mouthStretch_: 0.2, mouthSmile_: 0.12, mouthLowerDown_: 0.24, mouthUpperUp_: 0.12 },
  I: { jawOpen: 0.12, mouthStretch_: 0.24, mouthSmile_: 0.2, mouthLowerDown_: 0.24, mouthUpperUp_: 0.08 },
  O: { jawOpen: 0.26, mouthFunnel: 0.4, mouthPucker: 0.18 },
  U: { jawOpen: 0.1, mouthPucker: 0.55, mouthFunnel: 0.25 },
};
export const EXPR_MIX: Record<string, Mix> = {
  smile: { mouthSmile_: 0.7, cheekSquint_: 0.35, cheekRaiser_: 0.25, eyeSquint_: 0.2, mouthDimple_: 0.15 },
  smirk: { mouthSmile_L: 0.6, mouthDimple_L: 0.35, cheekSquint_L: 0.25, eyeSquint_L: 0.15, browOuterUp_R: 0.2 },
  frown: { mouthFrown_: 0.65, mouthShrugLower: 0.25, browDown_: 0.3 },
  brow_raise: { browInnerUp_: 0.75, browOuterUp_: 0.6, eyeWide_: 0.2 },
  brow_furrow: { browDown_: 0.85, eyeSquint_: 0.2 },
  squint: { eyeSquint_: 0.8, cheekSquint_: 0.35, browDown_: 0.2 },
  eyes_wide: { eyeWide_: 0.85, browInnerUp_: 0.3, browOuterUp_: 0.25 },
  sneer: { noseSneer_: 0.65, mouthUpperUp_: 0.35, browDown_: 0.25 },
  jaw_clench: { mouthPress_: 0.45, mouthClose: 0.02, mouthShrugLower: 0.2, browDown_: 0.12 },
  lip_press: { mouthPress_: 0.7, mouthRollLower: 0.3, mouthRollUpper: 0.25 },
  pout: { mouthShrugLower: 0.6, mouthPucker: 0.3, mouthFrown_: 0.2 },
  cheek_puff: { cheekPuff_: 0.7, mouthPress_: 0.3 },
  disgust: { noseSneer_: 0.6, mouthUpperUp_: 0.35, mouthFrown_: 0.3, browDown_: 0.4, eyeSquint_: 0.3 },
  fear: { eyeWide_: 0.7, browInnerUp_: 0.7, browDown_: 0.2, mouthStretch_: 0.4, jawOpen: 0.08 },
  sad: { browInnerUp_: 0.65, mouthFrown_: 0.45, eyeLookDown_: 0.12, mouthShrugLower: 0.2 },
  breath: { jawOpen: 0.07, noseSneer_: 0.1, mouthShrugUpper: 0.05, browInnerUp_: 0.12 },
  blink_l: { eyeBlink_L: 1 }, blink_r: { eyeBlink_R: 1 },
};
export const EXPRESSIONS = Object.keys(EXPR_MIX);
/** adds a mix at a weight; `gain` tells the sides apart (no face moves evenly) */
export function addMix(out: Mix, m: Mix, w: number, gain: [number, number] = [1, 1]) {
  for (const k in m) {
    if (k.endsWith('_')) { out[`${k}L`] = (out[`${k}L`] ?? 0) + m[k] * w * gain[0]; out[`${k}R`] = (out[`${k}R`] ?? 0) + m[k] * w * gain[1]; }
    else out[k] = (out[k] ?? 0) + m[k] * w * (k.endsWith('_L') ? gain[0] : k.endsWith('_R') ? gain[1] : 1);
  }
}
