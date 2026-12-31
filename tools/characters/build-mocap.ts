/**
 * Motion-capture walks for our rig: picks loopable strides out of long takes, cleans the feet, writes public/characters/moves.bin.
 *   npx tsx tools/characters/build-mocap.ts --src <folder with the 100STYLE .bvh files> --accad <folder with the ACCAD .bvh files> --rocketbox <folder with the .glb clips> [--only name,name] [--dry]
 * Source: 100STYLE (Mason, Starke and Komura 2022), CC BY 4.0; see docs/refs/movement.md.
 */
import fs from 'node:fs';
import path from 'node:path';
import * as THREE from 'three';
import { JOINTS, JOINT_INDEX as JI, NUM_JOINTS } from '../../src/characters/rig.ts';
import { readContainer, formatReady, writeContainer, type BlobFilter } from '../../src/characters/format.ts';
import { parseBvh } from './lib/bvh.ts';
import { perform, type Choreo } from './lib/choreo.ts';
import { KEYED } from './moves-keyed.ts'; import { REACT } from './moves-react.ts'; import { CLASPED, HABITS, RALLY, STREET_FOOD, WONDERS } from './moves-wonders.ts';
import { glbTake } from './lib/glbTake.ts';
import { Retargeter, MAP_100STYLE, MAP_ACCAD, MAP_BIPED, BODY_JOINTS, type Take, type Calib } from './lib/retarget.ts';

const args = process.argv.slice(2), arg = (k: string, d: string) => { const i = args.indexOf(`--${k}`); return i >= 0 ? args[i + 1] : d; };
const SRC = arg('src', ''), OUT = path.resolve(import.meta.dirname, '../../public/characters'), ACCAD = arg('accad', ''), BOX = arg('rocketbox', ''), only = arg('only', ''), FPS = 30;
/** name: the style's file, the pace wanted (m/s on our body; the takes speed up and slow down), full strides kept */
export interface Spec {
  name: string; style: string; take?: string; speed: number; cycles?: number;
  /** the hands are held somewhere (pockets, behind the back, on a stick): not free, swinging arms */ arms?: string;
  /** how he carries himself: see carry() */ carry?: Carriage;
  /** an ACCAD walk, not a run */ walk?: boolean;
  /** trunk and arms from this style over the legs of `style` */ upper?: string;
  /** only these frames of the ACCAD take */ from?: number; to?: number;
  /** an ACCAD take instead of a style (run straight ahead), and the take that shows the same performer standing */ accad?: string; stand?: string;
}
const SPECS: Spec[] = JSON.parse(fs.readFileSync(path.join(import.meta.dirname, 'moves.json'), 'utf8'));

await formatReady();
const bb = fs.readFileSync(path.join(OUT, 'body.bin')), rest = readContainer(bb.buffer.slice(bb.byteOffset, bb.byteOffset + bb.length) as ArrayBuffer).meta.restJoints as number[][];
const R = new Retargeter(rest, MAP_100STYLE);
const cuts = new Map(fs.readFileSync(path.join(SRC, 'Frame_Cuts.csv'), 'utf8').trim().split('\n').slice(1).map((l) => { const c = l.trim().split(','); return [c[0], c.slice(1).map(Number)]; }));
const TAKES = ['BR', 'BW', 'FR', 'FW', 'ID', 'SR', 'SW', 'TR1', 'TR2', 'TR3'];
const read = (style: string, take: string) => { const i = TAKES.indexOf(take) * 2, c = cuts.get(style)!; return parseBvh(fs.readFileSync(path.join(SRC, `${style}_${take}.bvh`), 'utf8'), c[i], c[i + 1], 60 / FPS); };

/** heel strikes and lift-offs: the foot is down while ankle and ball are both slow or the ball is low and still */
export function contacts(T: Take, s: 'l' | 'r', run = false): boolean[] {
  const a = T.ankle[s], b = T.ball[s], n = T.frames, ground = rest[JI[`foot_${s}`]][1], bl = rest[JI[`ball_${s}`]][1], on: boolean[] = [];
  for (let f = 0; f < n; f++) {
    const p = Math.max(0, f - 1), q = Math.min(n - 1, f + 1), dt = (q - p) * T.dt, va = Math.hypot(a[q].x - a[p].x, a[q].z - a[p].z) / dt, vb = Math.hypot(b[q].x - b[p].x, b[q].z - b[p].z) / dt;
    on.push((a[f].y < ground + 0.045 && va < (run ? 1.3 : 0.45)) || (b[f].y < bl + 0.03 && vb < (run ? 1.3 : 0.35)));
  }
  // no blinks shorter than 3 frames either way
  for (const val of [true, false]) for (let f = 0; f < n;) { if (on[f] !== val) { f++; continue; } let e = f; while (e < n && on[e] === val) e++; if (e - f < 3 && f > 0 && e < n) for (let i = f; i < e; i++) on[i] = !val; f = e; }
  return on;
}
const strikes = (on: boolean[]) => on.flatMap((v, f) => (f && v && !on[f - 1] ? [f] : []));
/**
 * What a leg stands on. Skeletons are fitted to markers, each foot a few degrees and each ankle a centimetre or two off, and performers in a studio walk low: left alone the standing
 * knee was bent 17 to 47 degrees. The flat foot is made flat, and the hips ride as high as the knee asks for; where a leg would be too short for that they come down in an arc, as people's do.
 */
