/**
 * The one material for flat things in the street (world/streets/dressing.ts): iron covers, gratings, cellar plate, vault lights,
 * patches, tar, potholes, stains. One texture array of drawn pictures (tools/streets/coverArt.py): r square root of brightness,
 * g/b normal x/y in the picture's own frame, a coverage. Patches and potholes get the road's photographed grain on top.
 *
 * Blended color only: the frame's alpha is the wet street's mirror mask (WetReflections.ts), so it is left as the ground wrote it.
 */
/* eslint-disable @typescript-eslint/no-explicit-any */
import * as THREE from 'three/webgpu';
import { attribute, cos, float, fwidth, max, mix, normalize, positionWorld, select, sin, smoothstep, texture, transformNormalToView, uv, varying, vec2, vec3, vertexColor } from 'three/tsl';
import { assembleArray } from './MaterialLibrary';
import { loadTexture, type QualityName } from './Textures';
import { COVER_LAYERS } from '../world/streets/dressing';
import { ASPHALT_OPEN, ASPHALT_TIGHT, CONCRETE, LAYER_TILE, POLISHED, SKIN, stones, TURNED, type groundDetail } from './groundDetail';
import { wetU } from './wetness';
import { evenRain, evenSoak } from './wetSurfaces';

export type StreetDecalMaterial = THREE.MeshStandardNodeMaterial & { load(renderer: THREE.Renderer, quality: QualityName): Promise<void> };

