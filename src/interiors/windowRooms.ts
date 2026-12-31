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
  wholesale: 24, services: 25, 'interior.western_reunion': 25, empty: 26, closing: 27, books: 28, records: 29, menswear: 30,   // 31 is free; above that the vertex color has no room
};
// per kind: fluorescent (1) or incandescent (0); stock hue (rgb); counter depth (m); 0 = no counter (lobbies)
const KIND_FLUO = [0, 0, 1, 1, 1, 0, 1, 1, 1, 0, 1, 1, 1, 1, 0, 0, 0, 0, 1, 0, 0, 1, 0, 1, 1, 1, 0, 1, 0, 1, 1];
const KIND_HUE: [number, number, number][] = [[0.6, 0.5, 0.4], [0.5, 0.3, 0.15], [0.7, 0.7, 0.72], [0.8, 0.6, 0.7], [0.85, 0.55, 0.25], [0.35, 0.4, 0.55], [0.55, 0.4, 0.3], [0.8, 0.7, 0.5], [0.7, 0.3, 0.25],
  [0.3, 0.6, 0.3], [0.85, 0.85, 0.85], [0.6, 0.45, 0.2], [0.85, 0.8, 0.65], [0.7, 0.65, 0.55], [0.75, 0.65, 0.3], [0.25, 0.4, 0.3], [0.45, 0.3, 0.2], [0.45, 0.4, 0.45], [0.55, 0.45, 0.3], [0.8, 0.3, 0.25], [0.55, 0.35, 0.2],
  [0.5, 0.5, 0.45], [0.8, 0.7, 0.4], [0.7, 0.75, 0.8], [0.45, 0.35, 0.25], [0.45, 0.45, 0.42], [0.35, 0.33, 0.3], [0.55, 0.45, 0.35], [0.35, 0.22, 0.14], [0.5, 0.3, 0.3], [0.38, 0.34, 0.3]];
