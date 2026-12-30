/**
 * Face light for cutscene close-ups and two-shots: a soft key from the side a real source of the set is on (its colour, not
 * its power) and a gentle fill by the lens, which is also the glint in the eyes. The pair is the engine's muzzle-flash pool,
 * dark in a cutscene: a light joining the scene relinks every lit program in view (17-19 s on High, vehicles 2026-12-10),
 * moving one that is already there costs nothing. Medium has one (key), Low none.
 *
 * Levels are set for the skin: the darker the face the more light it gets (over a third of the difference in reflectance is
 * made up, so a dark face stays dark and still reads), and by the picture's exposure, so noon and night scenes get the same face.
 */
import * as THREE from 'three/webgpu';
import type { V3 } from './schema';

/** ShotFilm.face: ev = stops over the default, from = where the motivating source is, colour = its light, off = none */
export interface FaceFilm { ev?: number; from?: V3; colour?: string; off?: boolean }
export interface Face { eye: V3; /** which way it looks, level (unit) */ fwd: [number, number]; /** linear reflectance of the skin, 0..1 */ skin: number }
export interface Source { at: V3; colour: [number, number, number]; /** light it puts on the face */ power: number }
export interface Lit { at: V3; candela: number; colour: [number, number, number] }

const DEG = Math.PI / 180, clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
export const KEY_M = 1.15, REACH = 2.4;
/** three's point light: inverse square, windowed to nothing at `REACH` (the wall behind stays the set's) */
const falloff = (d: number) => { const w = 1 - (d / REACH) ** 4; return (w * w) / (d * d); };
/** how bright the key side of a face should come out before tone mapping: 0.15 for pale skin, about 0.06 for a tenth of its reflectance */
export const faceTarget = (skin: number) => 0.15 * (clamp(skin, 0.03, 0.6) / 0.45) ** 0.62;
const irradiance = (skin: number, exposure: number) => (Math.PI * faceTarget(skin)) / (clamp(skin, 0.03, 0.6) * Math.max(0.05, exposure));

/** 0 for pale and olive skin, 1 for the darkest. Dark skin reflects little and shines as much as any other, so a white key
 *  reads as gray film on it (oversight: Odessa and Hollis turned ashen). The darker the face: a warmer key and less of it,
 *  more of the light from the fill, and a little exposure for the rest. */
