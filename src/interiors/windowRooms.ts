/**
 * Tier C: a room behind every non-enterable window (interior mapping / parallax rooms, TSL).
 * A material feature the engine applies to facade window quads (ENGINE_REQUESTS "From interiors: 6").
 *
 * Per-vertex attributes on window quads:
 *   wuv  vec2  0..1 across the window (x along the facade, y up)
 *   wtan vec3  world unit vector along the facade (x direction of wuv); the outward normal is the geometry normal
 *   wdat vec4  x = stable window hash 0..1, y = building use (PLUTO 1..11), z = floor index, w = condition 0..4
 * Uniforms (shared): minutes (clock 0..1439), power (0 off, 0.45 dim, 1 on), daylight 0..1.
 *
 * Per window it decides lit or unlit (by use, floor, hour and power), then draws the room: wallpaper or
 * office paint by use, floor, ceiling with a lamp pool, furniture silhouettes, blinds or curtains at a
 * random drop, TV flicker, a ceiling-fan shadow, an occasional figure crossing, and an AC unit in
 * about one window in six (STYLE_GUIDE §3). No textures.
 */
import * as THREE from 'three/webgpu';
import { Fn, attribute, vec2, vec3, float, floor, fract, sin, abs, mix, step, smoothstep, max, min, dot, normalize, positionWorld, cameraPosition, normalWorld, time, select, clamp, If, cos, atan, fwidth, exp, texture } from 'three/tsl';
import { goodsAtlas, goodsAtlasScale, streetStrip, streetStripWidth, GOODS_CAT, FALLBACK_KINDS } from './goodsAtlas';
import { POSTER_RENT, POSTER_SALE, WIN_CELLS, WIN_PAD, WIN_RH, WIN_ROWS, WIN_STOCK, WIN_W } from './goodsWindow';
import { KIND_CLOSING, KIND_EMPTY, WINDOW_VARIANTS } from './shopKinds';
import { frameUniform } from '../render/frameUniform';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type N = any;
const h1 = Fn(([x]: [N]) => fract(sin(x.mul(91.345)).mul(47453.5453)));

export interface WindowRoomUniforms { minutes: { value: number }; power: { value: number }; daylight: { value: number } }

export function createWindowRoomMaterial(): { material: THREE.MeshBasicNodeMaterial; uniforms: WindowRoomUniforms } {
  const minutes = frameUniform(20 * 60), power = frameUniform(1), daylight = frameUniform(0);
  const mat = new THREE.MeshBasicNodeMaterial();
  const wuv = attribute('wuv', 'vec2'), wtan = attribute('wtan', 'vec3'), wdat = attribute('wdat', 'vec4');
  const n0 = normalize(normalWorld), t0 = normalize(wtan);
  const room = interiorRoomNode({ wuv, id: wdat.x, use: wdat.y, floor: wdat.z, cond: wdat.w, minutes, power, daylight, n: n0, t: t0 });
  mat.colorNode = Fn(() => {
    const cond = wdat.w, n = n0;
    const V = normalize(positionWorld.sub(cameraPosition));
    // glass: sky/street reflection by fresnel, grime by condition
    const fres = float(1).sub(abs(dot(V, n))).pow(4);
    const skyRefl = mix(vec3(0.05, 0.05, 0.07), vec3(0.55, 0.6, 0.66), daylight);
    const grime = float(4).sub(cond).mul(0.05);
    // window frame (sash) and a mullion
    const frame = float(1).sub(step(0.04, wuv.x).mul(step(wuv.x, 0.96)).mul(step(0.03, wuv.y).mul(step(wuv.y, 0.97))));
    const sash = step(abs(wuv.y.sub(0.52)), 0.018);
    const glassC = mix(room, skyRefl, clamp(fres.add(daylight.mul(0.25)).add(grime), 0, 0.85));
    return mix(glassC, vec3(0.16, 0.12, 0.09), max(frame, sash));
  })();
  void If; void cos; void vec2;
  return { material: mat, uniforms: { minutes, power, daylight } as unknown as WindowRoomUniforms };
}

/**
 * Tier C room radiance for one window cell (TSL). Everything the engine's FacadeMaterial already computes per window:
 *   wuv   vec2 0..1 inside the window   id    float hash 0..1 per window   use  PLUTO land use (residential <= 4)
 *   floor floor index                  cond  0..4 condition               minutes/power/daylight  shared uniforms
 *   n, t  optional world normal / facade tangent (defaults: geometry normal, horizontal tangent)
 * Returns the colour seen through the glass (room, shade, AC unit), to be used as emissive behind the engine's glass.
 */