/** the knee over its foot's time on the ground, level walking (Winter 1991; Perry 1992), deg: it gives under the weight and is nearly straight before the heel comes up */
const GIVES = [5, 10, 17, 18, 13, 9, 6, 5, 7, 12, 20], gives = (u: number) => { const x = Math.min(0.999, Math.max(0, u)) * 10, i = Math.floor(x); return GIVES[i] + (GIVES[i + 1] - GIVES[i]) * (x - i); };
function stand(L: Loop, knee: number): string {
  const { W, pel, ank } = L, n = W.length, med = (a: number[]) => { const b = [...a].sort((p, q) => p - q); return b.length ? b[b.length >> 1] : 0; }, hip = (s: 'l' | 'r', f: number) => pel[f].clone().add(R.off[JI[`thigh_${s}`]].clone().applyQuaternion(W[f][JI.pelvis]));
  const says: string[] = [], over = { l: [] as number[], r: [] as number[] };
  for (const s of ['l', 'r'] as const) {
    const fo = JI[`foot_${s}`], ba = JI[`ball_${s}`], o = R.off[ba], pitch = (v: THREE.Vector3) => Math.atan2(v.y, Math.hypot(v.x, v.z)); for (let f = 0; f < n; f++) { const z = ank[s][f].z - hip(s, f).z; if (L.on[s][f] && z < 0.12 && z > -0.08) over[s].push(f); }
    const tip = med(over[s].map((f) => pitch(o.clone().applyQuaternion(W[f][fo])) - pitch(o))), up = med(over[s].map((f) => ank[s][f].y)) - R.rest[fo].y;
    for (let f = 0; f < n; f++) { const v = o.clone().applyQuaternion(W[f][fo]), ax = new THREE.Vector3(v.z, 0, -v.x).normalize(), fix = new THREE.Quaternion().setFromAxisAngle(ax, tip); W[f][fo].premultiply(fix); W[f][ba].premultiply(fix); ank[s][f].y -= up;
      // the ball on the ground, never under it: before the hips are set, or they are set for an ankle that then goes up
      const y = ank[s][f].y + o.clone().applyQuaternion(W[f][fo]).y, g = R.rest[ba].y; if (y < g) ank[s][f].y += g - y; }
    says.push(`${s} ${(tip * 57.3).toFixed(0)} deg ${(up * 100).toFixed(1)} cm`);
  }
  // the height at which a leg bent by `deg` reaches from this ankle to its hip
  const high = (s: 'l' | 'r', f: number, deg: number) => { const a = R.off[JI[`calf_${s}`]].length(), b = R.off[JI[`foot_${s}`]].length(), h = hip(s, f), d2 = a * a + b * b + 2 * a * b * Math.cos((deg * Math.PI) / 180), x = ank[s][f].x - h.x, z = ank[s][f].z - h.z; return ank[s][f].y + Math.sqrt(Math.max(0.01, d2 - x * x - z * z)) - h.y; };
  const g = [-3, -2, -1, 0, 1, 2, 3].map((k) => Math.exp(-(k * k) / 3)), sum = g.reduce((p, q) => p + q, 0), round = (y: number[]) => y.map((_, f) => g.reduce((q, w, k) => q + w * y[(f + k - 3 + n) % n], 0) / sum);
  // where each foot is in its time on the ground, 0 at the strike to 1 at toe-off (-1: in the air)
  const along = (['l', 'r'] as const).map((s) => { const u = new Array<number>(n).fill(-1), on = L.on[s], a = on.findIndex((c, f) => c && !on[(f + n - 1) % n]); for (let i = 0; i < n;) { let e = i; while (e < n && on[(a + e) % n]) e++; for (let q = i; q < e; q++) u[(a + q) % n] = (q - i) / Math.max(1, e - i - 1); i = Math.max(i + 1, e); } return u; });
  // the hips are where the leg under them asks: each leg says its height, the one with the weight counts; while both feet are down it passes from one to the other
  const lift = round(pel.map((_, f) => { let y = 0, w = 1e-6; (['l', 'r'] as const).forEach((s, i) => { const u = along[i][f]; if (u < 0) return; const k = 1e-3 + ease(u / 0.22) * (1 - ease((u - 0.72) / 0.2)); y += k * high(s, f, gives(u) + knee); w += k; }); return y / w; }));
  // the foot behind comes up over its ball before the hips go down for it, by 4.5 cm at most: held flat, it had the other leg land on a bent knee
  for (const [s, o, i] of [['l', 'r', 0], ['r', 'l', 1]] as const) {
    const up = round(pel.map((_, f) => { const z = ank[s][f].z - hip(s, f).z; return L.on[s][f] && z < 0 ? Math.max(0, Math.min(0.045, Math.min(lift[f], high(o, f, 5)) - high(s, f, 4))) * ease((-z - 0.08) / 0.12) * (1 - ease((along[i][f] - 0.8) / 0.2)) : 0; }));
    up.forEach((u, f) => { if (u < 1e-4) return; const fo = JI[`foot_${s}`], b = R.off[JI[`ball_${s}`]], v = b.clone().applyQuaternion(W[f][fo]), fix = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(v.z, 0, -v.x).normalize(), Math.asin(Math.min(0.5, u / b.length()))), w = v.clone().applyQuaternion(fix); W[f][fo].premultiply(fix); ank[s][f].add(v).sub(w); });
  }
  // the leg reaching for its next step rides higher rather than pulling the hips down, and comes to the ground at its strike
  (['l', 'r'] as const).forEach((s, i) => { const up = pel.map((_, f) => { if (along[i][f] >= 0) return 0; let left = 0; while (left < 6 && along[i][(f + left) % n] < 0) left++; return Math.max(0, Math.min(0.05, lift[f] - high(s, f, 4))) * ease(left / 3.5); }); round(up).forEach((u, f) => { if (along[i][f] < 0) ank[s][f].y += u; }); });
  const top = pel.map((_, f) => Math.min(high('l', f, 3), high('r', f, 3))), soft = 0.004;
  // (a soft lesser of the two, then rounded off over a few frames: hips never turn a corner)
  const z = round(top.map((t, f) => -soft * Math.log(Math.exp(-lift[f] / soft) + Math.exp(-t / soft)))); pel.forEach((p, f) => { p.y += z[f]; });
  return `, feet leveled ${says.join(' ')}, hips ${(Math.min(...z) * 100).toFixed(1)} to ${(Math.max(...z) * 100).toFixed(1)} cm`;
}
/** quaternion parts in steps of 1/4096 (0.03 degrees): the last bits are noise and cost half the download */
const fine = (x: number) => Math.max(-32767, Math.min(32767, Math.round(x * 4096) * 8));
const wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));

/** pose distance between two frames, each seen along its own direction of travel */
function poseDist(T: Take, i: number, di: number, j: number, dj: number) {
  let e = 0; const qi = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), -di), qj = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), -dj);
  for (const k of BODY_JOINTS) { const a = qi.clone().multiply(T.world[i][k]).angleTo(qj.clone().multiply(T.world[j][k])); e += a * a; }
  return Math.sqrt(e / BODY_JOINTS.length) + 2 * Math.abs(T.pelvis[i].y - T.pelvis[j].y);
}

interface Loop { W: THREE.Quaternion[][]; pel: THREE.Vector3[]; ank: Record<'l' | 'r', THREE.Vector3[]>; on: Record<'l' | 'r', boolean[]>; m: number; N: number; v: number; note: string; src: string }
interface Out { info: Record<string, unknown>; rot: Int16Array; pel: Int16Array }
/** The line walked: the pelvis path with the sway smoothed out, its direction, and the way gone along it. The studio is small, so the
 *  performer keeps curving; seen from this line every stride is a straight one. */
