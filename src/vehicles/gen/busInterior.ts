/**
 * A coach's cabin behind its side glass on High and Ultra: interior mapping on the riders card instead of a flat
 * picture. The card (gen/body: 0.1 m inside each side's window run, facing out) becomes the window onto a box
 * that runs across the bus to the far side: the near seat row and the far seat row as parallax layers (the
 * riders on transparent), then the far wall with its windows, pillars and the ad-card cove, the ceiling with
 * its two tube strips, and the ribbed floor. Everything is solved per pixel from the view ray in the card's own
 * space (local +z out of the bus), so the rows slide against each other and the far windows as the camera moves,
 * with no geometry. Low and Medium keep the flat card (shared decal material).
 *
 * The rows are canvases today (decals riderRow); characters' baked seated-rider atlas replaces them later.
 */
import * as THREE from 'three/webgpu';
import { cabinDaylightNode } from './materials';
import { cross, normalWorld, positionWorld, sign, texture, vec2, vec3, vec4, float, positionLocal, cameraPosition, modelWorldMatrixInverse, materialEmissive, mix, step, smoothstep, select, min, fract, floor, clamp, mx_noise_float } from 'three/tsl';

type N = any; // eslint-disable-line @typescript-eslint/no-explicit-any

/** Card-relative layout (metres). Rows: riders' centrelines in from the card; the box: far wall, ceiling, floor. */
export const BUS_CABIN = { nearRow: 0.36, farRowIn: 0.42, ceilAbove: 0.14, floorBelow: 0.62, pillar: 1.12, tubeIn: 0.22, dayLight: 0.28, nightLit: 1.0 };
/** Night (look critic, 20:45): a dim cream ceiling, yellowed, and only the tubes in it bright. */
const CEIL = [0.27, 0.25, 0.19] as const, TUBES = [4.2, 4.0, 3.4] as const;

function rowTexture(c: HTMLCanvasElement) {
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  return t;
}

/**
 * The cabin material for one riders card `w`×`h`, `depth` across to the far side's card; `rows` are the near and
 * far seat rows on transparent (decals riderRow).
 * Opaque; emissive follows `emissiveIntensity` (decals setLit: dark by day, the tubes' glow at night).
 */
