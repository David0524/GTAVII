/** Grown hair (docs/HAIR_PROGRESS.md): who has which haircut, and the skinned mesh for a head. */
import * as THREE from 'three/webgpu';
import { Scalp, type HeadSurface } from './scalp';
import { groomSteps, type Groom } from './groom';
import { STYLES, type StyleId } from './styles';
import { groomMaterial, POS_SCALE, type HairLook } from './material';
import { SHADOW_ONLY_LAYER } from '../../render/warmup';
export { loadHairAtlas, setHairHashed } from './material';

export interface HairSheet { style: StyleId; color: string; /** share of grey strands, 0..1 */ grey?: number; greyColor?: string; /** more grey at the temples, 0..1 */ temples?: number; front?: number; shine?: number }
/** the pilots; ?oldhair draws the hair as it was */
const CAST: Record<string, HairSheet> = {
  'char.mi_sook_baek': { style: 'perm', color: '#211713', grey: 0.03 },
  'char.delphine_moore': { style: 'crop', color: '#2c1c14' },
  // (measured on a portrait: iron grey is a fifth as bright as the skin beside it, its dark hairs a twentieth, its light ones over half)
  'char.nick_varelas': { style: 'back', color: '#26221f', grey: 0.53, temples: 0.25, greyColor: '#8f8a85' },
  // the lead's: an early-seventies cut, thick and dark with a wave, parted on his left, the tops of the ears covered
  'char.teddy_arce': { style: 'parted', color: '#1c1613', grey: 0.02, temples: 0.07, greyColor: '#8f8a84' },
  'char.carl_mayhew': { style: 'combover', color: '#8d7450', grey: 0.42, greyColor: '#b3aba0' },
  'char.bernard_ostrow': { style: 'fringe', color: '#bdb8af', grey: 0.85, greyColor: '#f4f0e8' },
};
/** cuts grown but not yet approved: only with ?hairdraft. (Wurtz's crew cut waits for his own head: the borrowed one has dark hair painted on its skin) */
const DRAFT: Record<string, HairSheet> = {
  'char.howard_lisle': { style: 'side', color: '#6e6c6a', grey: 0.8, greyColor: '#c9c7c4' },
  'char.vic_prentiss': { style: 'pomp', color: '#2e2420', grey: 0.03 },
  'char.jimmy_brannock': { style: 'collar', color: '#4a3323', grey: 0 },
  'char.delroy_tate': { style: 'cropman', color: '#1c1612', grey: 0.04, temples: 0.3, greyColor: '#8f8a84' },
};
if (typeof location !== 'undefined' && /[?&]hairdraft/.test(location.search)) Object.assign(CAST, DRAFT);
/** a film rendered slower than it plays sets __filmTime (s), so the hair moves at the film's speed (tools/hair/film.ts) */
const clock = () => (globalThis as { __filmTime?: number }).__filmTime ?? performance.now() / 1000;
const OLD = typeof location !== 'undefined' && /[?&]oldhair/.test(location.search);
export function hairSheet(hero: string | undefined): HairSheet | null { return OLD || !hero ? null : CAST[hero] ?? CAST[`char.${hero}`] ?? (hero === 'delphine' ? CAST['char.delphine_moore'] : hero === 'nick' ? CAST['char.nick_varelas'] : hero === 'teddy' ? CAST['char.teddy_arce'] : null); }

const lin = (h: string) => new THREE.Vector3(...([1, 3, 5].map((i) => { const c = parseInt(h.slice(i, i + 2), 16) / 255; return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; }) as [number, number, number]));
export interface HairOpts { seed: number; skeleton: THREE.Skeleton; bindMatrix: THREE.Matrix4; headJ: number; neckJ: number; press?: (pos: Float32Array) => void }
let low = false;
export function setHairLow(on: boolean) { low = on; }
/** the haircut at four distances: full, from about 2 m, 7 m and 25 m (metres a pixel covers, so any lens or window works) */
const DETAIL = [1, 0.13, 0.02, 0.005], DETAIL_LOW = [0.3, 0.13, 0.02, 0.005], SWITCH = [0.0011, 0.0045, 0.016];

