/**
 * Hair lighting (Marschner-lite, after Karis, "Physically Based Hair Shading in Unreal", 2016): per scene light,
 *  - R   (the cuticle's white reflection, shifted toward the root by the scales' tilt),
 *  - TT  (light through the strand, coloured: the glow of backlit hair),
 *  - TRT (the coloured secondary highlight, broader and shifted toward the tip),
 * each a longitudinal Gaussian M(θh) times an azimuthal N(φ) and Fresnel/absorption terms, plus a diffuse
 * multiple-scatter term (Kajiya-Kay-style wrap round the hair volume) that matters for light hair.
 *
 * Self-shadow: the light reaching a point is attenuated by the hair between it and the light (Beer-Lambert),
 * estimated from how deep the point sits in the hair volume (hairDepthNode, 0 at the outer surface, 1 at the
 * scalp) and how far round the volume from the light it faces (the volume normal against L). Not a deep
 * opacity map (there's no per-light hair shadow pass): it gets the dark interior and the lit/unlit sides of
 * a head of hair right; it can't put one lock's shadow on another.
 *
 * Strand direction: hairTangentNode (view space, root → tip). hairWeightNode: 1 for hair, 0 falls back to the
 * stock physical model (the merged Rocketbox face in a lead's hair draw).
 */
import * as THREE from 'three/webgpu';
import {
  BRDF_GGX, BRDF_Lambert, F_Schlick, float, vec3, mix, exp, sqrt, asin, cos, abs, max, normalView, normalViewGeometry,
  positionViewDirection, diffuseContribution, diffuseColor, roughness, specularColorBlended, specularF90, specularColor,
} from 'three/tsl';

type N = any;
const SQRT2PI = Math.sqrt(2 * Math.PI);
/** Longitudinal Gaussian, unit area: exp(-x²/2B²)/(√(2π)B) */
const g = (B: N, x: N) => exp(x.mul(x).div(B.mul(B).mul(-2))).div(B.mul(SQRT2PI));
/** Schlick Fresnel for a hair fibre (n = 1.55, f0 = 0.046) */
const fres = (c: N) => float(1).sub(c).clamp(0, 1).pow(5).mul(1 - 0.046).add(0.046);