function pathOf(T: Take, straight = false) {
  const sig = 0.32 / T.dt, r = Math.ceil(sig * 2.5), n = T.frames, x = new Float64Array(n), z = new Float64Array(n), h = new Float64Array(n), s = new Float64Array(n);
  if (straight) { // a short run down the studio: one line, one speed
    const e = Math.min(6, n >> 2), m = (from: number, k: 'x' | 'z') => { let q = 0; for (let f = 0; f < e; f++) q += T.pelvis[from + f][k] / e; return q; }, x0 = m(0, 'x'), z0 = m(0, 'z'), dx = (m(n - e, 'x') - x0) / (n - e), dz = (m(n - e, 'z') - z0) / (n - e);
    for (let f = 0; f < n; f++) { const t = f - (e - 1) / 2; x[f] = x0 + dx * t; z[f] = z0 + dz * t; h[f] = Math.atan2(dx, dz); s[f] = f * Math.hypot(dx, dz); } return { x, z, h, s };
  }
  for (let f = 0; f < n; f++) { let w = 0; for (let k = -r; k <= r; k++) { const g = Math.min(n - 1, Math.max(0, f + k)), q = Math.exp(-(k * k) / (2 * sig * sig)); x[f] += T.pelvis[g].x * q; z[f] += T.pelvis[g].z * q; w += q; } x[f] /= w; z[f] /= w; }
  for (let f = 0; f < n; f++) { const p = Math.max(0, f - 2), q = Math.min(n - 1, f + 2), a = Math.atan2(x[q] - x[p], z[q] - z[p]); h[f] = f ? h[f - 1] + wrap(a - h[f - 1]) : a; s[f] = f ? s[f - 1] + Math.hypot(x[f] - x[f - 1], z[f] - z[f - 1]) : 0; }
  return { x, z, h, s };
}
const YAX = new THREE.Vector3(0, 1, 0), ease = (x: number) => { const t = Math.max(0, Math.min(1, x)); return t * t * (3 - 2 * t); };
interface Seg { W: THREE.Quaternion[][]; pel: THREE.Vector3[]; ank: Record<'l' | 'r', THREE.Vector3[]> }
function strides(spec: Spec, T: Take): Loop {
  const run = !!spec.accad && !spec.walk, on = { l: contacts(T, 'l', run), r: contacts(T, 'r', run) }, L = strikes(on.l), path = pathOf(T, run), h = path.h, K = spec.cycles ?? 4;
  const cand: { a: number; b: number; e: number; v: number; bend: number }[] = [];
  // (a slow walker turns more within one stride: the limit is let out until there is a choice)
  for (const most of [0.5, 0.75, 1.1]) if (cand.length < 2 * K) for (let i = (cand.length = 0); i + 1 < L.length; i++) {
    const a = L[i], b = L[i + 1]; if (a < 3 || b > T.frames - 4) continue; let lo = 1e9, hi = -1e9; for (let f = a; f <= b; f++) { lo = Math.min(lo, h[f]); hi = Math.max(hi, h[f]); }
    const v = (path.s[b] - path.s[a]) / ((b - a) * T.dt), bend = hi - lo; if (bend > most || v < 0.15) continue;
    cand.push({ a, b, v, bend, e: poseDist(T, a, h[a], b, h[b]) + 0.5 * poseDist(T, a - 2, h[a - 2], b - 2, h[b - 2]) + 0.5 * poseDist(T, a + 2, h[a + 2], b + 2, h[b + 2]) + bend * 0.8 + Math.abs(v - spec.speed) * 0.8 });
  }
  if (process.env.DBG) console.log(spec.name, 'strikes', L.join(' '), 'usable', cand.length);
  if (cand.length < K) throw new Error(`${spec.name}: only ${cand.length} usable strides`);
  // the straightest, best closed stride at the pace asked for leads; the others are the ones that start and end most like it
  cand.sort((p, q) => p.e - q.e); const lead = cand[0], len = lead.b - lead.a;
  const like = (c: typeof lead) => poseDist(T, lead.a, h[lead.a], c.a, h[c.a]) + poseDist(T, lead.a, h[lead.a], c.b, h[c.b]) + c.bend * 0.8 + Math.abs(c.v - lead.v) * 1.2 + Math.abs(c.b - c.a - len) / len;
  const pick = [lead, ...cand.slice(1).map((c) => ({ c, d: like(c) })).sort((p, q) => p.d - q.d).slice(0, K - 1).map((x) => x.c)], worst = Math.max(...pick.map(like));
  const m = Math.round(pick.reduce((q, c) => q + c.b - c.a, 0) / K), n = m * K, speed = pick.reduce((q, c) => q + c.v, 0) / K, v = speed / FPS, N = K;
  // each stride on the same number of frames, seen along the line walked, moving on at the clip's one speed
  const segs: Seg[] = pick.map(({ a, b }) => {
    const S: Seg = { W: [], pel: [], ank: { l: [], r: [] } }, d = path.s[b] - path.s[a];
    const rel = (p: THREE.Vector3, f: number, u: number) => { const c = Math.cos(h[f]), q = Math.sin(h[f]), dx = p.x - path.x[f], dz = p.z - path.z[f]; return new THREE.Vector3(dx * c - dz * q, p.y, (dx * q + dz * c + path.s[f] - path.s[a]) * (v * m / d) - v * m * u); };
    for (let i = 0; i <= m; i++) {
      const u = i / m, x = a + (b - a) * u, f0 = Math.min(b - 1, Math.floor(x)), w = x - f0, un = [f0, f0 + 1].map((f) => new THREE.Quaternion().setFromAxisAngle(YAX, -h[f]));
      S.W.push(T.world[f0].map((q, j) => un[0].clone().multiply(q).slerp(un[1].clone().multiply(T.world[f0 + 1][j]), w)));
      const mix = (P: THREE.Vector3[]) => rel(P[f0], f0, u).lerp(rel(P[f0 + 1], f0 + 1, u), w); S.pel.push(mix(T.pelvis)); for (const s of ['l', 'r'] as const) S.ank[s].push(mix(T.ankle[s]));
    }
    return S;
  });
  // the pose every stride passes through at its seams: the mean of all their ends
  const mean = (list: THREE.Vector3[]) => list.reduce((q, p) => q.add(p), new THREE.Vector3()).multiplyScalar(1 / list.length), ends = segs.flatMap((S) => [[S, 0], [S, m]] as [Seg, number][]);
  const seamW = segs[0].W[0].map((q0, j) => { const q = new THREE.Vector4(); for (const [S, i] of ends) { const c = S.W[i][j], k = c.dot(q0) < 0 ? -1 : 1; q.x += c.x * k; q.y += c.y * k; q.z += c.z * k; q.w += c.w * k; } return new THREE.Quaternion(q.x, q.y, q.z, q.w).normalize(); });
  const seamP = mean(ends.map(([S, i]) => S.pel[i])), seamA = { l: mean(ends.map(([S, i]) => S.ank.l[i])), r: mean(ends.map(([S, i]) => S.ank.r[i])) }, fade = Math.round(m * 0.45), I = new THREE.Quaternion();
  const W: THREE.Quaternion[][] = [], pel: THREE.Vector3[] = [], ank: Record<'l' | 'r', THREE.Vector3[]> = { l: [], r: [] };
  for (const S of segs) for (let i = 0; i < m; i++) {
    let q = S.W[i].map((c) => c.clone()); const p = S.pel[i].clone(), A = { l: S.ank.l[i].clone(), r: S.ank.r[i].clone() };
    for (const [end, k] of [[0, ease(1 - i / fade)], [m, ease(1 - (m - i) / fade)]] as const) if (k > 0) {
      q = q.map((c, j) => { const d = seamW[j].clone().multiply(S.W[end][j].clone().invert()); if (d.w < 0) d.set(-d.x, -d.y, -d.z, -d.w); return I.clone().slerp(d, k).multiply(c); });
      p.addScaledVector(seamP.clone().sub(S.pel[end]), k); for (const s of ['l', 'r'] as const) A[s].addScaledVector(seamA[s].clone().sub(S.ank[s][end]), k);
    }
    q[0].identity(); /* the root carries no heading: the game turns it */ W.push(q); pel.push(p); ank.l.push(A.l); ank.r.push(A.r);
  }
  let sway = 0, surge = 0; for (const p of pel) { sway += p.x / n; surge += p.z / n; } for (const p of [...pel, ...ank.l, ...ank.r]) { p.x -= sway; p.z -= surge; }
  const at = (s: 'l' | 'r', f: number) => { const c = pick[Math.floor(f / m)]; return on[s][Math.round(c.a + ((c.b - c.a) * (f % m)) / m)]; }, down = (s: 'l' | 'r') => Array.from({ length: n }, (_, f) => at(s, f));
  return { W, pel, ank, on: { l: down('l'), r: down('r') }, m, N, v, note: `seam ${worst.toFixed(2)} (${K} of ${cand.length} strides)`, src: `${spec.accad ? `ACCAD ${spec.accad}` : `100STYLE ${spec.style}_${spec.take ?? 'FW'}`} ${pick.map((c) => `${c.a}-${c.b}`).join(' ')}` };
}
const TR = ['pelvis', 'spine_01', 'spine_02', 'spine_03', 'neck_01', 'Head'].map((n) => JI[n]), AR = ['l', 'r'].flatMap((s) => ['clavicle', 'upperarm', 'lowerarm', 'hand'].map((n) => JI[`${n}_${s}`]));
const meanQ = (qs: THREE.Quaternion[]) => { const a = new THREE.Vector4(); for (const c of qs) { const k = c.dot(qs[0]) < 0 ? -1 : 1; a.x += c.x * k; a.y += c.y * k; a.z += c.z * k; a.w += c.w * k; } return new THREE.Quaternion(a.x, a.y, a.z, a.w).normalize(); };
/** trunk and arms of another loop, stride for stride at the same point of the step */
function wear(L: Loop, U: Loop) {
  const n = L.W.length, un = U.W.length; for (let f = 0; f < n; f++) { const x = ((f / L.m) % U.N) * U.m, f0 = Math.floor(x) % un, f1 = (f0 + 1) % un, w = x - Math.floor(x); for (const j of [...TR.slice(1), ...AR]) L.W[f][j] = U.W[f0][j].clone().slerp(U.W[f1][j], w); }
}
/**
 * How somebody carries themselves. The performers played their styles to the hilt, and what is left of a skeleton's own build sits in the mean of each joint too; so the mean pose
 * of trunk, head and arms is ours, set to what people measure (docs/refs/movement-technique.md): the filmed movement goes on around it.
 * lean: the trunk forward of its standing line (deg); neck, gaze: neck and face forward and down; keep: how much of the performer's own mean stance stays; arc: the upper arm's swing, end to end (deg).
 */
