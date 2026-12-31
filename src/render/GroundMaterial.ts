/**
 * Street-level ground material (TSL): world-space, so patterns run on across chunk borders.
 * facade.x = surface kind: 0 road, 1 sidewalk, 2 park, 3 lot, 4 plaza, 10 curb face, 20/21 white/yellow paint.
 * Layers, slow to fine: city-scale tone, then what the street does to it (kerb distance and lane width from the street map in
 * wetness.ts: gutter grit, wheel tracks, oil, worn-through block; flags square to the street), then photographed grain.
 * Eleven texture reads, seven on Low (`lite`): there one photograph and one look at the cracks stand for two and three, and the
 * finest noise is the 1.4 m layer's (PERF 12-24: this shader was most of Low's growth since 9.4). ?groundlite=0|1 to compare.
 * Fine detail fades out by pixel footprint (no shimmer at distance).
 */
/* eslint-disable @typescript-eslint/no-explicit-any */
import * as THREE from 'three/webgpu';
import { attribute, positionWorld, vec3, vec2, float, floor, fract, cos, sin, smoothstep, mix, select, step, normalWorld, cameraPosition, cameraViewMatrix, Fn, If, hash, fwidth, min, abs, max, clamp, normalize, transformNormalToView, normalView, output, vec4, specularColor, specularColorBlended, specularF90 } from 'three/tsl';
import { ASPHALT_OPEN, ASPHALT_TIGHT, POLISHED, SKIN, BLOCK, CONCRETE, FEATURES, LAYER_TILE, NOISE, groundDetail, stones, TURNED } from './groundDetail';
import { CURB_TOP } from '../world/streets/dressing';
import { FILM_MASK } from './WetReflections';
import { WET_N, WET_SPAN, decodeKerb, groundWater, skySheen, streetTurn, wetMap, wetU } from './wetness';
import { lampGlint, lampUniforms } from './lampLight';
import { unlessBaked } from './gi/BakedLight';
import { frameUniform } from './frameUniform';

/** Call `material.detail.load(renderer, quality)` once; until then the ground is drawn with its slow variation only. `relief` is for the wet street. */
export type GroundMaterial = THREE.MeshStandardNodeMaterial & { detail: ReturnType<typeof groundDetail>; relief: { low: unknown; hold: unknown; porosity: unknown; block: unknown } };

/**
 * How much of the sky fill the street floor gets (1 by day). The hemisphere fill lights an up-facing surface as if it
 * saw the whole sky; a Midtown street floor sees a strip of it between the walls. By day the sun carries the ground and
 * this stays 1 (the accepted day boards); at blue hour and night the fill is most of the ground's light, and a full-sky
 * floor read as pale blue-white asphalt with the lamp pools lost in it (oversight, rear_open_street 3cbf742f). main
 * sets it from Atmosphere each frame. The lamp field (emissive) and the real lamp spots are direct light: untouched.
 */
export const groundSkyView = frameUniform(1);
/** 1; less while the sun stands near the horizon: at such a slant even dry asphalt throws its light on, a gold band down the street (weather) */
export const grazeGloss = frameUniform(1);

