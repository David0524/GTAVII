/**
 * Interior uber-material (TSL, WebGPU + WebGL2). Unlit by scene lights on purpose: interiors are
 * lit by their own baked lamp + window light, scaled per interior by uniforms, so the sun never
 * leaks through walls and a brownout is a uniform change, not a rebuild.
 *
 *   colour = albedo(pattern) * (lamp.rgb * lampPower + window * windowLight + ambient) + emissive * lampPower
 *
 * Patterns are procedural (no textures shipped): checker and hex tile, planks, linoleum, terrazzo,
 * wallpaper, subway tile, two-tone dado, pressed tin, brick, paneling, acoustic tile, chrome,
 * vinyl, formica, mirror, baize, tar, glass block, lettering, carpet, concrete, fabric, wood.
 */
import { ownTexture } from '../../characters/render/perObject';
import * as THREE from 'three/webgpu';
import {
  positionLocal, Fn, attribute, uniform, vec2, vec3, vec4, float, floor, fract, sin, abs, mix, step, smoothstep, max, min, dot, If,
  positionWorld, normalWorld, normalView, positionViewDirection, mod, time, clamp, length, select, fwidth, cameraPosition, normalize, reflect,
  texture, sqrt, pow, exp, positionView, dFdx, dFdy, cos,
  mrt,
  atan, sign,
} from 'three/tsl';
import { albedoArray, detailArray, meanTex, slotIndex, SLOTS, loadSurfaceTextures, useUltraSlots } from './surfaceTextures';
import { lightBlocks, lmTextures } from './lightmaps';
import { roomColour, roomDetail } from './roomTextures';
import { LM_RANGE, LM_WIN } from '../bake';
import { frameUniform } from '../../render/frameUniform';

/** Per-object uniforms read from object.userData.interior (set by the streamer). */
export interface InteriorLook { /** a television that is on, in the world: the middle of its screen (w = 1), and where it faces */ tv?: THREE.Vector4; tvDir?: THREE.Vector3; /** its light is traced: daylight at full strength (daylight.ts) */ traced?: boolean; /** 0 night .. 1 day (drives CellOut.lampDay) */ day?: number; lampPower: number; lampTint: THREE.Color; window: THREE.Color; ambient: number; flicker: number; haze?: number;
  /** direct sun for window sun patches: xyz = interior-local direction toward the sun, w = strength 0..1 (0 = none) */
  sun?: THREE.Vector4;
  /** a shop shut for the night: xyz = its one night light in the interior's frame, w = 1 (0: the lamps burn as ever) */
  shut?: THREE.Vector4 }
const NOT_SHUT = new THREE.Vector4(0, 0, 0, 0);   // (a bare Vector4 has w = 1)

// TSL node graphs are typed loosely here: the generic node types don't compose across Fn boundaries.
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type N = any;
// sin-free hash (Hoskins "hash12"): stays uniform for |p| up to ~1e4 in float32, where fract(sin(dot)) collapses into
// per-pixel noise at Manhattan-scale world coordinates (engine report, 2026-11-27). Inputs are also wrapped with mod.
const h21 = Fn(([p]: [N]) => {
  const p3 = fract(vec3(p.x, p.y, p.x).mul(0.1031)).toVar();
  p3.addAssign(dot(p3, vec3(p3.y, p3.z, p3.x).add(33.33)));
  return fract(p3.x.add(p3.y).mul(p3.z));
});
const noise2 = Fn(([p]: [N]) => {
  const i: N = floor(p), f: N = fract(p), u: N = f.mul(f).mul(float(3).sub(f.mul(2)));
  const a = h21(i), b = h21(i.add(vec2(1, 0))), c = h21(i.add(vec2(0, 1))), d = h21(i.add(vec2(1, 1)));
  return mix(mix(a, b, u.x), mix(c, d, u.x), u.y);
});
/** x15 lever 2' kill switch: ?intLite=0 restores the always-evaluated wear, stain and scuff noise */
const LITE = typeof location === 'undefined' || new URLSearchParams(location.search).get('intLite') !== '0';
const fbm = Fn(([p]: [N]) => noise2(p).mul(0.55).add(noise2(p.mul(2.7)).mul(0.3)).add(noise2(p.mul(7.1)).mul(0.15)));
/**
 * Where grime is looked up: xy = the surface in metres (a wall: along it and up; a floor or ceiling: x and z), z = 1 on a wall.
 * Wrapped before hashing (see fbm). It used to add height to both x and z, so every stain on a wall ran diagonally.
 */
const grimeAt = (): N => { const n = abs(normalWorld), wall = step(n.y, float(0.5)); return vec3(mod(mix(positionWorld.xz, vec2(mix(positionWorld.x, positionWorld.z, step(n.z, n.x)), positionWorld.y), wall), float(37)), wall); };
/** soft blotches; on a wall also runs that go straight down, narrow across and metres long */
const grimeOf = (w: N): N => fbm(w.xy.mul(vec2(0.9, mix(float(0.9), float(0.55), w.z)))).mul(0.6).add(fbm(w.xy.mul(mix(vec2(4.3, 4.3), vec2(2.3, 0.2), w.z))).mul(0.4));
/** grout/line mask: 1 on tile, 0 in a line of width w (in cell units) */
const lines = Fn(([f, w]: [N, N]) => {
  const a = smoothstep(float(0), w, f.x).mul(smoothstep(float(0), w, float(1).sub(f.x)));
  const b = smoothstep(float(0), w, f.y).mul(smoothstep(float(0), w, float(1).sub(f.y)));
  return a.mul(b);
});

/**
 * Projected film (art pass v3, oversight: "the screen should show a projected image, a flickering grainy period film
 * frame, our own"). q = frame coords 0..1. Three shots cut every 7 s: a night skyline with lit windows, a man in a hat
 * in silhouette against a lit doorway, headlights on a wet street. 18 fps gate weave, grain, scratches, flicker, vignette.
 */
/**
 * Screen hook (UI/cinematics, 3 Dec): a cutscene can feed its own picture (a render target of a second camera) into the
 * film path, pick a shot, or stop the projector. The material is shared by every interior, so this drives every Pat.Film
 * surface (in practice the one running screen). The source is graded to B&W with the same weave, grain, scratches,
 * flicker and vignette as the procedural reels.
 */
const filmBlank = new THREE.DataTexture(new Uint8Array([0, 0, 0, 255]), 1, 1); filmBlank.needsUpdate = true;
const filmTexNodes: N[] = [];   // every compiled sampler of the screen source (one per material build)
let filmSrc: THREE.Texture = filmBlank;
export const filmUniforms = { mix: frameUniform(0), shot: frameUniform(-1), play: frameUniform(1) };
/** Viewer adaptation (exteriors board 5d: lit rooms read as pale boxes from the bright street): 1 while the camera is inside an
 *  interior or at night, down to ~0.45 when looking in from the daytime street. Interiors.update eases it. */
export const viewAdapt = frameUniform(1);
/** 1 while the camera is inside a room with traced light (Interiors.update eases it) */
export const viewInside = { value: 0 };
/** The rooms' answer to the camera's exposure. They are lit at an absolute level: a higher exposure (night) is scaled back, and from
 *  inside a traced room a lower one (noon in the street, 0.6) is made up for, as an eye does that has come in from the sun. */
export const roomLevel = uniform(1).onRenderUpdate((frame) => { const r = 0.95 / Math.max(0.05, (frame as unknown as { renderer?: { toneMappingExposure: number } }).renderer?.toneMappingExposure ?? 1); return r < 1 ? r : 1 + (r - 1) * viewInside.value; });
/** The look a screen-lit cell renders with: the interior's look, except the window colour is the screen's cool spill times
 *  the projector state (the cell has no windows; its window channel holds the baked screen spill). */
const SCREEN_SPILL = new THREE.Color(0.9, 0.97, 1.13);
export function screenLook(base: InteriorLook): InteriorLook {
  const c = new THREE.Color(), t = new THREE.Color();
  return Object.create(base, {
    window: { get: () => c.copy(SCREEN_SPILL).multiplyScalar(filmUniforms.play.value), enumerable: true },
    // house lights up (oversight: "warm, readable"): the baked house lamps (sconces, downlights, rosette pendants, step
    // lights) and their glow lifted together, warmer
    lampPower: { get: () => base.lampPower * houseLights.level, enumerable: true },
    lampTint: { get: () => t.copy(base.lampTint).lerp(HOUSE_WARM, houseLights.level > 1 ? 0.35 : 0), enumerable: true },
  }) as InteriorLook;
}
/** The look of a cell whose lamps are switched off by day (CellOut.lampDay): lamp power scales from 1 at night to lampDay
 *  at full daylight. Chains onto any look (screenLook included). */
export function dayLampLook(base: InteriorLook, lampDay: number, o: { winTint?: [number, number, number]; dayAmb?: number } = {}): InteriorLook {
  const d = () => Math.max(0, Math.min(1, base.day ?? 0)), w = new THREE.Color(), t = o.winTint;
  return Object.create(base, {
    lampPower: { get: () => base.lampPower * (1 + (lampDay - 1) * d()), enumerable: true },
    ...(t ? { window: { get: () => w.copy(base.window).multiply(new THREE.Color(1 + (t[0] - 1) * d(), 1 + (t[1] - 1) * d(), 1 + (t[2] - 1) * d())), enumerable: true } } : {}),
    ...(o.dayAmb ? { ambient: { get: () => base.ambient + o.dayAmb! * d(), enumerable: true } } : {}),
  }) as InteriorLook;
}
/** The look of a cell a scene can turn dark (CellOut.darkWhen): lamps nearly out and the marked lights on their own channel. */
export function darkLook(base: InteriorLook, on: () => boolean, spill: [number, number, number]): InteriorLook {
  const c = new THREE.Color(), k = new THREE.Color(...spill);
  return Object.create(base, { lampPower: { get: () => base.lampPower * (on() ? DARK_LAMPS : 1), enumerable: true }, window: { get: () => (on() ? c.copy(k) : c.setRGB(0, 0, 0)), enumerable: true } }) as InteriorLook;
}
export const DARK_LAMPS = 0.04;
/** House lights for screen-lit cells: 1 = the show (dim), HOUSE_UP when the house lights are up. */
export const HOUSE_UP = 3.4;
const HOUSE_WARM = new THREE.Color(1.0, 0.86, 0.66);
export const houseLights = { level: 1 };
export function setFilmSource(tex: THREE.Texture | null) { filmSrc = tex ?? filmBlank; for (const n of filmTexNodes) n.value = filmSrc; filmUniforms.mix.value = tex ? 1 : 0; }
const film = Fn(([q, t]: [N, N]) => {
  const fr = floor(t.mul(18));
  const p = q.add(vec2(h21(vec2(fr, 2.3)).sub(0.5).mul(0.003), h21(vec2(fr, 3.1)).sub(0.5).mul(0.005)));
  const shot = select(filmUniforms.shot.greaterThanEqual(0), filmUniforms.shot, mod(floor(t.div(7)), float(3)));
  // 0 skyline (v4: soft silhouettes, rounded windows with halation, a glowing horizon)
  const sky = mix(float(0.5), float(0.1), smoothstep(0.2, 1.0, p.y));
  const bxf = p.x.mul(12), bx = floor(bxf), blend = smoothstep(0.9, 1.0, fract(bxf));
  const bh = mix(h21(vec2(bx, 7)), h21(vec2(bx.add(1), 7)), blend).mul(0.38).add(0.24);
  const inB = smoothstep(bh.add(0.008), bh.sub(0.008), p.y);
  const wf: N = fract(p.mul(vec2(30, 20))), wc: N = floor(p.mul(vec2(30, 20)));
  const lit = step(0.64, h21(wc.add(vec2(3, 9))));
  const wmask = smoothstep(0.12, 0.34, wf.x).mul(smoothstep(0.88, 0.66, wf.x)).mul(smoothstep(0.16, 0.38, wf.y)).mul(smoothstep(0.84, 0.62, wf.y));
  const halo = exp(length(wf.sub(0.5).mul(vec2(1.0, 1.3))).mul(-3.2)).mul(0.32);
  // v4.1 roofline variety: setbacks on some towers, water tanks on legs with conical caps, one spire on a stepped base
  const lx = fract(bxf);
  const ext = h21(vec2(bx, 13)).mul(0.08).mul(step(0.45, h21(vec2(bx, 11))));
  const tier = step(abs(lx.sub(0.5)), float(0.24)).mul(smoothstep(bh.add(ext).add(0.006), bh.add(ext).sub(0.006), p.y)).mul(step(bh.sub(0.01), p.y));
  const hasTank = step(0.55, h21(vec2(bx, 17))), tb = bh.add(0.012);
  const tankBody = step(abs(lx.sub(0.68)), float(0.09)).mul(step(tb, p.y)).mul(step(p.y, tb.add(0.032)));
  const tankCap = step(abs(lx.sub(0.68)), tb.add(0.046).sub(p.y).mul(6.5)).mul(step(tb.add(0.032), p.y)).mul(step(p.y, tb.add(0.046)));
  const legs = step(abs(abs(lx.sub(0.68)).sub(0.07)), float(0.012)).mul(step(bh, p.y)).mul(step(p.y, tb));
  const tank = hasTank.mul(max(max(tankBody, tankCap), legs));
  const spBase = step(abs(p.x.sub(0.63)), float(0.035)).mul(step(p.y, float(0.66)));
  const spire = step(abs(p.x.sub(0.63)), float(0.9).sub(p.y).mul(0.06)).mul(step(p.y, float(0.9)));
  const sil = max(max(tier, tank), max(spBase, spire)).mul(float(1).sub(inB));
  const c0 = mix(mix(sky, lit.mul(wmask.mul(0.62).add(halo)).add(0.05), inB), float(0.045), sil);
  // 1 silhouette in a doorway
  const door = step(abs(p.x.sub(0.5)), float(0.2)).mul(step(p.y, float(0.88)));
  const bg = mix(float(0.1), float(0.82), door);
  const head = step(length(p.sub(vec2(0.5, 0.56)).mul(vec2(1.0, 0.78))), float(0.075));
  const body = step(p.y, float(0.49)).mul(step(abs(p.x.sub(0.5)), p.y.oneMinus().mul(0.22).add(0.05)));
  const brim = step(abs(p.y.sub(0.625)), float(0.011)).mul(step(abs(p.x.sub(0.5)), float(0.13)));
  const crown = step(abs(p.y.sub(0.67)), float(0.045)).mul(step(abs(p.x.sub(0.5)), float(0.075)));
  const c1 = mix(bg, float(0.03), max(max(head, body), max(brim, crown)));
  // 2 headlights on a wet street
  const hl = (c: N) => exp(length(p.sub(c)).mul(-26)).mul(1.3);
  const streak = (x: N) => exp(abs(p.x.sub(x)).mul(-60)).mul(step(p.y, float(0.38))).mul(p.y.mul(2.2)).mul(0.6);
  const c2 = float(0.06).add(hl(vec2(0.42, 0.42))).add(hl(vec2(0.58, 0.42))).add(streak(float(0.42))).add(streak(float(0.58))).add(step(p.y, float(0.4)).mul(0.04));
  const proc: N = select(shot.lessThan(0.5), c0, select(shot.lessThan(1.5), c1, c2));
  const tn: N = texture(filmSrc, p); filmTexNodes.push(tn);
  const src = tn.rgb;   // the cutscene's picture, B&W graded (slightly crushed blacks, soft highlights)
  const srcL: N = smoothstep(0.04, 0.95, dot(src, vec3(0.3, 0.59, 0.11)));
  const base: N = mix(proc, srcL, filmUniforms.mix);
  const grain = h21(mod(p.mul(vec2(640, 360)).add(fr.mul(17.3)), float(997))).sub(0.5).mul(0.06);
  // a print scratch now and then (oversight 9 Dec: a full-height bright line read as a seam in stills): one frame in five,
  // faint, soft-edged, broken along its length rather than running the whole frame
  const sx = h21(vec2(fr, 1.7)), sBreak = step(0.45, h21(vec2(fr, floor(p.y.mul(7)).add(4.4))));
  const sc = smoothstep(0.0018, 0.0004, abs(p.x.sub(sx))).mul(step(0.8, h21(vec2(fr, 9.2)))).mul(sBreak).mul(0.16);
  const flick = h21(vec2(fr, 5.5)).mul(0.14).add(0.86);
  const vign = smoothstep(0.78, 0.25, length(p.sub(0.5)).mul(1.15));
  const lum = max(base.add(grain).add(sc), float(0)).mul(flick).mul(vign);
  return vec3(lum).mul(vec3(1.0, 0.96, 0.88)).mul(filmUniforms.play).add(float(1).sub(filmUniforms.play).mul(0.035));   // stopped: a dark screen
});

