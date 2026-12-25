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
import { texture, vec2, vec3, vec4, float, positionLocal, cameraPosition, modelWorldMatrixInverse, materialEmissive, mix, step, smoothstep, select, min, fract, floor, clamp, mx_noise_float } from 'three/tsl';

type N = any; // eslint-disable-line @typescript-eslint/no-explicit-any

/** Card-relative layout (metres). Rows: riders' centrelines in from the card; the box: far wall, ceiling, floor. */
export const BUS_CABIN = { nearRow: 0.36, farRowIn: 0.42, ceilAbove: 0.14, floorBelow: 0.62, pillar: 1.12, tubeIn: 0.22, dayLight: 0.28, nightLit: 1.8 };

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
  const coveCol: N = mix(vec3(0.62, 0.6, 0.54), card, cardIn);
  const frame: N = vec3(0.42, 0.42, 0.4);
  let wall: N = mix(panel, street, inWin);
  wall = mix(wall, frame, pil.mul(step(hy, float(winHi + 0.02))));
  wall = mix(wall, coveCol, cove);
  // ceiling: cream, a tube strip down each side over the seats (bright: they bloom at night), darkening to the far side
  const tube: N = smoothstep(float(0.05), float(0.025), hd.sub(C.tubeIn).abs()).add(smoothstep(float(0.05), float(0.025), hd.sub(depth - C.tubeIn).abs()));
  const ceil: N = mix(vec3(0.7, 0.68, 0.6), vec3(2.6, 2.5, 2.2), clamp(tube, 0, 1));
  // floor: ribbed black rubber, worn lighter down the aisle
  const rib: N = smoothstep(float(0.3), float(0.5), fract(hx.mul(28)).sub(0.5).abs());
  const aisle: N = smoothstep(float(0.5), float(0), hd.sub(depth / 2).abs());
  const floorC: N = vec3(0.07, 0.065, 0.06).mul(float(0.8).add(rib.mul(0.3))).add(vec3(0.05, 0.045, 0.04).mul(aisle));
  let col: N = wall.mul(isW).add(ceil.mul(isC)).add(floorC.mul(isF));
  // light falls off into the cabin from the tubes (a little: the cabin is evenly lit)
  col = col.mul(float(1).sub(clamp(hd.div(depth), 0, 1).mul(0.25)));
  // the rows over it, far then near
  const fr = row(far, depth - C.farRowIn), nr = row(near, C.nearRow);
  col = mix(col, fr.c, fr.a);
  col = mix(col, nr.c, nr.a);
  // by day the cabin only gets what comes in through the windows: about a quarter of the street's light on the
  // card (which is shaded as if it faced the street); at night the tubes light it (emissive, decals setLit)
  m.colorNode = col.mul(BUS_CABIN.dayLight);
  // the tubes stay on by day (a running coach), but against daylight they add little
  m.emissiveNode = col.mul(materialEmissive).mul(float(1).sub((cabinDaylightNode() as N).mul(0.8)));
  m.name = 'bus-cabin';
  return { material: m, textures: [near, far] };
}
