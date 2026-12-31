/**
 * Crowd material: GPU skinning from the baked bone atlas + per-instance transform and colour
 * tints, sharing the character surface shading (patterns, wear, skin). One compiled pipeline
 * for every crowd draw.
 */
import * as THREE from 'three/webgpu';
import { dFdx, dFdy, fwidth, sign, abs, positionView, mx_noise_float, vec2, uniformArray, int as tint_int, attribute, Fn, float, vec3, ivec2, int, textureLoad, mix, cross, cos, sin, dot, floor, mod, normalLocal, positionLocal, uniform, varying, transformNormalToView, texture, uv, batchIndirectIndex } from 'three/tsl';
import { surfaceNodes } from '../render/materials';
import { NB } from './bake';
import { EMPTY_HANDS, PEOPLE_ROW, PEOPLE_TEXELS } from './crowdBatch';
import { TINTS } from './umbrella';

/** frames per column block of the walk atlas. A graphics card refuses a texture wider or taller than its limit (8192 is what every one can do),
 *  and with it every body in the crowd: tests/crowd-atlas.test.ts holds the largest tier under that */
export const ATLAS_ROWS = 4096;
/** a bone takes this many texels of the table: its turn and its place (three rows of a matrix took half as much again) */
export const BONE_TEXELS = 2;
/** Clothing colours of 1974 Manhattan (sRGB; three converts): muted earth tones, navy, denim, greys; the last four are
 * saturated accents, about a third quieter than the dye books' (oversight on board 190), picked 5% in all (CrowdRenderer.paletteIndex). */
export const CROWD_PALETTE = ['#2c3a55', '#5a3e2b', '#a88a62', '#94825e', '#5b6034', '#7a4c36', '#d8ccb0', '#44597a', '#6e6c68', '#34322f', '#b0885a', '#6a2a2e', '#2f4a36', '#c4b494', '#556066', '#3e2a22',
  '#8e342e', '#a06a3e', '#35605f', '#54405c'];
export const PALETTE_ACCENTS = 4;
/** colours only a known person's own clothes ask for (farCloth): white, sky blue, grey, black, yellow, rose, green; after the palette's own */
export const FAR_CLOTH = ['#e4e0d6', '#a9bccd', '#9b9b99', '#1d1d20', '#cdaa58', '#ac7a74', '#7c8f78'];

/** far: the animation LOD (sim's profile: every LOD fetched 24 texels per vertex): the two strongest bone influences
 *  (renormalised) and the nearest frame instead of a 4-bone, 2-frame blend: 6 fetches. */