function albedoNode(ultra = false, /** High and Ultra: the light's direction along the face (uv), for relief */ along: N = null) {
  const base = attribute('color', 'vec3');
  const uvA = attribute('uv', 'vec2');
  const pat = attribute('pat', 'vec4');
  return Fn(() => {
    // the pattern id is a per-vertex float: interpolation leaves it a hair off the integer on some pixels (seen on
    // SwiftShader/WebGL2), so id.equal(13) failed there and those pixels fell through to another pattern (the chrome
    // door/jamb/stool speckle). Round it once. prm likewise: a hair under the integer would flip the variant.
    const id = floor(pat.x.add(0.5)), prm = pat.y.add(0.0005), variant = floor(prm), scl = fract(prm);
    const c = base.toVar();
    const col = vec3(c).toVar();
    const uvv = uvA.toVar();
    // a level top people lean on: the lamps and the far wall stand in the shine, sliding as one moves; a wet cloth's arcs and old rings break it up.
    // `ring` tints what a wet glass left: pale on varnish, brown on a coffee counter
    const lived = (base: N, gloss: N, ring: N): N => {
      const q = mod(positionWorld.xz, float(67)), w = normalize(positionWorld.sub(cameraPosition)), up = w.y.negate().max(0.03), rx = w.xz.div(up), fres = float(0.04).add(pow(float(1).sub(up), 4).mul(0.42)), px = length(fwidth(q));
      const at = mod(positionWorld.xz.add(rx.mul(1.7)), float(71)), far = smoothstep(2.2, 5.5, length(rx).mul(1.7));   // where the mirrored ray meets the ceiling; seen flat it meets the wall behind instead
      const lampR = smoothstep(0.66, 0.84, noise2(at.mul(0.8))).mul(3.4), wallR = noise2(vec2(atan(w.x, w.z).mul(9), 2.7)).mul(0.34).add(0.04), env = mix(vec3(0.16, 0.135, 0.1).add(vec3(1, 0.84, 0.6).mul(lampR)), vec3(1, 0.76, 0.5).mul(wallR), far);
      const arc = q.add(vec2(noise2(q.mul(1.3)), noise2(q.mul(1.3).add(9))).mul(0.35)), wipe = noise2(vec2(length(arc.sub(floor(arc.div(1.1)).add(0.5).mul(1.1))).mul(34), noise2(floor(arc.div(1.1))).mul(20))), rub = smoothstep(0.42, 0.7, fbm(q.mul(1.7).add(3))), shine = gloss.mul(float(1).sub(rub.mul(0.55))).mul(wipe.mul(0.5).add(0.7));
      const cq = q.div(0.31), cc = floor(cq), jit = vec2(h21(cc.add(3.3)), h21(cc.add(8.8))).sub(0.5).mul(0.6), rr = length(fract(cq).sub(0.5).sub(jit)).mul(0.31), R0 = h21(cc.add(5.5)).mul(0.008).add(0.033), gap = smoothstep(0.25, 0.6, noise2(q.mul(16)));
      const ringA = smoothstep(px.add(0.0032), 0.0006, abs(rr.sub(R0))).mul(step(0.74, h21(cc.add(1.1)))).mul(gap).mul(0.5), scr = smoothstep(0.35, 0.05, abs(noise2(q.mul(vec2(3, 9)).add(noise2(q.mul(2)).mul(3))).sub(0.5).mul(60))).mul(smoothstep(0.004, 0.001, px)).mul(0.12);
      return mix(base, base.mul(ring), ringA).mul(float(1).add(wipe.sub(0.5).mul(0.07))).mul(float(1).sub(scr)).add(env.mul(fres).mul(shine));
    };
    // 1 checker
    If(id.equal(1), () => {
      const s = select(scl.greaterThan(0.001), scl, float(0.3));
      const cell = floor(uvv.div(s)); const par = mod(cell.x.add(cell.y), 2);
      const dark = select(variant.greaterThan(0.5), vec3(0.32, 0.035, 0.03), c.mul(0.045));
      // Ultra (oversight: "too crisp and uniform"): every tile a shade off its neighbours, and grime packed into the grout
      const tone = ultra ? h21(cell).sub(0.5).mul(0.1).add(1) : float(1), gl = ultra ? float(0.035) : float(0.02), gd = ultra ? float(0.42) : float(0.25);
      // laid once and walked on for thirty years (oversight, Dec 2026: "too contrasty and flawless"): the white yellowed under old wax, the black
      // gone gray where feet go, streaks of marbling in each tile, corners broken off, black heel marks
      const age = clamp(pat.z.mul(1.6), 0, 1), px = length(fwidth(uvv)), near = smoothstep(0.02, 0.004, px), th = h21(cell.add(17.3)), wax = fbm(uvv.mul(0.42).add(4.7)), foot = smoothstep(0.4, 0.66, fbm(uvv.mul(vec2(0.62, 0.24)).add(9.1)));
      const along0 = select(th.lessThan(0.5), uvv, uvv.yx), streak = noise2(along0.mul(vec2(11, 90)).add(th.mul(50))).mul(near).sub(near.mul(0.5));
      const wh = c.mul(mix(vec3(1, 1, 1), vec3(0.86, 0.75, 0.52), smoothstep(0.3, 0.7, wax).mul(age).mul(0.85))).mul(float(1).sub(foot.mul(age).mul(0.24))).mul(streak.mul(0.16).add(1));
      const bk = mix(dark, vec3(0.115, 0.1, 0.082).add(dark.mul(0.6)), foot.mul(0.75).add(0.25).mul(age).mul(0.8)).mul(streak.mul(0.35).add(1));
      const tq = fract(uvv.div(s)), cq = min(tq, float(1).sub(tq)), chip = smoothstep(0.012, 0.0, cq.x.add(cq.y).sub(h21(cell.add(step(0.5, tq).mul(3.7)).add(2.2)).sub(0.8).mul(0.75)).add(noise2(uvv.mul(60)).sub(0.5).mul(0.05))).mul(age).mul(near);
      const hq = uvv.div(0.41), hc = floor(hq), ha = h21(hc.add(6.1)).mul(6.283), hp = fract(hq).sub(0.5), hu = hp.x.mul(cos(ha)).add(hp.y.mul(sin(ha))), hv = hp.y.mul(cos(ha)).sub(hp.x.mul(sin(ha))).add(hu.mul(hu).mul(0.9)), heel = smoothstep(0.014, 0.004, abs(hv)).mul(smoothstep(0.17, 0.09, abs(hu))).mul(step(0.62, h21(hc.add(1.9)))).mul(age).mul(foot.mul(0.6).add(0.25)).mul(near);
      const laid = mix(bk, wh, par).mul(h21(cell).sub(0.5).mul(age.mul(0.14)).add(1)).mul(tone).mul(lines(tq, gl).mul(gd).add(float(1).sub(gd)));
      col.assign(mix(mix(laid, vec3(0.03, 0.027, 0.024), heel.mul(0.75)), vec3(0.17, 0.14, 0.105), chip));
    });
    // 2 hex mosaic (approximated by offset round tiles)
    If(id.equal(2), () => {
      const s = float(0.026); const q = uvv.div(s); const row = floor(q.y);
      const qq = vec2(q.x.add(mod(row, 2).mul(0.5)), q.y); const f = fract(qq).sub(0.5);
      const tile = smoothstep(0.5, 0.38, length(f));
      const r = h21(floor(qq));
      const flower = step(0.93, h21(floor(qq.div(7)))).mul(step(length(fract(qq.div(7)).sub(0.5)), 0.2)); // occasional dark rosette
      const tc = mix(c, c.mul(0.18), flower).mul(r.mul(0.12).add(0.9));
      col.assign(mix(c.mul(0.55), tc, tile));
    });
    // 3 planks (boards along u)
    If(id.equal(3), () => {
      const bw = select(scl.greaterThan(0.001), scl, float(0.1));
      const board = floor(uvv.y.div(bw)); const seamL = h21(vec2(board, 3)).mul(2).add(1.2);
      const seg = floor(uvv.x.div(seamL).add(h21(vec2(board, 7))));
      const tone = h21(vec2(board, seg)).mul(0.35).add(0.8);
      const grain = sin(uvv.x.mul(9).add(noise2(uvv.mul(vec2(2, 40))).mul(6))).mul(0.06).add(1);
      const gap = smoothstep(0, 0.06, fract(uvv.y.div(bw))).mul(smoothstep(0, 0.012, fract(uvv.x.div(seamL).add(h21(vec2(board, 7))))));
      col.assign(c.mul(tone).mul(grain).mul(gap.mul(0.5).add(0.5)));
      // variant 1: factory maple, narrow strips under decades of machine oil: close tones, thin black joints, dark traffic stains
      If(variant.greaterThan(0.5), () => {
        const j = smoothstep(0, 0.07, fract(uvv.y.div(bw))).mul(smoothstep(0, 0.004, fract(uvv.x.div(seamL).add(h21(vec2(board, 7))))));
        const t2 = h21(vec2(board, seg.add(11))).mul(0.42).add(0.72), g2 = noise2(uvv.mul(vec2(3, 90))).mul(0.16).add(0.9);
        const oil = smoothstep(0.42, 0.78, fbm(uvv.mul(0.55))).mul(0.42).add(smoothstep(0.62, 0.8, fbm(uvv.mul(2.6).add(9))).mul(0.3));
        col.assign(c.mul(t2).mul(g2).mul(j.mul(0.78).add(0.22)).mul(float(1).sub(oil)));
      });
    });
    // 4 linoleum: speckle + faint 0.3 m tile seams
    If(id.equal(4), () => {
      const sp = noise2(uvv.mul(60)).mul(0.25).add(fbm(uvv.mul(3)).mul(0.2)).add(0.68);
      col.assign(c.mul(sp).mul(lines(fract(uvv.div(0.3)), float(0.008)).mul(0.12).add(0.88)));
    });
    // 5 terrazzo (variant 2: marble)
    If(id.equal(5), () => {
      If(variant.greaterThan(1.5).and(variant.lessThan(3.5)), () => {
        // v5.1 (oversight: "contour lines on a topo map"): Carrara-like. Domain-warped ridged noise gives soft, branching veins;
        // their width varies along them and a low-frequency mask fades them out; a faint secondary web and a warm cloudy body.
        // variant 3 (bold, wainscot slabs): veins at twice the frequency and stronger, plus a warm sheen from the room
        const bold = variant.greaterThan(2.5), vu = uvv.mul(select(bold, float(2.2), float(1)));
        const wq2 = vu.mul(0.45).add(vec2(fbm(vu.mul(0.6)), fbm(vu.mul(0.6).add(5.2))).mul(1.6));
        const ridge = float(1).sub(abs(fbm(wq2).mul(2).sub(1)));
        const vw = mix(float(0.03), float(0.12), fbm(uvv.mul(0.3).add(9.1)));
        const fade = smoothstep(0.32, 0.72, fbm(uvv.mul(0.22).add(3.3)));
        const vein = smoothstep(float(1).sub(vw), float(1), ridge).mul(fade);
        const ridge2 = float(1).sub(abs(fbm(wq2.mul(2.4).add(1.7)).mul(2).sub(1)));
        const vein2 = smoothstep(0.965, 1.0, ridge2).mul(fbm(uvv.mul(0.5).add(7.7)));
        const cloud = fbm(uvv.mul(0.55).add(1.7)).mul(0.1).add(0.95);
        const vk = select(bold, float(0.85), float(0.5));
        col.assign(mix(c.mul(vec3(1.03, 1.0, 0.95)).mul(cloud), c.mul(vec3(0.5, 0.49, 0.47)), clamp(vein.mul(vk).add(vein2.mul(vk.mul(0.35))), 0, 0.75)));
        // bold wainscot slabs (oversight v2b: the marble read flat beige on High at room distance): 1.2 x 0.75 m slabs, each a
        // shade apart, with dark seams: structure that survives the distance fade the veins don't
        If(bold, () => { const sq = uvv.div(vec2(1.2, 0.75)), seam = lines(fract(sq), float(0.012)), tone = h21(floor(sq)).mul(0.14).add(0.92); col.assign(mix(c.mul(0.55), col.mul(tone), seam)); });
        If(bold, () => { const rv = reflect(normalize(positionWorld.sub(cameraPosition)), normalize(normalWorld)); col.addAssign(vec3(1.0, 0.72, 0.42).mul(smoothstep(0.15, 0.7, rv.y)).mul(0.09)); });
      }).ElseIf(variant.greaterThan(3.5), () => {
        // variant 4: a polished column of golden veined marble (oversight: "smooth orange wax"): clouds of cream, honey and rose-gray, rust veins that
        // branch and thin out, white calcite threads; tall soft lights of the room standing in the polish, brighter at the edges
        const w1 = vec2(fbm(uvv.mul(vec2(1.7, 1.1))), fbm(uvv.mul(vec2(1.3, 1.9)).add(5.2))), wq = uvv.mul(vec2(1.15, 0.8)).add(w1.mul(1.35)), near = float(1).sub(smoothstep(0.004, 0.02, length(fwidth(uvv))));
        const r1 = float(1).sub(abs(fbm(wq).mul(2).sub(1))), r2 = float(1).sub(abs(fbm(wq.mul(2.7).add(3.1)).mul(2).sub(1))), r3 = float(1).sub(abs(fbm(wq.mul(1.8).add(11.7)).mul(2).sub(1))), thick = fbm(uvv.mul(0.7).add(9.1));
        const v1 = smoothstep(mix(float(0.985), float(0.86), thick), float(1), r1).mul(smoothstep(0.3, 0.6, thick.add(w1.x.mul(0.3)))), v2 = smoothstep(0.95, 1.0, r2).mul(0.6).mul(near.mul(0.7).add(0.3)), v3 = smoothstep(0.965, 1.0, r3).mul(near.mul(0.7).add(0.3));
        const cl = fbm(wq.mul(0.9).add(2.2)), lumC = dot(c, vec3(0.3, 0.59, 0.11)), body = mix(mix(c.mul(vec3(0.86, 0.8, 0.74)), vec3(lumC).mul(vec3(1.22, 1.12, 0.95)), smoothstep(0.35, 0.62, cl)), vec3(lumC).mul(vec3(0.92, 0.78, 0.7)), smoothstep(0.55, 0.75, w1.y).mul(0.6));
        const stone = mix(mix(body, vec3(0.2, 0.085, 0.035), v1.mul(0.78).add(v2.mul(0.45)).clamp(0, 0.85)), vec3(0.62, 0.57, 0.46), v3.mul(0.6));
        const nw = normalize(normalWorld), vv = normalize(cameraPosition.sub(positionWorld)), rr = reflect(vv.negate(), nw), az = atan(rr.x, rr.z), ed = float(1).sub(abs(dot(nw, vv))), bars = smoothstep(0.34, 0.06, abs(sin(az.mul(1.5).add(0.6)))).mul(smoothstep(0.9, 0.3, abs(rr.y))), lampV = noise2(vec2(az.mul(3), positionWorld.y.mul(0.8))).mul(0.6).add(0.5);
        col.assign(stone.mul(0.94).add(vec3(0.62, 0.48, 0.3).mul(bars.mul(lampV).mul(ed.mul(0.22).add(0.055)).add(ed.pow(4).mul(0.12)))));
      }).Else(() => {
        const chip = step(0.72, noise2(uvv.mul(55))); const chip2 = step(0.8, noise2(uvv.mul(35).add(7)));
        const strips = lines(fract(uvv.div(1.2)), float(0.006));
        col.assign(mix(c, c.mul(vec3(0.55, 0.5, 0.45)), chip).mul(mix(1, 1.15, chip2)).mul(strips.mul(0.3).add(0.7)));
      });
    });
    // 6 wallpaper: stripes + small motif (variant 1: trellis)
    If(id.equal(6), () => {
      const st = smoothstep(0.42, 0.5, abs(fract(uvv.x.div(0.16)).sub(0.5))).mul(0.12);
      const m = fract(uvv.mul(vec2(1 / 0.16, 1 / 0.2))).sub(0.5);
      const motif = select(variant.greaterThan(0.5), smoothstep(0.08, 0.0, abs(abs(m.x).sub(abs(m.y)))), smoothstep(0.14, 0.08, length(m)));
      col.assign(c.mul(float(1).sub(st)).mul(float(1).sub(motif.mul(0.22))).mul(fbm(uvv.mul(0.8)).mul(0.15).add(0.9)));
    });
    // 7 subway tile 3x6 in running bond
    If(id.equal(7), () => {
      const q = uvv.div(vec2(0.152, 0.076)); const row = floor(q.y); const qq = vec2(q.x.add(mod(row, 2).mul(0.5)), q.y);
      const f0 = fract(qq), e = min(min(f0.x, float(1).sub(f0.x)).mul(0.152), min(f0.y, float(1).sub(f0.y)).mul(0.076)), g = smoothstep(0.0009, 0.0026, e);   // 6 x 3 in, a 2 mm grout line
      const id2 = floor(qq), s = h21(id2), t = s.mul(0.1).add(0.92).mul(select(h21(id2.add(vec2(9.1, 4.7))).greaterThan(0.965), float(0.86), float(1))).mul(smoothstep(0.0, 0.009, e).mul(0.06).add(0.94)).mul(smoothstep(0.055, 0.072, f0.y.mul(0.076)).mul(0.05).add(1));   // each tile a shade off, a few replaced, the glaze rounding at the edge
      col.assign(mix(c.mul(vec3(0.5, 0.47, 0.42)).mul(noise2(uvv.mul(9)).mul(0.5).add(0.72)), c.mul(t).mul(noise2(uvv.mul(3)).mul(0.07).add(0.965)), g));
      // variant 1: Guastavino vault tile, 0.305 x 0.152 m, laid herringbone on the diagonal. Cell (i, j) of a tile-width grid:
      // (i - j) mod 4 = 0, 1 are the halves of a flat tile, 3, 2 the halves of an upright one
      If(variant.greaterThan(0.5), () => {
        const r = vec2(uvv.x.add(uvv.y), uvv.y.sub(uvv.x)).mul(0.7071 / 0.152).add(512), ci = floor(r), cf = fract(r), m4 = mod(ci.x.sub(ci.y), 4);
        const flat = m4.lessThan(1.5), a = select(flat, cf.x.add(m4), cf.y.add(float(3).sub(m4))), b = select(flat, cf.y, cf.x);   // along the tile 0..2, across 0..1
        const tid = select(flat, vec2(ci.x.sub(m4), ci.y), vec2(ci.x, ci.y.sub(float(3).sub(m4))).add(vec2(0.37, 0.61)));
        const e = min(min(a, float(2).sub(a)), min(b, float(1).sub(b))), j = smoothstep(0.018, 0.045, e), sh = h21(tid), dome = smoothstep(0.03, 0.3, e).mul(0.1).add(0.93);
        col.assign(mix(c.mul(vec3(0.6, 0.59, 0.57)), c.mul(sh.mul(0.26).add(0.86)).mul(mix(vec3(1.03, 1.0, 0.96), vec3(0.97, 1.0, 1.04), fract(sh.mul(7.3)))).mul(dome), j));
      });
    });
    // 8 two-tone dado: dark lower wall, a stripe, light upper (variant 1: higher line)
    If(id.equal(8), () => {
      const hgt = select(variant.greaterThan(0.5), float(1.45), float(1.2));
      const lower = step(uvv.y, hgt); const stripe = step(abs(uvv.y.sub(hgt)), 0.025);
      const darkC = vec3(0.13, 0.12, 0.075);
      col.assign(mix(mix(c, darkC, lower), vec3(0.06, 0.05, 0.035), stripe).mul(fbm(uvv.mul(vec2(0.7, 1.4))).mul(0.25).add(0.8)));
    });
    // 9 pressed tin ceiling: 0.3 m squares with embossed rings
    If(id.equal(9), () => {
      const f = fract(uvv.div(0.305)).sub(0.5); const r = length(f);
      const emb = sin(r.mul(38)).mul(0.08).add(smoothstep(0.5, 0.45, max(abs(f.x), abs(f.y))).mul(0.1)).add(0.9);
      // Ultra (oversight 10 Dec: "plain flat brown"): embossed relief read as light from below: each square's raised bead lit
      // on one side and shadowed on the other, a domed rosette, a fine cross-hatched field
      const m2 = max(abs(f.x), abs(f.y)), bead = smoothstep(0.44, 0.47, m2).mul(smoothstep(0.5, 0.48, m2));
      const side = select(abs(f.x).greaterThan(abs(f.y)), f.x, f.y).sign();
      const ros = smoothstep(0.17, 0.05, r), rosEdge = smoothstep(0.2, 0.17, r).mul(smoothstep(0.14, 0.17, r));
      const relief = float(1).add(bead.mul(side).mul(0.22)).add(ros.mul(0.14)).sub(rosEdge.mul(0.18)).add(sin(r.mul(52)).mul(0.05)).sub(smoothstep(0.3, 0.42, m2).mul(0.06));
      col.assign(c.mul(ultra ? relief : emb));
    });
    // 10 brick running bond (variant 1: painted; variant 2: ashlar, dressed stone blocks 1.2 x 0.6 m with fine light joints)
    If(id.equal(10), () => {
      const ash = variant.greaterThan(1.5);
      const q = uvv.div(select(ash, vec2(1.2, 0.6), vec2(0.2095, 0.0677))); const row = floor(q.y); const qq = vec2(q.x.add(mod(row, 2).mul(0.5)), q.y);
      const g = lines(fract(qq), select(ash, float(0.007), float(0.05))); const t = h21(floor(qq)), t2 = h21(floor(qq).add(vec2(3.7, 8.1)));
      const paint = variant.greaterThan(0.5);
      // ashlar (oversight v2b polish: "large tan bricks"): thin joints a touch lighter than the stone (lime pointing), each
      // block a shade and a hair of hue apart, the whole at about a third of the old contrast
      const ashC = c.mul(t.mul(0.09).add(0.955)).mul(mix(vec3(1.015, 1.0, 0.975), vec3(0.985, 1.0, 1.02), t2));
      const bc = select(ash, ashC, select(paint, c.mul(t.mul(0.06).add(0.95)), c.mul(t.mul(0.4).add(0.75))));
      const joint = select(ash, c.mul(vec3(1.07, 1.06, 1.04)), select(paint, c.mul(0.8), vec3(0.22, 0.2, 0.18)));
      col.assign(mix(joint, bc, g).mul(fbm(uvv.mul(select(ash, float(0.35), float(0.9)))).mul(select(ash, float(0.1), float(0.25))).add(select(ash, float(0.93), float(0.8)))));
      // brick (oversight, room pictures: "two to three times too big"; the scan was rubble in 10 cm courses): New York common bond
      // drawn at size, an 8 x 2 1/4 in face and a 3/8 in joint, every sixth course headers, each brick a little off in shade,
      // edges broken, light on the upper lip and shade under it; on painted walls the paint has filled the joints and let go in patches
      If(variant.lessThan(1.5), () => {
        const cr = floor(uvv.y.div(0.0677)), hdr = mod(cr, 6).greaterThan(4.5), bl = select(hdr, float(0.1048), float(0.2095));
        const wob = noise2(uvv.mul(38)).sub(0.5).mul(0.0042), fx = fract(uvv.x.div(bl).add(mod(cr, 2).mul(0.5))), bid = vec2(floor(uvv.x.div(bl).add(mod(cr, 2).mul(0.5))), cr);
        const ex = min(fx, float(1).sub(fx)).mul(bl).add(wob), fy = fract(uvv.y.div(0.0677)).mul(0.0677), ey = min(fy, float(0.0677).sub(fy)).add(wob);
        const face = smoothstep(0.0032, 0.0062, min(ex, ey)), s1 = h21(bid), s2 = h21(bid.add(vec2(5.3, 2.9)));
        const lip = smoothstep(0.052, 0.064, fy).mul(0.13).sub(smoothstep(0.014, 0.004, fy).mul(0.17));
        const grit = noise2(uvv.mul(210)).mul(0.16).add(0.92).mul(noise2(uvv.mul(vec2(24, 60))).mul(0.12).add(0.94));
        const raw = mix(c, c.mul(vec3(1.18, 0.96, 0.8)), s2).mul(s1.mul(0.42).add(0.74)).mul(select(s2.greaterThan(0.93), float(0.55), float(1)));
        const red = mix(vec3(0.3, 0.115, 0.075), vec3(0.36, 0.17, 0.11), s2).mul(s1.mul(0.4).add(0.75));
        const off = smoothstep(0.66, 0.72, fbm(uvv.mul(1.15).add(4.1)).add(noise2(uvv.mul(26)).mul(0.09)).add(pat.z.mul(0.09)).sub(0.045)).mul(paint.select(float(1), float(0)));
        const wall = mix(c.mul(s1.mul(0.1).add(0.93)), red, off), mort = select(paint, mix(c.mul(0.6), vec3(0.3, 0.28, 0.25), off), vec3(0.31, 0.285, 0.25).mul(smoothstep(0.03, 0.085, dot(c, vec3(0.3, 0.59, 0.11))).mul(0.72).add(0.13)).mul(noise2(uvv.mul(70)).mul(0.3).add(0.8)).mul(fbm(uvv.mul(1.7)).mul(0.6).add(0.6)));   // a dark wall is a smoked one: its joints are as black
        col.assign(mix(mort, select(paint, wall, raw).mul(lip.mul(select(paint, float(1.15), float(1))).add(1)), face).mul(grit).mul(fbm(uvv.mul(0.8)).mul(0.24).add(0.85)));
      });
    });
    // 11 paneling: vertical boards with V grooves and grain
    If(id.equal(11), () => {
      const bw = float(0.2); const b = floor(uvv.x.div(bw));
      const groove = smoothstep(0.0, 0.04, fract(uvv.x.div(bw)));
      const grain = sin(uvv.y.mul(12).add(noise2(uvv.mul(vec2(30, 2))).mul(5)).add(b.mul(3))).mul(0.07).add(1);
      col.assign(c.mul(h21(vec2(b, 1)).mul(0.25).add(0.85)).mul(grain).mul(groove.mul(0.55).add(0.45)));
    });
    // 12 acoustic drop ceiling: 2x4 ft grid + pinholes
    If(id.equal(12), () => {
      const g = lines(fract(uvv.div(vec2(0.61, 1.22))), float(0.012)); const pin = step(0.82, noise2(uvv.mul(140)));
      col.assign(mix(vec3(0.45, 0.43, 0.4), c.mul(float(1).sub(pin.mul(0.25))), g));
    });
    // 13 chrome / brushed steel: fake environment from the view reflection
    If(id.equal(13), () => {
      // world-space reflection (camera to surface, geometric world normal): no view-space normal, which the engine's
      // pipeline may not supply for an unlit material (speckle on chrome door leaves and jambs, engine board)
      const r = reflect(normalize(positionWorld.sub(cameraPosition)), normalize(normalWorld));
      // floor bounce below the horizon, bright ceiling/fixtures above, a narrow dark horizon band (studio-chrome look)
      const env = mix(float(0.5), float(1.05), smoothstep(-0.15, 0.55, r.y)).mul(float(1).sub(smoothstep(0.12, 0.0, abs(r.y.add(0.05))).mul(0.35)));
      // what stands round it: walls lighter and darker by direction, and the lamps, small and hard (matte plastic without them)
      const azC = atan(r.x, r.z), around = noise2(vec2(azC.mul(2.6), r.y.mul(2.2).add(5))).mul(0.62).add(0.66), lampC = smoothstep(0.72, 0.9, noise2(vec2(azC.mul(4.3).add(2), r.y.mul(3.1)))).mul(smoothstep(0.12, 0.4, r.y)).mul(1.5);
      col.assign(c.mul(select(variant.greaterThan(0.5), env.mul(0.5).add(0.5), env.mul(around))).add(c.mul(0.5).add(0.3).mul(lampC).mul(select(variant.greaterThan(0.5), float(0.3), float(1)))));
    });
    // 14 vinyl upholstery: tufted diamond + sheen
    If(id.equal(14), () => {
      const q = vec2(uvv.x.add(uvv.y), uvv.x.sub(uvv.y)).div(0.16); const f = fract(q).sub(0.5);
      // v5.1 (oversight: "camouflage"): fine grain comes from the leather texture (tiled small); darker creases along the
      // tuft diamonds' seams and in the button hollows; lighter rubbed wear on upward faces (arm tops, seat fronts)
      const tuft = smoothstep(0.0, 0.07, length(f)).mul(0.2).add(0.8);
      const seam = float(1).sub(smoothstep(0.0, 0.035, float(0.5).sub(max(abs(f.x), abs(f.y))))).mul(0.16);
      const rub = smoothstep(0.55, 0.95, normalWorld.y).mul(fbm(uvv.mul(3.0)).mul(0.5).add(0.5)).mul(0.22);
      const sheen = smoothstep(0.3, 1.0, normalView.y.abs().oneMinus()).mul(0.08);
      // variant 1: plain leather (chesterfields, club chairs: the buttons are geometry), grain + rub wear + sheen only
      // variant 2: a booth's sheet vinyl over channels: no grain, a soft shine from the lamps overhead, darker where backs and thighs have rubbed the
      // dye, fine cracks where it bends. By place in the room, as the channels' own uv runs round each roll
      const vw = normalize(positionWorld.sub(cameraPosition)), vr = reflect(vw, normalize(normalWorld)), wq2 = vec2(positionWorld.x.add(positionWorld.z.mul(0.7)), positionWorld.y.add(positionWorld.z.mul(0.31))), vnv = float(1).sub(abs(dot(vw, normalize(normalWorld))));
      const shine = pow(max(vr.y, float(0)), float(7)).mul(0.6).add(vnv.pow(4).mul(0.3)), crack = smoothstep(0.035, 0.012, abs(fbm(mod(wq2, float(41)).mul(vec2(9, 26))).sub(0.5))).mul(smoothstep(0.5, 0.68, fbm(mod(wq2, float(41)).mul(1.9).add(3)))).mul(pat.z.mul(0.5).add(0.25));
      const sheet = mix(c.mul(fbm(mod(wq2, float(41)).mul(2.2)).mul(pat.z.mul(0.5).add(0.12)).add(float(0.92).sub(pat.z.mul(0.22)))), c.mul(1.7).add(0.05), crack.mul(smoothstep(0.5, 0.9, normalWorld.y).mul(0.5).add(0.14))).add(vec3(0.32, 0.3, 0.27).mul(shine).mul(float(1).sub(crack)));
      col.assign(select(variant.greaterThan(1.5), sheet, select(variant.greaterThan(0.5), c.mul(float(1).add(rub).add(sheen.mul(1.6))), c.mul(tuft).mul(float(1).sub(seam)).mul(float(1).add(rub).add(sheen.mul(1.6))))));
    });
    // 41 stainless steel (oversight: "gray boxes"): the room as a brushed sheet shows it, by the reflected ray: lamps and ceiling above, the wall behind the
    // viewer with its lit and dark places, the counter's shade below; drawn out along the grain, dulled and smeared by wear
    If(id.equal(41), () => {
      const sw = normalize(positionWorld.sub(cameraPosition)), sr = reflect(sw, normalize(normalWorld)), az = atan(sr.x, sr.z), pol = step(1.5, variant), plate = step(0.5, variant).mul(float(1).sub(pol));
      const grain = noise2(vec2(uvv.x.mul(3), uvv.y.mul(720))).sub(0.5).mul(smoothstep(0.0022, 0.0007, fwidth(uvv.y))), up = sr.y.add(grain.mul(0.12).mul(float(1).sub(pol)));
      const wallS = mix(vec3(0.42, 0.385, 0.33), vec3(0.72, 0.68, 0.6), noise2(vec2(az.mul(mix(float(1.7), float(3.4), pol)), sr.y.mul(2.2)))), dark = smoothstep(0.52, 0.66, noise2(vec2(az.mul(2.6).add(9), 3.3))).mul(0.5);
      const lampsS = smoothstep(0.7, 0.95, noise2(vec2(az.mul(4.1).add(2), 7.7))).mul(smoothstep(0.18, 0.36, up)).mul(smoothstep(0.75, 0.5, up)).mul(mix(float(0.7), float(1.5), pol));
      const pic0 = mix(mix(vec3(0.25, 0.245, 0.23), wallS.mul(float(1).sub(dark)), smoothstep(mix(float(-0.34), float(-0.12), pol), mix(float(0.1), float(-0.02), pol), up)), vec3(0.8, 0.78, 0.71), smoothstep(mix(float(0.16), float(0.34), pol), mix(float(0.72), float(0.46), pol), up)).add(vec3(1, 0.94, 0.82).mul(lampsS));
      const smear = fbm(uvv.mul(vec2(26, 3.2))), film = smoothstep(0.42, 0.75, smear).mul(pat.z);
      const steel = pic0.mul(c.mul(1.55)).mul(grain.mul(0.35).mul(float(1).sub(pol)).add(1)).mul(float(1).sub(film.mul(0.3))).add(vec3(0.05, 0.047, 0.04).mul(film));
      // the plate: black where it is seasoned, brown and dull at the scraped edges, wet with fat in the middle
      const burnt = fbm(uvv.mul(3.3).add(1.7)), oil = smoothstep(0.42, 0.62, fbm(uvv.mul(2.1).add(5))), dry = mix(vec3(0.026, 0.022, 0.019), vec3(0.11, 0.07, 0.038), smoothstep(0.45, 0.7, burnt)).mul(noise2(uvv.mul(vec2(140, 9))).mul(0.4).add(0.8));
      col.assign(mix(steel, dry.add(pic0.mul(oil.mul(0.16).add(0.03))), plate));
    });
    // 42 a printed label: paper, a border, lines of type too small to read, a device; inks from the fraction of p
    If(id.equal(42), () => {
      const v = floor(pat.y), s0 = fract(pat.y), px = fwidth(uvv.y), is = (n: number) => step(abs(v.sub(n)), float(0.5)), s1 = fract(s0.mul(7.3)), s2 = fract(s0.mul(23.7));
      const ink = select(s0.lessThan(0.22), vec3(0.3, 0.035, 0.025), select(s0.lessThan(0.42), vec3(0.03, 0.028, 0.026), select(s0.lessThan(0.6), vec3(0.03, 0.09, 0.045), select(s0.lessThan(0.78), vec3(0.03, 0.05, 0.13), vec3(0.2, 0.085, 0.025)))));
      const gold = vec3(0.42, 0.27, 0.075), alt = select(s1.lessThan(0.5), gold, select(s1.lessThan(0.75), vec3(0.42, 0.13, 0.03), vec3(0.32, 0.31, 0.26)));
      const X = uvv.x, Y = uvv.y, ed = min(min(X, float(1).sub(X)).mul(1.3), min(Y, float(1).sub(Y))), frame = smoothstep(0.03, 0.045, ed).mul(smoothstep(0.085, 0.07, ed));
      // type: letters as blocks with gaps, softened to an even gray once they are smaller than a pixel
      const type = (y: N, h: number, w: number, n: number, sd: number) => { const q = X.sub(0.5).div(w).add(0.5), l = q.mul(n), g = h21(vec2(floor(l).add(s2.mul(91)), sd)), inside = step(float(0), q).mul(step(q, float(1))).mul(step(abs(Y.sub(y)), float(h / 2)));
        const fx = fract(l), ty = Y.sub(y).div(h).add(0.5), stem = step(float(0.12), fx).mul(step(fx, float(0.4))).add(step(float(0.62), fx).mul(step(fx, float(0.86))).mul(step(float(0.35), g))), bar = step(abs(ty.sub(g.mul(0.8).add(0.1))), float(0.13)).mul(step(float(0.12), fx)).mul(step(fx, float(0.86)));
        return inside.mul(mix(clamp(stem.add(bar), 0, 1).mul(step(float(0.06), g)), float(0.55), smoothstep(0.35 * h, 0.9 * h, px.mul(1.6)))); };
      const oval = (rx: number, ry: number, cy: number) => length(vec2(X.sub(0.5).div(rx), Y.sub(cy).div(ry)));
      const small = max(max(type(float(0.24), 0.05, 0.62, 22, 3), type(float(0.16), 0.045, 0.5, 18, 5)), type(float(0.86), 0.05, 0.55, 17, 9));
      const word = type(float(0.6), 0.2, 0.78, 7, 1), crest = smoothstep(0.98, 1.02, oval(0.17, 0.13, 0.4)).oneMinus();
      const l0 = mix(mix(mix(c, ink, max(frame, small.mul(0.8))), ink, word), alt, crest.mul(0.85));
      const l1 = mix(ink.mul(0.55).add(0.008), gold, max(max(frame, small.mul(0.8)), max(word, crest.mul(0.6))));
      const sash = abs(Y.sub(0.52).sub(X.sub(0.5).mul(0.55))), l2 = mix(mix(c, ink, max(small.mul(0.7), smoothstep(0.2, 0.19, sash))), mix(ink, c, type(float(0.52).add(X.sub(0.5).mul(0.55)), 0.17, 0.8, 8, 2)), smoothstep(0.16, 0.15, sash));
      const l3 = mix(mix(select(Y.greaterThan(0.52), ink, c), select(Y.greaterThan(0.52), c, ink), max(type(float(0.74), 0.18, 0.7, 6, 4), type(float(0.2), 0.07, 0.6, 14, 6))), alt, smoothstep(1.02, 0.98, oval(0.15, 0.17, 0.5)));
      const o4 = oval(0.5, 0.5, 0.5), l4 = mix(mix(mix(c, ink, max(type(float(0.55), 0.2, 0.66, 6, 7), type(float(0.32), 0.07, 0.5, 12, 8))), alt, smoothstep(0.84, 0.87, o4)), vec3(0.03, 0.028, 0.02), smoothstep(0.97, 1.0, o4));
      const l5 = mix(mix(c, alt, step(float(0.8), Y).add(step(Y, float(0.1)))), ink, max(max(type(float(0.5), 0.36, 0.42, 2, 11), type(float(0.9), 0.08, 0.7, 12, 12)), max(step(abs(Y.sub(0.76)), float(0.012)), type(float(0.2), 0.06, 0.7, 16, 13))));
      const lab = l0.mul(is(0)).add(l1.mul(is(1))).add(l2.mul(is(2))).add(l3.mul(is(3))).add(l4.mul(is(4))).add(l5.mul(is(5)));
      col.assign(lab.mul(noise2(vec2(X.mul(5).add(s2.mul(40)), Y.mul(4))).mul(0.22).add(0.84)));
    });
    // polished marble under foot: the lamps lie in it, long and warm, until the wear takes them (pat.z)
    If(id.equal(5).and(variant.greaterThan(1.5)).and(normalWorld.y.greaterThan(0.7)), () => { col.assign(lived(col, float(1.5).sub(pat.z.mul(0.7)), vec3(1, 1, 1))); });
    // 40 glazed china: plates, cups, bowls. The glaze shows the lamps above as a soft light where it curves up to them, and the room at its edges
    If(id.equal(40), () => {
      const cw = normalize(positionWorld.sub(cameraPosition)), cn = normalize(normalWorld), cr = reflect(cw, cn), cf = float(1).sub(abs(dot(cw, cn)));
      col.assign(c.mul(noise2(uvv.mul(14)).mul(0.05).add(0.96)).add(vec3(0.5, 0.48, 0.44).mul(smoothstep(0.62, 0.98, cr.y).pow(2).mul(0.8).add(cf.pow(4).mul(0.35)))));
    });
    // 15 formica (variant 0 boomerang-dots, 1 linen, 2 speckle)
    If(id.equal(15), () => {
      // v5 (oversight 10 Dec: "flat blank white, no material"): the three period patterns at real scale
      const ln = noise2(uvv.mul(120)).mul(0.05).add(0.975);
      // 1 linen: a fine woven crosshatch of slubby threads
      const tx = sin(uvv.x.mul(5200).add(noise2(uvv.mul(vec2(4, 60))).mul(6))).mul(0.5).add(0.5), ty = sin(uvv.y.mul(5200).add(noise2(uvv.mul(vec2(60, 4))).mul(6))).mul(0.5).add(0.5);
      const lpx = max(fwidth(uvv.x), fwidth(uvv.y)), linen = float(1).sub(smoothstep(0.75, 1.0, tx).mul(0.07).add(smoothstep(0.75, 1.0, ty).mul(0.06)).mul(smoothstep(0.0006, 0.0002, lpx))).mul(fbm(uvv.mul(1.6)).mul(0.1).add(0.95));   // threads 1.2 mm apart, gone before they can alias (a 7 mm grid showed on the counters)
      // 0 boomerang: scattered angled V shapes in two tones on a 9 cm cell
      const bc = floor(uvv.div(0.09)), bf = fract(uvv.div(0.09)).sub(0.5), ang = h21(bc).mul(6.283);
      const ca = cos(ang), sa = sin(ang), bq = vec2(bf.x.mul(ca).sub(bf.y.mul(sa)), bf.x.mul(sa).add(bf.y.mul(ca)));
      const arm = (dx: N) => { const p2 = vec2(bq.x.sub(dx.mul(0.12)).abs(), bq.y.add(bq.x.abs().mul(0.7)).sub(0.05)); return smoothstep(0.035, 0.02, length(max(p2.sub(vec2(0.13, 0.0)), vec2(0)))); };
      const boom = max(arm(float(0)), arm(float(0.0))).mul(step(0.35, h21(bc.add(3.1))));
      const boomCol = mix(c, select(h21(bc.add(7.7)).greaterThan(0.5), c.mul(vec3(0.62, 0.72, 0.85)), c.mul(vec3(1.0, 0.72, 0.55))), boom.mul(0.55));
      // 2 speckle: fine flecks in two tones
      const sp1 = step(0.88, noise2(uvv.mul(160))), sp2 = step(0.9, noise2(uvv.mul(170).add(9.1)));
      const speck = c.mul(float(1).sub(sp1.mul(0.25))).add(sp2.mul(0.08));
      col.assign(select(variant.lessThan(0.5), boomCol, select(variant.lessThan(1.5), c.mul(linen), speck)).mul(ln));
      If(normalWorld.y.greaterThan(0.7), () => { col.assign(lived(col, float(0.55), vec3(0.62, 0.47, 0.32))); });
    });
    // 45 printed oilcloth, 46 printed linoleum: both soften themselves with distance
    If(id.equal(45), () => {
      const near = float(1).sub(smoothstep(0.004, 0.016, length(fwidth(uvv)))), q = uvv.div(0.05).add(100.25), e = fract(q), a = smoothstep(0.02, 0.06, e.x).mul(smoothstep(0.54, 0.5, e.x)), b = smoothstep(0.02, 0.06, e.y).mul(smoothstep(0.54, 0.5, e.y)), white = vec3(0.78, 0.74, 0.63);
      const rib = sin(uvv.x.add(uvv.y).mul(2600)).mul(0.12).add(0.88), chk = mix(white, c, a.add(b).mul(0.5).mul(mix(float(1), rib, near))), mean = mix(white, c, 0.52);
      // in every fourth white square a sprig: two leaves and a small round flower
      const cl = floor(q), w = e.sub(vec2(0.78, 0.78)), has = step(mod(cl.x, 2).add(mod(cl.y, 2)), 0.5), fl = smoothstep(0.1, 0.07, length(w.sub(vec2(0, 0.05)))), lf = smoothstep(0.06, 0.035, length(vec2(w.x.abs().sub(0.08), w.y.add(0.07)).mul(vec2(0.62, 1))));
      const pr = mix(mix(chk, vec3(0.09, 0.2, 0.07), lf.mul(has)), mix(c.mul(0.9), vec3(0.8, 0.6, 0.12), smoothstep(0.045, 0.025, length(w.sub(vec2(0, 0.05))))), fl.mul(has));
      const cr = abs(fract(uvv.div(vec2(0.31, 0.27)).add(0.5)).sub(0.5)).mul(vec2(0.31, 0.27)), fold = smoothstep(0.004, 0.0008, min(cr.x, cr.y)), ridge = smoothstep(0.016, 0.0, min(cr.x, cr.y));
      const rub = smoothstep(0.5, 0.78, fbm(uvv.mul(4.3).add(7.7)).add(ridge.mul(0.1))).mul(pat.z), weave = sin(uvv.x.mul(3800)).mul(sin(uvv.y.mul(3800))).mul(0.1).mul(near).add(0.92);
      const o2 = mix(mix(mean, pr, near.mul(0.85).add(0.15)), vec3(0.62, 0.57, 0.46).mul(weave), rub.mul(0.8).add(fold.mul(0.4).mul(near)).clamp(0, 0.9));
      // the lamp hangs 0.9 m over the middle of the cloth: its soft image in the glaze, dull where the print is rubbed, broken at the creases
      const p1 = dFdx(positionWorld), p2 = dFdy(positionWorld), u1 = dFdx(uvv), u2 = dFdy(uvv), dt = u1.x.mul(u2.y).sub(u2.x.mul(u1.y)), sg = select(dt.greaterThan(0), float(1), float(-1)).div(max(abs(dt), float(1e-12))), TX = p1.mul(u2.y).sub(p2.mul(u1.y)).mul(sg), BX = p2.mul(u1.x).sub(p1.mul(u2.x)).mul(sg);
      const toL = normalize(vec3(0, 0.9, 0).sub(TX.mul(uvv.x)).sub(BX.mul(uvv.y))), wob = vec3(noise2(uvv.mul(23)).sub(0.5), 0, noise2(uvv.mul(19).add(5)).sub(0.5)).mul(0.07).add(vec3(ridge.mul(0.05), 0, 0)), rrO = reflect(normalize(positionWorld.sub(cameraPosition)), normalize(normalize(normalWorld).add(wob))), sp = max(dot(rrO, toL), float(0));
      const gz = pow(sp, float(70)).mul(0.5).add(pow(sp, float(11)).mul(0.13)).mul(step(0.9, normalWorld.y)).mul(float(1).sub(rub.mul(0.75)));
      col.assign(o2.mul(fbm(uvv.mul(2.1)).mul(0.16).add(0.92)).mul(float(1).sub(ridge.sub(fold).mul(0.1).clamp(0, 1))).add(vec3(1, 0.9, 0.72).mul(gz)));
    });
    If(id.equal(46), () => {
      const px = length(fwidth(uvv)), near = float(1).sub(smoothstep(0.006, 0.03, px)), q = uvv.div(0.2286).add(64), cl = floor(q), e = abs(fract(q).sub(0.5)), odd = mod(cl.x.add(cl.y), 2), hq = h21(cl.add(0.7));
      const dirq = select(odd.greaterThan(0.5), uvv, uvv.yx), marb = smoothstep(0.42, 0.72, fbm(dirq.mul(vec2(7, 13)).add(hq.mul(31)))), pale = mix(vec3(0.3, 0.27, 0.19), c, 0.45), blk = mix(mix(c, c.mul(0.8), marb), mix(pale, pale.mul(0.86), marb), odd).mul(hq.mul(0.12).add(0.94));
      const m = max(e.x, e.y), line = smoothstep(0.012, 0.004, abs(m.sub(0.4))), dia = smoothstep(0.1, 0.085, e.x.oneMinus().sub(0.5).add(e.y.oneMinus().sub(0.5))), pr = mix(mix(blk, vec3(0.2, 0.075, 0.04), line.mul(0.55).mul(near)), vec3(0.22, 0.07, 0.04), dia.mul(near.mul(0.6).add(0.4)));
      // the print walks off: down to the brown body in patches, scuffs of heels, dirt where nobody mops; sheets meet every 1.83 m
      const lane = fbm(uvv.mul(0.62).add(4.4)), bare = smoothstep(0.52, 0.8, lane.mul(0.62).add(fbm(uvv.mul(5.2)).mul(0.4))).mul(pat.y), scuff = smoothstep(0.74, 0.86, noise2(uvv.mul(vec2(9, 46)).add(lane.mul(20)))).mul(near), seam = smoothstep(0.005, 0.0015, abs(fract(uvv.x.div(1.83)).sub(0.5)).mul(1.83));
      const body = vec3(0.17, 0.125, 0.08).mul(noise2(uvv.mul(70)).mul(0.3).mul(near).add(0.85)), o2 = mix(pr, body, bare.mul(0.85));
      col.assign(o2.mul(smoothstep(0.3, 0.75, fbm(uvv.mul(1.3).add(9.1))).mul(-0.28).add(1.05)).mul(float(1).sub(scuff.mul(0.2))).mul(float(1).sub(seam.mul(0.6))));
    });
    // 43 a bar's top: grain under varnish
    If(id.equal(43), () => {
      const gr = noise2(uvv.mul(vec2(2.2, 46))).mul(0.5).add(noise2(uvv.mul(vec2(7, 170))).mul(0.3)), wood = c.mul(gr.mul(0.75).add(0.68)).mul(fbm(uvv.mul(vec2(0.9, 2.4))).mul(0.3).add(0.85));
      col.assign(select(normalWorld.y.greaterThan(0.7), lived(wood, float(1), vec3(1.7, 1.55, 1.35)), wood));
    });
    // 38 a filled bottle: liquid and glass swallow the light in the middle, the edges glow with what comes through, and a lamp and a
    // window stand in it as tall narrow highlights
    If(id.equal(38), () => {
      const n = normalize(normalWorld), v = normalize(cameraPosition.sub(positionWorld)), nv = abs(dot(n, v)), r = reflect(v.negate(), n);
      const side = atan(r.x, r.z), bar = smoothstep(0.17, 0.05, abs(side.sub(0.9))).mul(0.9).add(smoothstep(0.1, 0.03, abs(side.add(1.7))).mul(0.6)).mul(smoothstep(0.75, 0.35, abs(r.y)));
      // p above 0: how far up its height it is filled; empty glass over the liquid lets the shelf behind through. wear: dust lying on the shoulders
      const empty = step(0.001, pat.y).mul(smoothstep(pat.y.sub(0.002), pat.y.add(0.002), uvv.y)), full = c.mul(float(1).sub(nv).pow(1.6).mul(1.9).add(0.3)), hollow = mix(c, vec3(0.13, 0.125, 0.11), 0.4).mul(float(1).sub(nv).pow(1.8).mul(1.5).add(0.38)), dust = pat.z.mul(smoothstep(-0.1, 0.75, n.y)).mul(0.6).add(pat.z.mul(0.12));
      col.assign(mix(mix(full, hollow, empty).add(vec3(0.85, 0.83, 0.78).mul(bar).mul(float(1).sub(pat.z.mul(0.55)))), vec3(0.3, 0.27, 0.22), dust));
    });
    // 17 mirror: dark, silvered, view dependent
    If(id.equal(17), () => {
      // v5 (oversight: "black slabs"): smoked, antiqued silver; a bright band where the reflection looks up toward the lit
      // ceiling, foxing (dark desilvered spots) and a warm cast; the final pass adds a self-lit term (see mirrorAdd)
      const r = positionViewDirection.negate().reflect(normalView);
      const fox = smoothstep(0.62, 0.78, fbm(uvv.mul(5.5).add(2.3)));
      const band = smoothstep(-0.25, 0.55, r.y).mul(0.55).add(0.35);
      // the authored tint now scales it (oversight Arden v4: "the mirror reads as a pale plaster wall"): the kit's default
      // mirror colour (#8f9490) is 1, so untinted mirrors are as before; a smoked bar mirror tints down to ~0.2
      // only a clearly darkened tint counts (oversight sweep, 17 Dec): the grades' value shift (0.74-1) and light tints leave
      // mirrors exactly as before; a smoked tint (ratio luminance under ~0.6) blends in fully
      const rM = min(c.div(vec3(0.561, 0.58, 0.565)), vec3(1)), tintK = mix(vec3(1), rM, float(1).sub(smoothstep(0.55, 0.75, dot(rM, vec3(0.3, 0.59, 0.11)))));
      col.assign(vec3(0.62, 0.58, 0.5).mul(band).mul(float(1).sub(fox.mul(0.55))).mul(fbm(uvv.mul(1.3)).mul(0.2).add(0.85)).mul(tintK));
      // what it reflects (oversight: "gray slabs"): a soft picture of a room 3.4 m deep, found along the reflected ray, so it slides
      // as the player moves: ceiling, a wall with a rail and dark dado, the shapes of furniture and people-height clutter, lamps, a bright window
      const rw = reflect(normalize(positionWorld.sub(cameraPosition)), normalize(normalWorld)), k = float(3.4).div(max(length(rw.xz), float(0.18)));
      const hy = rw.y.mul(k), hp = mod(positionWorld.xz.add(rw.xz.mul(k)), float(53)), al = hp.x.add(hp.y.mul(0.83));
      const wall0 = mix(vec3(0.31, 0.26, 0.185), vec3(0.44, 0.375, 0.265), smoothstep(-0.6, 1.1, hy)).mul(noise2(vec2(al.mul(0.9), hy.mul(0.5))).mul(0.3).add(0.85));
      const winB = smoothstep(0.7, 0.72, noise2(vec2(al.mul(0.3).add(7), 2.5))).mul(smoothstep(-0.7, -0.55, hy)).mul(smoothstep(1.0, 0.85, hy));
      const stuff = smoothstep(0.36, 0.58, noise2(vec2(al.mul(2.1), 0.7)).mul(0.6).add(step(0.5, fract(al.mul(0.8))).mul(0.24)).add(noise2(vec2(al.mul(6.1), hy.mul(3))).mul(0.16)).sub(hy.add(0.62).mul(0.7)));
      const pf = fract(al.mul(0.62)), pw = h21(vec2(floor(al.mul(0.62)), 5)), inF = (e: number) => step(float(0.3 + e), pf).mul(step(pf, pw.mul(0.22).add(0.52 - e))).mul(step(float(0.12 + e), hy)).mul(step(hy, pw.mul(0.3).add(0.42 - e))).mul(step(float(0.3), pw));   // framed things on the far wall
      const df = fract(al.mul(0.151).add(0.31)), door = step(float(0.04), df).mul(step(df, float(0.18))).mul(step(hy, float(0.62)));
      const lampB = smoothstep(0.16, 0.03, length(vec2(fract(al.mul(0.42)).sub(0.5).mul(2.4), hy.sub(1.02)))).mul(1.3);
      const dado = mix(wall0, wall0.mul(vec3(0.5, 0.44, 0.38)), step(hy, float(-0.42))), wallC = mix(mix(mix(dado, vec3(0.13, 0.08, 0.05), door), vec3(0.09, 0.065, 0.045), inF(0)), vec3(0.36, 0.33, 0.27).mul(pw.mul(0.8).add(0.5)), inF(0.035));
      const room = mix(mix(wallC, vec3(0.66, 0.68, 0.66), winB), mix(vec3(0.1, 0.075, 0.055), vec3(0.2, 0.13, 0.09), noise2(vec2(al.mul(2.3), 4.4))), stuff).mul(select(hy.lessThan(-0.36).and(hy.greaterThan(-0.42)), float(0.55), float(1)));
      // variants 4 and 5: what stands across a lunch room: letter boards over a steel back counter with cups; a deli's shelves of cans under hanging salamis
      // seen across the room in old silver: soft edges, half its contrast gone, people-height shadows before it
      const sb = (v: N, a: number, b: number, w: number) => smoothstep(a - w, a + w, v).mul(float(1).sub(smoothstep(b - w, b + w, v))), lb = fract(al.div(1.9)), inLB = sb(lb, 0.06, 0.9, 0.012).mul(sb(hy, 0.02, 0.72, 0.02)), row4 = floor(hy.mul(13)), let4 = sb(fract(hy.mul(13)), 0.3, 0.7, 0.16).mul(smoothstep(0.35, 0.6, noise2(vec2(al.mul(17), row4.mul(3.7))))).mul(step(fract(lb.mul(2.2)), noise2(vec2(row4, floor(lb.mul(2.2)).add(floor(al.div(1.9)).mul(3)))).mul(0.45).add(0.4)));
      const cupsR = sb(hy, -0.145, -0.055, 0.015).mul(sb(fract(al.mul(9)), 0.14, 0.86, 0.1)), steelR = mix(vec3(0.16, 0.16, 0.155), vec3(0.34, 0.34, 0.32), noise2(vec2(al.mul(3), 1.7))), room4 = mix(mix(mix(wall0.mul(0.8), steelR, sb(hy, -0.62, -0.16, 0.02)), vec3(0.42, 0.39, 0.32), cupsR), mix(vec3(0.045, 0.042, 0.038), vec3(0.36, 0.33, 0.26), let4.mul(0.6)), inLB);
      const sr = floor(hy.mul(3.1)), sf = fract(hy.mul(3.1)), cu = al.mul(8.5).add(noise2(vec2(al.mul(1.3), sr)).mul(0.8)), cn = floor(cu), hc = h21(vec2(floor(cn.div(3)), sr.add(9))), shelfZ = sb(hy, -0.45, 0.62, 0.02), can = float(1).sub(smoothstep(hc.mul(0.25).add(0.46), hc.mul(0.25).add(0.54), sf)).mul(sb(fract(cu), 0.08, 0.92, 0.07)).mul(shelfZ).mul(step(float(0.12), h21(vec2(cn, sr)))), canC = select(hc.lessThan(0.25), vec3(0.24, 0.07, 0.05), select(hc.lessThan(0.5), vec3(0.09, 0.13, 0.07), select(hc.lessThan(0.75), vec3(0.32, 0.26, 0.15), vec3(0.1, 0.12, 0.19)))).mul(smoothstep(0.5, 0.0, abs(fract(cu).sub(0.4))).mul(0.6).add(0.6));
      const sal = sb(hy, 0.66, 1.05, 0.03).mul(sb(fract(al.mul(6)), 0.24, 0.76, 0.08)).mul(step(float(0.35), h21(vec2(floor(al.mul(6).div(4)), 3)))), room5 = mix(mix(mix(wall0.mul(0.8), vec3(0.2, 0.13, 0.075), sb(sf, 0.91, 1.05, 0.03).mul(shelfZ)), canC, can), vec3(0.17, 0.065, 0.045), sal);
      const shadeP = smoothstep(0.45, 0.62, noise2(vec2(al.mul(1.6).add(3), 0.4))).mul(float(1).sub(smoothstep(-0.25, 0.25, hy.sub(noise2(vec2(al.mul(1.6), 8.1)).mul(0.5))))).mul(0.6), soft = (v: N) => mix(v, vec3(0.2, 0.175, 0.135), 0.3).mul(float(1).sub(shadeP));
      const seen = select(variant.greaterThan(4.5), soft(room5), select(variant.greaterThan(3.5), soft(room4), room));
      const below = mix(seen, vec3(0.13, 0.105, 0.085), smoothstep(-1.2, -1.45, hy)), pic = mix(below, vec3(0.47, 0.44, 0.37), smoothstep(1.15, 1.3, hy)).add(vec3(1.0, 0.84, 0.6).mul(lampB));
      // variant 2: behind a bar. The bottles stand a hand's breadth in front of it, so their backs show in it, sliding against the fronts as one moves
      const dn = float(0.13).div(max(abs(dot(rw, normalWorld)), float(0.2))), bu = uvv.x.add(rw.x.mul(normalWorld.z).add(rw.z.mul(normalWorld.x)).mul(dn)), by = uvv.y.add(rw.y.mul(dn));
      const row = select(variant.greaterThan(2.5), select(by.greaterThan(1.82), float(1.82), select(by.greaterThan(1.46), float(1.46), float(1.1))) /* 3: the hotel bar's shelves */, select(by.greaterThan(1.565), float(1.565), float(1.265))), bc = floor(bu.div(0.108)), h1 = h21(vec2(bc, row)), h2 = h21(vec2(bc.add(3.7), row.mul(5))), bh = h1.mul(0.1).add(0.2), hy2 = by.sub(row), bx = abs(fract(bu.div(0.108)).sub(0.5).add(h2.sub(0.5).mul(0.2))).mul(0.108);
      const rad = mix(float(0.034), float(0.012), smoothstep(bh.mul(0.6), bh.mul(0.78), hy2)), glassy = smoothstep(rad.add(0.003), rad.sub(0.003), bx).mul(step(float(0), hy2)).mul(step(hy2, bh)).mul(step(float(0.1), h2)).mul(step(by, select(variant.greaterThan(2.5), float(2.2), float(1.9))));
      const tone = select(h1.lessThan(0.3), vec3(0.16, 0.075, 0.03), select(h1.lessThan(0.55), vec3(0.05, 0.1, 0.045), select(h1.lessThan(0.75), vec3(0.3, 0.18, 0.06), vec3(0.24, 0.25, 0.23)))).mul(smoothstep(0, 0.034, bx).mul(0.8).add(0.55)), tag = step(hy2, bh.mul(0.5)).mul(step(bh.mul(0.18), hy2)).mul(step(float(0.25), h2)), shelfB = step(abs(by.sub(row).add(0.012)), float(0.013));
      const bar = mix(mix(pic, mix(tone, vec3(0.42, 0.37, 0.28).mul(h2.mul(0.5).add(0.5)), tag), glassy), vec3(0.07, 0.045, 0.03), shelfB);
      col.assign(select(variant.greaterThan(1.5).and(variant.lessThan(3.5)), bar, pic).mul(1.3).mul(float(1).sub(fox.mul(0.16))).mul(tintK));
    });
    // 18 baize felt
    If(id.equal(18), () => { col.assign(c.mul(noise2(uvv.mul(90)).mul(0.12).add(0.9))); });
    // 19 tar roof
    // v2 (oversight: "a flat black plane"): rolled roofing in 0.91 m courses with a lapped edge and its shadow line,
    // sun-faded areas, gravel ballast in patches, fresh-tar repairs with noisy edges, a fine grit grain
    If(id.equal(19), () => {
      const strip = fract(uvv.y.div(0.91));
      const lap = smoothstep(0.0, 0.012, strip).mul(float(1).sub(smoothstep(0.012, 0.035, strip)));
      const shadowL = float(1).sub(smoothstep(0.035, 0.07, strip)).mul(smoothstep(0.012, 0.035, strip));
      const fade = smoothstep(0.38, 0.82, fbm(uvv.mul(0.12).add(2.0)));
      const repair = smoothstep(0.7, 0.74, fbm(uvv.mul(0.45).add(9.0)).add(noise2(uvv.mul(9)).mul(0.04)));
      const gravelM = smoothstep(0.72, 0.82, fbm(uvv.mul(0.22).add(4.0)));   // patches, not a blanket
      const grit = noise2(uvv.mul(70)), stones = step(0.55, noise2(uvv.mul(38)));
      const base = mix(c, vec3(0.46, 0.44, 0.41), fade.mul(0.7))   /* sun-bleached top */.mul(grit.mul(0.18).add(0.91)).mul(float(1).sub(shadowL.mul(0.25))).add(lap.mul(0.05));
      const gravel = mix(vec3(0.2, 0.19, 0.18), vec3(0.32, 0.3, 0.27), stones).mul(noise2(uvv.mul(17)).mul(0.25).add(0.8));
      col.assign(mix(mix(base, c.mul(0.45), repair.mul(0.9)), gravel, gravelM.mul(float(1).sub(repair))));
    });
    // 20 glass block
    If(id.equal(20), () => { const f = fract(uvv.div(0.2)); const g = lines(f, float(0.06)); col.assign(mix(c.mul(0.5), c.mul(sin(f.x.mul(12)).mul(0.1).add(0.95)), g)); });
    // 21 lettering (signs, newspapers, menu boards): rows of dashes (variant 2: light on dark)
    If(id.equal(21), () => {
      const row = floor(uvv.y.div(0.055)); const inRow = step(0.3, fract(uvv.y.div(0.055)));
      const word = step(0.35, noise2(vec2(uvv.x.mul(18), row.mul(3.1)))).mul(step(0.12, fract(uvv.x.mul(16))));
      const ink = inRow.mul(word).mul(step(0.25, h21(vec2(row, 2))));
      col.assign(select(variant.greaterThan(1.5), mix(c, vec3(0.85, 0.8, 0.7), ink), mix(c, vec3(0.06, 0.05, 0.05), ink.mul(0.8))));
      // variant 1, a newspaper page (0.37 x 0.4 m, folded): a headline in blocks of heavy type under a rule, a halftone picture, six columns of small print
      If(variant.equal(1), () => {
        const page = vec2(uvv.x.div(0.37), uvv.y.div(0.4)), pg = floor(page), P = fract(page), px = length(fwidth(uvv)), rn = h21(pg.add(7.7));
        const margin = step(0.04, P.x).mul(step(P.x, 0.96)).mul(step(0.03, P.y)).mul(step(P.y, 0.97)), top = float(1).sub(P.y);
        const cx = P.x.mul(6), gutter = step(0.07, fract(cx)).mul(step(fract(cx), 0.93)), ln = uvv.y.div(0.0034), line = step(0.42, fract(ln)).mul(step(fract(cx), h21(vec2(floor(ln), floor(cx))).mul(0.5).add(0.62))), letters = noise2(vec2(uvv.x.mul(620), floor(ln))).mul(0.6).add(0.25), small = mix(float(0.44), line.mul(letters).mul(1.2), smoothstep(0.0026, 0.0009, px)).mul(gutter);
        const hl = fract(top.sub(0.1).div(0.075)), heavy = step(0.2, hl).mul(step(hl, 0.86)).mul(step(0.3, noise2(vec2(uvv.x.mul(95), floor(top.div(0.075)).mul(3.7).add(rn))))).mul(step(P.x, rn.mul(0.25).add(0.68))).mul(0.9);
        const inHead = step(0.1, top).mul(step(top, 0.25)), mast = step(0.035, top).mul(step(top, 0.08)).mul(step(0.24, P.x)).mul(step(P.x, 0.76)).mul(step(0.35, noise2(vec2(uvv.x.mul(120), 2)))).mul(0.85), rule = step(abs(top.sub(0.092)), 0.0018).mul(0.8);
        const ix = P.x.sub(0.36), iy = top.sub(0.3), pic = step(0, ix).mul(step(ix, 0.44)).mul(step(0, iy)).mul(step(iy, 0.26)), tone = noise2(vec2(ix.mul(9), iy.mul(13)).add(rn.mul(31))).mul(0.75).add(0.15);
        const body = select(pic.greaterThan(0.5), tone, small.mul(step(0.27, top)));
        col.assign(mix(c, vec3(0.09, 0.08, 0.075), max(max(body, inHead.mul(heavy)), max(mast, rule)).mul(margin).mul(0.82)));
      });
    });
    // 22 carpet: patterned (medallions on a field)
    If(id.equal(22), () => {
      // bold 1930s-40s lobby carpet (Aberdeen reference): medallion lattice with scroll lobes, gold and dark accents
      const q = uvv.div(0.46); const f = fract(q).sub(0.5); const f2 = fract(q.add(0.5)).sub(0.5);
      const ring = smoothstep(0.24, 0.21, length(f)).sub(smoothstep(0.15, 0.12, length(f)));
      const lobe = smoothstep(0.1, 0.07, length(vec2(abs(f2.x).sub(0.16), f2.y))).add(smoothstep(0.1, 0.07, length(vec2(f2.x, abs(f2.y).sub(0.16)))));
      const dot0 = smoothstep(0.06, 0.04, length(f));
      const gold = vec3(0.62, 0.48, 0.22), dark = c.mul(0.35);
      let cc: N = mix(c, gold, ring.clamp(0, 1).mul(0.58));
      cc = mix(cc, dark, lobe.clamp(0, 1).mul(0.8)); cc = mix(cc, gold, dot0.mul(0.65));
      col.assign(cc.mul(noise2(uvv.mul(80)).mul(0.12).add(0.9)).mul(fbm(uvv.mul(0.6)).mul(0.2).add(0.85)));
    });
    // 23 concrete
    If(id.equal(23), () => { col.assign(c.mul(fbm(uvv.mul(0.8)).mul(0.35).add(0.7)).mul(noise2(uvv.mul(40)).mul(0.1).add(0.95))); });
    // 24 fabric (variant 1 plaid, 2 fur)
    If(id.equal(24), () => {
      If(variant.greaterThan(1.5), () => { col.assign(c.mul(noise2(uvv.mul(vec2(20, 160))).mul(0.4).add(0.75))); })
        .ElseIf(variant.greaterThan(0.5), () => {
          const pl = step(0.7, fract(uvv.x.div(0.09))).add(step(0.7, fract(uvv.y.div(0.09)))).mul(0.5);
          col.assign(mix(c, vec3(0.42, 0.1, 0.08), pl.mul(0.5)));
        }).Else(() => { col.assign(c.mul(noise2(uvv.mul(140)).mul(0.1).add(0.93))); });
    });
    // 25 paper
    If(id.equal(25), () => { col.assign(c.mul(noise2(uvv.mul(30)).mul(0.08).add(0.95))); });
    // 26 wood
    If(id.equal(26), () => { col.assign(c.mul(sin(uvv.x.mul(30).add(noise2(uvv.mul(vec2(3, 30))).mul(4))).mul(0.07).add(1))); });
    // 26, variant 1: a varnished birch door, the grain upright and fine as it is on a cabinet (the plain one is plank wide)
    If(id.equal(26).and(variant.greaterThan(0.5)), () => {
      const near = float(1).sub(smoothstep(0.003, 0.012, length(fwidth(uvv)))), bend = noise2(uvv.mul(vec2(3.1, 1.1))), fine = noise2(vec2(uvv.x.mul(210).add(bend.mul(5)), uvv.y.mul(7))).sub(0.5), arc = sin(uvv.x.add(bend.mul(0.085)).mul(165)).mul(noise2(uvv.mul(vec2(9, 0.8))));
      col.assign(c.mul(fine.mul(0.2).add(arc.mul(0.07)).mul(near).add(noise2(uvv.mul(vec2(7, 0.7))).mul(0.12)).add(0.94)));
    });
    // filtering: fade each pattern's detail toward its mean as its smallest feature nears pixel size
    const fw = length(fwidth(uvv));
    const FEAT: [number, number][] = [[2, 0.026], [3, 0.012], [4, 0.017], [5, 0.02], [6, 0.03], [7, 0.008], [9, 0.03], [10, 0.012], [11, 0.01], [12, 0.008], [14, 0.04], [15, 0.02], [18, 0.012], [21, 0.012], [22, 0.045], [24, 0.008]];
    let feat: N = float(0.05);
    for (const [k, v] of FEAT) feat = select(id.equal(k), float(v), feat);
    // marble (5, variant 2+) and ashlar (10, variant 2) have big features (veins, slabs, 1.2 m blocks): fade them as such, not as
    // terrazzo chips or brick mortar (oversight v2b: the wainscot and ashlar read flat beige on High at room distance)
    feat = select(id.equal(5).and(variant.greaterThan(1.5)), float(0.09), feat);
    feat = select(id.equal(10).and(variant.greaterThan(1.5)), float(0.07), feat);
    feat = select(id.equal(7).and(variant.greaterThan(0.5)), float(0.03), feat);
    feat = select(id.equal(10).and(variant.lessThan(1.5)), float(0.022), feat); feat = select(id.equal(7).and(variant.lessThan(0.5)), float(0.02), feat);
    feat = select(id.equal(21).and(variant.equal(1)), float(0.05), feat);   // a newspaper filters its own small print
    feat = select(id.equal(3).and(variant.greaterThan(0.5)), float(0.03), feat);   // the strip floor keeps its strips to mid distance
    feat = select(id.greaterThan(37.5).and(id.lessThan(46.5)), float(99), feat);   // bottles, china, steel and labels: uv 0..1 or none, they soften themselves
    const fade = float(1).sub(smoothstep(feat.mul(0.3), feat.mul(1.1), fw));
    col.assign(mix(c.mul(0.84), col, fade));
    // a hex floor walked on for sixty years (wear over 0.8): every tile its own shade, dirt in the joints, squares laid again in a lighter
    // batch, a few tiles gone
    If(id.equal(2).and(pat.z.greaterThan(0.8)).and(normalWorld.y.greaterThan(0.7)), () => {
      const near = float(1).sub(smoothstep(0.004, 0.016, fw)), q = uvv.div(0.026), qq = vec2(q.x.add(mod(floor(q.y), 2).mul(0.5)), q.y), tid = floor(qq), joint = smoothstep(0.36, 0.5, length(fract(qq).sub(0.5)));
      const foul = fbm(uvv.mul(0.55).add(3.1)), cell = floor(uvv.div(0.62)), inC = fract(uvv.div(0.62)), redo = step(0.9, h21(cell.add(4.7))).mul(step(0.06, inC.x)).mul(step(inC.x, 0.9)).mul(step(0.1, inC.y)), gone = step(0.62, noise2(tid.mul(0.21).add(9.2))).mul(step(0.9, h21(tid.add(1.3)))).mul(near);
      col.mulAssign(h21(tid.add(0.5)).sub(0.5).mul(0.26).mul(near).add(1)); col.mulAssign(mix(float(1.12), float(0.62), smoothstep(0.35, 0.7, foul)));
      col.assign(mix(col, col.mul(vec3(0.5, 0.45, 0.4)), joint.mul(near).mul(smoothstep(0.3, 0.6, foul).mul(0.6).add(0.4)))); col.assign(mix(col, col.mul(vec3(1.4, 1.36, 1.28)), redo.mul(0.7))); col.assign(mix(col, vec3(0.05, 0.043, 0.036), gone));
    });
    // carpet variant 2: a path trodden along v at u = 0 (half width in the fraction): the pile gone to the backing in patches, soiled at its edges
    If(id.equal(22).and(variant.equal(2)), () => {
      const off = abs(uvv.x.add(noise2(vec2(uvv.y.mul(0.6), 3.7)).sub(0.5).mul(0.34))), lane = smoothstep(scl.mul(1.7), scl.mul(0.2), off);
      const bare = lane.mul(smoothstep(0.3, 0.85, fbm(uvv.mul(2.3)).mul(0.75).add(lane.mul(0.3)))), soil = lane.mul(float(1).sub(lane)).mul(4);
      col.assign(mix(col, vec3(0.25, 0.185, 0.135).mul(noise2(uvv.mul(vec2(150, 60))).mul(0.4).add(0.8)), bare.mul(0.55)).mul(float(1).sub(soil.mul(0.16))));
    });
    // CC0 surface textures (surfaceTextures.ts): pattern -> slot, tile size (m), mode (1 replace: texture structure tinted
    // by the authored colour; 0 detail: procedural layout keeps, texture luminance modulates). Cavity from normal + AO.
    const MAP: [number, string, number, number, (() => N) | null][] = [
      [0, 'plaster_painted', 1.2, 0, null], [6, 'plaster_painted', 1.2, 0, null], [8, 'plaster_painted', 1.2, 0, null], [12, 'plaster_painted', 1.0, 0, null],
      [2, 'tile_hex_mosaic', 0.7, 1, null], [4, 'linoleum', 2.0, 1, null], 
      [5, 'terrazzo', 0.5, 1, () => variant.lessThan(0.5)], [5, 'terrazzo', 0.32, 1, () => variant.greaterThan(0.5).and(variant.lessThan(1.5))], [10, 'plaster_painted', 1.2, 0, () => variant.greaterThan(1.5)], [11, 'wood_paneling', 1.0, 0, null],
      [14, 'leather_worn', 0.2, 0, null], [22, 'carpet_patterned_or_plain', 0.6, 0, null], [23, 'concrete_floor_grimy', 2.0, 1, null],
      [24, 'fabric_upholstery', 0.3, 0, () => variant.lessThan(1.5)], [24, 'fur_or_fleece', 0.34, 0, () => variant.greaterThan(1.5)],
      [26, 'wood_paneling', 0.8, 0, () => variant.lessThan(0.5)], [43, 'wood_paneling', 0.8, 0, null], [13, 'metal_brushed', 0.6, 0, null],
      [3, 'wood_planks_good', 1.5, 1, () => pat.z.lessThan(0.55).and(variant.lessThan(0.5))], [3, 'wood_planks_worn', 1.5, 1, () => pat.z.greaterThanEqual(0.55).and(variant.lessThan(0.5))], [3, 'wood_paneling', 0.9, 0, () => variant.greaterThan(0.5)],
      // Ultra only (slotIndex is -1 elsewhere, so these entries drop out): later entries win
      [5, 'marble_beige', 2.6, 1, () => variant.greaterThan(1.5).and(variant.lessThan(2.5))], [5, 'marble_veined', 5.2, 1, () => variant.greaterThan(2.5).and(variant.lessThan(3.5))],
      // variant 4: the period lobby terrazzo scan (oversight mad_v5: "procedural speckle"; large chips, low contrast), every tier
      [5, 'terrazzo_lobby', 1.4, 1, () => variant.greaterThan(3.5)],
      [6, 'wallpaper_base', 1.0, 0, null], [0, 'enamel_paint', 1.5, 0, null], [14, 'vinyl_shiny', 0.3, 0, null],
      [13, 'metal_chrome', 0.6, 0, null], [13, 'metal_brass', 0.6, 0, () => c.r.greaterThan(c.b.mul(1.3))],   // warm-tinted chrome is the kit's brass
    ];
    let layer: N = float(-1), tile: N = float(1), mode: N = float(0);
    for (const [pid, slot, t, md, extra] of MAP) {
      const li = slotIndex(slot); if (li < 0) continue;
      const cond = extra ? id.equal(pid).and(extra()) : id.equal(pid);
      layer = select(cond, float(li), layer); tile = select(cond, float(t), tile); mode = select(cond, float(md), mode);
    }
    If(layer.greaterThanEqual(0), () => {
      // Ultra marble (oversight 10 Dec: "pale and low-contrast; check the slabs"): cut into 1.2 x 0.75 m slabs, each sampling
      // its own region of the scan (no two neighbours repeat their veins), with a fine dark seam between slabs
      const isMarble = ultra ? id.equal(5).and(variant.greaterThan(1.5)).and(variant.lessThan(3.5)) : null;
      const slab = vec2(1.2, 0.75), slabId = floor(uvv.div(slab)), slabF = fract(uvv.div(slab));
      const tuv = ultra ? select(isMarble!, uvv.div(tile).add(vec2(h21(slabId), h21(slabId.add(vec2(7.3, 1.9)))).mul(5.0)), uvv.div(tile)) : uvv.div(tile);
      const seamD = min(min(slabF.x, float(1).sub(slabF.x)).mul(slab.x), min(slabF.y, float(1).sub(slabF.y)).mul(slab.y));
      const seam = ultra ? select(isMarble!, float(1).sub(float(1).sub(smoothstep(0.0015, 0.0045, seamD)).mul(0.45)), float(1)) : float(1);
      const a = roomColour(albedoArray, tuv, layer);
      const meanS = texture(meanTex, vec2(layer.add(0.5).div(SLOTS.length), 0.5)).rgb;
      const mean = pow(max(meanS, vec3(0.02)), vec3(2.2));
      const det = roomDetail(detailArray, tuv, layer);
      const nx = det.r.mul(2).sub(1), ny = det.g.mul(2).sub(1), nz = sqrt(max(float(0), float(1).sub(nx.mul(nx)).sub(ny.mul(ny))));
      const cavity = det.b.mul(0.35).add(0.65).mul(nz.mul(0.3).add(0.7));
      const lumA = dot(a, vec3(0.3, 0.59, 0.11)), lumM = dot(mean, vec3(0.3, 0.59, 0.11));
      const replaced = a.mul(c).div(mean);
      const detailed = col.mul(mix(float(1), clamp(lumA.div(max(lumM, float(0.02))), 0.6, 1.4), select(id.equal(14), select(variant.greaterThan(1.5), float(0), float(0.22)), float(0.55))));   // leather: a fine grain, not blotches (oversight)
      // v4: terrazzo keeps its chip contrast (oversight: 'lost the polished-stone read')
      // v4 redo: variant 1 is the muted lobby terrazzo (finer tile, chips at 60%); hex mosaic grout pulled up so it reads at 2 m
      const tz = select(variant.greaterThan(3.5), float(1.05), select(variant.greaterThan(2.5), float(0.62), select(variant.greaterThan(1.5), float(1.35), select(variant.greaterThan(0.5), float(0.6), float(1.55)))));   // marble variants (Ultra scans) at their own contrast
      const replacedC = select(id.equal(5), max(c.add(replaced.sub(c).mul(tz)), vec3(0.02)), select(id.equal(2), max(c.add(replaced.sub(c).mul(1.9)), vec3(0.02)), replaced));
      col.assign(select(mode.greaterThan(0.5), replacedC, detailed).mul(cavity).mul(seam));
      if (along) col.mulAssign(clamp(float(1).add(dot(vec2(nx, ny), along).mul(1.5)), 0.45, 1.7));   // the scan's bumps lit from where the light comes from
      // the lobby terrazzo's brass divider strips on a 1.5 m grid (cast-in-place terrazzo is poured in strip-divided panels)
      If(id.equal(5).and(variant.greaterThan(3.5)), () => { col.assign(mix(vec3(0.34, 0.25, 0.12), col, lines(fract(uvv.div(1.5)), float(0.003)))); });
    });
      // painted plaster at true scale (High and Ultra): trowel waves and lumps, hairline cracks with a lifted lip, squares cut out and
      // filled again, and flakes down to the older green coat or the bare white. Lit by the light's own direction
      if (along) If(id.equal(8).or(id.equal(0).and(variant.greaterThan(0.5))), () => {
        const pw = mod(positionWorld, float(61)), plane = dot(pw, abs(normalize(normalWorld))), q = uvv.add(vec2(plane.mul(3.71), plane.mul(1.37))).toVar(), px = length(fwidth(uvv)), old = smoothstep(0.15, 0.6, pat.z);
        // (1) waves: height read at two small steps
        const hgt = (a: N): N => noise2(a.mul(2.1)).mul(0.05).add(noise2(a.mul(vec2(9, 7))).mul(0.011)).add(noise2(a.mul(46)).mul(0.0018)), h0 = hgt(q), e = float(0.012);
        const grad = vec2(hgt(q.add(vec2(e, 0))).sub(h0), hgt(q.add(vec2(0, e))).sub(h0)).div(e);
        const wave = dot(grad, along).mul(-0.9);
        // (2) cracks: level lines of a slow warped noise, only where a second noise lets them
        const wq = q.add(vec2(noise2(q.mul(3.1)), noise2(q.mul(3.1).add(17))).mul(0.16)).add(vec2(noise2(q.mul(19)), noise2(q.mul(19).add(9))).mul(0.012));
        const c0 = noise2(wq.mul(vec2(0.95, 0.6))).sub(0.5), cg = max(length(vec2(dFdx(c0), dFdy(c0))).div(max(px, float(1e-5))), float(0.12)), cd = c0.abs().div(cg);
        const let0 = smoothstep(0.42, 0.56, noise2(q.mul(0.43).add(5.3))).mul(old), cw = float(0.0016).add(noise2(q.mul(5)).mul(0.0026));
        const crack = smoothstep(cw.add(px.mul(0.8)), cw.mul(0.35), cd).mul(let0).mul(cw.div(cw.add(px.mul(0.5)))), lip = smoothstep(0.011, 0.003, cd).mul(let0).mul(0.05);
        // (3) filled squares, a shade off, their edge a soft ridge
        const pc = q.div(vec2(1.9, 1.5)), pi = floor(pc), pf = fract(pc).sub(0.5), ps = vec2(h21(pi.add(3.1)), h21(pi.add(8.7))).mul(0.17).add(0.07), pd = max(abs(pf.x).sub(ps.x), abs(pf.y).sub(ps.y)).add(noise2(q.mul(11)).sub(0.5).mul(0.03));
        const has = step(0.66, h21(pi)).mul(old), fill = smoothstep(0.006, -0.006, pd).mul(has), ridge = smoothstep(0.022, 0.0, abs(pd)).mul(has);
        // (4) flakes
        const fl = noise2(q.mul(1.25).add(31)).mul(0.55).add(noise2(q.mul(7.3)).mul(0.24)).add(noise2(q.mul(31)).mul(0.14)).add(noise2(q.mul(83)).mul(0.07)), damp = select(abs(normalWorld.y).lessThan(0.5), smoothstep(1.75, 2.9, uvv.y), float(0.55)).mul(smoothstep(0.46, 0.68, noise2(q.mul(0.31).add(71)))), fe = float(0.96).sub(old.mul(0.24).mul(damp)), aa = max(px.mul(5), float(0.004));
        const gone = smoothstep(fe, fe.add(aa), fl).mul(step(0.3, pat.z)), deep = smoothstep(fe.add(0.025), fe.add(0.025).add(aa), fl).mul(gone), rim = smoothstep(fe.sub(0.02), fe, fl).mul(float(1).sub(gone)).mul(step(0.3, pat.z));
        // the paint stands off the wall round a chip: its far edge throws a thin shadow into it, its near edge catches the light
        const la = length(along), ld = along.div(max(la, float(0.05))).mul(0.007), fs = q.add(ld), flS = noise2(fs.mul(1.25).add(31)).mul(0.55).add(noise2(fs.mul(7.3)).mul(0.24)).add(noise2(fs.mul(31)).mul(0.14)).add(noise2(fs.mul(83)).mul(0.07)), over = gone.mul(float(1).sub(smoothstep(fe, fe.add(aa), flS))).mul(min(la.mul(2.5), float(1)));
        const lum = dot(col, vec3(0.3, 0.59, 0.11)), coat = mix(vec3(0.21, 0.26, 0.17), vec3(0.6, 0.57, 0.51), deep).mul(noise2(q.mul(33)).mul(0.2).add(0.9)).mul(clamp(lum.mul(1.7).add(0.25), 0.3, 1.1));
        col.mulAssign(mix(float(1), noise2(q.mul(0.7).add(2)).mul(0.09).add(0.97), old));   // decades of uneven repainting
        col.assign(mix(col, col.mul(vec3(1.07, 1.075, 1.08)), fill)); col.mulAssign(float(1).add(ridge.mul(along.y.mul(sign(pf.y)).mul(0.12))));
        col.assign(mix(col.mul(float(1).add(rim.mul(la.mul(0.5).add(0.12)))), coat.mul(float(1).sub(over.mul(0.62))), gone));
        col.mulAssign(clamp(float(1).add(wave.mul(float(1).sub(gone))), 0.55, 1.5)); col.assign(mix(col.mul(float(1).add(lip)), col.mul(0.24), crack.mul(0.85)));
      });
    if (!LITE) {
      // wear/grime: low-frequency world-space blotches + darker toward the floor (pat.z = amount)
      // wrapped before hashing (h21's sin breaks down at Manhattan-scale coordinates in float32 → per-pixel speckle)
      const wp = grimeAt();
      const grime = grimeOf(wp);
      const wear = pat.z.mul(smoothstep(0.35, 0.85, grime)).mul(select(normalWorld.y.lessThan(-0.4), float(0.16), float(0.35)));   // smoke yellows a ceiling evenly: no big clouds
      // water stains on ceilings and upper walls: tide-marked rings (dark edge, paler centre) that grow with wear (grade)
      const ceilingish = smoothstep(-0.4, -0.8, normalWorld.y);
      const sp = mod(positionWorld.xz, float(41)).mul(0.55);
      const blob = fbm(sp.add(vec2(13.1, 7.7)));
      const amt = smoothstep(0.55, 0.95, pat.z);           // only worn and derelict surfaces carry stains
      const ring = smoothstep(0.52, 0.63, blob).mul(float(1).sub(smoothstep(0.65, 0.8, blob)));   // v3: soft tide marks, not cut-outs
      const inner = smoothstep(0.6, 0.78, blob);
      const stain = ceilingish.mul(amt).mul(ring.mul(0.32).add(inner.mul(0.1)));
      // fallen plaster (derelict): lath-brown patches with a pale broken edge
      const lath = ceilingish.mul(step(0.97, pat.z)).mul(smoothstep(0.7, 0.82, fbm(sp.mul(1.7).add(3.3))));
      const stained = mix(col.mul(float(1).sub(wear)), col.mul(vec3(0.72, 0.6, 0.42)), stain);
      return mix(stained, col.mul(vec3(0.62, 0.5, 0.38)), lath.mul(0.6));   // peeling: a soft darker patch, not a hole
    }
    // x15 lever 2' (PERF: interiors are fragment-bound): the same terms, each computed only where it can show. Grime needs
    // wear (pat.z), the stains a worn ceiling, the fallen plaster a derelict one; 12 noise lookups a pixel were paid
    // everywhere. Identical output where a term is zero; ?intLite=0 restores the old path
    const wp = grimeAt();
    const res = vec3(col).toVar();
    If(pat.z.greaterThan(0.001), () => {
      const grime = grimeOf(wp);
      const wear = pat.z.mul(smoothstep(0.35, 0.85, grime)).mul(select(normalWorld.y.lessThan(-0.4), float(0.16), float(0.35)));   // smoke yellows a ceiling evenly: no big clouds
      res.assign(col.mul(float(1).sub(wear)));
      If(pat.z.greaterThan(0.55).and(normalWorld.y.lessThan(-0.4)), () => {
        const ceilingish = smoothstep(-0.4, -0.8, normalWorld.y);
        const sp = mod(positionWorld.xz, float(41)).mul(0.55);
        const blob = fbm(sp.add(vec2(13.1, 7.7)));
        const amt = smoothstep(0.55, 0.95, pat.z);
        const ring = smoothstep(0.52, 0.63, blob).mul(float(1).sub(smoothstep(0.65, 0.8, blob)));
        const inner = smoothstep(0.6, 0.78, blob);
        // a leak here and there, not a pattern: tide marks only where a second, much wider noise lets them
        const leak = smoothstep(0.55, 0.72, noise2(mod(positionWorld.xz, float(97)).mul(0.21).add(vec2(5.3, 1.9))));
        const stain = ceilingish.mul(amt).mul(leak).mul(ring.mul(0.34).add(inner.mul(0.12)));
        res.assign(mix(res, col.mul(vec3(0.72, 0.6, 0.42)), stain));
        If(pat.z.greaterThanEqual(0.97), () => {
          const lath = ceilingish.mul(smoothstep(0.7, 0.82, fbm(sp.mul(1.7).add(3.3))));
          res.assign(mix(res, col.mul(vec3(0.62, 0.5, 0.38)), lath.mul(0.6)));
        });
      });
    });
    return res;
  })();
}