export const depth = (skin: number) => clamp((0.22 - skin) / 0.17, 0, 1);
/** Stops of exposure a close-up gets on top of its light; `lit` false (Low has no spare light): exposure does the whole job. */
export const faceEV = (skin: number, lit: boolean) => (lit ? 0.3 : 1.05) * depth(skin) + (lit ? 0 : 0.45);
/** Key bearing off the face's own forward: the source's side, 28..58 degrees round and 20..40 up. No source: the side away from the lens. */
export function keyAngle(f: Face, lens: V3, src: V3 | null): { az: number; el: number } {
  const bearing = (p: V3) => { const x = p[0] - f.eye[0], z = p[2] - f.eye[2]; return Math.atan2(f.fwd[0] * z - f.fwd[1] * x, f.fwd[0] * x + f.fwd[1] * z); };
  const l = bearing(lens), s = src ? bearing(src) : -Math.sign(l || 1) * 45 * DEG;
  // a source behind the head can't light the face: the key comes round to the lens's side of it
  const side = Math.abs(s) > 130 * DEG ? Math.sign(l || 1) : Math.sign(s || 1);
  const el = src ? Math.atan2(src[1] - f.eye[1], Math.hypot(src[0] - f.eye[0], src[2] - f.eye[2])) : 30 * DEG;
  return { az: side * clamp(Math.abs(s), 28 * DEG, 58 * DEG), el: clamp(el, 20 * DEG, 40 * DEG) };
}
/** Where the pair stands for one or two faces (a two-shot is lit at its middle, for the darker of the two). */
export function faceLights(faces: Face[], lens: V3, a: { az: number; el: number }, colour: [number, number, number], exposure: number, ev = 0): { key: Lit; fill: Lit } {
  const n = faces.length, mid = faces.reduce<V3>((m, f) => [m[0] + f.eye[0] / n, m[1] + f.eye[1] / n, m[2] + f.eye[2] / n], [0, 0, 0]);
  const spread = n > 1 ? Math.hypot(faces[0].eye[0] - faces[1].eye[0], faces[0].eye[2] - faces[1].eye[2]) / 2 : 0;
  const E = irradiance(Math.min(...faces.map((f) => f.skin)), exposure) * 2 ** ev, f0 = faces[0].fwd;
  // two people face each other: the pair is lit from the lens's side of the line between them
  const L = Math.hypot(lens[0] - mid[0], lens[2] - mid[2]) || 1, toLens: [number, number] = [(lens[0] - mid[0]) / L, (lens[2] - mid[2]) / L];
  const dark = depth(Math.min(...faces.map((f) => f.skin))), WARM = [1, 0.74, 0.52];
  const base = n > 1 ? toLens : f0, az = n > 1 ? clamp(a.az, -40 * DEG, 40 * DEG) : a.az;
  const turn = (d: [number, number], r: number): [number, number] => [d[0] * Math.cos(r) - d[1] * Math.sin(r), d[0] * Math.sin(r) + d[1] * Math.cos(r)];
  const place = (d: [number, number], el: number, m: number): V3 => [mid[0] + d[0] * Math.cos(el) * m, mid[1] + Math.sin(el) * m, mid[2] + d[1] * Math.cos(el) * m];
  const kd = Math.min(1.7, KEY_M + spread * 0.7), far = Math.hypot(kd, spread);
  const soft = colour.map((c, i) => (0.35 + 0.65 * c) * (1 - 0.75 * dark) + WARM[i] * 0.75 * dark) as [number, number, number]; // skin stays skin: a third of the source's tint is let go
  const max = Math.max(...soft), k = soft.map((c) => c / max) as [number, number, number], lum = 0.21 * k[0] + 0.72 * k[1] + 0.07 * k[2];
  return {
    key: { at: place(turn(base, az), a.el, kd), candela: (E * (1 - 0.5 * dark)) / falloff(far) / lum, colour: k },
    fill: { at: place(turn(toLens, -Math.sign(az || 1) * 15 * DEG), 8 * DEG, kd), candela: (E * (0.28 + 0.12 * dark)) / falloff(far), colour: [1, 0.97 - 0.13 * dark, 0.93 - 0.23 * dark] },
  };
}
const v = new THREE.Vector3(), q = new THREE.Vector3();
/** The set's own light that does most for this face (lamps, fixtures, the sun), or null on a set lit by its baked light only. */
export function strongestSource(scene: THREE.Object3D, eye: V3, own: readonly THREE.Object3D[]): Source | null {
  let best: Source | null = null;
  scene.traverseVisible((o) => {
    const l = o as THREE.PointLight & THREE.DirectionalLight; if (!l.isLight || !(l.intensity > 0) || own.includes(o)) return;
    let power = 0;
    if (l.isDirectionalLight) { l.getWorldPosition(v); l.target.getWorldPosition(q); v.sub(q).normalize().multiplyScalar(40); v.x += eye[0]; v.y += eye[1]; v.z += eye[2]; power = l.intensity; }
    else if (l.isPointLight || (o as THREE.SpotLight).isSpotLight) { l.getWorldPosition(v); const d = Math.hypot(v.x - eye[0], v.y - eye[1], v.z - eye[2]); if (d < 0.3 || (l.distance && d > l.distance)) return; power = l.intensity / (d * d); }
    if (power > (best?.power ?? 0.02)) best = { at: [v.x, v.y, v.z], colour: [l.color.r, l.color.g, l.color.b], power };
  });
  return best;
}
/** linear reflectance of a '#rrggbb' skin tone */
export function skinOf(hex: string | undefined) { if (!hex) return 0.35; const c = new THREE.Color(hex); return 0.21 * c.r + 0.72 * c.g + 0.07 * c.b; }