interface Carriage { /** 0..1: how much of the trunk's and head's own swaying is taken out (acted old age rolls like a ship) */ still?: number; /** the step, of the performer's: one filmed striding out steps shorter as the walk of a street */ step?: number; /** each foot this much farther out (cm): a heavy man's base */ base?: number; lean: number; pelvis?: number; neck?: number; gaze?: number; keep?: number; arc?: number; /** where a free arm hangs on average, forward of vertical */ hang?: number; held?: boolean; /** the most an elbow bends at the front of the swing (deg), reached softly */ elbow?: number; /** this much more bend in the knee somebody stands on than people have on average (deg; the old and lame) */ knee?: number }
const XAX = new THREE.Vector3(1, 0, 0), turnX = (deg: number) => new THREE.Quaternion().setFromAxisAngle(XAX, (deg * Math.PI) / 180);
function carry(W: THREE.Quaternion[][], c: Carriage) {
  if (c.still) for (const j of TR.slice(1)) { const m = meanQ(W.map((w) => w[j])); for (const w of W) w[j].slerp(m, c.still); }
  const I = new THREE.Quaternion(), keep = c.keep ?? 0.12, mean = (j: number) => { const q = meanQ(W.map((w) => w[j])); if (q.w < 0) q.set(-q.x, -q.y, -q.z, -q.w); return q; };
  const want: Record<string, number> = { pelvis: c.pelvis ?? c.lean * 0.3, spine_01: c.lean * 0.7, spine_02: c.lean, spine_03: c.lean * 1.1, neck_01: c.neck ?? c.lean * 0.5, Head: c.gaze ?? 1 }, D = new Map<number, THREE.Quaternion>();
  for (const [n, deg] of Object.entries(want)) { const m = mean(JI[n]); D.set(JI[n], turnX(deg).multiply(I.clone().slerp(m, keep)).multiply(m.clone().invert())); }
  const chest = D.get(JI.spine_03)!; let arc = 0;
  for (const s of ['l', 'r'] as const) {
    const cl = JI[`clavicle_${s}`], m = mean(cl); D.set(cl, turnX(want.spine_03).multiply(I.clone().slerp(m, keep)).multiply(m.clone().invert())); if (c.held) { for (const n of ['upperarm', 'lowerarm', 'hand']) D.set(JI[`${n}_${s}`], chest); continue; }
    // the arm as a line from the shoulder: its swing scaled about its mean, the mean hung where arms hang
    const up = JI[`upperarm_${s}`], o = R.off[JI[`lowerarm_${s}`]].clone().normalize(), pitch = W.map((w) => { const v = o.clone().applyQuaternion(w[up]); return Math.atan2(v.z, -v.y) * 57.2958; }), mid = pitch.reduce((a, b) => a + b, 0) / pitch.length, lo = Math.min(...pitch), hi = Math.max(...pitch), k = c.arc ? Math.max(0.35, Math.min(2, c.arc / Math.max(4, hi - lo))) : 1; arc = Math.max(arc, (hi - lo) * k);
    W.forEach((w, f) => { const fix = turnX(-((c.hang ?? -6) + (pitch[f] - mid) * k - pitch[f])); for (const n of ['upperarm', 'lowerarm', 'hand']) w[JI[`${n}_${s}`]].premultiply(fix); });
  }
  // an elbow bends 10 to 40 degrees in a stroll; two of the styles held theirs at 50
  if (!c.held) for (const s of ['l', 'r'] as const) {
    const up = JI[`upperarm_${s}`], lo = JI[`lowerarm_${s}`], ha = JI[`hand_${s}`], line = (w: THREE.Quaternion[]) => [R.off[lo].clone().applyQuaternion(w[up]).normalize(), R.off[ha].clone().applyQuaternion(w[lo]).normalize()], bend = W.reduce((q, w) => { const [a, b] = line(w); return q + (a.angleTo(b) * 57.2958) / W.length; }, 0), k = Math.min(1, 28 / bend);
    // (and nobody strolls on straight arms: some performers' forearms came out at 3 to 12 degrees, partly bent back)
    const ahead = W.reduce((q, w) => { const [a, b] = line(w), p = (v: THREE.Vector3) => Math.atan2(v.z, -v.y); return q + ((p(b) - p(a)) * 57.2958) / W.length; }, 0); if (ahead < 15) for (const w of W) { const fix = turnX(-(15 - ahead)); w[lo].premultiply(fix); w[ha].premultiply(fix); }
    const most = c.elbow; if (most) for (const w of W) { const [a, b] = line(w), at = a.angleTo(b) * 57.2958, was = at * k, soft = most * 0.6, now = was > soft ? soft + (most - soft) * Math.tanh((was - soft) / (most - soft)) : was; if (at > 1) { const fix = I.clone().slerp(new THREE.Quaternion().setFromUnitVectors(b, a), 1 - now / at); w[lo].premultiply(fix); w[ha].premultiply(fix); } }
    else if (k < 1) for (const w of W) { const [a, b] = line(w), fix = I.clone().slerp(new THREE.Quaternion().setFromUnitVectors(b, a), 1 - k); w[lo].premultiply(fix); w[ha].premultiply(fix); }
  }
  for (const w of W) for (const [j, d] of D) w[j].premultiply(d);
  return arc;
}
/** legs solved to the cleaned ankles, then stored as local rotations and the pelvis's offset from its rest place */
function encode(W: THREE.Quaternion[][], pel: THREE.Vector3[], ank: Record<'l' | 'r', THREE.Vector3[]>, toes = false) {
  // at push-off the foot rolls over the ball: the toes stay flat and the ball never goes under (few captures bend the toes, and ours went 2 cm into the pavement)
  if (toes) W.forEach((w, f) => { for (const s of ['l', 'r'] as const) {
    const o = R.off[JI[`ball_${s}`]], v = o.clone().applyQuaternion(w[JI[`foot_${s}`]]), y = ank[s][f].y + v.y, g = R.rest[JI[`ball_${s}`]].y; if (y < g) ank[s][f].y += g - y;
    const near = 1 - ease((Math.max(y, g) - g) / 0.05), down = o.y / o.length() - v.y / v.length(); if (near > 0 && down > 0) { const flat = new THREE.Quaternion().setFromAxisAngle(YAX, Math.atan2(v.x, v.z) - Math.atan2(o.x, o.z)); w[JI[`ball_${s}`]].slerp(flat, near); }
  } });
  const rot = new Int16Array(W.length * BODY_JOINTS.length * 4), pq = new Int16Array(W.length * 3), prev = new Map<number, THREE.Quaternion>(); let kneeMax = 0, short = 0; const n = W.length;
  for (let f = 0; f < n; f++) {
    // never over-reach: the pelvis gives way before a foot is pulled off its spot
    for (let it = 0; it < 4; it++) { let m = 0; for (const s of ['l', 'r'] as const) m = Math.max(m, R.solveLeg(W[f].slice(), pel[f], s, ank[s][f])); if (m < 1e-3) break; pel[f].y -= m * 0.8; short = Math.max(short, m); }
    for (const s of ['l', 'r'] as const) R.solveLeg(W[f], pel[f], s, ank[s][f]);
    const q = R.locals(W[f]); kneeMax = Math.max(kneeMax, 2 * Math.acos(Math.min(1, Math.abs(q[JI.calf_l].w))));
    BODY_JOINTS.forEach((j, i) => { const c = q[j], p = prev.get(j); if (p ? p.dot(c) < 0 : c.w < 0) c.set(-c.x, -c.y, -c.z, -c.w); prev.set(j, c); const o = (f * BODY_JOINTS.length + i) * 4; rot[o] = fine(c.x); rot[o + 1] = fine(c.y); rot[o + 2] = fine(c.z); rot[o + 3] = fine(c.w); });
    // the pelvis from its rest place, in tenths of a millimetre
    pq[f * 3] = Math.round((pel[f].x - R.rest[JI.pelvis].x) * 1e4); pq[f * 3 + 1] = Math.round((pel[f].y - R.rest[JI.pelvis].y) * 1e4); pq[f * 3 + 2] = Math.round(pel[f].z * 1e4);
  }
  return { rot, pq, kneeMax, short };
}
/** Standing: Rocketbox takes, 15 a second. They all begin and end in one stance with the feet down, so any of them can follow any other. */
const STAND: Record<string, string> = {
  m_calm_1: 'm-idle-neutral-01', m_calm_2: 'm-idle-breathe-02', m_calm_3: 'm-idle-neutral-02', m_look_1: 'm-idle-look-around-01', m_dust: 'm-idle-dust-01', m_scratch: 'm-idle-scratch-head-01', m_face: 'm-idle-touch-face-02',
  f_calm_1: 'f-idle-neutral-02', f_calm_2: 'f-idle-breathe-02', f_calm_3: 'f-idle-neutral-01', f_look_1: 'f-idle-look-around-01', f_dust: 'f-idle-dust-01', f_hair: 'f-idle-touch-hair-01', f_face: 'f-idle-touch-face-01',
};
/** Talking and listening, by mood: the ambient pack (played over whatever the legs do). The library's "sad" takes are copies of others, so there is none. */
const TALK: Record<string, string> = {
  talk_m_neutral_1: 'm-gestic-talk-neutral-01', talk_m_neutral_2: 'm-gestic-talk-neutral-02', talk_m_neutral_3: 'm-gestic-talk-neutral-03', talk_m_warm_1: 'm-gestic-talk-relaxed-01', talk_m_warm_2: 'm-gestic-talk-relaxed-02', talk_m_wry_1: 'm-gestic-talk-cool', talk_m_happy_1: 'm-gestic-talk-excited-01', talk_m_nervous_1: 'm-gestic-talk-nervous-01', talk_m_angry_1: 'm-idle-angry-02', listen_m_1: 'm-gestic-listen-neutral-01', listen_m_2: 'm-gestic-listen-relaxed-01',
  talk_f_neutral_1: 'f-gestic-talk-neutral-01', talk_f_neutral_2: 'f-gestic-talk-neutral-02', talk_f_neutral_3: 'f-gestic-talk-neutral-03', talk_f_warm_1: 'f-gestic-talk-relaxed-01', talk_f_warm_2: 'f-gestic-talk-relaxed-02', talk_f_wry_1: 'f-gestic-talk-self-assured-01', talk_f_happy_1: 'f-gestic-talk-excited-01', talk_f_nervous_1: 'f-gestic-talk-nervous-01', talk_f_angry_1: 'f-gestic-talk-angry-01', listen_f_1: 'f-gestic-listen-neutral-01', listen_f_2: 'f-gestic-listen-neutral-02',
};
/** hands that rest somewhere stay there */
const HELD = /pockets|behind|folded|hips|clasped/;
function standing(name: string, file: string, loop = false): Out {
  const fps = 15, RB = new Retargeter(rest, MAP_BIPED), whole = fs.readFileSync(path.join(BOX, `${file}.glb`)), b = loop ? glbTake(whole, fps, 1.5, 16.5) : glbTake(whole, fps), base = loop ? glbTake(whole, fps, 0, 0.2) : b, T = RB.take(b, RB.calibrateAt(base, 0)), n = loop ? T.frames - fps : T.frames;
  return stood(name, `Rocketbox ${file}`, T, n, fps, loop, name.startsWith('stand_') ? 0.12 : 0.15);
}
/** a 100STYLE performer standing (their ID takes, half a minute each), `from` to `to` seconds of it */
function idling(name: string, style: string, from = 0, to = 1e9): Out {
  const t = R.take(read(style, 'ID'), cal), fps = 15, pick = <V,>(v: V[]) => v.filter((_, i) => i % Math.round(FPS / fps) === 0 && i / FPS >= from && i / FPS < to), T = { ...t, world: pick(t.world), pelvis: pick(t.pelvis), ankle: { l: pick(t.ankle.l), r: pick(t.ankle.r) } }; T.frames = T.world.length;
  return stood(name, `100STYLE ${style} ID`, T, T.frames, fps, false, 0.3);
}
/** a standing take as a clip: to the front, on the spot, carried as people stand */
function stood(name: string, src: string, T: Take, n: number, fps: number, loop: boolean, keep: number): Out {
  // turned to the front and set on the spot by the first frame
  const a = T.ankle.l[0], c = T.ankle.r[0], face = new THREE.Vector3(0, 0, 1).applyQuaternion(T.world[0][JI.pelvis]), dir = Math.atan2(face.x, face.z), un = new THREE.Quaternion().setFromAxisAngle(YAX, -dir), mx = (a.x + c.x) / 2, mz = (a.z + c.z) / 2, z0 = R.rest[JI.foot_l].z;
  const at = (p: THREE.Vector3) => { const x = p.x - mx, z = p.z - mz; return new THREE.Vector3(x * Math.cos(dir) - z * Math.sin(dir), p.y, x * Math.sin(dir) + z * Math.cos(dir) + z0); };
  const W = T.world.map((w) => { const q = w.map((x) => un.clone().multiply(x)); q[0].identity(); return q; }), pel = T.pelvis.map(at), ank = { l: T.ankle.l.map(at), r: T.ankle.r.map(at) };
  for (const p of [...ank.l, ...ank.r]) p.x *= name.includes('_m_') ? 0.78 : 0.95; // (an actor's wide stance, brought in)
  for (const s of ['l', 'r'] as const) { const k = ank[s][0].clone(); let far = 0; for (const p of ank[s]) far = Math.max(far, p.distanceTo(k)); if (far < 0.035) ank[s] = ank[s].map(() => k.clone()); }
  // a loop: its last second runs into its first
  if (loop) for (let i = 0; i < fps; i++) { const k = ease((i + 1) / (fps + 1)); W[i] = W[n + i].map((q, j) => q.clone().slerp(W[i][j], k)); pel[i].lerpVectors(pel[n + i], pel[i].clone(), k); for (const s of ['l', 'r'] as const) ank[s][i].lerpVectors(ank[s][n + i], ank[s][i].clone(), k); }
  if (loop) { W.length = n; pel.length = n; }
  // carried as people stand: upright over the hips, the face level, arms hanging; hips 3 cm ahead of the ankles (docs/refs/movement-technique.md)
  carry(W, { lean: 0, pelvis: 0, neck: 0, gaze: 0, keep, hang: 1, ...(HELD.test(name) ? { held: true } : {}) });
  { let hip = 0; const o = R.off[JI.thigh_l].clone().add(R.off[JI.thigh_r]).multiplyScalar(0.5); for (let f = 0; f < pel.length; f++) hip += (pel[f].z + o.clone().applyQuaternion(W[f][JI.pelvis]).z) / pel.length; for (const p of pel) p.z += z0 + 0.03 - hip; }
  // the stance squared: ankles side by side, both feet turned out alike (which foot leads, and how far, the game gives each person)
  for (const s of ['l', 'r'] as const) {
    const o = R.off[JI[`ball_${s}`]], v0 = o.clone().applyQuaternion(W[0][JI[`foot_${s}`]]), fix = new THREE.Quaternion().setFromAxisAngle(YAX, (s === 'l' ? 0.12 : -0.12) - Math.atan2(v0.x, v0.z)); // (the game's own stance adds 2 to 7 degrees)
    for (const w of W) for (const n of [`foot_${s}`, `ball_${s}`]) w[JI[n]] = fix.clone().multiply(w[JI[n]]); for (const p of ank[s]) p.z = z0;
  }
  const { rot, pq, short } = encode(W, pel, ank);
  // (the first step's and the walks' pelvis is stored from the root, not from the rest place fore and aft)
  for (let f = 0; f < n; f++) pq[f * 3 + 2] = Math.round((pel[f].z - R.rest[JI.pelvis].z) * 1e4);
  console.log(name.padEnd(16), `${((n - 1) / fps).toFixed(1)}s standing, reach ${(short * 100).toFixed(1)} cm, ankles ${((ank.l[0].x - ank.r[0].x) * 100).toFixed(0)} cm apart, left ${((ank.l[0].z - ank.r[0].z) * 100).toFixed(0)} cm ahead, feet turned out ${(['l', 'r'] as const).map((s) => { const v = R.off[JI[`ball_${s}`]].clone().applyQuaternion(W[0][JI[`foot_${s}`]]); return ((Math.atan2(v.x, v.z) * 57.3) * (s === 'l' ? 1 : -1)).toFixed(0); }).join(' and ')}`);
  return { info: { name, src, duration: (loop ? n : n - 1) / fps, frames: n, fps, loop, speed: 0, travel: [0, 0, 0], contacts: { l: [[0, 1]], r: [[0, 1]] }, natural: true }, rot, pel: pq };
}
/** Movements keyed as places (moves-keyed.ts), solved on our body from the calm stance. */
function keyed(c: Choreo): Out {
  const RB = new Retargeter(rest, MAP_BIPED), b = glbTake(fs.readFileSync(path.join(BOX, 'm-idle-neutral-01.glb')), 15, 0, 0.2), T = RB.take(b, RB.calibrateAt(b, 0)), v = new THREE.Vector3(0, 0, 1).applyQuaternion(T.world[0][JI.pelvis]), un = new THREE.Quaternion().setFromAxisAngle(YAX, -Math.atan2(v.x, v.z)), base = T.world[0].map((q) => un.clone().multiply(q)); base[0].identity();
  const F = perform(c, R, base, T.pelvis[0].y);
  // a filmed man's small movement while he stands, on top: how far his trunk and head are off their mean at each moment
  if (c.live) {
    const f0 = c.fps ?? 30, t = glbTake(fs.readFileSync(path.join(BOX, `${c.live}.glb`)), f0), L = RB.take(t, RB.calibrateAt(t, 0)), m = TR.map((j) => meanQ(L.world.map((w) => w[j]))), was = F.W[0].map(() => new THREE.Quaternion());
    F.W.forEach((w, f) => { const i = f % (2 * L.frames - 2), k = i < L.frames ? i : 2 * L.frames - 2 - i, on = Math.min(1, f / f0, (F.W.length - 1 - f) / f0); let d = was[0];
      TR.forEach((j, n) => { if (!n) return; d = new THREE.Quaternion().slerp(un.clone().multiply(L.world[k][j].clone().multiply(m[n].clone().invert())).multiply(un.clone().invert()), on); w[j].premultiply(d); if (JOINTS[j].name === 'spine_03') for (const a of AR) w[a].premultiply(d); }); });
  }
  const n = F.W.length, fps = c.fps ?? 30, { rot, pq, kneeMax, short } = encode(F.W, F.pel, F.ank), ival: Record<'l' | 'r', [number, number][]> = { l: [], r: [] };
  for (let f = 0; f < n; f++) pq[f * 3 + 2] = Math.round((F.pel[f].z - R.rest[JI.pelvis].z) * 1e4);
  for (const s of ['l', 'r'] as const) for (let i = 0; i < n;) { if (!F.down[s][i]) { i++; continue; } let e = i; while (e < n && F.down[s][e]) e++; ival[s].push([i / n, e / n]); i = e; }
  console.log(c.name.padEnd(16), `${c.duration.toFixed(2)}s keyed, knee max ${(kneeMax * 57.3).toFixed(0)}, reach ${(short * 100).toFixed(1)} cm (${c.note})`);
  return { info: { name: c.name, src: 'keyed by hand', duration: c.duration, frames: n, fps, loop: !!c.loop, speed: 0, travel: [0, 0, 0], contacts: ival, natural: true, ...(c.events ? { events: c.events } : {}), ...(c.mask ? { upper: true } : {}) }, rot, pel: pq };
}
/**
 * A first step: from standing still to the strike of a foot at walking pace. Stored with the way gone at each frame (`dist`), so the game
 * plays it by distance and the planted foot holds at any acceleration.
 */
