/**
 * One material for every groom (groom.ts) and one atlas (tools/hair/atlas.py). A head's colour, grey, shine and curl are
 * per-object uniforms (mesh.userData.hair), so all hair in the game is one program.
 *
 * Light: per lamp, a white highlight off the strand's surface shifted toward the root, a second one through the strand,
 * tinted by the hair and shifted toward the tip, light passing through from behind, and light scattered round the whole
 * head of hair; all of it dimmed by how much hair lies between the point and the lamp. The white highlight is dimmed the
 * most (black hair at night was grey: its highlight at grazing angles outshone the hair several times, whatever stood
 * behind it).
 * Edges: alpha to coverage where the frame has samples (High and below), dithered so four samples read as more steps;
 * hashed alpha under Ultra's temporal AA (setHairHashed).
 */
import * as THREE from 'three/webgpu';
import {
  attribute, texture, uv, uniform, float, vec2, vec3, vec4, mix, smoothstep, exp, sqrt, asin, cos, abs, max, pow, fwidth, log2, exp2, floor, fract, sin, dot, normalize, select,
  normalView, normalViewGeometry, normalWorldGeometry, positionWorld, positionViewDirection, positionGeometry, positionLocal, normalLocal, diffuseColor, modelViewMatrix, tangentLocal, screenCoordinate, mx_noise_float, min, step, frameId } from 'three/tsl';

import { charUniforms } from '../render/materials';

type N = any;
const Q2PI = Math.sqrt(2 * Math.PI);
const gauss = (B: N, x: N) => exp(x.mul(x).div(B.mul(B).mul(-2))).div(B.mul(Q2PI));
const fres = (c: N) => float(1).sub(c).clamp(0, 1).pow(5).mul(1 - 0.046).add(0.046);

/** positions are stored as 16-bit fractions of this many metres round the head (index.ts) */
export const POS_SCALE = 0.32;
export interface HairLook { color: THREE.Vector3; greyColor: THREE.Vector3; /** grey share, shine 0..1, coil 0..1, share of grey kept to the temples */ look: THREE.Vector4; /** how far the tips trail the head just now (m, in the mesh's own space) */ sway: THREE.Vector3; turn: THREE.Vector3; pivot: THREE.Vector3 }
const DEF: HairLook = { color: new THREE.Vector3(0.05, 0.03, 0.02), greyColor: new THREE.Vector3(0.42, 0.41, 0.39), look: new THREE.Vector4(0, 0.3, 0, 0), sway: new THREE.Vector3(), turn: new THREE.Vector3(), pivot: new THREE.Vector3() };
const of = (o: any): HairLook => o?.userData?.hair ?? DEF;