/** after closing the lamps are off but for one at the back: near it the baked light stands, away from it next to nothing is left */
const nightLight = (): N => { const q = uniform(new THREE.Vector4(0, 0, 0, 0)).onObjectUpdate(({ object }) => (object?.userData.interior as InteriorLook | undefined)?.shut ?? NOT_SHUT) as N, d = positionLocal.sub(q.xyz); return mix(float(1), float(0.012).add(float(1).div(dot(d, d).mul(0.9).add(1))), q.w); };

export function createInteriorMaterial(o: { texSize?: 256 | 512 | 1024; ultra?: boolean; /** High and Ultra: rooms with an atlas (traced light, or Ultra's own bake) read it */ lightmap?: boolean; /** write the 'metalrough' MRT slot (only when the scene pass declares it: engine Ultra SSR) */ ssrMRT?: boolean } = {}): THREE.MeshBasicNodeMaterial {
  if (o.ultra) useUltraSlots();   // Ultra: the photoscanned marble, brass, chrome, wallpaper, enamel, vinyl and quarry-tile layers
  void loadSurfaceTextures((import.meta as { env?: { BASE_URL?: string } }).env?.BASE_URL ?? '/', o.texSize ?? 512);
  const mat = new THREE.MeshBasicNodeMaterial();
  const lampPower: N = (uniform(1).onObjectUpdate(({ object }) => (object?.userData.interior as InteriorLook | undefined)?.lampPower ?? 1) as N).mul(nightLight());
  const flick = uniform(0).onObjectUpdate(({ object }) => (object?.userData.interior as InteriorLook | undefined)?.flicker ?? 0);
  const lampTint = uniform(new THREE.Color(1, 1, 1)).onObjectUpdate(({ object }) => (object?.userData.interior as InteriorLook | undefined)?.lampTint ?? new THREE.Color(1, 1, 1));
  const win = uniform(new THREE.Color(0.6, 0.62, 0.66)).onObjectUpdate(({ object }) => (object?.userData.interior as InteriorLook | undefined)?.window ?? new THREE.Color(0.6, 0.62, 0.66));
  const amb = uniform(0.02).onObjectUpdate(({ object }) => (object?.userData.interior as InteriorLook | undefined)?.ambient ?? 0.02);
  // Ultra: the interior's lightmap layer (shared arrays, runtime/lightmaps.ts; the layer is a per-object uniform) where a vertex
  // is on a chart (uv2 >= 0), its baked vertex light elsewhere or when the interior got no layer (-1). Every Ultra mesh
  // carries uv2 (-1 when it has none)
  const lightAttr = attribute('light', 'vec4');
  let light: N = lightAttr, along: N = null;
  if (o.ultra || o.lightmap) {
    const uv2 = attribute('uv2', 'vec2'), lay = uniform(-1).onObjectUpdate(({ object }) => (object?.userData.lmLayer as number | undefined) ?? -1);
    const { lamp: lmLamp, win: lmWin } = lmTextures();
    const L = texture(lmLamp, uv2).depth(max(lay, float(0))), Wq = texture(lmWin, uv2).depth(max(lay, float(0))), Wn = Wq.r;
    const lm = vec4(lightBlocks() ? L.rgb : L.rgb.mul(L.a).mul(LM_RANGE), Wn.mul(Wn).mul(LM_WIN));
    along = select(lay.greaterThanEqual(0).and(uv2.x.greaterThanEqual(0)), Wq.gb.mul(2).sub(1), vec2(0));
    light = select(lay.greaterThanEqual(0).and(uv2.x.greaterThanEqual(0)), lm, lightAttr);
  }
  const pat = attribute('pat', 'vec4');
  const albedo = albedoNode(!!o.ultra, along);
  // brownout flicker: a cheap per-interior shimmer when power is 'dim'
  const fl = float(1).sub(flick.mul(abs(sin(time.mul(23))).mul(sin(time.mul(3.7)).mul(0.5).add(0.5)).mul(0.5)));
  const lamp = light.xyz.mul(lampTint).mul(lampPower.mul(fl));
  const lit0 = albedo.mul(lamp.add(win.mul(light.w)).add(amb));
  // v3 polish (oversight: "a soft polished reflection"): terrazzo and marble floors pick up the room's light at grazing
  // angles, less where the wear amount is high (traffic paths are laid as worn strips) and broken up by low-frequency scuffs
  const isPol = (o.ultra ? floor(pat.x.add(0.5)).equal(5).or(floor(pat.x.add(0.5)).equal(1)).or(floor(pat.x.add(0.5)).equal(4)) : floor(pat.x.add(0.5)).equal(5)).and(normalWorld.y.greaterThan(0.7));   // Ultra: waxed tile and lino shine too
  const vy = clamp(normalize(cameraPosition.sub(positionWorld)).y, 0, 1);
  const scuff = (Fn(() => fbm(mod(positionWorld.xz, float(29)).mul(0.6)))()).mul(0.5).add(0.5);
  const polishOf = (sc: N) => float(1).sub(vy).pow(3).mul(float(1).sub(pat.z.mul(0.85))).mul(sc).mul(select(pat.y.greaterThan(1.5), float(0.85), float(0.55)));   // marble (variant 2) polished higher
  // x15 lever 2': the scuff noise only on polished floors (it was evaluated on every pixel)
  const polish = LITE ? Fn(() => { const p = float(0).toVar(); If(isPol, () => { p.assign(polishOf(fbm(mod(positionWorld.xz, float(29)).mul(0.6)).mul(0.5).add(0.5))); }); return p; })() : select(isPol, polishOf(scuff), float(0));
  const mirrorAdd = select(floor(pat.x.add(0.5)).equal(17), albedo.mul(lampPower.mul(0.16).add(0.04)), vec3(0));   // antiqued mirrors carry the room's light
  // Ultra (photoreal slice): a gloss term from the scans' own roughness and normals, so polished marble, vinyl, chrome,
  // brass and enamel catch the room's light at grazing angles (a fresnel sheen on the baked lamp + window light; metals
  // tint it by their albedo). Compiled only on Ultra: the other tiers' shaders are unchanged
  let ultraSheen: N = vec3(0);
  if (o.ultra) {
    const uvU = attribute('uv', 'vec2'), idU = floor(pat.x.add(0.5)), varU = floor(pat.y.add(0.0005)), cU = attribute('color', 'vec3');
    const G: [string, number, number, () => N][] = [   // slot, tile (m), sheen strength, condition
      ['marble_beige', 2.6, 0.5, () => idU.equal(5).and(varU.greaterThan(1.5)).and(varU.lessThan(2.5))], ['marble_veined', 5.2, 0.9, () => idU.equal(5).and(varU.greaterThan(2.5))],
      ['vinyl_shiny', 0.3, 0.32, () => idU.equal(14)], ['enamel_paint', 1.5, 0.16, () => idU.equal(0)], ['wallpaper_base', 1.0, 0.04, () => idU.equal(6)],
      ['formica_or_laminate_speckle', 0.6, 0.3, () => idU.equal(15)], ['metal_chrome', 0.6, 0.6, () => idU.equal(13)], ['metal_brass', 0.6, 0.6, () => idU.equal(13).and(cU.r.greaterThan(cU.b.mul(1.3)))],
    ];
    let lay: N = float(-1), tl: N = float(1), str: N = float(0);
    for (const [slot, t, k, cond] of G) { const li = slotIndex(slot); if (li < 0) continue; const cc = cond(); lay = select(cc, float(li), lay); tl = select(cc, float(t), tl); str = select(cc, float(k), str); }
    const det = roomDetail(detailArray, uvU.div(tl), max(lay, float(0)));
    const nxU = det.r.mul(2).sub(1), nyU = det.g.mul(2).sub(1);
    const nU = normalize(normalWorld.add(vec3(nxU, nyU, nxU.negate()).mul(0.35)));   // the scan's relief tilts the sheen
    const nv = abs(dot(nU, normalize(cameraPosition.sub(positionWorld))));
    const gloss = float(1).sub(det.a).pow(2);
    const fresU = float(1).sub(nv).pow(4).mul(0.85).add(0.06);
    const metalU = idU.equal(13);
    const specCol = select(metalU, albedo.mul(1.6), vec3(0.95, 0.93, 0.9));
    ultraSheen = select(lay.greaterThanEqual(0), lamp.add(win.mul(light.w)).mul(specCol).mul(fresU.mul(gloss).mul(str)).mul(float(1).sub(pat.z.mul(0.6))), vec3(0));
  }
  // the television's light (High and Ultra): falls off with distance, on what faces it, brighter and darker with the picture's cuts (tvPic below)
  let tvLit: N = vec3(0);
  if (o.ultra || o.lightmap) { const NO_TV = new THREE.Vector4(), Z = new THREE.Vector3(0, 0, 1), tvP = uniform(new THREE.Vector4()).onObjectUpdate(({ object }) => (object?.userData.interior as InteriorLook | undefined)?.tv ?? NO_TV) as N, tvD = uniform(new THREE.Vector3(0, 0, 1)).onObjectUpdate(({ object }) => (object?.userData.interior as InteriorLook | undefined)?.tvDir ?? Z) as N;
    tvLit = (Fn(() => { const r = vec3(0).toVar(); If(tvP.w.greaterThan(0.5), () => { const to = tvP.xyz.sub(positionWorld), d2 = dot(to, to), L = to.div(sqrt(d2.max(1e-4))), cut = floor(time.div(3.7)), shot = h21(vec2(cut, 3.1)).mul(0.8).add(0.45), move = noise2(vec2(time.mul(2.3), cut)).mul(0.5).add(0.7);
      r.assign(vec3(0.62, 0.78, 1).mul(max(dot(normalWorld, L), float(0))).mul(max(dot(L.negate(), tvD), float(0))).mul(shot).mul(move).mul(7).div(d2.add(0.3))); }); return r; }) as N)().mul(lampPower).mul(albedo); }
  const lit = lit0.add(tvLit).add(lamp.add(win.mul(light.w)).mul(polish).mul(vec3(0.95, 0.92, 0.86))).add(mirrorAdd).add(ultraSheen);
  // a lit paper shade (variant 5): hottest round the bulb, falling off to the rims, the weave of the parchment and its seam showing
  const shadeV = attribute('uv', 'vec2'), glowS = exp(shadeV.y.sub(0.11).div(0.085).pow(2).negate()).mul(0.95).add(0.3).mul((Fn(() => noise2(shadeV.mul(vec2(260, 34))).mul(0.12).add(noise2(shadeV.mul(9)).mul(0.14)).add(0.87)))()).mul(float(1).sub(smoothstep(0.004, 0.0015, abs(shadeV.x.sub(0.31))).mul(0.3)));
  // a television that is on (variant 3): gray shapes in shots cut every few seconds, a bright studio, a dark scene, scan lines, a roll now and then
  const tvPic = (Fn(() => { const shot = floor(time.div(3.7)), k = h21(vec2(shot, 3.1)), s = vec2(positionWorld.x.add(positionWorld.z), positionWorld.y), roll = step(0.93, h21(vec2(floor(time.mul(0.7)), 8.8))).mul(time.mul(0.9)), at = s.mul(6.5).add(vec2(shot.mul(7.3).add(time.mul(k.sub(0.5)).mul(0.5)), shot.mul(3.9).add(roll)));
    return smoothstep(0.32, 0.62, noise2(at)).mul(0.85).add(smoothstep(0.4, 0.7, noise2(at.mul(2.7).add(4))).mul(0.3)).mul(k.mul(0.8).add(0.45)).add(0.06).mul(sin(s.y.mul(1500)).mul(0.08).add(0.96)).mul(noise2(vec2(time.mul(17), 1)).mul(0.1).add(0.95)); }) as N)();
  const emissive = attribute('color', 'vec3').mul(pat.w).mul(lampPower.mul(fl)).mul(nightLight().min(1).pow(3))   /* a tube or a neon word that is off shows its gray glass */.mul(select(floor(pat.y.add(0.0005)).equal(5), glowS, select(floor(pat.y.add(0.0005)).equal(3), tvPic, float(1))));
  const haze = uniform(0).onObjectUpdate(({ object }) => (object?.userData.interior as InteriorLook | undefined)?.haze ?? 0);
  // smoke haze: exponential fog by view distance toward a warm, lamp-lit grey (scattering by the room's lamps)
  const hz = float(1).sub(exp(length(positionView).mul(haze).negate()));
  const hazeCol = vec3(0.075, 0.058, 0.042).mul(lampTint).mul(lampPower.mul(fl)).add(min(win, vec3(1.5)).mul(0.02));   // by day the window light is far brighter than its share of the smoke
  // 27 projected film: frame coords from the screen quad's metre UVs over its width (stored in the variant slot)
  const uvF = attribute('uv', 'vec2');
  const filmCol = film(vec2(uvF.x.div(max(pat.y, float(0.1))), uvF.y.div(max(pat.y, float(0.1)).mul(0.42))), time).mul(pat.w);
  const pid = floor(pat.x.add(0.5));
  const outC = mix(select(pid.equal(16), emissive.add(albedo.mul(0.1)), select(pid.equal(27), filmCol, lit)), hazeCol, hz.mul(select(pid.equal(27), float(0.3), float(1))));
  // (oversight, 186 Fifth board: "the Low interior is blown out to flat white") the room is lamp lit at an absolute level, so
  // it doesn't follow the street's night iris: above exposure 0.95 the output is scaled back. A luminance shoulder above 0.6
  // keeps lit walls and desks apart before the filmic tonemap; the fixtures themselves (16) and films (27) stay bright
  const lumO = dot(outC, vec3(0.3, 0.59, 0.11)), over = max(lumO.sub(0.6), float(0));
  const shoulder = select(pid.equal(16).or(pid.equal(27)), float(1), float(0.6).add(over.div(float(1).add(over.div(0.9)))).div(max(lumO, float(0.6))));
  mat.colorNode = outC.mul(shoulder).mul(roomLevel).mul(select(pid.equal(16), float(1), viewAdapt));   // lamps keep their glow
  // engine SSR (Ultra, 9.4): the scene pass's 'metalrough' MRT slot (metalness, roughness). Polished marble and terrazzo
  // floors 0.15, waxed lino 0.3; everything else 1.0, which SSR skips. Opt-in (o.ssrMRT): a pass without that slot broke the material
  { const flr = normalWorld.y.greaterThan(0.7), rough = select(flr.and(pid.equal(5)), float(0.15), select(flr.and(pid.equal(4)), float(0.3), float(1)));
    if (o.ssrMRT) mat.mrtNode = mrt({ metalrough: vec2(0, rough) }); }
  mat.side = THREE.FrontSide;
  return mat;
}

