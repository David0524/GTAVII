/**
 * Street-level ground material (TSL): world-space so patterns run seamlessly across chunk borders.
 * facade.x = surface kind: 0 road, 1 sidewalk, 2 park, 3 lot, 4 plaza, 10 curb face.
 *   road     warm patched asphalt (near neutral), large repair patches, aggregate speckle
 *   sidewalk concrete slabs on 1.5 m grid-aligned joints, stains and gum spots, darker by the curb
 *   lot      darker asphalt with oil stains     park  olive grass/dirt     curb  granite
 * Fine detail fades out by pixel footprint (no shimmer at distance).
 */
/* eslint-disable @typescript-eslint/no-explicit-any */
import * as THREE from 'three/webgpu';
import { attribute, positionWorld, vec3, vec2, float, fract, smoothstep, mix, select, step, normalWorld, cameraPosition, Fn, If, hash, mx_noise_float, fwidth, min, abs, max, clamp, dot, normalize, transformNormalToView, normalView, uniform, output, vec4, specularColor, specularColorBlended, specularF90 } from 'three/tsl';
import { pbrArrayLayer } from './MaterialLibrary';
import { FILM_MASK } from './WetReflections';
import { groundWater, skySheen, wetU } from './wetness';
import { lampGlint, lampUniforms } from './lampLight';
import { unlessBaked } from './gi/BakedLight';

/** Material-library layers the ground samples (PBR step 2): 0 road asphalt, 1 sidewalk concrete. */
export const GROUND_SETS = ['asphalt_road', 'sidewalk'];

/**
 * PBR detail (step 2): the CC0 sets add albedo variation (as a ratio to the set's mean, so the calibrated
 * STYLE_GUIDE tones above stay the base colour), normal relief, roughness and AO, faded out with pixel footprint
 * so distant ground doesn't show tiling. Until the arrays load (`pbr.ready` 0) the material is the procedural one.
 * Call `(material as GroundMaterial).pbr.load(materialLibrary(renderer, quality))` once.
 */
export type GroundMaterial = THREE.MeshStandardNodeMaterial & { pbr: ReturnType<typeof pbrArrayLayer> };

/**
 * How much of the sky fill the street floor gets (1 by day). The hemisphere fill lights an up-facing surface as if it
 * saw the whole sky; a Midtown street floor sees a strip of it between the walls. By day the sun carries the ground and
 * this stays 1 (the accepted day boards); at blue hour and night the fill is most of the ground's light, and a full-sky
 * floor read as pale blue-white asphalt with the lamp pools lost in it (oversight, rear_open_street 3cbf742f). main
 * sets it from Atmosphere each frame. The lamp field (emissive) and the real lamp spots are direct light: untouched.
 */
export const groundSkyView = uniform(1);