// what the walls carry (oversight: "bars on Broadway show grocery shelves"): 0 packaged goods, 1 bar (back bar and bottles on one side, paneling),
// 2 food counter (tile, a menu board), 3 barber and beauty (mirrors), 4 clothes on rails, 5 bottles, 6 magazines, 7 washers, 8 a hall for pool, 9 shoes,
// 10 bare plaster (an office, an emptied shop)
const KIND_WALL = [0, 1, 3, 3, 0, 4, 2, 0, 2, 2, 7, 5, 6, 2, 0, 8, 9, 4, 2, 0, 6, 0, 0, 0, 0, 10, 10, 0, 0, 6, 4];
const KIND_COUNTER = [2.4, 2.8, 0, 0, 2.2, 3.2, 2.0, 2.4, 2.6, 2.2, 0, 2.4, 1.4, 0, 2.6, 0, 2.0, 2.8, 6.2, 0, 2.4, 2.6, 2.4, 3.0, 3.0, 2.2, 0, 2.6, 2.8, 3.0, 2.8];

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
    const { px, py, view, halfW, kind, lit, daylight } = o, /* comes interpolated: its last digits differ from pixel to pixel, and a hash near its threshold broke into speckles */ seed = floor(o.seed.mul(1009).add(0.5)).div(1009), glassAmt = o.glass ?? float(1);
    // a bay with no slice kind (0) stands in for a seeded general-store kind, so a block never repeats one hero (oversight v4)
    const k0 = floor(kind.add(0.5)), FALL = FALLBACK_KINDS, fi = floor(h1(seed.add(61)).mul(FALL.length));
    let fk: N = float(FALL[0]); for (let i = 1; i < FALL.length; i++) fk = select(fi.equal(i), float(FALL[i]), fk);
    const k = select(k0.equal(0), fk, k0);
    const pick = <T,>(arr: T[], f: (v: T) => N): N => { let r: N = f(arr[0]); for (let i = 1; i < arr.length; i++) r = select(k.equal(i), f(arr[i]), r); return r; };
    // 13 office_lobby, a building's entrance hall (oversight: "store shelves behind hotel and lobby doors"): no stock, no counter
    const hall = step(abs(k.sub(13)), 0.5), shop = float(1).sub(hall);
    const fluo = pick(KIND_FLUO, (v) => float(v)), hue = pick(KIND_HUE, (v) => vec3(v[0], v[1], v[2])), cz = pick(KIND_COUNTER, (v) => float(v));
    const sill = o.sill ?? float(0), gTop = o.top ?? float(2.4);
    const lunch = step(abs(k.sub(6)), 0.5).add(step(abs(k.sub(8)), 0.5)), gems = step(abs(k.sub(22)), 0.5), hair = step(abs(k.sub(2.5)), 0.6), evening = float(1).sub(smoothstep(0.02, 0.12, daylight));   // a luncheonette's own room; a jeweler's spots; barbers and salons shut by night
    const D = select(lunch.greaterThan(0.5), float(5.2), float(6).add(h1(seed.add(2)).mul(2))), HW = halfW.add(0.6), Y0 = sill.sub(0.55), Y1 = max(sill.add(2.55), gTop.add(0.15));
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
    const hasC = step(0.5, cz).mul(float(1).sub(lunch)), tC = cz.div(dir.z), pC = org.add(dir.mul(tC));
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
    const cw = W([0.18, 0.1, 0.18, 0.18, 0.075, 0.1, 0.24, 0.72, 0.18, 0.32], 0.18), pitch = W([0.4, 0.4, 0.4, 0.4, 1.25, 0.34, 0.33, 1.0, 0.4, 0.27], 0.4);
    const y0 = W([0, 1.0, 0, 0, 0.5, 0, 0, 0, 0, 0], 0), top = W([2.2, 2.0, 0, 0, 1.75, 2.74, 1.9, 1.0, 0, 1.9], 2.2), bottleish = is(1).add(is(5)).clamp(0, 1);
    const sy = shelfY.sub(y0), row = floor(sy.div(pitch)), cell = floor(along.div(cw)), h = h1(cell.add(row.mul(17.3)).add(seed.mul(91))), h2 = h1(cell.mul(3.1).add(row)), run = h1(floor(cell.add(h1(row.mul(2.3).add(seed)).mul(7)).div(floor(h1(row.mul(5.1).add(seed.mul(3))).mul(3)).add(3))).mul(5.7).add(row.mul(3.3)).add(seed.mul(13))), stockH = fract(sy.div(pitch)), cx = fract(along.div(cw)).sub(0.5).abs();
    const doorway = isBack.mul(step(abs(p.x), 0.5));   // the back wall's middle is a doorway to the stockroom
    const carries = select(is(1).greaterThan(0.5), onBarSide.mul(step(0.6, p.z)), wallHit.mul(float(1).sub(doorway)).mul(float(1).sub(is(10)))).mul(shop).mul(step(0, sy)).mul(step(shelfY, top)).mul(step(0.12, shelfY.add(is(7))));
    // each run is one maker's bottle: tall and thin or short and wide, its own glass, its own label; here and there a carton stands in
    const s1 = h1(run.mul(131).add(0.7)), s2 = h1(run.mul(53).add(2.1)), carton = is(5).mul(step(0.9, h1(run.mul(29).add(5.3))));
    const high = select(bottleish.greaterThan(0.5), mix(mix(float(0.56), float(0.87), s1), float(0.66), carton), select(is(4).greaterThan(0.5), float(1), select(is(9).greaterThan(0.5), mix(0.34, 0.5, h), select(is(6).greaterThan(0.5), float(0.86), select(is(7).greaterThan(0.5), float(0.95), mix(0.45, 0.85, h))))));
    const halfFill = select(bottleish.greaterThan(0.5), mix(mix(mix(float(0.31), float(0.43), s2), mix(float(0.09), float(0.15), s1), step(mix(float(0.5), float(0.7), s2), stockH.div(high))).add(is(5).mul(0.04)), float(0.49), carton), select(is(4).greaterThan(0.5), float(0.46), float(0.485)));   // a bottle narrows to its neck
    const hem = select(is(4).greaterThan(0.5), step(h.mul(0.42), stockH), step(stockH, high)), stock = hem.mul(step(cx, halfFill)).mul(step(is(0).mul(0.15).add(0.06), h));
    const goods = hue.mul(mix(0.55, 1.25, h2)).add(vec3(h1(cell.add(1.7)), h1(cell.add(2.3)), h1(cell.add(3.9))).mul(0.18));
    const glassC = select(run.lessThan(0.3), vec3(0.05, 0.1, 0.04), select(run.lessThan(0.55), vec3(0.24, 0.11, 0.03), select(run.lessThan(0.72), vec3(0.42, 0.42, 0.38), select(run.lessThan(0.86), vec3(0.34, 0.2, 0.05), vec3(0.035, 0.035, 0.045)))));
    const lb = h1(run.mul(77)), l0 = mix(float(0.09), float(0.2), s2), l1 = l0.add(mix(float(0.13), float(0.3), s1)), label = step(l0, stockH).mul(step(stockH, l1)), type = step(stockH.sub(l0.add(l1).mul(0.5)).abs(), 0.022).mul(step(cx, 0.24));
    const labelC = select(lb.lessThan(0.32), vec3(0.62, 0.56, 0.42), select(lb.lessThan(0.48), vec3(0.68, 0.66, 0.6), select(lb.lessThan(0.62), vec3(0.4, 0.07, 0.05), select(lb.lessThan(0.76), vec3(0.045, 0.04, 0.04), select(lb.lessThan(0.9), vec3(0.46, 0.33, 0.1), vec3(0.08, 0.2, 0.11))))));
    const cap = step(high.sub(0.055), stockH), round = float(1).sub(cx.mul(cx).mul(3)).add(step(cx.sub(0.17).abs(), 0.025).mul(0.45)), boxC = vec3(0.34, 0.22, 0.11).mul(mix(float(1), float(0.45), step(stockH.sub(0.36).abs(), 0.07).mul(step(cx, 0.34)))).mul(float(1).sub(step(0.475, cx).mul(0.6)));
    const bottleC = mix(mix(mix(glassC, mix(labelC, select(labelC.x.greaterThan(0.3), vec3(0.1, 0.07, 0.05), vec3(0.5, 0.42, 0.24)), type), label), select(s2.greaterThan(0.5), vec3(0.42, 0.3, 0.09), vec3(0.3, 0.05, 0.04)), cap).mul(round), boxC, carton);
    const cloth4 = mix(vec3(0.09, 0.09, 0.11), mix(vec3(0.3, 0.24, 0.17), vec3(0.34, 0.33, 0.32), step(0.5, h2)), h).mul(float(1).sub(cx.mul(1.1)));
    const mag = mix(mix(vec3(0.55, 0.1, 0.08), vec3(0.1, 0.17, 0.36), step(0.4, h)), vec3(0.66, 0.6, 0.44), step(0.7, h)).mul(mix(float(1), float(1.5), step(0.66, stockH).mul(step(stockH, 0.78)))), shoe = mix(vec3(0.06, 0.045, 0.04), vec3(0.24, 0.12, 0.06), step(0.45, h2));
    const drum = vec2(fract(along.div(cw)).sub(0.5).mul(0.72), shelfY.sub(0.5)).length(), washer = mix(vec3(0.62, 0.62, 0.58), mix(vec3(0.5, 0.52, 0.54), vec3(0.06, 0.07, 0.08), step(drum, 0.17)), step(drum, 0.21)).mul(mix(float(0.7), float(1), step(shelfY, 0.84)));
    const stockCol = select(bottleish.greaterThan(0.5), bottleC, select(is(4).greaterThan(0.5), cloth4, select(is(6).greaterThan(0.5), mag, select(is(9).greaterThan(0.5), shoe, select(is(7).greaterThan(0.5), washer, goods)))));
    const plank = step(0.92, stockH).mul(float(1).sub(is(7))).mul(mix(float(1), step(0.97, stockH), is(4)));
    // what stands behind the things: paneling in a bar and a pool hall with a mirror over the back bar, tile to 1.4 m where food is served, plaster elsewhere
    const board = step(0.03, fract(along.div(0.42))).mul(0.35).add(0.65), panel = vec3(0.17, 0.085, 0.045).mul(board).mul(mix(float(1), float(0.6), step(1.18, shelfY).mul(step(shelfY, 1.24)))), low = step(shelfY, 1.4);
    const tileJ = step(0.05, fract(along.div(0.108))).mul(step(0.05, fract(shelfY.div(0.108)))).mul(0.18).add(0.82), dado = mix(vec3(0.6, 0.57, 0.48), vec3(0.28, 0.42, 0.38), step(0.6, h1(seed.add(51)))).mul(tileJ);
    col = mix(col, panel, wallHit.mul(shop).mul(is(1).add(is(8))).mul(step(shelfY, 2.3))); col = mix(col, dado, wallHit.mul(shop).mul(is(2).add(is(3))).mul(low));
    col = mix(col, bottleC.mul(0.42).add(0.012), carries.mul(is(5)).mul(step(stockH, 0.66)));   // a second row of bottles behind the first: no wall shows between them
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
    const lh = h1(seed.add(71)), lh2 = h1(seed.add(73)), level = mix(float(0.7), float(1.15), h1(seed.add(79)));   // (the lamps over the window bed)
    const mood = h1(seed.add(71)), lampC = mix(mix(vec3(1.0, 0.74, 0.46), vec3(1.0, 0.62, 0.32), mood), mix(vec3(0.8, 0.9, 0.78), vec3(0.94, 0.9, 0.74), mood), fluo);   // no two shops bought the same tubes
    const depthFall = float(1).div(float(1).add(p.z.mul(0.34).pow(2)));
    const empty = step(abs(k.sub(KIND_EMPTY)), 0.5), closing = step(abs(k.sub(KIND_CLOSING)), 0.5), variant = floor(fract(seed).mul(WINDOW_VARIANTS));
    const open = lit.clamp(0, 1).mul(float(1).sub(empty.mul(0.9))).mul(float(1).sub(evening.mul(hair).mul(0.86))).mul(float(1).sub(evening.mul(gems).mul(0.6)));   // an emptied shop: one bulb at the back at most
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
    const lampTube = isCeil.mul(step(abs(p.x), 0.06)).mul(open).mul(mix(1.6, 2.4, fluo)).mul(float(1).sub(shutK)).mul(float(1).sub(evening.mul(hair)));   // the lamp strip down the ceiling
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
    // ---- a luncheonette (oversight 30 Dec: "an empty box with a cake on a ledge"): counter across the room, stools before it, a pie case and
    // sugar and napkins on it, the back counter with the urn, cups on a shelf, the letter board over it, warm globes; cards on the glass
    { const rv: N = room.toVar(); If(lunch.greaterThan(0.5), () => {
      const CZ = 2.9, at = (z: number) => org.add(dir.mul(float(z).div(dir.z))), up = (q: N) => q.y.sub(Y0), inside = (q: N) => step(abs(q.x), HW).mul(step(Y0, q.y)).mul(step(q.y, Y1)), box = (v: N, a: number, b: number) => step(a, v).mul(step(v, b));
      const gN = max(float(1), floor(HW.mul(2).div(1.25))), gW = HW.mul(2).div(gN), gx = (x: N): N => fract(x.add(HW).div(gW)).sub(0.5).mul(gW), gy = Y1.sub(0.5), warm = mix(vec3(1.0, 0.72, 0.42), vec3(1.0, 0.8, 0.54), lh);
      const near = (q: N, z: N, gz: number) => float(1).div(float(1).add(vec2(gx(q.x).mul(0.45), z.sub(gz)).length().mul(1.15).pow(2)).add(q.y.sub(gy).mul(0.74).pow(2)));
      const dayK = smoothstep(0.15, 0.7, daylight), L = (q: N, z: N) => warm.mul(near(q, z, 1.5).add(near(q, z, 3.75)).add(0.06)).mul(open).mul(mix(level.mul(0.26).add(0.36), float(0.34), dayK)).add(vec3(0.5, 0.48, 0.44).mul(daylight).mul(exp(z.mul(-0.75))).mul(0.55)).add(vec3(0.02, 0.017, 0.014));
      const red = h1(seed.add(91)), seatC = select(red.lessThan(0.45), vec3(0.33, 0.045, 0.04), select(red.lessThan(0.75), vec3(0.09, 0.17, 0.13), vec3(0.36, 0.17, 0.07))), steel = vec3(0.42, 0.42, 0.41), cream = vec3(0.6, 0.55, 0.43);
      // walls: tile to 1.4 m with a colored band, painted plaster above; checked floor
      const yb = up(p), tile = cream.mul(tileJ), band = box(yb, 1.32, 1.42), wallC = mix(mix(vec3(0.55, 0.5, 0.36), tile, step(yb, 1.4)), seatC.mul(1.1), band);
      let c: N = select(isFloor.greaterThan(0.5), mix(vec3(0.42, 0.39, 0.33), vec3(0.13, 0.12, 0.11), checks), select(isCeil.greaterThan(0.5), vec3(0.5, 0.47, 0.4), wallC));
      // on the side walls a row of frames, each its own size and picture
      { const u = p.z.div(0.95), i = floor(u), hf = h1(i.mul(5.3).add(seed.mul(23)).add(p.x.sign())), w = mix(0.17, 0.33, hf), hh = mix(0.14, 0.26, h1(hf.mul(17))), du = fract(u).sub(0.5).mul(0.95).add(hf.sub(0.5).mul(0.15)), dv = yb.sub(mix(1.78, 1.95, h1(hf.mul(29)))), fm = isSide.mul(step(abs(du), w)).mul(step(abs(dv), hh)).mul(step(0.22, hf)), inn = step(abs(du), w.sub(0.022)).mul(step(abs(dv), hh.sub(0.022)));
        const pic = mix(mix(vec3(0.36, 0.38, 0.36), vec3(0.42, 0.33, 0.2), hf), vec3(0.12, 0.13, 0.1), step(dv.add(sin(du.mul(19).add(hf.mul(40))).mul(0.035)), hf.sub(0.5).mul(0.12))); c = mix(c, mix(vec3(0.07, 0.045, 0.03), mix(vec3(0.6, 0.56, 0.45), pic, step(abs(du), w.sub(0.055)).mul(step(abs(dv), hh.sub(0.055)))), inn), fm); }
      const bk = (m: N) => m.mul(isBack), x = p.x, cellB = floor(x.div(0.5)), hB = h1(cellB.add(seed.mul(7))), fx = fract(x.div(0.5)).sub(0.5).mul(0.5);
      c = mix(c, steel.mul(mix(0.6, 1.0, fract(x.div(0.8)).mul(step(0.03, fract(x.div(0.8)))))), bk(step(yb, 0.92)));
      // on the back counter: the urn with its two taps, a milk machine, stacked glasses, cereal boxes
      const ux = x.sub(HW.mul(lh2.sub(0.5))), urn = step(abs(ux), 0.2).mul(box(yb, 0.92, 1.56)).add(step(ux.mul(ux).div(0.04).add(yb.sub(1.56).mul(yb.sub(1.56)).div(0.016)), 1)).clamp(0, 1), urnC = steel.mul(cos(ux.mul(13)).mul(0.75).add(0.55).add(float(1).sub(smoothstep(0.0, 0.03, abs(ux.add(0.09)))).mul(1.6)));
      const stuffH = mix(float(0.12), float(0.38), hB), stuff = step(abs(fx), mix(0.09, 0.19, h1(hB.mul(31)))).mul(box(yb, 0.92, 1.4)).mul(step(yb, stuffH.add(0.92))).mul(step(0.18, hB)), stuffC = select(hB.lessThan(0.5), vec3(0.5, 0.52, 0.5).mul(step(0.25, fract(fx.mul(14))).mul(0.6).add(0.4)), select(hB.lessThan(0.75), mix(vec3(0.6, 0.32, 0.06), vec3(0.5, 0.06, 0.05), step(0.0, fx)), vec3(0.62, 0.6, 0.52)));
      c = mix(c, stuffC, bk(stuff)); const shelf = box(yb, 1.58, 1.62), cupX = fract(x.div(0.095)).sub(0.5).abs(), cups = box(yb, 1.62, 1.7).mul(step(cupX, 0.4)).mul(step(0.2, h1(floor(x.div(0.38)).add(seed))));
      c = mix(c, vec3(0.3, 0.3, 0.29), bk(shelf)); c = mix(c, vec3(0.7, 0.66, 0.55).mul(float(1.1).sub(cupX)), bk(cups)); c = mix(c, urnC, bk(urn));
      // the letter board: black, cream lines in columns with prices at their right, a red head line, a round soft drink sign at each end
      const bw = HW.mul(0.72), inB = step(abs(x), bw).mul(box(yb, 1.86, 2.5)), colW = 0.92, cxB = fract(x.div(colW)), rowB = floor(yb.div(0.068)), hL = h1(rowB.mul(3.7).add(floor(x.div(colW)).mul(11)).add(seed.mul(5))), ch = step(0.35, fract(x.div(0.021))).mul(0.55).add(0.45);
      const words = step(0.05, cxB).mul(step(cxB, hL.mul(0.34).add(0.3))).add(box(cxB, 0.8, 0.93)).clamp(0, 1).mul(box(fract(yb.div(0.068)), 0.25, 0.72)).mul(ch).mul(box(yb, 1.9, 2.33)), head = box(yb, 2.37, 2.46).mul(box(cxB, 0.12, 0.8)).mul(step(0.3, fract(x.div(0.05))));
      c = mix(c, vec3(0.3, 0.28, 0.24), bk(step(abs(x), bw.add(0.03)).mul(box(yb, 1.83, 2.53)))); c = mix(c, mix(mix(vec3(0.025, 0.025, 0.024), vec3(0.75, 0.7, 0.55), words), vec3(0.6, 0.12, 0.06), head), bk(inB));
      const disc = vec2(abs(x).sub(bw.add(0.02)), yb.sub(2.18)).length(); c = mix(c, mix(mix(vec3(0.5, 0.2, 0.03), vec3(0.62, 0.36, 0.06), step(fract(atan(yb.sub(2.18), abs(x).sub(bw.add(0.02))).div(0.785)), 0.88)), vec3(0.72, 0.67, 0.52), step(0.17, disc)), bk(step(disc, 0.26)));
      rv.assign(c.mul(L(p, p.z)).mul(select(isCeil.greaterThan(0.5), float(0.5), float(1))));
      const put = (col3: N, m: N) => rv.assign(mix(rv, col3, m)), globes = (z: number) => { const q = at(z), d = vec2(gx(q.x), q.y.sub(gy)).length(), g = step(d, 0.16).mul(inside(q)); put(vec3(0.16, 0.12, 0.07).mul(L(q, float(z))), step(abs(gx(q.x)), 0.011).mul(step(gy, q.y)).mul(inside(q)));
        put(warm.mul(mix(float(0.42).mul(daylight).add(0.03), float(1.55), open)).mul(float(1.04).sub(d.mul(1.6))), g); };
      globes(3.75);
      // on the counter
      { const z = CZ + 0.3, q = at(z), y = up(q).sub(1.02), l = L(q, float(z)), pcx = q.x.sub(HW.mul(select(lh2.greaterThan(0.5), float(-0.45), float(0.45)))), pc = step(abs(pcx), 0.42).mul(box(y, 0, 0.5)).mul(inside(q)), sh = fract(y.div(0.165)), pie = step(abs(fract(pcx.div(0.27)).sub(0.5)), 0.42).mul(box(sh, 0.08, 0.42)), pieC = mix(mix(vec3(0.55, 0.32, 0.11), vec3(0.45, 0.08, 0.05), step(0.55, h1(floor(pcx.div(0.27)).add(floor(y.div(0.165)).mul(3)).add(seed)))), vec3(0.75, 0.68, 0.5), step(0.3, sh));
        const rim = step(0.39, abs(pcx)).add(step(sh, 0.08)).add(step(0.47, y)).clamp(0, 1); put(mix(mix(mix(vec3(0.16, 0.14, 0.11), rv, 0.45), pieC.mul(l).mul(1.35), pie), steel.mul(l).mul(1.3), rim), pc);
        const cw2 = 0.62, i = floor(q.x.div(cw2)), u = fract(q.x.div(cw2)).sub(0.5).mul(cw2), nap = step(abs(u), 0.05).mul(box(y, 0, 0.12)), sug = step(abs(u.sub(0.12)), 0.032).mul(box(y, 0, 0.14)), must = step(abs(u.add(0.11)), float(0.026).sub(y.sub(0.1).max(0).mul(0.3))).mul(box(y, 0, 0.17)), off = float(1).sub(pc).mul(inside(q));
        put(steel.mul(l).mul(1.4), nap.mul(off)); put(mix(vec3(0.7, 0.68, 0.62), steel, step(0.11, y)).mul(l), sug.mul(off)); put(select(h1(i.add(seed)).greaterThan(0.5), vec3(0.6, 0.36, 0.03), vec3(0.45, 0.04, 0.03)).mul(l), must.mul(off)); }
      // the counter: top seen from the street in a narrow strip, steel edge, tiled or paneled front, a foot rail
      { const tT = Y0.add(1.02).sub(org.y).div(min(dir.y, float(-1e-4))), q = org.add(dir.mul(tT)); put(vec3(0.5, 0.44, 0.33).mul(L(q, q.z)), step(dir.y, -1e-4).mul(box(q.z, CZ, CZ + 0.62)).mul(step(abs(q.x), HW)));
        const f = at(CZ), y = up(f), pn = fract(f.x.div(0.62)), fr = mix(seatC.mul(0.8).add(0.03), cream.mul(0.85), step(0.5, h1(seed.add(97)))).mul(step(0.02, pn).mul(0.4).add(0.6)).mul(mix(0.55, 1, smoothstep(0.0, 0.5, y))); put(select(y.greaterThan(0.95), steel.mul(step(0.35, fract(y.div(0.022))).mul(0.7).add(0.6)), select(y.lessThan(0.12), vec3(0.03, 0.03, 0.03), fr)).mul(L(f, float(CZ))), step(y, 1.02).mul(inside(f))); }
      // stools: a padded round with a chrome band on a column and a wide foot
      { const z = CZ - 0.52, q = at(z), y = up(q), u = fract(q.x.div(0.62)).sub(0.5).mul(0.62), l = L(q, float(z)), foot = step(u.mul(u).div(0.034).add(y.mul(y).div(0.0016)), 1), post = step(abs(u), 0.034).mul(box(y, 0, 0.68)), bandS = step(abs(u), 0.175).mul(box(y, 0.68, 0.725)), pad = step(u.mul(u).div(0.034).add(y.sub(0.73).mul(y.sub(0.73)).div(0.0042)), 1).mul(step(0.725, y)), ins = inside(q);
        put(steel.mul(l).mul(cos(u.mul(60)).mul(0.5).add(0.7)), foot.add(post).clamp(0, 1).mul(ins)); put(steel.mul(l).mul(cos(u.mul(16)).mul(0.9).add(0.5)), bandS.mul(ins)); put(seatC.mul(l).mul(y.sub(0.73).mul(9).add(0.85)), pad.mul(ins)); }
      globes(1.5);
      // on the glass: a paper plate with today's special and two hand-lettered cards, stuck on a little crooked
      { const q = at(0.03), y = q.y.sub(sill), pl = vec2(q.x.sub(HW.mul(lh.sub(0.5)).mul(0.9)), y.sub(0.62)).length(), face = daylight.mul(0.4).add(open.mul(0.12)).add(0.015), scr = (u: N, v: N) => step(0.45, fract(v.mul(4))).mul(step(abs(u), h1(floor(v.mul(4)).add(seed.mul(9))).mul(0.2).add(0.2)));
        put(mix(vec3(0.75, 0.73, 0.68), vec3(0.45, 0.05, 0.04), scr(q.x.sub(HW.mul(lh.sub(0.5)).mul(0.9)).div(0.24), y.sub(0.62).div(0.2).add(0.5)).mul(step(pl, 0.09))).mul(face), step(pl, 0.125));
        for (const [sx, yy, tilt] of [[-0.62, 0.28, 0.06], [0.55, 0.36, -0.05]]) { const u = q.x.sub(HW.mul(sx)), v = y.sub(yy).add(u.mul(tilt)); put(mix(sx < 0 ? vec3(0.72, 0.68, 0.54) : vec3(0.76, 0.74, 0.7), sx < 0 ? vec3(0.06, 0.06, 0.12) : vec3(0.45, 0.05, 0.04), scr(u.div(0.3), v.div(0.2).add(0.5)).mul(step(abs(v), 0.085))).mul(face), step(abs(u), 0.15).mul(step(abs(v), 0.1))); } }
      }); room = rv; }
    // ---- a beauty salon and a barber's (oversight: "a grocer's pyramid of cans"): chairs in a row under chrome dryers, or barber's chairs before the
    // mirrors; tiled floor; on the sill a few spray cans and bottles
    { const rv: N = room.toVar(); If(hair.greaterThan(0.5), () => {
      const salon = step(2.5, k), at = (z: number) => org.add(dir.mul(float(z).div(dir.z))), up = (q: N) => q.y.sub(Y0), inside = (q: N) => step(abs(q.x), HW).mul(step(Y0, q.y)).mul(step(q.y, Y1)), box = (v: N, a: number, b: number) => step(a, v).mul(step(v, b)), put = (c: N, m: N) => rv.assign(mix(rv, c, m));
      const L = (z: number) => lampC.mul(open).mul(mix(level.mul(0.34).add(0.12), float(0.3), dayMix)).mul(float(1).div(float(1).add(Math.abs(z - 2.6) * 0.35))).add(vec3(0.5, 0.48, 0.44).mul(daylight).mul(Math.exp(-0.7 * z) * 0.6)).add(vec3(0.016, 0.014, 0.012)), hq = h1(seed.add(33)), vin = select(hq.lessThan(0.4), vec3(0.42, 0.13, 0.17), select(hq.lessThan(0.7), vec3(0.09, 0.22, 0.2), vec3(0.3, 0.2, 0.1))), steel = vec3(0.45, 0.45, 0.44);
      // the row at the back: a seat, its back, two arms; over each a dome on its arm (a barber's: a headrest and a round foot)
      const chair = (z: number, w: number, keep: number) => { const q = at(z), y = up(q), i = floor(q.x.div(w)), u = fract(q.x.div(w)).sub(0.5).mul(w), l = L(z), ins = inside(q).mul(step(keep, h1(i.add(seed.mul(7)).add(z)))), r2 = (cx: number, cy: number, rx: number, ry: number) => step(u.sub(cx).div(rx).pow(2).add(y.sub(cy).div(ry).pow(2)), 1);
        put(steel.mul(l).mul(cos(u.mul(30)).mul(0.4).add(0.7)), r2(0, 0.02, 0.24, 0.045).add(step(abs(u), 0.035).mul(box(y, 0.02, 0.42))).clamp(0, 1).mul(ins)); put(vin.mul(l).mul(y.sub(0.4).mul(0.5).add(0.72)), step(abs(u), 0.23).mul(box(y, 0.4, 0.55)).add(step(abs(u), float(0.21).sub(y.sub(0.95).max(0).mul(0.5))).mul(box(y, 0.55, 1.06))).clamp(0, 1).mul(ins));
        put(vin.mul(l).mul(0.5), step(abs(abs(u).sub(0.1)), 0.006).mul(box(y, 0.6, 1.0)).mul(ins)); put(steel.mul(l).mul(1.1), step(abs(abs(u).sub(0.25)), 0.02).mul(box(y, 0.6, 0.66)).add(step(abs(abs(u).sub(0.25)), 0.01).mul(box(y, 0.45, 0.6))).clamp(0, 1).mul(ins));
        const dome = r2(0, 1.4, 0.2, 0.21).mul(step(1.3, y)), arm = step(abs(u.sub(0.24)), 0.014).mul(box(y, 0.6, 1.5)).add(step(abs(y.sub(1.5)), 0.014).mul(box(u, 0.0, 0.25))).clamp(0, 1); put(steel.mul(l), arm.mul(ins).mul(salon)); put(steel.mul(l).mul(smoothstep(0.24, 0.0, abs(u.add(0.07))).mul(1.5).add(0.45)).add(l.mul(smoothstep(0.03, 0.01, abs(u.add(0.08)))).mul(0.5)), dome.mul(ins).mul(salon)); put(vec3(0.03, 0.03, 0.03), step(abs(u), 0.185).mul(box(y, 1.29, 1.325)).mul(ins).mul(salon));
        put(vin.mul(l).mul(1.1), step(abs(u), 0.1).mul(box(y, 1.08, 1.2)).mul(ins).mul(float(1).sub(salon))); };
      chair(3.6, 0.92, 0.12); chair(1.95, 1.5, 0.45);
      // the sill: spray cans, two or three heights, a gap, a sign
      { const q = at(0.35), y = q.y.sub(sill), c0 = HW.mul(select(hq.greaterThan(0.5), float(0.45), float(-0.45))), u = q.x.sub(c0), i = floor(u.div(0.075)), v = fract(u.div(0.075)).sub(0.5).abs(), hh = h1(i.add(seed.mul(3))).mul(0.07).add(0.13), face = daylight.mul(0.36).add(open.mul(0.13)).add(0.012), can = step(abs(u), 0.42).mul(step(v, select(y.greaterThan(hh.sub(0.03)), float(0.22), float(0.36)))).mul(box(y, 0, 1)).mul(step(y, hh)).mul(step(0.22, h1(i.mul(3.1).add(seed))));
        put(select(y.greaterThan(hh.sub(0.03)), vec3(0.6, 0.57, 0.5), select(h1(i.mul(1.7)).lessThan(0.5), mix(vec3(0.5, 0.16, 0.24), vec3(0.66, 0.6, 0.5), box(y, 0.04, 0.08)), mix(vec3(0.62, 0.5, 0.24), vec3(0.2, 0.09, 0.05), box(y, 0.05, 0.07)))).mul(face).mul(float(1.15).sub(v.mul(1.3))), can); }
      }); room = rv; }
    // ---- the window display (oversight 17 Dec, v3: "one thin row repeated; real windows had 2-3 depths, 10 cm to 1.5 m,
    // a hero piece, price and sign cards, gaps; vary per bay"). A cloth-covered platform on the sill, 0.3 to 1.9 m in;
    // goods from the goods atlas stand on it in three rows (front small, middle, tall at the back), each row its own
    // scale, offset and gaps from the bay seed; a hero piece at double size off-centre; price cards along the front edge
    // and a sign card leaning on it. By day lit by the window (not emissive), by night silhouettes against the room.
    const atlas = goodsAtlas();
    if (atlas) {
      const vOf = (v: number[]) => { let q: N = float(v[0]); for (let i = 1; i < v.length; i++) q = select(variant.equal(i), float(v[i]), q); return q; };
      const cat = select(closing.greaterThan(0.5), vOf([3, 8, 11, 7]), pick(GOODS_CAT, (v) => float(v))), has = step(0.5, cat).mul(float(1).sub(lunch)), bedY = sill.add(0.08), zF = float(0.3), zB = float(1.9);
      const RH = WIN_RH, PAD = WIN_PAD, AH = RH * WIN_ROWS, half = cat.sub(1).mod(2), sRow = floor(cat.sub(1).mul(0.5));
      const frontLit = daylight.mul(0.42).add(open.mul(mix(level.mul(select(lh2.lessThan(0.7), float(0.17), float(0.08))), float(0.1), dayMix)))   /* the lamps over the bed */.add(float(1).sub(daylight).mul(0.03)).add(evening.mul(gems).mul(lit).mul(cos(px.add(dir.x.mul(0.8)).mul(6.2832 / 0.95)).mul(0.5).add(0.5).pow(3)).mul(0.5));   // a jeweler's small spots, one by one on the velvet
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
    { const hasQ = is(1).add(is(2).mul(step(0.66, h1(seed.add(71))))).add(is(3).mul(step(0.5, h1(seed.add(71))))).mul(shop).clamp(0, 1), tQ = float(0.12).div(dir.z), q = org.add(dir.mul(tQ)), yq = q.y.sub(sill), fold = sin(q.x.mul(58).add(sin(q.x.mul(13)).mul(2))).mul(0.22).add(0.78);
      const cH = h1(seed.add(8.7)), qc = select(is(1).greaterThan(0.5), mix(vec3(0.2, 0.05, 0.045), vec3(0.07, 0.1, 0.06), step(0.6, cH)), mix(vec3(0.5, 0.46, 0.37), vec3(0.42, 0.13, 0.09), step(0.65, cH)));
      const cl = step(select(is(1).greaterThan(0.5), float(0.02), float(0.32)), yq).mul(step(yq, 0.86)).mul(step(abs(q.x), HW.sub(0.62))), rail = step(0.86, yq).mul(step(yq, 0.878)).mul(step(abs(q.x), HW.sub(0.6)));
      // by day the street lights its face; by night the room glows through it
      const qLit = daylight.mul(0.42).add(open.mul(mix(level.mul(0.11), float(0.16), dayMix))).add(0.01); room = mix(room, qc.mul(fold).mul(qLit), cl.mul(hasQ)); room = mix(room, vec3(0.5, 0.36, 0.15).mul(qLit), rail.mul(hasQ)); }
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