/** Glass for display windows, doors, cases: low opacity, fresnel-ish reflection, dirt. */
const ZERO4 = new THREE.Vector4(0, 1, 0, 0);
export function createGlassMaterial(o: { ssrMRT?: boolean; /** Low: a weaker street reflection (oversight: never a mirror at street-level grazing angles) */ low?: boolean } = {}): THREE.MeshBasicNodeMaterial {
  const mat = new THREE.MeshBasicNodeMaterial();
  const light = attribute('light', 'vec4');
  // the window/sky colour by time of day (same uniform as the opaque material): decals in the window channel follow it
  const winG = uniform(new THREE.Color(0.6, 0.62, 0.66)).onObjectUpdate(({ object }) => (object?.userData.interior as InteriorLook | undefined)?.window ?? new THREE.Color(0.6, 0.62, 0.66));
  const lampPower: N = (uniform(1).onObjectUpdate(({ object }) => (object?.userData.interior as InteriorLook | undefined)?.lampPower ?? 1) as N).mul(nightLight());
  const fres = float(1).sub(abs(dot(normalView, positionViewDirection))).pow(3);
  // world position wrapped before hashing: the sin hash (h21) breaks down at |p| ~ 1e2..1e3 in float32 and turned
  // the dirt into per-pixel noise on storefront glass (engine, 2026-11-27). 23 m wrap: seams never show on a pane
  const dirt = (Fn(() => fbm(mod(positionWorld.xy.add(positionWorld.zy), float(23)).mul(3)))());
  // glassware catching the light (oversight): a tight highlight where the reflected view ray points up toward the room's
  // lamps, scaled by the baked lamp light here, so glasses, bottles and the cut-glass bowls sparkle on curved faces while
  // flat panes (one normal) only flash at one angle; world-space reflection (see the chrome note)
  const gRv = reflect(normalize(positionWorld.sub(cameraPosition)), normalize(normalWorld));
  const gLum = dot(light.xyz, vec3(0.3, 0.59, 0.11)).mul(lampPower);
  const gSpec = pow(max(gRv.y, float(0)), float(10)).mul(clamp(gLum, 0, 1.5)).mul(1.5);
  // the window light term is capped (oversight mad_v1: a pane seen close up clipped to a white sheet): a period haze, not a blow-out
  const glassCol = vec3(0.55, 0.6, 0.58).mul(light.xyz.mul(lampPower).mul(0.4).add(min(light.w, float(1.1)).mul(0.42)).add(0.05)).add(vec3(0.5, 0.48, 0.45).mul(fres.mul(0.5))).add(vec3(1.0, 0.92, 0.78).mul(gSpec));
  // (oversight, 186 Fifth board: "the glass shows almost no reflection of the street") a faint Fresnel reflection of the
  // street on upright panes: the facades across (a band of lit and dark sashes), the sky above, the pavement below, all
  // keyed to the window colour so it follows day, dusk and the sodium night. Analytic: no probe, no extra pass
  const upright = float(1).sub(smoothstep(0.3, 0.6, abs(normalWorld.y)));
  const azR = atan(gRv.x, gRv.z), sash = step(0.55, fract(azR.mul(38))).mul(step(0.45, fract(gRv.y.mul(26))));
  const streetG = min(winG, vec3(1.52));   // what the pane mirrors: the street as the eye meets it, not the traced rooms' stronger daylight
  const facing = streetG.mul(mix(float(0.22), float(0.42), sash)).mul(mix(float(1), float(0.8), h21(floor(vec2(azR.mul(6), 1.3)))));
  const reflC = select(gRv.y.greaterThan(0), mix(facing, streetG.mul(0.75), smoothstep(0.18, 0.5, gRv.y)), streetG.mul(0.1));
  // the authored tint scales the pane (oversight Arden v4: booth panes "flat white cards"): the kit's default glass colour
  // (#9fb0aa) is 1, so untinted panes are as before; a smoky pane darkens its body and, less, its reflection
  // only a clearly darkened tint counts (oversight sweep, 17 Dec): grade value shifts and light tints leave panes exactly as
  // before (no brightening); smoky panes (ratio luminance under ~0.6) blend in fully
  const rG = min(attribute('color', 'vec3').div(vec3(0.624, 0.69, 0.667)), vec3(1)), tintG = mix(vec3(1), rG, float(1).sub(smoothstep(0.55, 0.75, dot(rG, vec3(0.3, 0.59, 0.11)))));
  const reflW = upright.mul(min(fres.mul(0.45).add(0.05), float(o.low ? 0.16 : 0.32))), glassColR = mix(glassCol.mul(tintG), reflC.mul(tintG.add(0.5).div(1.5)), reflW);
  // seen from the street an upright pane is clear head-on and mirrors the street at a flat angle; the old fixed veil (a fifth of every pane, twice
  // over: panes are thin boxes) made each lit room behind glass look gray (oversight and look critic, the McAlpin's doors)
  const fromStreet = upright.mul(uniform(0).onRenderUpdate(() => 1 - viewInside.value)), bare = fres.mul(0.62).add(0.018).add(dirt.mul(0.03)).add(reflW.mul(0.25));
  const glassOp = clamp(mix(fres.mul(0.55).add(0.12).add(dirt.mul(0.12)).add(reflW.mul(0.35)), bare, fromStreet).add(gSpec.mul(0.6)), 0, 0.85);
  // 28 projector beam (v3): a pale shaft through the haze, brightest near the port, soft at its edges, dust motes drifting,
  // flickering with the film's 18 fps shutter. uv.x = 0 at the port .. 1 at the screen, uv.y = -1..1 across the face
  const patG = attribute('pat', 'vec4'), uvG = attribute('uv', 'vec2');
  const isBeam = floor(patG.x.add(0.5)).equal(28);
  const motes = (Fn(() => fbm(vec2(uvG.x.mul(9).sub(time.mul(0.15)), uvG.y.mul(3).add(time.mul(0.05)))))());
  const shutter = h21(vec2(floor(time.mul(18)), 5.5)).mul(0.14).add(0.86);
  const beamOp = float(1).sub(abs(uvG.y)).pow(1.5).mul(float(1).sub(uvG.x.mul(0.65))).mul(motes.mul(0.6).add(0.4)).mul(0.11).mul(shutter).mul(filmUniforms.play);   // projector off: no beam
  // 29 floor glint (v4): the soft reflection of a pendant in a polished floor; uv in metres from its centre, radius in
  // the variant slot; stronger at grazing angles, weaker where worn (wear in pat.z)
  const isGlint = floor(patG.x.add(0.5)).equal(29);
  const gR = max(patG.y, float(0.1)), gvy = clamp(normalize(cameraPosition.sub(positionWorld)).y, 0, 1);
  // v4.1: a stretched reflection, long toward the camera and narrow across. The decal's local uv axes are mapped to world
  // xz with screen derivatives (R = [dW/dx dW/dy][du/dx du/dy]^-1), so the streak follows the view in any building yaw
  const wx = dFdx(positionWorld.xz), wy = dFdy(positionWorld.xz), ux = dFdx(uvG), uy = dFdy(uvG);
  const det = ux.x.mul(uy.y).sub(uy.x.mul(ux.y));
  const sd = select(abs(det).greaterThan(1e-9), det, float(1e-9));
  // inverse of [ux uy]: (1/det) [[uy.y, -uy.x], [-ux.y, ux.x]]; R = [wx wy] * inv
  const r00 = wx.x.mul(uy.y).sub(wy.x.mul(ux.y)).div(sd), r01 = wy.x.mul(ux.x).sub(wx.x.mul(uy.x)).div(sd);
  const r10 = wx.y.mul(uy.y).sub(wy.y.mul(ux.y)).div(sd), r11 = wy.y.mul(ux.x).sub(wx.y.mul(uy.x)).div(sd);
  const off = vec2(r00.mul(uvG.x).add(r01.mul(uvG.y)), r10.mul(uvG.x).add(r11.mul(uvG.y)));
  const toCam = normalize(cameraPosition.xz.sub(positionWorld.xz));
  const along = dot(off, toCam).sub(gR.mul(0.2)), across = dot(off, vec2(toCam.y.negate(), toCam.x));
  const streak = exp(along.div(gR.mul(0.5)).pow(2).add(across.div(gR.mul(0.055)).pow(2)).mul(-1.0)).mul(0.8);
  const glintOp = streak.mul(float(1).sub(gvy).pow(2).mul(0.6).add(0.08)).mul(float(1).sub(patG.z.mul(0.85))).mul(lampPower);
  // lit floor colour under a decal (baked lamp + window light), for the wear and puddle overlays
  const litG = light.xyz.mul(lampPower).add(light.w.mul(winG)).add(0.02);
  const wq = mod(positionWorld.xz, float(37));   // wrapped before hashing (see dirt)
  // 30 traffic wear (oversight: "real wear has no edges"): uv.x along the lane in metres (length in pat.w), uv.y across
  // (half-width in pat.y). A wide Gaussian across the lane whose centre line and width wander with low-frequency noise,
  // broken up by mid-frequency noise, faded at the ends; darker and matte, and stronger at grazing angles where it
  // cancels the floor's polish (reduced sheen where worn)
  const isWear = floor(patG.x.add(0.5)).equal(30), isFoot = floor(patG.x.add(0.5)).equal(44);
  const footOp = float(1).sub(smoothstep(0.3, 1.0, vec2(uvG.x.div(patG.w.mul(0.5).max(0.001)).sub(1), uvG.y.div(patG.y.max(0.001))).length())).mul(0.88);
  const wHw = max(patG.y, float(0.2)), wLen = max(patG.w, float(0.5));
  const nLo = (Fn(() => fbm(wq.mul(0.22)))()), nMid = (Fn(() => fbm(wq.mul(0.9).add(7.3)))());
  const wAcross = uvG.y.div(wHw).add(nLo.sub(0.5).mul(0.9)).div(nMid.mul(0.5).add(0.75));
  const wEnds = smoothstep(0, wHw.mul(1.2), uvG.x).mul(smoothstep(0, wHw.mul(1.2), wLen.sub(uvG.x)));
  const wAmt = exp(wAcross.mul(wAcross).mul(-1.6)).mul(wEnds).mul(smoothstep(0.1, 0.62, nMid.mul(0.7).add(nLo.mul(0.5))));
  const wGraze = float(1).sub(gvy).pow(3);
  const wearOp = wAmt.mul(smoothstep(1, 0.55, abs(uvG.y.div(wHw)))).mul(float(0.34).add(wGraze.mul(0.14)));   // gone before the card's own edge (a stripe with straight sides in a narrow bar), and thin enough that a checkered floor still shows through (look critic 19)
  // pat.z > 0.5: buffed rather than worn (Penn m09: "lighter patches near the doors"): a pale polished tone, same soft edges
  const wearCol = mix(vec3(0.26, 0.245, 0.215), vec3(0.74, 0.71, 0.64), step(0.5, patG.z)).mul(attribute('color', 'vec3')).mul(litG);
  // 31 puddle: uv in metres from its centre (radius in pat.y); a noisy, wandering outline; dark water with a sharp
  // fresnel reflection of the lit room (low roughness), a thin wet darkening ring at the edge
  const isPud = floor(patG.x.add(0.5)).equal(31);
  const pR = max(patG.y, float(0.2));
  const pAng = (Fn(() => fbm(uvG.mul(1.6).div(pR).add(wq.mul(0.05))))()), pFine = (Fn(() => fbm(uvG.mul(6.0).div(pR).add(3.1)))());
  const pEdge = float(0.62).add(pAng.sub(0.5).mul(0.7)).add(pFine.sub(0.5).mul(0.12));
  const pd = length(uvG).div(pR);
  const pIn = float(1).sub(smoothstep(pEdge.sub(0.04), pEdge, pd)), pWet = float(1).sub(smoothstep(pEdge, pEdge.add(0.12), pd));
  const pFres = float(1).sub(gvy).pow(4);
  const skyR = winG.mul(light.w.mul(0.45)).mul(vec3(0.82, 0.92, 1.08)).add(light.xyz.mul(lampPower).mul(1.2));   // the sky by time of day (it glared white at dusk)   // v2: the sky (window/outdoor channel) or the room's lights
  const pudCol = mix(vec3(0.03, 0.035, 0.04).mul(litG), skyR.add(vec3(0.02)), pFres.mul(0.7).add(0.06));
  const pudOp = max(pIn.mul(pFres.mul(0.35).add(0.62)), pWet.mul(0.28));
  // 32 smoke / nicotine stain on a wall (oversight: "a gradient, heavier toward the ceiling and above lamps and
  // radiators", not a hard band): uv.y up from the decal's foot in metres (height in pat.y), uv.x along it (length in
  // pat.w). Opacity rises with height, fades at both ends, and is broken up by low-frequency noise
  const isSmoke = floor(patG.x.add(0.5)).equal(32);
  const sH = max(patG.y, float(0.2)), sLen = max(patG.w, float(0.3));
  const sV = clamp(uvG.y.div(sH), 0, 1), sEnd = smoothstep(0, min(sLen.mul(0.3), float(0.5)), uvG.x).mul(smoothstep(0, min(sLen.mul(0.3), float(0.5)), sLen.sub(uvG.x)));
  const sN = sin(uvG.x.mul(2.3).add(uvG.y.mul(1.1))).mul(0.5).add(0.5).mul(sin(uvG.x.mul(0.7).add(1.3)).mul(0.5).add(0.5));   // cheap variation (an fbm here returned NaN on walls)
  // v2 (oversight 9 Dec: "barely visible"; measured ~8% at mid-band): a fuller rise toward the ceiling, up to 60%, warmer
  // e below 0: the shadow under the edge of what hangs on the wall (kit/edges.ts): uv in metres from the middle, half-sizes in p and -e, softness in wear
  const eBlur = max(patG.z.mul(0.1), float(0.004)), eD = length(max(abs(uvG).sub(vec2(patG.y, patG.w.negate())).add(eBlur.mul(0.25)), vec2(0, 0))), edgeOp = float(1).sub(smoothstep(0, eBlur, eD)).mul(0.5);
  const isEdge = patG.w.lessThan(0), smokeOp = select(isEdge, edgeOp, pow(sV, float(0.7)).mul(sEnd).mul(sN.mul(0.25).add(0.75)).mul(0.6));
  // a stain only darkens: a fixed dark nicotine brown, never scaled up by the lamp level (above 1 it came out lighter than
  // the lit wall it sat on, which is why the decal looked absent)
  const smokeCol = select(isEdge, vec3(0.012, 0.01, 0.008), vec3(0.075, 0.055, 0.025));
  // 33 clear plastic slipcover (oversight: "red sofa, plastic over it"). v2 (9 Dec, "reads lavender-grey"): fresnel rim
  // only. The rim is (1 - |n.v|)^8, so face-on opacity is ~0 and the sofa's own colour comes through untouched; the creases
  // glint only where the rim already is. The colour is a reflection of the lamps (no constant white base); shaded by
  // the lamp level (vertical glass-pass bake comes out NaN)
  const isPlastic = floor(patG.x.add(0.5)).equal(33);
  const plCrease = smoothstep(0.93, 1.0, sin(positionWorld.y.mul(38.0).add(positionWorld.x.mul(5.0)).add(positionWorld.z.mul(4.0))).mul(0.5).add(0.5));
  // world-space facing term from the smooth per-vertex normals
  const plNV = abs(dot(normalize(normalWorld), normalize(cameraPosition.sub(positionWorld))));
  const plRim = float(1).sub(plNV).pow(8);   // a narrow rim: face-on 0; a seat top seen at 80 degrees still only ~8% opaque
  const plOp = clamp(plRim.mul(0.35).add(plCrease.mul(plRim).mul(0.2)), 0, 0.25);
  const plCol = vec3(0.86, 0.88, 0.92).mul(lampPower.mul(0.8).add(0.06));
  // 35 peeling paint (oversight: subtle, no polygon outlines): uv in metres from the patch centre, half-size in pat.y (w)
  // and pat.w (h). A noise-eroded edge (cheap sines: fbm returned NaN on walls); inside, the old green coat showing
  // through at low contrast (it only tints and darkens ~15%); a thin pale curled lip along the upper edge only
  const isPeel = floor(patG.x.add(0.5)).equal(35);
  const peR = vec2(max(patG.y, float(0.05)), max(patG.w, float(0.05))), peQ = uvG.div(peR);
  const peN = sin(uvG.x.mul(31.0).add(sin(uvG.y.mul(23.0)).mul(1.7))).mul(0.5).add(0.5).mul(0.6).add(sin(uvG.y.mul(41.0).add(uvG.x.mul(13.0))).mul(0.5).add(0.5).mul(0.4));
  const peEdge = float(0.78).add(peN.sub(0.5).mul(0.42)).add(sin(peQ.x.mul(5.0).add(peQ.y.mul(3.0))).mul(0.08));
  const peD = length(peQ), peIn = float(1).sub(smoothstep(peEdge.sub(0.05), peEdge, peD));
  const peLip = smoothstep(peEdge.sub(0.1), peEdge.sub(0.03), peD).mul(peIn).mul(smoothstep(0.15, 0.6, peQ.y));
  const peelCol = mix(vec3(0.16, 0.2, 0.12), vec3(0.92, 0.9, 0.82).mul(min(lampPower, float(1)).mul(0.85)), peLip);
  const peelOp = max(peIn.mul(0.2), peLip.mul(0.55));
  // 36 neon wash (oversight 10 Dec: "a red neon wash on the wall around the window, softly pulsing", night only): a soft
  // elliptical glow over the decal (uv in metres from its corner; width in pat.y, height in pat.w), an unlit red at low
  // opacity so it reads as light on the dim wall; it fades out as the window colour brightens toward day; tint in c
  const isNeon = floor(patG.x.add(0.5)).equal(36);
  const nwW = max(patG.y, float(0.2)), nwH = max(patG.w, float(0.2));
  const nwQ = vec2(uvG.x.div(nwW).sub(0.5), uvG.y.div(nwH).sub(0.5)).mul(2.0);
  const nwL = float(1).mul(winG), nwNight = float(1).sub(smoothstep(0.35, 1.0, nwL.x.mul(0.3).add(nwL.y.mul(0.59)).add(nwL.z.mul(0.11))));
  const nwPulse = sin(time.mul(1.7)).mul(0.5).add(0.5).mul(0.35).add(sin(time.mul(0.43).add(1.1)).mul(0.5).add(0.5).mul(0.15)).add(0.5);
  const neonOp = exp(dot(nwQ, nwQ).mul(-2.2)).mul(nwNight).mul(nwPulse).mul(0.13);
  const neonCol = vec3(1.0, 0.16, 0.1);
  // 37 halo (oversight v2b polish: "a faint halo" round bare lamps): a smooth shell round a ring or cluster of bulbs; opaque
  // where it is seen face-on and fading to nothing at its silhouette, so from any side it reads as a soft glow; tint in c,
  // strength in pat.y; scaled by the lamp level (dark when the power is off)
  const isHalo = floor(patG.x.add(0.5)).equal(37);
  const hNV = abs(dot(normalize(normalWorld), normalize(cameraPosition.sub(positionWorld))));
  const haloOp = pow(hNV, float(4)).mul(patG.y).mul(min(lampPower, float(1)));
  const haloCol = attribute('color', 'vec3').mul(lampPower.mul(1.3));
  // 39 a window's pane, seen from the room by day. The street outside is lit for the eye in the street, so through a clean pane it came out
  // darker than the window's own reveal. In a photograph it is the other way round: daylight in the soot and an exposure set for the
  // room wash the view out toward white, most in the corners nobody wipes. Nothing at night or from the street
  const inside = uniform(0).onRenderUpdate(() => viewInside.value), winL = dot(streetG, vec3(0.3, 0.59, 0.11)), byDay = smoothstep(0.25, 1.1, winL).mul(inside);
  const isPane = floor(patG.x.add(0.5)).equal(39).and(byDay.greaterThan(0.001)), soot = (Fn(() => { const q = mod(positionWorld.xy.add(positionWorld.zy), float(23)); return fbm(q.mul(vec2(2.2, 0.8))).mul(0.6).add(fbm(q.mul(9)).mul(0.4)); }))();
  const paneOp = clamp(byDay.mul(soot.mul(0.3).add(0.6)), 0, 0.85) /* one face: the pane is a thin box, so two lie over each other */, paneCol = streetG.div(max(winL, float(0.05))).mul(vec3(1.04, 0.99, 0.93)).mul(soot.mul(2.2).add(0.75)).mul(roomLevel);
  mat.colorNode = select(isPane, paneCol, select(isHalo, haloCol, select(isBeam, vec3(0.8, 0.84, 0.92).mul(shutter), select(isGlint, vec3(1.0, 0.93, 0.8).mul(1.4), select(isFoot, vec3(0.012, 0.01, 0.008), select(isWear, wearCol, select(isPud, pudCol, select(isSmoke, smokeCol, select(isPlastic, plCol, select(isPeel, peelCol, select(isNeon, neonCol, glassColR)))))))))));
  mat.opacityNode = select(isPane, max(paneOp, glassOp), select(isHalo, haloOp, select(isBeam, beamOp, select(isGlint, glintOp, select(isFoot, footOp, select(isWear, wearOp, select(isPud, pudOp, select(isSmoke, smokeOp, select(isPlastic, plOp, select(isPeel, peelOp, select(isNeon, neonOp, glassOp)))))))))));
  mat.transparent = true; mat.depthWrite = false; mat.side = THREE.DoubleSide;
  // engine SSR: panes and puddles reflect (0.05); decals (wear lanes, stains, peel, halos, beams, glints) write matte
  if (o.ssrMRT) mat.mrtNode = mrt({ metalrough: vec2(0, select(isWear.or(isFoot).or(isSmoke).or(isPeel).or(isNeon).or(isHalo).or(isBeam).or(isGlint).or(isPlastic), float(1), float(0.05))) });
  void vec4; void min;
  return mat;
}