class GroomLighting extends (THREE as any).PhysicalLightingModel {
  direct({ lightDirection: L, lightColor, reflectedLight }: { lightDirection: N; lightColor: N; reflectedLight: N }, builder: any) {
    const m = builder.material as GroomMaterial, V = positionViewDirection, T: N = m.strandNode, base: N = diffuseColor.rgb.clamp(0.0015, 1), Nv = normalViewGeometry;
    const coil: N = m.coilNode, shine: N = m.shineNode, depth: N = m.depthNode2, lum = base.dot(vec3(0.3, 0.6, 0.1));
    const sinL = T.dot(L).clamp(-1, 1), sinV = T.dot(V).clamp(-1, 1), thD = cos(abs(asin(sinV).sub(asin(sinL))).mul(0.5)).max(0.05);
    const Lp = L.sub(T.mul(sinL)), Vp = V.sub(T.mul(sinV)), cosPhi = Lp.dot(Vp).div(sqrt(Lp.dot(Lp).mul(Vp.dot(Vp))).add(1e-4)).clamp(-1, 1), half = sqrt(cosPhi.mul(0.5).add(0.5).clamp(0, 1));
    const B: N = m.widthNode, sh: N = m.shiftNode, sum = sinL.add(sinV);
    const R = gauss(B.mul(1.41).mul(thD), sum.add(0.07).add(sh)).mul(half.mul(0.25)).mul(fres(sqrt(L.dot(V).mul(0.5).add(0.5).clamp(0, 1))).min(0.35));
    const TRT = vec3(gauss(B.mul(2), sum.sub(0.14).add(sh)).mul(exp(cosPhi.mul(17).sub(16.78))).mul(0.045)).mul(base.pow(float(0.6).div(thD)));
    const TT = vec3(gauss(B, sum.sub(0.035)).mul(exp(cosPhi.mul(-3.65).sub(3.98))).mul(0.9)).mul(base.pow(float(0.7).div(thD)));
    // how much hair the light has crossed: round the head from the lamp, and down from the surface
    const face = Nv.dot(L), behind = face.mul(-1).add(0.15).clamp(0, 1), cross = depth.oneMinus().mul(1.15).add(behind.mul(3.2));
    const shade = exp(cross.negate()), soft = mix(shade, exp(cross.mul(-0.45)), lum.mul(1.6).clamp(0, 1));
    const wrap = face.add(0.35).div(1.35).clamp(0, 1), kk = sqrt(float(1).sub(sinL.mul(sinL)).clamp(0, 1));
    const diff = base.mul(mix(wrap, kk.mul(wrap.sqrt()), coil.oneMinus().mul(0.55))).div(Math.PI).add(base.mul(sqrt(base)).mul(wrap).mul(0.45 / Math.PI));
    reflectedLight.directDiffuse.addAssign(diff.mul(lightColor).mul(soft));
    const lit = smoothstep(-0.1, 0.45, face).mul(shade);
    reflectedLight.directSpecular.addAssign(vec3(R).mul(shine.mul(1.5).add(0.45)).mul(lit).add(TRT.mul(lit).mul(shine.add(0.8))).add(TT.mul(depth).mul(coil.mul(-0.7).add(1)).mul(0.8)).mul(lightColor).mul(m.fibreNode));
  }
  /** the sky and the room in the strands: a soft sheen on the top layer, so black hair keeps its form in shade; it dims with them */
  indirect(builder: any) {
    super.indirect(builder); const m = builder.material as GroomMaterial, { irradiance, reflectedLight } = builder.context;
    const nv: N = (normalView as N).dot(positionViewDirection).abs().clamp(0, 1), along = (m.strandNode as N).dot(positionViewDirection), sheen = float(1).sub(along.mul(along)).mul(float(1).sub(nv).mul(0.02).add(0.012)).mul((m.coilNode as N).mul(-0.45).add(1));
    // (over pi, as the diffuse light is: without it this was three times too strong, and under an overcast sky, where it is nearly all
    // there is, dark hair went milky with black chips where a lock lay deeper)
    reflectedLight.indirectSpecular.addAssign(vec3(irradiance).mul(sheen).div(Math.PI).mul(m.skyNode ?? (m.fibreNode as N).mul(0.5).add(0.35).mul((m.depthNode2 as N).mul(0.8).add(0.2))).mul(m.shineNode.mul(0.5).add(0.8)));
  }
}
/** also the light of the older card hair (build/mhHair.ts) */
export class GroomMaterial extends THREE.MeshPhysicalNodeMaterial {
  strandNode: N; coilNode: N; shineNode: N; depthNode2: N; widthNode: N; shiftNode: N; fibreNode: N; /** how much of the sky's sheen shows */ skyNode: N = null;
  setupLightingModel(): any { return new (GroomLighting as any)(); }
}

