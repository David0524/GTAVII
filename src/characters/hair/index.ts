/** Grown hair (docs/HAIR_PROGRESS.md): who has which haircut, and the skinned mesh for a head. */
import * as THREE from 'three/webgpu';
import { Scalp, type HeadSurface } from './scalp';
import { groomSteps, type Groom } from './groom';
import { beardSteps, type BeardOn } from './beard';
import { STYLES, type StyleId } from './styles';
import { groomMaterial, wantHairAtlas, POS_SCALE, type HairLook } from './material';
import { gustAt } from '../../world/gusts';
import { SHADOW_ONLY_LAYER } from '../../render/warmup';
export { loadHairAtlas, setHairAtlasBase, setHairHashed } from './material';

export interface HairSheet { style: StyleId; color: string; /** share of grey strands, 0..1 */ grey?: number; greyColor?: string; /** more grey at the temples, 0..1 */ temples?: number; front?: number; /** the whole line this much lower, mm: a borrowed head whose own short hair is modelled on */ low?: number; /** the scalp's tone stands this much higher, mm: over a borrowed head's own modelled hair */ up?: number; shine?: number }
/** the written cast, from their sheets; ?oldhair draws the hair as it was. (Wurtz (crew), Teague, Poole and Vane (side) wait for heads of their own: the borrowed ones have dark hair painted on the skin) */
const CAST: Record<string, HairSheet> = {
  'char.mi_sook_baek': { style: 'perm', color: '#211713', grey: 0.03 },
  'char.delphine_moore': { style: 'crop', color: '#2c1c14' },
  'char.delroy_tate': { style: 'cropman', color: '#1c1612', grey: 0.04, temples: 0.3, greyColor: '#8f8a84' },
  // ---- men
  'char.howard_lisle': { style: 'side', color: '#6e6c6a', grey: 0.8, greyColor: '#c9c7c4' },
  'char.vic_prentiss': { style: 'pomp', color: '#2e2420' },
  'char.jimmy_brannock': { style: 'collar', color: '#4a3323', grey: 0 },
  'char.jung_ho_baek': { style: 'side', color: '#141212', grey: 0.02 },
  'char.ray_bauer': { style: 'pomp', color: '#121111', grey: 0.02, temples: 0.25, shine: 0.55 },
  'char.lonnie_gage': { style: 'pomp', color: '#2a211c', grey: 0.03, shine: 0.6, front: 7 },
  'char.luis_navarro': { style: 'side', color: '#1c1614', grey: 0 },
  'char.yiannis_doukas': { style: 'curls', color: '#241d1a', grey: 0.22, greyColor: '#8f8a84' },
  'char.dwayne_little': { style: 'afro', color: '#1a120e' },
  'char.rizo_147': { style: 'cropman', color: '#1b1411', low: 13 },
  'char.gus_wilkie': { style: 'crew', color: '#4a4540', grey: 0.7, greyColor: '#a5a19b' },
  'char.otto_krause': { style: 'crew', color: '#8a8680', grey: 0.92, greyColor: '#e6e2da' },
  'char.ignatz_hallisey': { style: 'crew', color: '#8a8680', grey: 0.94, greyColor: '#eeeae2' },
  'char.walter_hollis': { style: 'crew', color: '#8a8680', grey: 0.92, greyColor: '#ece8e0' },
  'char.janos_tibor': { style: 'crew', color: '#4a4643', grey: 0.7, greyColor: '#a19c96' },
  'char.ezekiel_barber': { style: 'cropman', color: '#8a8680', grey: 0.9, greyColor: '#e4e0d8' },
  'char.hector_villalba': { style: 'back', color: '#1e1918', grey: 0.12, temples: 0.2, greyColor: '#8f8a84', shine: 0.55 },
  'char.manny_soto': { style: 'back', color: '#221b1a', grey: 0.08, temples: 0.4, greyColor: '#8f8a84', shine: 0.55 },
  'char.pat_kearney': { style: 'back', color: '#2c2926', grey: 0.62, greyColor: '#a09b95', front: 6 },
  'char.stavros_kallis': { style: 'back', color: '#77736d', grey: 0.85, greyColor: '#d0ccc4' },
  'char.gordon_whitlock': { style: 'side', color: '#75624a', grey: 0.5, greyColor: '#a9a08e' },
  'char.harold_cho': { style: 'side', color: '#1a1614', grey: 0.02 },
  'char.walter_feeney': { style: 'side', color: '#4a4643', grey: 0.72, greyColor: '#a9a49e' },
  'char.pier17_detective': { style: 'side', color: '#2b231e', grey: 0 },
  'char.marty_fence': { style: 'side', color: '#30261f', grey: 0.25, greyColor: '#8f8a84', front: 7 },
  'char.ricky_vail': { style: 'collar', color: '#8f7850', grey: 0, shine: 0.4 },
  'char.sam_feld': { style: 'combover', color: '#5a5650', grey: 0.7, greyColor: '#aaa59e' },
  'char.lou_ferraro': { style: 'combover', color: '#55514b', grey: 0.72, greyColor: '#a5a099' },
  'char.augie_lomax': { style: 'fringe', color: '#5a5652', grey: 0.7, greyColor: '#a29e98' },
  'char.augustus_kitt': { style: 'fringe', color: '#4e4a46', grey: 0.68, greyColor: '#9d9892' },
  // ---- women
  'char.ruth_calloway': { style: 'chignon', color: '#1a1412', shine: 0.42 },
  'char.tina_mercado': { style: 'tail', color: '#3a2418', up: 1.8 },
  'char.claudette_bijou': { style: 'cornrows', color: '#1a120e' },
  'char.rita_haines': { style: 'wig', color: '#120e0c', grey: 0 },
  'char.eleni_varelas': { style: 'chignon', color: '#2b2421', grey: 0.1, greyColor: '#8f8a84' },
  'char.odessa_pruitt': { style: 'bun', color: '#a09c96', grey: 0.92, greyColor: '#efebe4' },
  'char.anna_moretti': { style: 'bun', color: '#241f1b', grey: 0.28, greyColor: '#8f8a84' },
  'char.inez_rivera': { style: 'bun', color: '#1e1714' },
  'char.carmen_arce': { style: 'set', color: '#55504b', grey: 0.78, greyColor: '#b3aea8' },
  'char.albertine_cho': { style: 'set', color: '#55524e', grey: 0.78, greyColor: '#b5b1ac' },
  'char.marjorie_kell': { style: 'set', color: '#543824', grey: 0.03 },
  'char.nora_finch': { style: 'shag', color: '#80573f' },
  'char.mei_lin_chow': { style: 'bob', color: '#141010', grey: 0.02 },
  'char.myrna_pelletier': { style: 'bouffant', color: '#ddd0b8' },
  // (measured on a portrait: iron grey is a fifth as bright as the skin beside it, its dark hairs a twentieth, its light ones over half)
  'char.nick_varelas': { style: 'barber', color: '#26221f', grey: 0.44, temples: 0.42, greyColor: '#98938d' },
  // the lead's: an early-seventies cut, thick and dark with a wave, parted on his left, the tops of the ears covered
  'char.teddy_arce': { style: 'parted', color: '#1c1613', grey: 0.02, temples: 0.07, greyColor: '#8f8a84' },
  'char.carl_mayhew': { style: 'combover', color: '#8d7450', grey: 0.42, greyColor: '#b3aba0' },
  'char.bernard_ostrow': { style: 'fringe', color: '#bdb8af', grey: 0.85, greyColor: '#f4f0e8' },
};
/** an ordinary passer-by's haircut, from the look drawn for them: the cast's own cuts (?oldped: as before). Null: nothing of ours fits (bald, braided) */
const OLD_PED = typeof location !== 'undefined' && /[?&]oldped/.test(location.search);
export function pedSheet(h: { style: string; color: string; grey: number; texture: number; thinning: number; recession: number }, female: boolean): HairSheet | null {
  if (OLD || OLD_PED || low) return null;
  const coily = h.texture > 0.6, M: Record<string, StyleId> = female
    ? { short: 'side', pixie: 'side', sidePart: 'bob', shag: 'shag', earLength: 'bob', feathered: 'shag', curlyMid: 'perm', afro: 'afro', afroShort: 'crop', longStraight: 'long', centerPart: 'long', bob: 'bob', pageboy: 'bob', flip: 'bob', ponytail: 'tail', updo: 'bun', setCurls: 'set', pressedCurl: 'set', buzz: 'crop', cornrows: 'cornrows', braid: 'tail' }
    : { buzz: 'crew', short: 'side', sidePart: 'side', slick: 'back', combOver: 'combover', pompadour: 'pomp', shag: 'collar', earLength: 'parted', feathered: 'collar', curlyMid: 'curls', afro: 'afro', afroShort: 'cropman', longStraight: 'collar', centerPart: 'collar', cornrows: 'cornrows' };
  let style = M[h.style]; if (!style) return null;
  if (coily && !female && /side|crew|back|parted/.test(style)) style = 'cropman'; if (coily && female && style === 'side') style = 'crop';
  if (!female && h.thinning > 0.55 && !coily) style = h.thinning > 0.8 ? 'fringe' : 'combover';
  // gray hair is light hairs among the old color, paler the more there are
  const g = Math.min(1, h.grey), c = [1, 3, 5].map((i) => Math.round(parseInt(h.color.slice(i, i + 2), 16) * (1 - 0.45 * g) + 120 * 0.45 * g).toString(16).padStart(2, '0')).join('');
  return { style, color: `#${c}`, grey: g * 0.92, greyColor: g > 0.75 ? '#d2cec7' : '#a8a39c', front: female ? 0 : Math.round(9 * h.recession) };
}
/** a film rendered slower than it plays sets __filmTime (s), so the hair moves at the film's speed (tools/hair/film.ts) */
const clock = () => (globalThis as { __filmTime?: number }).__filmTime ?? performance.now() / 1000;
/** the street's wind (main.ts, each frame): its direction and how windy the day is, 0 indoors */
const wind = { x: 0, z: 0, k: 0 };
export function setHairWind(x: number, z: number, strength: number) { const l = Math.hypot(x, z) || 1; wind.x = x / l; wind.z = z / l; wind.k = strength; }
const OLD = typeof location !== 'undefined' && /[?&]oldhair/.test(location.search);
export function hairSheet(hero: string | undefined): HairSheet | null { return OLD || !hero ? null : CAST[hero] ?? CAST[`char.${hero}`] ?? (hero === 'delphine' ? CAST['char.delphine_moore'] : hero === 'nick' ? CAST['char.nick_varelas'] : hero === 'teddy' ? CAST['char.teddy_arce'] : null); }