export function busInteriorMaterial(w: number, h: number, depth: number, rows: [HTMLCanvasElement, HTMLCanvasElement]): { material: THREE.MeshStandardNodeMaterial; textures: THREE.Texture[] } {
  const near = rowTexture(rows[0]), far = rowTexture(rows[1]);
  const C = BUS_CABIN;
  const m = new THREE.MeshStandardNodeMaterial({ roughness: 0.85, metalness: 0, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
  m.emissive = new THREE.Color(0xffffff); m.emissiveIntensity = 0;
  const P: N = positionLocal;
  const cam: N = (modelWorldMatrixInverse as N).mul(vec4(cameraPosition, 1)).xyz;
  const V: N = P.sub(cam).normalize();
  const vin: N = V.z.negate().max(1e-3); // metres in per unit of ray
  const W = float(w), H = float(h), D = float(depth);
  const yTop = h / 2 + C.ceilAbove, yBot = -h / 2 - C.floorBelow;
  // a row layer at `d` in: the hit's card uv, the row's colour and coverage (none past the card's ends)
  const row = (tex: THREE.Texture, d: number): { c: N; a: N } => {
    const t: N = float(d).div(vin);
    const u: N = P.x.add(V.x.mul(t)).div(W).add(0.5), v: N = P.y.add(V.y.mul(t)).div(H).add(0.5);
    const s: N = texture(tex, vec2(u.clamp(0.001, 0.999), v.clamp(0.001, 0.999)));
    const inside: N = step(float(0), u).mul(step(u, float(1))).mul(step(float(0), v)).mul(step(v, float(1)));
    return { c: s.rgb, a: s.a.mul(inside) };
  };
  // the box: the nearest of the far wall, the ceiling and the floor
  const BIG = float(1e4);
  const tW: N = D.div(vin);
  const tC: N = select(V.y.greaterThan(1e-4), float(yTop).sub(P.y).div(V.y.max(1e-4)), BIG);
  const tF: N = select(V.y.lessThan(-1e-4), float(yBot).sub(P.y).div(V.y.min(-1e-4)), BIG);
  const t: N = min(tW, min(tC, tF));
  const hx: N = P.x.add(V.x.mul(t)), hy: N = P.y.add(V.y.mul(t)), hd: N = vin.mul(t); // along the bus, up, in
  const isW: N = step(tW, t.add(1e-4)), isC: N = step(tC, t.add(1e-4)).mul(float(1).sub(isW));
  const isF: N = float(1).sub(isW).sub(isC).clamp(0, 1);
  // far wall: window band (the street beyond, dark, a little sky at the top), pillars, the cream panel under the
  // sill, and the ad-card cove above the windows (one card per bay, a period palette, no lettering)
  const winLo = -h / 2 + 0.04, winHi = h / 2 - 0.02;
  const bay: N = hx.div(C.pillar).add(0.5);
  const bf: N = fract(bay), bi: N = floor(bay);
  const pil: N = smoothstep(float(0.045), float(0.03), min(bf, float(1).sub(bf))); // a 9 cm pillar between bays
  const inWin: N = step(float(winLo), hy).mul(step(hy, float(winHi)));
  const sky: N = smoothstep(float(winLo), float(winHi), hy);
  const street: N = mix(vec3(0.05, 0.055, 0.06), vec3(0.2, 0.22, 0.24), sky.mul(sky));
  const panel: N = vec3(0.5, 0.48, 0.42).mul(float(0.85).add(mx_noise_float(vec3(hx.mul(3), hy.mul(3), 0)).mul(0.06)));
  const cove: N = step(float(winHi + 0.03), hy);
  const hsh: N = fract(bi.mul(12.9898).sin().mul(43758.5453));
  const card: N = mix(mix(vec3(0.72, 0.18, 0.12), vec3(0.85, 0.72, 0.3), step(float(0.33), hsh)), vec3(0.2, 0.36, 0.55), step(float(0.7), hsh));
  const cardIn: N = step(float(0.08), bf).mul(step(bf, float(0.92))).mul(cove).mul(step(hy, float(yTop - 0.03)));
  const coveCol: N = mix(vec3(0.3, 0.28, 0.22), card.mul(0.7), cardIn);
  const frame: N = vec3(0.42, 0.42, 0.4);
  const seen: N = inWin.mul(float(1).sub(pil)); // the street through the far windows: daylight, not lit by the cabin
  let wall: N = mix(panel, street, inWin);
  wall = mix(wall, frame, pil.mul(step(hy, float(winHi + 0.02))));
  wall = mix(wall, coveCol, cove);
  // ceiling: cream, a tube strip down each side over the seats (bright: they bloom at night), darkening to the far side
  const tube: N = smoothstep(float(0.05), float(0.025), hd.sub(C.tubeIn).abs()).add(smoothstep(float(0.05), float(0.025), hd.sub(depth - C.tubeIn).abs()));
  const ceil: N = mix(vec3(...CEIL), vec3(...TUBES), clamp(tube, 0, 1));
  // floor: ribbed black rubber, worn lighter down the aisle
  const rib: N = smoothstep(float(0.3), float(0.5), fract(hx.mul(28)).sub(0.5).abs());
  const aisle: N = smoothstep(float(0.5), float(0), hd.sub(depth / 2).abs());
  const floorC: N = vec3(0.07, 0.065, 0.06).mul(float(0.8).add(rib.mul(0.3))).add(vec3(0.05, 0.045, 0.04).mul(aisle));
  let col: N = wall.mul(isW).add(ceil.mul(isC)).add(floorC.mul(isF));
  // light falls off into the cabin from the tubes (a little: the cabin is evenly lit)
  col = col.mul(float(1).sub(clamp(hd.div(depth), 0, 1).mul(0.25)));
  // the rows over it, far then near
  const fr = row(far, depth - C.farRowIn), nr = row(near, C.nearRow);
  const out: N = seen.mul(isW).mul(float(1).sub(fr.a)).mul(float(1).sub(nr.a)).mul(cabinDaylightNode() as N);
  col = mix(col, fr.c, fr.a);
  col = mix(col, nr.c, nr.a);
  // by day the cabin only gets what comes in through the windows: about a quarter of the street's light on the
  // card (which is shaded as if it faced the street); at night the tubes light it (emissive, decals setLit)
  m.colorNode = mix(col.mul(BUS_CABIN.dayLight), mix(vec3(0.1, 0.1, 0.1), vec3(0.42, 0.46, 0.5), sky), out);
  // the tubes stay on by day (a running coach), but against daylight they add little
  m.emissiveNode = col.mul(materialEmissive).mul(float(1).sub((cabinDaylightNode() as N).mul(0.8)));
  m.name = 'bus-cabin';
  return { material: m, textures: [near, far] };
}

/**
 * The same cabin for a coach at mid distance (traffic's shared mesh), without textures: seat backs, riders, the far
 * windows with the street in them, ad cards and the ceiling tubes, solved from the view ray per pixel. `along` is the
 * position on the pane in metres (z on a side pane, x on the front and rear glass), `up` the height over the belt,
 * `nx`/`nz` the pane's normal in car space, `day` 0..1. `col` is lit by the street, `glow` is what the tubes light.
 */
export function busPane(along: N, up: N, nx: N, nz: N, day: N): { col: N; glow: N } {
  const side: N = step(float(0.5), nx.abs()), n: N = normalWorld, V: N = (positionWorld as N).sub(cameraPosition).normalize();
  const T: N = (cross(vec3(0, 1, 0), n) as N).normalize(), vin: N = V.dot(n).negate().max(0.06);
  const da: N = V.dot(T).mul(mix(sign(nz), sign(nx).negate(), side)).div(vin), dy: N = V.y.div(vin);
  const D: N = mix(float(10.5), float(2.3), side), TOP = 1.5, FLOOR = -0.45;
  const box: N = min(D, min(select(dy.greaterThan(1e-3), float(TOP).sub(up).max(0).div(dy.max(1e-3)), float(1e4)), select(dy.lessThan(-1e-3), float(FLOOR).sub(up).min(0).div(dy.min(-1e-3)), float(1e4))));
  // through the windshield or the rear glass the long side walls stand 1.15 m either side; without them a slanted look ran on through bay after bay
  const lat: N = mix(float(1.15).sub(along.mul(sign(da))).max(0.01).div(da.abs().max(1e-3)), float(1e4), side), d: N = min(box, lat);
  const isS: N = step(lat, box), hx: N = along.add(da.mul(d)), hy: N = up.add(dy.mul(d));
  const isW: N = step(D.sub(1e-3), d).max(isS), isC: N = float(1).sub(isW).mul(step(float(0), dy)), isF: N = float(1).sub(isW).sub(isC);
  const flank: N = side.max(isS), bay: N = mix(hx.div(1.1), mix(hx, d, isS).div(1.12), flank), bf: N = fract(bay), pil: N = smoothstep(float(0.05), float(0.03), min(bf, float(1).sub(bf)));
  const win: N = step(float(0.08), hy).mul(step(hy, float(1.1))).mul(float(1).sub(pil)).mul(isW);
  const h1: N = fract(floor(bay).mul(12.9898).sin().mul(43758.5453));
  const card: N = mix(mix(vec3(0.72, 0.18, 0.12), vec3(0.85, 0.72, 0.3), step(float(0.33), h1)), vec3(0.2, 0.36, 0.55), step(float(0.7), h1)).mul(0.6);
  const above: N = step(float(1.16), hy), wall: N = mix(mix(vec3(0.42, 0.4, 0.33), vec3(0.24, 0.22, 0.17), above), card, above.mul(step(float(0.08), bf)).mul(flank));
  const tube: N = mix(smoothstep(float(0.05), float(0.02), hx.abs().sub(0.8).abs()), smoothstep(float(0.05), float(0.02), d.sub(0.35).abs()).add(smoothstep(float(0.05), float(0.02), d.sub(1.95).abs())), side);
  const deep: N = float(1).sub(clamp(d.div(D), 0, 1).mul(0.35));
  let col: N = wall.mul(isW).add(mix(vec3(...CEIL), vec3(...TUBES), tube.min(1)).mul(isC)).add(vec3(0.08, 0.075, 0.07).mul(isF)).mul(deep).mul(float(1).sub(win));
  let open: N = win;
  const row = (at: N, seed: number, k: number) => {
    const x: N = along.add(da.mul(at)), a: N = x.div(0.78).add(seed), y: N = up.add(dy.mul(at)), c: N = floor(a), f: N = fract(a).sub(0.5).mul(0.78);
    const h: N = fract(c.add(seed * 7.3).mul(78.233).sin().mul(43758.5453)), on: N = step(float(0.45), h), aisle: N = mix(step(float(0.33), x.abs()), float(1), side); // some seats stay empty; from the ends the aisle is clear
    const up1: N = step(float(0.93), h).mul(0.5), tall: N = fract(h.mul(17.3)).sub(0.5).mul(0.13).add(up1); // one in a dozen stands, no two sit equally tall
    const lean: N = f.sub(h.sub(0.7).mul(0.16)), el = (w: number, y0: N, hh: N): N => { const p: N = lean.div(w), q: N = y.sub(y0).div(hh); return smoothstep(float(1.08), float(0.9), p.mul(p).add(q.mul(q))); };
    const seat: N = smoothstep(float(0.35), float(0.33), f.abs()).mul(smoothstep(float(0.3), float(0.28), y)), legs: N = smoothstep(float(0.15), float(0.13), lean.abs()).mul(smoothstep(float(0.62), float(0.58), y)).mul(step(float(0.93), h)), coat: N = el(0.2, tall.add(0.1), up1.mul(0.1).add(0.29)).max(legs).mul(on), head: N = el(0.1, tall.add(0.5), 0.13).mul(on);
    const cloth: N = mix(mix(vec3(0.3, 0.12, 0.09), vec3(0.12, 0.16, 0.24), step(float(0.6), h)), vec3(0.42, 0.34, 0.2), step(float(0.82), h));
    const skin: N = mix(vec3(0.4, 0.26, 0.18), vec3(0.1, 0.07, 0.05), smoothstep(float(0.5), float(0.6), y.add(h.mul(0.1)).add(lean.mul(0.8)))); // a face under dark hair
    const hit: N = seat.max(coat).max(head).mul(step(at, d.add(0.05))).mul(aisle);
    col = mix(col, mix(mix(vec3(0.07, 0.115, 0.06), cloth.mul(0.6), coat), skin.mul(0.7), head).mul(k).mul(smoothstep(float(-0.5), float(0.75), y).mul(0.9).add(0.25)), hit); open = open.mul(float(1).sub(hit));
  };
  row(mix(float(4.6), D.sub(0.5), side), 3, 0.75); row(mix(float(1.7), float(0.46), side), 0, 1);
  // the driver, behind the windshield on the left: gray-blue shirt, a cap, forearms to the big flat wheel
  const ax: N = along.add(da.mul(0.85)).add(0.74), ay: N = up.add(dy.mul(0.85)), oval = (x: N, y: N, w: number, hh: number): N => smoothstep(float(1.08), float(0.92), x.div(w).pow(2).add(y.div(hh).pow(2)));
  const face: N = oval(ax, ay.sub(0.55), 0.095, 0.125), shirt: N = oval(ax, ay.sub(0.12), 0.25, 0.31), rim: N = smoothstep(float(0.14), float(0.08), oval(ax, ay.add(0.02), 0.25, 0.09).sub(0.5).abs().sub(0.36));
  const at1: N = float(1).sub(side).mul(step(nz, float(0))).mul(step(float(0.85), d)), man: N = face.max(shirt).max(rim).mul(at1);
  col = mix(col, mix(mix(vec3(0.16, 0.19, 0.24), mix(vec3(0.34, 0.21, 0.14), vec3(0.03, 0.035, 0.05), step(float(0.6), ay)), face), vec3(0.02, 0.02, 0.02), rim), man); open = open.mul(float(1).sub(man));
  open = open.mul(day);
  const sky: N = mix(vec3(0.1, 0.1, 0.1), vec3(0.42, 0.46, 0.5), smoothstep(float(0.05), float(1.1), hy));
  return { col: mix(col.mul(BUS_CABIN.dayLight * 0.6), sky, open), glow: col.mul(0.72).mul(float(1).sub(day.mul(0.8))) };
}