/**
 * Window sun patches (kit/sun.ts; oversight v2): light MULTIPLIED onto whatever the floor is (blend dst * (1 + src)), so the
 * patch is hot red on a red rug and glowing honey on wood, never a white card. Per floor point: trace toward the sun to
 * the wall plane and light it where the ray clears the opening (mullion and transom shadows, a penumbra that widens with
 * distance), unless one of the interior's furniture boxes (built.sunBoxes, at most 12, unrolled slab tests) is in the
 * way. Warm at a low sun (~3500 K), near neutral at noon. A faint bounce lifts the floor around the patch.
 * Encoding per vertex as kit/sun.ts writes it: uv = (s, d), normal = the wall's inward normal, pat.y = half-width,
 * pat.w = floor(top * 100) * 10 + sill. One material for every interior: the furniture boxes come per object (userData.sunBoxes).
 */
export function createSunMaterial(boxes: number[] = []): THREE.MeshBasicNodeMaterial {
  const mat = new THREE.MeshBasicNodeMaterial();
  const sunU = uniform(new THREE.Vector4(0, 1, 0, 0)).onObjectUpdate(({ object }) => (object?.userData.interior as InteriorLook | undefined)?.sun ?? ZERO4);
  const patS = attribute('pat', 'vec4'), uvS = attribute('uv', 'vec2'), nW = attribute('normal', 'vec3'), latW = vec3(nW.z.negate(), 0, nW.x);
  const sDir = sunU.xyz, sdn = dot(sDir, nW), tW = uvS.y.div(max(sdn.negate(), float(0.02)));
  const hY = tW.mul(sDir.y), hS = uvS.x.add(tW.mul(dot(sDir, latW)));
  const eW = patS.w, topW = floor(eW.div(10)).div(100), sillW = eW.sub(floor(eW.div(10)).mul(10)), halfW = patS.y;
  const pen = tW.mul(0.012).add(0.012);
  // (edges in increasing order: smoothstep with edge0 > edge1 is undefined in GLSL)
  const inSX = float(1).sub(smoothstep(halfW.sub(pen), halfW.add(pen), abs(hS)));
  const inSY = smoothstep(sillW.sub(pen), sillW.add(pen), hY).mul(float(1).sub(smoothstep(topW.sub(pen), topW.add(pen), hY)));
  const barS = select(halfW.greaterThan(0.45), smoothstep(0.012, pen.add(0.03), abs(hS)), float(1));
  const barY = smoothstep(0.012, pen.add(0.03), abs(hY.sub(sillW.add(topW).mul(0.5))));
  const facing = step(sdn, float(-0.02)).mul(step(float(0.02), sDir.y)).mul(float(1).sub(smoothstep(3, 12, tW)));
  // furniture shadow: the ray P + t * sun for 0 < t < tW against each box
  const P = positionLocal, inv = vec3(float(1).div(select(abs(sDir.x).greaterThan(1e-4), sDir.x, float(1e-4))), float(1).div(max(sDir.y, float(1e-4))), float(1).div(select(abs(sDir.z).greaterThan(1e-4), sDir.z, float(1e-4))));
  // perf (10 Dec): the boxes are per-object uniforms (object.userData.sunBoxes, at most 12), so every interior shares one
  // compiled program; a box count uniform skips the unused slots (perf 10 Dec round 3: 12 tests a pixel on every patch)
  const boxU = (q: number, hi: boolean) => { const v = new THREE.Vector3(); return uniform(v).onObjectUpdate(({ object }) => {   // each uniform owns its vector
    const bx = (object?.userData.sunBoxes as number[] | undefined) ?? boxes, o = q * 6 + (hi ? 3 : 0);
    return bx.length >= q * 6 + 6 ? v.set(bx[o], bx[o + 1], bx[o + 2]) : hi ? v.set(-1e4, -1e4, -1e4) : v.set(1e4, 1e4, 1e4);
  }); };
  const nBox = uniform(0).onObjectUpdate(({ object }) => Math.min(12, Math.floor((((object?.userData.sunBoxes as number[] | undefined) ?? boxes).length) / 6)));
  const open = Fn(() => {
    const o = float(1).toVar();
    for (let q = 0; q < 12; q++) {
      const bmin = boxU(q, false), bmax = boxU(q, true);
      If(nBox.greaterThan(q), () => {
        const t0 = bmin.sub(P).mul(inv), t1 = bmax.sub(P).mul(inv), tn = min(t0, t1), tf = max(t0, t1);
        const tmin = max(max(tn.x, tn.y), tn.z), tmax = min(min(tf.x, tf.y), tf.z);
        o.mulAssign(float(1).sub(step(max(tmin, float(0.01)), tmax).mul(step(tmin, tW))));
      });
    }
    return o;
  })();
  const lit = inSX.mul(inSY).mul(barS).mul(barY).mul(facing).mul(open);
  // the bounce: a soft lift around where the opening's centre lands on the floor
  const hm = sillW.add(topW).mul(0.5), tc = hm.div(max(sDir.y, float(0.05))), dC = tc.mul(sdn.negate()), sC = tc.mul(dot(sDir, latW)).negate();
  const r2 = uvS.y.sub(dC).mul(uvS.y.sub(dC)).add(uvS.x.sub(sC).mul(uvS.x.sub(sC)));
  const bounce = exp(r2.div(halfW.mul(halfW).mul(6).add(0.6)).negate()).mul(facing).mul(0.16);
  const warm = mix(vec3(1.0, 0.62, 0.34), vec3(1.0, 0.93, 0.84), smoothstep(0.17, 0.77, sDir.y));   // ~3500 K low sun .. ~5500 K high
  mat.colorNode = warm.mul(lit.mul(2.6).add(bounce)).mul(sunU.w);   // dst * (1 + 2.6): sun several times the room light; the tonemap rolls it off
  mat.transparent = true; mat.depthWrite = false;
  mat.blending = THREE.CustomBlending; mat.blendEquation = THREE.AddEquation; mat.blendSrc = THREE.DstColorFactor; mat.blendDst = THREE.OneFactor;
  mat.blendSrcAlpha = THREE.ZeroFactor; mat.blendDstAlpha = THREE.OneFactor;
  return mat;
}

