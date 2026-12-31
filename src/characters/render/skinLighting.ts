/**
 * Skin lighting for character heads (and any material that sets `skinWeightNode`):
 *  - pre-integrated diffuse (Penner-style, analytic): per-channel wrapped N·L whose wrap grows with
 *    the surface curvature, so light bleeds red across the terminator on the nose, lips, ears and
 *    eyelids but not on the flat cheek; and per-channel normals (red mostly from the smooth
 *    geometric normal, blue from the detail normal), so pores and fine wrinkles soften in red the
 *    way scattered light softens them in life;
 *  - dual-lobe specular (two GGX lobes, 85/15, the second sharper): the broad sheen of skin
 *    plus the tight highlight of its oily film;
 *  - thin-region transmission (ears, nostrils), as MeshSSSNodeMaterial's model.
 * With skinWeightNode = 0 it reduces to the stock Lambert + GGX (eyes, teeth, cloth).
 */
import * as THREE from 'three/webgpu';
import {
  cameraWorldMatrix,
  BRDF_GGX, BRDF_Lambert, F_Schlick, float, vec3, mix, normalView, normalViewGeometry, normalWorldGeometry, positionWorld,
  positionViewDirection, diffuseContribution, smoothstep, roughness, specularColor, specularColorBlended, specularF90, fwidth, length, mrt, vec4, uniform, output,
} from 'three/tsl';

/** 1 while the screen-space SSS pass (skinSSS.ts) runs: the analytic wrap then only covers what the blur can't
 *  (sub-pixel scattering on distant faces), so the two don't scatter twice */
export const skinPost = uniform(0);
/** ?noskinlight: the stock model on skin (A/B for the skin terms) */
/** red channel's share of the geometric normal (0.7 before 2026-12-03: the low-poly lip crease glowed red; the SSS pass softens red properly) */
const SKIN_NR = 0.1;
/** ?darkspec0: no dark-skin specular lift (A/B) */
/** ?deepwrap=: the deep-skin wrap's strength (0 = off) */
const DEEP_WRAP = typeof location !== 'undefined' && location.search.includes('deepwrap=') ? +new URLSearchParams(location.search).get('deepwrap')! : 0.5;
const DARK_SPEC = typeof location !== 'undefined' && location.search.includes('darkspec0') ? 0 : 0.42; // 0.6 read as oiled plastic on Odessa (board 101)
/** ?orangeedge: the narrow red wrap. It drew an orange line round every shadow under a lamp; light carried through skin is wider and, at arm's length,
 *  only a little redder than the skin itself (docs/refs/faces.md 2.3: 1.8 mm red against 1.0 and 0.65) */
const OLD_EDGE = typeof location !== 'undefined' && location.search.includes('orangeedge');
const NO_SKIN_LIGHT = typeof location !== 'undefined' && location.search.includes('noskinlight');
/** Set before the first frame when the frame is drawn through a pass with an `sss` MRT target (skinSSS.ts): skin
 *  materials then write their weight to it. Off by default: an mrtNode on a material rendered straight to the
 *  canvas replaces its colour output. */
export const skinMRT = { enabled: false };

import { outdoors, roomIndirect, roomKey } from './roomLight';
type N = any;
/** ?roomlight: skin takes a room's own light (roomLight.ts); off until interiors' lightAt answers in the game */
const ROOM_LIGHT = false;   // roomPeople.ts wraps every lit material, this one too; with both on, each took the other's key away and faces went flat