const lin = (h: string) => new THREE.Vector3(...([1, 3, 5].map((i) => { const c = parseInt(h.slice(i, i + 2), 16) / 255; return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; }) as [number, number, number]));
export interface HairOpts { seed: number; skeleton: THREE.Skeleton; bindMatrix: THREE.Matrix4; headJ: number; neckJ: number; press?: (pos: Float32Array) => void; /** a body that is never seen close (Low's play, a distant one): from the 3 m version down */ lite?: boolean; /** one of many: a lighter close-up */ ped?: boolean }
let low = false;
export function setHairLow(on: boolean) { low = on; }
/** the haircut at four distances: full, from about 2 m, 7 m and 25 m (metres a pixel covers, so any lens or window works) */
/** the player's own body on Low: one version up to about 4 m, since the camera stands a metre behind the shoulder in every talk */
const DETAIL_LEAD = [0.31, 0.02, 0.005];
const DETAIL = [0.8, 0.17, 0.02, 0.005], DETAIL_LOW = [0.3, 0.17, 0.02, 0.005], DETAIL_PED = [0.45, 0.12, 0.02, 0.005], SWITCH = [0.0011, 0.0045, 0.016];

function mesh(g: Groom, sc: Pick<Scalp, 'c' | 'eyeY'>, look: HairLook, o: HairOpts, bones?: { on: Uint32Array; j: ArrayLike<number>; w: ArrayLike<number> }, /** positions kept as they are, in the head's own space: FaceRig moves them with the skin */ rides = false): THREE.SkinnedMesh {
  // under a hat only the strands are pressed: the scalp's tone lies on the skin and can't come through, and pressed into it, it left
  // a strip of bare scalp under the hat's edge
  if (o.press) { const p0 = Float32Array.from(g.position); o.press(g.position); for (let v = 0; v < g.vertexCount; v++) if (g.hA[v * 4 + 3] > 0.5) for (let c = 0; c < 3; c++) g.position[v * 3 + c] = p0[v * 3 + c]; }
  const n = g.vertexCount, sj = new Uint8Array(n * 4), sw = new Float32Array(n * 4);
  // the head carries it; under the ears it eases onto the neck
  for (let v = 0; v < n; v++) { const k = Math.min(0.45, Math.max(0, (sc.eyeY - 0.055 - g.position[v * 3 + 1]) / 0.12)); sj[v * 4] = o.headJ; sj[v * 4 + 1] = o.neckJ; sw[v * 4] = 1 - k; sw[v * 4 + 1] = k; }
  // (hair of the face moves with the very skin it grows from)
  if (bones) for (let v = 0; v < n; v++) for (let c = 0; c < 4; c++) { sj[v * 4 + c] = bones.j[bones.on[v] * 4 + c]; sw[v * 4 + c] = bones.w[bones.on[v] * 4 + c]; }
  // 32 bytes a vertex. Positions are 16-bit fractions of POS_SCALE round the head (0.01 mm steps); the bind matrix puts them back
  const pos = new Int16Array(n * 4), c0 = sc.c; for (let v = 0; v < n; v++) for (let c = 0; c < 3; c++) pos[v * 4 + c] = Math.round(Math.min(1, Math.max(-1, (g.position[v * 3 + c] - c0[c]) / POS_SCALE)) * 32767);
  const nrm = new Int8Array(n * 4), tan = new Int8Array(n * 4), uv = new Uint16Array(n * 2), hA = new Uint8Array(n * 4), wt = new Uint8Array(n * 4), q = (x: number, k: number) => Math.round(Math.min(1, Math.max(0, x)) * k);
  for (let v = 0; v < n; v++) {
    for (let c = 0; c < 3; c++) { nrm[v * 4 + c] = Math.round(g.normal[v * 3 + c] * 127); tan[v * 4 + c] = Math.round(g.tangent[v * 3 + c] * 127); } tan[v * 4 + 3] = 127;
    for (let c = 0; c < 2; c++) uv[v * 2 + c] = q(g.uv[v * 2 + c], 65535);
    for (let c = 0; c < 4; c++) hA[v * 4 + c] = q(g.hA[v * 4 + c], 255);
    for (let c = 1; c < 4; c++) wt[v * 4 + c] = q(sw[v * 4 + c], 255); wt[v * 4] = 255 - wt[v * 4 + 1] - wt[v * 4 + 2] - wt[v * 4 + 3];
  }
  const geo = new THREE.BufferGeometry(), at = (k: string, a: THREE.TypedArray, s: number, norm = false) => geo.setAttribute(k, new THREE.BufferAttribute(a, s, norm));
  if (rides) at('position', g.position, 3); else at('position', pos, 4, true); at('normal', nrm, 4, true); at('uv', uv, 2, true); at('tangent', tan, 4, true); at('hA', hA, 4, true); at('skinIndex', sj, 4); at('skinWeight', wt, 4, true);
  geo.setIndex(new THREE.BufferAttribute(n < 65536 ? Uint16Array.from(g.index) : g.index, 1)); geo.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1.5);
  const m = new THREE.SkinnedMesh(geo, groomMaterial()); m.bind(o.skeleton, rides ? o.bindMatrix : o.bindMatrix.clone().multiply(new THREE.Matrix4().makeTranslation(...c0)).multiply(new THREE.Matrix4().makeScale(POS_SCALE, POS_SCALE, POS_SCALE))); m.name = 'hairGroom'; m.frustumCulled = false; m.castShadow = false; m.receiveShadow = true; m.userData.hair = look;
  return m;
}

