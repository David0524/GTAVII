/** Does the built shape read as an adult? Measured on the body as built (positions, not parameters), for random street people.
 *    npx tsx tools/characters/adult-shape.ts [--n 500]
 *  heads   stature over head height (crown to chin). Adults 7 to 8; ten-year-olds about 6.5
 *  wide    face width at the cheekbones over face height (eye line to chin), both on the front of the head
 *  eyeline height of the eyes in the head, chin 0, crown 1. Adults about the middle; a child's sit lower
 *  eyes    the distance between the eyes over the face width (big or wide-set eyes on a small face read young)
 *  chin    mouth to chin over eye line to chin: a small chin reads young (the mouth is one fixed vertex of the mesh: the landmark finder
 *          takes the lips for the nose tip on about 1 in 70 men with small noses, and puts the mouth too low) */
import fs from 'node:fs';
import { BodyModel, type BodyDesc } from '../../src/characters/body/BodyModel';
import { computeFields, PART } from '../../src/characters/build/fields';
import { faceFrame } from '../../src/characters/build/face';
import { formatReady } from '../../src/characters/format';
import { DEFAULT_MACRO } from '../../src/characters/body/macro';
import { generateAppearance } from '../../src/characters/body/appearance';
await formatReady();
const b = fs.readFileSync(new URL('../../public/characters/body.bin', import.meta.url)), model = new BodyModel(b.buffer.slice(b.byteOffset, b.byteOffset + b.length) as ArrayBuffer);
export interface AdultShape { heads: number; wide: number; eyeline: number; eyes: number; chin: number }
let mouthV = -1;
/** the midline vertex at the lip seam, found once on the plain adult body */
function mouthId(): number {
  if (mouthV >= 0) return mouthV;
  const sh = model.evaluate({ macro: { ...DEFAULT_MACRO, age: 40 }, stature: 1.7 } as BodyDesc), F = computeFields(model, sh), f = faceFrame(sh, F), P = sh.pos; let best = Infinity;
  for (let k = 0; k < F.n; k++) { if (F.part[k] !== PART.head || Math.abs(P[k * 3] - f.mouth[0]) > 0.004) continue; const d = Math.hypot(P[k * 3 + 1] - f.mouth[1], P[k * 3 + 2] - f.mouth[2]); if (d < best) { best = d; mouthV = k; } }
  return mouthV;
}
/** adult ranges [least, most]: heads by anthropometry (7 to 8 usual, 6.7 the small end; children under about 12 fall below it); the face
 *  measures by the spread of people drawn at 36 to 59, on this mesh */
export const LIMITS = { heads: [6.7, 9], wide: [1.1, 1.68], eyeline: [0.45, 0.56], eyes: [0.29, 0.4], chin: [0.34, 0.53] } as const;
export function adultShape(desc: BodyDesc): AdultShape {
  const sh = model.evaluate(desc), F = computeFields(model, sh), f = faceFrame(sh, F), P = sh.pos, eyeY = (f.eyeL[1] + f.eyeR[1]) / 2, eyeZ = (f.eyeL[2] + f.eyeR[2]) / 2;
  let top = -9, chin = 9, w = 0; const cx = (f.eyeL[0] + f.eyeR[0]) / 2;
  for (let k = 0; k < F.n; k++) { if (F.part[k] !== PART.head) continue; const x = P[k * 3] - cx, y = P[k * 3 + 1], z = P[k * 3 + 2]; top = Math.max(top, y);
    if (Math.abs(x) < 0.012 && z > eyeZ - 0.01) chin = Math.min(chin, y); // the underside of the chin, on the midline
    if (z > eyeZ - 0.045 && y < eyeY && y > eyeY - f.eyeDist) w = Math.max(w, Math.abs(x)); }
  return { heads: sh.height / (top - chin), wide: (2 * w) / (eyeY - chin), eyeline: (eyeY - chin) / (top - chin), eyes: f.eyeDist / (2 * w), chin: (P[mouthId() * 3 + 1] - chin) / (eyeY - chin) };
}
export const streetShape = (seed: number) => { const a = generateAppearance(seed); return { a, s: adultShape({ ...a.body, stature: a.stature } as BodyDesc) }; };
if (process.argv[1]?.endsWith('adult-shape.ts')) {
  const i = process.argv.indexOf('--n'), n = i > 0 ? +process.argv[i + 1] : 500, R = Array.from({ length: n }, (_, k) => streetShape(((k + 1) * 2654435761) >>> 0));
  for (const [name, set] of [['25-35', R.filter((r) => r.a.age < 36)], ['36-59', R.filter((r) => r.a.age >= 36 && r.a.age < 60)], ['60+', R.filter((r) => r.a.age >= 60)]] as const) for (const k of ['heads', 'wide', 'eyeline', 'eyes', 'chin'] as const) {
    const v = set.map((r) => r.s[k]).sort((x, y) => x - y); console.log(name, k.padEnd(8), `n ${v.length} min ${v[0].toFixed(3)} 1% ${v[Math.floor(v.length * 0.01)].toFixed(3)} median ${v[v.length >> 1].toFixed(3)} 99% ${v[Math.floor(v.length * 0.99)].toFixed(3)} max ${v[v.length - 1].toFixed(3)}`); }
  // the positive control: the same people with the features that read young at the ends of their ranges
  for (let s = 1; s <= 6; s++) { const { a, s: now } = streetShape(s * 7919), y = adultShape({ ...a.body, stature: Math.min(a.stature, 1.5), locals: { ...a.body.locals, 'head/head-round': 1, 'head/head-fat-incr': 1, 'eyes/lr-eye-scale-incr': 1, 'eyes/lr-eye-trans-up': -1, 'chin/chin-height-incr': -1, 'chin/chin-prominent-incr': -1, 'chin/chin-jaw-drop-incr': -1, 'head/head-scale-horiz-incr': 1, 'forehead/forehead-scale-vert-incr': 1 } } as BodyDesc);
    console.log('control', s, ...(Object.keys(now) as (keyof AdultShape)[]).map((k) => `${k} ${now[k].toFixed(3)} -> ${y[k].toFixed(3)}`)); }
}