export function createStreetDecalMaterial(detail: ReturnType<typeof groundDetail>): StreetDecalMaterial {
  const m = new THREE.MeshStandardNodeMaterial({ transparent: true, depthWrite: false }) as StreetDecalMaterial;
  m.blending = THREE.CustomBlending; m.blendSrc = THREE.SrcAlphaFactor; m.blendDst = THREE.OneMinusSrcAlphaFactor; m.blendSrcAlpha = THREE.ZeroFactor; m.blendDstAlpha = THREE.OneFactor;
  m.polygonOffset = true; m.polygonOffsetFactor = -3; m.polygonOffsetUnits = -6;
  const blank = new THREE.DataArrayTexture(new Uint8Array(4 * COVER_LAYERS.length).fill(0), 1, 1, COVER_LAYERS.length); blank.needsUpdate = true; blank.name = 'streetDecals:blank';
  const at: any = attribute('decal', 'vec4'), kind: any = (varying(at.xzw) as any).toVar(), turn: any = varying(vec2(cos(at.y), sin(at.y)));
  const tex: any = (texture(blank, vec2(uv().x, uv().y)) as any).depth(kind.x.add(0.5).floor()), t: any = tex.toVar();
  const p: any = positionWorld, px: any = fwidth(p.x).add(fwidth(p.z)), near: any = smoothstep(0.16, 0.03, px).mul(detail.ready), film: any = kind.z.greaterThan(3.5), cement: any = kind.z.greaterThan(1.5), stony: any = (select as any)(film, kind.z.sub(3), (select as any)(cement, kind.z.sub(2), kind.z)); // (2 more: poured concrete, not asphalt; 3 more: a stain on the flags, which shows theirs)
  // a repair has a mix of its own; what tires and oil leave lies on the road's own stones, so it shows those: polished ones in a wheel's path, else the same picture at the same place as the ground's
  const layer: any = kind.x, wheel: any = layer.greaterThan(23.5).and(layer.lessThan(24.5)), oily: any = layer.greaterThan(22.5).and(layer.lessThan(23.5)).or(layer.greaterThan(9.5).and(layer.lessThan(10.5))).or(layer.greaterThan(12.5).and(layer.lessThan(13.5)));
  const g: any = detail.sample((select as any)(wheel, vec2(p.x.mul(0.7986).add(p.z.mul(0.6018)), p.x.mul(0.6018).sub(p.z.mul(0.7986))).div(LAYER_TILE[POLISHED]), vec2(p.x.mul(TURNED[0]).add(p.z.mul(TURNED[1])), p.x.mul(TURNED[1]).sub(p.z.mul(TURNED[0]))).div((select as any)(oily, float(LAYER_TILE[ASPHALT_TIGHT]), (select as any)(cement, (select as any)(film, float(LAYER_TILE[CONCRETE]), float(LAYER_TILE[SKIN])), float(1.3)) /* a repair's mix is finer than the road's */))), (select as any)(wheel, float(POLISHED), (select as any)(cement, (select as any)(film, float(CONCRETE), float(SKIN)), (select as any)(oily, float(ASPHALT_OPEN), float(ASPHALT_TIGHT))))).toVar();
  const metal: any = kind.y, blot: any = sin(p.x.mul(0.61).add(sin(p.z.mul(0.37)).mul(2.1))).mul(sin(p.z.mul(0.53).add(sin(p.x.mul(0.29)).mul(2.3))));
  // a repair dries in patches a few meters across, frayed by its own grain; iron, warm from below, before everything else
  const soak: any = mix(smoothstep(0.04, 0.62, wetU.wet.add(blot.mul(0.13)).add(g.a.sub(0.5).mul(0.3)).mul(smoothstep(0, 0.08, wetU.wet))), smoothstep(0.42, 0.85, wetU.wet), metal.mul(2).min(1)).toVar();
  const own: any = vec3(vertexColor() as any).mul(t.r.mul(t.r)).mul(mix(float(1), stones(g.r, px, (select as any)(wheel, float(0.6), float(0.95))), near.mul(stony)));
  m.colorNode = own.mul(evenRain.on ? evenSoak(0.6, 1) /* (the road round it gets the sky's sheen, it does not) */ : mix(float(1), mix(float(0.4), float(0.85), metal.mul(2).min(1)), soak));
  // a repair is a neighbor's shade: from a roof it sinks into the road or the walk; iron stays
  // tar sinks between the stones and wears off their tops (it has a trace of metalness, which tells it from everything else)
  const tar: any = smoothstep(0.03, 0.05, metal).mul(smoothstep(0.12, 0.1, metal)), bared: any = tar.mul(near).mul(smoothstep(0.6, 0.78, g.a)).mul(0.62);
  m.opacityNode = t.a.mul(float(1).sub(bared)).mul(mix(mix(float(0.3), float(1), smoothstep(0.38, 0.07, px)), float(1), metal.mul(2).min(1)));
  // the picture's frame: u along (cos, sin) in x/z, v a quarter turn on
  const n: any = t.gb.mul(2).sub(1).toVar(), fl: any = g.yz.mul(2).sub(1).mul(near).mul(stony).mul(0.7);
  m.normalNode = transformNormalToView(normalize(vec3(n.x.mul(turn.x).sub(n.y.mul(turn.y)).add(fl.x), 1, n.x.mul(turn.y).add(n.y.mul(turn.x)).sub(fl.y))));
  m.metalnessNode = metal;
  const greasy: any = layer.greaterThan(9.5).and(layer.lessThan(10.5)).or(layer.greaterThan(12.5).and(layer.lessThan(14.5))).or(oily); // what was spilled, dripped or trodden in is smoother than the stone round it
  m.roughnessNode = max(mix((select as any)(greasy, float(0.64), float(0.88)), float(0.58).sub(t.r.sub(0.28).mul(0.7)), metal.mul(2).min(1)).sub(evenRain.on ? float(0) : soak.mul(0.35)), 0.2);
  m.load = async (renderer, quality) => {
    const layers = await Promise.all(COVER_LAYERS.map((id) => loadTexture(renderer, `textures/streets/cover_${id}`, { quality, upload: false })));
    const a = assembleArray(layers); a.colorSpace = THREE.NoColorSpace; a.name = `streetDecals[${layers.length}]`; a.anisotropy = quality === 'low' ? 2 : 8;
    if (!(typeof location !== 'undefined' && location.search.includes('keepcpu'))) { a.onUpdate = () => { (a as THREE.CompressedTexture).mipmaps = [] as never; a.onUpdate = null; }; for (const l of layers) { (l as THREE.CompressedTexture).mipmaps = [] as never; l.dispose(); } }
    tex.value = a;
  };
  return m;
}