export function interiorRoomNode(o: { wuv: N; id: N; use: N; floor: N; cond: N; minutes: N; power: N; daylight: N; n?: N; t?: N }): N {
  return Fn(() => {
    const { wuv, id, use, floor: flr, cond, minutes, power, daylight } = o;
    const n: N = normalize(o.n ?? normalWorld); const t: N = normalize(o.t ?? vec3(n.z, 0, n.x.negate()));
    const V = normalize(positionWorld.sub(cameraPosition));
    // tangent space: x along facade, y up, z into the room
    const vx = dot(V, t), vy = V.y, vz = max(dot(V, n.negate()), 0.05);
    const D = float(1.1).add(h1(id.add(3)).mul(0.8)); // room depth in window-widths
    const org = vec3(wuv.x, wuv.y, 0);
    const dir = vec3(vx, vy.mul(0.62), vz); // windows are ~1.6x taller than wide: rooms scale in y
    const tx = select(dir.x.greaterThan(0), float(1).sub(org.x), org.x.negate()).div(dir.x.add(select(dir.x.greaterThan(0), 1e-4, -1e-4)));
    const ty = select(dir.y.greaterThan(0), float(1).sub(org.y), org.y.negate()).div(dir.y.add(select(dir.y.greaterThan(0), 1e-4, -1e-4)));
    const tz = D.div(dir.z);
    const tHit = min(min(tx, ty), tz);
    const p = org.add(dir.mul(tHit));
    // which face
    const isBack = step(tz, min(tx, ty));
    const isFloor = step(ty, min(tx, tz)).mul(step(dir.y, 0));
    const isCeil = step(ty, min(tx, tz)).mul(step(0, dir.y));
    const isSide = float(1).sub(isBack).sub(isFloor).sub(isCeil).clamp(0, 1);
    // occupancy rules: residential lit evenings/night, offices by day, lofts by day; power gates all
    const hr = minutes.div(60);
    const residential = step(use, 4.5).mul(step(0.5, use));
    const office = float(1).sub(residential);
    const evening = smoothstep(17.5, 19.5, hr).mul(float(1).sub(smoothstep(23.0, 24.0, hr))).add(smoothstep(5.5, 6.5, hr).mul(float(1).sub(smoothstep(8.0, 9.0, hr))).mul(0.5));
    const workday = smoothstep(7.5, 8.5, hr).mul(float(1).sub(smoothstep(17.5, 19.0, hr)));
    const pLit = residential.mul(evening.mul(0.7).add(0.06)).add(office.mul(workday.mul(0.78).add(0.12)));
    const lit = step(h1(id.add(floor(hr.div(2.0)).mul(0.13)).add(flr.mul(0.017))), pLit).mul(power.greaterThan(0.01).select(1, 0)).mul(step(0.5, cond).mul(0.9).add(0.1));
    // palettes: residential wallpaper (warm), offices (cool green/grey paint), by hash
    const wallRes = mix(vec3(0.55, 0.42, 0.28), vec3(0.42, 0.45, 0.33), h1(id.add(7)));
    const wallOff = mix(vec3(0.42, 0.46, 0.42), vec3(0.5, 0.48, 0.42), h1(id.add(8)));
    const wall = mix(wallOff, wallRes, residential);
    const floorC = mix(vec3(0.28, 0.18, 0.11), vec3(0.32, 0.3, 0.26), office);
    const ceilC = vec3(0.62, 0.58, 0.5);
    let col: N = wall.mul(isBack.add(isSide.mul(0.72))).add(floorC.mul(isFloor)).add(ceilC.mul(isCeil));
    // wallpaper stripes / office partitions on the back wall
    col = col.mul(float(1).sub(isBack.mul(residential).mul(smoothstep(0.35, 0.65, abs(fract(p.x.mul(6)).sub(0.5)).mul(2)).mul(0.08))));
    // furniture silhouettes on the back wall: sofa/dresser (res) or filing cabinets/desk (office)
    const furn = isBack.mul(step(p.y, mix(0.32, 0.5, h1(id.add(11))))).mul(step(abs(p.x.sub(h1(id.add(12)).mul(0.6).add(0.2))), 0.22));
    col = mix(col, vec3(0.12, 0.08, 0.06), furn.mul(0.85));
    // light: a lamp pool from the ceiling centre (incandescent warm or fluorescent cool)
    const lampC = mix(vec3(1.0, 0.72, 0.42), vec3(0.85, 0.95, 0.9), office);
    const fall = float(1).div(float(1).add(p.sub(vec3(0.5, 1.0, D.mul(0.5))).length().mul(2.2).pow(2)));
    const flick = float(1).sub(power.lessThan(0.6).select(abs(sin(time.mul(17).add(id.mul(40)))).mul(0.4), 0));
    const lampLight = lampC.mul(fall.mul(3.2).add(0.55)).mul(lit).mul(power).mul(flick);
    // TV flicker (residential, evening, some windows)
    const tv = residential.mul(lit).mul(step(0.62, h1(id.add(21)))).mul(sin(time.mul(7.0).add(id.mul(30))).mul(0.25).add(sin(time.mul(23.0)).mul(0.15)).add(0.6));
    const tvLight = vec3(0.35, 0.5, 0.8).mul(tv).mul(0.5);
    // ceiling fan shadow (rotating stripes) in some lit residential rooms
    const fanA = time.mul(4.0).add(id.mul(10));
    const rel = vec2(p.x.sub(0.5), p.z.sub(D.mul(0.5)));
    const ang = atan(rel.y, rel.x).add(fanA);
    const fan = isCeil.mul(step(0.75, h1(id.add(31)))).mul(step(0.6, sin(ang.mul(4)))).mul(step(rel.length(), 0.45)).mul(0.35);
    const ambientNight = vec3(0.012, 0.012, 0.018);
    const dayIn = vec3(0.22, 0.2, 0.18).mul(daylight);
    let room: N = col.mul(lampLight.add(tvLight).add(ambientNight).add(dayIn)).mul(float(1).sub(fan));
    // a figure crossing mid-room now and then (lit rooms only)
    const zf = D.mul(0.45), tf = zf.div(dir.z), pf = org.add(dir.mul(tf));
    const px = fract(time.mul(0.05).add(h1(id.add(41))).mul(1.0)).mul(3.0).sub(1.0);
    const fig = lit.mul(step(tf, tHit)).mul(step(abs(pf.x.sub(px)), 0.07)).mul(step(pf.y, 0.82)).mul(step(0.2, pf.y)).mul(step(0.55, h1(id.add(floor(time.mul(0.05)).mul(0.71)))));
    room = mix(room, room.mul(0.15), fig);
    // blinds / curtains on the window plane at a random drop
    const drop = h1(id.add(51)).mul(0.85);
    const shade = step(float(1).sub(drop), wuv.y);
    const blinds = mix(vec3(0.72, 0.66, 0.5), vec3(0.6, 0.38, 0.26), step(0.5, h1(id.add(52))));
    const slats = mix(step(0.5, fract(wuv.y.mul(28))).mul(0.15).add(0.85), float(0.925), smoothstep(0.02, 0.05, fwidth(wuv.y)));
    const shadeLit = blinds.mul(slats).mul(lampLight.mul(0.6).add(ambientNight).add(dayIn.mul(1.5)).add(tvLight.mul(0.3)));
    room = mix(room, shadeLit, shade);
    // AC unit in ~1 window in 6: lower 30% of the window
    const ac = step(h1(id.add(61)), 0.17).mul(step(wuv.y, 0.3)).mul(step(abs(wuv.x.sub(0.5)), 0.32));
    const grille = mix(step(0.5, fract(wuv.y.mul(40))).mul(0.2).add(0.8), float(0.9), smoothstep(0.015, 0.04, fwidth(wuv.y)));
    room = mix(room, vec3(0.6, 0.57, 0.5).mul(grille).mul(daylight.mul(0.8).add(0.1)), ac);
    return room;
  })();
}

/** Helper for builders: append one window quad (world space) with the attributes above. */
export function pushWindow(out: { position: number[]; normal: number[]; wuv: number[]; wtan: number[]; wdat: number[]; index: number[] },
  p0: [number, number, number], tan: [number, number, number], nrm: [number, number, number], w: number, h: number, dat: [number, number, number, number]) {
  const v = out.position.length / 3;
  for (const [a, b] of [[0, 0], [1, 0], [1, 1], [0, 1]]) {
    out.position.push(p0[0] + tan[0] * w * a + nrm[0] * 0.02, p0[1] + h * b, p0[2] + tan[2] * w * a + nrm[2] * 0.02);
    out.normal.push(...nrm); out.wuv.push(a, b); out.wtan.push(...tan); out.wdat.push(...dat);
  }
  // front face toward the normal
  const cx = tan[1] * 0 - tan[2] * 1, cz = tan[0] * 1 - tan[1] * 0; // tan x up
  if (cx * nrm[0] + cz * nrm[2] > 0) out.index.push(v, v + 1, v + 2, v, v + 2, v + 3); else out.index.push(v, v + 2, v + 1, v, v + 3, v + 2);
}