function firstStep(name: string, file: string): Out {
  const RA = new Retargeter(rest, MAP_ACCAD), b = parseBvh(fs.readFileSync(path.join(ACCAD, `${file}.bvh`), 'utf8')), T = RA.take(b, RA.calibrateAt(b, 5)), path_ = pathOf(T), on = { l: contacts(T, 'l'), r: contacts(T, 'r') };
  const speed = (f: number) => (path_.s[Math.min(T.frames - 1, f + 3)] - path_.s[Math.max(0, f - 3)]) / (6 * T.dt), first = (s: 'l' | 'r') => { for (let f = 0; f < T.frames; f++) if (!on[s][f]) return f; return T.frames; };
  const lead = first('l') < first('r') ? 'l' : 'r', lift = first(lead), from = Math.max(0, lift - 9); let to = -1; for (const f of strikes(on.l)) if (f > lift && speed(f) > 0.7) { to = f; break; }
  if (to < 0) throw new Error(`${name}: never gets going`);
  const dx = path_.x[to] - path_.x[from], dz = path_.z[to] - path_.z[from], dir = Math.atan2(dx, dz), un = new THREE.Quaternion().setFromAxisAngle(YAX, -dir), along = (x: number, z: number) => (x - path_.x[from]) * Math.sin(dir) + (z - path_.z[from]) * Math.cos(dir), across = (x: number, z: number) => (x - path_.x[from]) * Math.cos(dir) - (z - path_.z[from]) * Math.sin(dir);
  const n = to - from + 1, dist: number[] = []; for (let f = from; f <= to; f++) dist.push(Math.max(dist.length ? dist[dist.length - 1] : 0, along(path_.x[f], path_.z[f])));
  const W: THREE.Quaternion[][] = [], pel: THREE.Vector3[] = [], ank: Record<'l' | 'r', THREE.Vector3[]> = { l: [], r: [] }, at = (p: THREE.Vector3, i: number) => new THREE.Vector3(across(p.x, p.z), p.y, along(p.x, p.z) - dist[i]);
  for (let i = 0; i < n; i++) { const w = T.world[from + i].map((q) => un.clone().multiply(q)); w[0].identity(); W.push(w); pel.push(at(T.pelvis[from + i], i)); for (const s of ['l', 'r'] as const) ank[s].push(at(T.ankle[s][from + i], i)); }
  // feet: each stand holds one spot of the ground until the heel comes up
  const ival: Record<'l' | 'r', [number, number][]> = { l: [], r: [] };
  for (const s of ['l', 'r'] as const) for (let i = 0; i < n;) {
    if (!on[s][from + i]) { i++; continue; } let e = i; while (e < n && on[s][from + e]) e++; const g = rest[JI[`foot_${s}`]][1]; let off = i; while (off < e && (off < i + 2 || ank[s][off].y < g + 0.025)) off++;
    const mid = Math.floor((i + off) / 2), X = ank[s][mid].x, Z = ank[s][mid].z + dist[mid], cx = (k: number) => X - ank[s][k].x, cz = (k: number) => Z - ank[s][k].z - dist[k], end = [cx(off - 1), cz(off - 1)];
    for (let k = i; k < off; k++) { const a = cx(k), c = cz(k); ank[s][k].x += a; ank[s][k].z += c; } for (let k = off; k < Math.min(n, off + 5); k++) { const w = 1 - ease((k - off + 1) / 5); ank[s][k].x += end[0] * w; ank[s][k].z += end[1] * w; }
    ival[s].push([i / (n - 1), (off - 1) / (n - 1)]); i = e;
  }
  const { rot, pq, kneeMax, short } = encode(W, pel, ank);
  console.log(name.padEnd(16), `${((n - 1) / FPS).toFixed(2)}s, ${dist[n - 1].toFixed(2)} m, ${lead} foot first, ends at ${speed(to).toFixed(2)} m/s, knee max ${(kneeMax * 57.3).toFixed(0)}, reach ${(short * 100).toFixed(1)} cm`);
  return { info: { name, src: `ACCAD ${file} ${from}-${to}`, duration: (n - 1) / FPS, frames: n, fps: FPS, loop: false, speed: +speed(to).toFixed(3), travel: [0, 0, +dist[n - 1].toFixed(3)], contacts: ival, natural: true, dist: dist.map((d) => +d.toFixed(4)) }, rot, pel: pq };
}
/**
 * Up off the ground, face down to standing: a performer's own way from lying to a crouch, run on into their own way from a crouch to standing (their stand-up, or their
 * crouching down played backward where they only did that). The hips start over the root, as our lying clips have them, and the feet end on it.
 */