export function createGroundMaterial(): GroundMaterial {
  const m = new THREE.MeshStandardNodeMaterial() as GroundMaterial;
  const pbr = m.pbr = pbrArrayLayer(GROUND_SETS);
  const kind: any = attribute('facade', 'vec4').x;
  const p: any = positionWorld;
  const x = p.x, z = p.z;
  const px = fwidth(x).add(fwidth(z)); // metres per pixel
  const fine = smoothstep(0.08, 0.02, px); // 1 near, 0 far

  // shared noise layers
  const n1 = mx_noise_float(vec3(x.mul(0.045), z.mul(0.045), 3.1)).mul(0.5).add(0.5); // large patches
  const n2 = mx_noise_float(vec3(x.mul(0.35), z.mul(0.35), 7.7)).mul(0.5).add(0.5); // stains
  const n3 = mx_noise_float(vec3(x.mul(9), z.mul(9), 1.3)).mul(0.5).add(0.5); // aggregate / grit

  // road: warm asphalt, repair patches (darker newer tar vs grey older), grit
  const patch = smoothstep(0.55, 0.62, n1);
  // worn 1974 asphalt: oxidised grey, a touch warm (red/blue 1.09; same luminance as before), darker fresh tar patches
  const asphalt = mix(vec3(0.104, 0.1, 0.0955), vec3(0.05, 0.0475, 0.046), patch)
    .mul(float(0.9).add(n2.mul(0.18))).mul(float(1).add(n3.sub(0.5).mul(0.25).mul(fine)));

  // sidewalk: slabs on a 1.5 m world grid (streets are grid-aligned), joint lines, stains
  const jx = abs(fract(x.div(1.5)).sub(0.5)).mul(1.5), jz = abs(fract(z.div(1.5)).sub(0.5)).mul(1.5);
  const joint = smoothstep(0.035, 0.0, min(float(0.75).sub(jx), float(0.75).sub(jz))).mul(fine);
  const slabTone = mx_noise_float(vec3(x.div(1.5).floor(), z.div(1.5).floor(), 5.5)).mul(0.06);
  // stains: soft and low-contrast (hard 3 m blotches read as camouflage from above)
  const n4 = mx_noise_float(vec3(x.mul(0.9), z.mul(0.9), 2.2)).mul(0.5).add(0.5);
  const stain = smoothstep(0.58, 0.95, n2).mul(0.22).add(smoothstep(0.7, 0.95, n4).mul(0.16));
  const gum = smoothstep(0.93, 0.97, n3).mul(fine).mul(0.35);
  // clean city concrete reflects 25-40%, near neutral; the dirt is in the stains, joints and gum, not in the base (2026-12-23)
  const concrete = vec3(0.33, 0.316, 0.294).mul(float(1).add(slabTone)).mul(float(1).sub(joint.mul(0.45))).mul(float(1).sub(stain)).mul(float(1).sub(gum));

  const lot = vec3(0.04, 0.034, 0.03).mul(float(1).sub(smoothstep(0.5, 0.75, n2).mul(0.5))).mul(float(0.9).add(n3.mul(0.15).mul(fine)));
  const park = mix(vec3(0.05, 0.065, 0.022), vec3(0.08, 0.065, 0.04), smoothstep(0.4, 0.7, n1)); // olive grass / worn dirt
  const curb = vec3(0.17, 0.16, 0.15).mul(float(0.85).add(n3.mul(0.2)));

  // road paint: worn, dirty white and faded yellow; patchy where traffic has scrubbed it off
  const wear = smoothstep(0.35, 0.75, n2).mul(0.55).add(n3.mul(0.15).mul(fine));
  const paintWhite = mix(vec3(0.42, 0.4, 0.36), asphalt, wear);
  const paintYellow = mix(vec3(0.42, 0.29, 0.07), asphalt, wear);
  const k = kind;
  const col = select(k.greaterThan(20.5), paintYellow, select(k.greaterThan(19.5), paintWhite, select(k.greaterThan(9.5), curb,
    select(k.lessThan(0.5), asphalt,
      select(k.lessThan(1.5), concrete,
        select(k.lessThan(2.5), park,
          select(k.lessThan(3.5), lot, concrete)))))));
  // ---- PBR detail layer: road, lot and paint sample asphalt; sidewalk and plaza sample concrete. Park and curb
  // faces (vertical) stay procedural.
  const onRoad = k.lessThan(0.5).or(k.greaterThan(2.5).and(k.lessThan(3.5))).or(k.greaterThan(19.5));
  const layer = select(onRoad, float(0), float(1));
  const usePbr = k.lessThan(1.5).or(k.greaterThan(2.5).and(k.lessThan(4.5))).or(k.greaterThan(19.5));
  const tile = pbr.pick(pbr.tiles, layer);
  const tuv = vec2(x, z.negate()).div(tile);
  const near = smoothstep(0.3, 0.06, px); // metres per pixel: full detail under ~6 cm, gone by 30 cm
  const w = pbr.ready.mul(near).mul(select(usePbr, float(1), float(0)));
  const alb = pbr.sample('albedo', tuv, layer).rgb;
  // high-pass: divide by the set's own 16-texel mip, not its global mean, so only grain/cracks/joints remain and
  // the procedural noise above carries the large-scale variation (no blotches repeating on the 4 m tile grid)
  const albLow = pbr.sample('albedo', tuv, layer, pbr.lowLevel).rgb;
  const ratioC: any = clamp(alb.div(max(albLow, vec3(0.004))), 0.3, 2.2);
  // mostly luminance: the stock sets' chroma speckle read as purple grain against the warm STYLE_GUIDE asphalt
  const ratio = mix(vec3(dot(ratioC, vec3(0.2126, 0.7152, 0.0722)) as any), ratioC, 0.25);
  // paint keeps more of its own colour (the asphalt grain shows through only faintly)
  const albK = select(k.greaterThan(19.5), float(0.35), select(onRoad, float(0.75), float(0.9)));
  // ---- water (render/wetness.ts): porous asphalt and concrete darken, granite and paint much less. Park ground stays out
  // of the shine (grass and dirt drink it), but it does darken
  const ratioL: any = dot(ratioC, vec3(0.2126, 0.7152, 0.0722));
  const water: any = groundWater({ n2, n3, n4, fine, onRoad, joint, slab: slabTone }).toVar();
  const isPark = k.greaterThan(1.5).and(k.lessThan(2.5)), isPaint = k.greaterThan(19.5), isCurb = k.greaterThan(9.5).and(k.lessThan(19.5));
  const drunk: any = select(isPaint, float(0.82), select(isCurb, float(0.68), select(isPark, float(0.62), select(onRoad, (wetU.dark as any).x, (wetU.dark as any).y))));
  const shine: any = select(isPark, float(0), select(isCurb, float(0.5), float(1)));
  m.colorNode = col.mul(mix(vec3(1), ratio, w.mul(albK))).mul(mix(float(1), drunk, water.x)).mul(float(1).sub(water.y.mul(0.2)))
    .mul(mix(float(1), clamp(ratioL.mul(1.5).sub(0.5), 0.25, 1.35), w.mul(water.x).mul(select(onRoad, float(0.8), float(0.35))))); // wet stone: the gaps between the stones go near black, the stones keep their tone
  const orm = pbr.sample('orm', tuv, layer);
  const procRough = select(onRoad, float(0.92).sub(patch.mul(0.12)), float(0.95));
  const dryRough = mix(procRough, clamp(orm.g.mul(1.05), 0.55, 1.0), w.mul(0.85));
  // direct light only (sun, lamp spots, headlights); the mirror image comes from the reflection pass
  // where the pass draws the mirror image there is no direct highlight as well: a water film has a sharp one (the lamp's own
  // picture), and a broad one only greys the asphalt back to its dry tone
  m.roughnessNode = mix(mix(dryRough, float(0.45), water.x.mul(shine)), float(0.2), water.y.mul(shine).mul(wetU.ssr));
  const direct: any = float(1).sub(max(water.x, water.y).mul(shine).mul(max(wetU.ssr, lampUniforms.on))).toVar(), specular = (m as any).setupSpecular;
  (m as any).setupSpecular = function (this: unknown, b: unknown) {
    specular.call(this, b);
    for (const p of [specularColor, specularColorBlended, specularF90] as any[]) p.assign(p.mul(direct));
  };
  m.metalnessNode = float(0);
  m.aoNode = mix(float(1), orm.r, w).mul(unlessBaked(groundSkyView));
  // tangent space on a horizontal plane: T = +X (u), B = -Z (v runs with -z), N = +Y
  const nt = pbr.sample('normal', tuv, layer).xyz.mul(2).sub(1);
  const ns = w.mul(select(onRoad, float(0.7), float(0.9))).mul(float(1).sub(water.x.mul(0.45))).mul(float(1).sub(water.y));
  const nWorld = normalize(vec3(nt.x.mul(ns), nt.z, nt.y.mul(ns).negate()));
  m.normalNode = select(w.greaterThan(0.001), transformNormalToView(nWorld), normalView);
  // what the reflection pass reads back: 1 dry .. 1 - FILM_MASK a shiny film .. 0 standing water
  const mask: any = max(water.x.mul(water.z).mul(FILM_MASK), water.y).mul(shine).mul(step(0.5, normalWorld.y)).mul(wetU.ssr);
  m.outputNode = vec4((output as any).rgb, float(1).sub(mask));
  // the lamps' own highlight, broken by the grit standing out of the film; a puddle leaves it to the mirror image
  const glint: any = Fn(() => {
    const g: any = vec3(0).toVar();
    If(wetU.wet.greaterThan(0.001).and(lampUniforms.on.greaterThan(0.01)).and(water.x.greaterThan(0.01)), () => {
      const cell: any = vec2(x, z).mul(70), a: any = hash(cell.x.floor().add(cell.y.floor().mul(311)).add(20000)).mul(6.2832), k: any = hash(cell.y.floor().add(cell.x.floor().mul(173)).add(9000)).pow(3).mul(0.75).mul(smoothstep(0.03, 0.008, px)) /* most stones lie flat, a few stand up and catch the lamp */;
      const bumps: any = vec2(nt.x, nt.y.negate()).mul(w).mul(0.7).add(vec2(a.cos(), a.sin()).mul(k)).add(vec2(n2.sub(0.5), n4.sub(0.5)).mul(0.05));
      const V: any = normalize(cameraPosition.sub(p)), n: any = normalize(vec3(bumps.x, 1, bumps.y));
      g.assign(min(lampGlint(n, V, mix(float(0.46), float(0.36), water.z)), vec3(4)).mul(water.x).mul(water.z).mul(float(1).sub(water.y.mul(mix(float(0.5), float(1), wetU.ssr)))));
    });
    return g;
  })();
  m.emissiveNode = skySheen(water).add(glint).mul(shine) as any;
  void max;
  return m;
}