export function crowdMaterial(atlas: THREE.DataTexture, opts: { far?: boolean; /** the baked pool's pictures (bakedPool.ts): colour from the person's layer, no procedural surface */ baked?: THREE.CompressedArrayTexture; /** crowdBatch.ts: where each person is, by their index in the batch, in place of the per-instance attributes */ people?: THREE.DataTexture; /** the shared shadow bodies: scaled to the person before they are posed, nothing but a position */ shadow?: boolean } = {}): THREE.MeshStandardNodeMaterial {
  const m = opts.baked ? new THREE.MeshPhysicalNodeMaterial({ side: THREE.DoubleSide }) : new THREE.MeshStandardNodeMaterial({ side: THREE.DoubleSide });
  const pid = opts.people ? int(batchIndirectIndex as any) : null, prow = (k: number) => textureLoad(opts.people!, ivec2(pid!.mod(PEOPLE_ROW).mul(PEOPLE_TEXELS).add(k), pid!.div(PEOPLE_ROW)));
  const iA = (pid ? prow(0) : attribute('iA', 'vec4')) as any; // x, y, z, yaw
  const iB = (pid ? prow(1) : attribute('iB', 'vec4')) as any; // frame0, frame1, t, scale
  const iC = attribute('iC', 'vec4'); // hue/val for slots 1 (top) and 2 (bottom)
  const iD = attribute('iD', 'vec4'); // hue/val for slot 3 (outer), skin tone shift, unused
  // (the batch's bones are bytes, read as 0..1)
  const cj = (opts.people ? (attribute('cj', 'vec4') as any).mul(255).add(0.5).floor() : attribute('cj', 'vec4')) as any, cw = attribute('cw', 'vec4');
  const rows = float(ATLAS_ROWS);
  /** a bone in a frame: how it turned (quaternion) and where it went */
  const bone = (frame: any, j: any, k: number) => { const block = floor(frame.div(rows)), row = mod(frame, rows); return textureLoad(atlas, ivec2(int(block.mul(NB * BONE_TEXELS).add(j.mul(BONE_TEXELS)).add(k)), int(row))); };
  const turn = (q: any, v: any) => { const t = cross(q.xyz, v).mul(2); return v.add(t.mul(q.w)).add(cross(q.xyz, t)); };
  const squeeze = (n: any) => vec3(float(1).sub(mod(n, 16).div(20)), float(1).sub(mod(floor(n.div(16)), 16).div(20)), float(1).sub(floor(n.div(256)).div(8))); // (bake.ts unpackSqueeze)
  // the dyes on the two garments (wardrobe/dye.ts unpackGain); the picture's alpha says which garment is where. Only on what is photographed with the body
  const gain = (k: 'x' | 'y') => varying(Fn(() => {
    const n = (prow(2) as any)[k], z = (attribute('cl', 'vec4') as any).z, g = vec3(floor(n.div(65536)), mod(floor(n.div(256)), 256), mod(n, 256)).div(255);
    return n.greaterThan(0.5).and(z.greaterThan(0.1)).and(z.lessThan(0.5)).select(g.mul(g).mul(4), vec3(1));
  })(), `vCrowdDye_${k}`) as any, dye = opts.baked && opts.people ? { upper: gain('x'), lower: gain('y') } : null;
  const vNormal = varying(vec3(0, 1, 0), 'vCrowdNormal');
  const skinned = Fn(() => {
    const p = opts.shadow ? positionLocal.mul(iB.w) : positionLocal, n = normalLocal;
    const outP = vec3(0).toVar(), outN = vec3(0).toVar();
    const nInf = opts.far ? 2 : 4, wSum = opts.far ? cw.x.add(cw.y).max(1e-4) : float(1);
    // far: the nearer of the two frames, unblended; else both, each posed in full and then mixed (turns mixed first would swing a bone that is far from the
    // origin off its joint)
    const frames = opts.far ? [[iB.z.greaterThan(0.5).select(iB.y, iB.x), float(1)]] : [[iB.x, float(1).sub(iB.z)], [iB.y, iB.z]];
    for (let i = 0; i < nInf; i++) {
      const j = (cj as any)[['x', 'y', 'z', 'w'][i]], w = (cw as any)[['x', 'y', 'z', 'w'][i]].div(wSum);
      for (const [f, k] of frames as any[]) { const q = bone(f, j, 0).toVar(), at = bone(f, j, 1).toVar(), g = w.mul(k); outP.addAssign(turn(q, p.mul(squeeze(at.w))).add(at.xyz).mul(g)); if (!opts.shadow) outN.addAssign(turn(q, n).mul(g)); }
    }
    // instance transform: scale, yaw about +Y, translate
    const c = cos(iA.w), s = sin(iA.w);
    const gone = opts.people && !opts.shadow ? iB.w.greaterThan(1.99) : null, sp = opts.shadow ? outP : outP.mul(gone ? gone.select(iB.w.sub(EMPTY_HANDS), iB.w) : iB.w);
    const world = vec3(sp.x.mul(c).add(sp.z.mul(s)), sp.y, sp.z.mul(c).sub(sp.x.mul(s))).add(iA.xyz);
    const nr = vec3(outN.x.mul(c).add(outN.z.mul(s)), outN.y, outN.z.mul(c).sub(outN.x.mul(s)));
    vNormal.assign(nr);
    // empty hands: what they held folds into one point, so it draws nothing
    return gone ? gone.and((attribute('cl', 'vec4') as any).z.greaterThan(0.5)).select(iA.xyz, world) : world;
  });
  m.positionNode = skinned();
  if (opts.shadow) return m;
  m.normalNode = transformNormalToView(vNormal.normalize());
  if (opts.baked) {
    // as the bake's own preview (tools/crowd/bake/page.ts), which is matched to the full-detail person: the hull exists where
    // the hair mask says so, and hair has next to no sheen (the default 4% outshines near-black hair)
    const cl = attribute('cl', 'vec4') as any, cut = opts.people ? cl.x : (attribute('cut', 'float') as any), layer = opts.people ? cl.y.mul(255) : (attribute('layer', 'float') as any), px = texture(opts.baked, uv()).depth(int(layer.add(0.5)));
    // (an umbrella has no picture: a plain colour, in the same material)
    const tint = opts.people ? cl.w.mul(255) : null, plain = tint ? (uniformArray(TINTS.map((c) => new THREE.Color(c)), 'color') as any).element(int(tint.add(0.5).max(1)).sub(1)) : null;
    // (a tenth of dead band: the packed alpha is not exactly a half where there is no cloth)
    const side = px.a.sub(0.5).mul(2), much = (q: any) => q.sub(0.1).div(0.8).clamp(0, 1), own = dye ? px.rgb.mul(mix(vec3(1), dye.upper, much(side))).mul(mix(vec3(1), dye.lower, much(side.negate()))) : px.rgb; m.colorNode = tint ? tint.greaterThan(0.5).select(plain, own) : own; m.opacityNode = mix(float(1), px.a, cut); m.alphaTest = 0.45;
    
    // the skin of the face (the head's pictures, where they aren't hair) shines as skin does up close: a dark face is read by its highlights
    const face = opts.people ? cl.z.lessThan(0.1).select(float(1).sub(px.a), float(0)).mul(float(1).sub(cut)) : float(0);
    const rough: any = mix(mix(float(0.8), float(1), cut), float(0.52), face); m.roughnessNode = tint ? tint.greaterThan(0.5).select(float(0.3), rough) : rough; // (an open umbrella is wet)
    (m as THREE.MeshPhysicalNodeMaterial).specularIntensityNode = mix(float(1), float(0.15), cut); m.metalnessNode = float(0);
    // folds in the cloth: creases across the knee, the elbow and the waist, where two bones share the skin, and soft long ones down a leg or a sleeve. In the surface's
    // slope and a little in its colour; no triangle more (look critic, 30 Dec: from 9 m trousers were as smooth as plastic). ?clothfolds: off until seen in a picture
    if (tint && typeof location !== 'undefined' && location.search.includes('clothfolds')) {
      const bend = varying(float(1).sub((cw as any).x).mul(2.3).clamp(0, 1), 'vCrowdBend') as any, p = uv().mul(vec2(3.6, 2.7)) as any; // (the pictures' own metres: about 7 mm a texel)
      const cloth: any = px.a.sub(0.5).abs().mul(2).smoothstep(0.55, 0.85).mul(cl.z.greaterThan(0.1).select(float(1), float(0))).mul(cl.z.lessThan(0.5).select(float(1), float(0))).mul(float(1).sub(cut)).mul(tint.lessThan(0.5).select(float(1), float(0)));
      const wob: any = mx_noise_float(p.mul(7)), turnIt: any = p.y.mul(62).add(p.x.mul(16)).add(wob.mul(3.4)), sharp: any = float(1).sub(fwidth(turnIt).mul(0.45)).clamp(0, 1); // (gone before it flickers)
      const crease: any = float(1).sub(sin(turnIt).abs()).pow(2.2).mul(bend).mul(sharp), drape: any = mx_noise_float(vec2(p.x.mul(26), p.y.mul(3.1)));
      const N: any = transformNormalToView(vNormal.normalize()), h: any = drape.mul(0.42).sub(crease).mul(cloth).mul(0.0075), dpx = dFdx(positionView), dpy = dFdy(positionView), r1 = cross(dpy, N), r2 = cross(N, dpx), det: any = dot(dpx, r1);
      m.normalNode = abs(det).mul(N).sub(sign(det).mul(r1.mul(dFdx(h)).add(r2.mul(dFdy(h))))).normalize();
      m.colorNode = (m.colorNode as any).mul(float(1).sub(crease.mul(0.3).add(drape.negate().max(0).mul(0.22)).mul(cloth)));
    }
    return m;
  }
  // per-instance colour per garment slot (1 top, 2 bottom, 3 coat): a 1974 palette colour (CROWD_PALETTE, picked by
  // variant hash on the CPU: CrowdRenderer) times a value jitter, over the template's own luminance (desaturated: a
  // little of its fold/kit shading survives). Index < 0: keep the template's colour (uniforms). Skin: a tone shift.
  // (The old ±0.45 rad hue rotation kept a red template red: dozens of red tops at Madison Sq, oversight.)
  const slot = attribute('slot', 'float');
  const pal = uniformArray([...CROWD_PALETTE, ...FAR_CLOTH].map((c) => new THREE.Color(c)), 'color');
  const tint = (col: any) => {
    const sr = slot.add(0.5).floor(); // interpolated: 0.9999 on some pixels
    const s1 = sr.equal(1), s2 = sr.equal(2), s3 = sr.equal(3), s0 = sr.equal(0);
    const idx = s1.select(iC.x, s2.select(iC.z, s3.select(iD.x, float(-1))));
    const val = s1.select(iC.y, s2.select(iC.w, s3.select(iD.y, float(1))));
    const y = dot(col, vec3(0.2126, 0.7152, 0.0722));
    const pc = pal.element(tint_int(idx.max(0).add(0.5))); // +0.5: the varying arrives as 4.9999 on some pixels (speckle)
    const rgb = vec3(pc as any).mul(val).mul(mix(float(1), y.div(0.18).clamp(0.55, 1.35), 0.3));
    return s0.select(col.mul(iD.z.add(1)), idx.lessThan(0).select(col.mul(val), rgb));
  };
  const { color, roughness } = surfaceNodes(tint);
  m.colorNode = color;
  // ?slotdbg: the garment slot as colour (0 skin grey, 1 top red, 2 bottom green, 3 outer blue, 4 shoes yellow, 5 acc magenta, 6 hair cyan)
  if (typeof location !== 'undefined' && location.search.includes('slotdbg')) { const sr = slot.add(0.5).floor(); m.colorNode = sr.equal(1).select(vec3(0.9, 0.1, 0.1), sr.equal(2).select(vec3(0.1, 0.8, 0.1), sr.equal(3).select(vec3(0.1, 0.2, 0.9), sr.equal(4).select(vec3(0.9, 0.9, 0.1), sr.equal(5).select(vec3(0.9, 0.1, 0.9), sr.equal(6).select(vec3(0.1, 0.9, 0.9), vec3(0.5))))))) as any; }
  m.roughnessNode = roughness;
  m.metalnessNode = float(0);
  void uniform;
  return m;
}
