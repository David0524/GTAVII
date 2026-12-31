/**
 * Exteriors node materials (TSL). Takes the THREE namespace as an argument, so engine's hero-block hook can call it
 * with the game's three/webgpu, and the board injector with the page's: there is never a second three instance.
 *
 * Kinds:
 *   textured   CC0 set: albedo × tint × vertex grime, normal map, ORM; street lamps via emissive = albedo · E/π
 *   window     interior mapping (van Dongen 2008): a box room behind the pane, traced per fragment in the wall's
 *              tangent frame; wallpaper / floor / ceiling, a furniture band, blinds and curtains, a warm ceiling-lamp
 *              falloff when lit, Schlick-Fresnel sky/street reflection, a film of 1974 window dirt
 *   shop       the same with a deep shop room and shelving bands
 *   streak     soot / rain-wash decal (alpha-blended dark film) in columns of varying length
 *   awning     striped canvas (vertex colour = stripe colour)
 *   gate       roll-down steel gate (ribs in the albedo and roughness)
 * Glass vertex colour packing (facade.ts glassRGB): r = lit (≥ 0.5) + seed, g = pane half width (m), b = blind bottom (m) / 3;
 * glass uv = metres from the pane's bottom centre.
 */
import { bakedWeight } from '../../render/gi/BakedLight';
import { shopRoomNode } from '../../interiors/windowRooms';
import type { ExtMat } from './materials';
import { additiveLight } from '../../render/additive';
import { wetU } from '../../render/wetness';
import { IN_LIGHT, lampFace, standLight } from '../streets/standLight';

/* eslint-disable @typescript-eslint/no-explicit-any */
type N = any;

export interface ExtMaps { albedo: N; normal: N; orm: N }
/** the sky a pane reflects, by day and by night: neutral (an overcast sky is grey, a touch blue), not a film cast. The day
 *  value was a mauve (0.2, 0.16, 0.26) matched to faded 1970s slides; the user's direction: content from the photos, colour
 *  from the light (and engine's neutral HDR chain) */
const SKY_DAY = [0.2, 0.21, 0.235] as const, SKY_NIGHT = [0.018, 0.022, 0.04] as const;
/** see the 'clear' glass branch: the stand-in room held over the live units until oversight passed them (2026-12-23) */
export const CLEAR_HOLDS_ROOM = false;
/** debug / kill switches (page URL only; absent in workers and Node): ?glasstrace=0 the flat day tint instead of the
 *  street reflection on clear shop glass; ?clearhold=0 the live units behind it; ?lampat=0 the shared lamp term (11a A/B) */
const urlFlag = (k: string): string | null => (typeof location === 'undefined' ? null : new URLSearchParams(location.search).get(k));
export interface ExtCtx { lampE: N; lightsOn: N; /** own engine's picture of the real street (render/own/mirrors.ts streetMirror): direction, the pane's place, softness -> radiance and, in a, how far it is valid. Absent, or a = 0: the drawn street */ streetMirror?: (dir: N, P: N, soft: N) => N; /** the Met Life tower's lantern (towerSignal.ts): its glow now */ tower?: N; /** the game clock, minutes since midnight (engine facadeUniforms.minutes): the tower clock's hands */ minutes?: N; /** per-instance glow multiplier for 'globe' (engine instancing: the alarm box flashing during a call) */ flash?: N; /** engine c40e6139 (request 11a): lamp irradiance / π at the fragment for a given world normal (no vertex colour); absent → lampE */ lampAt?: (n: N) => N; /** area power at the fragment, 1 on, 0 off (engine's powerAt): everything electric on a front is multiplied by it */ power?: N; /** toward the sun, a unit vector in the world (the loader keeps it): the shadow a window's head and jamb throw on what hangs behind the glass */ sunDir?: N; /** Low tier: flat glass (lit flag + Fresnel gradient), no room trace */ simpleGlass?: boolean }

/** screen-space derivative if the TSL build has it (thin lines that stay a pixel wide at distance), else 0 */
/** A shop's evening: from the seed of its bay an hour to close (a third early in the evening, a third between ten and eleven, the rest leave everything on; bars and food shops
 *  after eleven), a night light or none after that, its own strength and white. minutes: the game clock */
const shopHours = (T: any, seed: any, late: any, minutes: any): { open: any; tint: any } => {
  const h = T.fract(seed.mul(29.7)), m = minutes.add(T.step(minutes, 360).mul(1440)), closes = T.mix(T.select(h.lessThan(0.33), h.mul(300).add(1150), T.select(h.lessThan(0.66), h.sub(0.33).mul(200).add(1290), T.float(3000))), h.mul(200).add(1390), late);
  const shut = T.max(T.step(closes, m), T.step(m, 450)), night = T.mix(T.float(0.03), T.float(0.22), T.step(0.45, T.fract(seed.mul(61.3))));
  const w = T.fract(seed.mul(83.1)), white = T.select(w.lessThan(0.3), T.vec3(1.08, 0.8, 0.5), T.select(w.lessThan(0.52), T.vec3(0.86, 1.02, 0.84), T.select(w.lessThan(0.74), T.vec3(0.84, 0.95, 1.12), T.vec3(1, 0.96, 0.9))));
  return { open: T.mix(T.float(1), night, shut), tint: white.mul(T.fract(seed.mul(47.3)).mul(0.85).add(0.5)) };
};
const fwidthSafe = (T: any, x: any): any => (T.fwidth ? T.fwidth(x) : T.float(0));