function rise(name: string, who: string, stand: string, lie: [string, number, number], up: [string, number, number]): Out {
  const RA = new Retargeter(rest, MAP_ACCAD), load = (f: string) => { const b = parseBvh(fs.readFileSync(path.join(ACCAD, `${who}_${f}.bvh`), 'utf8')); return RA.take(b, cal); }, cal = RA.calibrateAt(parseBvh(fs.readFileSync(path.join(ACCAD, `${who}_${stand}.bvh`), 'utf8')), 5), fps = 30;
  type F = { W: THREE.Quaternion[]; p: THREE.Vector3; l: THREE.Vector3; r: THREE.Vector3 };
  const cut = ([f, a, b]: [string, number, number]): F[] => { const T = load(f), n = Math.round(Math.abs(b - a) * fps); return Array.from({ length: n + 1 }, (_, i) => { const k = Math.min(T.frames - 1, Math.round((a + (Math.sign(b - a) * i) / fps) / T.dt)); return { W: T.world[k].map((q) => q.clone()), p: T.pelvis[k].clone(), l: T.ankle.l[k].clone(), r: T.ankle.r[k].clone() }; }); };
  const move = (fs_: F[], turn: number, o: THREE.Vector3, to: THREE.Vector3) => { const q = new THREE.Quaternion().setFromAxisAngle(YAX, turn), at = (p: THREE.Vector3) => { const y = p.y; p.sub(o).setY(0).applyQuaternion(q).add(to); p.y = y; }; for (const f of fs_) { for (let j = 0; j < f.W.length; j++) f.W[j].premultiply(q); f.W[0].identity(); at(f.p); at(f.l); at(f.r); } }, mid = (f: F) => f.l.clone().add(f.r).multiplyScalar(0.5);
  const A = cut(lie), B = cut(up), facing = (f: F) => { const v = new THREE.Vector3(0, 0, 1).applyQuaternion(f.W[JI.pelvis]); return Math.atan2(v.x, v.z); };
  // the second take turned and set where the first ends, the seam faded over a third of a second
  move(B, facing(A[A.length - 1]) - facing(B[0]), mid(B[0]), mid(A[A.length - 1])); const X = 10, body = A.slice(0, A.length - X), seam = Array.from({ length: X }, (_, i) => { const k = ease((i + 1) / (X + 1)), a = A[A.length - X + i], b = B[i]; return { W: a.W.map((q, j) => q.clone().slerp(b.W[j], k)), p: a.p.clone().lerp(b.p, k), l: a.l.clone().lerp(b.l, k), r: a.r.clone().lerp(b.r, k) }; }), S = [...body, ...seam, ...B.slice(X)], n = S.length, last = S[n - 1];
  move(S, -facing(last), S[0].p.clone(), new THREE.Vector3()); const head = new THREE.Vector3(0, 1, 0).applyQuaternion(S[0].W[JI.spine_02]), off = Math.atan2(head.x, head.z), end = mid(last).setY(0), z0 = R.rest[JI.foot_l].z;
  // what is left between where they got up and our root goes in while they rise; so does the turn, if they came up askew
  for (let i = 0; i < n; i++) { const k = ease(Math.min(1, i / (n * 0.8))), f = S[i], back = new THREE.Quaternion().setFromAxisAngle(YAX, -off * (1 - k)); for (const p of [f.p, f.l, f.r]) { const y = p.y; p.setY(0).applyQuaternion(back).addScaledVector(end, -k); p.z += z0 * k; p.y = y; } for (let j = 1; j < f.W.length; j++) f.W[j].premultiply(back); }
  // hands on the ground lie on it: the source's wrists hardly bend, and the fingers went through
  const ground = Math.min(...R.rest.map((p) => p.y));
  for (const f of S) for (const d of ['l', 'r'] as const) {
    const pos = (j: number): THREE.Vector3 => (j === JI.pelvis ? f.p.clone() : pos(JOINTS[j].parent).add(R.off[j].clone().applyQuaternion(f.W[JOINTS[j].parent]))), h = JI[`hand_${d}`], w = pos(h).y - ground, v = R.off[JI[`middle_01_${d}`]].clone().normalize().applyQuaternion(f.W[h]), low = Math.asin(Math.max(-1, Math.min(1, -v.y))), may = Math.asin(Math.max(0, Math.min(1, (w - 0.02) / 0.19)));
    if (low <= may) continue; const axis = new THREE.Vector3(v.z, 0, -v.x).normalize(), fix = new THREE.Quaternion().setFromAxisAngle(axis, -(low - may)); f.W[h].premultiply(fix); for (let j = h + 1; j < JOINTS.length; j++) if (new RegExp(`^(thumb|index|middle|ring|pinky)_.*_${d}$`).test(JOINTS[j].name)) f.W[j].premultiply(fix);
  }
  const { rot, pq, kneeMax, short } = encode(S.map((f) => f.W), S.map((f) => f.p), { l: S.map((f) => f.l), r: S.map((f) => f.r) }); for (let f = 0; f < n; f++) pq[f * 3 + 2] = Math.round((S[f].p.z - R.rest[JI.pelvis].z) * 1e4);
  console.log(name.padEnd(16), `${((n - 1) / fps).toFixed(2)}s up from the ground, came ${end.length().toFixed(2)} m, askew ${(off * 57.3).toFixed(0)}, knee max ${(kneeMax * 57.3).toFixed(0)}, reach ${(short * 100).toFixed(1)} cm`);
  return { info: { name, src: `ACCAD ${who}_${lie[0]} + ${up[0]}`, duration: (n - 1) / fps, frames: n, fps, loop: false, speed: 0, travel: [0, 0, 0], contacts: { l: [[0, 1]], r: [[0, 1]] }, natural: true }, rot, pel: pq };
}
function finish(spec: Spec, L: Loop): Out {
  if (spec.carry?.base) for (const s of ['l', 'r'] as const) for (const p of L.ank[s]) p.x += (s === 'l' ? 0.01 : -0.01) * spec.carry.base;
  if (spec.carry?.step) { const k = spec.carry.step; L.v *= k; for (const s of ['l', 'r'] as const) for (const p of L.ank[s]) p.z *= k; }
  const { W, pel, ank, m, N, v } = L, n = m * N, dist = v * n, speed = v * FPS;
  const stood = spec.carry ? stand(L, spec.carry.knee ?? 0) : '';
  // clean feet: while the ankle rests it stays on one spot of the ground (the root moves over it at the clip's speed)
  const ival: Record<'l' | 'r', [number, number][]> = { l: [], r: [] }; let slid = 0, slidN = 0;
  for (const s of ['l', 'r'] as const) {
    const st = L.on[s], g = rest[JI[`foot_${s}`]][1], still = st.map((c, f) => c && ank[s][f].y < g + 0.035);
    const start = st.findIndex((c, f) => c && !st[(f + n - 1) % n]); if (start < 0) throw new Error(`${spec.name}: ${s} never lifts`);
    for (let i = 0; i < n;) {
      const f0 = (start + i) % n; if (!st[f0]) { i++; continue; } let len = 0; while (len < n && st[(f0 + len) % n]) len++;
      const fr = (k: number) => (f0 + k) % n, gx = (k: number) => ank[s][fr(k)].x, gz = (k: number) => ank[s][fr(k)].z + v * k, idx = Array.from({ length: len }, (_, k) => k).filter((k) => still[fr(k)]);
      if (idx.length > 1) {
        const mid = idx.slice(Math.floor(idx.length * 0.2), Math.max(1, Math.ceil(idx.length * 0.8))), mx = mid.reduce((q, k) => q + gx(k), 0) / mid.length, mz = mid.reduce((q, k) => q + gz(k), 0) / mid.length, lo = idx[0], hi = idx[idx.length - 1], fd = 4;
        const cor: [number, number, number][] = []; for (let k = -fd; k < len + fd; k++) { const w = ease(k < lo ? 1 - (lo - k) / fd : k > hi ? 1 - (k - hi) / fd : 1), kk = Math.max(lo, Math.min(hi, k)); if (w > 0) cor.push([k, (mx - gx(kk)) * w, (mz - gz(kk)) * w]); }
        for (let q = 1; q < idx.length; q++) { slid += Math.hypot(gx(idx[q]) - gx(idx[q] - 1), gz(idx[q]) - gz(idx[q] - 1)) * FPS; slidN++; }
        for (const [k, x, z] of cor) { const p = ank[s][(f0 + k + n) % n]; p.x += x; p.z += z; }
      }
      // (what the game locks is the ankle: from the strike until the heel comes up, not the roll over the toes)
      const gspd = (k: number) => Math.hypot(gx(k + 1) - gx(k), gz(k + 1) - gz(k)) * FPS; let off = len; for (let k = Math.floor(len * 0.4); k < len; k++) if (ank[s][fr(k)].y > g + 0.02 || gspd(k) > 0.12) { off = k; break; }
      ival[s].push([f0 / n, (f0 + off) / n]);
      i += len;
    }
  }
  const { rot, pq, kneeMax, short } = encode(W, pel, ank, true);
  L.note += stood;
  const dur = n / FPS, spm = (2 * N) / dur * 60;
  console.log(spec.name.padEnd(16), `${dur.toFixed(2)}s ${speed.toFixed(2)} m/s ${spm.toFixed(0)} steps/min, stride ${(dist / N).toFixed(2)} m, ${L.note}, foot slide before cleaning ${(slid / Math.max(1, slidN) * 100).toFixed(1)} cm/s, knee max ${(kneeMax * 57.3).toFixed(0)}, reach ${(short * 100).toFixed(1)} cm, contacts l${ival.l.length} r${ival.r.length}`);
  return { info: { name: spec.name, src: `${L.src}${spec.upper ? `, upper body ${spec.upper}` : ''}`, duration: dur, frames: n, fps: FPS, loop: true, speed: +speed.toFixed(3), travel: [0, 0, +dist.toFixed(3)], contacts: ival, cycles: N, natural: true, ...(spec.arms ? { arms: spec.arms } : {}) }, rot, pel: pq };
}

