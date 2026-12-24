/** Grown hair (docs/HAIR_PROGRESS.md): who has which haircut, and the skinned mesh for a head. */
import * as THREE from 'three/webgpu';
import { Scalp, type HeadSurface } from './scalp';
import { groomSteps, type Groom } from './groom';
import { STYLES, type StyleId } from './styles';
import { groomMaterial, type HairLook } from './material';
export { loadHairAtlas, setHairHashed } from './material';

export interface HairSheet { style: StyleId; color: string; /** share of grey strands, 0..1 */ grey?: number; greyColor?: string; front?: number; shine?: number }
/** the pilots; ?oldhair draws the hair as it was */
const CAST: Record<string, HairSheet> = {
  'char.mi_sook_baek': { style: 'perm', color: '#141010', grey: 0.03 },
  'char.delphine_moore': { style: 'crop', color: '#141010' },
  'char.nick_varelas': { style: 'back', color: '#3b3734', grey: 0.72, greyColor: '#a9a6a1' },
  'char.bernard_ostrow': { style: 'fringe', color: '#8f8b84', grey: 0.85, greyColor: '#dedad2' },
};
/** a film rendered slower than it plays sets __filmTime (s), so the hair moves at the film's speed (tools/hair/film.ts) */
const clock = () => (globalThis as { __filmTime?: number }).__filmTime ?? performance.now() / 1000;
const OLD = typeof location !== 'undefined' && /[?&]oldhair/.test(location.search);
export function hairSheet(hero: string | undefined): HairSheet | null { return OLD || !hero ? null : CAST[hero] ?? CAST[`char.${hero}`] ?? (hero === 'delphine' ? CAST['char.delphine_moore'] : hero === 'nick' ? CAST['char.nick_varelas'] : null); }

const lin = (h: string) => new THREE.Vector3(...([1, 3, 5].map((i) => { const c = parseInt(h.slice(i, i + 2), 16) / 255; return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; }) as [number, number, number]));
export interface HairOpts { seed: number; skeleton: THREE.Skeleton; bindMatrix: THREE.Matrix4; headJ: number; neckJ: number; press?: (pos: Float32Array) => void }
/** the haircut at three distances: full, from about 2 m, from about 7 m (metres a pixel covers, so any lens or window works) */
const DETAIL = [1, 0.13, 0.02], SWITCH = [0.0011, 0.0045];

function mesh(g: Groom, sc: Scalp, look: HairLook, o: HairOpts): THREE.SkinnedMesh {
  o.press?.(g.position);
  const n = g.vertexCount, sj = new Uint16Array(n * 4), sw = new Float32Array(n * 4);
  // the head carries it; under the ears it eases onto the neck
  for (let v = 0; v < n; v++) { const k = Math.min(0.45, Math.max(0, (sc.eyeY - 0.055 - g.position[v * 3 + 1]) / 0.12)); sj[v * 4] = o.headJ; sj[v * 4 + 1] = o.neckJ; sw[v * 4] = 1 - k; sw[v * 4 + 1] = k; }
  // 40 bytes a vertex: only the position is kept as floats
  const nrm = new Int8Array(n * 4), tan = new Int8Array(n * 4), uv = new Uint16Array(n * 2), hA = new Uint8Array(n * 4), wt = new Uint8Array(n * 4), q = (x: number, k: number) => Math.round(Math.min(1, Math.max(0, x)) * k);
  for (let v = 0; v < n; v++) {
    for (let c = 0; c < 3; c++) { nrm[v * 4 + c] = Math.round(g.normal[v * 3 + c] * 127); tan[v * 4 + c] = Math.round(g.tangent[v * 3 + c] * 127); } tan[v * 4 + 3] = 127;
    for (let c = 0; c < 2; c++) uv[v * 2 + c] = q(g.uv[v * 2 + c], 65535);
    for (let c = 0; c < 4; c++) hA[v * 4 + c] = q(g.hA[v * 4 + c], 255);
    wt[v * 4 + 1] = q(sw[v * 4 + 1], 255); wt[v * 4] = 255 - wt[v * 4 + 1];
  }
  const geo = new THREE.BufferGeometry(), at = (k: string, a: THREE.TypedArray, s: number, norm = false) => geo.setAttribute(k, new THREE.BufferAttribute(a, s, norm));
  at('position', g.position, 3); at('normal', nrm, 4, true); at('uv', uv, 2, true); at('tangent', tan, 4, true); at('hA', hA, 4, true); at('skinIndex', sj, 4); at('skinWeight', wt, 4, true);
  geo.setIndex(new THREE.BufferAttribute(n < 65536 ? Uint16Array.from(g.index) : g.index, 1)); geo.computeBoundingSphere();
  const m = new THREE.SkinnedMesh(geo, groomMaterial()); m.bind(o.skeleton, o.bindMatrix); m.name = 'hairGroom'; m.frustumCulled = false; m.castShadow = true; m.receiveShadow = true; m.userData.hair = look;
  return m;
}

