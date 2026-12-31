/**
 * Character materials (TSL node materials, WebGPU and WebGL2):
 *   - characterMaterial(): one shared material for skin, cloth, leather, eyes, teeth, lenses,
 *     metal and paper, switched by a per-vertex kind (see build/MeshBuilder.ts). Skin uses the
 *     subsurface approximation of MeshSSSNodeMaterial plus procedural tone variation, pores,
 *     age wrinkles, stubble, lips and sweat sheen. Cloth has procedural 1974 patterns evaluated
 *     on the rest-pose surface (no swimming), fade, dirt, hem dust and heat sweat darkening.
 *   - hairMaterial(): alpha-tested strand shells.
 * Per-vertex data means every character shares one compiled pipeline per material.
 */
import * as THREE from 'three/webgpu';
import { smoothPixel } from './perObject';
import { SkinNodeMaterial, catchDir, catchSize } from './skinLighting';
import { HairNodeMaterial } from './hairLighting';
import { eyeIsland, eyeColour } from '../heads/eyeUV';
import {
  attribute, positionGeometry, normalGeometry, texture, float, vec2, vec3, mix, smoothstep, step, fract, abs, sin, cos, Fn, If,
  mx_noise_float, mx_worley_noise_float, bumpMap, max, min, floor, dot, length, clamp, atan, pow, normalize, normalMap, normalView, fwidth, positionViewDirection, cameraWorldMatrix, log2,
  dFdx, dFdy, positionView, cameraViewMatrix, reflect, vec4, sqrt, normalViewGeometry, cross, sign, modelViewMatrix, tangentLocal,
  frontFacing, output,
} from 'three/tsl';
import { frameUniform } from '../../render/frameUniform';

/** Global character look controls (heat drives sweat; set by the engine's weather/time). */
export const charUniforms = {
  heat: frameUniform(0.7),
  wetness: frameUniform(0),
  time: frameUniform(0),
};

const KIND = { skin: 0, cloth: 1, leather: 2, eye: 3, teeth: 4, lens: 5, metal: 6, hosiery: 8, paper: 9, rubber: 10 };
/** ?oldeye: the eye before board 130 (procedural iris streaks, no lid shadow or catch-light) */
const OLD_COILY = typeof location !== 'undefined' && location.search.includes('oldcoily');
const OLD_EYE = typeof location !== 'undefined' && location.search.includes('oldeye');
const OLD_SCALP = typeof location !== 'undefined' && location.search.includes('oldscalp');
const OLD_SPECKLE = typeof location !== 'undefined' && location.search.includes('oldspeckle');
const OLD_CATCH = typeof location !== 'undefined' && location.search.includes('oldcatch');
/** melanin (1 - the tone's luminance) from which skin counts as dark, and its specular strength there (0.7 for the rest) */
/** 0..1: a shoe's upper where it bends, over the ball of the foot (rest pose, metres) */
const vamp = (p: any) => smoothstep(0.085, 0.105, p.z).mul(smoothstep(0.16, 0.135, p.z)).mul(smoothstep(0.03, 0.045, p.y)).mul(smoothstep(0.12, 0.1, p.y));
export const DEEP_SKIN = typeof location !== 'undefined' && location.search.includes('oldashen') ? [8, 9] : [0.5, 0.72], DEEP_SPEC = typeof location !== 'undefined' && location.search.includes('deepspec=') ? +new URLSearchParams(location.search).get('deepspec')! : 0.35;
/** ?oldskin: skin before board 131 (noise-bump pores, even sine forehead lines, no T-zone or eyelid tint) */
const OLD_SKIN = typeof location !== 'undefined' && location.search.includes('oldskin');

function luminance(c: any) { return dot(c, vec3(0.2126, 0.7152, 0.0722)); }

/**
 * Fabric detail height maps (CC0, Poly Haven; docs/CHARACTER_SOURCES.md), packed RGB:
 *   a: wool herringbone, denim twill, cotton jersey;  b: poplin, corduroy, leather grain.
 * Installed by the factory before materials are built (index.ts); without them the relief is flat.
 */
export const fabricMaps = { a: new THREE.Texture(), b: new THREE.Texture() };
for (const t of [fabricMaps.a, fabricMaps.b]) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.NoColorSpace; }
/** Install the loaded maps (the factory awaits them before any material is built). */
export function setFabricMaps(a: THREE.Texture, b: THREE.Texture) {
  for (const t of [a, b]) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.NoColorSpace; t.anisotropy = 4; t.needsUpdate = true; }
  fabricMaps.a = a; fabricMaps.b = b;
}
/**
 * Skin detail (MakeHuman CC0 skins, normalised to detail; tools/characters/build-skins.py): a
 * texture array sampled with the MakeHuman UVs (attribute uv1 = u, v, layer). High has 18 layers
 * (age × sex × ancestry), Low 6 (age × sex). Installed by the factory before materials are built.
 */
export const skinMaps = { strip: smoothPixel([128, 128, 128, 255]) as THREE.Texture, layers: 18 };
/** hands and forearms painted from anatomy (tools/characters/hand-skin.py): height, lightness, redness, palm. Not on Low */
export const handMap = { t: smoothPixel([128, 128, 128, 64], 'characters:hand skin') as THREE.Texture, on: false };
export function setHandMap(t: THREE.Texture) { handMap.t = t; handMap.on = true; }
export function setSkinMaps(strip: THREE.Texture, layers: number) { skinMaps.strip = strip; skinMaps.layers = layers; }
/** Real-world tile size of the scanned swatches (m). */
const FABRIC_TILE = 0.27;

/** Shared surface shading (colour, roughness, micro-relief) from the per-vertex material data.
 *  `tint` (crowds) recolours garment slots per instance. */