/** ?nosheen: without it; window.__sheen sets it live for a pair of pictures from one page */
const SHEEN_K = !(typeof location !== 'undefined' && location.search.includes('nosheen'));
export const sheenU: N = uniform(1); if (typeof window !== 'undefined') Object.defineProperty(window, '__sheen', { configurable: true, get: () => sheenU.value, set: (x: number) => { sheenU.value = x; } });
const FACETS = typeof location !== 'undefined' && location.search.includes('facets');
class SkinLightingModel extends (THREE as any).PhysicalLightingModel {
  // the sky fill's sheen on skin: with no environment map (night streets, the close-up set) skin gets no indirect specular
  // at all, so deep skin, whose form reads through its sheen, went to black while the clothing next to it stayed lit
  // (Odessa at 22:30: 1% of Marjorie's face brightness against 16% by day; oversight on board 110c). A Fresnel-weighted
  // share of the irradiance, toward grazing, weighted to dark albedo like the direct lobes' lift (GTA/RDR night rim); low
  // light only (eyeLight): by day it doubled Odessa's face and greyed it
  indirect(builder: any) {
    if (ROOM_LIGHT) { roomIndirect(builder); this.direct({ ...roomKey(), reflectedLight: builder.context.reflectedLight }, builder, true); }
    super.indirect(builder);
    const m = builder.material as SkinNodeMaterial;
    const { irradiance, reflectedLight } = builder.context;
    // the eye's catch-light: the sky's reflection in the wet cornea, sized as a soft window (eyeCatchNode: 0..1 where the
    // mirror direction meets it). From the irradiance, so it dims with the sky at night; with no environment map the
    // cornea's clearcoat reflected nothing and the eyes read as black dots (oversight on board 127)
    if (m.eyeCatchNode) reflectedLight.indirectSpecular.addAssign(vec3(irradiance).mul(m.eyeCatchNode).mul(EYE_CATCH_K).mul(OLD_CATCH ? 1 : catchGain));
    // sky and street in the skin's own oil, by day (look critic's find: with no environment map there was none, and deep skin, whose form reads
    // through it, went flat in open shade). The light is taken where the reflection points, not where the skin does: from the sky on forehead,
    // bridge and cheekbones, from the darker street under the jaw; less where the measured openness is low. At night the rim below takes over
    if (SHEEN_K && m.skinWeightNode) {
      const v: N = normalView.dot(positionViewDirection).clamp(0, 1), up = (d: N) => d.y.mul(0.5).add(0.5).mul(0.7).add(0.3), rw: N = (positionViewDirection as N).negate().reflect(normalView).transformDirection(cameraWorldMatrix), nw: N = (normalView as N).transformDirection(cameraWorldMatrix);
      const open: N = ((m.specularIntensityNode ?? float(0.62)) as N).mul(1.6).clamp(0, 1), f: N = (float(1).sub(v).pow(4) as N).mul(0.1).add(0.032);
      reflectedLight.indirectSpecular.addAssign(vec3(irradiance).mul(1 / Math.PI).mul(up(rw).div(up(nw))).mul(f).mul(open).mul(mix(float(1.9), float(0.45), smoothstep(0.34, 0.6, roughness))) /* oily forehead, nose and lids, matte cheeks */.mul(float(1).sub(smoothstep(0.04, 0.2, diffuseContribution.dot(vec3(0.3, 0.6, 0.1)))).mul(0.8).add(1)) /* deep skin shows its form by this shine: it is as strong as on fair skin and its own colour is not */.mul(m.skinWeightNode).mul(sheenU).mul(smoothstep(0.15, 0.6, eyeLight)));
    }
    if (!NIGHT_RIM || !m.skinWeightNode) return;
    const sw: N = m.skinWeightNode;
    const nv: N = normalView.dot(positionViewDirection).clamp(0, 1);
    const fr: N = float(1).sub(nv).pow(3).mul(0.85).add(0.04);
    const dark: N = float(1).sub(smoothstep(0.04, 0.2, diffuseContribution.dot(vec3(0.3, 0.6, 0.1))));
    // (in the skin's own hue: colourless, it drew gray rims on Walter and Odessa in every lit room at night, where the sky is dark but
    // the room's fill is strong: WS9's face_light board. ?oldashen)
    const hue: N = OLD_ASHEN ? vec3(1) : mix(vec3(1), diffuseContribution.div(diffuseContribution.r.max(diffuseContribution.g).max(diffuseContribution.b).max(1e-4)), 0.85);
    reflectedLight.indirectSpecular.addAssign(vec3(irradiance).mul(hue).mul(fr).mul(dark.mul(0.75).add(0.25)).mul(sw).mul(RIM_K).mul(float(1).sub(smoothstep(0.15, 0.6, eyeLight))));
  }
  direct({ lightDirection, lightColor, reflectedLight }: { lightDirection: N; lightColor: N; reflectedLight: N }, builder: any, fromRoom = false) {
    if (ROOM_LIGHT && !fromRoom) lightColor = outdoors(lightColor);
    const m = builder.material as SkinNodeMaterial;
    const sw: N = NO_SKIN_LIGHT ? float(0) : (m.skinWeightNode ?? float(1));
    // curvature (1/m) from screen derivatives of the geometric normal and position; 0..1 over
    // a flat cheek (~10/m) to the nose tip and lips (~70/m)
    const curv = length(fwidth(normalWorldGeometry)).div(length(fwidth(positionWorld)).max(1e-5));
    const c01 = curv.sub(8).div(60).clamp(0, 1).mul(sw);
    const L = lightDirection;
    // (red took 70% of the geometric normal: in a low-poly crease such as under the lower lip that normal faces the light
    // while the detail normal is in shadow, so the crease glowed red: SKIN_NR)
    const nR = mix(normalView, normalViewGeometry, sw.mul(SKIN_NR)).normalize();
    const nG = mix(normalView, normalViewGeometry, sw.mul(0.05)).normalize();
    const ndl = vec3(nR.dot(L), nG.dot(L), normalView.dot(L));
    // curvature wrap: red light bleeding past the terminator on the nose, ears and lips. It was 0.32/0.12/0.05, which
    // flooded shadowed creases (under Teddy's lower lip, round the eyes) with red, read as smeared lipstick and an
    // orange cast: the screen-space curvature spikes at the mesh's geometric creases. A third of that, curvature softened.
    // deep skin: a broader, warm-neutral wrap (light carried past the terminator by subsurface scattering, which deep
    // skin shows as soft form in the shade rather than a red edge). Without it Odessa's shadow side went flat black
    // while the lit side was fine (oversight on board 113/114). Weighted to dark albedo: light skin is unchanged
    const darkW = float(1).sub(smoothstep(0.04, 0.2, diffuseContribution.dot(vec3(0.3, 0.6, 0.1)))).mul(sw);
    const wrap = c01.mul(c01).mul(OLD_EDGE ? vec3(0.12, 0.04, 0.015) : vec3(0.11, 0.085, 0.07)).add((OLD_EDGE ? vec3(0.05, 0.018, 0.008) : vec3(0.09, 0.078, 0.07)).mul(sw)).mul(skinPost.mul(-0.6).add(1)).add(vec3(1, 0.9, 0.81).mul(darkW).mul(DEEP_WRAP));
    const pre0 = ndl.add(wrap).div(wrap.add(1)).clamp(0, 1);
    // the body's skin is coarse: at the edge of its own shade the shadow map calls one triangle lit and the next not, and the light carried
    // past the edge drew them as red wedges down a throat (low sun, board 2 of Delphine). There it is gone before that edge. ?facets
    const pre: N = m.facetGuard && !FACETS ? pre0.mul(mix(float(1), smoothstep(0.02, 0.22, normalViewGeometry.dot(L)), sw.mul(m.facetGuard))) : pre0;
    // keep the lit side's energy (wrapping lightens the whole surface slightly): at N·L = 1 it's 1
    const diffIrr: N = pre.mul(lightColor);
    const halfDir = L.add(positionViewDirection).normalize();
    const dotVH = positionViewDirection.dot(halfDir).clamp();
    const F: N = (F_Schlick as N)({ f0: specularColor, f90: specularF90, dotVH });
    reflectedLight.directDiffuse.addAssign(diffIrr.mul((BRDF_Lambert as N)({ diffuseColor: diffuseContribution })).mul(F.oneMinus()));
    const dotNL = normalView.dot(L).clamp();
    const s1: N = (BRDF_GGX as N)({ lightDirection: L, f0: specularColorBlended, f90: specularF90, roughness });
    const s2: N = (BRDF_GGX as N)({ lightDirection: L, f0: specularColorBlended, f90: specularF90, roughness: roughness.mul(0.62).max(0.1) });
    const spec0 = mix(s1, s1.mul(0.85).add(s2.mul(0.15)), sw);
    // deep skin reads its form through highlights and sheen (the diffuse is dark): F0 doesn't change with melanin, but
    // under ACES and a dim interior the stock lobe was lost and faces read flat black (Odessa, Delphine on UI's
    // cutscene boards). A lift of up to 1.6x on the skin lobes for dark albedo; light skin is unchanged.
    const dark = float(1).sub(smoothstep(0.04, 0.2, diffuseContribution.dot(vec3(0.3, 0.6, 0.1)))).mul(sw);
    const spec = spec0.mul(dark.mul(DARK_SPEC).add(1));
    reflectedLight.directSpecular.addAssign(dotNL.mul(lightColor).mul(spec).mul((this as any).multiScatteringCompensation));
    // (never through a neck or a chest: it drew red squiggles down every throat with the sun behind)
    // transmission through thin parts (ears, nostrils): light from behind, scaled by thickness colour
    if (m.thicknessColorNode) {
      const sh: N = L.add(normalView.mul(m.thicknessDistortionNode)).normalize();
      const sd: N = (float as N)((positionViewDirection as N).dot(sh.negate()).saturate().pow(m.thicknessPowerNode).mul(m.thicknessScaleNode));
      // no thickness map: thin parts are where the surface curves tightly (ear rims, nostrils, lid edges). Uniform over the
      // face, a back light glowed red through the chin and under the lower lip
      const thin: N = mix(float(1), c01.mul(0.85).add(0.15), sw);
      reflectedLight.directDiffuse.addAssign(vec3(sd.add(m.thicknessAmbientNode).mul(m.thicknessColorNode)).mul(m.thicknessAttenuationNode.mul(lightColor)).mul(thin).mul(m.facetGuard ? float(1).sub(m.facetGuard) : float(1)));
    }
  }
}