/** Shop kinds for the street-level shop glass (exteriors pack kindId into vertex colour b = 0.5 + kindId / 64, from
 *  public/data/interiors/slice_bays.json `kindId`). 0 = generic shop. Append only: ids are baked into exteriors' buffers. */
export const SHOP_KIND_ID: Record<string, number> = {
  bar: 1, barber: 2, beauty: 3, bodega: 4, clothing: 5, coffee_shop: 6, deli: 7, diner: 8, florist: 9, laundromat: 10, liquor: 11,
  newsstand: 12, office_lobby: 13, pawn: 14, pool_hall: 15, shoe_repair: 16, tailor: 17, 'interior.mad_telegraph': 18,
  'interior.mad_toy_center': 19, 'interior.mad_prow_cigar': 20, hardware: 21, jewelry: 22, drugstore: 23,
  wholesale: 24, services: 25, 'interior.western_reunion': 25, empty: 26, closing: 27, books: 28, records: 29,   // 30 and 31 are free; above that the vertex color has no room
};
// per kind: fluorescent (1) or incandescent (0); stock hue (rgb); counter depth (m); 0 = no counter (lobbies)
const KIND_FLUO = [0, 0, 1, 1, 1, 0, 1, 1, 1, 0, 1, 0, 1, 1, 0, 0, 0, 0, 1, 0, 0, 1, 0, 1, 1, 1, 0, 1, 0, 1];
const KIND_HUE: [number, number, number][] = [[0.6, 0.5, 0.4], [0.5, 0.3, 0.15], [0.7, 0.7, 0.72], [0.8, 0.6, 0.7], [0.85, 0.55, 0.25], [0.35, 0.4, 0.55], [0.55, 0.4, 0.3], [0.8, 0.7, 0.5], [0.7, 0.3, 0.25],
  [0.3, 0.6, 0.3], [0.85, 0.85, 0.85], [0.6, 0.45, 0.2], [0.85, 0.8, 0.65], [0.7, 0.65, 0.55], [0.75, 0.65, 0.3], [0.25, 0.4, 0.3], [0.45, 0.3, 0.2], [0.45, 0.4, 0.45], [0.55, 0.45, 0.3], [0.8, 0.3, 0.25], [0.55, 0.35, 0.2],
  [0.5, 0.5, 0.45], [0.8, 0.7, 0.4], [0.7, 0.75, 0.8], [0.45, 0.35, 0.25], [0.45, 0.45, 0.42], [0.35, 0.33, 0.3], [0.55, 0.45, 0.35], [0.35, 0.22, 0.14], [0.5, 0.3, 0.3]];
// what the walls carry (oversight: "bars on Broadway show grocery shelves"): 0 packaged goods, 1 bar (back bar and bottles on one side, paneling),
// 2 food counter (tile, a menu board), 3 barber and beauty (mirrors), 4 clothes on rails, 5 bottles, 6 magazines, 7 washers, 8 a hall for pool, 9 shoes,
// 10 bare plaster (an office, an emptied shop)
const KIND_WALL = [0, 1, 3, 3, 0, 4, 2, 0, 2, 2, 7, 5, 6, 2, 0, 8, 9, 4, 2, 0, 6, 0, 0, 0, 0, 10, 10, 0, 0, 6];
const KIND_COUNTER = [2.4, 2.8, 0, 0, 2.2, 3.2, 2.0, 2.4, 2.6, 2.2, 0, 2.4, 1.4, 0, 2.6, 0, 2.0, 2.8, 6.2, 0, 2.4, 2.6, 2.4, 3.0, 3.0, 2.2, 0, 2.6, 2.8, 3.0];

/**
 * A street-level shop seen through its glass (exteriors' shop bays with no live interior; oversight 17 Dec: "flat
 * boxes"): a box trace in the bay's tangent space through a 6-8 m deep, 3.1 m high room the width of the bay (plus a
 * little), with a dark back wall, stocked shelving to 2.2 m on the side and back walls (hashed stock in the kind's palette),
 * a counter across the room at the kind's depth with goods on top, a lino or board floor, the ceiling with its lamp
 * strip. Lit by ceiling lamps when open (warm incandescent or cool fluorescent by kind), with a falloff into depth; a dim
 * night light when shut; daylight from the front. Returns the radiance behind the glass (exteriors add Fresnel and grime).
 *   px, py   the point on the glass in metres: along the bay from its centre, up from the bulkhead (y = 0 at 0.55 m)
 *   view     tangent-space view direction (x along the facade, y up, z into the room), normalised
 *   halfW    half the bay's glass width (m)      seed  0..1 per bay      kind  SHOP_KIND_ID (float)
 *   lit      0..1 (shop open and powered)        daylight 0..1
 */