function mesh(g: Groom, sc: Scalp, look: HairLook, o: HairOpts): THREE.SkinnedMesh {
  // under a hat only the strands are pressed: the scalp's tone lies on the skin and can't come through, and pressed into it, it left
  // a strip of bare scalp under the hat's edge
  if (o.press) { const p0 = Float32Array.from(g.position); o.press(g.position); for (let v = 0; v < g.vertexCount; v++) if (g.hA[v * 4 + 3] > 0.5) for (let c = 0; c < 3; c++) g.position[v * 3 + c] = p0[v * 3 + c]; }
  const n = g.vertexCount, sj = new Uint8Array(n * 4), sw = new Float32Array(n * 4);
  // the head carries it; under the ears it eases onto the neck
  for (let v = 0; v < n; v++) { const k = Math.min(0.45, Math.max(0, (sc.eyeY - 0.055 - g.position[v * 3 + 1]) / 0.12)); sj[v * 4] = o.headJ; sj[v * 4 + 1] = o.neckJ; sw[v * 4] = 1 - k; sw[v * 4 + 1] = k; }
  // 32 bytes a vertex. Positions are 16-bit fractions of POS_SCALE round the head (0.01 mm steps); the bind matrix puts them back
  const pos = new Int16Array(n * 4), c0 = sc.c; for (let v = 0; v < n; v++) for (let c = 0; c < 3; c++) pos[v * 4 + c] = Math.round(Math.min(1, Math.max(-1, (g.position[v * 3 + c] - c0[c]) / POS_SCALE)) * 32767);
  const nrm = new Int8Array(n * 4), tan = new Int8Array(n * 4), uv = new Uint16Array(n * 2), hA = new Uint8Array(n * 4), wt = new Uint8Array(n * 4), q = (x: number, k: number) => Math.round(Math.min(1, Math.max(0, x)) * k);
  for (let v = 0; v < n; v++) {
    for (let c = 0; c < 3; c++) { nrm[v * 4 + c] = Math.round(g.normal[v * 3 + c] * 127); tan[v * 4 + c] = Math.round(g.tangent[v * 3 + c] * 127); } tan[v * 4 + 3] = 127;
    for (let c = 0; c < 2; c++) uv[v * 2 + c] = q(g.uv[v * 2 + c], 65535);
    for (let c = 0; c < 4; c++) hA[v * 4 + c] = q(g.hA[v * 4 + c], 255);
    wt[v * 4 + 1] = q(sw[v * 4 + 1], 255); wt[v * 4] = 255 - wt[v * 4 + 1];
  }
  const geo = new THREE.BufferGeometry(), at = (k: string, a: THREE.TypedArray, s: number, norm = false) => geo.setAttribute(k, new THREE.BufferAttribute(a, s, norm));
  at('position', pos, 4, true); at('normal', nrm, 4, true); at('uv', uv, 2, true); at('tangent', tan, 4, true); at('hA', hA, 4, true); at('skinIndex', sj, 4); at('skinWeight', wt, 4, true);
  geo.setIndex(new THREE.BufferAttribute(n < 65536 ? Uint16Array.from(g.index) : g.index, 1)); geo.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1.5);
  const m = new THREE.SkinnedMesh(geo, groomMaterial()); m.bind(o.skeleton, o.bindMatrix.clone().multiply(new THREE.Matrix4().makeTranslation(...c0)).multiply(new THREE.Matrix4().makeScale(POS_SCALE, POS_SCALE, POS_SCALE))); m.name = 'hairGroom'; m.frustumCulled = false; m.castShadow = false; m.receiveShadow = true; m.userData.hair = look;
  return m;
}

/** a mesh only the shadow cameras see */
function mesh2(m: THREE.SkinnedMesh, o: HairOpts): THREE.SkinnedMesh {
  const s = new THREE.SkinnedMesh(m.geometry, m.material); s.bind(o.skeleton, m.bindMatrix); s.frustumCulled = false; s.castShadow = true; s.receiveShadow = false; s.layers.set(SHADOW_ONLY_LAYER); s.userData.hair = m.userData.hair; return s;
}