let mat: GroomMaterial | null = null, atlas: THREE.Texture | null = null, atlasP: Promise<THREE.Texture> | null = null;
const holder = () => { if (!atlas) { atlas = new THREE.DataTexture(new Uint8Array([128, 200, 128, 0]), 1, 1); atlas.needsUpdate = true; } return atlas; };
/** the atlas, once; heads of hair built before it lands show it as soon as it does */
export function loadHairAtlas(base: string): Promise<THREE.Texture> {
  return (atlasP ??= new THREE.TextureLoader().loadAsync(`${base}hair_atlas.webp`).then((t) => { t.colorSpace = THREE.NoColorSpace; t.anisotropy = 4; t.name = 'hair:atlas'; atlas = t; if (mapNode) mapNode.value = t; return t; }));
}
let mapNode: N = null, atlasBase = '', atlasTold = false;
/** where the atlas is (set once at start-up): whoever builds hair first fetches it */
export function setHairAtlasBase(base: string) { atlasBase = base; }
/** starts fetching the atlas if nobody has; until it lands only the scalp's tone shows (strands without it were solid strips) */
export function wantHairAtlas() { if (atlasTold || !atlasBase) return; atlasTold = true; loadHairAtlas(atlasBase).catch((e) => console.warn('characters: hair atlas', e)); }