export function shopRoomNode(o: { px: N; py: N; view: N; halfW: N; seed: N; kind: N; lit: N; daylight: N; /** glass reflection over the room (default 1; 0 if the caller layers its own) */ glass?: N;
  /** py of the bottom of the glass (default 0): the display bed sits on it, the floor 0.55 m below */ sill?: N; /** py of the top of the glass (default 2.4): the ceiling clears it */ top?: N;
  /** the sky radiance seen in the upper glass (vec3; the engine's env/sky probe); a daylight gradient if absent */ sky?: N }): N {
  return Fn(() => {
    const { px, py, view, halfW, seed, kind, lit, daylight } = o, glassAmt = o.glass ?? float(1);
    // a bay with no slice kind (0) stands in for a seeded general-store kind, so a block never repeats one hero (oversight v4)
    const k0 = floor(kind.add(0.5)), FALL = FALLBACK_KINDS, fi = floor(h1(seed.add(61)).mul(FALL.length));
    let fk: N = float(FALL[0]); for (let i = 1; i < FALL.length; i++) fk = select(fi.equal(i), float(FALL[i]), fk);
    const k = select(k0.equal(0), fk, k0);
    const pick = <T,>(arr: T[], f: (v: T) => N): N => { let r: N = f(arr[0]); for (let i = 1; i < arr.length; i++) r = select(k.equal(i), f(arr[i]), r); return r; };
    // 13 office_lobby, a building's entrance hall (oversight: "store shelves behind hotel and lobby doors"): no stock, no counter
    const hall = step(abs(k.sub(13)), 0.5), shop = float(1).sub(hall);
    const fluo = pick(KIND_FLUO, (v) => float(v)), hue = pick(KIND_HUE, (v) => vec3(v[0], v[1], v[2])), cz = pick(KIND_COUNTER, (v) => float(v));
    const sill = o.sill ?? float(0), gTop = o.top ?? float(2.4);
    const D = float(6).add(h1(seed.add(2)).mul(2)), HW = halfW.add(0.6), Y0 = sill.sub(0.55), Y1 = max(sill.add(2.55), gTop.add(0.15));
    const dir = vec3(view.x, view.y, max(view.z, 0.04));
    const org = vec3(px, py, 0);
    // v5.1 (exteriors: sparkle on the goods and halos in the reflection on WebGL2/SwiftShader, where the traced uvs give
    // the sampler no usable derivatives): mip levels come from the real distance instead. A screen pixel spans ~PIX m per
    // metre of path; lodAt(t, texels per metre) is the level whose texels match the footprint at trace depth t.
    const viewDist = cameraPosition.sub(positionWorld).length(), PIX = 0.0013;
    const lodAt = (t: N, tpm: number) => max(float(0), viewDist.add(t).mul(PIX * tpm).log2().add(0.9));   // v5.2: +0.9 (exteriors: faint dotted edges left on a dress form)
    // room faces
    const tSide = select(dir.x.greaterThan(0), HW.sub(org.x), HW.negate().sub(org.x)).div(dir.x.add(select(dir.x.greaterThan(0), 1e-4, -1e-4)));
    const tFloorCeil = select(dir.y.greaterThan(0), Y1.sub(org.y), Y0.sub(org.y)).div(dir.y.add(select(dir.y.greaterThan(0), 1e-4, -1e-4)));
    const tBack = D.div(dir.z);
    // the counter: a box face at depth cz, from the floor to 1.0 m, across the middle 80% of the room; its top
    const hasC = step(0.5, cz), tC = cz.div(dir.z), pC = org.add(dir.mul(tC));
    const cHit = hasC.mul(step(pC.y, Y0.add(1.0))).mul(step(abs(pC.x), HW.mul(0.8)));   // y 0.45 = 1.0 m above floor (floor at -0.55)
    let tHit: N = min(min(tSide, tFloorCeil), tBack);
    tHit = select(cHit.greaterThan(0.5).and(tC.lessThan(tHit)), tC, tHit);
    const p = org.add(dir.mul(tHit));
    const onCounter = cHit.mul(step(abs(tHit.sub(tC)), 1e-3));
    const isBack = float(1).sub(onCounter).mul(step(abs(tHit.sub(tBack)), 1e-3));
    const isFloor = float(1).sub(onCounter).mul(step(abs(tHit.sub(tFloorCeil)), 1e-3)).mul(step(dir.y, 0));
    const isCeil = float(1).sub(onCounter).mul(step(abs(tHit.sub(tFloorCeil)), 1e-3)).mul(step(0, dir.y));
    const isSide = float(1).sub(onCounter).sub(isBack).sub(isFloor).sub(isCeil).clamp(0, 1);
    // surfaces: walls warm grey, back wall darker, floor lino checks or boards, ceiling pale
    const wall = mix(vec3(0.42, 0.38, 0.32), vec3(0.5, 0.5, 0.46), h1(seed.add(5))).mul(isBack.mul(0.7).add(isSide));
    const checks = step(0.5, fract(floor(p.x.mul(3.3)).add(floor(p.z.mul(3.3))).mul(0.5)));
    const floorC = mix(mix(vec3(0.3, 0.22, 0.15), vec3(0.35, 0.3, 0.26), fluo), vec3(0.55, 0.52, 0.48), checks.mul(fluo).mul(0.5)).mul(isFloor);
    const ceilC = vec3(0.6, 0.57, 0.5).mul(isCeil);
    let col: N = wall.add(floorC).add(ceilC);
    // the walls, by trade. One row of things in cells along the wall: cell width, shelf pitch, how high the things stand, how much of the
    // cell they fill; the trades differ in those numbers, in the colors and in which walls carry them
    const wc = pick(KIND_WALL, (v) => float(v)), is = (n: number) => step(abs(wc.sub(n)), 0.5), W = (v: number[], d: number) => { let q: N = float(d); for (let n = 0; n < v.length; n++) if (v[n] !== d) q = select(wc.sub(n).abs().lessThan(0.5), float(v[n]), q); return q; };
    const along = select(isSide.greaterThan(0.5), p.z, p.x), shelfY = p.y.sub(Y0), wallHit = isSide.add(isBack), barSide = select(h1(seed.add(43)).greaterThan(0.5), float(1), float(-1)), onBarSide = isSide.mul(step(0, p.x.mul(barSide)));
    const cw = W([0.18, 0.1, 0.18, 0.18, 0.075, 0.1, 0.24, 0.72, 0.18, 0.32], 0.18), pitch = W([0.4, 0.4, 0.4, 0.4, 1.25, 0.37, 0.33, 1.0, 0.4, 0.27], 0.4);
    const y0 = W([0, 1.0, 0, 0, 0.5, 0, 0, 0, 0, 0], 0), top = W([2.2, 2.0, 0, 0, 1.75, 2.2, 1.9, 1.0, 0, 1.9], 2.2), bottleish = is(1).add(is(5)).clamp(0, 1);
    const sy = shelfY.sub(y0), row = floor(sy.div(pitch)), cell = floor(along.div(cw)), h = h1(cell.add(row.mul(17.3)).add(seed.mul(91))), h2 = h1(cell.mul(3.1).add(row)), run = h1(floor(cell.div(4)).mul(5.7).add(row.mul(3.3)).add(seed.mul(13))), stockH = fract(sy.div(pitch)), cx = fract(along.div(cw)).sub(0.5).abs();
    const doorway = isBack.mul(step(abs(p.x), 0.5));   // the back wall's middle is a doorway to the stockroom
    const carries = select(is(1).greaterThan(0.5), onBarSide.mul(step(0.6, p.z)), wallHit.mul(float(1).sub(doorway)).mul(float(1).sub(is(10)))).mul(shop).mul(step(0, sy)).mul(step(shelfY, top)).mul(step(0.12, shelfY.add(is(7))));
    const high = select(bottleish.greaterThan(0.5), mix(0.68, 0.82, run), select(is(4).greaterThan(0.5), float(1), select(is(9).greaterThan(0.5), mix(0.34, 0.5, h), select(is(6).greaterThan(0.5), float(0.86), select(is(7).greaterThan(0.5), float(0.95), mix(0.45, 0.85, h))))));
    const halfFill = select(bottleish.greaterThan(0.5), mix(float(0.36), float(0.13), step(0.56, stockH.div(high))), select(is(4).greaterThan(0.5), float(0.46), float(0.485)));   // a bottle narrows to its neck
    const hem = select(is(4).greaterThan(0.5), step(h.mul(0.42), stockH), step(stockH, high)), stock = hem.mul(step(cx, halfFill)).mul(step(is(0).mul(0.15).add(0.06), h));
    const goods = hue.mul(mix(0.55, 1.25, h2)).add(vec3(h1(cell.add(1.7)), h1(cell.add(2.3)), h1(cell.add(3.9))).mul(0.18));
    const glassC = mix(mix(vec3(0.05, 0.1, 0.04), vec3(0.24, 0.11, 0.03), step(0.35, run)), vec3(0.42, 0.42, 0.38), step(0.82, run)), label = step(0.16, stockH).mul(step(stockH, 0.4)), bottleC = mix(glassC, mix(vec3(0.62, 0.56, 0.42), vec3(0.4, 0.09, 0.06), step(0.72, h1(run.mul(77)))), label);
    const cloth4 = mix(vec3(0.09, 0.09, 0.11), mix(vec3(0.3, 0.24, 0.17), vec3(0.34, 0.33, 0.32), step(0.5, h2)), h).mul(float(1).sub(cx.mul(1.1)));
    const mag = mix(mix(vec3(0.55, 0.1, 0.08), vec3(0.1, 0.17, 0.36), step(0.4, h)), vec3(0.66, 0.6, 0.44), step(0.7, h)).mul(mix(float(1), float(1.5), step(0.66, stockH).mul(step(stockH, 0.78)))), shoe = mix(vec3(0.06, 0.045, 0.04), vec3(0.24, 0.12, 0.06), step(0.45, h2));
    const drum = vec2(fract(along.div(cw)).sub(0.5).mul(0.72), shelfY.sub(0.5)).length(), washer = mix(vec3(0.62, 0.62, 0.58), mix(vec3(0.5, 0.52, 0.54), vec3(0.06, 0.07, 0.08), step(drum, 0.17)), step(drum, 0.21)).mul(mix(float(0.7), float(1), step(shelfY, 0.84)));
    const stockCol = select(bottleish.greaterThan(0.5), bottleC, select(is(4).greaterThan(0.5), cloth4, select(is(6).greaterThan(0.5), mag, select(is(9).greaterThan(0.5), shoe, select(is(7).greaterThan(0.5), washer, goods)))));
    const plank = step(0.92, stockH).mul(float(1).sub(is(7))).mul(mix(float(1), step(0.97, stockH), is(4)));
    // what stands behind the things: paneling in a bar and a pool hall with a mirror over the back bar, tile to 1.4 m where food is served, plaster elsewhere
    const board = step(0.03, fract(along.div(0.42))).mul(0.35).add(0.65), panel = vec3(0.17, 0.085, 0.045).mul(board).mul(mix(float(1), float(0.6), step(1.18, shelfY).mul(step(shelfY, 1.24)))), low = step(shelfY, 1.4);
    const tileJ = step(0.05, fract(along.div(0.108))).mul(step(0.05, fract(shelfY.div(0.108)))).mul(0.18).add(0.82), dado = mix(vec3(0.6, 0.57, 0.48), vec3(0.28, 0.42, 0.38), step(0.6, h1(seed.add(51)))).mul(tileJ);
    col = mix(col, panel, wallHit.mul(shop).mul(is(1).add(is(8))).mul(step(shelfY, 2.3))); col = mix(col, dado, wallHit.mul(shop).mul(is(2).add(is(3))).mul(low));
    col = mix(col, vec3(0.2, 0.19, 0.17), carries.mul(is(1)));   // the back bar's mirror, dim
    // mirrors over the chairs; a price board on the back wall of a counter place or a shop for hair
    const mir = isSide.mul(shop).mul(is(3)).mul(step(1.0, shelfY)).mul(step(shelfY, 1.95)), mf = fract(along.div(1.4)); col = mix(col, mix(vec3(0.2, 0.13, 0.08), vec3(0.5, 0.53, 0.52), step(0.08, mf).mul(step(mf, 0.92)).mul(step(1.05, shelfY)).mul(step(shelfY, 1.9))), mir);
    const bx = p.x.sub(1.2), brd = isBack.mul(shop).mul(is(2).add(is(3))).mul(step(abs(bx), 0.6)).mul(step(1.65, shelfY)).mul(step(shelfY, 2.35)), line = step(0.5, fract(shelfY.div(0.11))).mul(step(abs(bx), h1(row.add(floor(shelfY.div(0.11)))).mul(0.2).add(0.32))); col = mix(col, mix(vec3(0.035, 0.035, 0.03), vec3(0.55, 0.52, 0.42), line.mul(0.8)), brd);
    col = mix(col, mix(stockCol, vec3(0.3, 0.2, 0.13), plank), carries.mul(stock.add(plank).clamp(0, 1)));
    col = mix(col, vec3(0.05, 0.04, 0.035), isBack.mul(shop).mul(step(abs(p.x), 0.5)).mul(step(shelfY, 2.1)));   // the stockroom doorway
    // the hall: marble slabs to 2.1 m with thin joints and a dark base and cap, painted plaster over them, a terrazzo floor in
    // brass-edged squares, and on the back wall a pair of bronze elevator doors in a dark frame with the call light between them
    const slab = floor(along.div(1.1)), vein = h1(slab.add(seed.mul(37))).mul(0.12).add(sin(along.mul(5.3).add(shelfY.mul(3.1)).add(slab.mul(9))).mul(0.03)).add(0.9);
    const jointW = step(0.012, fract(along.div(1.1))).mul(0.35).add(0.65), marble = mix(vec3(0.5, 0.45, 0.37), vec3(0.4, 0.36, 0.33), step(0.5, h1(seed.add(29)))).mul(vein).mul(jointW);
    const trim = step(shelfY, 0.16).add(step(2.03, shelfY).mul(step(shelfY, 2.12))).clamp(0, 1), onWall = isSide.add(isBack).mul(hall);
    col = mix(col, mix(mix(marble, vec3(0.14, 0.11, 0.09), trim), vec3(0.5, 0.45, 0.35), step(2.12, shelfY)), onWall);
    const ex = abs(p.x).sub(0.85), leaf = abs(ex).sub(0.42), eF = onWall.mul(isBack).mul(step(abs(ex), 0.52)).mul(step(shelfY, 2.2)), eD = eF.mul(step(leaf, 0)).mul(step(shelfY, 2.08));
    col = mix(col, vec3(0.12, 0.09, 0.06), eF); col = mix(col, vec3(0.42, 0.29, 0.14).mul(step(0.012, abs(ex)).mul(0.6).add(0.4)).mul(mix(0.8, 1.1, step(0.5, fract(shelfY.mul(0.72))))), eD);
    const tileE = step(0.02, fract(p.x.div(0.9))).mul(step(0.02, fract(p.z.div(0.9)))); col = mix(col, mix(vec3(0.3, 0.22, 0.1), vec3(0.42, 0.38, 0.32), tileE), isFloor.mul(hall));
    // the counter: dark wood front with a lighter top band, a register or goods on top
    const cFront = mix(vec3(0.24, 0.15, 0.09), vec3(0.4, 0.3, 0.22), step(Y0.add(0.93), pC.y)).mul(mix(0.9, 1.05, step(0.5, fract(pC.x.mul(1.4)))));
    col = mix(col, cFront, onCounter);
    // light: ceiling lamps when open (falloff into depth), a dim night light when shut, daylight from the front
    const lh2 = h1(seed.add(73)), level = mix(float(0.7), float(1.15), h1(seed.add(79)));   // (the lamps over the window bed)
    const mood = h1(seed.add(71)), lampC = mix(mix(vec3(1.0, 0.74, 0.46), vec3(1.0, 0.62, 0.32), mood), mix(vec3(0.8, 0.9, 0.78), vec3(0.94, 0.9, 0.74), mood), fluo);   // no two shops bought the same tubes
    const depthFall = float(1).div(float(1).add(p.z.mul(0.34).pow(2)));
    const empty = step(abs(k.sub(KIND_EMPTY)), 0.5), closing = step(abs(k.sub(KIND_CLOSING)), 0.5), variant = floor(fract(seed).mul(WINDOW_VARIANTS));
    const open = lit.clamp(0, 1).mul(float(1).sub(empty.mul(0.9)));   // an emptied shop: one bulb at the back at most
    // by night (oversight, 25 Dec: "each window one flat gray-white box"): three lamps down the room, one of them often out, each lighting what is under
    // it; the corners and the ceiling between them stay dark. A shop that is shut (lit at a third) burns one bulb by the stockroom door; a jeweler and
    // a pawnbroker leave their cases half lit
    const cases = step(abs(k.sub(22)), 0.5).add(step(abs(k.sub(14)), 0.5)), shutK = float(1).sub(smoothstep(0.32, 0.5, lit)).mul(float(1).sub(cases.mul(0.45)));
    const lampAt = (zf: number, n: number) => { const on = step(0.2, h1(seed.add(n))).mul(0.85).add(0.15), q = p.sub(vec3((h1(seed.add(n + 3)) as N).sub(0.5).mul(HW).mul(0.7), Y1.sub(0.35), D.mul(zf))); return float(1).div(float(1).add(q.mul(vec3(0.9, 0.62, 1)).length().mul(mix(0.95, 0.7, fluo)).pow(2.4))).mul(on); };
    const corner = float(1).sub(smoothstep(HW.mul(0.45), HW, abs(p.x)).mul(0.45)).mul(float(1).sub(isCeil.mul(0.5)));
    const bulb = float(1).div(float(1).add(p.sub(vec3(HW.mul(0.35), Y1.sub(0.5), D.mul(0.86))).length().mul(1.15).pow(2.2)));
    const lampLight = lampC.mul(lampAt(0.2, 83).add(lampAt(0.5, 87)).add(lampAt(0.8, 91)).mul(corner).mul(mix(0.75, 1.15, mood)).add(0.045)).mul(open).mul(float(1).sub(shutK.mul(0.96))).add(vec3(1.0, 0.72, 0.42).mul(bulb.mul(0.42)).mul(shutK).mul(float(1).sub(empty)));
    const nightLight = vec3(0.05, 0.04, 0.03).mul(float(1).sub(open)).mul(depthFall);
    const dayIn = vec3(0.5, 0.48, 0.44).mul(daylight).mul(depthFall).mul(0.28);
    const lampTube = isCeil.mul(step(abs(p.x), 0.06)).mul(open).mul(mix(1.6, 2.4, fluo)).mul(float(1).sub(shutK));   // the lamp strip down the ceiling
    // ---- day depth (oversight 17 Dec, wu_facade: "grey, flat, no depth by day"; then "push the falloff, quite dark at the
    // back"). Window light dies fast into the room; the fixtures pool on the floor and walls below them (not on the
    // ceiling round them: exteriors' context frame had the bay tops near-white); the back half falls to a third
    const dayFall = exp(p.z.mul(-0.9)), sunPatch = isFloor.mul(smoothstep(1.4, 0.2, p.z)).mul(0.45);
    const dayIn2 = vec3(0.5, 0.48, 0.44).mul(daylight).mul(dayFall.mul(0.5).add(sunPatch));
    const pools = (zf: number) => float(1).div(float(1).add(p.sub(vec3(0, Y1.sub(0.15), D.mul(zf))).mul(vec3(1, 0.55, 1)).length().mul(1.5).pow(2)));
    const lampPools = lampC.mul(pools(0.22).add(pools(0.52)).add(pools(0.82)).mul(0.6).add(0.06)).mul(open).mul(float(1).sub(isCeil.mul(0.65)));
    const backDim = mix(float(1), float(0.4), smoothstep(D.mul(0.25), D.mul(0.9), p.z));   // v5: the mid-room a touch lifted (oversight: goods floating in a void)
    const dayMix = smoothstep(0.15, 0.7, daylight);   // by night the old lamp model stands (accepted), by day the depth model
    const tubeK = mix(float(1), float(0.55), dayMix);
    let room: N = mix(col.mul(lampLight.add(nightLight).add(dayIn)), col.mul(lampPools.add(nightLight).add(dayIn2)).mul(backDim), dayMix).add(lampC.mul(lampTube).mul(tubeK));
    // ---- the window display (oversight 17 Dec, v3: "one thin row repeated; real windows had 2-3 depths, 10 cm to 1.5 m,
    // a hero piece, price and sign cards, gaps; vary per bay"). A cloth-covered platform on the sill, 0.3 to 1.9 m in;
    // goods from the goods atlas stand on it in three rows (front small, middle, tall at the back), each row its own
    // scale, offset and gaps from the bay seed; a hero piece at double size off-centre; price cards along the front edge
    // and a sign card leaning on it. By day lit by the window (not emissive), by night silhouettes against the room.
    const atlas = goodsAtlas();
    if (atlas) {
      const vOf = (v: number[]) => { let q: N = float(v[0]); for (let i = 1; i < v.length; i++) q = select(variant.equal(i), float(v[i]), q); return q; };
      const cat = select(closing.greaterThan(0.5), vOf([3, 8, 11, 7]), pick(GOODS_CAT, (v) => float(v))), has = step(0.5, cat), bedY = sill.add(0.08), zF = float(0.3), zB = float(1.9);
      const RH = WIN_RH, PAD = WIN_PAD, AH = RH * WIN_ROWS, half = cat.sub(1).mod(2), sRow = floor(cat.sub(1).mul(0.5));
      const frontLit = daylight.mul(0.42).add(open.mul(mix(level.mul(select(lh2.lessThan(0.7), float(0.42), float(0.2))), float(0.1), dayMix)))   /* the lamps over the bed */.add(float(1).sub(daylight).mul(0.03));
      // the platform: its top (cloth, a fold every so often) and its front face down to the floor
      const tTop = bedY.sub(org.y).div(min(dir.y, float(-1e-4))), pT = org.add(dir.mul(tTop));
      const onTop = step(dir.y, -1e-4).mul(step(zF, pT.z)).mul(step(pT.z, zB)).mul(step(abs(pT.x), HW.sub(0.1))).mul(has);
      const tFr = zF.div(dir.z), pF = org.add(dir.mul(tFr)), onFront = step(pF.y, bedY).mul(step(Y0, pF.y)).mul(step(abs(pF.x), HW.sub(0.1))).mul(has);
      const cH = h1(seed.add(8.1)), cloth = select(cH.lessThan(0.25), vec3(0.24, 0.05, 0.06), select(cH.lessThan(0.5), vec3(0.08, 0.12, 0.2), select(cH.lessThan(0.75), vec3(0.1, 0.18, 0.1), vec3(0.3, 0.26, 0.2)))).mul(vec3(0.72, 0.72, 0.72)).add(0.012);   // crimson, navy, green or oatmeal per bay
      const tPlat = select(onFront.greaterThan(0.5), tFr, tTop), platHit = onFront.add(onTop).clamp(0, 1).mul(step(tPlat, tHit));
      const platC = cloth.mul(select(onFront.greaterThan(0.5), float(0.75), sin(pT.x.mul(17).add(pT.z.mul(5))).mul(0.06).add(1.0))).mul(frontLit.mul(1.4));
      room = mix(room, platC, platHit);
      let tCur: N = select(platHit.greaterThan(0.5), tPlat, tHit);
      // v4 (oversight: "confetti; real windows use 8-20 larger pieces, a hero 3-5x the rest, product scale, negative space;
      // neighbouring bays must differ"): goods at true scale (the atlas band is 1.2 m; bottles ~0.3 m, shoes ~0.3 m),
      // most of each row left empty, one hero piece from the atlas's hero row, the whole layout mirrored per bay
      const m = select(h1(seed.add(47)).greaterThan(0.5), float(1), float(-1));
      // four layouts: off-center with stock behind; the centerpiece in the middle, near the glass; two of them side by side; a wall of stock with it to one side
      const heroH = 1.4, heroW = heroH * ((WIN_W / WIN_CELLS) / (RH - 2 * PAD)), room1 = max(HW.sub(0.95), float(0.05)), heroX = vOf([0.4, 0, 0.5, -0.5]).mul(room1), heroZ = vOf([1.15, 0.8, 1.0, 1.25]);
      const row = (zd: number, uOff: N, keep: N, yOff: number, clearHero: boolean) => {
        const t = float(zd).div(dir.z), q = org.add(dir.mul(t)), b = bedY.add(yOff), xm = q.x;   // labels read right way round: only the hero and the sign mirror
        const vIn = q.y.sub(b).div(1.2).clamp(0, 1), cy = sRow.add(1).mul(RH).sub(PAD).sub(vIn.mul(RH - 2 * PAD));
        const u2 = fract(xm.div(2.0).add(uOff)).clamp(0.004, 0.996).add(half).mul(0.5), tg = texture(atlas, vec2(u2, float(1).sub(cy.div(AH)))).level(lodAt(t, 256 * goodsAtlasScale()));
        const seg = floor(xm.div(0.42).add(uOff.mul(9.5))), kept = step(h1(seg.add(seed.mul(53.1)).add(zd * 7)), keep.mul(float(1).sub(closing.mul(0.6))));
        let occ: N = smoothstep(0.35, 0.65, tg.a).mul(step(b, q.y)).mul(step(q.y, b.add(1.2))).mul(step(abs(q.x), HW.sub(0.2))).mul(kept).mul(has).mul(step(t, tCur));
        if (clearHero) occ = occ.mul(step(heroW * 0.6, abs(xm.sub(heroX.mul(m)))));
        room = mix(room, tg.rgb.mul(frontLit).mul(zd < 1 ? 1.0 : 0.85), occ);
        tCur = select(occ.greaterThan(0.5), t, tCur);
        if (yOff > 0) {   // the riser it stands on: a cloth-covered step, its top edge catching the light
          const rs = step(abs(q.x), HW.sub(0.2)).mul(has).mul(step(q.y, b)).mul(step(bedY, q.y)).mul(step(t, tCur));
          room = mix(room, cloth.mul(frontLit.mul(1.15)).mul(select(step(b.sub(0.015), q.y).greaterThan(0.5), float(1.3), float(0.85))), rs);
          tCur = select(rs.greaterThan(0.5), t, tCur);
        }
      };
      row(1.6, seed.mul(0.71), vOf([0.45, 0.6, 0.4, 0.95]), 0.3, false);   // the back riser, 0.3 m up
      // the hero piece: its own cell of the atlas's hero row, 1.4 m tall, off-centre (mirrored per bay)
      const cellAt = (idx: N, x: N, zd: N, on: N, gain: number) => {
        const t = zd.div(dir.z), q = org.add(dir.mul(t)), hu = q.x.sub(x).div(heroW).add(0.5), hr = floor(idx.div(WIN_CELLS)), hc = idx.sub(hr.mul(WIN_CELLS));
        const vIn = q.y.sub(bedY).div(heroH).clamp(0, 1), cy = hr.add(WIN_STOCK + 1).mul(RH).sub(PAD).sub(vIn.mul(RH - 2 * PAD));
        const tg = texture(atlas, vec2(hc.add(hu.clamp(0.02, 0.98)).div(WIN_CELLS), float(1).sub(cy.div(AH)))).level(lodAt(t, 78 * goodsAtlasScale()));
        const occ: N = smoothstep(0.35, 0.65, tg.a).mul(step(0, hu)).mul(step(hu, 1)).mul(step(bedY, q.y)).mul(step(q.y, bedY.add(heroH))).mul(on).mul(step(t, tCur));
        room = mix(room, tg.rgb.mul(frontLit).mul(gain), occ); tCur = select(occ.greaterThan(0.5), t, tCur); };
      const hero0 = cat.sub(1).mul(4);
      cellAt(hero0.add(variant.add(2).mod(4)), heroX.mul(m).negate(), float(1.05), has.mul(step(abs(variant.sub(2)), 0.5)).mul(step(1.25, HW)), 1.0);   // the second one, where there is room
      cellAt(hero0.add(variant), heroX.mul(m), heroZ, has, 1.05);
      // a closing sale's posters on the glass, a card in an emptied shop's window
      cellAt(float(POSTER_SALE), heroX.mul(m).negate().mul(0.9), float(0.06), closing, 1.3); cellAt(float(POSTER_RENT), heroX.mul(m).mul(0.6), float(0.05), empty, 1.3);
      row(0.62, seed.mul(0.91).add(0.63), vOf([0.4, 0.2, 0.3, 0.55]), 0, true);   // a few things at the front, clear of the hero
      // price cards by the front goods (white, a red figure line) and one sign card leaning on the bed, mirrored with the layout
      const tC2 = float(0.4).div(dir.z), qc = org.add(dir.mul(tC2)), xc = qc.x.mul(m), cell = floor(xc.div(0.55).add(seed.mul(5))), cx2 = fract(xc.div(0.55).add(seed.mul(5)));
      const card = step(0.62, h1(cell.add(seed.mul(17)))).mul(step(0.42, cx2)).mul(step(cx2, 0.6)).mul(step(bedY, qc.y)).mul(step(qc.y, bedY.add(0.05))).mul(has).mul(step(tC2, tCur));
      room = mix(room, mix(vec3(0.92, 0.9, 0.84), vec3(0.7, 0.1, 0.08), step(0.4, fract(qc.y.sub(bedY).div(0.05))).mul(step(fract(qc.y.sub(bedY).div(0.05)), 0.62))).mul(frontLit.mul(1.2)), card);
      const sX = heroX.negate().mul(0.8).add(mix(-0.3, 0.3, h1(seed.add(19)))).mul(m), tS = float(0.45).div(dir.z), qs = org.add(dir.mul(tS));
      const sv = qs.y.sub(bedY).div(0.2), su = qs.x.sub(sX).div(0.3).add(0.5);
      const sign = step(0, sv).mul(step(sv, 1)).mul(step(0, su)).mul(step(su, 1)).mul(has).mul(step(tS, tCur));
      const ink = step(0.55, sv).mul(step(sv, 0.75)).mul(step(0.1, su)).mul(step(su, 0.9)).add(step(0.3, sv).mul(step(sv, 0.42)).mul(step(0.2, su)).mul(step(su, 0.8)));
      const cardC = mix(vec3(0.94, 0.9, 0.78), vec3(0.95, 0.82, 0.3), step(0.5, h1(seed.add(23)))), inkC = mix(vec3(0.62, 0.08, 0.06), vec3(0.08, 0.1, 0.3), step(0.6, h1(seed.add(24))));
      room = mix(room, mix(cardC, inkC, ink.clamp(0, 1)).mul(frontLit.mul(1.25)), sign);
    }
    // an emptied shop's glass is soaped in swirls, thin where a hand has rubbed a hole to look in
    { const sq = vec2(px, py.sub(sill)).add(seed.mul(19)), sw = sin(sq.x.mul(7).add(sin(sq.y.mul(5)).mul(2.2)).add(sin(sq.x.mul(2.3).sub(sq.y.mul(3.1))).mul(3))).mul(0.5).add(0.5), hole = smoothstep(0.16, 0.34, vec2(px.sub(seed.sub(0.5).mul(halfW)), py.sub(sill.add(0.95))).length()); room = mix(room, vec3(0.5, 0.49, 0.46).mul(daylight.mul(0.5).add(0.02)), empty.mul(hole).mul(sw.mul(0.4).add(0.32))); }
    // bars, coffee shops and barbers hang a half curtain on a brass rail just inside the glass, from the sill to chest height
    { const hasQ = is(1).add(is(2)).add(is(3).mul(step(0.5, h1(seed.add(71))))).mul(shop).clamp(0, 1), tQ = float(0.12).div(dir.z), q = org.add(dir.mul(tQ)), yq = q.y.sub(sill), fold = sin(q.x.mul(58).add(sin(q.x.mul(13)).mul(2))).mul(0.22).add(0.78);
      const cH = h1(seed.add(8.7)), qc = select(is(1).greaterThan(0.5), mix(vec3(0.2, 0.05, 0.045), vec3(0.07, 0.1, 0.06), step(0.6, cH)), mix(vec3(0.5, 0.46, 0.37), vec3(0.42, 0.13, 0.09), step(0.65, cH)));
      const cl = step(select(is(1).greaterThan(0.5), float(0.02), float(0.32)), yq).mul(step(yq, 0.86)).mul(step(abs(q.x), HW.sub(0.62))), rail = step(0.86, yq).mul(step(yq, 0.878)).mul(step(abs(q.x), HW.sub(0.6)));
      // by day the street lights its face; by night the room glows through it
      const qLit = daylight.mul(0.42).add(open.mul(mix(level.mul(0.3), float(0.16), dayMix))).add(0.01); room = mix(room, qc.mul(fold).mul(qLit), cl.mul(hasQ)); room = mix(room, vec3(0.5, 0.36, 0.15).mul(qLit), rail.mul(hasQ)); }
    // ---- the glass (v5, oversight: "stop drawing the reflected facade per pixel; sample a pre-filtered, mipmapped
    // source"): the far side of the avenue (~30 m) from the pre-blurred street strip (goodsAtlas.streetStrip), trilinear
    // with a positive LOD bias (soft glass, no aliasing on WebGL2/SwiftShader or WebGPU); a hair of tilt per pane so the
    // image breaks between panes; the caller's sky (engine probe) replaces the strip's sky where given.
    const tO = float(30).div(dir.z), pane = floor(px.div(1.1)).add(seed.mul(31));
    const fy = py.sub(Y0).add(dir.y.add(h1(pane).sub(0.5).mul(0.02)).mul(tO)), fx = px.add(dir.x.mul(tO)).add(seed.mul(41.3));
    const st = streetStrip();
    const skyC = o.sky ?? mix(vec3(0.72, 0.8, 0.9), vec3(0.62, 0.72, 0.86), smoothstep(14, 40, fy));
    let refl: N = skyC;
    if (st) { const s4 = texture(st, vec2(fx.div(120), fy.div(30).clamp(0.002, 0.998))).level(max(float(2.5), viewDist.add(tO).mul(PIX * 17).log2().add(2.0)).add(Math.log2(streetStripWidth() / 2048)).max(0)); const isSky = smoothstep(22, 29, fy);
      refl = mix(s4.rgb.mul(1.05), o.sky ? skyC : s4.rgb.mul(1.05), isSky); }
    refl = refl.mul(mix(0.08, 1.0, daylight));
    const fres = mix(float(0.06), float(0.22), daylight).add(float(1).sub(dir.z).pow(2.5).mul(0.55)).clamp(0, 0.75).mul(glassAmt);
    // reflection adds light; the room is dimmed only a little, so dark reflections let it through
    return room.mul(float(1).sub(fres.mul(0.45))).add(refl.mul(fres));

  })();
}