/** builds in slices (slice.ts): the caller drives it a few ms a frame. One of the meshes shows at a time (`view`, before each draw) */
export function* hairMeshSteps(head: HeadSurface, sheet: HairSheet, o: HairOpts): Generator<void, { meshes: THREE.SkinnedMesh[]; view: (renderer: unknown, camera: THREE.Camera) => void }> {
  const sc = new Scalp(head); yield;
  const st = STYLES[sheet.style](); if (sheet.front) st.front = (st.front ?? 0) + sheet.front;
  const look: HairLook = { color: lin(sheet.color), greyColor: lin(sheet.greyColor ?? '#b4b0aa'), look: new THREE.Vector4(sheet.grey ?? 0, sheet.shine ?? st.shine, st.coil, 0), sway: new THREE.Vector3() };
  const only = typeof location !== 'undefined' ? new URLSearchParams(location.search).get('hairlod') : null, meshes: THREE.SkinnedMesh[] = [];
  for (const detail of DETAIL) { const g: Groom = yield* groomSteps(sc, st, { seed: o.seed, detail }); yield; const m = mesh(g, sc, look, o); m.visible = !meshes.length; m.name += meshes.length || ''; meshes.push(m); yield; }
  let level = only ? +only : 0; meshes.forEach((m, i) => { m.visible = i === level; });
  // the tips trail the head: a damped spring on where the head bone was, in the mesh's own axes
  const bone = o.skeleton.bones[o.headJ], now = new THREE.Vector3(), lag = new THREE.Vector3(), vel = new THREE.Vector3(), f = new THREE.Vector3(), inv = new THREE.Matrix4(), max = (st.sway ?? 0) / 1000; let t0 = -1;
  const view = (renderer: unknown, camera: THREE.Camera) => {
    const cam = camera as THREE.PerspectiveCamera; if (!cam.isPerspectiveCamera) return; // (shadow cameras)
    const t = clock(), dt = Math.min(0.05, t - t0); if (dt < 0.002) return;
    now.setFromMatrixPosition(bone.matrixWorld);
    const h = (renderer as { domElement?: HTMLCanvasElement }).domElement?.height || 1080, mpp = (now.distanceTo(f.setFromMatrixPosition(cam.matrixWorld)) * 2 * Math.tan(THREE.MathUtils.degToRad(cam.fov) / 2)) / (h * (cam.zoom || 1));
    if (!only) { const want = mpp < SWITCH[0] ? 0 : mpp < SWITCH[1] ? 1 : 2, edge = SWITCH[Math.min(level, want)]; if (want !== level && Math.abs(mpp - edge) > edge * 0.08) { level = want; meshes.forEach((m, i) => { m.visible = i === level; }); } }
    if (!max || level === 2) { t0 = t; return; }
    if (t0 < 0 || t - t0 > 0.4 || lag.distanceTo(now) > 0.5) { lag.copy(now); vel.set(0, 0, 0); }
    else for (let k = 0; k < 2; k++) { const s = dt / 2; f.copy(now).sub(lag).multiplyScalar(420).addScaledVector(vel, -16); vel.addScaledVector(f, s); lag.addScaledVector(vel, s); }
    t0 = t; f.copy(lag).sub(now).multiplyScalar(0.35); const l = f.length(); if (l > max) f.multiplyScalar(max / l);
    look.sway.copy(f).transformDirection(inv.copy(meshes[0].matrixWorld).invert()).multiplyScalar(Math.min(l, max));
  };
  return { meshes, view };
}