/** The scene's sky-fill level (0..~1), set per frame by rocketbox.updateEyeLight: 1 by day and under the studio set,
 *  ~0.07 at night. The eye fill and the skin's night sheen scale with it. */
export const eyeLight = uniform(1);
/** the strip of open sky over the street, as a broad soft shine across the top of each wet iris: how high (x), half its width and height (y, z)
 *  and how strong (w; none where the sun is the light, whose own glint is small and hard). ?noeyesky; window.__eyeSky sets it live */
export const eyeSky: N = uniform(new THREE.Vector4(0.2, 0.36, 0.15, 0.45)), eyeSkyOn: N = uniform(1);
if (typeof window !== 'undefined') Object.defineProperty(window, '__eyeSky', { configurable: true, get: () => eyeSky.value, set: (a: number[]) => { eyeSky.value.fromArray(a); } });
/** ?nightrim0: no sky-fill sheen on skin (A/B) */
const NIGHT_RIM = !(typeof location !== 'undefined' && location.search.includes('nightrim0'));
/** The catch-light's window (view space), set per frame by updateCatchLight: its centre direction, its half-extent across and up
 *  (radians, about; wider than tall), and a strength scale (a tight sun window is brighter than a broad sky one). */
export const catchDir = uniform(new THREE.Vector3(-0.16, 0.11, 0.98).normalize());
export const catchSize = uniform(new THREE.Vector2(0.07, 0.045));
export const catchGain = uniform(1);
/** the dominant directional light, view space, unclamped, and its colour x intensity (hair highlights: build/mhHair.ts);
 *  a default key up and to the left when the scene has none */