export function buildExtMaterial(THREE: any, def: ExtMat, maps: ExtMaps | null, ctx: ExtCtx): any {
  const T = THREE.TSL;
  const { uniform, vec2, vec3, float, uv, vertexColor, texture, normalMap, clamp, mix, step, smoothstep, fract, floor, abs, min, max, dot, normalize, cross, select, pow, sin, hash: hashU, positionWorld, cameraPosition, normalWorld } = T;
  // three's TSL hash casts its seed to uint, so every negative seed collapses to one value: world-space noise went flat
  // west of x=0 / north of z=0 (the park bench showed no wear in-game). Mirror negatives into a positive range; positive
  // seeds are unchanged, so existing patterns stay put
  const hash = (x: N): N => hashU(select(x.lessThan(0), x.negate().add(65536.5), x));
  const vc: N = vertexColor();
  // per-material numbers go in as uniforms, never as literals: materials of one family then generate the same shader text
  // and share one program (PERF 9.4: Low linked 122 programs for this table)
  const K = (v: number): N => uniform(v), K3 = (v: readonly number[]): N => uniform(new THREE.Vector3(v[0], v[1], v[2]));
  const N0 = (e: N): N => e ?? vec3(0, 0, 0);
  const side = def.doubleSide ? THREE.DoubleSide : THREE.FrontSide;

  /** Daylight behind and in the glass is drawn as light of its own, set for a clear noon. Under a cloud deck there is a sixth of that light or less, and the
   *  camera opens up to 14 times for it (Atmosphere cloudIris): without this every window and shop glowed white in the rain */
  const power: N = ctx.power ?? float(1);
  const dayLevel: N = mix(min(1, float(1.4).div(max(T.toneMappingExposure, 0.01))), float(1), ctx.lightsOn);
  /** What a shop window mirrors, without a picture (the shared strip of drawn facades repeated its rows of windows in every pane): the houses across
   *  the street as soft fronts of their own width, tone and height, each pane hanging a little out of true, dark shopfronts at the foot and bright sky
   *  over the roofs. h = height on the glass (m above the sidewalk), pane = a whole number per pane. rgb, and how much of it covers the display. */
  /** in a blackout one lit window in four has a candle on the table, a few percent of the lamp and never still */
  const candle = (seed: N): N => step(fract(seed.mul(57.7)), 0.25).mul(sin(T.time.mul(7).add(seed.mul(90))).mul(sin(T.time.mul(2.3).add(seed.mul(31)))).mul(0.012).add(0.05));
  /** panes by day: mostly dark with depth, a mirrored picture only where it has contrast, some sky (preferred 3 of 3 in the critic's blind pair, 31 Dec; ?panes=1: the older ones) */
  const PN = urlFlag('panes') !== '1';
  const mirror = (h: N, pane: N): { rgb: N; amount: N; /** the houses and street alone, the sky alone, and how much of the pane holds sky */ low: N; sky: N; open: N } => {
    const V: N = normalize(positionWorld.sub(cameraPosition)), Nh: N = normalize(vec3(T.normalWorldGeometry.x, 0, T.normalWorldGeometry.z)), vn: N = dot(V, Nh), R: N = V.sub(Nh.mul(vn.mul(2)));
    const cosV: N = abs(vn), tF: N = float(28).div(max(cosV, 0.1)), tip: N = hash(pane.mul(3).add(5)).sub(0.5), tipY: N = hash(pane.mul(3).add(6)).sub(0.5);
    const wave: N = sin(h.mul(2.3).add(pane.mul(1.7))); // drawn plate glass is never flat
    const fy: N = h.add(R.y.add(tipY.mul(PN ? 0.11 : 0.05)).mul(tF)).add(wave.mul(0.15)), along: N = dot(positionWorld.add(R.mul(tF)), vec3(Nh.z, 0, Nh.x.negate())).add(tip.mul(tF).mul(PN ? 0.3 : 0.12)).add(wave.mul(0.12)).add(4000);
    const c: N = along.div(8.5), i: N = floor(c), e: N = smoothstep(0.48, 0.52, fract(c)), at = (k: number): N => mix(hash(i.mul(7).add(k)), hash(i.add(1).mul(7).add(k)), e); // one front after another
    // how much of the sun the houses across get: they face the other way than this wall; at a low sun only their upper floors
    const sunF: N = ctx.sunDir ? max(dot(ctx.sunDir, vec3(Nh.x.negate(), 0, Nh.z.negate())), 0).mul(smoothstep(0.02, 0.2, ctx.sunDir.y)) : float(0.3), reach: N = ctx.sunDir ? smoothstep(-2, 2, fy.sub(float(18).sub(ctx.sunDir.y.div(max(sunF, 0.05)).mul(20)))) : float(1), far1: N = PN ? sunF.mul(reach).mul(3.2).add(1) : float(1);
    const tone: N = at(2), roofY: N = at(3).mul(12).add(12), wall: N = mix(vec3(0.12, 0.085, 0.07), vec3(0.2, 0.185, 0.165), at(5)).mul(tone.mul(1.3).add(0.9)).mul(far1); // (a wall across the street in the sun is ten times as bright as the same wall in shade)
    // (the houses across have windows of their own: dark holes in a bright wall, that is what one recognizes in a pane)
    const hole: N = PN ? smoothstep(0.24, 0.3, fract(along.div(2.7))).mul(smoothstep(0.72, 0.66, fract(along.div(2.7)))).mul(smoothstep(0.24, 0.3, fract(fy.div(3.7)))).mul(smoothstep(0.8, 0.74, fract(fy.div(3.7)))) : float(0);
    const front: N = mix(vec3(0.045, 0.045, 0.045), wall.mul(float(1).sub(hole.mul(0.78))), smoothstep(3.2, 6, fy)), ground: N = mix(vec3(0.03, 0.03, 0.031), vec3(0.075, 0.073, 0.07), smoothstep(-6, -1, fy)).mul(PN && ctx.sunDir ? smoothstep(0.35, 0.8, ctx.sunDir.y).mul(2.2).add(1) : float(1));
    // the sky in the glass: pale at the roofs, a deep blue overhead that is darker than a sunlit wall, and clouds brighter than anything; each pane, leaning its own way, holds another piece of it
    const el: N = R.y.add(tipY.mul(0.22)), vno = (x: N, y: N, k: number): N => { const a: N = floor(x), b: N = floor(y), u: N = smoothstep(0, 1, fract(x)), w: N = smoothstep(0, 1, fract(y)), h = (p: number, q: number): N => hash(a.add(p).add(b.add(q).mul(61)).add(k)); return mix(mix(h(0, 0), h(1, 0), u), mix(h(0, 1), h(1, 1), u), w); };
    const cloud: N = smoothstep(0.5, 0.72, vno(along.div(17).add(tip.mul(1.6)), el.mul(5).add(pane.mul(0.37)), 900).mul(0.65).add(vno(along.div(5), el.mul(13), 1700).mul(0.35)));
    const skyD: N = mix(mix(vec3(0.6, 0.68, 0.78), vec3(0.17, 0.27, 0.46), smoothstep(0.05, 0.6, el)), vec3(1.25, 1.22, 1.16), cloud).mul(0.7), open: N = smoothstep(-0.5, 0.5, fy.sub(roofY));
    const rgbD: N = mix(mix(ground, front, smoothstep(-0.8, 0.8, fy)), skyD, open), F1: N = float(0.04).add(float(0.96).mul(pow(float(1).sub(cosV), 5))), both: N = F1.mul(2).div(F1.add(1)); // both faces of the plate: 8% straight on, a fifth at 65 degrees
    const day: N = float(1).sub(ctx.lightsOn);
    return { rgb: mix(vec3(...SKY_NIGHT), rgbD.mul(dayLevel), day), amount: both.mul(mix(float(0.6), float(1), day)).clamp(0, 0.9), low: mix(ground, front, smoothstep(-0.8, 0.8, fy)).mul(dayLevel), sky: skyD.mul(dayLevel), open };
  };

  if (def.kind === 'clockhand') {
    // mass.ts clock(): the vertex is the pivot, uv its place on the hand at twelve o'clock; four faces' hands in one draw
    const m = new THREE.MeshStandardNodeMaterial({ side: THREE.FrontSide }), min: N = ctx.minutes ?? uniform(610);
    const a: N = min.div(mix(float(60), float(720), step(0.5, vc.r))).mul(Math.PI * 2), n: N = T.normalLocal, right: N = vec3(n.z, 0, n.x.negate());
    const x: N = uv().x, y: N = uv().y, c: N = T.cos(a), sn: N = sin(a);
    m.positionNode = T.positionLocal.add(right.mul(y.mul(sn).add(x.mul(c)))).add(vec3(0, 1, 0).mul(y.mul(c).sub(x.mul(sn))));
    // green = 1: the opal dial itself (uv 0, so it stays put), white by day, lit from behind after dusk but dim enough to read the hands
    m.colorNode = mix(K3(def.color ?? [0.03, 0.03, 0.03]), vec3(0.74, 0.71, 0.63), vc.g); m.emissiveNode = vec3(1, 0.86, 0.6).mul(vc.g).mul(ctx.lightsOn).mul(power).mul(0.3); m.roughnessNode = K(def.roughness ?? 0.45); m.metalnessNode = float(0);
    return m;
  }

  if (def.kind === 'farwall') {
    // far.ts: windows by the cell, faded to their average once a cell is under a couple of pixels, so nothing sparkles
    const m = new THREE.MeshStandardNodeMaterial({ side: THREE.FrontSide }), u: N = uv(), shop: N = step(900, u.y), on: N = step(0, u.y), cell: N = floor(u), f: N = fract(u);
    const fw: N = vec2(fwidthSafe(T, u.x), fwidthSafe(T, u.y)).max(1e-4), band = (x: N, a: N, b: N, w: N): N => clamp(x.sub(a).div(w).add(0.5), 0, 1).mul(clamp(b.sub(x).div(w).add(0.5), 0, 1));
    const lo: N = mix(vec2(0.25, 0.22), vec2(0.05, 0.12), shop), hi: N = mix(vec2(0.75, 0.76), vec2(0.95, 0.72), shop), avg: N = hi.x.sub(lo.x).mul(hi.y.sub(lo.y));
    const sharp: N = band(f.x, lo.x, hi.x, fw.x).mul(band(f.y, lo.y, hi.y, fw.y)), far: N = smoothstep(0.8, 1.8, max(fw.x, fw.y)), win: N = mix(sharp, avg, far).mul(on);
    const h: N = hash(cell.x.mul(7.13).add(cell.y.mul(157.7))), kindF: N = fract(h.mul(17.3)), blind: N = step(0.42, kindF).mul(step(fract(h.mul(71.9)).mul(0.62).add(0.12), f.y)), toneF: N = mix(mix(vec3(0.36, 0.34, 0.28), vec3(0.42, 0.41, 0.38), step(0.6, kindF)), mix(vec3(0.15, 0.19, 0.14), vec3(0.24, 0.17, 0.11), step(0.93, kindF)), step(0.86, kindF)), glint: N = step(0.93, fract(h.mul(43.7))), lit: N = mix(step(h, float(0.14)), step(h, float(0.66)), shop), litA: N = mix(lit, mix(float(0.14), float(0.66), shop), far);
    const pane: N = mix(mix(vec3(0.05, 0.053, 0.06).mul(fract(h.mul(9.7)).add(0.6)), vec3(0.34, 0.4, 0.47), glint.mul(float(1).sub(shop))), mix(toneF, vec3(0.3, 0.29, 0.26), far), blind.mul(float(1).sub(shop)).mul(float(1).sub(far)).add(far.mul(0.3)));
    m.colorNode = mix(vc, pane, win); m.roughnessNode = mix(K(def.roughness ?? 0.88), float(0.2), win.mul(float(1).sub(far))); m.metalnessNode = float(0);
    const warm: N = mix(vec3(1, 0.74, 0.42), vec3(0.85, 0.95, 1), step(0.7, fract(h.mul(5.9))));
    m.emissiveNode = warm.mul(win).mul(litA).mul(ctx.lightsOn).mul(power).mul(mix(float(0.42), float(0.8), shop)).add(N0(ctx.lampE).mul(float(1).sub(win)));
    return m;
  }

  if (def.kind === 'streak') {
    const m = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, side: THREE.FrontSide });
    m.polygonOffset = true; m.polygonOffsetFactor = -2; m.polygonOffsetUnits = -2;
    const u: N = uv().x, v: N = clamp(uv().y, 0, 1), width: N = vc.g, strength: N = vc.r, rust: N = step(4, vc.b), seed: N = vc.b.sub(rust.mul(8)); // (seed + 8: rust)
    // run-off gathers every ten centimetres or so and melts into its neighbors: hard columns read as print
    const cx0: N = u.mul(width).mul(8).add(seed.mul(57)), ci: N = floor(cx0), cf: N = smoothstep(0, 1, fract(cx0)), lane = (k: number): N => mix(hash(ci.add(k)), hash(ci.add(1 + k)), cf);
    const run: N = lane(0).pow(1.6).mul(0.8).add(0.2);                    // how far each column runs
    const dens: N = lane(131).mul(0.8).add(0.2);
    const fall: N = smoothstep(run, run.mul(0.2), v);               // ends ragged, column by column
    const top: N = float(1).sub(v).pow(0.6);
    const edges: N = smoothstep(0, 0.12, u).mul(smoothstep(1, 0.88, u));
    const fine: N = hash(floor(u.mul(width).mul(40)).add(floor(v.mul(30)).mul(3.7))).mul(0.25).add(0.75);
    m.colorNode = mix(K3(def.color ?? [0.03, 0.026, 0.022]), vec3(0.085, 0.036, 0.015), rust).mul(mix(float(1), float(0.12), ctx.lightsOn)); // unlit film: at its day value it outshone the brick after dark (pale streaks)
    m.opacityNode = clamp(strength.mul(dens).mul(fall).mul(top).mul(edges).mul(fine).mul(0.9), 0, 0.9);
    return m;
  }

  if (def.kind === 'clear') {
    // clear shop glass over an interiors unit. Units only stream within ~30 m of the player (out at 48 m), so far away
    // there is nothing behind this glass: beyond ~45 m it becomes the interior-mapped shop room (opaque), and fades to
    // clear with a Fresnel sheen as the camera comes inside ~32 m where the real room is live.
    const room: any = buildExtMaterial(THREE, { ...def, kind: 'shop', color: [0, 0, 0], roughness: 0.06, litEmissive: [1.0, 0.8, 0.55], room: { depth: 7.5, extraHalf: 0.4, floor: -0.55, ceil: 3.3 } }, null, ctx);
    room.transparent = true; room.depthWrite = false;
    const dist: N = positionWorld.sub(cameraPosition).length();
    // interiors (2026-12-17): the live units dress the side and back walls, the first metre behind the glass is empty
    // and their GLB props hide beyond 20 m, so from 8-25 m the street saw a bare back wall. Until interiors' window
    // displays land, hold the interior-mapped room (goods, lamp strip, lit after dusk) at every distance; set
    // CLEAR_HOLDS_ROOM false to go back to the 32-45 m fade to the live unit.
    const holds = CLEAR_HOLDS_ROOM && !ctx.simpleGlass && urlFlag('clearhold') !== '0'; // Low has no mapped room to hold: it drew a flat slab over the live unit
    // (red raised by 2: a room built into the front stands behind this pane at any distance, a dressed window or a lobby: it stays clear)
    const far: N = holds ? float(1) : smoothstep(32, 45, dist).mul(step(vc.r, float(1.5))).add(smoothstep(11, 15, dist).mul(step(3.5, vc.r)));
    // (raised by 4: the pane across a doorway. Interiors hang the real door there, so the pane shows the shop from afar and is gone where one stands before it)
    const way: N = step(3.5, vc.r);
    const V: N = normalize(positionWorld.sub(cameraPosition));
    const F: N = float(0.04).add(float(0.96).mul(pow(float(1).sub(abs(dot(V, normalize(vec3(normalWorld.x, 0, normalWorld.z))))), 5)));
    const sky: N = mix(vec3(...SKY_DAY).mul(dayLevel), vec3(...SKY_NIGHT), ctx.lightsOn);
    // by day the plate glass mostly mirrors the street (the facades across, the pavement): a shop seen from outside in
    // daylight is a dim room behind a reflection, not a lit white box. Night: only the Fresnel sky.
    const day: N = float(1).sub(ctx.lightsOn);
    const M = !ctx.simpleGlass && urlFlag('glasstrace') !== '0' ? mirror(uv().y.add(0.55), floor(fract(vc.r.mul(2)).mul(500)).mul(2).add(step(0, uv().x))) : null, reflD: N = M ? M.rgb : vec3(0.09, 0.09, 0.095).mul(dayLevel); // (Low's gray too: unscaled it was white fog in every shop window under cloud)
    // a grimy film: vertical run-down streaks and broad blotches
    const along2: N = positionWorld.x.add(positionWorld.z);
    const dirt: N = sin(along2.mul(2.1).add(positionWorld.y.mul(1.7))).mul(0.02).add(0.055); // (broad films only: fine upright waves stood as pale streaks in every pane, own engine 30 Dec)
    // day: the street dominates and the room shows where the reflection is dark; night: the lit room, a faint sheen
    const near: N = mix(sky, reflD.add(vec3(0.1, 0.095, 0.09).mul(dirt).mul(dayLevel)), day);
    room.emissiveNode = mix(near, room.emissiveNode, far);
    room.opacityNode = mix(clamp(dirt.add(M ? M.amount : F.mul(0.85).add(mix(float(0.03), float(0.2), day))), 0, 1).mul(float(1).sub(way)), float(1), far);
    return room;
  }
  if (def.kind === 'spikes') {
    // anti-pigeon spikes: a comb of fine wires cut from a card (alpha test), thinning toward the tips
    // (restored: 2aab9d60 dropped this block by mistake, and the cards drew as solid strips until now)
    const sp = new THREE.MeshStandardNodeMaterial({ side: THREE.DoubleSide, alphaTest: 0.5 });
    const u: N = uv().x, v: N = clamp(uv().y, 0, 1);
    const wire: N = smoothstep(0.5, 0.42, abs(fract(u.mul(16)).sub(0.5)).mul(float(1).add(v.mul(1.5)).mul(4)));
    sp.colorNode = K3(def.color ?? [0.22, 0.22, 0.21]); sp.roughnessNode = K(def.roughness ?? 0.35); sp.metalnessNode = K(def.metalness ?? 0.8);
    sp.opacityNode = wire; sp.emissiveNode = K3(def.color ?? [0.22, 0.22, 0.21]).mul(ctx.lampE);
    return sp;
  }
  if (def.kind === 'hoopcard') {
    // the low park hoop fence as one card per straight run (vegetation: Low and distance): uv in metres (u along, v up);
    // overlapping semicircular hoops of r 0.3 m every 0.3 m, 0.45 m tall, cut by alpha test
    const hc = new THREE.MeshStandardNodeMaterial({ side: THREE.DoubleSide, alphaTest: 0.5 });
    const u: N = uv().x, v: N = uv().y.div(0.45).mul(0.3); // squash the hoops to 0.45 m tall
    const ring = (o: number): N => { const c: N = floor(u.div(0.3)).add(o).mul(0.3).add(0.3); return abs(vec2(u.sub(c), v).length().sub(0.3)); };
    const d: N = min(min(ring(-1), ring(0)), ring(1));
    const tw: N = fwidthSafe(T, u).mul(0.75).add(0.006);
    hc.colorNode = K3(def.color ?? [0.03, 0.03, 0.03]); hc.roughnessNode = K(def.roughness ?? 0.6); hc.metalnessNode = float(0.3);
    hc.opacityNode = smoothstep(tw.mul(1.6), tw, d); hc.emissiveNode = K3(def.color ?? [0.03, 0.03, 0.03]).mul(ctx.lampE);
    return hc;
  }
  if (def.kind === 'walkgrime') {
    // sidewalk film: 5 ft flag joints, gum spots, blotchy stains, kerb wear, all from metre uvs (u along, v out from kerb)
    // (restored: dropped with the spikes block in 2aab9d60)
    const w = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false });
    w.polygonOffset = true; w.polygonOffsetFactor = -3; w.polygonOffsetUnits = -3;
    const u: N = uv().x, v: N = uv().y;
    const jU: N = smoothstep(0.02, 0, abs(fract(u.div(1.524)).sub(0.5).abs().sub(0.5))).mul(0.55);
    const jV: N = smoothstep(0.02, 0, abs(fract(v.div(1.524)).sub(0.5).abs().sub(0.5))).mul(0.55);
    const cell: N = floor(u.mul(6)).add(floor(v.mul(6)).mul(57.3));
    const gum: N = step(0.965, hash(cell)).mul(smoothstep(0.09, 0.05, vec2(fract(u.mul(6)).sub(0.5), fract(v.mul(6)).sub(0.5)).length())).mul(0.7);
    const blot: N = smoothstep(0.55, 0.95, hash(floor(u.mul(0.7)).add(floor(v.mul(0.9)).mul(13.1)))).mul(hash(floor(u.mul(3.1)).add(floor(v.mul(2.7)).mul(7.9))).mul(0.25)).mul(0.9);
    const kerbW: N = smoothstep(0.5, 0, v).mul(0.45);
    w.colorNode = vec3(0, 0, 0); // a dark film lets less light back; a color of its own would glow in the shade (unlit material)
    w.opacityNode = clamp(max(max(jU, jV), max(gum, max(blot, kerbW))).mul(0.9), 0, 0.765);
    return w;
  }
  if (def.kind === 'roadgrime') {
    const g = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false });
    g.polygonOffset = true; g.polygonOffsetFactor = -3; g.polygonOffsetUnits = -3;
    const across: N = clamp(uv().y, 0, 1), along: N = uv().x;
    const blot: N = hash(floor(along.mul(1.7))).mul(0.5).add(0.5).mul(hash(floor(along.mul(6.3)).add(floor(across.mul(5)).mul(11.1))).mul(0.35).add(0.65));
    g.colorNode = vec3(0, 0, 0); // (as walkgrime: black film, three quarters as strong)
    g.opacityNode = clamp(vc.r.mul(pow(float(1).sub(across), 1.6)).mul(blot).mul(0.45), 0, 0.6);
    return g;
  }
  if (def.kind === 'roadpatch') {
    const pm = new THREE.MeshStandardNodeMaterial({ transparent: true, depthWrite: false });
    pm.polygonOffset = true; pm.polygonOffsetFactor = -2; pm.polygonOffsetUnits = -2;
    const across: N = clamp(uv().y, 0, 1), along: N = uv().x, seed: N = vc.g, tram: N = vc.b;
    const n1: N = hash(floor(along.mul(3)).add(seed.mul(91)));
    const edge: N = smoothstep(0, float(0.08).add(n1.mul(0.12)), across).mul(smoothstep(1, float(0.92).sub(n1.mul(0.12)), across));
    const grain: N = hash(floor(along.mul(18)).add(floor(across.mul(9)).mul(7.7)).add(seed.mul(13))).mul(0.25).add(0.85);
    // photoscanned patch surface (PH road_damaged) in world metres when the set is loaded; tone = vc.r vs the road
    const scan: N = maps ? texture(maps.albedo, positionWorld.xz.div(K(def.tile))).rgb.mul(0.55) : K3(def.color ?? [0.1, 0.098, 0.095]);
    const alb: N = scan.mul(vc.r).mul(grain);
    pm.colorNode = alb; pm.roughnessNode = K(def.roughness ?? 0.85).sub(tram.mul(0.1)); pm.metalnessNode = float(0);
    if (maps) pm.normalNode = normalMap(texture(maps.normal, positionWorld.xz.div(K(def.tile))));
    pm.opacityNode = edge.mul(float(0.92));
    pm.emissiveNode = alb.mul(ctx.lampE);
    return pm;
  }
  if (def.kind === 'manhole') {
    const mm = new THREE.MeshStandardNodeMaterial();
    mm.polygonOffset = true; mm.polygonOffsetFactor = -4; mm.polygonOffsetUnits = -4;
    const p2: N = uv(), r: N = p2.length();
    const waffle: N = step(0.5, fract(p2.x.mul(5))).add(step(0.5, fract(p2.y.mul(5)))).mod(2);
    const rim: N = smoothstep(0.82, 0.88, r);
    const alb: N = K3(def.color ?? [0.07, 0.065, 0.06]).mul(float(0.75).add(waffle.mul(0.35)).mul(float(1).sub(rim.mul(0.4)))).mul(vc.r.mul(0.5).add(0.6));
    mm.colorNode = alb; mm.roughnessNode = float(0.35).add(waffle.mul(0.3)); mm.metalnessNode = K(def.metalness ?? 0.55);
    mm.emissiveNode = alb.mul(ctx.lampE);
    return mm;
  }
  // (paint and enamel on a shop front are filmed with street dust: at a flat angle they throw back a third of what clean gloss would, or a low sun turns every sign band to brass)
  const dull = def.kind === 'trim' || def.enamel && !!def.weather, m = dull ? new THREE.MeshPhysicalNodeMaterial({ side }) : new THREE.MeshStandardNodeMaterial({ side }); if (dull) (m as any).specularIntensityNode = K(0.35);
  // the double-hung sash where no geometry draws it (High, Medium, Low: pane height packed, 0 on Ultra): stiles, rails and the meeting
  // rail, a pixel-wide soft edge; painted once for the whole house, so few colours
  /** how far a lower sash is pushed up (m): one window in four stands open a hand's width or a foot */
  const sashLift = (seed: N, H: N): N => step(0.75, fract(seed.mul(61.7))).mul(fract(seed.mul(173.3)).mul(0.28).add(0.05)).mul(H).mul(step(0.01, H)).mul(step(H, 2.7));
  const sashMask = (px: N, py: N, hw: N, H: N, lift: N = float(0), railAt: N = float(0.52)): N => {
    const fw: N = fwidthSafe(T, px).add(0.004), e: N = min(min(hw.sub(abs(px)), H.sub(py)), abs(py.sub(lift).sub(0.045)).add(0.02)), rail: N = abs(py.sub(H.mul(railAt)));
    return max(smoothstep(fw.add(0.065), float(0.065).sub(fw.mul(0.5)), e), smoothstep(fw.add(0.03), float(0.03).sub(fw.mul(0.5)), rail)).mul(step(0.01, H));
  };
  const sashShade = (py: N, H: N): N => float(1).sub(smoothstep(0.14, 0.0, H.mul(0.52).sub(0.03).sub(py)).mul(step(py, H.mul(0.52))).mul(0.55).mul(step(0.01, H))); // the upper sash stands proud: a shadow on the lower
  const sashColour = (seed: N): N => { const p: N = fract(seed.mul(3.7)); return mix(mix(mix(vec3(0.38, 0.35, 0.29), vec3(0.12, 0.085, 0.06), step(0.5, p)), vec3(0.09, 0.11, 0.09), step(0.78, p)), vec3(0.44, 0.45, 0.46), step(0.92, p)); }; // cream, brown, green; one in twelve replaced in bare aluminum

  /** windowLife.ts packed in the whole numbers of green and blue: `on` 0 for a pane that carries none (named builders' own), which then goes by its seed as before */
  const is = (x: N, v: number): N => step(abs(x.sub(v)), 0.5), pick = (list: readonly (readonly number[])[], x: N): N => list.slice(1).reduce((acc: N, c, i) => mix(acc, vec3(c[0], c[1], c[2]), step(i + 0.5, x)), vec3(list[0][0], list[0][1], list[0][2]));
  const FABRIC = [[0.66, 0.6, 0.46], [0.68, 0.67, 0.62], [0.2, 0.28, 0.19], [0.34, 0.24, 0.14], [0.36, 0.36, 0.35], [0.62, 0.5, 0.28], [0.22, 0.29, 0.38], [0.36, 0.13, 0.09]] as const, COAT = [[0.4, 0.38, 0.32], [0.46, 0.46, 0.43], [0.14, 0.2, 0.155], [0.2, 0.15, 0.1], [0.23, 0.235, 0.24], [0.4, 0.35, 0.22], [0.15, 0.19, 0.24], [0.2, 0.085, 0.06]] as const;
  /** an office at work after hours (BuildingSpec.late): red carries 8 x the code: 1 desk lamp, 2 till late, 3 tubes, 4 tubes till late */
  const readWork = () => {
    const code: N = floor(vc.r.div(8)), at: N = step(0.5, code), tubes: N = step(2.5, code), late: N = float(1).sub(code.mod(2)), s: N = fract(vc.r.mul(2)), min: N = ctx.minutes ?? uniform(1230), m24: N = min.add(step(min, 360).mul(1440));
    return { red: vc.r.sub(code.mul(8)), at, tubes, burns: step(m24, mix(s.mul(45).add(1290), s.mul(80).add(1460), late)).mul(step(900, m24)) };
  };
  const readLife = () => {
    const A: N = floor(vc.g.div(8)), near: N = step(1024, A), a: N = A.sub(near.mul(1024)), Bi: N = floor(vc.b), B: N = floor(Bi.div(256)), c: N = floor(max(B.sub(1), 0));
    return { on: step(0.5, B), near, halfW: vc.g.sub(A.mul(8)), H: Bi.sub(B.mul(256)).div(20), cover: floor(a.div(64)), color: floor(a.mod(64).div(8)), raise: a.mod(8).div(7).mul(0.46), form: c.mod(8), paint: floor(c.div(8)) };
  };
  /** the bars of a divided sash (two over two, six over six, the steel grid), as wide as a pixel at least and then fainter */
  const bars = (L: ReturnType<typeof readLife>, px: N, py: N, H: N): N => {
    const cols: N = mix(mix(float(1), float(2), is(L.form, 1)), mix(float(3), max(floor(L.halfW.mul(2).div(0.42).add(0.5)), 2), is(L.form, 4)), step(1.5, L.form)), rows: N = mix(mix(float(1), float(4), is(L.form, 2)), max(floor(H.div(0.46).add(0.5)), 2), is(L.form, 4));
    const wide: N = L.halfW.mul(2).div(cols), high: N = H.div(rows).max(0.05), u: N = px.add(L.halfW).div(wide), v: N = py.div(high), dx: N = abs(fract(u.add(0.5)).sub(0.5)).mul(wide), dy: N = abs(fract(v.add(0.5)).sub(0.5)).mul(high), t: N = float(0.014), fx: N = fwidthSafe(T, px).mul(0.6), fy: N = fwidthSafe(T, py).mul(0.6);
    const line = (d: N, f: N): N => smoothstep(t.add(f), t.sub(f.mul(0.5)), d).mul(t.div(t.add(f)).clamp(0.25, 1));
    return max(line(dx, fx).mul(step(1.5, cols)), line(dy, fy).mul(step(1.5, rows))).mul(L.on).mul(step(0.01, H)).mul(max(max(is(L.form, 1), is(L.form, 2)), is(L.form, 4)));
  };
  const SASHES = [[0.38, 0.35, 0.29], [0.12, 0.085, 0.06], [0.07, 0.1, 0.075], [0.04, 0.04, 0.042], [0.46, 0.45, 0.41], [0.22, 0.225, 0.23], [0.17, 0.06, 0.045], [0.44, 0.45, 0.46]] as const; // (windowLife.ts SASH_PAINT)
  /** where the meeting rail runs: half way, low over an aluminum hopper, nowhere in a steel sash or a plain light */
  const railOf = (L: ReturnType<typeof readLife>): N => mix(float(0.52), mix(mix(float(0.52), float(0.28), is(L.form, 3)), float(-1), step(3.5, L.form)), L.on);

  if ((def.kind === 'window' || def.kind === 'shop') && ctx.simpleGlass) {
    const wk = def.kind === 'window' ? readWork() : null, r0: N = wk ? wk.red : vc.r, on: N = step(0.5, r0), seed: N = r0.sub(on.mul(0.5)).div(0.49), lit: N = (wk ? mix(on, wk.burns, wk.at) : on).mul(max(power, candle(seed)));
    const V: N = normalize(positionWorld.sub(cameraPosition));
    const F: N = float(0.04).add(float(0.96).mul(pow(float(1).sub(abs(dot(V, normalize(vec3(normalWorld.x, 0, normalWorld.z))))), 5)));
    const sky: N = mix(vec3(...SKY_DAY).mul(dayLevel), vec3(...SKY_NIGHT), ctx.lightsOn);
    m.colorNode = vec3(0.02, 0.02, 0.02); m.roughnessNode = float(0.1); m.metalnessNode = float(0);
    // Low has no room trace: a flat lit pane reads as a white panel under the night iris, so it's dimmer than the traced
    // rooms (0.22 windows, 0.12 shops), and shops get shelf bands and a darker floor so a 4 m bay isn't one flat block
    const isShopS = def.kind === 'shop', hrsS = shopHours(T, seed, step(0.5, fract(vc.b).sub(0.5).mul(64)).mul(step(fract(vc.b).sub(0.5).mul(64), 1.5)), ctx.minutes ?? uniform(1230));
// a shop as one sees it from across the street, one hash a pixel: a dark sill, goods in patches of color up to a shelf's height, a pale wall, the lit ceiling behind a transom bar, an upright in the middle (its even shelf stripes
    // read as a pulled-down shutter: integration, 25 Dec)
    const seedQ: N = floor(seed.mul(256).add(0.5)).div(256), gx: N = uv().x.mul(2.6).add(sin(uv().x.mul(3.7).add(seedQ.mul(60))).mul(0.42)), gt: N = fract(sin(floor(gx).mul(41.3).add(seedQ.mul(177))).mul(1375.7)), gq: N = floor(vec2(gx, uv().y.mul(gt.mul(3).add(1.6)))), /* (stacks of their own width, each its own height and grain) */ gh: N = fract(sin(gq.x.mul(12.99).add(gq.y.mul(78.23)).add(seedQ.mul(311))).mul(4375.85)), sy1: N = uv().y;
    const goods: N = mix(vec3(0.42, 0.2, 0.15), mix(vec3(0.2, 0.28, 0.32), vec3(0.75, 0.68, 0.5), step(0.66, gh)), step(0.33, gh)).mul(fract(gh.mul(7.7)).mul(0.9).add(0.35));
    const barsS: N = float(1).sub(max(smoothstep(0.07, 0.04, abs(uv().x)), smoothstep(0.08, 0.04, abs(sy1.sub(2.0)))).mul(0.85));
    const bands: N = isShopS ? mix(mix(goods, vec3(0.6, 0.57, 0.5), step(fract(seed.mul(9.3)).mul(0.35).add(gt.mul(0.75)).add(0.4), sy1)), vec3(1.5, 1.45, 1.35), step(2.25, sy1)).mul(step(0.02, sy1).mul(0.95).add(0.05)).mul(barsS) : vec3(1, 1, 1);
    // per-window variety with no extra draws (oversight: a flat lit/unlit grid is the most procedural read on iPhone):
    // a colour temperature per window (incandescent / warm / cool fluorescent), the pane's own reflectance, and a
    // holland or venetian blind band from the packed blind height, backlit when the room is lit
    const tk: N = fract(seed.mul(7.31));
    const temp0: N = mix(mix(vec3(1.0, 0.62, 0.3), vec3(1.0, 0.78, 0.5), step(0.45, tk)), vec3(0.8, 0.9, 1.0), step(0.85, tk)), temp: N = wk ? mix(temp0, mix(vec3(0.7, 0.45, 0.22), vec3(0.72, 0.82, 0.86), wk.tubes), wk.at) : temp0;
    const paneDay: N = vec3(0.02, 0.02, 0.022).mul(dayLevel).mul(fract(seed.mul(13.7)).mul(0.8).add(0.6));
    let pane: N = temp.mul(lit).mul(ctx.lightsOn).mul(isShopS ? 0.12 : 0.22).mul(bands).mul(isShopS ? hrsS.tint.mul(hrsS.open) : seed.mul(0.5).add(0.75)).add(paneDay);
    if (isShopS) { // by day: what stands in the window catches the street's light, less the higher and deeper; over it the glass holds the roofs opposite and a strip of sky, each pane hung a little differently
      const w: N = positionWorld.x.add(positionWorld.z), hs: N = fract(sin(floor(w.div(5.3)).mul(12.99).add(3.1)).mul(4375.85)), roof: N = hs.mul(0.75).add(1.55).add(fract(seed.mul(17.3)).mul(0.35));
      const front: N = bands.mul(mix(float(0.085), float(0.022), smoothstep(0.5, 2.1, sy1))), glare: N = mix(vec3(0.012, 0.011, 0.01), vec3(...SKY_DAY).mul(0.17), smoothstep(roof, roof.add(0.05), sy1));
      pane = pane.add(front.add(glare).mul(dayLevel).mul(float(1).sub(ctx.lightsOn)));
      // a shut shop after dark: what the street lamps reach through the glass, the front of the display and the frame, the back lost in black
      pane = pane.add(bands.mul(mix(float(0.028), float(0.003), smoothstep(0.3, 1.7, sy1))).mul(vec3(0.86, 0.95, 1)).mul(ctx.lightsOn));
    }
    if (!isShopS) {
      const L = readLife(), blindY: N = fract(vc.b).mul(6), opaque: N = step(6.5, L.cover).mul(L.on), hangs: N = max(is(L.cover, 1), is(L.cover, 2)), full: N = max(is(L.cover, 5), is(L.cover, 6)).mul(0.8), side: N = is(L.cover, 3).mul(step(L.halfW.mul(0.6), abs(uv().x))), inBlind: N = mix(step(blindY, uv().y), max(max(step(blindY, uv().y).mul(hangs), full), max(side, opaque.mul(max(is(L.cover, 8), max(step(uv().y, L.H.mul(0.52)), step(blindY, 0.2)))))), L.on);
      const bk: N = fract(seed.mul(3.1));
      const blindC: N = mix(mix(mix(vec3(0.72, 0.66, 0.52), vec3(0.25, 0.34, 0.22), step(0.4, bk)), mix(vec3(0.8, 0.79, 0.74), vec3(0.42, 0.3, 0.19), step(0.85, bk)), step(0.65, bk)), mix(pick(FABRIC, L.color), vec3(0.3, 0.24, 0.16), is(L.cover, 8)), L.on);
      const blindE: N = blindC.mul(lit.mul(ctx.lightsOn).mul(temp).mul(0.1).add(vec3(0.035, 0.035, 0.035).mul(float(1).sub(ctx.lightsOn.mul(0.85)))));
      pane = mix(pane, blindE, inBlind); m.colorNode = mix(m.colorNode, mix(vec3(dot(blindC, vec3(0.3, 0.59, 0.11))), blindC, 0.55).mul(0.62), inBlind.mul(L.on)); // (lit by the street like the frame: by day a shade was as dark as the glass; muted, for no reflection lies over it here)
    }
    if (!isShopS) { const L = readLife(), hN: N = mix(floor(vc.b).div(20), L.H, L.on), sm: N = max(sashMask(uv().x, uv().y, L.halfW, hN, L.raise.mul(hN).mul(L.on), railOf(L)), bars(L, uv().x, uv().y, hN)), sc: N = mix(sashColour(seed), pick(SASHES, L.paint), L.on); m.colorNode = mix(m.colorNode, sc, sm); pane = pane.mul(float(1).sub(sm)); }
    m.emissiveNode = mix(pane, sky, F);
    return m;
  }
  if (def.kind === 'window' || def.kind === 'shop') {
    const room = def.room!;
    const wk = def.kind === 'window' ? readWork() : null, red: N = wk ? wk.red : vc.r.sub(step(3.5, vc.r).mul(4)), on: N = step(0.5, red), seed: N = red.sub(on.mul(0.5)).div(0.49), lit: N = (wk ? mix(on, wk.burns, wk.at) : on).mul(def.kind === 'shop' ? power : max(power, candle(seed))), L = def.kind === 'window' ? readLife() : null, halfW: N = L ? L.halfW : vc.g, blindY: N = fract(vc.b).mul(6), paneH: N = L ? mix(floor(vc.b).div(20), L.H.mul(float(1).sub(L.near)), L.on) : floor(vc.b).div(20), H: N = L ? L.H : paneH, lifeOn: N = L ? L.on : float(0);
    const cover8 = (v: number): N => (L ? is(L.cover, v).mul(L.on) : float(0));
    // tangent frame from the (horizontal) wall normal: t = up × n keeps (t, up, n) right-handed like the kit's (s, y, d)
    const n: N = normalize(vec3(T.normalWorldGeometry.x, 0, T.normalWorldGeometry.z)); // (the wall's, not the leaning pane's)
    const t: N = normalize(cross(vec3(0, 1, 0), n));
    const V: N = normalize(positionWorld.sub(cameraPosition));
    const vx: N = dot(V, t), vy: N = V.y, vz: N = min(dot(V, n), -1e-3); // into the room
    const px: N = uv().x, py: N = uv().y;
    const W: N = halfW.add(room.extraHalf);
    const sx: N = select(vx.greaterThan(0), float(1), float(-1)), sy: N = select(vy.greaterThan(0), float(1), float(-1));
    const tx: N = W.mul(sx).sub(px).div(select(abs(vx).lessThan(1e-4), sx.mul(1e-4), vx));
    const ty: N = select(vy.greaterThan(0), float(room.ceil).sub(py), float(room.floor).sub(py)).div(select(abs(vy).lessThan(1e-4), sy.mul(1e-4), vy));
    const tz: N = float(room.depth).div(vz.negate());
    const tHit: N = min(min(tx, ty), tz);
    const hx: N = px.add(vx.mul(tHit)), hy: N = py.add(vy.mul(tHit)), hz: N = vz.mul(tHit).negate(); // hz: depth into the room
    const isBack: N = step(tz, min(tx, ty)), isSide: N = step(tx, min(ty, tz)).mul(float(1).sub(isBack));
    const isFloor: N = float(1).sub(isBack).sub(isSide).mul(step(vy, 0)), isCeil: N = float(1).sub(isBack).sub(isSide).sub(isFloor);
    // palette from the seed: 1974 wallpapers and paint (cream, mint, dusty pink, tobacco, institutional green)
    const pal = (k: number): N => vec3(...([[0.62, 0.56, 0.42], [0.44, 0.52, 0.42], [0.6, 0.46, 0.42], [0.46, 0.36, 0.24], [0.36, 0.44, 0.36]][k] as [number, number, number]));
    const sIdx: N = floor(seed.mul(4.99));
    const wall0: N = mix(mix(pal(0), pal(1), step(0.5, sIdx).mul(step(sIdx, 1.5))), mix(pal(2), mix(pal(3), pal(4), step(3.5, sIdx)), step(2.5, sIdx)), step(1.5, sIdx));
    const paper: N = float(0.9).add(step(0.5, fract(hx.add(hz).mul(select(seed.greaterThan(0.5), float(6), float(0))))).mul(0.1));
    const wallC: N = wall0.mul(paper);
    const isShop = def.kind === 'shop';
    // furniture band low on the back wall and side walls (sofas, desks, filing cabinets); shop: shelving rows
    const band: N = isShop
      ? float(1).sub(step(0.5, fract(hy.mul(2.2))).mul(0.45).mul(step(hy, 2.4)))
      : float(1).sub(step(hy, float(0.95).add(hash(floor(hx.mul(1.3).add(hz))).mul(0.5))).mul(0.55));
    const floorC: N = vec3(0.16, 0.1, 0.06).mul(float(0.8).add(step(0.5, fract(hx.mul(4).add(hz.mul(4)))).mul(0.2)));
    const ceilC: N = vec3(0.7, 0.68, 0.62);
    // picture rail / ceiling line on the walls
    const rail: N = float(1).sub(step(room.ceil - 0.13, hy).mul(step(hy, room.ceil - 0.06)).mul(0.45).mul(float(1).sub(isCeil)));
    const albedoR: N = wallC.mul(isBack.add(isSide.mul(0.82))).mul(band).mul(rail).add(floorC.mul(isFloor)).add(ceilC.mul(isCeil));
    // light: a ceiling fixture mid-room, inverse-square-ish falloff; per window brightness and colour temperature:
    // most rooms incandescent (~2700 K), some fluorescent (~4000 K), a few lit only by a flickering TV
    const desk: N = wk ? wk.at.mul(float(1).sub(wk.tubes)) : float(0), dx: N = fract(seed.mul(17.9)).sub(0.5).mul(halfW); // (a desk lamp stands low, close to the glass, to one side)
    const lx: N = hx.sub(dx.mul(desk)), ly: N = hy.sub(mix(float(room.ceil - 0.25), float(0.4), desk)), lz: N = hz.sub(mix(float(room.depth * 0.45), float(0.5), desk));
    const d2: N = lx.mul(lx).add(ly.mul(ly)).add(lz.mul(lz));
    const kind: N = fract(seed.mul(37.13)), bright0: N = fract(seed.mul(91.7)).pow(2).mul(1.45).add(0.12), bright: N = wk ? mix(bright0, fract(seed.mul(91.7)).mul(0.45).add(mix(float(0.6), float(0.45), wk.tubes)), wk.at) : bright0; // one bulb in the back room, or every lamp on: most windows are dim, a few bright
    const incand: N = K3(def.litEmissive ?? [1, 0.7, 0.4]);
    const fluor: N = vec3(0.86, 0.93, 1.0); // cool-white tubes, not blue: the prow shop read as a cold glowing pillar
    const tvFl: N = sin(T.time.mul(11).add(seed.mul(50))).mul(sin(T.time.mul(2.7).add(seed.mul(9)))).mul(0.4).add(0.6);
    const tv: N = vec3(0.35, 0.5, 1.0).mul(tvFl).mul(0.9);
    const isTV: N = wk ? step(0.86, kind).mul(float(1).sub(wk.at)) : float(0), isFl: N = wk ? mix(step(0.64, kind).mul(float(1).sub(isTV)), wk.tubes, wk.at) : step(0.5, kind);
    const warm: N = mix(vec3(1, 0.5, 0.16), mix(mix(incand, fluor, isFl), tv, isTV).mul(bright), step(0.2, power)); // (without power what still burns is a candle)
    // by day the room lights read weak against the street (and most are off): scale with the lights wave
    const Ein: N = warm.mul(float(isShop ? 1.2 : 1.3).div(d2.mul(0.35).add(1))).mul(lit).mul(mix(dayLevel.mul(0.04), float(1), ctx.lightsOn)); // by day a lit room barely shows from the street
    const Eamb: N = vec3(0.05, 0.052, 0.058).mul(float(1).sub(ctx.lightsOn.mul(0.95))).mul(dayLevel); // daylight through the window, gone at night
    let interior: N = albedoR.mul(Ein.add(Eamb));
    if (isShop) {
      // street-level shops: interiors' shared shop room (src/interiors/windowRooms.ts shopRoomNode): stocked shelving,
      // a counter, lamp strip, by shop kind; a shop that's shut keeps its window lights at 30% (1974 stores left the display lit after closing: the night street read the goods, not black glass)
      // (vertex blue: fraction 0.5 + kindId / 64, integer part the glass top in 5 cm steps); we add grime and Fresnel
      interior = shopRoomNode({ px, py, view: normalize(vec3(vx, vy, vz.negate())), halfW, seed, kind: fract(vc.b).sub(0.5).mul(64).max(0), sill: float(0), top: max(floor(vc.b).div(20), float(1.2)), lit: lit.mul(0.7).add(power.mul(0.3)).mul(mix(dayLevel.mul(0.7), float(1), ctx.lightsOn)), daylight: float(1).sub(ctx.lightsOn).mul(dayLevel), glass: float(0) });
      // after dark a lit shop reads brighter than the road under a lamp (oversight: 1.5 to 2x): the goods and walls come up, the tubes stay
      const lum: N = dot(interior, vec3(0.3, 0.59, 0.11)); interior = interior.mul(mix(float(1), mix(float(1.6), float(1), smoothstep(0.7, 2.2, lum)), ctx.lightsOn));
      const kd: N = floor(fract(vc.b).sub(0.5).mul(64).add(0.5)), late: N = max(max(step(abs(kd.sub(1)), 0.5), step(abs(kd.sub(4)), 0.5)), max(step(abs(kd.sub(7)), 1.5), step(abs(kd.sub(12)), 0.5))), hrs = shopHours(T, seed, late, ctx.minutes ?? uniform(1230));
      interior = interior.mul(mix(vec3(1, 1, 1), hrs.tint.mul(hrs.open), ctx.lightsOn));
      const M = mirror(py.add(0.55), floor(seed.mul(500)).mul(2).add(step(0, px))); interior = mix(interior, M.rgb, M.amount);
    }
    if (!isShop) {
      // a table lamp's shade against the back wall in some lit rooms (bright, warm)
      const lampX: N = fract(seed.mul(17.3)).sub(0.5).mul(1.6);
      const shadeD: N = vec2(hx.sub(lampX), hy.sub(0.35).mul(1.5)).length();
      const shade: N = smoothstep(0.26, 0.2, shadeD).mul(isBack).mul(lit).mul(step(0.45, fract(seed.mul(5.9))));
      interior = mix(interior, incand.mul(1.8), shade);
      // now and then someone in the room: a silhouette on a plane mid-room, against the lit back wall
      if (wk) { // the lamp's own shade, 30 cm behind the glass
        const tL: N = float(0.3).div(vz.negate()), ex: N = px.add(vx.mul(tL)).sub(dx), ey: N = py.add(vy.mul(tL)).sub(0.3), shade: N = step(abs(ex), float(0.19).sub(ey.mul(0.55))).mul(step(0, ey)).mul(step(ey, 0.17));
        interior = mix(interior, incand.mul(0.85), shade.mul(desk).mul(lit).mul(ctx.lightsOn));
      }
      const zP: N = float(room.depth * 0.55), tP: N = zP.div(vz.negate());
      const fx: N = fract(seed.mul(23.9)).sub(0.5).mul(1.4), sxp: N = px.add(vx.mul(tP)).sub(fx), syp: N = py.add(vy.mul(tP)).sub(room.floor);
      const body: N = step(abs(sxp), float(0.2).sub(step(1.2, syp).mul(0.05))).mul(step(syp, 1.48));
      const head: N = step(vec2(sxp, syp.sub(1.62)).length(), 0.12);
      const fig: N = max(body, head).mul(lit).mul(step(fract(seed.mul(3.3)), 0.16)).mul(step(tP, tHit));
      interior = mix(interior, interior.mul(0.07), fig);
    }
    // blinds (pane plane): holland blinds in four period colours (cream, faded green, white, tobacco), or venetian slats;
    // some hang crooked; backlit when the room is lit
    const bk: N = fract(seed.mul(3.1));
    const blindBase: N = mix(mix(vec3(0.72, 0.66, 0.52), vec3(0.25, 0.34, 0.22), step(0.4, bk)), mix(vec3(0.8, 0.79, 0.74), vec3(0.42, 0.3, 0.19), step(0.85, bk)), step(0.65, bk));
    const blindOwn: N = L ? mix(blindBase, pick(FABRIC, L.color), lifeOn) : blindBase, slats: N = mix(step(0.6, seed), cover8(2), lifeOn), blindC: N = blindOwn.mul(select(slats.greaterThan(0.5), float(0.85).add(step(0.5, fract(py.mul(20))).mul(0.15)), float(1)));
    const litW: N = lit.mul(mix(dayLevel.mul(0.2), float(1), ctx.lightsOn)); // drawn shades and curtains: a lamp behind them hardly shows at noon
    const blindE: N = blindC.mul(litW.mul(warm).mul(0.36));
    const crook: N = px.div(max(halfW, 0.2)).mul(fract(seed.mul(11.3)).sub(0.5).mul(0.16)).mul(step(0.7, fract(seed.mul(4.7))));
    // three kinds of window in one wall, as the photographs have them: bare ones, near black by day; ones with a shade or curtain close behind the glass;
    // and, pane by pane, a few that flash the sky (below). What hangs behind the glass is lit by the scene itself (it goes into the color), so street shade and sun fall on it
    const clad: N = step(0.56, fract(seed.mul(131.7))), inBlind: N = step(blindY.add(crook), py).mul(mix(clad, max(cover8(1), cover8(2)), lifeOn)), behind: N = mix(float(0.4), float(0.85), fract(seed.mul(61.7)));
    // curtains (a plane 8 cm in): none, side drapes, a cafe curtain across the lower pane, sheer nets, or newspaper
    // taped over the glass (the SRO and the vacant floor); five fabric colours with sine folds; lined fabric glows when lit
    const cx: N = px.add(vx.mul(float(0.08).div(vz.negate()))), ck0: N = fract(seed.mul(7.3)), ck: N = ck0.mul(0.75).add(0.25).mul(step(paneH, 2.7)); // (three windows in ten bare, and the big arches of a lobby)
    const fab: N = fract(seed.mul(13.7));
    const curtBase: N = mix(mix(mix(vec3(0.42, 0.12, 0.08), vec3(0.5, 0.4, 0.18), step(0.2, fab)), mix(vec3(0.22, 0.3, 0.38), vec3(0.55, 0.5, 0.42), step(0.6, fab)), step(0.4, fab)), vec3(0.3, 0.42, 0.22), step(0.85, fab));
    const curtC: N = (L ? mix(curtBase, pick(FABRIC, L.color), lifeOn) : curtBase).mul(sin(cx.mul(38)).mul(0.18).add(0.82));
    const curtE: N = curtC.mul(litW.mul(warm).mul(0.45));
    const side: N = step(halfW.mul(mix(float(0.62), fract(seed.mul(29.3)).mul(0.45).add(0.3), lifeOn)), abs(cx)).mul(mix(step(0.45, ck).mul(step(ck, 0.65)), cover8(3), lifeOn));
    const cafe: N = step(py, 0.72).mul(mix(step(0.65, ck).mul(step(ck, 0.78)), cover8(4), lifeOn));
    const inCurt: N = max(side, cafe).mul(max(clad, lifeOn));
    const net: N = mix(step(0.78, ck).mul(step(ck, 0.9)).mul(clad), cover8(5), lifeOn);
    const netC: N = vec3(0.78, 0.77, 0.72).mul(sin(cx.mul(90)).mul(0.06).add(0.94)).mul(litW.mul(warm).mul(0.35));
    const newsp: N = mix(step(0.985, ck), cover8(6), lifeOn);
    const paperC: N = vec3(0.55, 0.53, 0.48).mul(step(0.5, fract(py.mul(9).add(step(0.5, fract(px.mul(2.2))).mul(0.5)))).mul(0.18).add(0.72)).mul(litW.mul(warm).mul(0.25));
    const cover: N = max(max(net.mul(0.7), inCurt), max(newsp, inBlind)), coverC: N = mix(mix(mix(vec3(0.6, 0.59, 0.55), curtC, inCurt), vec3(0.5, 0.48, 0.42), newsp), blindC, inBlind).mul(behind);
    if (!isShop) interior = mix(mix(mix(mix(interior.mul(mix(mix(float(0.09), fract(seed.mul(47.3)).pow(2).mul(0.3).add(0.02), lifeOn), float(1), ctx.lightsOn)), netC, net.mul(0.7)), curtE, inCurt), paperC, newsp), blindE, inBlind);
    // Fresnel reflection: sky above the horizon (dusk violet → night blue with the lights wave), dark street below
    const cosT: N = clamp(vz.negate(), 0, 1);
    const F: N = float(0.04).add(float(0.96).mul(pow(float(1).sub(cosT), 5)));
    const sky: N = mix(vec3(...SKY_DAY).mul(dayLevel), vec3(...SKY_NIGHT), ctx.lightsOn);
    const street: N = vec3(0.02, 0.018, 0.016).add(ctx.lightsOn.mul(0.03));
    let refl: N = mix(street, sky, smoothstep(-0.05, 0.25, vy.negate()));
    if (!isShop) {
      // what a window across a 1974 street shows: the houses opposite and, above their roofs, a sky far brighter than any room behind it. Old sashes
      // never hang true: each tips a little its own way, so one catches sky and the next brick
      const pane: N = floor(seed.mul(997)).mul(2).add(step(H.mul(0.52), py)).add(L ? L.on.mul(max(is(L.form, 1), max(is(L.form, 2), is(L.form, 4)))).mul(floor(px.add(halfW).div(0.44)).mul(13).add(floor(py.div(0.46)).mul(31))) : float(0)), M = mirror(positionWorld.y.sub(8), pane);
      // by day one pane in five leans the way that shows it the open sky, sharp-edged against the roofs opposite; the others hold dark house fronts and street
      const lot: N = hash(pane.mul(3).add(21)), flash: N = PN ? M.open.mul(mix(float(0.05), float(1), smoothstep(0.68, 0.74, lot))) : step(lot, 0.2).mul(M.open), day: N = float(1).sub(ctx.lightsOn);
      refl = mix(PN ? mix(M.low.mul(mix(float(0.28), float(1.3), smoothstep(0.78, 0.84, hash(pane.mul(3).add(22))))), M.sky.mul(lot.mul(3).add(1.2)), flash) : mix(M.low.mul(0.38).add(M.sky.mul(M.open).mul(0.1)), M.sky.mul(4.4), flash), refl, ctx.lightsOn);
      m.aoNode = mix(float(1), max(flash, cover), day); // (the scene's own sky reflection only where the pane shows sky; a dark pane was lifted to gray by it)
      // the pane itself leans, up to a degree and a half, and old drawn glass bellies: sun and sky in it (the scene's own reflections) land differently in each
      const tl = (k: number): N => hash(pane.mul(3).add(k)).sub(0.5).mul(0.05), bel: N = sin(py.mul(3.1).add(pane)).mul(0.006);
      m.normalNode = normalize(T.cameraViewMatrix.mul(T.vec4(n.add(t.mul(tl(11).add(px.mul(0.012)))).add(vec3(0, 1, 0).mul(tl(12).add(bel))), 0)).xyz);
    }
    if (ctx.streetMirror && !isShop) { // each sash hangs its own way, up to two degrees, and old glass bellies; the scene's own sky goes down by the same share, or it would be in the pane twice
      const hung: N = floor(seed.mul(997)).mul(2).add(step(H.mul(0.52), py)), k = (q: number): N => hash(hung.mul(3).add(q)).sub(0.5), nW: N = normalize(n.add(t.mul(k(11).mul(0.075).add(px.mul(0.014)))).add(vec3(0, 1, 0).mul(k(12).mul(0.075).add(sin(py.mul(3.1).add(hung)).mul(0.008)))));
      const real: N = ctx.streetMirror(T.reflect(V, nW), positionWorld, float(0.5)); refl = mix(refl, real.rgb, real.a); m.aoNode = (m.aoNode ? (m.aoNode as N) : float(1)).mul(float(1).sub(real.a.mul(0.9)));
    }
    // 1974 window grime: a grey film, heavier toward the bottom of the pane
    const dirt: N = float(0.12).add(smoothstep(0.6, 0, py).mul(0.12));
    m.colorNode = isShop ? vec3(0.02, 0.02, 0.02) : mix(vec3(0.012, 0.013, 0.012), coverC, cover);
    m.roughnessNode = K(def.roughness ?? 0.08);
    m.metalnessNode = float(0);
    // cavity: the pane darkens toward the sash (occlusion in the reveal, reads without sun)
    const cav: N = smoothstep(0, 0.14, min(halfW.sub(abs(px)), py)).mul(0.45).add(0.55);
    // shops: shopRoomNode already carries the glass reflection (the street mirrored, fresnel-weighted): no second layer,
    // and a lighter dirt film so it reads (oversight: the day reflection was missing on the shop glass)
    const glassOut: N = isShop ? interior : mix(interior, refl, F.mul(2).div(F.add(1))); // two faces of glass: 8% head-on
    m.emissiveNode = mix(glassOut, vec3(0.03, 0.03, 0.028).mul(Eamb.x.mul(10).add(lit.mul(0.6))), dirt.mul(isShop ? float(0.5) : mix(float(0.4), float(1), ctx.lightsOn))).mul(isShop ? cav.mul(0.5).add(0.5) : cav);
    if (!isShop) {
      // painted over: a washroom, a stockroom, a floor nobody rents; the lower sash more often than both. House paint on glass, brushed, in the wall's own light
      const pk: N = fract(seed.mul(83.1)), over0: N = step(pk, 0.05).mul(max(step(py, paneH.mul(0.52)), step(pk, 0.015))).mul(step(0.01, paneH)), edge: N = sin(px.mul(17).add(seed.mul(90))).mul(0.012), board: N = cover8(8), over: N = mix(over0, max(board, cover8(7).mul(max(step(py, H.mul(0.52).add(edge)), step(blindY, 0.2)))), lifeOn);
      const plank: N = floor(py.add(px.mul(fract(seed.mul(7.9)).sub(0.5)).mul(0.12)).div(0.24)), wood: N = mix(vec3(0.27, 0.215, 0.145), vec3(0.17, 0.155, 0.135), hash(plank.add(floor(seed.mul(997))))).mul(smoothstep(0, 0.05, fract(py.add(px.mul(fract(seed.mul(7.9)).sub(0.5)).mul(0.12)).div(0.24))).mul(0.6).add(0.4)); // planks nailed across, no two of a color, not quite level
      const coat: N = mix(mix(mix(vec3(0.36, 0.35, 0.3), vec3(0.16, 0.21, 0.17), step(0.35, fract(pk.mul(191)))), vec3(0.2, 0.2, 0.2), step(0.7, fract(pk.mul(191)))), L ? mix(pick(COAT, L.color), wood, board) : vec3(0, 0, 0), lifeOn).mul(sin(px.mul(41).add(sin(py.mul(3)).mul(2))).mul(0.03).add(0.97));
      if (m.aoNode) m.aoNode = max(m.aoNode, over);
      m.colorNode = mix(m.colorNode, coat, over); m.roughnessNode = mix(m.roughnessNode, float(0.55), over); m.emissiveNode = mix(m.emissiveNode, coat.mul(ctx.lampAt ? ctx.lampAt(normalWorld) : float(0)).add(refl.mul(F).mul(ctx.lightsOn)), over);
      const lift: N = L ? mix(sashLift(seed, paneH), L.raise.mul(H), lifeOn) : sashLift(seed, paneH), rail: N = L ? railOf(L) : float(0.52), unboarded: N = float(1).sub(board);
      // under a raised sash there is no glass: the dark of the room, no sky in it, and what hangs there hangs in the open air
      if (L) { const air: N = step(py, lift).mul(lifeOn).mul(float(1).sub(over)); m.roughnessNode = mix(m.roughnessNode, float(1), air); m.emissiveNode = mix(m.emissiveNode, interior.mul(cav), air); if (m.aoNode) m.aoNode = mix(m.aoNode, max(cover, float(0.25)), air); }
      const sash: N = max(sashMask(px, py, halfW, paneH, lift, rail), L ? bars(L, px, py, H) : float(0)).mul(unboarded), sc: N = L ? mix(sashColour(seed), pick(SASHES, L.paint), lifeOn) : sashColour(seed);
      if (m.aoNode) m.aoNode = max(m.aoNode, sash);
      m.colorNode = mix(m.colorNode, sc, sash); m.roughnessNode = mix(m.roughnessNode, float(0.6), sash);
      m.emissiveNode = mix(m.emissiveNode.mul(mix(float(1), sashShade(py, paneH), step(0.4, rail))), sc.mul(ctx.lampAt ? ctx.lampAt(normalWorld) : float(0)), sash);
      // the window stands 20 cm back in the wall: head and jamb throw a hard shadow on frame, shade and paint (casters of the reveals reach 30 m only)
      if (ctx.sunDir) {
        const S: N = ctx.sunDir, sn: N = max(dot(S, n), 0.04), sx2: N = px.add(dot(S, t).mul(0.2).div(sn)), sy2: N = py.add(S.y.mul(0.2).div(sn)), soft: N = fwidthSafe(T, px).add(0.004);
        const open2: N = smoothstep(soft, soft.negate(), abs(sx2).sub(halfW.add(0.01))).mul(smoothstep(soft, soft.negate(), sy2.sub(paneH))), has: N = step(0.01, paneH).mul(step(0.02, dot(S, n)));
        m.colorNode = m.colorNode.mul(mix(float(1), mix(float(0.34), float(1), open2), has)); }
      // and in the shade the recess is a dark place too: least light under the head and at the jambs, on frame, blind and paint alike
      const deep: N = mix(float(1), mix(float(0.26), float(1), smoothstep(-0.03, 0.7, paneH.sub(py))).mul(mix(float(0.5), float(1), smoothstep(0, 0.24, halfW.sub(abs(px))))), step(0.01, paneH));
      m.colorNode = m.colorNode.mul(deep); m.emissiveNode = m.emissiveNode.mul(mix(mix(float(1), deep, 0.6), float(1), ctx.lightsOn));
    }
    return m;
  }

  if (def.kind === 'decal' && maps) {
    // painted or pasted decals on a wall (tags, posters, enamel signs): alpha-blended over the surface, vertex colour =
    // grime; a little of the stair bulbs' warm light after dusk so they don't go black against the glowing tile
    const t: N = texture(maps.albedo, uv());
    const dm = new THREE.MeshStandardNodeMaterial({ transparent: true, depthWrite: false, side: THREE.FrontSide });
    dm.polygonOffset = true; dm.polygonOffsetFactor = -2; dm.polygonOffsetUnits = -2;
    dm.colorNode = t.rgb.mul(vc); dm.opacityNode = t.a; dm.roughnessNode = K(def.roughness ?? 0.5); dm.metalnessNode = float(0);
    dm.emissiveNode = t.rgb.mul(vc).mul(vec3(1.0, 0.74, 0.45)).mul(mix(float(0.03), float(0.2), ctx.lightsOn)).add(t.rgb.mul(ctx.lampE));
    return dm;
  }
  if (def.kind === 'rail') {
    // steel pipe handrail: the top polished bright by hands, the underside dull and dark
    const rm = new THREE.MeshStandardNodeMaterial({ side });
    const top: N = smoothstep(0.1, 0.75, normalWorld.y);
    rm.colorNode = vc.mul(mix(float(0.55), float(1.25), top)); rm.metalnessNode = K(def.metalness ?? 0.9); rm.roughnessNode = mix(float(0.6), float(0.16), top);
    rm.emissiveNode = vc.mul(vec3(1.0, 0.74, 0.45)).mul(top.mul(0.5).add(0.2)).mul(mix(float(0.02), float(0.15), ctx.lightsOn)).add(vc.mul(ctx.lampE));
    return rm;
  }
  if (def.kind === 'halo') {
    // a caged bulb's glow on the tile round it: additive, inverse-square-ish, after dusk (faint by day)
    const hm = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }); additiveLight(hm);
    hm.polygonOffset = true; hm.polygonOffsetFactor = -3; hm.polygonOffsetUnits = -3;
    const q: N = uv().length();
    const g: N = float(1).div(q.div(0.07).pow(2).add(1)).sub(0.02).max(0).mul(smoothstep(0.45, 0.3, q));
    hm.colorNode = K3(def.color ?? [1, 0.74, 0.45]).mul(g).mul(vc.r).mul(mix(float(0.05), float(0.6), ctx.lightsOn)).mul(power);
    return hm;
  }
  if (def.kind === 'lettering' && maps) {
    if (/wallads/.test(def.png ?? '')) { // paint and paper on a wall (wallArt.ts): uv is the wall's own meters, vertex red and green the place on the sheet, blue 0 for paint, 1 and more for a poster
      const pm = new THREE.MeshStandardNodeMaterial({ transparent: true, depthWrite: false, side: THREE.FrontSide }); pm.polygonOffset = true; pm.polygonOffsetFactor = -2; pm.polygonOffsetUnits = -2;
      const a: N = texture(maps.albedo, vc.xy), paint: N = step(vc.z, 0.5), q: N = uv().div(vec2(0.215, 0.0725)), row: N = floor(q.y), bx: N = q.x.add(row.mul(0.5)), cy: N = fract(q.y).sub(0.5), cx: N = fract(bx).sub(0.5);
      // the sooty brick's own courses under the paint: joints that lost it, a tone for every brick, the edges' relief; gone where a course is under two pixels
      const near: N = smoothstep(0.55, 0.2, fwidthSafe(T, q.y)).mul(paint), joint: N = max(smoothstep(0.38, 0.46, abs(cy)), smoothstep(0.455, 0.485, abs(cx))).mul(near), tone: N = fract(sin(row.mul(12.99).add(floor(bx).mul(78.23))).mul(4375.85));
      const lost: N = step(0.93, tone).mul(near).mul(0.6);
      pm.colorNode = a.rgb.mul(mix(float(1), tone.mul(0.22).add(0.89), near)).mul(joint.mul(-0.5).add(1)); pm.opacityNode = a.a.mul(joint.mul(-0.45).add(1)).mul(lost.mul(-1).add(1));
      pm.normalNode = T.transformNormalToView(normalize(T.normalLocal.add(vec3(0, T.sign(cy).mul(joint).mul(0.45), 0)))); pm.metalnessNode = float(0); pm.roughnessNode = float(0.9); pm.emissiveNode = pm.colorNode.mul(ctx.lampE); return pm;
    }
    const t: N = texture(maps.albedo, uv());
    const lm = new THREE.MeshStandardNodeMaterial({ transparent: true, depthWrite: false, side: THREE.FrontSide });
    lm.polygonOffset = true; lm.polygonOffsetFactor = -2; lm.polygonOffsetUnits = -2;
    lm.colorNode = t.rgb; lm.opacityNode = t.a; lm.roughnessNode = K(def.roughness ?? 0.35); lm.metalnessNode = K(def.metalness ?? 0.6);
    // gold leaf reads on dark glass: lamp light + a lift from the shop light behind at night + a little sky glint by day
    const matte = /signs2|wallads|story/.test(def.png ?? ''); // painted signs, not leaf (the wall ads shone like gold when they moved to their own atlas)
    lm.emissiveNode = matte ? t.rgb.mul(ctx.lampE) : t.rgb.mul(ctx.lampE).add(t.rgb.mul(ctx.lightsOn.mul(0.35).add(dayLevel.mul(0.06))).mul(power));
    if (matte) { lm.metalnessNode = float(0); lm.roughnessNode = float(0.9); }
    if (/story/.test(def.png ?? '')) { // bulbs, tubes and lit faces are the bright parts of the picture: they shine where the sign is wired (vertex red over 2; green: how bright a texel must be; blue: how strongly)
      const hot: N = smoothstep(vc.g, vc.g.add(0.14), max(t.r, max(t.g, t.b))).add(0.07).mul(step(2, vc.r)).mul(vc.b); // (0.07: the panel in its own lamps' light)
      lm.roughnessNode = K(def.roughness ?? 0.6); lm.emissiveNode = t.rgb.mul(ctx.lampE).add(t.rgb.mul(hot).mul(ctx.lightsOn.add(dayLevel.mul(0.05))).mul(power));
    }
    return lm;
  }

  if (def.kind === 'globe') {
    // a frosted lamp globe: the glass colour in the vertex colour, lit steadily after dusk (a locator lamp). Engine's
    // instancing multiplies a per-instance `flash` (the alarm box during a call) into the glow; 1 when absent
    const g = new THREE.MeshStandardNodeMaterial({ side });
    const flash: N = ctx.flash ?? float(1);
    g.colorNode = vc.mul(0.6); g.metalnessNode = float(0);
    g.roughnessNode = mix(K(def.roughness ?? 0.15), float(0.9), step(normalWorld.y, -0.7)); // a lit panel facing down (a marquee's underside) is dusty painted metal: as glass it mirrored a white glare at noon
    // sign bulbs that chase: uv.y over 1000 marks a bulb, uv.x is its place in the row; every fourth is bright and the wave steps along
    // (the rest of the globes keep uv in metres, far below the mark, and burn steadily)
    const step4: N = fract(floor(uv().x.add(0.5)).mul(0.25).sub(floor(T.time.mul(5)).mul(0.25))), chase: N = mix(float(1), mix(float(0.5), float(1.35), step(0.7, step4)), step(1000, uv().y).mul(step(uv().y, 2000)));
    // uv.y over 2000 marks a neon tube: switched off by day it is grey glass, whatever colour its gas burns
    const tube: N = step(2000, uv().y).mul(step(uv().y, 7000)); g.colorNode = mix(vc.mul(0.6), vec3(0.3, 0.3, 0.29), tube);
    // the giant signs (all of them tubes or bulbs by day): 3000 goes dark five seconds in every forty and comes back with a flicker; 4000 is a panel
    // of 56 by 40 bulbs (uv in bulbs) showing a sunset that rolls slowly upward; 5000 is one of two drawings lit by turns (uv.x 0 or 1), a tremble
    const hi: N = uv().y, rng = (m: number): N => step(m, hi).mul(float(1).sub(step(m + 1000, hi))), cyc: N = fract(T.time.div(40)).mul(40);
    const black: N = step(cyc, 35).mul(mix(float(1), step(0.45, fract(sin(floor(T.time.mul(13))).mul(437.5))), step(cyc, 1.1)));
    const beat: N = step(0.5, fract(T.time.mul(4.5))).mul(step(fract(T.time.div(7)), 0.7)), shake: N = mix(float(1).sub(beat), beat, uv().x.clamp(0, 1));
    const bu: N = vec2(uv().x, hi.sub(4000)), cell: N = floor(bu).add(0.5), h01: N = fract(cell.y.div(40).sub(T.time.mul(0.045))), sunD: N = vec2(cell.x.div(56).sub(0.5).mul(1.4), h01.sub(0.5)).length();
    const sky: N = mix(vec3(1.3, 0.42, 0.08), vec3(0.28, 0.06, 0.42), smoothstep(0.36, 0.9, h01)), sea: N = mix(vec3(0.05, 0.05, 0.3), vec3(0.9, 0.25, 0.06), step(0.5, fract(h01.mul(10))).mul(smoothstep(0.35, 0.05, abs(cell.x.div(56).sub(0.5)))));
    const pic: N = mix(mix(sea, sky, step(0.36, h01)), vec3(1.5, 1.05, 0.25), step(sunD, 0.2).mul(step(0.36, h01))).mul(step(h01, 0.95)).mul(mix(float(0.12), float(1.35), smoothstep(0.48, 0.34, fract(bu).sub(0.5).length())));
    const giant: N = mix(mix(float(1), black, rng(3000)), shake.mul(0.94).add(0.06), rng(5000));
    // 6000: a tube whose transformer is going, out a third of every 3.7 s (on the wave of interiors' red wash in Teddy's room); 7000: the painted letter behind it, which keeps its paint by day
    const fail: N = mix(float(1), mix(float(0.1), float(1), smoothstep(-0.55, -0.45, sin(T.time.mul(1.7)))), step(6000, hi).mul(step(hi, 8000)));
    // 8000: the Met Life tower's lantern, which flashes the quarters and the hours
    const beacon: N = ctx.tower ? mix(float(1), ctx.tower, step(8000, hi).mul(step(hi, 9000))) : float(1);
    // 9000: a light box, milk plastic with tubes behind it: pale by day, soft by night
    // it burns from an hour before sunset; its plastic is one color by day whatever the tubes do behind it, dirt lies thin along the lower edge (uv.x: 0 there, 1 on top)
    // 10000 and up: a big store's show window, lit all day long at its night strength
    // 11000 and up: a thing in a built room behind glass, uv.x the share of the daylight that reaches it (kit.ts `day`, exteriors 6)
    const inside: N = step(11000, hi), show: N = step(10000, hi).sub(inside), boxed: N = step(9000, hi).sub(show).sub(inside), hue: N = vc.div(max(vc.r, max(vc.g, vc.b)).max(0.001)), dust: N = float(1).sub(smoothstep(0.14, 0, uv().x).mul(0.3)), mB: N = ctx.minutes ?? uniform(1230), early: N = max(max(step(1165, mB), step(mB, 360)), step(0.35, wetU.wet as N)) /* (and all day in the rain) */.mul(boxed).mul(float(1).sub(ctx.lightsOn));
    g.colorNode = mix(g.colorNode as N, hue.mul(0.74).mul(dust), boxed).mul(mix(float(1), uv().x.clamp(0, 1), inside)); g.roughnessNode = mix(g.roughnessNode as N, float(0.45), boxed);
    g.emissiveNode = mix(vc, pic, rng(4000)).mul(mix(mix(float(0.04), float(0), tube), float(0.75), max(ctx.lightsOn, show.mul(0.8)))).mul(flash).mul(chase).mul(giant).mul(fail).mul(beacon).mul(mix(float(1), dust.mul(1.12), boxed)).add(vc.mul(dust).mul(early).mul(dayLevel).mul(0.32)).mul(power); // kept under ~1 so the night iris and bloom keep the glass colour (green read white at 1.6)
    return g;
  }
  if (def.kind === 'nosing') {
    // steel stair nosing: bright and polished in the middle where feet land, dull and dark toward the walls, a faint
    // glow from the well's bulbs (the steps' edge lines must read at 23:00)
    const nm = new THREE.MeshStandardNodeMaterial({ side });
    const xw: N = abs(uv().x); // box uv = kit-local s on the top and front faces: across the stair, 0 mid-flight (wells are baked in world space)
    const pol: N = smoothstep(0.85, 0.2, xw);
    // dull steel, brighter where polished. (The metalness and roughness lines had been swallowed by this comment since
    // the nosing landed: the strips rendered as matte dielectric and never caught the bulbs.)
    nm.colorNode = vc.mul(pol.mul(0.35).add(0.55));
    nm.metalnessNode = K(def.metalness ?? 0.85); nm.roughnessNode = mix(float(0.5), float(0.18), pol);
    nm.emissiveNode = vc.mul(vec3(1.0, 0.74, 0.45)).mul(pol.mul(0.6).add(0.4)).mul(mix(float(0.006), float(0.045), ctx.lightsOn)).add(vc.mul(ctx.lampE)); // a faint catch of the bulbs, not an emitter (Low read them as LED strips)
    return nm;
  }
  if (def.kind === 'bag') {
    // polyethylene refuse bags: not black but very dark green/grey with a gloss; crinkle as roughness and tone folds
    // (cheap: value noise on the world position), a little dust low down
    const bm = new THREE.MeshStandardNodeMaterial({ side });
    const p: N = positionWorld.mul(vec3(9, 6, 9));
    const crk: N = sin(p.x.add(sin(p.y.mul(1.3).add(p.z)).mul(2.2))).mul(sin(p.z.mul(1.1).sub(p.y.mul(0.7)))).mul(0.5).add(0.5);
    const dust: N = float(1).sub(crk).mul(0.12); // dull, scuffed folds
    const alb: N = mix(vc.mul(crk.mul(0.35).add(0.8)), vec3(0.16, 0.15, 0.13), dust);
    bm.colorNode = alb; bm.roughnessNode = mix(float(0.18), float(0.5), crk).add(dust); bm.metalnessNode = float(0);
    bm.emissiveNode = alb.mul(ctx.lampE);
    // the skin crumples between what pushes from inside: ridges at a hand's width and a finger's
    const s1: N = sin(p.yzx.mul(2.1).add(sin(p.zxy.mul(1.7)).mul(2.4))), s2: N = sin(p.zxy.mul(5.3).add(sin(p.yzx.mul(3.9)).mul(2.1)));
    bm.normalNode = normalize(T.normalView.add(T.cameraViewMatrix.transformDirection(s1.mul(0.3).add(s2.mul(0.2)).add(vec3(0.0001, 0, 0))).mul(s1.length().mul(0.3).add(s2.length().mul(0.12)))));
    return bm;
  }
  if (def.kind === 'pavespill') {
    // a lit shop window's light thrown on the pavement (additive, after dusk; no shadowed light): uv = (s from the bay
    // centre, metres out from the glass); vertex colour r = strength, g = half width of the glass, b = cool (fluorescent) mix.
    // The pool widens and fades out from the glass, with a soft dark band for the bulkhead's shadow right at the foot
    const sp = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }); additiveLight(sp);
    sp.polygonOffset = true; sp.polygonOffsetFactor = -4; sp.polygonOffsetUnits = -4;
    const u: N = abs(uv().x), dz: N = uv().y.max(0);
    // one pool per window: as wide as the glass at the foot, spreading and softening with distance (the lamps hang inside, above the
    // glass), the bulkhead's shadow at the foot, the centre mullion's (wide bays only) widening until it washes out
    const kindG: N = floor(vc.g.div(10)), g: N = vc.g.sub(kindG.mul(10)), hrsP = shopHours(T, vc.r.sub(0.7).mul(2), step(1, kindG), ctx.minutes ?? uniform(1230)), own: N = mix(hrsP.tint.mul(hrsP.open), vec3(1, 1, 1), step(2, kindG)), pen: N = dz.mul(0.28).add(0.12);
    const across: N = smoothstep(g.add(dz.mul(0.3)).add(pen), g.add(dz.mul(0.3)).sub(pen), u); // zero by g + 2.1, inside the quad's g + 2.2
    const mull: N = float(1).sub(smoothstep(dz.mul(0.09).add(0.1), 0.0, u).mul(step(1.2, g)).mul(smoothstep(2.6, 0.2, dz)).mul(0.55));
    const along: N = float(1).div(dz.div(1.3).pow(2).add(1)).mul(smoothstep(3.35, 1.0, dz)).mul(smoothstep(0.02, 0.5, dz));
    const col: N = mix(vec3(1.0, 0.68, 0.38), vec3(0.85, 0.92, 1.0), vc.b);
    const scale: N = uniform(1); sp.userData.poolScale = scale; // (baked lighting turns this down when its shop light lands; per bay it is vertex red)
    sp.colorNode = col.mul(own).mul(across.mul(along).mul(mull)).mul(vc.r).mul(ctx.lightsOn.mul(0.2)).mul(power).mul((wetU.wet as N).mul(-0.48).add(1)) /* soaked flags return half (weather) */.mul(scale).mul(mix(float(1), float(0.25), bakedWeight())); // (the bake throws the windows' light itself; a quarter stays for the crisp foot of it)
    return sp;
  }
  if (def.kind === 'spill') {
    // window-light spill on the wall round a lit window: an additive warm glow, uv = (s, y) from the window centre in
    // units of its half size (vertex colour g, b), brightest at the reveal and gone ~0.7 m out; only after dusk
    const sp = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }); additiveLight(sp);
    sp.polygonOffset = true; sp.polygonOffsetFactor = -2; sp.polygonOffsetUnits = -2;
    const q: N = vec2(abs(uv().x).sub(vc.g).max(0), abs(uv().y).sub(vc.b).max(0)).length();
    sp.colorNode = vec3(1.0, 0.62, 0.3).mul(smoothstep(0.75, 0.0, q)).mul(vc.r).mul(ctx.lightsOn.mul(0.09)).mul(power);
    return sp;
  }
  if (def.kind === 'well') {
    // the stair well: vertex colour = paint × grime; after dusk a warm bulb glow falling off over ~2.5 m from the
    // nearest caged bulb (uv.x = distance in metres), plus a faint glow by day (the well is out of the sky)
    // walls (vertical): white 3 × 6 in. subway tile, running bond, grey grout, water stains running down from the joints,
    // dirtier toward the bottom (vertex grime); treads (horizontal): worn smooth and lighter in the middle of the flight
    const wm = new THREE.MeshStandardNodeMaterial({ side });
    // two caged 40 W bulbs, not a lightbox: inverse-square from the nearest bulb (uv.x = metres), hot on the nearby tile,
    // dim by the landing and in the corners (corner AO from the vertex grime, darker toward the bottom)
    const dB: N = uv().x, glow: N = float(1).div(dB.div(0.45).pow(2).add(1));
    const plainF: N = step(50, uv().y), along: N = uv().y.sub(plainF.mul(100)), yW: N = positionWorld.y, isTread: N = plainF; // treads, risers, base course: no tile
    const row: N = floor(yW.div(0.0762)), tu: N = along.div(0.1524).add(row.mul(0.5));
    // fine joints (3 mm on 76 × 152 mm tile), widened by the screen-space derivative and faded out as they go sub-pixel,
    // so distant tile turns to an even pale grey instead of aliasing into dashes
    const fy: N = fwidthSafe(T, yW.div(0.0762)), fu: N = fwidthSafe(T, tu);
    const gy: N = smoothstep(max(float(0.035), fy.mul(1.2)), float(0.0), fract(yW.div(0.0762))), gu: N = smoothstep(max(float(0.022), fu.mul(1.2)), float(0.0), abs(fract(tu).sub(0.5)).sub(0.5).abs());
    const grout: N = max(gy.mul(smoothstep(0.6, 0.25, fy)), gu.mul(smoothstep(0.6, 0.25, fu)));
    const tileVar: N = hash(floor(tu).add(row.mul(31.7))).mul(0.08).add(0.92);
    const stain: N = smoothstep(0.6, 1.0, hash(floor(along.mul(9)))).mul(smoothstep(0.45, 0.0, fract(yW.mul(0.35).add(hash(floor(along.mul(9))))))).mul(0.55);
    // 1974 wear on the tile (per tile from a hash): mismatched replacement tiles (cream, yellowed, a grey-green), cracked
    // tiles (a dark hairline corner to corner), a few missing (bare grey mortar, matte); dark grime runs down from the
    // top course; white efflorescence blooming low on the wall where the water gets in
    const tid: N = floor(tu).add(row.mul(31.7)), th: N = hash(tid.add(7.3)), fu2: N = fract(tu), fv2: N = fract(yW.div(0.0762));
    const repl: N = step(th, 0.035), missing: N = step(0.035, th).mul(step(th, 0.047)), cracked: N = step(0.047, th).mul(step(th, 0.068));
    const replC: N = mix(vec3(0.95, 0.88, 0.68), mix(vec3(0.82, 0.86, 0.8), vec3(0.98, 0.95, 0.85), step(0.5, hash(tid.add(1.1)))), step(0.4, hash(tid.add(2.9))));
    const crack: N = smoothstep(0.035, 0.0, abs(fv2.sub(fu2.mul(select(hash(tid.add(4.4)).greaterThan(0.5), float(1), float(-1))).sub(select(hash(tid.add(4.4)).greaterThan(0.5), float(0), float(-1)))))).mul(cracked);
    const runN: N = hash(floor(along.mul(23))), runs: N = smoothstep(0.8, 1.0, runN).mul(smoothstep(0.0, 0.6, fract(yW.mul(0.18).add(runN.mul(3.0))))).mul(0.22);
    const vn2 = (p: N): N => { const i: N = floor(p), f: N = fract(p), u: N = f.mul(f).mul(f.mul(-2).add(3)); const h = (ox: number, oy: number): N => hash(i.x.add(ox).add(i.y.add(oy).mul(57.0))); return mix(mix(h(0, 0), h(1, 0), u.x), mix(h(0, 1), h(1, 1), u.x), u.y); };
    const efl: N = smoothstep(0.74, 0.86, vn2(vec2(along.mul(1.6), yW.mul(2.2))).mul(0.7).add(vn2(vec2(along.mul(7), yW.mul(9))).mul(0.3))).mul(smoothstep(0.42, 0.25, max(vc.r, max(vc.g, vc.b)))).mul(0.5);
    let tileA: N = vc.mul(mix(vec3(1, 1, 1), replC, repl)).mul(tileVar).mul(float(1).sub(grout.mul(0.65))).mul(float(1).sub(stain)).mul(float(1).sub(runs)).mul(float(1).sub(crack.mul(0.7)));
    tileA = mix(tileA, vec3(0.2, 0.19, 0.17).mul(vc), missing);
    tileA = mix(tileA, vec3(0.78, 0.77, 0.72), efl);
    const tile: N = tileA;
    const wear: N = smoothstep(0.42, 0.0, abs(along)).mul(0.85).mul(step(0.5, normalWorld.y)); // worn treads, not risers: a dished, polished path
    // per tread: its own tone (hash of the riser index from world height), dirt in the corners, gum spots
    const tIdx: N = floor(yW.div(0.19)), tTone: N = hash(tIdx.mul(17.3)).mul(0.25).add(0.82);
    const corner: N = smoothstep(0.5, 0.85, abs(along)).mul(0.55);
    const gp: N = vec2(positionWorld.x, positionWorld.z).mul(22), gc: N = floor(gp.x).add(floor(gp.y).mul(57.1));
    const gum: N = step(0.955, hash(gc)).mul(smoothstep(0.26, 0.14, fract(gp).sub(0.5).length())).mul(step(0.5, normalWorld.y)).mul(0.7); // flattened gum: small grey-black dots // small round gum spots
    // wet patches tracked in (rain, a leak): darker and glossy; they catch the bulbs at night
    const stainT: N = smoothstep(0.62, 0.9, vn2(vec2(positionWorld.x, positionWorld.z).mul(4.5))).mul(0.1).add(smoothstep(0.7, 0.95, vn2(vec2(positionWorld.x, positionWorld.z).mul(17))).mul(0.06)); // coffee, soot, old spills: faint
    const wetN: N = vn2(vec2(positionWorld.x, positionWorld.z).mul(3.2)).mul(0.65).add(vn2(vec2(positionWorld.x, positionWorld.z).mul(11)).mul(0.35));
    const wet: N = smoothstep(0.73, 0.78, wetN).mul(step(0.5, normalWorld.y)).mul(isTread);
    // poured concrete treads: exposed aggregate (fine light and dark speckle), pores, a broad mottle; worn smooth in the
    // walking line (the speckle polished flat there)
    const ag: N = vec2(positionWorld.x, positionWorld.z).mul(140), agH: N = hash(floor(ag.x).add(floor(ag.y).mul(131.0)));
    const aggregate: N = step(0.86, agH).mul(0.16).sub(step(agH, 0.08).mul(0.14)).mul(float(1).sub(wear.mul(0.9)));
    const mottle: N = vn2(vec2(positionWorld.x, positionWorld.z).mul(1.3)).sub(0.5).mul(0.16);
    const tread: N = vc.mul(tTone).mul(float(1).add(aggregate).add(mottle)).mul(float(1).add(wear)).mul(float(1).sub(corner)).mul(float(1).sub(gum)).mul(float(1).sub(stainT)); // wet shows only as gloss (roughness), never as a dark shape
    const riserF: N = mix(float(0.72), float(1), step(0.5, normalWorld.y)); // risers stand in their own shadow
    const albW: N = mix(tile, tread.mul(riserF), isTread);
    wm.colorNode = albW; wm.roughnessNode = mix(mix(mix(float(0.08).add(tileVar.sub(0.92).mul(2.5)), float(0.8), grout), float(0.9), missing), mix(float(0.75).sub(wear.mul(1.2)), float(0.08), wet), isTread); // glazed tile: a sheen that catches the bulbs, per-tile roughness
    wm.metalnessNode = float(0);
    const ao: N = smoothstep(0.25, 0.8, max(vc.r, max(vc.g, vc.b)).div(0.86)).mul(0.6).add(0.4); // the dirtier, lower tile is also the more occluded
    // treads face the bulbs (overhead): they take more of the glow than the walls do
    wm.emissiveNode = albW.mul(vec3(1.0, 0.74, 0.45)).mul(glow).mul(ao).mul(mix(float(1), float(1.7), isTread.mul(step(0.5, normalWorld.y)))).mul(mix(float(0.06), float(0.38), ctx.lightsOn)).add(albW.mul(ctx.lampE));
    return wm;
  }
  if (def.kind === 'trim') {
    // facings of shop fronts, told apart by the hundreds of uv.y (kit parts without a code lie under 100): 1 brushed metal, 2 Vitrolite, 3 enameled steel panels,
    // 4 glazed tile, 5 stainless. uv in meters, y + 10. One material for all of them: no more programs, no more draws
    const u: N = uv().x, raw: N = uv().y, code: N = floor(raw.div(100)), y: N = raw.sub(code.mul(100)).sub(10), is = (c: number): N => step(abs(code.sub(c)), 0.5);
    const dist: N = positionWorld.sub(cameraPosition).length(), px: N = max(dist.mul(0.0013), 0.001);
    // a joint: dark where the way to the next grid line is under half its width; as wide as a pixel, and as much fainter, farther off
    const joint = (q: N, size: number, w: number): N => { const d: N = fract(q.div(size).add(0.5)).sub(0.5).abs().mul(size), ww: N = max(px, float(w)); return smoothstep(ww, ww.mul(0.5), d).mul(min(float(w).div(ww).mul(1.6), 1)); };
    const cell = (sx: number, sy: number): N => hash(floor(u.div(sx).add(0.5)).add(floor(y.div(sy).add(0.5)).mul(37)));
    const glassJ: N = max(joint(u, 0.62, 0.003), joint(y, 0.42, 0.003)), steelJ: N = max(joint(u, 0.92, 0.007), joint(y.add(0.3), 1.4, 0.006)), tileJ: N = max(joint(u, 0.108, 0.004), joint(y, 0.108, 0.004));
    const jt: N = glassJ.mul(is(2)).add(steelJ.mul(is(3))).add(tileJ.mul(is(4)));
    const tone: N = float(1).add(cell(0.62, 0.42).sub(0.5).mul(0.16).mul(is(2))).add(cell(0.92, 1.4).sub(0.5).mul(0.12).mul(is(3))).add(cell(0.108, 0.108).sub(0.5).mul(0.3).mul(is(4)).mul(smoothstep(30, 12, dist)));
    // sheet metal is never flat: a slow wave in its shine; the foot of everything is scuffed and splashed
    const wave: N = sin(u.mul(3.1).add(sin(y.mul(2.3)))).mul(0.5).add(0.5), foot: N = smoothstep(0.2, 0.0, y).mul(step(0.5, code)), brushed: N = hash(floor(y.mul(260)).add(floor(u.mul(3)).mul(7))).sub(0.5).mul(is(1).add(is(5))).mul(smoothstep(9, 3, dist));
    const metal: N = float(1).sub(is(2)).sub(is(3)).sub(is(4));
    const alb: N = vc.mul(tone).mul(float(1).add(brushed.mul(0.14))).mul(float(1).sub(jt.mul(0.72))), dirty: N = mix(alb, vec3(0.1, 0.09, 0.075), foot.mul(0.28));
    m.colorNode = dirty; m.metalnessNode = K(def.metalness ?? 0.85).mul(metal).mul(float(1).sub(foot.mul(0.7)));
    m.roughnessNode = K(def.roughness ?? 0.34).mul(step(code, 0.5).add(is(1))).add(float(0.09).mul(is(2))).add(float(0.3).add(wave.mul(0.08)).mul(is(3))).add(float(0.2).mul(is(4))).add(float(0.2).add(wave.mul(0.1)).mul(is(5))).add(jt.mul(0.4)).add(foot.mul(0.35)).add(brushed.mul(0.1)).clamp(0.05, 1);
    m.emissiveNode = dirty.mul(ctx.lampE); return m;
  }
  if (def.kind === 'neon' && maps) {
    // window neon: additive glass tubes; the alpha is the tube (and its halo), the vertex colour the gas. Faint by day
    // (unlit tube glass and a weak glow against the daylight), full at night with the street lights wave
    const a: N = texture(maps.albedo, uv()).a;
    const nm = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide }); additiveLight(nm);
    // red holds 2 x the tens of minutes when its shop goes dark (0: a tube that burns all night)
    const tens: N = floor(vc.r.div(2)), gasC: N = vec3(vc.r.sub(tens.mul(2)), vc.g, vc.b), minN: N = ctx.minutes ?? uniform(1230), on: N = max(step(minN.add(step(minN, 360).mul(1440)), tens.mul(10)), step(tens, 0.5));
    nm.colorNode = gasC.mul(a).mul(mix(float(0.25), float(2.4), ctx.lightsOn)).mul(on.mul(0.97).add(0.03)).mul(power);
    return nm;
  }
  if (def.png && maps && !maps.normal) {
    // a plain printed atlas (papers, magazines): uv chosen per face by the builder, vertex colour = grime
    const pm2 = new THREE.MeshStandardNodeMaterial({ side }), boxSign = /signs2/.test(def.png), wired: N = boxSign ? step(1.5, vc.r) : float(0), vcA: N = boxSign ? mix(vc, vec3(0.9, 0.9, 0.9), wired) : vc;
    const inLight: N = def.standLamp ? step(IN_LIGHT / 2, uv().x) : float(0), at: N = def.standLamp ? vec2(uv().x.sub(inLight.mul(IN_LIGHT)), uv().y) : uv(), t: N = texture(maps.albedo, at).rgb;
    // what hangs on a stand has red 1 and says in green how far the sun has bleached it: reds and yellows go first, blue holds out
    const hung: N = def.standLamp ? step(0.95, vc.r) : float(0), gone: N = hung.mul(float(1).sub(vc.g)), ink: N = mix(t, vec3(dot(t, vec3(0.3, 0.55, 0.15))).mul(vec3(0.62, 0.72, 0.8)).add(vec3(0.17, 0.2, 0.22)), gone);
    const seen: N = ink.mul(boxSign ? vcA : mix(vc, vec3(1), hung)); pm2.colorNode = seen; pm2.roughnessNode = K(def.roughness ?? 0.85); pm2.metalnessNode = float(0);
    if (def.standLamp) { // the lamp's own face is a cell of the atlas; pages at full white, or marked by their uv, are in its light
      const on: N = max(hung, inLight), min: N = ctx.minutes ?? uniform(720), face: N = step(0.94, at.x).mul(step(0.5, at.y)).mul(step(at.y, 0.5625));
      pm2.emissiveNode = seen.mul(ctx.lampE.add(standLight(min, ctx.lightsOn).mul(on).mul(float(1).sub(face)))).add(lampFace(min, ctx.lightsOn).mul(face).mul(hung));
    } else pm2.emissiveNode = t.mul(vcA).mul(ctx.lampE);
    if (boxSign) { // the upright signs over the shops: tubes inside, on till their shop closes, then dark; stronger in the middle than at the ends
      const minB: N = ctx.minutes ?? uniform(1230), hrsB = shopHours(T, clamp(vc.r.sub(2).div(0.98), 0, 1), vc.b, ctx.minutes ?? uniform(1230)), lum: N = dot(t, vec3(0.3, 0.59, 0.11));
      pm2.emissiveNode = (pm2.emissiveNode as N).add(t.mul(mix(step(0.5, hrsB.open), step(minB.add(step(minB, 360).mul(1440)), vc.g.sub(2).mul(10000)), step(1.5, vc.g))).mul(lum.mul(0.35).add(0.6)).mul(max(ctx.lightsOn, step(vc.r.sub(2).mul(50).add(1180), ctx.minutes ?? uniform(1230)).mul(dayLevel).mul(0.45))).mul(power).mul(wired));
    }
    return pm2;
  }

  if (def.kind === 'awning') {
    const stripe: N = step(0.5, fract(uv().x.div(0.32)));
    const under: N = step(0.5, normalWorld.y.negate()); // underside darker (shaded canvas)
    // sun-faded canvas (paler toward the outer edge and in blotches), water stains, and the odd tear: alpha-tested holes
    // where the canvas has split along the stripe seams (a 1974 awning has seen ten summers)
    const u: N = uv().x, v: N = uv().y;
    const blot: N = hash(floor(u.mul(1.3)).add(floor(v.mul(2.1)).mul(7.7))).mul(0.25);
    const fade: N = smoothstep(0.0, 1.2, v).mul(0.25).add(blot);
    const stainW: N = smoothstep(0.75, 1.0, hash(floor(u.mul(3.0)))).mul(smoothstep(0.6, 0.0, fract(v.mul(1.4)))).mul(0.3);
    const seam: N = smoothstep(0.03, 0.0, abs(fract(u.div(0.32)).sub(0.5)).sub(0.5).abs());
    const tear: N = step(0.93, hash(floor(u.div(0.32)).add(17.3))).mul(seam).mul(step(fract(v.mul(0.7).add(hash(floor(u.div(0.32))))), 0.35));
    const alb: N = mix(mix(vc, vec3(0.7, 0.66, 0.56), stripe), vec3(0.78, 0.74, 0.66), fade).mul(float(1).sub(under.mul(0.4))).mul(float(1).sub(stainW));
    const am = new THREE.MeshStandardNodeMaterial({ side, alphaTest: 0.5 });
    am.colorNode = alb; am.roughnessNode = K(def.roughness ?? 0.9); am.metalnessNode = float(0);
    am.opacityNode = float(1).sub(tear);
    am.emissiveNode = alb.mul(ctx.lampE);
    return am;
  }

  if (def.kind === 'woodpaint') {
    // park-bench slats: green paint over oak. Grain runs along the slat (uv in metres: along s); the paint wears through
    // to bare grey-brown wood where the value noise is high, more on the edges people sit on (the darker worn vertex
    // colour of the sitting places pushes the wear up), and the grain shows in the paint film itself
    const wn = (p: N): N => { const i: N = floor(p), f: N = fract(p), u: N = f.mul(f).mul(f.mul(-2).add(3)); const h = (ox: number, oy: number): N => hash(i.x.add(ox).add(i.y.add(oy).mul(57.0))); return mix(mix(h(0, 0), h(1, 0), u.x), mix(h(0, 1), h(1, 1), u.x), u.y); };
    // wear level packed in uv.y (+100 per level: 0 back rails, 1 seat, 2 front slat, +2 at the sitting places): placed
    // benches are baked in world space, so local position can't say where the seat is
    const lvl: N = floor(uv().y.div(100).add(0.001)), q: N = vec2(uv().x, uv().y.sub(lvl.mul(100))).add(vec2(positionWorld.x.mul(0.31), positionWorld.z.mul(0.47)));
    const grain: N = sin(q.y.mul(190).add(wn(q.mul(vec2(3, 40))).mul(7))).mul(0.5).add(0.5);
        const n: N = wn(q.mul(vec2(6, 22))).mul(0.65).add(wn(q.mul(40)).mul(0.35));
    // seat (local y < 0.5) wears more than the back rails, and the front slat's edge (local z > 0.15) most
    const sit: N = step(2.5, lvl), front: N = step(1.5, lvl).mul(float(1).sub(step(0.5, fract(lvl.mul(0.5))))); // lvl 2, 4
    // the front slat's edge: its local y + d runs 0.61 (top, back edge) .. 0.74 (the front face)
    const edgeF: N = smoothstep(0.67, 0.735, uv().y.sub(lvl.mul(100))).mul(front);
    const seatW: N = step(0.5, lvl).mul(0.06).add(sit.mul(0.16)).add(edgeF.mul(0.34)); // paint mostly intact elsewhere
    const bare: N = smoothstep(0.8, 0.83, n.add(seatW));
    const wood: N = mix(vec3(0.13, 0.127, 0.115), vec3(0.19, 0.185, 0.168), grain) /* silver-grey weathered oak, ~sRGB 112,110,104 (cool, low chroma) */.mul(wn(q.mul(vec2(2, 9))).mul(0.3).add(0.75));
    const paintC: N = vc.mul(grain.mul(0.2).add(0.68)); // grain shows through the paint film; the green kept darker than the old flat bench
    const alb: N = mix(paintC, wood, bare);
    m.colorNode = alb; m.roughnessNode = mix(K(def.roughness ?? 0.55), float(0.85), bare); m.metalnessNode = float(0);
    m.emissiveNode = alb.mul(ctx.lampE);
    return m;
  }
  if (def.kind === 'gate') {
    // a roll-down shutter: curved galvanized slats 7.5 cm high, dull and streaked by rain, handled dark at waist height, rusting up from the bottom bar. No
    // texture: the black iron set lightened eight times was all blotches
    const vn = (p: N): N => { const i: N = floor(p), f: N = fract(p), u: N = f.mul(f).mul(f.mul(-2).add(3)), h = (ox: number, oy: number): N => hash(i.x.add(ox).add(i.y.add(oy).mul(57.0))); return mix(mix(h(0, 0), h(1, 0), u.x), mix(h(0, 1), h(1, 1), u.x), u.y); };
    const v: N = uv().y, P: N = positionWorld, x: N = P.x.add(P.z).add(5000), ph: N = fract(v.div(0.075)), slat: N = floor(v.div(0.075)), seen: N = smoothstep(0.5, 0.15, fwidthSafe(T, v.div(0.075))); // (slats melt into an even gray where they get finer than the pixels)
    const bow: N = ph.sub(0.5).mul(1.5).mul(seen), groove: N = mix(float(0.86), smoothstep(0, 0.12, ph).mul(smoothstep(1, 0.9, ph)).mul(0.55).add(0.45), seen);
    const run: N = vn(vec2(x.mul(5), v.mul(0.5))), blot: N = vn(vec2(x.mul(1.3), v.mul(1.1))), rust: N = smoothstep(0.62, 0.8, vn(vec2(x.mul(9), v.mul(6))).mul(0.5).add(run.mul(0.3)).add(smoothstep(0.7, 0.0, v).mul(0.36)));
    const zinc: N = vec3(0.3, 0.305, 0.3).mul(blot.mul(0.3).add(0.72)).mul(run.mul(0.24).add(0.86)).mul(hash(slat.add(floor(x.mul(0.2)).mul(31))).mul(0.08).add(0.94)).mul(float(1).sub(smoothstep(0.35, 0.0, abs(v.sub(1.05))).mul(0.12)));
    const alb: N = mix(zinc, vec3(0.13, 0.062, 0.032), rust.mul(0.85)).mul(groove).mul(vc), nG: N = normalize(T.normalWorldGeometry);
    m.colorNode = alb; m.roughnessNode = mix(float(0.52), float(0.9), rust); m.metalnessNode = float(0.25).mul(float(1).sub(rust));
    m.normalNode = normalize(T.cameraViewMatrix.mul(T.vec4(nG.add(vec3(0, 1, 0).mul(bow.mul(float(1).sub(abs(nG.y))))), 0)).xyz);
    m.emissiveNode = alb.mul(ctx.lampAt && urlFlag('lampat') !== '0' ? ctx.lampAt(normalWorld) : ctx.lampE);
    return m;
  }
  if (def.kind === 'paint') {
    // street paint over cast iron: the vertex colour is paint × grime; value noise in metres chips it through to primer
    // and rust, and a dull film of dirt mottles what is left
    const vn = (p: N): N => {
      const i: N = floor(p), f: N = fract(p), u: N = f.mul(f).mul(f.mul(-2).add(3));
      const h = (ox: number, oy: number): N => hash(i.x.add(ox).add(i.y.add(oy).mul(57.0)));
      return mix(mix(h(0, 0), h(1, 0), u.x), mix(h(0, 1), h(1, 1), u.x), u.y);
    };
    const P: N = positionWorld, q: N = vec2(P.x.add(P.z.mul(0.93)), P.y.add(P.z.mul(0.31)).sub(P.x.mul(0.23)));
    // paint fails where it is knocked and where water stands: at the edges and along the foot of a piece, more on one object than on the next. The uv
    // holds the way to the edges (kit.ts paintEdges)
    const e0: N = uv(), eh: N = floor(e0.add(8).div(16)), ep: N = e0.sub(eh.mul(16)), half2: N = eh.mul(0.05), off: N = step(eh, vec2(0.5, 0.5)).mul(9);
    const gap: N = half2.sub(abs(ep)).add(off), foot: N = half2.y.add(ep.y).add(off.y), edge: N = smoothstep(0.05, 0.0, min(gap.x, gap.y)).mul(0.55).add(smoothstep(0.14, 0.0, foot).mul(0.3));
    const age: N = vn(P.xz.mul(0.61)), fail: N = float(0.93).sub(edge.mul(0.65).mul(age.mul(0.95).add(0.35)));
    const n: N = vn(q.mul(9)).mul(0.6).add(vn(q.mul(31)).mul(0.4));
    const nearP: N = smoothstep(16, 5, positionWorld.sub(cameraPosition).length()); // chips are a close-up detail: past a street's width they turned into white specks over the whole front
    const chip: N = smoothstep(fail, fail.add(0.03), n).mul(nearP), primer: N = smoothstep(fail.sub(0.05), fail.sub(0.02), n).mul(nearP).sub(chip);
    const rust: N = mix(vec3(0.17, 0.075, 0.035), vec3(0.09, 0.05, 0.035), vn(q.mul(55)));
    const film: N = vn(q.mul(2.5)).mul(0.25).add(0.75);
    const alb: N = mix(mix(vc.mul(film), vec3(0.32, 0.3, 0.27), primer.mul(0.7)), rust, chip);
    m.colorNode = alb; m.roughnessNode = mix(K(def.roughness ?? 0.5), float(0.88), max(chip, primer));
    m.metalnessNode = K(def.metalness ?? 0.1); m.emissiveNode = alb.mul(ctx.lampE);
    return m;
  }
  if (maps) {
    const uvT: N = uv().div(K(def.tile)), grain = ctx.simpleGlass ? null : def.grain ?? null; // (Low keeps its plain walls)
    let alb: N = texture(maps.albedo, uvT).rgb.mul(K3(def.tint ?? [1, 1, 1]));
    // from across a square the set's own light and dark places show as a grid at every repeat: there the wall is laid brick by brick instead (below)
    // over the set's measured average: same contrast as a real wall at that distance, and nothing repeats
    const plainFar = /brick_(red|sooty)|limestone|terracotta_glazed/.test(def.set ?? '') ? smoothstep(22, 60, positionWorld.sub(cameraPosition).length()).toVar() : null;
    if (plainFar) alb = mix(alb, K3(def.mean ?? [0.2, 0.2, 0.2]).mul(K3(def.tint ?? [1, 1, 1])), plainFar);
    // overburnt bricks are as warm as the rest, only darker: on a wall toned toward gray their near-black came out blue
    if (/brick_(red|sooty)/.test(def.set ?? '')) alb = mix(alb, vec3(alb.r, min(alb.g, alb.r.mul(0.62)), min(alb.b, alb.r.mul(0.42))), smoothstep(0.2, 0.09, dot(alb, vec3(0.3, 0.59, 0.11))));
    const orm0: N = texture(maps.orm, uvT), orm: N = plainFar ? mix(orm0, vec3(0.9, 0.82, 0), plainFar) : orm0;
    let rough: N = clamp(orm.g.mul(K(def.roughness !== undefined ? 0 : def.roughMul ?? 1)).add(K(def.roughness ?? 0)), K(def.enamel ? 0.4 : 0.05), 1); // a fixed roughness = the map times 0, plus it
    if (def.kind === 'rustic') {
      // rusticated ashlar: deep horizontal channels every 0.55 m, vertical joints every 1.2 m (staggered), shaded dark
      const v: N = uv().y, cv: N = fract(v.div(0.55)), course: N = floor(v.div(0.55));
      const hj: N = step(cv, 0.12); // wide enough to survive the mips: the banding has to read at a few hundred metres
      const vj: N = step(fract(uv().x.div(1.2).add(fract(course.mul(0.5)))), 0.02);
      alb = alb.mul(float(1).sub(max(hj.mul(0.7), vj.mul(0.35))));
    }
    if (def.blocks) {
      // architectural terra cotta is set in blocks: joints that thin out with distance instead of flickering, and a shade per block from the kiln (gone by 140 m, or it would be a grid)
      const bu: N = uv(), [bw, bh] = def.grain ?? [0.96, 0.48], row: N = bu.y.div(bh), ro: N = floor(row), col: N = bu.x.div(bw).add(fract(ro.mul(0.5))), away: N = positionWorld.sub(cameraPosition).length();
      const fu: N = fract(col), fv: N = fract(row), jw: N = max(float(0.014), away.mul(0.0014)), jd: N = min(min(fu, float(1).sub(fu)).mul(bw), min(fv, float(1).sub(fv)).mul(bh));
      const wall: N = step(abs(T.normalWorldGeometry.y), 0.5), joint: N = smoothstep(jw, float(0), jd).mul(float(0.014).div(jw)).mul(K(def.blocks)).mul(/ashlar/.test(def.set ?? '') && plainFar ? plainFar : 1), // (the ashlar set has joints of its own near by)
        shade: N = hash(ro.mul(57.0).add(floor(col))).sub(0.5).mul(0.18).mul(smoothstep(140, 50, away));
      alb = alb.mul(float(1).add(shade.sub(joint).mul(wall))); }
    let worn: N = float(1); // enamel: 1 where its paint has failed
    if (def.weather) {
      // 1974 weathering at facade scale (reads at 30–80 m, where the brick texture has mipped to one flat colour):
      // soot blotches a few metres across, rain-washed vertical streaks (lighter runs and darker drips), and a tone that
      // drifts storey by storey (repointing, cleaning, a painted-over sign); world-space so it runs across the quads
      const wn = (p: N): N => { const i: N = floor(p), f: N = fract(p), u: N = f.mul(f).mul(f.mul(-2).add(3)); const h = (ox: number, oy: number): N => hash(i.x.add(ox).add(i.y.add(oy).mul(57.0))); return mix(mix(h(0, 0), h(1, 0), u.x), mix(h(0, 1), h(1, 1), u.x), u.y); };
      const hz: N = positionWorld.x.add(positionWorld.z), y: N = positionWorld.y;
      if (def.enamel) {
        // painted sheet metal: the set's big chips every 1.5 m read as one blotch stamped on every fascia; sound paint (the set's average)
        // nearly everywhere, the chipped texture only in a few worn places
        const sound: N = texture(maps.albedo, uvT).level(float(12)).rgb.mul(K3(def.tint ?? [1, 1, 1]));
        // it fails where shoes, mops and hands get at it: along the foot, a little at hand height, hardly anywhere between; sheet metal is hung in lengths of 2.4 m, a dark seam with
        // a row of screws beside it, and the street's dirt lies along the lower edge of every band
        const ly: N = uv().y, lx: N = uv().x, away: N = positionWorld.sub(cameraPosition).length(), wall: N = step(abs(T.normalWorldGeometry.y), 0.5), foot: N = smoothstep(0.75, 0.05, ly).mul(0.34), hand: N = smoothstep(0.35, 0.05, abs(ly.sub(1.1))).mul(0.1);
        worn = smoothstep(0.86, 0.95, wn(vec2(hz.mul(3.1).add(31), y.mul(3.7))).mul(0.75).add(wn(vec2(hz.mul(11), y.mul(9))).mul(0.25)).add(foot).add(hand)).mul(wall).toVar();
        const sq: N = fract(lx.div(2.4).add(0.31)).sub(0.5).mul(2.4), jw: N = max(float(0.004), away.mul(0.0009)), band: N = step(2.6, ly).mul(wall), seam: N = smoothstep(jw, jw.mul(0.3), abs(sq)).mul(float(0.004).div(jw)).mul(band);
        const scr: N = smoothstep(0.011, 0.005, vec2(abs(sq).sub(0.035), fract(ly.div(0.28)).sub(0.5).mul(0.28)).length()).mul(band).mul(smoothstep(12, 6, away)), bump: N = wn(vec2(lx.mul(1.9), ly.mul(2.3))).sub(0.5).mul(0.1);
        alb = mix(sound.mul(wn(vec2(hz.mul(9), y.mul(9))).mul(0.12).add(0.94).add(bump)), alb, worn).mul(float(1).sub(seam.mul(0.75)).sub(scr.mul(0.45)).sub(smoothstep(0.35, 0.0, ly).mul(wall).mul(0.3))); }
      const blot: N = wn(vec2(hz.mul(0.22), y.mul(0.3))).mul(0.6).add(wn(vec2(hz.mul(0.7), y.mul(0.9))).mul(0.4));
      // (runs gather in places a few bays wide and die out: even from edge to edge they looked brushed on; gone by 110 m, where they wove a cloth of tall blank walls)
      const streaks: N = wn(vec2(hz.mul(2.2), y.mul(0.11))).sub(0.5).mul(smoothstep(0.42, 0.78, wn(vec2(hz.mul(0.16).add(3.7), y.mul(0.075))))).mul(smoothstep(110, 45, positionWorld.sub(cameraPosition).length()));
      const storey: N = wn(vec2(hz.mul(0.06), y.div(3.4))).sub(0.5); // (soft: hard steps every storey and every 20 m crossed the streaks into a weave on tall blank walls)
      const wf: N = float(1).add(blot.sub(0.5).mul(grain ? (grain[0] < 0.3 ? -0.3 : -0.14) : -0.5)).add(streaks.mul(grain && grain[0] > 0.3 ? 0.1 : 0.24)).add(storey.mul(0.16));
      alb = alb.mul(mix(float(1), clamp(wf, 0.5, 1.35), K(def.weather)));
      // soot settles in patches and takes the colour with it: the same wall runs from its own red to a grey-brown
      if (grain) {
        // Measured on real brick about 100 m off (Poly Haven's rotes_rathaus panorama): 16% spread from pixel to pixel, still 10% over 8 pixels. So: every
        // brick its own shade, then runs of a few bricks, then the bricklayer's days; each goes only when a pixel covers it, the broad ones never
        const [gu, gv] = grain, clay = gu < 0.3, far: N = positionWorld.sub(cameraPosition).length(), pxm: N = far.mul(0.0011), U: N = uv();
        const ro: N = floor(U.y.add(wn(vec2(U.x.mul(0.55), U.y.mul(0.2))).mul(gv * 0.35)).div(gv)), col: N = floor(U.x.div(gu).add(fract(ro.mul(0.5)))), b1: N = hash(ro.mul(131.0).add(col)).sub(0.5), b2: N = hash(ro.mul(131.0).add(col).add(7919.0)).sub(0.5);
        const one: N = smoothstep(2.4, 0.9, pxm.div(gv)), close: N = clay ? smoothstep(1.2, 0.35, pxm.div(gv)) : float(1), runs: N = wn(vec2(U.x.div(gu * 1.5), U.y.div(gv * 3.3))).sub(0.5), lay: N = wn(vec2(U.x.div(gu * 4.1).add(17), U.y.div(gv * 10.7))).sub(0.5), days: N = wn(vec2(U.x.div(3.9), U.y.div(2.6).add(9))).sub(0.5);
        // mended places: a panel of newer or older brick, cut along the courses
        const pc: N = vec2(U.x.div(6.1), U.y.div(4.3)), pi: N = floor(pc), pf: N = fract(pc), ph: N = pi.x.mul(37.0).add(pi.y.mul(113.0)), pa: N = vec2(hash(ph.add(1)), hash(ph.add(2))).mul(0.35).add(0.05), pb: N = pa.add(vec2(hash(ph.add(3)), hash(ph.add(4))).mul(0.4).add(0.12));
        const jag: N = b1.mul(0.03), patch: N = step(pa.x.add(jag), pf.x).mul(step(pf.x, pb.x.add(jag))).mul(step(pa.y, pf.y)).mul(step(pf.y, pb.y)).mul(step(hash(ph.add(5)), 0.17)), pt: N = hash(ph.add(6)).sub(0.45);
        // (one brick in fourteen burnt nearly black, one in ten a clear orange: a kiln never gave one tone)
        const b3: N = hash(ro.mul(131.0).add(col).add(3301.0)), burnt: N = clay ? step(0.93, b3).mul(one) : float(0), light: N = clay ? step(b3, 0.1).mul(one) : float(0);
        // the courses stay readable as long as a pixel can carry them (without them a wall is plaster): each a tone of its own, a thin line of mortar between, pale in one part of the wall and
        // sooted in the next; only the contrast between single bricks calms down with the distance
        const pg: N = pxm.div(gv), cv: N = fract(U.y.add(wn(vec2(U.x.mul(0.55), U.y.mul(0.2))).mul(gv * 0.35)).div(gv)), line: N = clay ? smoothstep(max(pg.mul(0.75), 0.16), float(0.02), min(cv, float(1).sub(cv))).mul(smoothstep(1.35, 0.5, pg)).mul(plainFar ? plainFar.mul(0.8).add(0.2) : 1) : float(0);
        const mortar: N = line.mul(mix(float(-0.2), float(0.26), smoothstep(-0.12, 0.12, days.add(lay.mul(0.6))))), course: N = clay ? hash(ro.add(4177)).sub(0.5).mul(smoothstep(2.2, 0.8, pg)).mul(0.13) : float(0);
        const spread: N = b1.mul(one).mul(clay ? close.mul(0.22).add(0.34) : 0.4).sub(burnt.mul(close.mul(0.2).add(0.22))).add(light.mul(close.mul(0.14).add(0.16))).add(mortar).add(course).add(runs.mul(clay ? 0.26 : 0.17)).add(lay.mul(0.2)).add(days.mul(0.2)).add(patch.mul(pt).mul(0.3)).mul(K(def.grainAmp ?? 1));
        const seen: N = plainFar ? plainFar.mul(0.75).add(0.25) : float(1), hue: N = b2.mul(one).mul(0.24).sub(light.mul(0.12)).add(lay.mul(0.06)).add(patch.mul(pt).mul(-0.1)).mul(seen).mul(K(def.grainAmp ?? 1));
        alb = alb.mul(float(1).add(spread.mul(seen)).max(0.35)).mul(vec3(1, float(1).add(hue.mul(0.6)), float(1).add(hue))); }
      const grey: N = smoothstep(0.42, 0.8, wn(vec2(hz.mul(0.35).add(7.1), y.mul(0.22))).mul(0.6).add(wn(vec2(hz.mul(1.7), y.mul(1.1).add(3.3))).mul(0.4)));
      alb = mix(alb, vec3(dot(alb, vec3(0.3, 0.59, 0.11))).mul(vec3(0.86, 0.78, 0.7)), grey.mul(K(def.weather)).mul(grain ? 0.12 : 0.6));
    }
    m.colorNode = alb.mul(vc);
    // (sound enamel is smooth: the set's peeling relief showed as the same patch under every shop window)
    // the wall's own frame (kit walls: u runs along the wall, v up it), not one guessed from screen derivatives: those are taken in 2 x 2 blocks,
    // differently on WebGPU and WebGL2, and roughened fine stone
    const nG: N = normalize(T.normalWorldGeometry), up: N = vec3(0, 1, 0), lie: N = step(0.7, abs(nG.y)), tu: N = normalize(mix(cross(up, nG), vec3(1, 0, 0), lie)), tv: N = cross(nG, tu);
    const nt: N = texture(maps.normal, uvT).xyz.mul(2).sub(1), ns: N = K(def.normalScale ?? 1).mul(def.enamel && def.weather ? worn.mul(0.85).add(0.15) : plainFar ? float(1).sub(plainFar) : 1);
    m.normalNode = normalize(T.cameraViewMatrix.mul(T.vec4(tu.mul(nt.x.mul(ns)).add(tv.mul(nt.y.mul(ns))).add(nG.mul(nt.z)), 0)).xyz);
    m.roughnessNode = def.enamel && def.weather ? mix(float(0.48), rough, worn) : rough;
    m.metalnessNode = max(K(def.metalness ?? 0), orm.b.mul(K(def.enamel ? 0 : 1))); // enamel: the map's bare-metal chips lose their diffuse (black by day) and glint (white speckle)
    m.aoNode = plainFar ? mix(orm.r, float(0.9), plainFar) : orm.r;
    // + a faint sodium bounce at night: the lamp field covers the pools; this is the general warm wash street lighting
    // leaves on 1974 masonry above them (the 23:00 facades read dead dark without it)
    // street lamps: with engine's lampAt, the normal-mapped normal (r187: normalWorld in the fragment is the material's
    // perturbed normal) and the texture AO, so mortar joints, spalls and courses catch and shade the lamp light the way
    // the sun's do (emissive skips aoNode); the old shared lampE as a fallback
    const lampT: N = ctx.lampAt && urlFlag('lampat') !== '0' ? vc.mul(ctx.lampAt(normalWorld)).mul(orm.r) : ctx.lampE;
    // (not in the baked block: the bake has the lamps' real bounce, strongest low down and fading upward)
    m.emissiveNode = alb.mul(lampT).add(alb.mul(vec3(1.0, 0.58, 0.26)).mul(ctx.lightsOn.mul(0.018)).mul(orm.r).mul((float(1) as N).sub(bakedWeight())));
    return m;
  }
  const alb: N = K3(def.color ?? [0.5, 0.5, 0.5]);
  m.colorNode = alb.mul(vc); m.roughnessNode = K(def.roughness ?? 0.6); m.metalnessNode = K(def.metalness ?? 0);
  m.emissiveNode = alb.mul(ctx.lampE);
  if (def.standLamp) m.emissiveNode = (m.emissiveNode as N).add(alb.mul(vc).mul(standLight(ctx.minutes ?? uniform(720), ctx.lightsOn)).mul(step(IN_LIGHT / 2, uv().x)));
  return m;
}