/** a mesh only the shadow cameras see */
function mesh2(m: THREE.SkinnedMesh, o: HairOpts): THREE.SkinnedMesh {
  const s = new THREE.SkinnedMesh(m.geometry, m.material); s.bind(o.skeleton, m.bindMatrix); s.frustumCulled = false; s.castShadow = true; s.receiveShadow = false; s.layers.set(SHADOW_ONLY_LAYER); s.userData.hair = m.userData.hair; return s;
}

/** builds in slices (slice.ts): the caller drives it a few ms a frame. One of the meshes shows at a time (`view`, before each draw) */
export function* hairMeshSteps(head: HeadSurface, sheet: HairSheet, o: HairOpts): Generator<void, { meshes: THREE.SkinnedMesh[]; view: (renderer: unknown, camera: THREE.Camera) => void }> {
  wantHairAtlas(); const sc = new Scalp(); yield* sc.measure(head); yield;
  const st = STYLES[sheet.style](); if (sheet.front) st.front = (st.front ?? 0) + sheet.front; // white coils on brown skin: the scalp shows between them, a full pale tone was a painted cap
  if (st.coil > 0.8 && (sheet.grey ?? 0) > 0.5) { const c = st.cap; st.cap = (q) => c(q) * 0.5; st.tone = [3, 30]; }
  if (sheet.up) st.capH = (st.capH ?? 0.9) + sheet.up; if (sheet.low) st.line = st.line.map(([a, h]) => [a, h - sheet.low!]);
  const look: HairLook = { color: lin(sheet.color), greyColor: lin(sheet.greyColor ?? '#b4b0aa'), look: new THREE.Vector4(sheet.grey ?? 0, sheet.shine ?? st.shine, st.coil, sheet.temples ?? 0), sway: new THREE.Vector3(), turn: new THREE.Vector3(), pivot: new THREE.Vector3() };
  const only = typeof location !== 'undefined' ? new URLSearchParams(location.search).get('hairlod') : null, meshes: THREE.SkinnedMesh[] = [];
  for (const detail of o.lite ? (low && !o.ped ? DETAIL_LEAD : DETAIL.slice(1)) : low ? DETAIL_LOW : o.ped ? DETAIL_PED : DETAIL) { const g: Groom = yield* groomSteps(sc, st, { seed: o.seed, detail }); yield; const m = mesh(g, sc, look, o); m.visible = !meshes.length; m.name += meshes.length || ''; meshes.push(m); yield; }
  // shadows never come from the close-up hair: the 3 m version casts them, from far off the far one
  const lite = o.lite ? 1 : 0, caster = meshes.slice(1 - lite, 3 - lite).map((m, i) => { const s = mesh2(m, o); s.name = `hairShadow${i + 1}`; return s; });
  let level = only ? +only : 0; const show = () => { meshes.forEach((m, i) => { m.visible = i === Math.max(0, level - lite); }); caster[0].visible = level < 2; caster[1].visible = level >= 2; }; show();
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
    t0 = t; f.copy(lag).sub(now).multiplyScalar(0.35);
    // the same gusts that lift papers and flags (world/gusts.ts): the tips lean downwind, up to about the cut's own limit, and flutter
    if (wind.k > 0) { const g = gustAt(t, now.x, now.z, wind.k), w = max * 0.75 * g * (0.72 + 0.2 * Math.sin(t * 7.3 + now.x * 3) + 0.12 * Math.sin(t * 12.7 + now.z * 5)); f.x += wind.x * w; f.z += wind.z * w; f.y += w * 0.18 * Math.sin(t * 9.1); } const l = max * Math.tanh(f.length() / max); // (it eases into the cut's own limit, no stop)
    look.sway.copy(f).transformDirection(inv.copy(meshes[0].matrixWorld).invert()).multiplyScalar(l);
    // the hair is behind the head by `er`: that arc, at 10 cm from the neck's axis, no longer than the cut allows
    angle(qL, qN, er); const arc = er.length() * 0.1; if (arc > 1e-6) er.multiplyScalar((max * Math.tanh(arc / max)) / arc);
    const e1 = er.length(); look.turn.copy(er); if (e1 > 1e-6) look.turn.transformDirection(inv).multiplyScalar(e1); look.pivot.copy(now).applyMatrix4(inv);
  };
  return { meshes: [...meshes, ...caster], view };
}

