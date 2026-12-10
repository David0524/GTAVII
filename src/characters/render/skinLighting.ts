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
const DARK_SPEC = typeof location !== 'undefined' && location.search.includes('darkspec0') ? 0 : 0.25; // 0.6 read as oiled plastic on Odessa (board 101)
const NO_SKIN_LIGHT = typeof location !== 'undefined' && location.search.includes('noskinlight');
/** Set before the first frame when the frame is drawn through a pass with an `sss` MRT target (skinSSS.ts): skin
 *  materials then write their weight to it. Off by default: an mrtNode on a material rendered straight to the
 *  canvas replaces its colour output. */
export const skinMRT = { enabled: false };

type N = any;

class SkinLightingModel extends (THREE as any).PhysicalLightingModel {
  // the sky fill's sheen on skin: with no environment map (night streets, the close-up set) skin gets no indirect specular
  // at all, so deep skin, whose form reads through its sheen, went to black while the clothing next to it stayed lit
  // (Odessa at 22:30: 1% of Marjorie's face brightness against 16% by day; oversight on board 110c). A Fresnel-weighted
  // share of the irradiance, toward grazing, weighted to dark albedo like the direct lobes' lift (GTA/RDR night rim); low
  // light only (eyeLight): by day it doubled Odessa's face and greyed it
  indirect(builder: any) {
    super.indirect(builder);
    const m = builder.material as SkinNodeMaterial;
    const { irradiance, reflectedLight } = builder.context;
    // the eye's catch-light: the sky's reflection in the wet cornea, sized as a soft window (eyeCatchNode: 0..1 where the
    // mirror direction meets it). From the irradiance, so it dims with the sky at night; with no environment map the
    // cornea's clearcoat reflected nothing and the eyes read as black dots (oversight on board 127)
    if (m.eyeCatchNode) reflectedLight.indirectSpecular.addAssign(vec3(irradiance).mul(m.eyeCatchNode).mul(EYE_CATCH_K));
    if (!NIGHT_RIM || !m.skinWeightNode) return;
    const sw: N = m.skinWeightNode;
    const nv: N = normalView.dot(positionViewDirection).clamp(0, 1);
    const fr: N = float(1).sub(nv).pow(3).mul(0.85).add(0.04);
    const dark: N = float(1).sub(smoothstep(0.04, 0.2, diffuseContribution.dot(vec3(0.3, 0.6, 0.1))));
    reflectedLight.indirectSpecular.addAssign(vec3(irradiance).mul(fr).mul(dark.mul(0.75).add(0.25)).mul(sw).mul(RIM_K).mul(float(1).sub(smoothstep(0.15, 0.6, eyeLight))));
  }
  direct({ lightDirection, lightColor, reflectedLight }: { lightDirection: N; lightColor: N; reflectedLight: N }, builder: any) {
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
    const wrap = c01.mul(c01).mul(vec3(0.12, 0.04, 0.015)).add(vec3(0.05, 0.018, 0.008).mul(sw)).mul(skinPost.mul(-0.6).add(1)).add(vec3(1, 0.8, 0.66).mul(darkW).mul(DEEP_WRAP));
    const pre = ndl.add(wrap).div(wrap.add(1)).clamp(0, 1);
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
    // transmission through thin parts (ears, nostrils): light from behind, scaled by thickness colour
    if (m.thicknessColorNode) {
      const sh: N = L.add(normalView.mul(m.thicknessDistortionNode)).normalize();
      const sd: N = (float as N)((positionViewDirection as N).dot(sh.negate()).saturate().pow(m.thicknessPowerNode).mul(m.thicknessScaleNode));
      // no thickness map: thin parts are where the surface curves tightly (ear rims, nostrils, lid edges). Uniform over the
      // face, a back light glowed red through the chin and under the lower lip
      const thin: N = mix(float(1), c01.mul(0.85).add(0.15), sw);
      reflectedLight.directDiffuse.addAssign(vec3(sd.add(m.thicknessAmbientNode).mul(m.thicknessColorNode)).mul(m.thicknessAttenuationNode.mul(lightColor)).mul(thin));
    }
  }
}

/** The scene's sky-fill level (0..~1), set per frame by rocketbox.updateEyeLight: 1 by day and under the studio set,
 *  ~0.07 at night. The eye fill and the skin's night sheen scale with it. */
export const eyeLight = uniform(1);
/** ?nightrim0: no sky-fill sheen on skin (A/B) */
const NIGHT_RIM = !(typeof location !== 'undefined' && location.search.includes('nightrim0'));
/** catch-light strength over the irradiance (?eyecatch=k; 0 = off) */
const EYE_CATCH_K = typeof location !== 'undefined' && new URLSearchParams(location.search).has('eyecatch') ? +new URLSearchParams(location.search).get('eyecatch')! : 2.2;
/** strength of the sky-fill sheen (fraction of the irradiance, at grazing, on the darkest skin) */
const RIM_K = typeof location !== 'undefined' && location.search.includes('rimk=') ? +new URLSearchParams(location.search).get('rimk')! : 0.35;

export class SkinNodeMaterial extends THREE.MeshSSSNodeMaterial {
  /** 1 = skin (pre-integrated diffuse, dual-lobe specular), 0 = stock physical. */
  skinWeightNode: N = null;
  /** the eye's catch-light mask (render/materials.ts), added as sky reflection in the indirect pass */
  eyeCatchNode: N = null;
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