/** --talk: puts the talking and listening takes into the ambient pack, and stores the pack's older clips in 12-bit steps like the walks */
const nid = read('Neutral', 'ID'), cal: Calib = R.calibrate(nid, 0, nid.frames);
/** How a man stands when he stands for a while: filmed for 15 to 19 seconds each (100STYLE), the hands somewhere. And small things a listener does (Rocketbox). */
const REST: [string, string][] = [['rest_plain', 'Neutral'], ['rest_pockets', 'HandsInPockets'], ['rest_behind', 'ArmsBehindBack'], ['rest_folded', 'ArmsFolded']], NODS: Record<string, string> = { nod_1: 'm-gestic-listen-accept-01', nod_2: 'm-gestic-listen-accept-02', nod_3: 'm-gestic-listen-accept-03', nod_4: 'm-gestic-listen-accept-05', think_1: 'm-gestic-thoughtful-01' };
if (args.includes('--talk')) {
  const file = path.join(OUT, 'anims_ambient.bin'), raw = fs.readFileSync(file), old = readContainer(raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.length) as ArrayBuffer), blobs: Record<string, ArrayBufferView> = {}, filters: Record<string, BlobFilter> = {}, infos: Record<string, unknown>[] = [];
  const put = (info: Record<string, unknown>, rot: Int16Array, pel: ArrayBufferView, st: number) => { const i = infos.length; infos.push(info); blobs[`rot_${i}`] = rot; filters[`rot_${i}`] = { kind: 'delta', stride: st * 4, seg: rot.length }; blobs[`pel_${i}`] = pel; if (pel instanceof Int16Array) filters[`pel_${i}`] = { kind: 'delta', stride: 3, seg: pel.length }; };
  (old.meta.clips as { name: string }[]).forEach((c, i) => { if (!/^(talk|listen|rest|nod|think)_/.test(c.name)) put(c as never, (old.blobs.get(`rot_${i}`) as Int16Array).map((v) => Math.max(-32767, Math.min(32767, Math.round(v / 8) * 8))), old.blobs.get(`pel_${i}`)!, NUM_JOINTS); });
  for (const [n, f] of Object.entries(TALK)) { const c = standing(n, f, true); put({ ...c.info, body: true }, c.rot, c.pel, BODY_JOINTS.length); }
  for (const c of [...REST.map(([n, st]) => idling(n, st)), keyed(CLASPED), ...Object.entries(NODS).map(([n, f]) => standing(n, f))]) put({ ...c.info, body: true, ...(HELD.test(c.info.name as string) ? { arms: 'held' } : {}) }, c.rot, c.pel, BODY_JOINTS.length);
  const bin = writeContainer({ ...old.meta, packed: true, clips: infos, bodyJoints: BODY_JOINTS.map((j) => JOINTS[j].name), source: 'Microsoft Rocketbox (MIT), retargeted' }, blobs, filters), zlib = await import('node:zlib');
  console.log(`ambient: ${infos.length} clips, ${bin.length} bytes, brotli ${zlib.brotliCompressSync(bin).length} (before ${raw.length}, ${zlib.brotliCompressSync(raw).length})`); if (!args.includes('--dry')) fs.writeFileSync(file, bin); process.exit(0);
}
const clips: Out[] = [], bvh = (f: string, from = 0, to = Infinity) => { const t = fs.readFileSync(path.join(ACCAD, `${f}.bvh`), 'utf8'), step = Math.max(1, Math.round(1 / FPS / parseBvh(t, 0, 1).dt)); return parseBvh(t, from, to, step); },
  loop = (s: Spec) => { if (!s.accad) return strides(s, R.take(read(s.style, s.take ?? 'FW'), cal)); const RA = new Retargeter(rest, MAP_ACCAD); return strides(s, RA.take(bvh(s.accad, s.from, s.to), RA.calibrateAt(bvh(s.stand!), 5))); };