/** Art cards drawn in code (runtime/artCards.ts: printed notices, directories, magazine covers, slats, letter boards): the
 *  canvas texture at a paper-under-room-light level, held against the street's night iris like the room itself. One
 *  program for every card (the map is a uniform), so a room full of paper costs no compile. */
const NO_WINDOW = new THREE.Color(0, 0, 0), LAMP_ON_PAPER = new THREE.Color(1.07, 0.98, 0.82), PAPER_LIT = new THREE.Color(), PAPER_PLAIN = new THREE.Color(1, 1, 1);
/** own: the drawn mesh brings its page (userData.maps.card_page), so all pages share one material and one shader; `map` is what the graph is built with */
export function createCardMaterial(map: THREE.Texture, lit = false, own = false): THREE.MeshBasicNodeMaterial {
  const m = new THREE.MeshBasicNodeMaterial();
  const tx = own ? ownTexture('card_page', map) : texture(map), ex = roomLevel;
  m.userData.cardMap = tx;   // roomArt.ts hangs another sheet on the same material
  // lit = a backlit sign face (Penn m09: "lit faces"): the light letters emit (about 2.6x, into bloom), the dark ground stays
  // dark; an emitter, so no viewer adaptation
  // paper follows its room's lamps (a shut shop after dusk is at 0.35): without this, packaging and notices glowed in a dark
  // pawnshop. Daylight through the windows keeps a floor under it. A mesh with no look (warm-up, gallery art) stays at 1
  const lampK = uniform(1).onObjectUpdate(({ object }) => { const k = object?.userData.cardLook as InteriorLook | undefined; return k ? Math.min(1, k.lampPower + 0.25 * (k.day ?? 0)) : 1; });
  const winC = uniform(new THREE.Color(0, 0, 0)).onObjectUpdate(({ object }) => (object?.userData.cardLook as InteriorLook | undefined)?.window ?? NO_WINDOW);
  const lampC = uniform(new THREE.Color(1, 1, 1)).onObjectUpdate(({ object }) => { const k = object?.userData.cardLook as InteriorLook | undefined; return k ? PAPER_LIT.copy(k.lampTint).multiply(LAMP_ON_PAPER) : PAPER_PLAIN; });   // a warm lamp on it, as on the wall beside
  const gloss = positionWorld.sub(cameraPosition).normalize().reflect(normalWorld).y.max(0).pow(2);   // glass and enamel above the eye mirror the lamplit ceiling, more toward the top
  m.colorNode = lit ? tx.rgb.mul(tx.r.mul(0.3).add(tx.g.mul(0.59)).add(tx.b.mul(0.11)).mul(2.4).add(0.5)).mul(ex) : tx.rgb.mul(0.74).mul(attribute('color', 'vec3').x.mul(lampK).mul(lampC).add(winC.mul(attribute('color', 'vec3').y))).mul(ex).mul(viewAdapt)
    // color b above 0: a sign lit from inside, its light parts shine; below 0: a frame's glass over the picture, the room and the window in it at a slant
    .add(tx.rgb.mul(tx.r.mul(0.3).add(tx.g.mul(0.59)).add(tx.b.mul(0.11))).mul(attribute('color', 'vec3').z.max(0)).mul(1.9).mul(ex))
    .add(winC.mul(0.5).add(lampC.mul(lampK).mul(0.16)).mul(positionViewDirection.dot(normalView).abs().oneMinus().pow(4).mul(0.9).add(0.03)).add(lampC.mul(lampK).mul(gloss.mul(0.2))).mul(attribute('color', 'vec3').z.negate().max(0)).mul(ex).mul(viewAdapt));   // vertex colour r = the card's lamp shade, g = its daylight (ArtSlotOut.shade, sky): paper picks up the room's light level
  m.opacityNode = tx.a; m.alphaTest = 0.5;   // cut-out cards (the Low showcase impostors); opaque paper is unaffected
  m.side = THREE.FrontSide; m.polygonOffset = true; m.polygonOffsetFactor = -1; m.polygonOffsetUnits = -1;
  return m;
}