/** `water` false: the same ground without rain in its shader (dryGround.ts swaps the two). `detail`: share another version's textures */
export function createGroundMaterial(lite = false, o: { water?: boolean; detail?: GroundMaterial['detail'] } = {}): GroundMaterial {
  { const q = typeof location !== 'undefined' ? new URLSearchParams(location.search).get('groundlite') : null; if (q !== null) lite = q !== '0'; }
  const m = new THREE.MeshStandardNodeMaterial() as GroundMaterial; m.name = o.water === false ? 'ground:dry' : 'ground';
  const det = m.detail = o.detail ?? groundDetail(lite);
  /** values that many parts share. three writes a value where it is first asked for, and once more wherever that place was a branch another
   *  part cannot see into: the four noise reads of this shader came out four to six times each. So all of them are worked out first, in this order */
  const shared: any[] = [], V = (n: any): any => { const v = n.toVar(); shared.push(v); return v; };
  const inOrder = (c: any): any => { const v = V(c), all = shared.slice(); return Fn(() => { for (const n of all) n.toStack(); return v; })(); };
  const fac: any = V(attribute('facade', 'vec4')), k: any = fac.x;
  const p: any = positionWorld, x = p.x, z = p.z, xz: any = p.xz;
  const px: any = V(fwidth(x).add(fwidth(z)).add(fwidth(p.y))); // meters per pixel
  const fine: any = V(smoothstep(0.08, 0.02, px)); // 1 near, 0 far
  const onRoad = k.lessThan(0.5).or(k.greaterThan(2.5).and(k.lessThan(3.5))).or(k.greaterThan(19.5));
  const isPark = k.greaterThan(1.5).and(k.lessThan(2.5)), isPaint = k.greaterThan(19.5), isCurb = k.greaterThan(9.5).and(k.lessThan(19.5)), isLot = k.greaterThan(2.5).and(k.lessThan(3.5));
  const isRoad = k.lessThan(0.5).or(isPaint);
  const B = (c: any): any => select(c, float(1), float(0));

  // ---- slow variation: three looks at the noise layer, turned against each other (45 m, 5 m, 1.4 m)
  const big: any = V(det.sample(xz.div(97), NOISE));
  const mid: any = V(det.sample(vec2(x.mul(0.8).sub(z.mul(0.6)), x.mul(0.6).add(z.mul(0.8))).div(11.3), NOISE));
  const low: any = V(det.sample(vec2(x.mul(0.96).add(z.mul(0.28)), z.mul(0.96).sub(x.mul(0.28))).div(2.9), NOISE));
  /** centimeters: what gives a stain its grainy, broken edge, so that no dark area looks like smoke */
  const bit: any = V(lite ? low.abgr : det.sample(vec2(x.mul(0.35).sub(z.mul(0.94)), x.mul(0.94).add(z.mul(0.35))).div(0.83), NOISE));
  const n2 = mid.r, n4 = low.r;

  // ---- the street map: distance to the kerb (+ on the roadway), the street's turn against the grid, its lane width
  const suv: any = xz.sub(wetU.origin).div(WET_SPAN), inside: any = V(smoothstep(0.5, 0.45, max(abs(suv.x.sub(0.5)), abs(suv.y.sub(0.5)))));
  const st: any = V(wetMap.sample(suv).level(0));
  const own: any = V(wetMap.sample(suv.mul(WET_N).floor().add(0.5).div(WET_N)).level(0)); // this half meter's own street, not blended with its neighbor's
  const kerb: any = V(mix(float(4), decodeKerb(st.r), inside)), bent: any = V(streetTurn(own.b)), turn: any = V(bent.mul(inside).mul(step(-5, kerb)).mul(step(0.022, abs(bent)))) /* a degree off the grid counts as straight: the flags are counted from the map's middle, and a fifth of a degree there is three meters here, a step down the middle of every wide sidewalk */, laneW: any = V(max(abs(own.a), 2.5));

  // ---- roadway: wheel tracks polished and a little pale, oil down the middle of each lane, grit in the gutter
  const inLane: any = V(abs(fract(kerb.div(laneW)).sub(0.5)).mul(laneW)); // 0 mid-lane .. half a lane at the line
  const wander: any = mid.g.sub(0.5).mul(0.5);
  const travel: any = smoothstep(2.6, 3.4, kerb).mul(inside).mul(B(isRoad)).mul(smoothstep(0, 2.4, st.a)); // not the parking lane, nor a crossing
  const track: any = V(smoothstep(0.52, 0.06, abs(inLane.add(wander.mul(0.45)).sub(0.78))).mul(travel));
  /** how pale the tires have rubbed them: from hardly at all to half again as bright, by stretches of the city's slowest noise */
  const polish: any = V(float(0.07).add(smoothstep(0.36, 0.64, big.r.mul(0.7).add(mid.b.mul(0.3))).mul(0.2)));
  /** the same wheel lines on paint, crossings included: there they wear the crosswalks through */
  const tread: any = smoothstep(0.62, 0.14, abs(inLane.add(wander.mul(0.6)).sub(0.78))).mul(smoothstep(2.4, 3.4, kerb)).mul(inside);
  const oilHere: any = V(smoothstep(0.46, 0.2, inLane.add(wander.mul(0.45))).mul(smoothstep(0.24, 0.6, mid.b.mul(0.6).add(low.g.mul(0.4)))).mul(smoothstep(0.36, 0.6, big.b.mul(0.7).add(mid.r.mul(0.3)))) /* thick for a stretch, then hardly there: one band all along a street repeats itself */.mul(travel));
  const drips: any = smoothstep(0.6, 0.76, low.b.mul(0.6).add(mid.a.mul(0.22)).add(bit.b.mul(0.18))).mul(smoothstep(2.9, 2.2, kerb)).mul(B(isRoad)); // under the parked cars
  const gutter: any = V(smoothstep(0.62, 0.0, kerb.add(low.g.sub(0.5).mul(0.9))).mul(inside).mul(B(isRoad)));
  // where the asphalt has worn through to the old Belgian block: a few worn places, more in the tracks
  const bare: any = V(smoothstep(0.70, 0.735, big.a.mul(0.55).add(mid.a.mul(0.45)).add(track.mul(0.02))).mul(B(k.lessThan(0.5))));
  const smoothA: any = V(smoothstep(0.475, 0.525, big.g.mul(0.9).add(mid.g.mul(0.07)).add(bit.g.mul(0.03)))); // tight, newer mix against open, worn mix

  // ---- sidewalk: five-foot flags square to the street, each poured, worn and settled in its own way
  const FLAG = 1.524, ct = cos(turn), sn = sin(turn), fq: any = V(vec2(x.mul(ct).add(z.mul(sn)), z.mul(ct).sub(x.mul(sn))).div(FLAG)), cell: any = floor(fq);
  const h1: any = V(hash(cell.x.add(cell.y.mul(761)).add(400000))), h2: any = V(hash(cell.y.add(cell.x.mul(557)).add(700000))), run: any = V(hash(floor(cell.x.div(4)).add(floor(cell.y.div(3)).mul(397)).add(90000)));
  const fd: any = abs(fract(fq).sub(0.5)).mul(FLAG).negate().add(FLAG / 2), jd: any = V(min(fd.x, fd.y)); // meters to the nearest joint
  const line = (d: any, w: number): any => clamp(float(w / 2).sub(d).div(max(px, 0.002)).add(0.5), 0, 1).mul(min(float(w).div(max(px, 0.002)), 1)); // a line of width w that thins out instead of flickering
  const every4 = (c: any, f: any): any => select(abs(fract(c.div(4)).mul(4).sub(2)).greaterThan(1.5), f, float(1)); // meters to a joint that is a multiple of 20 ft
  const expand: any = line(min(every4(fq.x, fd.x), every4(fq.y, fd.y)), 0.02); // expansion joint, filled with tarred felt
  const joint: any = V(max(line(jd, 0.013), expand.mul(1.25))), trowel: any = smoothstep(0.075, 0.055, jd).mul(fine); // a tooled joint and the smooth band the edger left beside it
  /** 1 underfoot, 0 from a roof: a flag's own shade is for whoever stands on it; from above they run together, or the city wears a checkerboard */
  const close: any = smoothstep(0.34, 0.05, px);
  const ownShade: any = select(h1.lessThan(0.07), float(1.13), select(h1.lessThan(0.17), float(1.06), select(h1.greaterThan(0.91), float(0.83), select(h1.greaterThan(0.79), float(0.92), float(1))))).mul(float(1).add(h2.sub(0.5).mul(0.2))).mul(float(1).add(run.sub(0.5).mul(0.12))), age: any = mix(float(1).add(ownShade.sub(1).mul(0.16)), ownShade, close);
  const isWalk: any = V(B(k.greaterThan(0.5).and(k.lessThan(1.5)).or(k.greaterThan(3.5).and(k.lessThan(4.5)))));


  // ---- surface detail: two looks at the photographs, turned and scaled against each other, patched together by noise
  const cobbled = bare.greaterThan(0.001), isStone = k.greaterThan(10.5).and(k.lessThan(19.5)), curbUV: any = select(isStone, fac.yz, vec2(x.add(z), p.y));
  const layA: any = select(onRoad, select(smoothA.greaterThan(0.5), float(ASPHALT_TIGHT), float(ASPHALT_OPEN)), float(CONCRETE)), layB: any = select(cobbled, float(BLOCK), select(onRoad, float(POLISHED), float(SKIN)));
  const uvA: any = select(isCurb, curbUV, select(onRoad, vec2(x.mul(TURNED[0]).add(z.mul(TURNED[1])), x.mul(TURNED[1]).sub(z.mul(TURNED[0]))), vec2(x, z.negate()))).div(select(onRoad, float(LAYER_TILE[ASPHALT_OPEN]), float(LAYER_TILE[CONCRETE])));
  const R = [0.7986, 0.6018], rq: any = vec2(x.mul(R[0]).add(z.mul(R[1])), x.mul(R[1]).sub(z.mul(R[0])));
  const uvB: any = select(isCurb, curbUV.yx.mul(1.7), select(cobbled, vec2(x, z.negate()).div(LAYER_TILE[BLOCK]), rq.div(select(onRoad, float(LAYER_TILE[POLISHED]), float(LAYER_TILE[SKIN])))));
  // lite: one photograph, the old block where it shows
  const dA: any = V((lite ? det.sample(select(cobbled, vec2(x, z.negate()).div(LAYER_TILE[BLOCK]), uvA), select(cobbled, float(BLOCK), layA)) : det.sample(uvA, layA))), dB: any = V(lite ? dA : det.sample(uvB, layB));
  const near: any = V(smoothstep(0.16, 0.03, px).mul(det.ready));
  const wB: any = V(select(cobbled, bare, select(onRoad, clamp(track.mul(1.5).add(dB.a.sub(dA.a).mul(track.mul(float(1).sub(track)).mul(4))), 0, 1) /* the tires have ground the stones flat: where the two meet, whichever stones stand higher show */, smoothstep(0.44, 0.56, h2.mul(0.55).add(mid.b.mul(0.3)).add(low.a.mul(0.15)).add(dB.a.sub(dA.a).mul(0.12))) /* flag by flag: some keep their skin, others are walked down to the stones */)));
  const d: any = V(lite ? dA : mix(dA, dB, wB));
  const nA0: any = dA.yz.mul(2).sub(1), nA: any = select(onRoad.and(isCurb.not()), vec2(nA0.x.mul(TURNED[0]).add(nA0.y.mul(TURNED[1])), nA0.x.mul(TURNED[1]).sub(nA0.y.mul(TURNED[0]))), nA0), nB0: any = dB.yz.mul(2).sub(1), nB: any = select(cobbled, nB0, vec2(nB0.x.mul(R[0]).add(nB0.y.mul(R[1])), nB0.x.mul(R[1]).sub(nB0.y.mul(R[0]))));
  const nraw: any = V(lite ? nA : mix(nA, nB, wB)), steep: any = V(nraw.length()), old: any = B(cobbled);
  // the old stones have had eighty years of wheels: level with the road, their edges gone round. A low lamp or a headlight still finds them, but no longer a white rim
  const nd: any = V(nraw.mul(mix(float(1), float(0.46).div(steep.mul(1.5).add(1)), old))); // x east, y north (-z)
  // where the wheels run the stones are ground flat and quiet; between them they stand rough, more in some stretches than in others, and a few big ones look out
  const drops: any = V(lite ? float(0) : det.sample(vec2(z, x).div(1.35), FEATURES).b), rough_: any = mix(float(1.08), float(0.62), track).mul(mix(float(0.66), float(1.15), smoothstep(0.34, 0.66, mid.b))), pebble: any = smoothstep(0.5, 0.85, drops).mul(float(1).sub(track)).mul(select(bit.r.greaterThan(0.47), float(0.75), float(-0.4))).mul(smoothstep(0.03, 0.012, px));
  const far: any = smoothstep(0.34, 0.06, px).mul(det.ready); // the road's stones are lost later than the rest: 40 % of a street picture lies between 5 and 20 m
  const grain: any = V(mix(float(1), select(onRoad, stones(d.r, px, rough_).add(pebble), stones(d.r, px, float(0.62))), far.mul(select(onRoad, mix(float(1), float(0.3), bare), float(1))))), height: any = V(mix(float(0.5), d.a, near));

  // oil soaks in between the stones and falls in drops: thick and unbroken only where a lane is always full
  const soaked: any = smoothstep(0.3, 0.78, oilHere.mul(0.78).add(bit.r.sub(0.5).mul(0.55)).add(bit.a.sub(0.5).mul(0.4)).add(low.a.sub(0.5).mul(0.4)).add(float(0.5).sub(height).mul(0.7)));
  const oil: any = V(clamp(max(soaked.mul(oilHere.mul(0.6).add(0.4)), drops.mul(smoothstep(0.12, 0.5, oilHere))), 0, 1).mul(travel));
  // ---- cracks and spots
  const crackUV: any = select(onRoad, vec2(x.sub(z.mul(0.2)), z.add(x.mul(0.2))).div(5.3), fq.mul(FLAG).div(4.1).add(vec2(h1, h2).mul(7)));
  const feat: any = V(det.sample(crackUV, FEATURES)), spots: any = V(lite ? feat.b.mul(0.3) /* at this scale only the hearts of the spots are gum-sized */ : det.sample(rq.div(1.7), FEATURES).b);
  const net: any = feat.r.mul(smoothstep(0.55, 0.68, big.b.mul(0.45).add(mid.r.mul(0.55)))), broken: any = B(h1.mul(h2).greaterThan(0.62));
  const crack: any = V((clamp as any)((select as any)(isRoad, max(net, (feat.g as any).mul(smoothstep(0.42, 0.55, big.r) as any)).mul(float(1).sub(bare) as any), select(isLot, net, max(feat.g, feat.r.mul(0.7)).mul(broken).mul(isWalk))), 0, 1));
  const gum: any = V(smoothstep(0.12, 0.5, spots).mul(isWalk).mul(clamp(smoothstep(0.47, 0.68, mid.g.mul(0.6).add(low.g.mul(0.4))).mul(0.95).add(smoothstep(-2.4, -0.7, kerb).mul(smoothstep(0.38, 0.62, low.b)).mul(0.6)).add(0.05), 0, 1))); // the thick of it lies at doors and stops, as pictures

  // old spills: the crack picture's spots, twice the size, each a different strength
  const spill: any = smoothstep(0.05, 0.4, feat.b).mul(isWalk).mul(low.g.mul(0.5).add(0.05));

  // ---- dry color, measured with tools/streets/albedo.ts: old open asphalt 11-13%, its wheel tracks to 15%, the tighter newer mix 8-10% (docs/refs/streets.md), sidewalk 30%
  // how old a stretch looks changes over many meters; the mask that joins the two photographs is far too sharp for it
  const newer: any = smoothstep(0.34, 0.66, big.g.mul(0.93).add(mid.g.mul(0.07)));
  const roadTone: any = mix(float(1.34), float(0.96), newer).mul(float(0.93).add(big.r.mul(0.14))).mul(float(0.98).add(n2.mul(0.04)));
  const asphalt: any = mix(vec3(0.087, 0.0833, 0.0791) /* old asphalt is a brownish gray: red over blue 1.10, the most the brief allows; photographs of streets have 1.13 and more (look critic, 31 December) */.mul(roadTone).mul(float(1).add(track.mul(polish))), vec3(0.109, 0.104, 0.098), bare.mul(0.8))
    .mul(float(1).sub(oil.mul(0.5))).mul(float(1).sub(drips.mul(0.52)))
    .mul((mix(vec3(1), mix(vec3(0.61, 0.6, 0.575), vec3(1.23, 1.2, 1.14), smoothstep(0.5, 0.75, low.a)), gutter) as any)) // and right at the curb it never quite dries: a dark ragged line with grit in it
    .mul(float(1).sub(smoothstep(0.5, 0.06, kerb.add(low.g.sub(0.5).mul(0.6)).add(bit.r.sub(0.5).mul(0.2))).mul(inside).mul(B(isRoad)).mul(0.5))).mul(float(1).add(gutter.mul(smoothstep(0.25, 0.6, drops)).mul(1.1)));
  // dirt lies in the pores and along the joints and thins out over a hand's width: a hard edge on soft noise reads as camouflage
  const pores: any = clamp(float(1.15).sub(height.mul(1.1)), 0.25, 1);
  const dirt: any = smoothstep(0.4, 0.74, n2.mul(0.34).add(low.g.mul(0.36)).add(bit.r.mul(0.3))).mul(pores).mul(0.34).add(smoothstep(0.2, 0.0, jd).mul(low.a).mul(fine).mul(0.16)).add(smoothstep(0.4, 0.75, bit.a).mul(pores).mul(0.07));
  // where everybody walks: a darker, smoother lane down the middle of the sidewalk, wandering a little
  const trod: any = V(smoothstep(-1.0, -1.8, kerb.add(mid.a.sub(0.5).mul(1.6))).mul(smoothstep(-4.4, -2.9, kerb.add(mid.a.sub(0.5).mul(1.6)))).mul(inside).mul(isWalk).mul(float(0.5).add(mid.g.mul(0.5)).add(bit.b.mul(0.5))));
  // open pavement far from any curb (a plaza, the ground round the Garden): wide grubby lanes where people cross it, wandering, over many meters
  const plaza: any = smoothstep(-5.2, -5.9, kerb).mul(inside).mul(isWalk), crossed: any = smoothstep(0.36, 0.7, big.g.mul(0.56).add(mid.b.mul(0.36)).add(bit.g.mul(0.08))).mul(plaza);
  // blocks nobody sweeps (42nd from Broadway to Eighth, Eighth Avenue from 39th to 45th; the papers and spills on them: world/streets/places.ts): trodden gray-black, in broad uneven patches
  const block: any = (x0: number, x1: number, z0: number, z1: number) => (smoothstep(x0 - 5, x0 + 5, x) as any).mul(smoothstep(x1 + 5, x1 - 5, x)).mul(smoothstep(z0 - 3, z0 + 3, z)).mul(smoothstep(z1 + 3, z1 - 3, z));
  const filth: any = max(block(-905, -540, -1572, -1524), block(-897, -860, -1720, -1305).mul(0.8)).mul(isWalk).mul(float(0.17).add(smoothstep(0.34, 0.68, big.g.mul(0.3).add(mid.b.mul(0.3)).add(low.g.mul(0.25)).add(bit.g.mul(0.15))).mul(0.33)));
  const kerbWear: any = smoothstep(-0.7, -0.1, kerb).mul(inside).mul(0.26);
  const concrete: any = vec3(0.41, 0.404, 0.391).mul(age).mul(vec3(1).sub(vec3(0.97, 1, 1.05).mul(filth))).mul(float(1).sub(dirt)).mul(float(1).sub(kerbWear)).mul(float(1).sub(trod.mul(0.4)).mul(float(1).sub(crossed.mul(0.36))).mul(float(1).sub(spill))).mul(float(1).add(trowel.mul(0.05))).mul(float(1).sub(joint.mul(0.68))).mul(float(1).sub(gum.mul(0.66)));
  const lot: any = vec3(0.04, 0.038, 0.036).mul(float(1).sub(smoothstep(0.5, 0.75, n2).mul(0.5)));
  const park: any = mix(vec3(0.05, 0.065, 0.022), vec3(0.08, 0.065, 0.04), smoothstep(0.42, 0.6, big.r)); // olive grass / worn dirt
  // curbstones (world/streets/dressing.ts): granite, each its own gray, or concrete with a steel nose; rubbed at the nose, stained
  // toward the gutter, the ends of a stone dark. Plain curb faces (park beds) keep one tone
  const steel: any = B(isStone.and(fac.w.lessThan(0))), nose: any = V(smoothstep(0.075, 0.0, abs(fac.z.sub(CURB_TOP + 0.005)))), face: any = smoothstep(CURB_TOP + 0.03, CURB_TOP + 0.19, fac.z);
  const tone: any = fract(fac.w.abs()), scrape: any = smoothstep(0.5, 0.62, low.r.mul(0.5).add(height.mul(0.5))).mul(nose);
  const iron: any = V(steel.mul(smoothstep(0.055, 0.05, abs(fac.z.sub(CURB_TOP + 0.012)))));
  const granite: any = vec3(0.25, 0.245, 0.236).mul(float(0.9).add(tone.mul(0.24))).mul(float(0.8).add(low.r.mul(0.4))).mul(float(1).add(scrape.mul(0.35))).mul(float(1).sub(face.mul(low.g.mul(0.35).add(0.42)))).mul(float(1).sub(line(fract(fac.y.div(10)).mul(10), 0.018).mul(0.6)));
  const cement: any = B(isStone.and(tone.greaterThan(0.95))); // broken out and poured
  const curb: any = select(isStone, mix(mix(mix(granite, vec3(0.33, 0.325, 0.31).mul(float(0.8).add(low.r.mul(0.4))).mul(float(1).sub(face.mul(0.3))), cement), concrete.mul(0.8).mul(float(1).sub(face.mul(0.45))), steel), mix(vec3(0.088, 0.078, 0.07), vec3(0.16, 0.156, 0.15), scrape), iron), vec3(0.178, 0.17, 0.16).mul(float(0.75).add(low.r.mul(0.5))));
  // paint: thin, scuffed to the stones where tires cross it, cracked with the road
  const keep: any = smoothstep(-0.05, 0.08, float(0.9).sub(height.mul(0.74)).sub(low.r.mul(0.3)).sub(tread.mul(smoothstep(0.22, 0.6, low.b.mul(0.5).add(mid.a.mul(0.3)).add(big.b.mul(0.2))).mul(0.62).add(0.3))).sub(mid.g.sub(0.5).mul(0.55))).mul(float(1).sub(crack)).mul(0.9);
  const paintCol: any = select(k.greaterThan(20.5), vec3(0.42, 0.29, 0.07), vec3(0.44, 0.425, 0.39)).mul(float(0.72).add(n4.mul(0.45)));
  // the last hand's width before the curb is never clean: tires rub over it, the gutter splashes it, soot stays in it; ragged, and gone within half a meter
  const lip: any = smoothstep(-0.62, -0.02, kerb.add(low.g.sub(0.5).mul(0.7)).add(bit.r.sub(0.5).mul(0.3))).mul(inside).mul(isWalk);
  const base: any = select(isPaint, mix(asphalt, paintCol, keep), select(isCurb, curb.mul(float(1).sub(nose.mul(float(1).sub(scrape)).mul(float(0.16).add(low.g.mul(0.3))))), select(k.lessThan(0.5), asphalt, select(isPark, park, select(isLot, lot, concrete.mul(float(1).sub(lip.mul(0.36))))))));
  // between and round the stones: tar and street dirt, up to their worn shoulders
  const packed: any = bare.mul(near).mul(clamp(smoothstep(0.52, 0.24, height).mul(0.42).add(smoothstep(0.16, 0.6, steep).mul(0.32)), 0, 0.5));
  const col: any = base.mul(float(1).sub(packed)).mul(select(isPark, float(1), grain)).mul(float(1).sub(crack.mul(select(onRoad, mix(float(0.3), float(0.88), smoothstep(0.4, 0.8, crack)), float(0.5))))); // a black core, dirt beside it
  /** the street's own drainage, for the order it dries in: meters below the local waterline, and how much the surface drinks. Crown 2%, sidewalk pitch 1.5% to the kerb */
  const dips: any = n2.sub(0.5).mul(0.012);
  /** where water stays standing (weather, for the blind test of 31 Dec): how deep each hollow is, meters. Never by a noise alone: the two ruts of a lane (deep in some stretches, shallow in others,
   *  crossings too: that is where buses brake), the last hand's widths before the curb, a flag that has settled to one side, holes to the old block, and few wide sags */
  const soft: any = lite ? mid : V(det.sample(vec2(x.mul(0.8).sub(z.mul(0.6)), x.mul(0.6).add(z.mul(0.8))).div(11.3), NOISE).level(float(5))); // (the same noise without its small octaves: a road sags in smooth bowls, and its fine shape comes from the stones. With them a puddle's edge was torn like old paint)
  const stretch: any = smoothstep(0.4, 0.62, soft.b.mul(0.55).add(big.b.mul(0.45))), rut: any = V(max(track.mul(0.6), smoothstep(0.55, 0.0, abs(inLane.add(soft.g.sub(0.5).mul(0.22)).sub(0.78))).mul(smoothstep(2.6, 3.4, kerb)).mul(inside).mul(B(isRoad)).mul(0.8)));
  const sag: any = smoothstep(0.54, 0.76, soft.r).mul(0.015);
  const lying: any = fract(fq).sub(0.5), flagDip: any = h2.sub(0.6).mul(0.013).add(lying.x.mul(h1.sub(0.5)).add(lying.y.mul(h2.sub(0.5))).mul(0.02)).add(joint.mul(0.003));
  m.relief = {
    block: bare, // for the check of world/streets/surface.ts
    low: select(onRoad, float(0.022).sub(clamp(kerb, 0, 9).mul(0.011)).add(dips).add(rut.mul(0.011)).add(bare.mul(0.012)), dips.mul(0.5).sub(0.004).sub(kerb.negate().max(0).mul(0.004)).add(h2.sub(0.5).mul(0.008)).add(joint.mul(0.003))),
    hold: select(onRoad, max(max(rut.mul(float(0.002).add(stretch.mul(0.011))), smoothstep(0.95, 0.05, kerb.add(soft.a.sub(0.5).mul(0.9))).mul(inside).mul(B(isRoad)).mul(0.024)), max(sag, bare.mul(0.008))), max(flagDip, sag.mul(0.5))),
    porosity: select(isPaint, float(0.3), select(isCurb, float(0.35), select(onRoad, mix(float(1), float(0.72), smoothA), mix(float(0.77), float(0.74), trowel)))),
  };
  /** the grain's and the flags' own shape; `rough`, `tilt`: what of it stands out of the water */
  const groundShape = (rough: any, tilt: any, h1: any, h2: any) => {
    m.aoNode = mix(float(1), smoothstep(-0.1, 0.55, height), near.mul(0.6)).mul(float(1).sub(crack.mul(0.4))).mul(unlessBaked(groundSkyView));
    // level ground: x east, y up, z south. A settled flag leans up to half a degree, which is what the low sun picks out
    const ns: any = near.mul(select(onRoad, select(cobbled, float(1), float(0.75)), float(0.8))).mul(rough).toVar();
    // a crack has two walls: the one that looks to the sun is lit, the other dark
    const wall: any = vec2(-0.5, 0.87).mul(feat.a.sub(0.5).mul(6)).mul(fine).mul(B(onRoad)).mul(smoothstep(0.02, 0.25, crack));
    const lean: any = vec2(h1, h2).sub(0.5).mul(0.02).mul(isWalk).mul(tilt);
    const nx: any = nd.x.mul(ns), ny: any = nd.y.mul(ns);
    const nWorld: any = normalize(vec3(nx.add(lean.x).add(wall.x), 1, ny.negate().add(lean.y).add(wall.y)));
    m.normalNode = select(isCurb.or(isPark), normalize((normalView as any).add(vec3(nd.x, nd.y, 0).mul(near).mul(B(isCurb)).mul(0.6)).add((cameraViewMatrix as any).transformDirection(vec3(0, 1, 0)).mul(B(isCurb)).mul(smoothstep(CURB_TOP + 0.05, CURB_TOP, fac.z)).mul(0.9))), transformNormalToView(nWorld));
  };
  // polished stone in the tracks, slick oil, a smooth trowelled edge; open asphalt and old concrete stay matt
  const dryRough: any = clamp(select(onRoad, float(0.93).sub(smoothA.mul(0.07)).sub(track.mul(0.24)).sub(oil.mul(0.1)).sub(bare.mul(0.02)), select(isCurb, float(0.82).sub(iron.mul(0.25)).sub(nose.mul(0.1)), float(0.92).sub(trowel.mul(0.08)).sub(trod.mul(0.08)).sub(gum.mul(0.15)))).add(height.sub(0.5).mul(-0.12)), 0.5, 1);
  m.metalnessNode = iron.mul(0.25);
  if (o.water === false) {
    m.colorNode = inOrder(col); m.roughnessNode = dryRough.mul(mix(grazeGloss, float(1), fine)); // (gone some way before the eye)
    groundShape((grazeGloss as any).sub(0.66).mul(1 / 0.34).mul(0.88).add(0.12), float(1), h1, h2); // (without its grain the streak is an even one: dry, not wet)
    return m;
  }
  // ---- water (render/wetness.ts): porous asphalt and concrete darken, granite and paint much less. Park ground stays out
  // of the shine (grass and dirt drink it), but it does darken
  // no two lanes carry the same traffic, and none carries it evenly: each lane's two lines dry in their own time, broken and frayed along the way
  const busy: any = float(0.35).add(hash(floor(kerb.div(laneW)).add(floor(turn.mul(37)).mul(13)).add(5000)).mul(0.65)), fray: any = smoothstep(0.3, 0.68, mid.a.mul(0.5).add(low.b.mul(0.5)));
  const water: any = V(groundWater({ low: m.relief.low, hold: m.relief.hold, stones: height, n2, n4, fray: bit.r, fine: near, onRoad, track: track.mul(busy).mul(float(0.45).add(fray.mul(0.55))), late: max(max(joint, smoothstep(-0.9, -0.15, kerb).mul(low.g.mul(0.6).add(0.5))).mul(isWalk), gutter), slab: h1.mul(0.7).add(run.mul(0.3)) }));
  // the more porous, the darker when it drinks: old open asphalt to a third, worn wheel paths to half, flags to 55 %, granite and paint a little
  const drunk: any = select(isPark, float(0.62), float(1).sub((m.relief.porosity as any).mul(select(onRoad, float(1).sub((wetU.dark as any).x).mul(1.56), float(1).sub((wetU.dark as any).y).mul(1.4)))));
  const shine: any = select(isPark, float(0), select(isCurb, float(0.5), float(1)));
  m.colorNode = inOrder(col.mul(mix(float(1), drunk, water.x)).mul(float(1).sub(max(water.y, water.w).mul(0.28)))
    .mul(mix(float(1), clamp(d.r.mul(3).sub(0.65), 0.25, 1.05), near.mul(water.x).mul(select(onRoad, float(0.22), float(0.35)))))); // wet stone: the gaps between the stones go near black, the stones keep their tone
  // direct light only (sun, lamp spots, headlights); the mirror image comes from the reflection pass
  // where the pass draws the mirror image there is no direct highlight as well: a water film has a sharp one (the lamp's own
  // picture), and a broad one only greys the asphalt back to its dry tone
  m.roughnessNode = mix(mix(dryRough, float(0.45), water.x.mul(shine)), float(0.2), water.y.mul(shine).mul(wetU.ssr));
  const direct: any = float(1).sub(max(water.x, water.y).mul(shine).mul(max(wetU.ssr, lampUniforms.on))).toVar(), specular = (m as any).setupSpecular;
  (m as any).setupSpecular = function (this: unknown, b: unknown) {
    specular.call(this, b);
    for (const p of [specularColor, specularColorBlended, specularF90] as any[]) p.assign(p.mul(direct));
  };
  groundShape(float(1).sub(water.x.mul(0.45)).mul(float(1).sub(water.y)), float(1).sub(water.y), h1, h2);
  // what the reflection pass reads back: 1 dry .. 1 - FILM_MASK a shiny film .. 0 standing water
  // close by one sees the stones stand out of the film, matt, and the water between them shine
  const grit: any = mix(float(1), smoothstep(0.62, 0.36, height).mul(1.7), fine.mul(near).mul(select(onRoad, float(1), float(0.45))));
  const mask: any = max(water.x.mul(water.z).mul(grit).min(1).mul(FILM_MASK), water.y).mul(shine).mul(step(0.5, normalWorld.y)).mul(wetU.ssr);
  if (!lite) m.outputNode = vec4((output as any).rgb, float(1).sub(mask)); // (Low never has the pass)
  // the lamps' own highlight, broken by the grit standing out of the film; a puddle leaves it to the mirror image
  const glint: any = Fn(() => {
    const g: any = vec3(0).toVar();
    If(wetU.wet.greaterThan(0.001).and(lampUniforms.on.greaterThan(0.01)).and(water.x.greaterThan(0.01)), () => {
      const cell: any = vec2(x, z).mul(70), a: any = hash(cell.x.floor().add(cell.y.floor().mul(311)).add(20000)).mul(6.2832), k: any = hash(cell.y.floor().add(cell.x.floor().mul(173)).add(9000)).pow(3).mul(0.35).mul(smoothstep(0.03, 0.008, px)) /* most stones lie flat, a few stand up and catch the lamp */;
      const bumps: any = vec2(nd.x, nd.y.negate()).mul(near).mul(0.25).add(vec2(a.cos(), a.sin()).mul(k)).add(vec2(n2.sub(0.5), n4.sub(0.5)).mul(0.05));
      const V: any = normalize(cameraPosition.sub(p)), n: any = normalize(vec3(bumps.x, 1, bumps.y));
      g.assign(min(lampGlint(n, V, mix(mix(float(0.46), float(0.36), water.z), wetU.glintRough as any, float(1).sub(wetU.ssr))), vec3(4)).mul(water.x).mul(water.z).mul(float(1).sub(water.y.mul(mix(float(0.5), float(1), wetU.ssr)))));
    });
    return g;
  })();
  const sheen: any = skySheen(water, own, kerb, smoothstep(0.3, 0.7, height.mul(0.55).add(bit.r.mul(0.45))), lite ? 2 : 4);
  m.emissiveNode = (lite && !(typeof location !== 'undefined' && location.search.includes('liteglint')) ? sheen /* Low: the streaks stand for the lamps' own highlight (?liteglint to compare) */ : sheen.add(glint.mul(mix(wetU.glint as any, float(1), wetU.ssr)))).mul(shine) as any;
  return m;
}