/** a passer-by's beard, moustache or sideburns (beard.ts): near, 3 m and far, one showing at a time. Null when nothing grows */
export function* beardMeshSteps(on: BeardOn & { skinJ: ArrayLike<number>; skinW: ArrayLike<number> }, b: { kind: string; color: string; grey: number; coily: boolean; /** on a head whose face moves */ rides?: boolean }, o: HairOpts): Generator<void, { meshes: THREE.SkinnedMesh[]; view: (renderer: unknown, camera: THREE.Camera) => void } | null> {
  wantHairAtlas(); const c: [number, number, number] = [on.face.headCenter[0], on.face.headCenter[1] + on.lift, on.face.headCenter[2]], meshes: THREE.SkinnedMesh[] = [];
  const look: HairLook = { color: lin(b.color), greyColor: lin(b.kind === 'stubble' ? '#8d8882' : '#b0aca5'), look: new THREE.Vector4(b.grey, 0.12, b.coily ? 1 : 0.1, 0), sway: new THREE.Vector3(), turn: new THREE.Vector3(), pivot: new THREE.Vector3() };
  for (const detail of low ? [0.11, 0.03] : [1, 0.11, 0.03]) { const g = yield* beardSteps(on, b.kind, b.coily, o.seed, detail); yield; if (!g) { if (meshes.length) break; return null; } const m = mesh(g, { c, eyeY: -9 } as Pick<Scalp, 'c' | 'eyeY'>, look, o, { on: g.on, j: on.skinJ, w: on.skinW }, b.rides); m.name = `${b.rides ? 'groomBeard' : 'hairBeard'}${meshes.length || ''}`; m.visible = !meshes.length; if (b.rides) m.userData.grownOn = g.on; meshes.push(m); yield; }
  const bone = o.skeleton.bones[o.headJ], p = new THREE.Vector3(), f = new THREE.Vector3(), first = low ? 1 : 0;
  return { meshes, view: (renderer, camera) => {
    const cam = camera as THREE.PerspectiveCamera; if (!cam.isPerspectiveCamera) return; p.setFromMatrixPosition(bone.matrixWorld);
    const h = (renderer as { domElement?: HTMLCanvasElement }).domElement?.height || 1080, mpp = (p.distanceTo(f.setFromMatrixPosition(cam.matrixWorld)) * 2 * Math.tan(THREE.MathUtils.degToRad(cam.fov) / 2)) / (h * (cam.zoom || 1)), k = Math.max(0, (mpp < 0.0014 ? 0 : mpp < 0.0045 ? 1 : 2) - first);
    meshes.forEach((m, i) => { m.visible = i === (b.kind === 'stubble' ? k : Math.min(k, meshes.length - 1)); });
  } };
}
