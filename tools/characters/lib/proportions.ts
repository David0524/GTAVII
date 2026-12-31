/**
 * A person's proportions as they stand in the game, against a body survey. Sizes: ANSUR II (US Army 2012, 4,082 men and 1,986 women, public domain,
 * openlab.psu.edu/ansur2), each person's measure over their own stature; head height: ANSUR 1988 (NATICK/TR-89/044, H30 menton to top of head, 1,774 men
 * and 2,208 women). Posture: craniovertebral angle, the line from the 7th neck vertebra to the ear against level (upright adults about 50 +- 5 degrees).
 * The survey is of soldiers: fitter and younger than a street. It tells what is a human being, not who walks on Broadway.
 */
import * as THREE from 'three/webgpu';
import { BodyModel } from '../../../src/characters/body/BodyModel'; import { JOINT_INDEX as JI } from '../../../src/characters/rig'; import { formatReady } from '../../../src/characters/format';
import { AnimLibrary } from '../../../src/characters/anim/AnimLibrary'; import { registerAuthored } from '../../../src/characters/anim/authored'; import { Character } from '../../../src/characters/Character';
import { leadHead } from '../../../src/characters/index'; import { castBuild } from '../../../src/characters/cast'; import { HEROES } from '../../../src/characters/heroes'; import { HeadLibrary, fitHead } from '../../../src/characters/heads/rocketbox';
import { generateAppearance, type Appearance } from '../../../src/characters/body/appearance';
import { computeFields, PART } from '../../../src/characters/build/fields';
type M = [number, number]; // mean, standard deviation
/** [men, women] */
export const SURVEY: Record<string, [M, M]> = {
  heads: [[7.57, 0.33], [7.49, 0.33]], // stature / head height
  frontNeck: [[0.37, 0.09], [0.38, 0.09]], // chin to the notch between the collarbones, over head height: stature - head height - suprasternale height (means; spread from the parts)
  neckCirc: [[0.2267, 0.0156], [0.2027, 0.0122]], // at the larynx
  bideltoid: [[0.2909, 0.0184], [0.2767, 0.0171]], // widest over the upper arms, arms hanging
  acromion: [[0.8203, 0.0096], [0.8198, 0.0087]], // height of the shoulder point
  slope: [[0.0436, 0.0078], [0.0372, 0.0080]], // 7th vertebra above the shoulder point
  chestDepth: [[0.1446, 0.0147], [0.1520, 0.0165]], chestBreadth: [[0.1649, 0.0102], [0.1655, 0.0110]],
  waistDepth: [[0.1355, 0.0196], [0.1309, 0.0192]], hipBreadth: [[0.1970, 0.0129], [0.2174, 0.0153]],
  foot: [[0.1544, 0.0052], [0.1513, 0.0053]], hand: [[0.1101, 0.0042], [0.1112, 0.0047]],
  cva: [[50, 5], [50, 5]],
};
let body: BodyModel, lib: AnimLibrary, heads: HeadLibrary, fsx: typeof import('node:fs');
export async function initProportions(fs: typeof import('node:fs')) {
  if (body) return; fsx = fs; (globalThis as { fetch: unknown }).fetch = async (u: string) => (fs.existsSync(u) ? new Response(fs.readFileSync(u)) : new Response('', { status: 404 }));
  THREE.TextureLoader.prototype.load = function () { return new THREE.Texture(); } as never; THREE.TextureLoader.prototype.loadAsync = async function () { return new THREE.Texture(); } as never; await formatReady();
  const ab = (f: string) => { const b = fs.readFileSync(f); return b.buffer.slice(b.byteOffset, b.byteOffset + b.length) as ArrayBuffer; };
  body = new BodyModel(ab('public/characters/body.bin')); lib = new AnimLibrary(); lib.addContainer(ab('public/characters/anims.bin')); if (!process.env.STOCK) lib.addContainer(ab('public/characters/moves.bin')); /* the captured takes, as the game loads them */ registerAuthored(lib); heads = await new HeadLibrary('public/characters/rb/').init();
}
export interface Row { who: string; male: boolean; stature: number; v: Record<string, number>; z: Record<string, number>; note: string }
function hullOf(p: number[][]) { p.sort((a, b) => a[0] - b[0] || a[1] - b[1]); const cr = (o: number[], a: number[], b: number[]) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]), half = (q: number[][]) => { const h: number[][] = []; for (const x of q) { while (h.length > 1 && cr(h[h.length - 2], h[h.length - 1], x) <= 0) h.pop(); h.push(x); } h.pop(); return h; };
  const hull = [...half(p), ...half([...p].reverse())]; return hull.reduce((g, a, i) => { const b = hull[(i + 1) % hull.length]; return g + Math.hypot(a[0] - b[0], a[1] - b[1]); }, 0); }