export function surfaceNodes(tint?: (col: any) => any) {
  const cA = attribute('cA', 'vec3'), cB = attribute('cB', 'vec3');
  const m0 = attribute('m0', 'vec4'), m1 = attribute('m1', 'vec4');
  const uvA = attribute('uv', 'vec2');
  const kind = floor(m1.x.add(0.5));
  const p = positionGeometry; // rest pose: patterns stick to the body
  // photographic skin detail (CC0 MakeHuman skins) through the MakeHuman UVs; sampled always (uniform control flow)
  const u1 = attribute('uv1', 'vec3');
  // tiles are stacked top to bottom; Low's 6 tiles are ancestry-averaged (layer / 3)
  const L = skinMaps.layers;
  // (TILE_EPS: with the T-zone mask at 0, all of the body and the hands, u1.z is a whole number, and interpolation left it a hair
  // under for some pixels: those read the neighbouring tile, a blocky weave over the skin in close-ups. ?oldtile)
  const TILE_EPS = typeof location !== 'undefined' && location.search.includes('oldtile') ? 0 : 0.04, uz = u1.z.add(TILE_EPS);
  const layer = (L < 18 ? floor(uz.sub(1).div(3)) : floor(uz.sub(1))).max(0);
  // u1.z's fraction: the T-zone mask x 0.9 (build/assemble.ts, face.ts faceMasks); skin's m0.w: the eyelid mask. (Two masks
  // packed in one fraction decoded wrong between vertices: triangular patches on the forehead)
  const tZone = fract(uz).sub(TILE_EPS).div(0.9).clamp(0, 1), lidM = m0.w.max(0);
  // skin's negative m0.w: the neck band under a baked (ICT) head (Character.ts, 0 far below → 1 at the stitch). There our
  // skin takes the head's seam colour flat: no strip detail, no tone noise, half the pores. The head's own band fades to
  // that same flat colour from above, so the two meet at one colour and one texture (the light band at the stitch, boards
  // 141-142, was our speckled, darker detail against the head's flattened seam colour)
  const neckBand = m0.w.negate().clamp(0, 1);
  // keep a 1-texel margin inside each tile so mips/filtering don't bleed between neighbours
  const tv = float(1).sub(u1.y).clamp(0.002, 0.998);
  // (two mips softer for the albedo detail: the strip's tiles carry pixel-level noise that read as speckle, not pores, at 85 mm,
  // seed 12's chin on board 133; the broad tone variation stays, the fine relief is the regional pores in the bump. ?oldspeckle)
  const skinTexN = texture(skinMaps.strip, vec2(u1.x, layer.add(tv).div(L)));
  const skinTex = (OLD_SPECKLE ? skinTexN : skinTexN.bias(float(2.2))).rgb.mul(2);
  // the default skins are smooth after normalisation: lift their contrast a little
  // luminance only (?skinrgb: the old RGB detail): the strip's colour drifted our body skin lighter and cooler than its tone,
  // a visible step against the baked heads' skin at the neck (lighting parity, oversight board 109: Albertine read (218,196,166)
  // albedo against her (216,179,140))
  const SKIN_RGB = typeof location !== 'undefined' && location.search.includes('skinrgb');
  const skinLum = dot(skinTex, vec3(0.2126, 0.7152, 0.0722));
  const skinDetail = mix(vec3(1), (SKIN_RGB ? skinTex : vec3(skinLum)).sub(1).mul(OLD_SPECKLE ? 1.8 : 1.4).add(1).max(0.2), step(0.5, u1.z).mul(0.9));

  // the hands' and forearms' own picture: both sides of the skin picture are mirrored, one painting serves the two (hand-skin.py says where)
  const OLD_HANDS = !handMap.on || !!tint || (typeof location !== 'undefined' && location.search.includes('oldhands'));
  const huH = float(0.5622).add(abs(u1.x.sub(0.5622))).sub(0.565).div(0.203), hvH = u1.y.sub(0.006).div(0.203), huA = float(0.3805).add(abs(u1.x.sub(0.3805))).sub(0.5).div(0.26), hvA = u1.y.sub(0.7).div(0.26);
  const inHand = step(0, huH).mul(step(huH, 1)).mul(step(0, hvH)).mul(step(hvH, 1)).mul(step(0.3614, u1.x)), inArm = step(0, huA).mul(step(huA, 1)).mul(step(0, hvA)).mul(step(hvA, 1)).mul(float(1).sub(inHand));
  const handUV = mix(vec2(huA, hvA.mul(0.5).add(0.5)), vec2(huH, hvH.mul(0.5)), inHand), onHand = inHand.add(inArm).mul(step(0.5, u1.z));
  const handTex: any = OLD_HANDS ? vec4(0.5, 0.5, 0.5, 0.25) : mix(vec4(0.5, 0.5, 0.5, 0.25), texture(handMap.t, handUV), onHand);

  // --- cloth patterns ------------------------------------------------------------------------
  // how much of a pattern's repeat one pixel covers: past about a third the hard-edged lines beat against the pixels (swirling
  // moiré over every pair of jeans at 2-8 m: oversight on the first street view), so they fade to their average colour
  const fpP = fwidth(p.x).add(fwidth(p.y)).add(fwidth(p.z)), nG = normalGeometry;
  const pattern = Fn(() => {
    const id = floor(m0.x.add(0.5));
    const sc = max(m0.y, 0.002);
    const col = vec3(cA).toVar();
    const around = atan(p.x, p.z).mul(0.16); // ≈ metres around the torso/limbs
    const u = p.x.add(p.z.mul(0.35)), v = p.y;
    If(id.equal(1), () => { col.assign(mix(cA, cB, step(0.5, fract(v.div(sc))))); }); // horizontal stripes
    If(id.equal(2), () => { col.assign(mix(cA, cB, step(0.62, fract(around.div(sc))))); }); // vertical stripes
    If(id.equal(3), () => { col.assign(mix(cA, cB, step(0.9, fract(around.div(sc))).mul(0.8))); }); // pinstripe
    If(id.equal(4), () => { // plaid: two overlapping stripe sets + a thin over-check
      const a = step(0.6, fract(v.div(sc))), b = step(0.6, fract(around.div(sc)));
      const thin = step(0.93, fract(v.div(sc).mul(2).add(0.3))).add(step(0.93, fract(around.div(sc).mul(2).add(0.3))));
      col.assign(mix(mix(cA, cB, a.add(b).mul(0.4)), cB.mul(0.6), min(thin, 1).mul(0.6)));
    });
    If(id.equal(5), () => { const a = step(0.5, fract(v.div(sc))), b = step(0.5, fract(around.div(sc))); col.assign(mix(cA, cB, abs(a.sub(b)))); });
    If(id.equal(6), () => { // houndstooth (approximate: check sheared along diagonals)
      const s1 = fract(v.div(sc).add(around.div(sc))), s2 = fract(v.div(sc).sub(around.div(sc)).mul(0.5));
      col.assign(mix(cA, cB, step(0.5, s1).mul(step(0.25, s2)).add(step(0.75, s2).mul(0.6))));
    });
    If(id.equal(7).or(id.equal(8)), () => { // paisley / floral: soft blobs with a darker core
      const w = mx_worley_noise_float(vec3(u, v, p.z).div(sc).mul(1.3));
      const blob = smoothstep(0.42, 0.3, w);
      const core = smoothstep(0.18, 0.1, w);
      const third = mix(cB, cA.mul(0.45), 0.5);
      col.assign(mix(mix(cA, cB, blob), third, core.mul(id.equal(8).select(0.8, 0.5))));
    });
    If(id.equal(9), () => { col.assign(cA.mul(mix(0.82, 1.0, step(0.5, fract(around.div(sc)))))); }); // rib knit
    If(id.equal(10), () => { const n = mx_noise_float(p.mul(900)); col.assign(mix(cA, cB, smoothstep(0.35, 0.8, n).mul(0.45))); }); // tweed / straw
    If(id.equal(11), () => { // denim twill: diagonal fine lines, white weft showing at wear points
      // (the lines run round each leg by the side the cloth faces, not by the angle about the body's middle, which bent them
      // into rings on the thighs)
      const side = abs(nG.x).greaterThan(abs(nG.z)).select(p.z, p.x);
      const tw = abs(fract(v.add(side).div(sc)).sub(0.5)).mul(2), near = smoothstep(0.5, 0.15, fpP.div(sc));
      const slub = mx_noise_float(p.mul(vec3(240, 16, 240))).mul(smoothstep(0.006, 0.002, fpP)); // uneven warp yarns
      const n = mx_noise_float(p.mul(vec3(14, 5, 14)));
      const c = cA.mul(tw.sub(0.5).mul(near).mul(0.3).add(1)).mul(slub.mul(0.14).add(1)).mul(n.mul(0.1).add(1)).toVar();
      // the felled side seams: a dark groove with a paler worn ridge beside it, down the outside and inside of each leg
      // (cB: the distance fore and aft of the leg's axis, metres x 6 + 0.5, and 1 on a leg: build/garments.ts denimSeam)
      const sm = abs(cB.x.sub(0.5).div(6)), leg = smoothstep(0.35, 0.6, abs(nG.x)).mul(cB.y).mul(smoothstep(0.012, 0.004, fpP));
      c.mulAssign(float(1).sub(smoothstep(0.003, 0.001, sm).mul(leg).mul(0.42)));
      c.addAssign(vec3(0.03, 0.034, 0.042).mul(smoothstep(0.003, 0.005, sm).mul(smoothstep(0.009, 0.006, sm))).mul(leg));
      col.assign(c);
    });
    If(id.equal(12), () => { // geometric 70s print: staggered diamond lattice with outlined centres (no rings/targets)
      const gy = v.div(sc), row = floor(gy);
      const gx = around.div(sc).add(row.mul(0.5));
      const d = abs(fract(gx).sub(0.5)).add(abs(fract(gy).sub(0.5)));
      const fill = smoothstep(0.3, 0.27, d), line = smoothstep(0.37, 0.39, d).mul(smoothstep(0.45, 0.43, d));
      col.assign(mix(mix(cA, cB, fill), cB.mul(0.55), line.mul(0.8)));
    });
    // the average colour of the hard-edged patterns, by the share of the second colour
    const share = id.equal(1).or(id.equal(5)).select(0.5, id.equal(2).select(0.38, id.equal(3).select(0.08, id.equal(4).select(0.32, id.equal(6).select(0.45, 0.4)))));
    const avg = id.equal(9).select(cA.mul(0.91), mix(cA, cB, share)), hard = id.greaterThan(0.5).and(id.lessThan(6.5)).or(id.equal(9)).or(id.equal(12));
    return mix(col, avg, smoothstep(0.35, 0.9, fpP.div(sc)).mul(float(hard.select(1, 0))));
  });

  // --- colour by kind ------------------------------------------------------------------------
  const nLow = mx_noise_float(p.mul(7));
  const nMid = mx_noise_float(p.mul(60));
  const nHi = mx_noise_float(p.mul(420));
  const color = Fn(() => {
    const c = vec3(cA).toVar();
    If(kind.equal(KIND.skin), () => {
      // tone variation, redness, lips, brows, stubble, freckles, age spots
      const melanin = m1.y;
      const base = cA.mul(mix(mix(0.94, 1.06, nLow), float(1), neckBand)).mul(mix(skinDetail, vec3(1), neckBand)).toVar();
      base.assign(mix(base, base.mul(vec3(1.06, 0.9, 0.9)), cB.x.mul(0.35).mul(smoothstep(0.3, 0.8, nLow))));
      const lips = m0.x;
      base.assign(mix(base, base.mul(vec3(0.78, 0.52, 0.52)).mul(mix(1.1, 0.85, melanin)), lips.mul(0.85)));
      // brows painted as short strokes (fine shells alias without TAA)
      const strokes = smoothstep(0.35, 0.7, mx_noise_float(vec3(p.x.mul(900), p.y.mul(260), p.z.mul(900))).mul(0.5).add(0.5));
      base.assign(mix(base, mix(base.mul(0.35), vec3(0.03, 0.025, 0.022), 0.6), m0.y.mul(mix(0.55, 0.95, strokes))));
      // (thresholded fine noise, where a pixel spans a few of its cells, aliased into pixel speckle: seed 12's cheeks and chin at
      // 85 mm, oversight on board 133. Each fades to its average coverage as the footprint grows: dots up close, a tint far off)
      const fpC = fwidth(p.x).add(fwidth(p.y)).add(fwidth(p.z));
      const aaT = (n: any, lo: number, hi: number, freq: number, cover: number) => OLD_SPECKLE ? smoothstep(lo, hi, n) : mix(smoothstep(lo, hi, n), float(cover), smoothstep(0.15, 0.6, fpC.mul(freq)));
      const stubble = m0.z.mul(aaT(nHi, 0.45, 0.75, 420, 0.22));
      base.assign(mix(base, vec3(0.06, 0.055, 0.06), stubble.mul(0.55)));
      // freckles: soft-edged, in clusters (denser over the nose and cheeks of a freckled face than a uniform dot field)
      const fCl = OLD_SPECKLE ? float(1) : smoothstep(-0.2, 0.5, mx_noise_float(p.mul(30))).mul(0.7).add(0.3);
      const freck = cB.y.mul(OLD_SPECKLE ? smoothstep(0.62, 0.72, mx_noise_float(p.mul(260))) : aaT(mx_noise_float(p.mul(260)), 0.45, 0.75, 260, 0.08).mul(fCl));
      base.assign(mix(base, base.mul(vec3(0.72, 0.56, 0.42)), freck));
      const spots = cB.z.mul(aaT(mx_noise_float(p.mul(55)), 0.66, 0.75, 55, 0.04));
      base.assign(mix(base, base.mul(vec3(0.75, 0.62, 0.5)), spots.mul(0.6)));
      // eyelids: a little pinker and darker than the cheek (thin skin over vessels), less pink on deep skin
      if (!OLD_SKIN) base.assign(mix(base, base.mul(mix(vec3(0.9, 0.8, 0.8), vec3(0.86, 0.8, 0.8), melanin)), lidM.mul(0.7)));
      if (!OLD_HANDS) {
        // knuckles redder and darker, veins cooler, palms paler: a deep skin's palms are far lighter than its backs, and its knuckles darker rather than red
        const red = handTex.z.sub(0.5).mul(2), palm = handTex.w.sub(0.25).div(0.75).clamp(0, 1);
        base.mulAssign(handTex.y.mul(2)); base.mulAssign(mix(vec3(1), mix(vec3(1.1, 0.72, 0.70), vec3(0.88, 0.76, 0.72), melanin), red.clamp(0, 1))); base.mulAssign(mix(vec3(1), vec3(0.80, 0.93, 0.98), red.negate().clamp(0, 1).mul(float(1).sub(melanin.mul(0.6)))));
        const pale = mix(base.mul(vec3(1.10, 0.98, 0.95)), mix(base, vec3(0.44, 0.25, 0.17), 0.62), smoothstep(0.45, 0.85, melanin)); base.assign(mix(base, pale, palm.mul(0.85)));
      }
      c.assign(base);
    });
    If(kind.equal(KIND.hosiery), () => {
      const sheer = m1.y;
      c.assign(mix(cA.mul(mix(0.94, 1.06, nLow)), cB, sheer.mul(0.55)).mul(mix(1, 0.92, sheer)));
    });
    If(kind.equal(KIND.cloth).or(kind.equal(KIND.leather)).or(kind.equal(KIND.rubber)), () => {
      const col = pattern().toVar();
      // fade: towards a chalky, slightly lighter grey; dirt: grime and dust
      const fade = m1.y;
      col.assign(mix(col, vec3(luminance(col)).mul(1.1).add(0.03), fade.mul(0.45)));
      const dirtN = smoothstep(0.35, 0.75, mx_noise_float(p.mul(22)));
      col.assign(mix(col, vec3(0.17, 0.14, 0.11), m1.z.mul(dirtN).mul(0.35)));
      // heat sweat: darker, irregular patches
      const sweat = m1.w.mul(charUniforms.heat).mul(smoothstep(0.25, 0.6, mx_noise_float(p.mul(9))));
      col.assign(col.mul(mix(1, 0.72, clamp(sweat, 0, 1))));
      // fabric micro-variation
      col.assign(col.mul(mix(0.95, 1.04, nHi)));
      c.assign(col);
    });
    If(kind.equal(KIND.eye), () => {
      const ang = m0.x, iris = m0.y, pupil = m0.z;
      const r = ang.div(iris);
      if (OLD_EYE) {
        const streak = mx_noise_float(vec3(atan(p.x.mul(1000), p.y.mul(1000)).mul(6), r.mul(4), 0));
        const irisCol = cA.mul(mix(0.55, 1.25, streak)).mul(mix(1.0, 0.6, smoothstep(0.75, 1.0, r)));
        const sclera = cB.mul(mix(1.0, 0.62, smoothstep(1.25, 2.3, r)));
        c.assign(mix(mix(vec3(0.01), irisCol, smoothstep(pupil.mul(0.95), pupil.mul(1.05), ang)), sclera, smoothstep(iris.mul(0.95), iris.mul(1.05), ang)));
      } else {
        // (oversight on board 127: the eyes read as black dots.) m1.y: up (-1..1), m1.z: toward the nose, at rest (assemble.ts eyes)
        const vy = m1.y, hn = m1.z, az = atan(vy, hn.add(1e-4));
        const ca = cos(az), sa = sin(az);
        // iris: radial fibres, a lighter warm collarette ring round the pupil, small dark crypts, a dark limbal ring
        const fib = mx_noise_float(vec3(ca.mul(9), sa.mul(9), r.mul(2.5))).mul(0.5).add(0.5);
        const fib2 = mx_noise_float(vec3(ca.mul(22), sa.mul(22), r.mul(6).add(3))).mul(0.5).add(0.5);
        const crypt = smoothstep(0.62, 0.72, mx_noise_float(vec3(ca.mul(14), sa.mul(14), r.mul(9).add(7))).mul(0.5).add(0.5));
        const collar = smoothstep(0.32, 0.42, r).mul(smoothstep(0.62, 0.5, r));
        const warm = cA.mul(1.5).add(vec3(0.05, 0.03, 0.008));
        const irisCol = mix(cA.mul(1.25), warm, collar.mul(0.55)).mul(mix(0.6, 1.3, fib)).mul(mix(0.85, 1.12, fib2)).mul(float(1).sub(crypt.mul(0.35)))
          .mul(mix(1.0, 0.32, smoothstep(0.8, 1.0, r)));
        // sclera: off-white, pinker and veined toward the corners, the caruncle's redness at the inner corner
        const vein = smoothstep(0.55, 0.75, mx_noise_float(vec3(ca.mul(5), sa.mul(5), r.mul(3))).mul(0.5).add(0.5)).mul(smoothstep(1.08, 1.35, r));
        const pink = cB.mul(vec3(1.0, 0.78, 0.74));
        const corner = smoothstep(0.3, 0.55, abs(hn)).mul(smoothstep(1.1, 1.4, r));
        let sclera = mix(cB, pink, vein.mul(0.5).add(corner.mul(0.5)).add(smoothstep(0.4, 0.6, hn).mul(0.45)).clamp(0, 1));
        // lid contact shadow: the upper lid's shadow across the top of the eye (and over the iris), a lighter one under the lower lid
        const lid = float(1).sub(smoothstep(0.02, 0.2, vy).mul(0.5)).sub(smoothstep(-0.1, -0.22, vy).mul(0.2));
        sclera = sclera.mul(mix(0.92, 0.66, smoothstep(1.05, 1.4, r)));
        const eyeC = mix(mix(vec3(0.008), irisCol, smoothstep(pupil.mul(0.92), pupil.mul(1.08), ang)), sclera, smoothstep(iris.mul(0.97), iris.mul(1.04), ang));
        c.assign(eyeC.mul(lid));
      }
    });
    If(kind.equal(KIND.lens), () => { // (dark glass mirrors what is before it: sky above, a pale band where street meets sky, dark below; flat gray it read as a disk of card)
      const ry: any = (positionViewDirection as any).negate().reflect(normalViewGeometry).transformDirection(cameraWorldMatrix).y;
      c.assign(mix(vec3(0.55, 0.6, 0.6), vec3(0.016, 0.017, 0.014).add(vec3(0.15, 0.17, 0.19).mul(smoothstep(0.02, 0.55, ry))).add(vec3(0.1, 0.095, 0.085).mul(smoothstep(-0.12, 0.0, ry)).mul(smoothstep(0.16, 0.03, ry))), m0.x)); });
    If(kind.equal(KIND.paper), () => { // newsprint: text columns on light paper
      const cols = step(0.08, fract(p.x.mul(40))).mul(step(0.5, fract(p.y.mul(400)))).mul(step(0.3, nMid));
      c.assign(mix(cA, cB, cols.mul(m1.y.greaterThan(0.15).select(0.55, 0))));
    });
    return c;
  });

  const roughness = Fn(() => {
    const r = float(m0.z).toVar();
    If(kind.equal(KIND.skin).or(kind.equal(KIND.hosiery)), () => {
      const oily = m1.w.mul(charUniforms.heat).mul(0.25);
      // never below 0.52: at 0.4 with the heat's sheen dark skin read as oiled plastic (Odessa, board 101)
      r.assign(mix(0.64, 0.54, m0.x).sub(oily.mul(0.5)).add(nHi.mul(0.06)).max(0.52));
      // the T-zone (forehead centre, nose) oilier and shinier; down to 0.44 there only
      if (!OLD_SKIN) r.assign(r.sub(tZone.mul(0.11)).max(mix(0.52, 0.44, tZone)));
    });
    If(kind.equal(KIND.cloth), () => { r.assign(mix(m0.z, 0.5, m0.w.mul(0.6)).add(m1.z.mul(0.1))); });
    If(kind.equal(KIND.leather), () => { r.assign(m0.z.add(vamp(p).mul(0.14)).add(m1.z.mul(smoothstep(0.4, 0.8, nMid)).mul(0.35))); });
    If(kind.equal(KIND.eye), () => { r.assign(0.06); });
    If(kind.equal(KIND.teeth), () => { r.assign(0.8); }); // (0.3: the sky's reflection off the teeth between resting lips read as a bared white line: board 119)
    If(kind.equal(KIND.lens), () => { r.assign(0.04); });
    return clamp(r.sub(charUniforms.wetness.mul(0.35)), 0.03, 1);
  });

  // --- micro relief: pores and wrinkles (skin), weave (cloth), grain (leather) ----------------
  // triplanar in bind space (no UVs on cut garments); sampled unconditionally (uniform control flow)
  const tq = p.div(FABRIC_TILE);
  const tw0 = pow(abs(normalGeometry), vec3(4)), tw = tw0.div(tw0.x.add(tw0.y).add(tw0.z).add(1e-5));
  const tri = (t: THREE.Texture) => texture(t, tq.yz).mul(tw.x).add(texture(t, tq.xz).mul(tw.y)).add(texture(t, tq.xy).mul(tw.z));
  const fa = tri(fabricMaps.a), fb = tri(fabricMaps.b);
  const pid = floor(m0.x.add(0.5));
  // which swatch a cloth uses: denim twill, wool (suitings, tweeds, checks), jersey (knits), else shirting poplin
  const wool = pid.equal(3).or(pid.equal(4)).or(pid.equal(5)).or(pid.equal(6)).or(pid.equal(10)).or(m0.z.greaterThan(0.6).and(m0.w.lessThan(0.2)).and(pid.equal(0)));
  const clothDetail = pid.equal(11).select(fa.y, wool.select(fa.x, pid.equal(9).select(fa.z, fb.x)));
  const height = Fn(() => {
    const h = float(0).toVar();
    If(kind.equal(KIND.skin), () => {
      const age = m1.z; // 0..1 (90 years)
      // detail fades out once it's under a pixel (else the derivative bump sparkles)
      const fp = fwidth(p.x).add(fwidth(p.y)).add(fwidth(p.z));
      // 1100/m (≈0.9 mm) and gone before a pixel covers ~0.3 mm a side: at 1600/m with the old fade the pores aliased into
      // grain on the neck and chest at 85 mm (Albertine's throat, board 104)
      // pores: small pits (cellular) over a fine grain, not the noise bumps that read as orange peel up close (oversight
      // on board 127); larger and deeper on the T-zone
      const poreF = mix(float(1300), float(1000), tZone);
      const pit = float(1).sub(smoothstep(0.0, 0.22, mx_worley_noise_float(p.mul(poreF))));
      const pores = OLD_SKIN ? mx_noise_float(p.mul(1100)).mul(0.25).mul(smoothstep(0.0009, 0.0003, fp))
        : pit.mul(-0.32).mul(mix(0.7, 1.2, tZone)).add(mx_noise_float(p.mul(2600)).mul(0.05)).mul(smoothstep(0.0009, 0.0003, fp));
      // forehead lines: a few uneven grooves, the phase warped and each line broken along its length (the even sine read as
      // painted horizontal stripes)
      const fWarp = mx_noise_float(vec3(p.x.mul(30), p.y.mul(12), 3)).mul(2.2);
      const fLine = OLD_SKIN ? sin(p.y.mul(900)).mul(0.5).add(0.5) : pow(abs(sin(p.y.mul(620).add(fWarp))), float(5)).mul(smoothstep(0.35, 0.7, mx_noise_float(vec3(p.x.mul(22), p.y.mul(60), 9)).mul(0.5).add(0.5))).mul(-1).add(1);
      const forehead = uvA.x.mul(smoothstep(0.35, 0.8, age)).mul(fLine).mul(OLD_SKIN ? 1 : 0.6);
      const crows = uvA.y.mul(smoothstep(0.3, 0.75, age)).mul(sin(atan(p.y.mul(100), abs(p.x).mul(100)).mul(40)).mul(0.5).add(0.5));
      // (mm to this height's unit, 0.6 mm; veins, tendons and wrinkles stand out more with the years)
      const handH = handTex.x.sub(0.5).mul(2.4 / 0.6).mul(mix(float(0.75), float(1.35), smoothstep(0.25, 0.75, age))).mul(smoothstep(0.004, 0.0012, fp));
      h.assign(pores.mul(float(1).sub(neckBand.mul(0.5))).mul(OLD_HANDS ? float(1) : float(1).sub(onHand.mul(0.85))).add(forehead.mul(0.9)).add(crows.mul(0.7)).add(nMid.mul(0.15).mul(age)).add(OLD_HANDS ? float(0) : handH));
    });
    If(kind.equal(KIND.cloth), () => {
      // creases where garments bend (uv from the builder: strength, ring coordinate): broken,
      // uneven ridges rather than perfect rings
      const ring = sin(uvA.y.mul(170).add(mx_noise_float(p.mul(40)).mul(3.5))).mul(0.5).add(0.5);
      const creases = uvA.x.mul(ring.pow(3)).mul(smoothstep(-0.2, 0.4, mx_noise_float(p.mul(18))));
      const fp = fwidth(p.x).add(fwidth(p.y)).add(fwidth(p.z));
      h.assign(clothDetail.mul(0.85).mul(smoothstep(0.012, 0.004, fp)).add(mx_noise_float(p.mul(300)).mul(0.12).mul(smoothstep(0.006, 0.002, fp))).add(creases.mul(1.4)));
    });
    If(kind.equal(KIND.leather), () => { const fp = fwidth(p.x).add(fwidth(p.y)).add(fwidth(p.z)); h.assign(fb.z.mul(0.6).add(mx_noise_float(p.mul(700)).mul(0.1).mul(smoothstep(0.003, 0.001, fp)))
      // (a worn shoe: three or four creases across the ball of the foot)
      .sub(pow(abs(sin(p.z.mul(230).add(mx_noise_float(p.mul(45)).mul(1.6)))), float(7)).mul(vamp(p)).mul(2.6).mul(smoothstep(0.006, 0.002, fp)))); });
    return h;
  });

  // (one copy of the colour: the crowd tint reads it on both sides of a select, and each side got the whole colour graph again)
  const col = tint ? Fn(() => tint(color().toVar()))() : color();
  return { color: col, roughness: roughness(), height: height(), kind, m0, m1, detail: vec3(fa.x, fa.y, fb.z), skinDet: skinTex.mul(0.5) };
}