export const keyDirView = uniform(new THREE.Vector3(-0.35, 0.75, 0.55).normalize());
export const keyColour = uniform(new THREE.Color(1, 0.97, 0.92));
const sunsOf = new WeakMap<THREE.Object3D, THREE.DirectionalLight[]>();
let catchFrame = -1;
const _l = new THREE.Vector3(), _u = new THREE.Vector3(), _t = new THREE.Vector3();
/** The catch-light follows the dominant light: the brightest directional light (the sun, a key) when it is on the viewer's
 *  side of the face, else the sky above the camera; kept inside the lids' opening, where a reflection can show. ?oldcatch: the
 *  fixed window of board 130. */
export function updateCatchLight(scene: THREE.Object3D, camera: THREE.Camera, frame: number) {
  if (frame === catchFrame) return; catchFrame = frame;
  let ds = sunsOf.get(scene);
  if (!ds) { ds = []; scene.traverse((o) => { if ((o as THREE.DirectionalLight).isDirectionalLight) ds!.push(o as THREE.DirectionalLight); }); sunsOf.set(scene, ds); }
  let best: THREE.DirectionalLight | null = null, bi = 0;
  for (const d of ds) { if (!d.visible) continue; const i = d.intensity * (0.2126 * d.color.r + 0.7152 * d.color.g + 0.0722 * d.color.b); if (i > bi) { bi = i; best = d; } }
  camera.updateMatrixWorld();
  const vi = camera.matrixWorldInverse;
  _u.set(0, 1, 0).transformDirection(vi); // world up, in view space
  // the sky's brightest band as the cornea sees it: above the camera, toward the viewer
  _t.set(0, 0, 1).addScaledVector(_u, 0.35).normalize();
  let sunW = 0;
  if (best) {
    best.updateMatrixWorld(); best.target.updateMatrixWorld();
    _l.setFromMatrixPosition(best.matrixWorld).sub(_l.clone().setFromMatrixPosition(best.target.matrixWorld)).normalize().transformDirection(vi);
    // a sun behind the head reflects nowhere the viewer can see; the share of the light that is the sun's (vs the sky's fill)
    keyDirView.value.copy(_l); keyColour.value.copy(best.color).multiplyScalar(Math.min(4, best.intensity));
    sunW = 0.6 * Math.min(1, Math.max(0, (_l.z + 0.1) / 0.5)) * Math.min(1, bi / (bi + eyeLight.value * 1.2 + 1e-3)); // (at most 0.6: a full pull put the glint off the visible cornea on half the faces)
    _t.lerp(_l, sunW).normalize();
  }
  const x = Math.min(0.3, Math.max(-0.3, _t.x)), y = Math.min(0.06 - 0.022 * (1 - sunW), Math.max(-0.04, _t.y)); // (0.15 put a high sun under the upper lid)
  eyeSkyOn.value = (1 - 0.7 * sunW / 0.6) * Math.min(1, eyeLight.value);
  if (OLD_CATCH) return;
  catchDir.value.set(x, y, Math.sqrt(Math.max(0.5, 1 - x * x - y * y))).normalize();
  // a broad sky window, soft and dimmer per area; a sun window smaller and a little brighter
  // (without the sun the whole sky above the street lies in the eye: it was a dot under the lid, and the eyes looked dead in open shade)
  catchSize.value.set(0.115 - 0.055 * sunW, 0.072 - 0.034 * sunW);
  catchGain.value = 0.85 + 0.35 * sunW + 0.75 * (1 - sunW) * Math.min(1, eyeLight.value);
}
const OLD_CATCH = typeof location !== 'undefined' && location.search.includes('oldcatch');
/** catch-light strength over the irradiance (?eyecatch=k; 0 = off) */
const EYE_CATCH_K = typeof location !== 'undefined' && new URLSearchParams(location.search).has('eyecatch') ? +new URLSearchParams(location.search).get('eyecatch')! : OLD_CATCH ? 2.2 : 1.0; // (1.0: about half the board-130 brightness, oversight)
const OLD_ASHEN = typeof location !== 'undefined' && location.search.includes('oldashen');
/** strength of the sky-fill sheen (fraction of the irradiance, at grazing, on the darkest skin) */
const RIM_K = typeof location !== 'undefined' && location.search.includes('rimk=') ? +new URLSearchParams(location.search).get('rimk')! : OLD_ASHEN ? 0.35 : 0.22;

export class SkinNodeMaterial extends THREE.MeshSSSNodeMaterial {
  /** 1 = skin (pre-integrated diffuse, dual-lobe specular), 0 = stock physical. */
  skinWeightNode: N = null;
  /** the eye's catch-light mask (render/materials.ts), added as sky reflection in the indirect pass */
  eyeCatchNode: N = null;
  /** a coarse mesh: no direct light at the very edge of its own shade (direct) */
  facetGuard: N = null;
  /** flags skin pixels for the SSS pass (an `sss` MRT output; ignored when the pass has no such target) */
  setup(builder: any) {
    if (skinMRT.enabled && this.skinWeightNode && !(this as any).mrtNode) (this as any).mrtNode = mrt({ output, sss: vec4(this.skinWeightNode, 0, 0, 1) });
    return super.setup(builder);
  }
  setupLightingModel(): any {
    const s = this as any;
    return new (SkinLightingModel as any)(s.useClearcoat, s.useSheen, s.useIridescence, s.useAnisotropy, s.useTransmission, s.useDispersion);
  }
}