/** builds in slices (slice.ts): the caller drives it a few ms a frame. One of the meshes shows at a time (`view`, before each draw) */
export function* hairMeshSteps(head: HeadSurface, sheet: HairSheet, o: HairOpts): Generator<void, { meshes: THREE.SkinnedMesh[]; view: (renderer: unknown, camera: THREE.Camera) => void }> {
  const sc = new Scalp(head); yield;
  const st = STYLES[sheet.style](); if (sheet.front) st.front = (st.front ?? 0) + sheet.front;
  const look: HairLook = { color: lin(sheet.color), greyColor: lin(sheet.greyColor ?? '#b4b0aa'), look: new THREE.Vector4(sheet.grey ?? 0, sheet.shine ?? st.shine, st.coil, sheet.temples ?? 0), sway: new THREE.Vector3(), turn: new THREE.Vector3(), pivot: new THREE.Vector3() };
  const only = typeof location !== 'undefined' ? new URLSearchParams(location.search).get('hairlod') : null, meshes: THREE.SkinnedMesh[] = [];
  for (const detail of low ? DETAIL_LOW : DETAIL) { const g: Groom = yield* groomSteps(sc, st, { seed: o.seed, detail }); yield; const m = mesh(g, sc, look, o); m.visible = !meshes.length; m.name += meshes.length || ''; meshes.push(m); yield; }
  // shadows never come from the close-up hair: the 3 m version casts them, from far off the far one
  const caster = meshes.slice(1, 3).map((m, i) => { const s = mesh2(m, o); s.name = `hairShadow${i + 1}`; return s; });
  let level = only ? +only : 0; const show = () => { meshes.forEach((m, i) => { m.visible = i === level; }); caster[0].visible = level < 2; caster[1].visible = level >= 2; }; show();
  // the tips trail the head: a damped spring on where the head bone was, in the mesh's own axes
  const bone = o.skeleton.bones[o.headJ], now = new THREE.Vector3(), lag = new THREE.Vector3(), vel = new THREE.Vector3(), f = new THREE.Vector3(), inv = new THREE.Matrix4(), max = (st.sway ?? 0) / 1000; let t0 = -1;
  // turning: a second damped spring on which way the head faces (about 2 swings a second, dying out in one or two)
  const qN = new THREE.Quaternion(), qL = new THREE.Quaternion(), dq = new THREE.Quaternion(), om = new THREE.Vector3(), er = new THREE.Vector3(), ax = new THREE.Vector3(), TK = 170, TC = 9.5;
  const angle = (a: THREE.Quaternion, b: THREE.Quaternion, out: THREE.Vector3) => { dq.copy(a).multiply(ax2.copy(b).invert()); if (dq.w < 0) dq.set(-dq.x, -dq.y, -dq.z, -dq.w); const h = Math.hypot(dq.x, dq.y, dq.z), k = h > 1e-7 ? (2 * Math.atan2(h, dq.w)) / h : 2; return out.set(dq.x * k, dq.y * k, dq.z * k); }, ax2 = new THREE.Quaternion();
  const view = (renderer: unknown, camera: THREE.Camera) => {
    const cam = camera as THREE.PerspectiveCamera; if (!cam.isPerspectiveCamera) return; // (shadow cameras)
    const t = clock(); if (t < t0) t0 = -1; // (the film's clock starts over)
    const dt = Math.min(0.05, t - t0); if (dt < 0.002) return;
    now.setFromMatrixPosition(bone.matrixWorld);
    const h = (renderer as { domElement?: HTMLCanvasElement }).domElement?.height || 1080, mpp = (now.distanceTo(f.setFromMatrixPosition(cam.matrixWorld)) * 2 * Math.tan(THREE.MathUtils.degToRad(cam.fov) / 2)) / (h * (cam.zoom || 1));
    if (!only) { const want = mpp < SWITCH[0] ? 0 : mpp < SWITCH[1] ? 1 : mpp < SWITCH[2] ? 2 : 3, edge = SWITCH[want > level ? want - 1 : want]; if (want !== level && Math.abs(mpp - edge) > edge * 0.08) { level = want; show(); } }
    qN.setFromRotationMatrix(bone.matrixWorld);
    if (!max || level >= 2) { t0 = t; qL.copy(qN); om.set(0, 0, 0); look.sway.set(0, 0, 0); look.turn.set(0, 0, 0); return; }
    if (t0 < 0 || t - t0 > 0.4 || lag.distanceTo(now) > 0.5) { lag.copy(now); vel.set(0, 0, 0); qL.copy(qN); om.set(0, 0, 0); }
    else for (let k = 0; k < 4; k++) { const s = dt / 4; f.copy(now).sub(lag).multiplyScalar(420).addScaledVector(vel, -16); vel.addScaledVector(f, s); lag.addScaledVector(vel, s);
      angle(qN, qL, er); om.addScaledVector(er, TK * s).addScaledVector(om, -TC * s); const w = om.length() * s; if (w > 1e-6) qL.premultiply(dq.setFromAxisAngle(ax.copy(om).normalize(), w)); }
    t0 = t; f.copy(lag).sub(now).multiplyScalar(0.35); const l = max * Math.tanh(f.length() / max); // (it eases into the cut's own limit, no stop)
    look.sway.copy(f).transformDirection(inv.copy(meshes[0].matrixWorld).invert()).multiplyScalar(l);
    // the hair is behind the head by `er`: that arc, at 10 cm from the neck's axis, no longer than the cut allows
    angle(qL, qN, er); const arc = er.length() * 0.1; if (arc > 1e-6) er.multiplyScalar((max * Math.tanh(arc / max)) / arc);
    const e1 = er.length(); look.turn.copy(er); if (e1 > 1e-6) look.turn.transformDirection(inv).multiplyScalar(e1); look.pivot.copy(now).applyMatrix4(inv);
  };
  return { meshes: [...meshes, ...caster], view };
}