let shared: SkinNodeMaterial | null = null;
export function characterMaterial(): SkinNodeMaterial {
  if (shared) return shared;
  // double-sided: the inside of collars, cuffs and hems shows fabric, not a hole
  // skin lighting (pre-integrated diffuse, dual-lobe specular) on skin texels, as on the heads
  const m = new SkinNodeMaterial({ side: THREE.DoubleSide }); m.facetGuard = float(1);
  const { color: col, roughness: rough, height: h, kind, m0, m1 } = surfaceNodes();
  m.colorNode = typeof location !== 'undefined' && location.search.includes('flatskin') ? kind.equal(KIND.skin).select(vec3(0.5), col) : col;
  // ?nrmview: view-space normals, our skin's back faces yellow. ?neckdbg (with the head's red-to-blue dissolve, rocketbox.ts):
  // our skin's back faces pure yellow (255, 255, 0) over the normal shading. A skin back face in view is always a hole (our
  // neck's inside through the head's edge dissolve, board 148); tools/characters/neck-backfaces.ts counts them, gate 0
  const backSkin = float(frontFacing.select(float(0), float(1))).mul(kind.equal(KIND.skin).select(float(1), float(0)));
  if (typeof location !== 'undefined' && location.search.includes('nrmview')) { m.colorNode = vec3(0); (m as any).emissiveNode = mix(normalView.mul(0.5).add(0.5), vec3(1, 1, 0), backSkin); }
  // (?neckdbg also paints everything that is not skin cyan: the stitch gate's tone step reads skin only)
  // ?skinfront: our skin single-sided (its back faces discarded; garments stay two-sided). A test: the stitch gate's last
  // back faces are folds in our neck, not holes; a discard in the shared body material costs early depth rejection
  if (typeof location !== 'undefined' && location.search.includes('skinfront')) { m.opacityNode = float(1).sub(backSkin); m.alphaTest = 0.5; }
  if (typeof location !== 'undefined' && location.search.includes('neckdbg')) (m as any).outputNode = kind.equal(KIND.skin).select(mix(output, vec4(1, 1, 0, 1), backSkin), vec4(0, 1, 1, 1));
  m.roughnessNode = rough;
  m.metalnessNode = kind.equal(KIND.metal).select(float(0.9), float(0));
  // Height → normal by screen-space derivatives (Mikkelsen's surface-gradient bump). TSL's bumpMap() differentiates by
  // re-sampling *texture* nodes at offset UVs, so on this procedural height (noise, creases, attribute rings) it was a
  // near no-op: the same finding as the garment kits (build/rbGarment.ts).
  if ((globalThis as { __oldBump?: boolean }).__oldBump) m.normalNode = bumpMap(h, kind.equal(KIND.skin).select(float(0.0006), float(0.0007)));
  else {
    const hs = h.mul(kind.equal(KIND.skin).select(float(0.0006), float(0.00035)));
    const dpx = dFdx(positionView), dpy = dFdy(positionView);
    // skin has no inside: where an elbow or a knee folds a triangle over, it is lit as the skin around it. Turned to the viewer like a collar's lining it was a dark
    // wedge in the crook of every bent arm (oversight, 30 Dec, Low; small ones on High)
    const N = normalView.mul(float(1).sub(backSkin.mul(2)));
    const r1 = cross(dpy, N), r2 = cross(N, dpx), det = dot(dpx, r1);
    const grad = sign(det).mul(r1.mul(dFdx(hs)).add(r2.mul(dFdy(hs))));
    m.normalNode = normalize(abs(det).mul(N).sub(grad));
  }
  // polyester/satin sheen; skin peach fuzz
  // (less on dark skin: white fuzz and the grazing shine weigh as much as its own colour, and turned it ashen under a face light:
  // Odessa, Walter, WS9's board. The same for heads: rocketbox.ts. ?oldashen)
  const deep = smoothstep(DEEP_SKIN[0], DEEP_SKIN[1], m1.y);
  m.sheenNode = kind.equal(KIND.cloth).select(vec3(m0.w.mul(0.35)), kind.equal(KIND.skin).select(vec3(float(0.04).mul(float(1).sub(deep))), vec3(0)));
  // skin's specular reflectance is ~2.8% at normal incidence (IOR ~1.4), not the default 4% (1.5): at 4% the shoulders and back
  // read wet and plastic in the back views (oversight on board 158). ?oldskinspec
  if (!(typeof location !== 'undefined' && location.search.includes('oldskinspec'))) m.specularIntensityNode = kind.equal(KIND.skin).select(mix(float(0.7), float(DEEP_SPEC), deep), float(1));
  m.sheenRoughnessNode = float(0.45);
  m.clearcoatNode = kind.equal(KIND.eye).or(kind.equal(KIND.lens)).select(float(1), float(0));
  m.clearcoatRoughnessNode = float(0.03);
  // the catch-light (skinLighting.ts eyeCatchNode): where the cornea's mirror direction meets a soft window up and to one side
  if (!OLD_EYE) {
    const Rv = reflect(positionViewDirection.negate(), normalView);
    const onCornea = smoothstep(m0.y.mul(1.35), m0.y.mul(1.1), m0.x);
    if (OLD_CATCH) {
      const Lc = normalize(vec3(-0.16, 0.11, 0.98)); // (within the lids' opening: they hide all but +-0.2 of the eye's height)
      m.eyeCatchNode = kind.equal(KIND.eye).select(smoothstep(0.988, 0.9965, dot(Rv, Lc)).mul(onCornea), float(0));
    } else {
      // a soft window, wider than tall, round the dominant light's mirror direction (catchDir/catchSize: skinLighting.ts
      // updateCatchLight): a rounded rectangle in the tangent plane, its edge fading over half its size (the hard disc of
      // board 130 read as a sticker)
      const Lc = catchDir, tx = normalize(vec3(Lc.z, 0, Lc.x.negate())), ty = Lc.cross(tx);
      const d = Rv.sub(Lc.mul(dot(Rv, Lc))), u = dot(d, tx).div(catchSize.x), v = dot(d, ty).div(catchSize.y);
      const r = pow(pow(abs(u), float(4)).add(pow(abs(v), float(4))), float(0.25));
      m.eyeCatchNode = kind.equal(KIND.eye).select(float(1).sub(smoothstep(0.45, 1.15, r)).mul(step(0, dot(Rv, Lc))).mul(onCornea), float(0));
    }
  }
  // subsurface (skin only): warm red transmission through thin parts (ears, nose, fingers)
  const isSkin = kind.equal(KIND.skin).or(kind.equal(KIND.hosiery));
  m.skinWeightNode = kind.equal(KIND.skin).select(float(1), float(0));
  m.thicknessColorNode = isSkin.select(mix(vec3(0.45, 0.1, 0.05), vec3(0.18, 0.05, 0.03), m1.y), vec3(0));
  m.thicknessDistortionNode = float(0.15);
  m.thicknessAmbientNode = float(0.0);
  m.thicknessAttenuationNode = float(0.6);
  m.thicknessPowerNode = float(3.0);
  // transmission only where skin is thin: the ears and nose of our own heads (face mask m0.x..), never the neck and chest.
  // At 1.2 everywhere a back light made the whole neck glow orange through its facets (backlit check, 2026-12-03)
  m.thicknessScaleNode = isSkin.select(OLD_HAIR ? float(1.2) : float(0.12), float(0));
  shared = m;
  void cos; void pow; void normalize;
  return m;
}