export function groomMaterial(): THREE.MeshPhysicalNodeMaterial {
  if (mat) return mat;
  const m = new GroomMaterial({ side: THREE.DoubleSide }) as GroomMaterial;
  const uC = uniform(new THREE.Vector3()).onObjectUpdate(({ object }: any) => of(object).color) as N, uG = uniform(new THREE.Vector3()).onObjectUpdate(({ object }: any) => of(object).greyColor) as N, uL = uniform(new THREE.Vector4()).onObjectUpdate(({ object }: any) => of(object).look) as N;
  const A = attribute('hA', 'vec4') as N, along = A.x, dep = A.y, rnd = A.z, cap = A.w.greaterThan(0.5), P = positionGeometry;
  // the tips trail the head a little as it moves (index.ts): most at the tip and on the top layer, none at the root
  // (sway: metres the head has travelled ahead of them; turn: the angle it has turned ahead of them, about `pivot`: an arc round the skull)
  const uS = uniform(new THREE.Vector3()).onObjectUpdate(({ object }: any) => of(object).sway) as N, uT = uniform(new THREE.Vector3()).onObjectUpdate(({ object }: any) => of(object).turn) as N, uP = uniform(new THREE.Vector3()).onObjectUpdate(({ object }: any) => of(object).pivot) as N;
  const flex = select(cap, float(0), along.mul(along).mul(dep.mul(0.75).add(0.25))) as N;
  // rain (0..1, shared with skin and cloth): hair darkens, shines a little, parts into strands and settles (half a millimetre: more took
  // the strands under the scalp's tone, and wet hair broke into black patches from a metre off)
  const wet = charUniforms.wetness as N;
  m.positionNode = (positionLocal as N).add(uS.add(uT.cross((positionLocal as N).sub(uP))).mul(flex)).sub((normalLocal as N).mul(select(cap, float(0), wet.mul(dep).mul(smoothstep(0, 0.5, along)).mul(0.0005))));
  mapNode = texture(holder(), uv()); const t: N = mapNode, mip = max(float(0), log2(max(fwidth(uv().x), fwidth(uv().y)).mul(1024)));
  // strand against strand at the size the eye gets it: photographs keep a lighter hair beside a darker one down to the pixel (silver is
  // bright hairs over dark ones), where the atlas has averaged to a flat clump. Streaks along the card about two pixels wide,
  // in steps of two so they stay put; they fade where a whole head is a few pixels
  const texel = fwidth(uv().x).mul(1024), step2 = exp2(floor(log2(max(texel.mul(1.5), 1.5)).add(0.5))), streak = mx_noise_float(vec3(uv().x.mul(1024).div(step2), uv().y.mul(9), rnd.mul(37))).mul(1.5).clamp(-1, 1).mul(smoothstep(24, 6, texel)) as N;
  const tone = t.r.add(streak.mul(0.3)).clamp(0, 1.2), under = t.g.add(streak.mul(0.16)).clamp(0, 1);
  // ---- cover. Strands thinner than a pixel average out in the mips: the cut-off falls with them so far hair keeps its mass
  // a lock near the edge doesn't start as a block: over its first half only its strongest strands show, then the rest join them
  const loose = smoothstep(0, 0.1, A.w).mul(smoothstep(0.14, 0.12, A.w)).mul(smoothstep(mix(0.26, 1.5, uL.z), 0.03, along));
  // toward its end a lock thins out strand by strand, each at its own length: no feather's point
  const fine_ = () => smoothstep(0.13, 0.17, A.w) as N;
  const raw = t.a.mul(mip.mul(0.1).add(1)).add(streak.mul(0.14).mul(smoothstep(0.02, 0.25, t.a))), cut = mix(float(0.44), float(0.36), mip.mul(0.3).clamp(0, 1)).add(wet.mul(0.1)).add(loose.mul(0.5)).add(smoothstep(0.45, 1, along).mul(fine_().oneMinus()).mul(uL.z.oneMinus()).mul(0.3))
    // a card of coils has no outline of its own: toward its sides and its end only whole single curls are left of it
    .add(smoothstep(0.62, 0.05, fract(uv().x.mul(8)).mul(2).sub(1).abs().oneMinus()).max(smoothstep(0.35, 0.95, along)).mul(fine_().oneMinus()).mul(uL.z).mul(mip.mul(-0.22).add(0.62).max(0)));
  const sharp = raw.sub(cut).div(max(fwidth(raw).mul(1.4), 0.3)).add(0.5).clamp(0, 1), card = mix(sharp, raw.mul(1.15).clamp(0, 1), mip.sub(0.6).mul(0.5).clamp(0, 0.6)).mul(smoothstep(1.0, 0.8, along)).mul(smoothstep(-0.02, 0.05, along));
  const stub = A.w.greaterThan(0.43).and(A.w.lessThan(0.5)), fuzz = mx_noise_float(select(stub, vec3(uv().x.mul(110), uv().y.mul(60), rnd.mul(37)), P.mul(POS_SCALE).mul(select(cap.and(dep.greaterThan(0.5)), select(dep.greaterThan(0.8), vec3(105, 48, 105), vec3(330, 330, 330)), vec3(1500, 700, 1500))))).mul(0.5).add(0.5), 
    // a parting: a soft pale valley a centimetre wide, half scalp in its middle, never a line (uv: signed distance from it, and how far it runs)
    parting = mix(float(1), smoothstep(0, 1, uv().x.sub(0.5).mul(100).add(fuzz.sub(0.5).mul(5)).abs().div(5)).mul(0.16).add(0.84), uv().y),
    scalp = along.mul(1.1).sub(fuzz.mul(0.1)).clamp(0, 1).mul(parting);
  // the hairline's single hairs are thinner than a pixel: their share of it, never a cut-out chip
  const fine = smoothstep(0.13, 0.17, A.w), across = fract(uv().x.mul(8)).mul(2).sub(1).abs().oneMinus(), thin = raw.mul(float(0.4).sub(A.w).div(0.2).clamp(0, 1).mul(2.1)).clamp(0, 0.95).mul(smoothstep(0.05, 0.6, across)).mul(smoothstep(1.0, 0.55, along)).mul(smoothstep(-0.02, 0.15, along));
  const ign = fract(float(52.9829189).mul(fract(dot(screenCoordinate.xy, vec2(0.06711056, 0.00583715))))), 
    // stubble (0.47): a patch of the cropped-hair tile lying on the skin, about one hair in five of it kept, no border; a grain and a shade once
    // the hairs are thinner than a pixel
    few = step(fract(t.b.mul(5.3)), float(0.22)), grain = smoothstep(0.52, 0.85, fuzz), near = smoothstep(1.7, 0.8, mip), patch = mix(grain.mul(0.62).add(0.15), raw.mul(1.8).clamp(0, 0.9).mul(few).add(0.09), near).mul(smoothstep(0.02, 0.4, across)).mul(smoothstep(0, 0.2, along)).mul(smoothstep(1, 0.8, along)).mul(dep),
    a0 = select(cap, scalp, select(stub, patch, mix(card, thin, fine))) as N;
  m.opacityNode = a0.add(ign.sub(0.5).mul(select(cap, float(0.25), mix(float(0.05), float(0.25), fine))).mul(a0.mul(a0.oneMinus()).mul(4).clamp(0, 1))).clamp(0, 1);
  // no alphaTest: with alpha to coverage three.js turns everything just over the test value fully solid (NodeMaterial.setupDiffuseColor),
  // which threw away every part-covered edge. A mask drops the empty texels; shadows keep the solid part
  m.alphaTest = 0; m.alphaToCoverage = true; (m as N).maskNode = a0.greaterThan(0.02); solidMask = (m as N).maskNode;
  // Ultra: no samples to share a pixel out among, but every frame is blended into the last ones (TRAA). A hair is there or not by a threshold
  // that is another one each frame, and what the eye gets is the average (three's own alphaHash stands still: soft edges stayed dots)
  const f = (frameId as N).mod(64).toFloat(), noise = fract(float(52.9829189).mul(fract(dot(screenCoordinate.xy, vec2(0.06711056, 0.00583715)))).add(f.mul(0.61803399))); // (golden steps: each pixel runs evenly through the thresholds)
  hashedMask = a0.greaterThan(noise.mul(0.96).add(0.03)); (m as N).maskShadowNode = a0.greaterThan(0.4);
  // ---- colour: strand tone, locks a shade apart, darker at the root and deep inside, single grey strands
  const id = t.b.add(streak.mul(0.42)).clamp(0, 1), w = mip.mul(0.14).add(0.05), temple = smoothstep(0.045, 0.062, P.x.mul(POS_SCALE).abs()).mul(smoothstep(0.05, 0.012, P.y.mul(POS_SCALE))).mul(smoothstep(-0.035, 0.015, P.z.mul(POS_SCALE))), g = uL.x.add(uL.w.mul(temple)).clamp(0, 1) as N, wg = w.mul(g.mul(7).clamp(0.1, 1)), /* (a few gray hairs are a few: a wide step made one in ten of them) */ gk = smoothstep(g.oneMinus().sub(wg), g.oneMinus().add(wg), id.mul(0.98)).mul(smoothstep(0, 0.03, g));
  const grey = select(cap, g, gk) as N, 
    // blond, sandy and red hair is never one colour: darker, browner strands between the light ones, and darker toward the root
    mean = mix(uC, uG, uL.x) as N, top_ = max(mean.x, max(mean.y, mean.z)) as N, chroma = top_.sub(min(mean.x, min(mean.y, mean.z))).div(top_.add(0.001)) as N, fair = chroma.mul(smoothstep(0.045, 0.13, mean.dot(vec3(0.3, 0.6, 0.1)))).clamp(0, 1) as N,
    low_ = smoothstep(0.35, 0.8, fract(id.mul(3.7).add(rnd.mul(0.6)))).mul(0.62).max(smoothstep(0.5, 0.0, along).mul(0.7)).mul(fair) as N,
    body = mix(uC, uG.mul(mix(0.9, 1.08, fract(id.mul(7.3)))), grey).mul(select(cap, mix(vec3(1), vec3(0.55, 0.5, 0.47), fair), mix(vec3(1), vec3(0.48, 0.39, 0.34), low_)));
  // light hair carries light from strand to strand and fills its own shadows: the paler, the less any of this shows
  const pale: N = mean.dot(vec3(0.3, 0.6, 0.1)).mul(2.6).clamp(0, 0.8).mul(chroma.mul(-0.7).add(1)), toneP = mix(tone, float(0.6), pale.mul(0.2)), underP = mix(under, float(0.95), pale.mul(0.72)), lock = fract(sin(rnd.mul(91.7)).mul(437.5)).sub(0.5).mul(mix(0.26, 0.04, pale.mul(1.25))).add(1), rooty = mix(pale.mul(0.45).add(0.62), float(1), smoothstep(0, 0.35, along));
  const deepen = mix(mix(uL.z.mul(0.25).add(0.42), float(1.08), dep), float(1.06), pale.mul(0.85));
  m.colorNode = body.mul(wet.mul(-0.45).add(1)).mul(select(cap, mix(float(0.55).add(pale.mul(0.5)), fuzz.mul(mix(1.5, 0.7, pale)).add(mix(0.25, 0.75, pale)), dep), toneP.add(0.45).mul(underP.mul(0.75).add(0.42)).mul(lock).mul(rooty).mul(deepen)) as N);
  // both sides of a strip are lit as the outside of the hair: turned with the face, a strip seen from behind took the baked light from inside
  // the head, and crowns broke into black chips under an overcast sky
  m.normalNode = normalViewGeometry;
  // its shadow is cast by the 3 m version, whose locks stand a little prouder here and there: the fine ones under them went black in chips.
  // Shadow is looked up 18 mm further out, clear of the hair's own (the light model has its own depth for that)
  (m as N).receivedShadowPositionNode = (positionWorld as N).add((normalWorldGeometry as N).mul(0.018));
  m.roughness = 0.75; m.metalness = 0; m.specularIntensity = 0.15;
  (m as any).aoNode = select(cap, pale.mul(0.45).add(0.5), mix(pale.mul(0.45).add(0.4), float(1), dep).mul(underP.mul(0.6).add(0.4)));
  // ---- the light's inputs
  const Tv = normalize(modelViewMatrix.mul(vec4(tangentLocal as N, 0)).xyz), side = normalize((normalView as N).cross(Tv));
  m.coilNode = uL.z; m.shineNode = select(cap, dep.mul(uL.y).mul(0.8), uL.y.mul(fine.mul(-0.75).add(1)).add(wet.mul(uL.z.mul(-0.75).add(1)).mul(0.45)));
  // each strand's highlight sits a little off its neighbour's; coils point every way at once
  m.strandNode = normalize(Tv.add(side.mul(id.sub(0.5).mul(mix(0.22, 1.5, uL.z)))).add((normalView as N).mul(tone.sub(0.5).mul(mix(0.1, 0.9, uL.z)))));
  m.shiftNode = id.sub(0.5).mul(0.16);
  m.widthNode = mix(mix(float(0.19), float(0.125), uL.y), float(0.42), uL.z).add(g.mul(0.03)).mul(wet.mul(-0.4).add(1));
  m.depthNode2 = select(cap, pale.mul(0.7).add(0.05), dep.mul(0.75).add(along.mul(0.2)).add(under.mul(0.12)).clamp(0, 1));
  // (single hairs over the locks: a third of their gloss, or each one was a white fleck on dark hair)
  m.fibreNode = select(cap, mix(float(0.12), fuzz.mul(0.9).add(0.1), dep), under.mul(1.1).add(tone.sub(0.5).mul(0.6)).clamp(0.05, 1.3).mul(fine.mul(-0.62).add(1)).mul(smoothstep(1.6, 3.6, mip).mul(-0.62).add(1))); // (and a card a few pixels wide glints as one: from 3 m off that was a white fleck)
  // (the scalp's tone takes the sky as the hair over it does: with none, every gap between locks was a black chip under an overcast sky)
  m.skyNode = select(cap, mix(float(0.5), float(0.12), uL.z), (m.fibreNode as N).mul(0.5).add(0.35).mul((m.depthNode2 as N).mul(0.8).add(0.2)).mul(fine.mul(-0.65).add(1))); void pow;
  return (mat = m);
}
/** Ultra draws without samples under a temporal AA: noise that changes each frame resolves there, coverage can't */
let solidMask: N = null, hashedMask: N = null, hashed = false;
export function setHairHashed(on: boolean) { const m = groomMaterial(); if (hashed === on) return; hashed = on; (m as N).maskNode = on ? hashedMask : solidMask; m.alphaToCoverage = !on; m.needsUpdate = true; }