for (const s of SPECS) if ((!s.accad || ACCAD) && (!only || only.split(',').includes(s.name))) { const L = loop(s); if (s.upper) wear(L, loop({ ...s, style: s.upper })); const arc = s.carry ? carry(L.W, s.carry) : 0; if (s.carry && !s.carry.held) L.note += `, arms ${arc.toFixed(0)} deg`; clips.push(finish(s, L)); }
if (ACCAD) for (const [n, f] of [['start_a', 'Male1_B1_StandToWalk'], ['start_b', 'Female1_B01_StandToWalk']]) clips.push(firstStep(n, f));
// (three people: a fit man, a heavier one who pushes up on his arms, a woman; start and end picked on the hips' height and the trunk's line)
if (ACCAD) clips.push(rise('rise_prone_a', 'Male1', 'A1_Stand', ['A10_LieToCrouch', 2.5, 4.8], ['A7_Crouch', 3.8, 4.9]), rise('rise_prone_b', 'Male2', 'A1_Stand', ['A10_LieToCrouch', 0.95, 2.95], ['A7_Crouch', 2.75, 1.2]), rise('rise_prone_c', 'Female1', 'A01_Stand', ['A10_LieToCrouch', 0.9, 2.6], ['A07_Crouch', 3.0, 2.0]));
if (args.includes('--probe')) { clips.length = 0; for (const x of arg('probe', '').split(',')) { const [st, a, b] = x.split(':'); clips.push(idling(`probe_${st.replace(/([A-Z])/g, (c) => c.toLowerCase())}`, st, +(a ?? 0), +(b ?? 1e9))); } } // (to look at takes: --probe Heavyset,HandsInPockets:3:20 --to file.bin)
else if (BOX) { for (const [n, f] of Object.entries(STAND)) clips.push(standing(`stand_${n}`, f)); for (const c of [...KEYED, ...REACT, ...WONDERS, ...HABITS, ...STREET_FOOD, ...RALLY]) clips.push(keyed(c)); }
const blobs: Record<string, ArrayBufferView> = {}, filters: Record<string, BlobFilter> = {};
clips.forEach((c, i) => { blobs[`rot_${i}`] = c.rot; filters[`rot_${i}`] = { kind: 'delta', stride: BODY_JOINTS.length * 4, seg: c.rot.length }; blobs[`pel_${i}`] = c.pel; filters[`pel_${i}`] = { kind: 'delta', stride: 3, seg: c.pel.length }; });
const bin = writeContainer({ version: 2, source: '100STYLE (Mason, Starke, Komura 2022), CC BY 4.0; ACCAD Open Motion Project (The Ohio State University), CC BY 3.0; Microsoft Rocketbox, MIT; retargeted, looped and cleaned', numJoints: NUM_JOINTS, joints: BODY_JOINTS.map((j) => JOINTS[j].name), restPelvisHeight: R.rest[JI.pelvis].y, legLength: +(R.off[JI.calf_l].length() + R.off[JI.foot_l].length()).toFixed(5), clips: clips.map((c) => c.info) }, blobs, filters);
const zlib = await import('node:zlib'); console.log(`${clips.length} clips, ${bin.length} bytes, gzip ${zlib.gzipSync(bin, { level: 9 }).length}, brotli ${zlib.brotliCompressSync(bin).length}`);
if (!args.includes('--dry')) { fs.writeFileSync(arg('to', path.join(OUT, 'moves.bin')), bin); console.log('written'); }