class HairLightingModel extends (THREE as any).PhysicalLightingModel {
  direct({ lightDirection, lightColor, reflectedLight }: { lightDirection: N; lightColor: N; reflectedLight: N }, builder: any) {
    const m = builder.material as HairNodeMaterial;
    const hw: N = m.hairWeightNode ?? float(1);
    const L = lightDirection, V = positionViewDirection;
    // ---- stock surface lighting (for the face merged into the draw; hw = 0)
    const dotNL = normalView.dot(L).clamp();
    const surfDiff: N = dotNL.mul(lightColor).mul((BRDF_Lambert as N)({ diffuseColor: diffuseContribution }));
    const surfSpec: N = dotNL.mul(lightColor).mul((BRDF_GGX as N)({ lightDirection: L, f0: specularColorBlended, f90: specularF90, roughness }));
    // ---- hair
    const T: N = m.hairTangentNode ?? normalViewGeometry; // (a fallback that never runs: hair always sets it)
    const base: N = diffuseColor.rgb.clamp(0.001, 1);
    const sinL = T.dot(L).clamp(-1, 1), sinV = T.dot(V).clamp(-1, 1);
    const cosThD = cos(abs(asin(sinV).sub(asin(sinL))).mul(0.5)).max(0.05);
    // azimuth between L and V projected onto the strand's normal plane
    const Lp = L.sub(T.mul(sinL)), Vp = V.sub(T.mul(sinV));
    const cosPhi = Lp.dot(Vp).div(sqrt(Lp.dot(Lp).mul(Vp.dot(Vp))).add(1e-4)).clamp(-1, 1);
    const cosHalfPhi = sqrt(cosPhi.mul(0.5).add(0.5).clamp(0, 1));
    // longitudinal roughness and the scales' tilt (Karis: shift 0.035 rad; B from roughness²)
    const rough: N = m.hairRoughnessNode ?? float(0.35);
    const B = rough.mul(rough).max(0.01);
    const shift = m.hairShiftNode ?? float(0.035);
    const sum = sinL.add(sinV);
    // R
    const Mr = g(B.mul(Math.SQRT2).mul(cosThD), sum.sub(shift.mul(-2)));
    const Fr = fres(sqrt(L.dot(V).mul(0.5).add(0.5).clamp(0, 1)));
    const R = Mr.mul(cosHalfPhi.mul(0.25)).mul(Fr);
    // TT (backlit: strongest with the light behind)
    const Mtt = g(B.mul(0.5), sum.sub(shift));
    const nP = float(1.19).div(cosThD).add(cosThD.mul(0.36)), a = float(1).div(nP);
    const hTT = cosHalfPhi.mul(a.mul(cosPhi.mul(-0.8).add(0.6)).add(1));
    const fTT = fres(cosThD.mul(sqrt(float(1).sub(hTT.mul(hTT)).clamp(0, 1))));
    const Ttt = base.pow(sqrt(float(1).sub(hTT.mul(a).pow(2)).clamp(0, 1)).mul(0.5).div(cosThD));
    // coily hair scatters the transmitted light every which way (no coherent forward lobe), and dark hair absorbs it:
    // backlit, a black coily crop glowed as a beige cap. TT fades with the longitudinal roughness and the albedo.
    const coherent = float(1).sub(rough.sub(0.35).div(0.45).clamp(0, 1).mul(0.75));
    const TT = Mtt.mul(exp(cosPhi.mul(-3.65).sub(3.98))).mul(float(1).sub(fTT).pow(2)).mul(Ttt).mul(coherent).mul(base.dot(vec3(0.3, 0.6, 0.1)).sqrt().mul(1.4).clamp(0.15, 1));
    // TRT
    const Mtrt = g(B.mul(2), sum.sub(shift.mul(4)));
    const fTRT = fres(cosThD.mul(0.5));
    const Ttrt = base.pow(float(0.8).div(cosThD));
    const TRT = Mtrt.mul(exp(cosPhi.mul(17).sub(16.78))).mul(float(1).sub(fTRT).pow(2).mul(fTRT)).mul(Ttrt);
    const spec: N = vec3(R).add(TT).add(TRT).mul(m.hairSpecularNode ?? float(1));
    // diffuse multiple scattering round the volume (Nvol: the hair volume's radial normal). The albedo already
    // carries the baked root/inner-layer darkening (materials.ts), so the self-shadow below is kept mild.
    const Nv = normalViewGeometry;
    const wrap = max(Nv.dot(L).add(1).mul(0.5), 0).pow(1.6);
    const kk = sqrt(float(1).sub(sinL.mul(sinL)).clamp(0, 1)); // Kajiya-Kay diffuse: cos of the angle to the strand normal
    // + a multiple-scatter lobe that only light hair has (blond, red, grey carry light round the volume)
    const diff: N = base.mul(mix(kk, wrap, 0.6)).div(Math.PI).mul(1.15).add(base.mul(sqrt(base)).mul(wrap).mul(0.5 / Math.PI));
    // self-shadow: Beer-Lambert through the hair between the point and the light
    const depth: N = m.hairDepthNode ?? float(0);
    const behind = Nv.dot(L).mul(-1).clamp(0, 1);
    const dens: N = m.hairDensityNode ?? float(1);
    const tShadow = exp(depth.mul(1.1).add(behind.mul(1.8)).mul(dens).mul(-1));
    // light hair transmits more: the shadow lifts with the albedo (multiple scattering carries light inside)
    const shadow = mix(tShadow, float(1), base.dot(vec3(0.3, 0.6, 0.1)).mul(0.2));
    const hairDiff: N = diff.mul(lightColor).mul(shadow);
    const hairSpec: N = spec.mul(lightColor).mul(mix(shadow, float(1), 0.25).mul(tShadow.add(0.15).clamp(0, 1)));
    reflectedLight.directDiffuse.addAssign(mix(surfDiff, hairDiff, hw));
    reflectedLight.directSpecular.addAssign(mix(surfSpec.mul((this as any).multiScatteringCompensation), hairSpec, hw));
    void F_Schlick; void specularColor;
  }
}

export class HairNodeMaterial extends THREE.MeshPhysicalNodeMaterial {
  /** 1 = hair (Marschner-lite), 0 = stock physical (a face merged into the draw) */
  hairWeightNode: N = null;
  /** strand direction, view space, root → tip */
  hairTangentNode: N = null;
  /** 0 at the hair volume's outer surface, 1 at the scalp */
  hairDepthNode: N = null;
  /** optical density of the volume (dense straight hair 1, a sparse comb-over less) */
  hairDensityNode: N = null;
  /** longitudinal roughness (straight 0.3, coily ~0.7: the highlight spreads into a sheen) */
  hairRoughnessNode: N = null;
  /** cuticle tilt (rad) */
  hairShiftNode: N = null;
  /** specular scale (pomade > 1) */
  hairSpecularNode: N = null;
  setupLightingModel(): any {
    const s = this as any;
    return new (HairLightingModel as any)(s.useClearcoat, s.useSheen, s.useIridescence, s.useAnisotropy, s.useTransmission, s.useDispersion);
  }
}