let strandTex: THREE.Texture | null = null;
let strandP: Promise<void> | null = null;
/** Resolves once the strand texture's image is in (the factory's load awaits it: drawn before, card hair and the hairline wisps were untextured for their first frames). */
export function hairStrandsReady(): Promise<void> { hairStrands(); return strandP!; }
/** The hair-card strand texture (loaded once into one Texture object, so materials built before it arrives pick it up). */
export function hairStrands(): THREE.Texture {
  if (!strandTex) {
    const base = typeof import.meta !== 'undefined' && (import.meta as any).env?.BASE_URL ? (import.meta as any).env.BASE_URL : '/';
    // ?locks: authored strand locks (tools/characters/hair_locks.py, MakeHuman CC0 bob01) in place of our synthetic strands
    const LOCKS = typeof location !== 'undefined' && /[?&]locks/.test(location.search);
    const CL = typeof location !== 'undefined' && location.search.includes('clumps');
    let done!: () => void; strandP = new Promise<void>((r) => { done = r; });
    strandTex = new THREE.TextureLoader().load(`${base}characters/${CL ? 'hair_clumps' : LOCKS ? 'hair_locks' : 'hair_strands'}.png`, () => done(), undefined, (e) => { console.warn('characters: hair strands', e); done(); }); strandTex.name = 'characters:hair strands';
    strandTex.colorSpace = THREE.NoColorSpace; strandTex.anisotropy = 4;
    strandTex.wrapS = THREE.ClampToEdgeWrapping; strandTex.wrapT = THREE.ClampToEdgeWrapping;
    strandTex.minFilter = THREE.LinearMipmapLinearFilter; strandTex.generateMipmaps = true;
  }
  return strandTex;
}
let sharedHair: HairNodeMaterial | null = null;
const OLD_HAIR = typeof location !== 'undefined' && location.search.includes('oldhair');
const tex2D = texture; // (hairMaterial shadows `texture` with the hair-texture attribute)
/** rb: a Rocketbox face merged into this draw (leads keep our hair): vertices with sub 5 use its textures. */
export interface HairFace { color: THREE.Texture; normal: THREE.Texture; tint: [number, number, number]; bodyLin: [number, number, number] | null; /** pomaded (slicked): tighter, stronger strand highlight */ pomade?: boolean; /** the Rocketbox eye island is untinted and recoloured (rocketbox.ts eyeColour) */ eyes?: boolean }
const OLD_SHEEN = typeof location !== 'undefined' && location.search.includes('oldsheen');
const OLD_PUFF = typeof location !== 'undefined' && location.search.includes('oldpuff');
export function hairMaterial(rb?: HairFace): THREE.MeshPhysicalNodeMaterial {
  if (sharedHair && !rb) return sharedHair;
  const m = OLD_HAIR ? new THREE.MeshPhysicalNodeMaterial({ side: THREE.DoubleSide }) as HairNodeMaterial : new HairNodeMaterial({ side: THREE.DoubleSide });
  const cA = attribute('cA', 'vec3'), cB = attribute('cB', 'vec3');
  const m0 = attribute('m0', 'vec4'), m1 = attribute('m1', 'vec4');
  const uvA = attribute('uv', 'vec2');
  const h = m0.x, density = m0.y, freq = m0.z, texture = m0.w;
  const sub = floor(m1.y.add(0.5));
  // anisotropic strands for straight hair (long along v), round clumps for curly/coily
  // anisotropic strands for straight hair (long along v), round clumps for curly/coily
  const f = freq.mul(mix(0.55, 0.3, smoothstep(0.5, 0.9, texture)));
  const straight = mx_noise_float(vec3(uvA.x.mul(f), uvA.y.mul(f).mul(0.07), h.mul(0.7)));
  const curly = mx_noise_float(vec3(uvA.x.mul(f), uvA.y.mul(f), h.mul(4)));
  // anti-aliasing: once a strand/clump period shrinks under ~1-2 px (crowds, distance) its noise
  // blends to its average, or the alpha test turns it into scan-line noise
  const footS = length(fwidth(uvA)).mul(f);
  const n = mix(mix(straight, curly, smoothstep(0.35, 0.8, texture)).mul(0.5).add(0.5), float(0.5), smoothstep(0.7, 1.8, footS));
  const cornrow = m1.w.greaterThan(0.5).and(m1.w.lessThan(1.5)).select(smoothstep(0.25, 0.4, abs(fract(uvA.x.mul(45)).sub(0.5)).mul(-1).add(0.5)), float(1));
  // coily hair: clumps (Worley cells) that shrink outward, so the silhouette breaks into tufts
  const clumpD = mx_worley_noise_float(vec3(uvA.mul(freq.mul(0.045)), h.mul(1.7)));
  const footC = length(fwidth(uvA)).mul(freq.mul(0.045));
  const coily = m1.w.greaterThan(1.5).and(m1.w.lessThan(2.5));
  // puffs: a low-frequency swell (~10 clump widths) that lets the outer shells survive in irregular clusters. Every clump passed
  // at the same height, so the outline was a smooth dome: Delphine's short afro read as a helmet (oversight). ?oldpuff
  const puff = OLD_PUFF ? float(0.5) : mx_noise_float(vec3(uvA.mul(freq.mul(0.0045)), 7.3)).mul(0.5).add(0.5);
  const puffK = mix(float(1), mix(float(0.62), float(1.3), smoothstep(0.25, 0.75, puff)), smoothstep(0.15, 0.45, h));
  const clump = coily.select(mix(smoothstep(1.1, 0.45, clumpD.add(h.mul(0.15))), float(0.75), smoothstep(0.6, 1.5, footC)).mul(mix(0.85, 1.15, n)).mul(puffK), float(1));
  // ---- buzz stubble (m1.w = 5, build/hair.ts; oversight on board 121: salt-and-pepper, skin showing, soft hairline) ----
  const buzzM = m1.w.greaterThan(4.5).and(m1.w.lessThan(5.5)).and(sub.equal(0));
  // dots per metre: ~0.8 mm stubble clusters up close, never under ~1.4 px a dot further out (sub-pixel dots averaged into a
  // flat matte cap: the painted read again); the skin shows between them at every distance
  // (in rest-pose 3D position, not the strand uv: around the x axis the sides had no u to speak of and the dots smeared
  // into streaks; position is stable under skinning)
  const bzP = positionGeometry;
  const bzF = min(float(1250), float(0.7).div(max(length(fwidth(bzP)), 1e-6)));
  const bzCov = density.mul(0.5).clamp(0, 0.62);
  const bzN = mx_noise_float(bzP.mul(bzF).add(vec3(h.mul(7.3), 0, 0))).mul(0.5).add(0.5);
  const buzzDots = smoothstep(float(1).sub(bzCov).sub(0.05), float(1).sub(bzCov).add(0.05), bzN);
  // per-dot tone: ~20% the base (dark) colour, 50% mid grey, 30% near-white, toward the base by (1 - grey)
  // (linear: mid grey 0.16 and white 0.45, ~0.21 on average: mid grey on screen; 0.36 read as a near-white cap)
  const bzCell = floor(bzP.mul(bzF.mul(0.9))), bzH = fract(sin(dot(bzCell, vec3(12.9898, 78.233, 37.719)).add(h.mul(31.7))).mul(43758.5453));
  const bzTone = bzH.lessThan(0.2).select(cA.mul(0.85), bzH.lessThan(0.7).select(vec3(0.165, 0.16, 0.155), vec3(0.46, 0.45, 0.44)));
  const bzStrand = mix(cA, bzTone, m1.z);
  // (the root dots sit in their own shadow: darker)
  const bzRootCol = bzStrand.mul(0.8);
  const alpha = Fn(() => {
    // (buzz: the outer layers are sparse stubble, ~45% of the strands, so the scalp and the root dots show between them)
    const a = coily.select(clump.mul(density), n.mul(density).mul(cornrow)).toVar();
    // shells thin out towards the tips; the innermost layer is solid scalp coverage
    // (coily volumes, the afro: 10 shells over ~10 cm, its sides seen edge-on by every shell. The graze fade and the outer
    // thinning together opened sky-coloured holes through the mass at the sides and crown (oversight on board 139); coily
    // shells keep more coverage and fade only when nearly edge-on. ?oldcoily)
    const coilyK = OLD_COILY ? float(0) : coily.select(float(1), float(0));
    const kh = mix(float(0.75), float(0.55), coilyK);
    const keep = smoothstep(h.mul(kh).sub(0.06), h.mul(kh).add(0.06), a);
    // outer shells seen edge-on stretch into flat shards: fade them at grazing angles
    const gz = abs(dot(normalView, positionViewDirection));
    const graze = mix(float(1), mix(smoothstep(0.12, 0.45, gz), smoothstep(0.02, 0.14, gz), coilyK), smoothstep(0.12, 0.45, h));
    // buzz (m1.w = 5): the root layer is stubble dots over the skin (the scalp shows between them); where a pixel spans
    // many dots it is their coverage, so the far read is a tinted mix (colour below), and the hairline fades out with it
    // (buzz outer layers: sparse stubble, about 45% of the strands at any height, so the scalp and the root dots show
    // between them; the generic keep threshold rises with h and left none at h = 1)
    const keepB = smoothstep(float(1).sub(bzCov.mul(0.8)).sub(0.05), float(1).sub(bzCov.mul(0.8)).add(0.05), bzN);
    return sub.equal(3).select(float(1), h.lessThan(0.02).select(buzzM.select(buzzDots, density.mul(cornrow)), buzzM.select(keepB, keep.mul(graze))));
  });
  // strand cards (sub 4): uv.x = card id + across (0..1), uv.y = root → tip
  const cu = fract(uvA.x), seed = floor(uvA.x), cv = uvA.y;
  const footK = fwidth(cu).mul(11);
  // strand texture (tools/characters/hair_strands.py): 4 variants side by side, root at the top.
  // Mipmapped, so coverage averages at distance; the mip-level boost keeps far hair from thinning
  // out, and the fwidth sharpening keeps strand edges crisp under alpha-to-coverage
  const variant = floor(fract(seed.mul(0.618)).mul(4));
  // coarse cards (m1.w = 4, build/shellCards.ts): a third of a variant's width across the card (~12 strands, each a few px
  // at portrait distance); the full width's ~35 strands mip-averaged into a solid quad there, and the cards read as blocks
  const coarse = m1.w.greaterThan(3.5);
  const cuT = coarse.select(cu.mul(0.34).add(fract(seed.mul(0.371)).mul(0.62)), cu);
  const uvT = vec2(variant.add(cuT.mul(0.96).add(0.02)).div(4), float(1).sub(cv.clamp(0.005, 0.995)));
  const st = tex2D(hairStrands(), uvT);
  const mip = max(float(0), log2(max(fwidth(uvT.x), fwidth(uvT.y)).mul(512)));
  const aRaw = st.a.mul(mip.mul(0.3).add(1));
  // strand LOD (hairCards.ts strands, m1.w = 3): one ribbon is one strand: a soft round profile across, a
  // tapering, thinning tip; tone per strand instead of the card texture
  const isStr = m1.w.greaterThan(2.5).and(m1.w.lessThan(3.5));
  const sHash = fract(sin(seed.mul(78.233).add(1.3)).mul(43758.5453));
  const strand = isStr.select(sHash.mul(0.7).add(0.15), st.r);
  // tips fade over the last fifth of the card (staggered card ends stair-stepped)
  // light hair: longer, thinner tips (a hard card end catches light on white hair: the "paper" read)
  const lumA = dot(cA, vec3(0.3, 0.6, 0.1)), lightK = OLD_HAIR ? float(0) : smoothstep(0.12, 0.35, lumA.add(float(0.45).sub(lumA).mul(m1.z)));
  const cardAlpha = aRaw.sub(mix(float(0.4), float(0.5), lightK)).div(max(fwidth(aRaw), 1e-4)).mul(0.5).add(0.5).clamp(0, 1).mul(smoothstep(0.0, 0.04, cv).mul(0.5).add(0.5)).mul(smoothstep(float(1.0), mix(float(0.78), float(0.55), lightK), cv))
    .mul(mix(float(1), aRaw.mul(1.6).clamp(0, 1), smoothstep(1.0, 2.5, mip)));
  // grey strands: per strand on cards, fine salt-and-pepper on shells (independent of the shell's clump size)
  // shells: grey varies around the mean in soft clumps, not on/off per cell. As a hard step (each cell all grey or all base
  // colour) grey hair over a dark base read as black-and-white static at close range: every grey-haired head under a hat
  // (board 119; oversight P1). ?greystep keeps the old step
  const GREY_STEP = typeof location !== 'undefined' && location.search.includes('greystep');
  const gN = mx_noise_float(vec3(uvA.mul(900), 3)).add(0.5);
  const greyShell = mix(GREY_STEP ? step(0.5, gN) : mix(float(0.62), float(1.38), smoothstep(0.25, 0.75, gN)).mul(0.5), float(0.5), smoothstep(0.35, 1.0, length(fwidth(uvA)).mul(900)));
  const greyCard = mix(step(0.5, mx_noise_float(vec3(cu.mul(11).add(seed.mul(5.3)), seed, 7)).add(0.5)), float(0.5), smoothstep(0.7, 1.8, footK));
  const greyStr = step(float(1).sub(m1.z), fract(sHash.mul(17.31)));
  // (the root shell, the solid innermost layer under a shell stack, takes the full grey: it shows through the outer layers'
  // gaps, and dark there a grey buzz cut read as a leopard pattern of black holes: board 119, oversight P1)
  const rootSh = sub.equal(0).and(h.lessThan(0.02));
  const grey = m1.z.mul(sub.equal(4).select(isStr.select(greyStr.div(max(m1.z, 1e-3)), greyCard), rootSh.select(float(GREY_STEP ? 0.5 : 0.85), greyShell))).clamp(0, 1);
  const across = abs(cu.mul(2).sub(1));
  const strAlpha = smoothstep(1.0, 0.25, across).mul(smoothstep(1.0, 0.7, cv)).mul(0.6).add(smoothstep(0.85, 0.6, across).mul(0.5)).clamp(0, 1).mul(smoothstep(1.0, 0.82, cv).mul(0.6).add(0.4));
  m.opacityNode = sub.equal(4).select(isStr.select(strAlpha, cardAlpha), alpha());
  m.alphaTest = 0.3;
  m.alphaToCoverage = true;

  // inner layers darker (self-shadowing), tips lighter; grey strands mixed in by age
  const shellCol = mix(cA.mul(coily.select(float(0.82), float(0.55))), cB, h.mul(0.8).add(0.1)).mul(mix(0.8, 1.15, n));
  // cards: darker near the root and on inner layers, strand-to-strand variation, lighter tips
  const CLUMPS_M = typeof location !== 'undefined' && location.search.includes('clumps');
  const cardCol = mix(cA.mul(CLUMPS_M ? 0.75 : 0.62), cB, cv.mul(0.55).add(h.mul(0.25))).mul(CLUMPS_M ? mix(0.82, 1.12, strand) : mix(0.62, 1.25, strand)).mul(isStr.select(float(1), st.g.mul(0.35).add(0.65)));
  // per-card tone (±12%) and per-strand value for grey/white strands: one flat grey made light hair read as sheets
  // (coarse shell cards: ±4%; at ±12% neighbouring cards over one shell read as a patchwork)
  const cardVar = OLD_HAIR ? float(1) : sub.equal(4).select(fract(sin(seed.mul(12.9898)).mul(43758.5453)).mul(coarse.select(float(0.08), float(CLUMPS_M ? 0.08 : 0.24))).add(coarse.select(float(0.96), float(CLUMPS_M ? 0.96 : 0.88))), float(1));
  const greyCol = OLD_HAIR ? vec3(0.72, 0.7, 0.67) : vec3(0.72, 0.7, 0.67).mul(sub.equal(4).select(mix(0.62, 1.12, strand).mul(st.g.mul(0.3).add(0.7)), mix(0.8, 1.1, n)));
  m.colorNode = mix(sub.equal(4).select(cardCol, shellCol), greyCol, grey).mul(cardVar);
  // the solid root shell (sub 0, layer 0: the scalp under cards, the innermost layer of a shell stack) is hair in its own
  // shadow: darker and nearly without a highlight. Lit as a light-grey glossy surface it read as a helmet under
  // white card hair (Nick, Odessa)
  const rootShell = OLD_HAIR ? float(0) : sub.equal(0).and(h.lessThan(0.02)).select(float(1), float(0));
  // (less of that self-shadow as the hair greys: grey roots under grey hair are not black)
  // (under light hair the darkened root layer read as holes between the cards: Nick's grey on High, board 136; ?oldscalp)
  m.colorNode = (m.colorNode as any).mul(rootShell.mul(GREY_STEP ? -0.45 : OLD_SCALP ? m1.z.mul(0.3).sub(0.45) : m1.z.mul(0.3).sub(0.45).mul(float(1).sub(lightK.mul(0.8)))).add(1));
  // buzz: its own strand tones (outer layers a touch lighter, catching the light), the root layer as above
  m.colorNode = buzzM.select(h.lessThan(0.02).select(bzRootCol, bzStrand.mul(h.mul(0.25).add(0.9))), m.colorNode as any) as any;
  if (!rb && typeof location !== 'undefined' && location.search.includes('subdbg')) m.colorNode = sub.equal(4).select(isStr.select(vec3(0.1, 0.8, 0.1), vec3(0.1, 0.3, 0.9)), sub.equal(0).and(h.lessThan(0.02)).select(vec3(0.9, 0.1, 0.1), vec3(0.9, 0.5, 0.1)));
  // Marschner-lite inputs (render/hairLighting.ts). Strand direction: on cards, dP/dv from screen derivatives
  // (the inverse uv Jacobian: v runs root → tip); on shells, the combed-down direction on the volume surface.
  {
    const dPdx = dFdx(positionView), dPdy = dFdy(positionView);
    const dUdx = dFdx(uvA.x), dUdy = dFdy(uvA.x), dVdx = dFdx(uvA.y), dVdy = dFdy(uvA.y);
    const det = dUdx.mul(dVdy).sub(dUdy.mul(dVdx));
    const Tc = dPdy.mul(dUdx).sub(dPdx.mul(dUdy)).mul(sign(det));
    const Nv = normalViewGeometry;
    const down = cameraViewMatrix.mul(vec4(0, -1, 0, 0)).xyz;
    const Ts = down.sub(Nv.mul(dot(down, Nv))).add(cameraViewMatrix.mul(vec4(0, 0, 0.02, 0)).xyz);
    // cards: the skinned per-vertex strand tangent (meshes.ts strandTangents); not negated on back faces (a card's
    // strand runs the same way seen from either side). ?hairdT: the screen-derivative tangent, for comparison.
    const Tv = modelViewMatrix.mul(vec4(tangentLocal, 0)).xyz;
    const dT = typeof location !== 'undefined' && location.search.includes('hairdT');
    m.hairTangentNode = normalize(sub.equal(4).select(dT ? Tc.add(vec3(1e-7, 0, 0)) : Tv, Ts));
    // depth into the volume: cards by layer (0 lies on the scalp) and toward the root; shells by layer
    m.hairDepthNode = sub.equal(4).select(float(1).sub(h).mul(float(1).sub(uvA.y.mul(0.45))).mul(0.85), float(1).sub(h).mul(0.9)).max(rootShell);
    m.hairDensityNode = sub.equal(4).select(float(1), density.clamp(0.3, 1.2));
    // coily hair: the highlight spreads into a soft sheen (many fibre directions under a pixel)
    // grey and white hair: a broader, weaker highlight. Unpigmented fibres scatter more inside; a sharp strong R lobe on
    // light hair read as silver plastic (board 82: Nick, Odessa, Mayhew). Off-white, not chrome.
    const lightHair = OLD_HAIR ? float(0) : max(lightK, m1.z.mul(0.8));
    // coily hair keeps a faint broad sheen on the coils (dark coily hair at 0.55 x and 0.78 roughness read as a flat black mass
    // from behind, Delphine on board 158/159). ?oldsheen
    const coilSheen = OLD_SHEEN ? float(0) : coily.select(float(1), float(0));
    m.hairRoughnessNode = mix(mix(float(rb?.pomade ? 0.24 : 0.34), float(0.78), smoothstep(0.4, 0.9, texture)), float(0.6), coilSheen).add(lightHair.mul(0.1));
    m.hairSpecularNode = float(rb?.pomade ? 1.7 : 1).mul(mix(mix(float(1), float(0.55), smoothstep(0.4, 0.9, texture)), float(0.95), coilSheen)).mul(rootShell.mul(-0.8).add(1)).mul(mix(float(1), float(0.5), lightHair));
    m.hairWeightNode = sub.equal(5).select(float(0), float(1));
  }
  if (rb) {
    // the face: texture × tint, neck fading into the body tone (m0.x = fade), normal-mapped, opaque
    const isFace = sub.equal(5);
    // the eyes keep their own colour, untinted (rocketbox.ts eyeUVs: the skin tint made Nick's sclera yellow)
    const eyeW = rb.eyes ? eyeIsland(uvA) : float(0);
    const tc = mix(tex2D(rb.color, uvA).rgb.mul(vec3(rb.tint[0], rb.tint[1], rb.tint[2])), eyeColour(tex2D(rb.color, uvA).rgb, uvA), eyeW);
    const nb = rb.bodyLin ? vec3(rb.bodyLin[0], rb.bodyLin[1], rb.bodyLin[2]) : tc;
    const neckC = nb.mul(dot(tc, vec3(0.3, 0.6, 0.1)).div(dot(nb, vec3(0.3, 0.6, 0.1)).add(1e-4)).clamp(0.6, 1.4));
    const faceCol0 = mix(tc, mix(neckC, nb, smoothstep(0.55, 1, m0.x)), m0.x.mul(rb.bodyLin ? 1 : 0));
    // painted hair base on the scalp under the cards (m0.z: coverage from conformHair): the hair's
    // colour darkened (it is the shadowed root layer), salt-and-pepper by the hair's grey, a fine
    // combed streak along the head so it never reads as a flat cap between cards
    const streak = mx_noise_float(vec3(uvA.x.mul(420), uvA.y.mul(40), 2)).mul(0.5).add(0.5);
    // close to the hair's own colour (gaps between strands must not read as dark streaks on grey hair)
    // grey hair over the scalp: the root layer is darker and lets skin through (a flat light-grey cap read as a helmet)
    const scalpCol = OLD_HAIR ? mix(cA.mul(0.62), vec3(0.56, 0.54, 0.51), m1.z.mul(0.85)).mul(mix(0.82, 1.1, streak))
      : OLD_SCALP ? mix(mix(cA.mul(0.5), vec3(0.3, 0.29, 0.28), m1.z.mul(0.85)), faceCol0, m1.z.mul(0.3)).mul(mix(0.6, 1.15, streak))
      // (the root layer under grey cards at 0.3 linear, streaked down to 0.6x, read as dark holes between Nick's near-white
      // cards on High, board 136: a step under the cards' own tone, the streak shallower)
      : mix(mix(cA.mul(0.62), vec3(0.42, 0.41, 0.39), m1.z.mul(0.85)), faceCol0, m1.z.mul(0.2)).mul(mix(0.8, 1.08, streak));
    const faceCol = mix(faceCol0, scalpCol, m0.z.mul(0.96));
    const dbgRB = typeof location !== 'undefined' && location.search.includes('rbdbg');
    // pomade clumps the hair into smooth combed ribbons: far less strand-to-strand contrast
    const cardColPom = mix(cA.mul(0.72), cB, cv.mul(0.45).add(h.mul(0.2))).mul(mix(0.86, 1.08, strand)).mul(st.g.mul(0.15).add(0.85));
    // salt-and-pepper blended, not per-strand binary (combed pomaded strands lie together; the 0/1 mix read as noise)
    const greyPom = m1.z.mul(mix(sub.equal(4).select(greyCard, greyShell), float(0.62), 0.6));
    const hairColPom = mix(sub.equal(4).select(cardColPom, shellCol), greyCol, greyPom).mul(cardVar).mul(rootShell.mul(OLD_SCALP ? float(-0.45) : float(-0.45).mul(float(1).sub(lightK.mul(0.8)))).add(1)); // (light pomaded hair: holes between the cards, board 136)
    const covDbg = typeof location !== 'undefined' && location.search.includes('covdbg');
    m.colorNode = isFace.select(dbgRB ? vec3(1, 0, 1) : covDbg ? vec3(m0.z, 0.1, 0.1) : faceCol, (covDbg ? vec3(0.1, 0.4, 0.1) : rb.pomade ? hairColPom : m.colorNode) as any) as any;
    // ?subdbg: which part of the hair draw shows where (root shell red, other shells orange, cards green, face as is)
    if (typeof location !== 'undefined' && location.search.includes('subdbg')) m.colorNode = isFace.select(faceCol, sub.equal(4).select(vec3(0.1, 0.8, 0.1), sub.equal(0).and(h.lessThan(0.02)).select(vec3(0.9, 0.1, 0.1), vec3(0.9, 0.5, 0.1)))) as any;
    m.opacityNode = isFace.select(float(1), m.opacityNode as any) as any;
    // cards keep the hair volume's radial normal on both sides (normalView flips on back faces: the
    // far side of a double-sided card lit dark, as streaks)
    m.normalNode = isFace.select(normalMap(tex2D(rb.normal, uvA)), normalViewGeometry);
    // strands: an anisotropic highlight stretched across the strand (Kajiya-Kay-like, along uv.y =
    // root to tip). Pomaded hair is glossier: lower roughness, stronger and tighter highlight.
    const pom = !!rb.pomade;
    // the painted root layer is matte (it's hair in its own shadow, under the cards): a glossy grey cap read as a helmet
    m.roughnessNode = isFace.select(mix(mix(float(0.5), float(pom ? 0.42 : OLD_HAIR ? 0.6 : 0.85), m0.z), float(0.12), eyeW), float(pom ? 0.36 : 0.58));
    // Kajiya-Kay strand highlight on the cards (no tangents on these meshes: the strand direction is
    // the screen-space derivative of position along uv.y, i.e. across uv.x's isolines), for a key
    // light from above; a tight bright lobe for pomaded hair, a broad one otherwise
    {
      const dPdx = dFdx(positionView), dPdy = dFdy(positionView), dUdx = dFdx(uvA.x), dUdy = dFdy(uvA.x);
      const T = normalize(dPdy.mul(dUdx).sub(dPdx.mul(dUdy)).add(vec3(1e-6, 0, 0)));
      const L = normalize(cameraViewMatrix.mul(vec4(0.25, 1, 0.35, 0)).xyz);
      const H = normalize(L.add(positionViewDirection));
      const th = dot(T, H), sinTH = sqrt(max(float(0), float(1).sub(th.mul(th))));
      const kk = pow(sinTH, float(pom ? 90 : 40)).mul(pom ? 0.32 : 0.14).mul(max(dot(normalView, L), 0.2));
      if (OLD_HAIR) m.emissiveNode = sub.equal(4).select(cB.add(vec3(0.25)).mul(kk), vec3(0));
    }
    m.sheenNode = isFace.select(vec3(0.03), OLD_HAIR ? cA.mul(0.6).add(0.03) : vec3(0));
    m.sheenRoughnessNode = float(0.35);
    m.specularIntensityNode = isFace.select(mix(float(0.5), float(pom ? 0.55 : OLD_HAIR ? 0.35 : 0.08), m0.z), float(pom ? 0.75 : 0.4));
    return m;
  }
  m.normalNode = normalViewGeometry;
  m.roughnessNode = float(0.62);
  m.sheenNode = OLD_HAIR ? cA.mul(0.6).add(0.03) : vec3(0);
  m.sheenRoughnessNode = float(0.35);
  m.specularIntensityNode = float(0.3);
  sharedHair = m;
  void max; void min; void cos; void pow; void normalize; void length;
  if (typeof location !== 'undefined' && location.search.includes('neckdbg')) (m as any).outputNode = vec4(0, 1, 1, 1); // (the stitch gate: hair cyan, it hangs over necks)
  return m;
}
