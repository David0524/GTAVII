/**
 * What the face is doing now: speech, expression, blinks, small eye movements, breath. Fed by a cutscene frame (setFace) or left
 * to itself. Everything passes through short time constants (lips ~45 ms, jaw ~60 ms, brows ~120 ms), so speech runs together.
 */
import * as THREE from 'three/webgpu';
import type { Rest } from './rest';
import { addMix, EXPR_MIX, VISEME_MIX, type Mix } from './shapes';
export interface FaceInput { visemes?: Record<string, number>; expr?: Record<string, number>; blinks?: boolean; /** shapes by their own names, on top (chewing: the jaw goes behind closed lips) */ mix?: Record<string, number> }
const slow = /^brow|^cheek|^eyeSquint|^eyeWide|^nose/, jaw = /^jaw/, _q = new THREE.Quaternion(), _e = new THREE.Euler();
export class FaceActor {
  private now: Mix = {}; private t = 0; private blinkAt: number; private blinkT = -1; private blinkDeep = 1; private dartAt = 0; private dart = [0, 0]; private dartTo = [0, 0];
  private talk = 0; private stress = 0; private lift = 0; private gain: [number, number]; private rnd: () => number; private pitch = 0;
  input: FaceInput = {};
  constructor(seed: number, private rest: Rest = { mix: {} }) {
    let s = (seed ^ 0x9e3779b9) >>> 0; this.rnd = () => { s = (Math.imul(s ^ (s >>> 15), 0x2c1b3c6d) + 0x297a2d39) >>> 0; s ^= s >>> 12; return (s >>> 0) / 4294967296; };
    const a = (this.rnd() - 0.5) * 0.24; this.gain = [1 + a, 1 - a]; this.blinkAt = 0.6 + this.rnd() * 3;
  }
  /** after the body's look-at: turns the eyes a little, and returns the weights for FaceRig.set */
  update(dt: number, eyes: THREE.Bone[]): Mix {
    const { visemes = {}, expr = {}, blinks = true } = this.input, want: Mix = {}; this.t += dt; const ease = (x: number, to: number, tau: number) => x + (to - x) * (1 - Math.exp(-dt / tau));
    let open = 0; for (const v in visemes) { const m = VISEME_MIX[v]; if (!m) continue; addMix(want, m, visemes[v], this.gain); if (/^(aa|E|O)$/.test(v)) open += visemes[v]; }
    for (const e in expr) if (EXPR_MIX[e]) addMix(want, EXPR_MIX[e], expr[e], this.gain);
    if (this.input.mix) addMix(want, this.input.mix, 1, this.gain);
    // the person's own face under it all; a played expression takes over from it, and the lips need some of it back to speak
    let played = 0; for (const e in expr) if (!/^blink/.test(e)) played = Math.max(played, expr[e]); addMix(want, this.rest.mix, (1 - 0.7 * Math.min(1, played)) * (1 - 0.35 * this.talk), this.gain);
    const speaking = Object.values(visemes).some((x) => x > 0.05); this.talk = ease(this.talk, speaking ? 1 : 0, speaking ? 0.12 : 0.5);
    // the brows lift on some open vowels, not on all of them; the cheeks and the nose go a little with the lips
    if (open > 0.6 && this.stress < 0.05) { this.stress = 1; this.lift = this.rnd() < 0.35 ? 0.15 + this.rnd() * 0.3 : 0; } if (open < 0.1) this.stress = ease(this.stress, 0, 0.15); this.lift = ease(this.lift, 0, 0.45);
    addMix(want, { browInnerUp_: 0.6, browOuterUp_: 0.45 }, this.lift + this.talk * 0.05 * (1 + Math.sin(this.t * 1.7)), this.gain); addMix(want, { cheekRaiser_: 0.12, noseSneer_: 0.05 }, this.talk * (0.4 + open * 0.6));
    // at rest a face is never dead still: a breath through the nose, the lips just apart now and then
    const br = 0.5 + 0.5 * Math.sin(this.t * 1.55); addMix(want, { noseSneer_: 0.03, mouthShrugLower: 0.03, browInnerUp_: 0.025 }, br);
    // lips that must meet (p, b, m, f, v) get there quicker than a vowel opens, or a short one never closes the mouth
    const shut = Math.min(1, (visemes.PP ?? 0) + (visemes.FF ?? 0));
    for (const k of new Set([...Object.keys(this.now), ...Object.keys(want)])) { const x = ease(this.now[k] ?? 0, want[k] ?? 0, slow.test(k) ? 0.12 : (jaw.test(k) ? 0.05 : 0.04) * (1 - 0.6 * shut)); if (x < 0.001 && !want[k]) delete this.now[k]; else this.now[k] = x; }
    // small eye movements: from one eye of the other person to the other, or the mouth, every half second to two seconds
    if (this.t > this.dartAt) { this.dartAt = this.t + 0.45 + this.rnd() * 1.7; this.dartTo = [(this.rnd() - 0.5) * 0.05, (this.rnd() - 0.6) * 0.03]; }
    for (const i of [0, 1]) this.dart[i] = ease(this.dart[i], this.dartTo[i], 0.018);
    for (const e of eyes) { e.quaternion.multiply(_q.setFromEuler(_e.set(-this.dart[1], this.dart[0], 0))); e.updateMatrixWorld(true); }
    const out: Mix = { ...this.now };
    // the lids go with the eyes: down with a lowered gaze, up a little with a raised one
    const p = eyes.length ? _e.setFromQuaternion(eyes[0].quaternion, 'YXZ').x : 0; if (Math.abs(p - this.pitch) > 0.2 && blinks && this.blinkT < 0) this.blinkAt = Math.min(this.blinkAt, this.t); this.pitch = ease(this.pitch, p, 0.1);
    addMix(out, { eyeLookDown_: 1 }, Math.max(0, Math.min(1, p / 0.5))); addMix(out, { eyeLookUp_: 1 }, Math.max(0, Math.min(1.1, -p / 0.3))); // (the lid keeps its place over the iris: at a third less it stood across the pupil)
    // blinks: about every four seconds, quicker while talking; shut in 70 ms, open again in 170 ms, some only half
    if (this.blinkT < 0 && this.t > this.blinkAt) { this.blinkT = 0; this.blinkDeep = this.rnd() < 0.18 ? 0.55 : 1; }
    if (this.blinkT >= 0) { this.blinkT += dt; if (this.blinkT > 0.29) { this.blinkT = -1; this.blinkAt = this.t + (this.rnd() < 0.12 ? 0.25 : (1.4 + this.rnd() * (this.talk > 0.5 ? 3.2 : 5)) / (this.rest.blink ?? 1)); } }
    if (blinks && this.blinkT >= 0) { const u = this.blinkT, b = (u < 0.07 ? u / 0.07 : u < 0.11 ? 1 : Math.max(0, 1 - (u - 0.11) / 0.18) ** 1.4) * this.blinkDeep; for (const s of ['L', 'R'] as const) { const k = `eyeBlink_${s}`; out[k] = Math.max(out[k] ?? 0, b); out[`eyeLookDown_${s}`] = (out[`eyeLookDown_${s}`] ?? 0) * (1 - b); } }
    return out;
  }
}