/** who: a lead or cast id, or a street person's seed; pool: the head from the pool that a near street person draws, else the generated one */
export async function proportions(who: number | string, o: { pool?: boolean; seconds?: number; /** tries another body */ tweak?: (a: Appearance) => Appearance; track?: (t: number, r: number[]) => void } = {}): Promise<Row> {
  const cast = typeof who === 'string' && !HEROES[who] ? ['principals', 'secondary', 'side'].flatMap((f) => JSON.parse(fsx.readFileSync(`src/characters/test/fixtures/cast_${f}.json`, 'utf8'))).find((e: { id: string }) => e.id === who) : null;
  const build = typeof who === 'string' ? (HEROES[who] ? HEROES[who]() : castBuild(cast)) : undefined;
  const ch = new Character(body, lib, (typeof who === 'string' ? { seed: 1, ...(HEROES[who] ? { hero: who } : {}) } : { seed: who }) as never, { lod: 3, ...(build ? { build } : {}), ...(o.tweak && !build ? { appearance: o.tweak(generateAppearance(who as number)) } : {}) } as never), app = ch.appearance, male = app.sex >= 0.5;
  for (let i = 0; i < (o.seconds ?? 3) * 60; i++) { ch.setLocomotion({ velocity: [0, 0, 0], grounded: true, heading: 0, mode: 'walk' }); ch.update(1 / 60);
    if (o.track && i % 30 === 0) { ch.object.updateMatrixWorld(true); const b = (ch as unknown as { bones: THREE.Bone[] }).bones, w = (nm: string) => new THREE.Vector3().setFromMatrixPosition(b[JI[nm]].matrixWorld), up = new THREE.Vector3(0, 1, 0).applyQuaternion(b[JI.Head].getWorldQuaternion(new THREE.Quaternion()).multiply(new THREE.Quaternion().setFromRotationMatrix((ch as unknown as { skeleton: THREE.Skeleton }).skeleton.boneInverses[JI.Head]))); const mid = w('upperarm_l').add(w('upperarm_r')).multiplyScalar(0.5); o.track(i / 60, [w('Head').sub(mid).z * 100, Math.asin(up.z) * 57.3, Math.asin(up.x) * 57.3]); } }
  ch.object.updateMatrixWorld(true);
  const own0 = typeof who === 'string' || o.pool, sh = body.evaluate({ ...app.body, ...(own0 ? { headOwn: 1 } : {}), stature: app.stature }), bones = (ch as unknown as { bones: THREE.Bone[] }).bones, F = computeFields(body, sh), n = sh.pos.length / 3, J = sh.joints;
  // the naked body in the pose: its own weights, on the drawn skeleton (whose rest joints stand `lift` higher in shoes)
  const inv = (ch as unknown as { skeleton: THREE.Skeleton }).skeleton.boneInverses, lift = new THREE.Vector3().setFromMatrixPosition(inv[JI.pelvis].clone().invert()).y - J[JI.pelvis * 3 + 1];
  const mat = bones.map((b, j) => new THREE.Matrix4().multiplyMatrices(b.matrixWorld, inv[j] ?? new THREE.Matrix4())), v = new THREE.Vector3(), t = new THREE.Vector3(), Q = new Float32Array(n * 3);
  const skin = (x: number, y: number, z: number, js: ArrayLike<number>, ws: ArrayLike<number>, o0: number, out: THREE.Vector3) => { out.set(0, 0, 0); let s = 0; for (let c = 0; c < 4; c++) { const w = ws[o0 + c]; if (!w) continue; s += w; out.addScaledVector(t.set(x, y + lift, z).applyMatrix4(mat[js[o0 + c]]), w); } return out.divideScalar(s || 1); };
  for (let k = 0; k < n; k++) { skin(sh.pos[k * 3], sh.pos[k * 3 + 1], sh.pos[k * 3 + 2], body.skinJ, body.skinW, k * 4, v); Q[k * 3] = v.x; Q[k * 3 + 1] = v.y; Q[k * 3 + 2] = v.z; }
  const ids = new Set<number>(); { const I = body.indices('body', 0); for (let i = 0; i < I.length; i++) ids.add(body.splitSrc[I[i]]); }
  const torso = [...ids].filter((k) => F.part[k] === PART.torso), neck = [...ids].filter((k) => F.part[k] === PART.neck), P = sh.pos, R = (k: number, c: number) => P[k * 3 + c], H = app.stature;
  const jr = (nm: string) => [J[JI[nm] * 3], J[JI[nm] * 3 + 1], J[JI[nm] * 3 + 2]], jw = (nm: string) => new THREE.Vector3().setFromMatrixPosition(bones[JI[nm]].matrixWorld);
  // the head as drawn
  const own = typeof who === 'string' ? (HEROES[who] ? heads.lead(leadHead(({ 'char.teddy_arce': 'teddy', 'char.delphine_moore': 'delphine', 'char.nick_varelas': 'nick' } as Record<string, string>)[who])) : heads.lead(`lead_cast_${who.replace(/^char\./, '')}`))?.id : undefined;
  const hid = own ?? (typeof who === 'string' || o.pool ? heads.pick(app, new Set()) : null); let top = -9, chin = 9, ear = new THREE.Vector3(), note = 'generated head', eye = new THREE.Vector3();
  if (hid) {
    const h = await heads.load(hid), fit = fitHead(h, J), lm = h.meta.landmarks, ey = (lm.LEye[1] + lm.REye[1]) / 2, ez = (lm.LEye[2] + lm.REye[2]) / 2, cx = (lm.LEye[0] + lm.REye[0]) / 2; note = hid; let xm = 0, et: [number, number, number] | null = null;
    for (let q = 0; q < h.kind.length; q++) { if (h.kind[q]) continue; const x = h.pos[q * 3] - cx, y = h.pos[q * 3 + 1], z = h.pos[q * 3 + 2]; if (y > top) top = y; if (Math.abs(x) < 0.012 && z > ez - 0.012 && y > ey - 0.17) chin = Math.min(chin, y); if (x > xm && Math.abs(y - ey) < 0.05 && z < ez - 0.04) { xm = x; et = [h.pos[q * 3], y, z]; } }
    const m = (p: [number, number, number]) => fit.map(...p); top = m([0, top, 0])[1]; chin = m([0, chin, 0])[1]; ear.set(...m(et ?? [cx, ey, ez - 0.09])); eye.set(...m([cx, ey, ez]));
  } else {
    const hd = [...ids].filter((k) => F.part[k] === PART.head), e = [(jr('eye_l')[0] + jr('eye_r')[0]) / 2, jr('eye_l')[1], jr('eye_l')[2]]; let xm = 0, kE = hd[0];
    for (const k of hd) { top = Math.max(top, R(k, 1)); if (Math.abs(R(k, 0)) < 0.008 && R(k, 2) > e[2] - 0.02 && R(k, 1) > e[1] - 0.16) chin = Math.min(chin, R(k, 1)); if (R(k, 0) > xm && Math.abs(R(k, 1) - e[1]) < 0.05 && R(k, 2) < e[2] - 0.04) { xm = R(k, 0); kE = k; } } ear.set(R(kE, 0), R(kE, 1), R(kE, 2)); eye.set(e[0], e[1], e[2]);
  }
  const hh = top - chin, HM = mat[JI.Head]; for (const p of [ear, eye]) { p.y += lift; p.applyMatrix4(HM); }
  // the notch between the collarbones: on the front midline, the point furthest behind the line from the throat to the breastbone
  const mid = [...torso, ...neck].filter((k) => Math.abs(R(k, 0)) < 0.012 && R(k, 2) > jr('neck_01')[2] + 0.01).sort((a, b) => R(b, 1) - R(a, 1)), yT = jr('neck_01')[1] + 0.05, yB = jr('spine_03')[1] + 0.02;
  const near = (y: number) => mid.reduce((a, b) => (Math.abs(R(b, 1) - y) < Math.abs(R(a, 1) - y) ? b : a)), kT = near(yT), kB = near(yB); let notch = kT, far = -1;
  for (const k of mid) { const u = (R(k, 1) - R(kB, 1)) / (R(kT, 1) - R(kB, 1)); if (u <= 0.05 || u >= 0.95) continue; const d = R(kB, 2) + (R(kT, 2) - R(kB, 2)) * u - R(k, 2); if (d > far) { far = d; notch = k; } }
  /** girth of the section at height y: the convex hull round it */
  const section = (set: number[], y: number, band: number) => { const p = set.filter((k) => Math.abs(R(k, 1) - y) < band).map((k) => [R(k, 0), R(k, 2)]); p.sort((a, b) => a[0] - b[0] || a[1] - b[1]); const cr = (o1: number[], a: number[], b: number[]) => (a[0] - o1[0]) * (b[1] - o1[1]) - (a[1] - o1[1]) * (b[0] - o1[0]);
    const half = (q: number[][]) => { const h: number[][] = []; for (const x of q) { while (h.length > 1 && cr(h[h.length - 2], h[h.length - 1], x) <= 0) h.pop(); h.push(x); } h.pop(); return h; }; const hull = [...half(p), ...half([...p].reverse())]; let g = 0; hull.forEach((a, i) => { const b = hull[(i + 1) % hull.length]; g += Math.hypot(a[0] - b[0], a[1] - b[1]); });
    const x = p.map((q) => q[0]), z = p.map((q) => q[1]); return { girth: g, w: Math.max(...x) - Math.min(...x), d: Math.max(...z) - Math.min(...z) }; };
  // the neck square to its own axis, as a tape lies: the smallest girth between a third and two thirds of the way up
  const neckGirth = () => {
    const a = new THREE.Vector3(...jr('neck_01') as [number, number, number]), b = new THREE.Vector3(...jr('Head') as [number, number, number]), ax = b.clone().sub(a), L = ax.length(); ax.divideScalar(L); const u = new THREE.Vector3(1, 0, 0), w = new THREE.Vector3().crossVectors(u, ax).normalize(), I = body.indices('body', 0); let best = { girth: 9 };
    for (let t0 = 0.3; t0 <= 0.75; t0 += 0.05) {
      const pts: number[][] = []; for (let i = 0; i < I.length; i += 3) { const tr3 = [0, 1, 2].map((e) => body.splitSrc[I[i + e]]); if (!tr3.some((k) => F.part[k] === PART.neck || F.part[k] === PART.torso || F.part[k] === PART.head)) continue; const q3 = tr3.map((k) => new THREE.Vector3(R(k, 0), R(k, 1), R(k, 2)).sub(a)), d = q3.map((x) => x.dot(ax) - L * t0);
        for (let e = 0; e < 3; e++) { const g = (e + 1) % 3; if (d[e] * d[g] < 0) { const x = q3[e].clone().lerp(q3[g], d[e] / (d[e] - d[g])); if (Math.hypot(x.dot(u), x.dot(w)) < 0.13) pts.push([x.dot(u), x.dot(w)]); } } }
      const g = hullOf(pts); if (g && g < best.girth) best = { girth: g }; }
    return best; };
  const yn = R(notch, 1), nk = neckGirth(), tr = torso.filter((k) => Math.abs(R(k, 0)) < Math.abs(jr('upperarm_l')[0]) * 0.95);
  const chest = (() => { let b = section(tr, 0.72 * H, 0.012); for (let y = 0.69; y <= 0.77; y += 0.01) { const c = section(tr, y * H, 0.012); if (c.d > b.d) b = c; } return b; })(), waist = section(torso, jr('spine_01')[1] + 0.03, 0.012), hip = section([...ids].filter((k) => F.part[k] === PART.torso || F.part[k] === PART.legL || F.part[k] === PART.legR), jr('thigh_l')[1] - 0.04, 0.015);
  // standing: the width over the hanging arms, the shoulder point (the top of the shoulder over the arm's joint), the 7th vertebra (the back of the neck's root)
  let bd = 0; for (const s of [1, -1]) { let x = 0; for (const k of ids) if ((F.part[k] === PART.armL || F.part[k] === PART.armR) && F.armS[k] < 0.45 && Q[k * 3] * s > x) x = Q[k * 3] * s; bd += x; }
  const base = Math.min(...[...ids].filter((k) => R(k, 1) < 0.02).map((k) => Q[k * 3 + 1])); // (its bare soles, in shoes: heights are taken from there)
  let ac = 0; for (const s of ['l', 'r']) { const j = jw(`upperarm_${s}`); let y = 0; for (const k of ids) if (Math.hypot(Q[k * 3] - j.x, Q[k * 3 + 2] - j.z) < 0.018 && Q[k * 3 + 1] > y && F.part[k] !== PART.head) y = Q[k * 3 + 1]; ac += (y - base) / 2; }
  const back = [...torso, ...neck].filter((k) => Math.abs(R(k, 0)) < 0.012 && R(k, 2) < jr('neck_01')[2]), c7r = back.reduce((a, b) => (Math.abs(R(b, 1) - (jr('neck_01')[1] - 0.005)) < Math.abs(R(a, 1) - (jr('neck_01')[1] - 0.005)) ? b : a)), c7 = new THREE.Vector3(Q[c7r * 3], Q[c7r * 3 + 1], Q[c7r * 3 + 2]);
  const arm = jw('upperarm_l').add(jw('upperarm_r')).multiplyScalar(0.5), fwd = new THREE.Vector3(0, 0, 1); { const a = jw('upperarm_l').sub(jw('upperarm_r')); a.y = 0; a.normalize(); fwd.set(-a.z, 0, a.x); if (fwd.z < 0) fwd.negate(); }
  const e2 = ear.clone(); { const hx = new THREE.Vector3().setFromMatrixColumn(bones[JI.Head].matrixWorld, 0); void hx; } const dEar = e2.clone().sub(c7).dot(fwd), q = new THREE.Quaternion().setFromRotationMatrix(HM), upv = new THREE.Vector3(0, 1, 0).applyQuaternion(q), rt = new THREE.Vector3().crossVectors(fwd, new THREE.Vector3(0, 1, 0));
  const ft = body.evaluate({ ...app.body, stature: app.stature }).landmarks, vals: Record<string, number> = {
    heads: H / hh, frontNeck: (chin - yn) / hh, neckCirc: nk.girth / H, bideltoid: bd / H, acromion: ac / H, slope: (c7.y - base - ac) / H, chestDepth: chest.d / H, chestBreadth: chest.w / H, waistDepth: waist.d / H, hipBreadth: hip.w / H,
    foot: (() => { const p = [...ids].filter((k) => F.part[k] === PART.legL && R(k, 1) < 0.09).map((k) => [R(k, 0), R(k, 2)]); let m = 0; for (const a of p) for (const b of p) m = Math.max(m, Math.hypot(a[0] - b[0], a[1] - b[1])); return m; })() / H, hand: Math.hypot(...[0, 1, 2].map((c) => ft.hand_tip_l[c] - jr('hand_l')[c])) / H, cva: Math.atan2(e2.y - c7.y, dEar) * 57.3,
    earFwd: e2.clone().sub(arm).dot(fwd) * 100, pitch: Math.asin(Math.max(-1, Math.min(1, upv.dot(fwd)))) * 57.3, roll: Math.asin(Math.max(-1, Math.min(1, upv.dot(rt)))) * 57.3 };
  const z: Record<string, number> = {}; for (const [k, s] of Object.entries(SURVEY)) { const [m, sd] = s[male ? 0 : 1]; z[k] = (vals[k] - m) / sd; }
  ch.dispose(); return { who: typeof who === 'string' ? who.replace('char.', '') : `seed ${who} (${app.age})`, male, stature: H, v: vals, z, note };
}
