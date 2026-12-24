/**
 * Procedural period facade material (TSL node material, WebGPU + WebGL2 backends).
 *
 * Inputs per vertex (meshBuilder): uv = facade metres (u along the wall, v height above the building's
 * ground), facade = (style, condition 0..4, floor height m, seed 0..1), color = style base albedo.
 * Everything is procedural in real units, so window rhythm follows the real floor count of every building.
 *
 * Reads as (docs/STYLE_GUIDE.md):
 *  - window grid by style: tenement 2.6 m bays with tall double-hung sash; lofts wide 3.2 m bays with big
 *    glass; offices 2.4 m punched windows; postwar ribbon-ish 1.8 m
 *  - ground floor: storefront glass between piers for commercial styles, stoop-level for tenements
 *  - brick coursing (77 mm courses, running bond) faded out by pixel footprint (no moire at distance)
 *  - soot: streaks below every sill/cornice band, heavier with worse condition, darker ground floors
 *  - glass: window shades at random heights, some panes boarded on derelict buildings
 *  - night: windows lit by a per-window hash against a time-of-day probability (incandescent / TV / office)
 *  - interiors tier-C hook: `interiorNode` can later replace the lit-window colour with interior mapping
 */
import * as THREE from 'three/webgpu';
import {
  attribute, uv, vec2, vec3, float, fract, floor, step, smoothstep, mix, hash, mx_noise_float,
  normalWorld, uniform, select, vertexColor, clamp, max, min, fwidth, abs, sin, positionWorld, cameraPosition, dot, normalize, length,
  cross, dFdx, dFdy, sign, transformNormalToView, normalView,
} from 'three/tsl';
import { pbrArrayLayer } from './MaterialLibrary';
import { unlessBaked } from './gi/BakedLight';

/** Material-library layers on facades (PBR step 2): 0 brick, 1 brownstone, 2 glazed terracotta, 3 cast iron, 4 tar roof. */
export const FACADE_SETS = ['brick_tenement', 'brownstone', 'terracotta_glazed', 'cast_iron_painted', 'tar_roof'];
export type FacadeMaterial = THREE.MeshStandardNodeMaterial & { pbr: ReturnType<typeof pbrArrayLayer> };

export const facadeUniforms = {
  /** 0 = full day, 1 = deep night (drives lit windows). */
  night: uniform(0),
  /** Real seconds, for subtle flicker (TVs). */
  time: uniform(0),
  /** Game clock minutes since midnight (interiors Tier C: room by hour). */
  minutes: uniform(0),
  /** Area power 0 (blackout) / 0.45 (brownout) / 1 (normal); per-area masks come with N2. */
  areaPower: uniform(1),
  /** Painted ground-floor storefront glow. 0 once facades are cut: plugs and interiors light the shops. */
  storeScale: uniform(1),
  /** Global scale on window emission (exposure tuning / debugging). */
  litScale: uniform(0.5),
  /** Radians per drawing-buffer pixel (2 tan(fov/2) / height): rotation-invariant window LOD. Set on resize. */
  pixelAngle: uniform(0.0015),
  /** Canyon occlusion strength (0 = off). */
  aoStrength: uniform(0.5), // 0.8 left shaded canyon walls near-black from street level (iPhone noon report)
};

export function createFacadeMaterial(): FacadeMaterial {
  const m = new THREE.MeshStandardNodeMaterial({ vertexColors: true }) as FacadeMaterial;
  const pbr = m.pbr = pbrArrayLayer(FACADE_SETS);
  const fac = attribute('facade', 'vec4');
  // Per-building values arrive as interpolated vertex attributes. Interpolation of a constant is NOT exact
  // (4.0 can arrive as 3.9999998 at some pixels, depending on the view), so integers are rounded and the
  // seed is quantised before anything compares or hashes them. Unrounded, style.equal(4) and the hashed
  // window id flipped per pixel as the camera moved: the "window lights bug out" report (2026-11-26).
  const style = floor(fac.x.add(0.5)), condRaw = floor(fac.y.add(0.5)), beside = condRaw.greaterThan(7.5) /* meshBuilder BESIDE_SHOP */, cond = select(beside, condRaw.sub(8), condRaw), floorH = fac.z;
  const seedQ = floor(fac.w.mul(65521).add(0.5)); // exact integer 0..65521 per building
  const seed = seedQ.div(65521); // for continuous noise offsets
  const st = uv();
  const u = st.x, v = st.y;
  const isRoof = normalWorld.y.greaterThan(0.6);

  // ---------------------------------------------------------------- window grid
  const isTenement = style.equal(1), isCast = style.equal(2), isLoft = style.equal(3), isPostwar = style.equal(6), isLow = style.equal(7);
  const isDeco = style.equal(9), isBeaux = style.equal(10), isChelsea = style.equal(11);
  const bay = select(isDeco, float(1.55), select(isBeaux, float(1.8), select(isChelsea, float(2.4),
    select(isTenement, float(2.6), select(isCast.or(isLoft), float(3.3), select(isPostwar, float(1.9), float(2.45)))))));
  const winFrac = select(isDeco, float(0.42), select(isBeaux, float(0.58), select(isCast.or(isLoft), float(0.78), select(isPostwar, float(0.82), float(0.5)))));
  const sill = select(isCast.or(isLoft), float(0.2), float(0.3));
  const head = select(isCast.or(isLoft), float(0.86), float(0.84));
  const fu = fract(u.div(bay)), fv = fract(v.div(floorH));
  const floorIdx = floor(v.div(floorH)), bayIdx = floor(u.div(bay));
  const aa = fwidth(u).add(fwidth(v)).mul(0.6).max(0.002);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const edge = (lo: any, x: any, w: any) => smoothstep(lo.sub(w), lo.add(w), x);
  const halfW = winFrac.mul(0.5);
  const inU = edge(float(0.5).sub(halfW), fu, aa.div(bay)).mul(float(1).sub(edge(float(0.5).add(halfW), fu, aa.div(bay))));
  const inV = edge(sill, fv, aa.div(floorH)).mul(float(1).sub(edge(head, fv, aa.div(floorH))));
  const groundFloor = v.lessThan(floorH.mul(1.15));
  // storefronts: tall glass between narrow piers on commercial ground floors (not tenement stoops)
  const storeU = edge(float(0.07), fu, aa.div(bay)).mul(float(1).sub(edge(float(0.93), fu, aa.div(bay))));
  const storeV = edge(float(0.45), v, aa).mul(float(1).sub(edge(floorH.mul(0.82), v, aa)));
  // Stable integer window id: building seed, floor and bay, combined in uint arithmetic (exact, wraps mod 2^32).
  const idHash = (salt: number) => hash(seedQ.toUint().mul(2654435761).add(floorIdx.max(0).toUint().mul(40503)).add(bayIdx.max(0).toUint().mul(97)).add(salt));
  const bayHash = hash(seedQ.toUint().mul(2654435761).add(bayIdx.max(0).toUint().mul(97)).add(911));
  const hasStore = isTenement.not().or(bayHash.lessThan(0.35));
  const storeMask = select(groundFloor.and(hasStore), storeU.mul(storeV), float(0));
  const upperMask = select(groundFloor.and(hasStore), float(0), inU.mul(inV));
  const winMaskSharp = clamp(storeMask.add(upperMask), 0, 1).mul(select(v.greaterThan(0.2), float(1), float(0)));
  // Distance LOD: when a bay is only a few pixels wide the pattern aliases into speckle; fade to the
  // average window coverage instead (also used to average lit windows).
  // The footprint is computed from the distance to the window and the angle of view onto the wall, NOT
  // from screen derivatives: fwidth() changes with where a facade sits on screen (perspective stretch at
  // the edges), so turning the camera slid facades through the fade and the lit windows "bugged out"
  // (user report 2026-11-26). This is invariant under camera rotation. The fade only starts once a bay
  // is ~4 px wide, where individual windows are barely resolvable.
  const toCam = cameraPosition.sub(positionWorld);
  const grazing = abs(dot(normalize(toCam), normalWorld)).max(0.2);
  const footprint = length(toCam).mul(facadeUniforms.pixelAngle).div(grazing); // metres per pixel along the wall
  const bayPx = footprint.div(bay); // bays per pixel
  const lodFade = smoothstep(0.25, 0.7, bayPx);
  const coverage = winFrac.mul(head.sub(sill)).mul(0.85);
  const winMask = mix(winMaskSharp, coverage, lodFade);

  // ---------------------------------------------------------------- PBR detail (material library, step 2)
  // Layer by style: brick for walk-ups, lofts, taxpayers and postwar white brick (luminance detail on the white
  // base), ~30% of tenements as brownstone fronts, terra cotta on prewar offices / towers / Beaux-Arts / civic /
  // Deco limestone, painted iron on cast-iron fronts, tar on roofs. Detail is high-passed (divided by the set's
  // 16-texel mip) so the base colour stays the per-building vertex colour, and fades by pixel footprint.
  const brown = isTenement.and(hash(seedQ.toUint().add(911)).lessThan(0.3));
  const stoneStyle = style.equal(4).or(style.equal(5)).or(isBeaux).or(style.equal(8)).or(isDeco);
  const layer = select(isRoof, float(4), select(isCast, float(3), select(stoneStyle, float(2), select(brown, float(1), float(0)))));
  const tuv = vec2(u, v).div(pbr.pick(pbr.tiles, layer));
  const texPx = fwidth(u).add(fwidth(v));
  const near = smoothstep(0.12, 0.025, texPx); // full detail under ~2.5 cm/pixel, gone by 12 cm
  const pw = pbr.ready.mul(near);
  const pAlb = pbr.sample('albedo', tuv, layer).rgb;
  const pLow = pbr.sample('albedo', tuv, layer, pbr.lowLevel).rgb;
  const pRatioC: any = clamp(pAlb.div(max(pLow, vec3(0.004))), 0.3, 2.2);
  const pRatioL = vec3(dot(pRatioC, vec3(0.2126, 0.7152, 0.0722)));
  // brick and brownstone keep some of the set's chroma (mortar vs brick face); stone, iron, tar luminance only
  const pRatio = mix(pRatioL, pRatioC, select(layer.lessThan(1.5), float(0.5), float(0.15)));
  const pOrm = pbr.sample('orm', tuv, layer);
  const pN = pbr.sample('normal', tuv, layer).xyz.mul(2).sub(1);
  // brownstone replaces the vertex colour (the data has no brownstone class): a warm chocolate sandstone
  const brownBase = vec3(0.15, 0.085, 0.06).mul(hash(seedQ.toUint().add(77)).mul(0.35).add(0.8));

  // ---------------------------------------------------------------- wall material
  const brickStyle = isTenement.or(isLoft).or(isLow).or(style.equal(0)).or(isChelsea);
  const course = fract(v.div(0.077));
  const rowOff = floor(v.div(0.077)).mul(0.5);
  const head2 = fract(u.div(0.205).add(rowOff));
  const mortar = max(step(course, 0.13), step(head2, 0.05));
  const mortarFade = smoothstep(0.012, 0.004, fwidth(v)); // fade coursing well before a course is < ~4 px (no speckle)
  // procedural coursing hands over to the texture's real bricks where the PBR detail is on
  const mortarK = select(brickStyle.and(brown.not()), mortar.mul(mortarFade).mul(0.22).mul(float(1).sub(pw)), float(0));
  const blotch = mx_noise_float(vec3(u.mul(0.11), v.mul(0.13), seed.mul(37))).mul(0.5).add(0.5);
  // banding: sill / cornice lines at each floor (stone in offices, brick soldier courses in tenements)
  const band = smoothstep(0.06, 0.0, fv).mul(select(isCast, float(0.35), float(0.18)));
  // soot: streaks hang below every sill band; worse condition = heavier; ground floor grime
  const dirt = float(4).sub(cond).div(4); // 0 pristine .. 1 derelict
  const streak = mx_noise_float(vec3(u.mul(2.3), v.mul(0.06), seed.mul(13))).mul(0.5).add(0.5);
  const underSill = smoothstep(0.55, 0.0, fv).mul(streak);
  const soot = clamp(dirt.mul(0.55).mul(underSill.mul(0.7).add(0.3)).add(select(groundFloor, float(0.18), float(0))).add(dirt.mul(0.15)), 0, 0.8);
  const wallBase = select(brown, brownBase, vertexColor().rgb).mul(blotch.mul(0.22).add(0.88)).mul(mix(vec3(1), pRatio, pw));
  // hero treatments: Beaux-Arts rusticated base (horizontal grooves on the lower floors) and strong cornice bands
  const rustic = select(isBeaux.and(v.lessThan(floorH.mul(3))), step(fract(v.div(0.42)), 0.08).mul(0.3).mul(mortarFade.max(0.4)), float(0));
  const heroBand = select(isBeaux, smoothstep(0.1, 0.0, fv).mul(0.18), float(0));
  const wall = wallBase.mul(float(1).sub(mortarK)).mul(float(1).sub(band)).mul(float(1).sub(soot)).mul(float(1).sub(rustic)).mul(float(1).sub(heroBand));

  // ---------------------------------------------------------------- glass, shades, boarded, lit
  const rnd = idHash(1), rnd2 = idHash(17), rnd3 = idHash(41);
  const shadeDown = rnd2.mul(0.8); // fraction of the window covered by a pulled shade
  const shadeHere = fv.greaterThan(head.sub(head.sub(sill).mul(shadeDown))).and(groundFloor.not());
  const glassDay = mix(vec3(0.05, 0.055, 0.06), vec3(0.11, 0.1, 0.09), rnd3);
  // storefronts: dim warm interior behind the glass, a transom band above the door height
  // A bay without a real shop was one flat brown sheet from the sidewalk to the lintel. Now it is a shopfront of the time, by bay: a rolled-down steel
  // gate, a display window with goods and a back wall, or glass whitewashed from inside; round it a painted frame with a transom bar and a mullion.
  const sIn = fu.sub(0.07).div(0.86), sTop = floorH.mul(0.82), sBar = floorH.mul(0.64), sKind = hash(seedQ.toUint().mul(2654435761).add(bayIdx.max(0).toUint().mul(97)).add(313)), sTone = hash(seedQ.toUint().add(409));
  const inStore = groundFloor.and(hasStore);
  const gate = inStore.and(sKind.lessThan(0.4)), washed = inStore.and(sKind.greaterThan(0.86));
  const fine = smoothstep(0.03, 0.012, fwidth(v)); // the gate's ribs, 7.5 cm each, gone before they shimmer
  const ribs = mix(float(0.86), select(fract(v.div(0.075)).lessThan(0.25), float(0.74), float(0.97)), fine);
  const gateCol = mix(vec3(0.2, 0.2, 0.19), mix(vec3(0.1, 0.16, 0.13), vec3(0.24, 0.13, 0.09), step(0.5, sTone)), step(0.45, rnd)).mul(ribs).mul(mix(float(0.72), float(1), smoothstep(0.3, 1.6, v)));
  const goods = hash(seedQ.toUint().mul(31).add(floor(u.div(0.42)).max(0).toUint().mul(131)).add(5)), stack = v.lessThan(goods.mul(1.0).add(0.75)); // things in the window, no two of a height
  const goodsCol = mix(mix(vec3(0.3, 0.09, 0.06), vec3(0.09, 0.14, 0.2), step(0.4, goods)), vec3(0.34, 0.3, 0.2), step(0.7, goods)).mul(0.6);
  const showCol = select(stack, goodsCol, mix(vec3(0.05, 0.047, 0.042), vec3(0.13, 0.115, 0.09), smoothstep(0.9, 2.6, v)));
  const washCol = vec3(0.42, 0.41, 0.37).mul(mx_noise_float(vec3(u.mul(3), v.mul(5), seed.mul(9))).mul(0.18).add(0.85));
  const fw = float(0.055), sideM = min(sIn, float(1).sub(sIn)).mul(bay).mul(0.86), mullion = abs(sIn.sub(0.5)).mul(bay).mul(0.86).lessThan(0.03).and(bay.greaterThan(2.6)); // (metres from the bay's side)
  const frameHere = sideM.lessThan(fw).or(abs(v.sub(sBar)).lessThan(0.045)).or(v.greaterThan(sTop.sub(0.06))).or(v.lessThan(0.53)).or(mullion.and(gate.not()));
  const frameCol = mix(mix(vec3(0.06, 0.09, 0.075), vec3(0.1, 0.05, 0.035), step(0.35, sTone)), vec3(0.24, 0.235, 0.22), step(0.75, sTone)); // dark green or oxblood enamel, or dull aluminum
  const pane = select(washed, washCol, showCol);
  const wood = frameCol.mul(select(abs(v.sub(sBar)).lessThan(0.02).or(abs(v.sub(0.75)).lessThan(0.015)), float(0.6), float(0.92))); // beside a real shop's window: painted boards, a joint at the transom and over the base
  const storeCol = mix(select(beside, wood, select(gate.and(v.lessThan(sBar)), gateCol, select(frameHere, frameCol, select(v.greaterThan(sBar), vec3(0.09, 0.088, 0.08), pane)))), vec3(0.1, 0.095, 0.085), lodFade);
  const shadeCol = mix(vec3(0.62, 0.55, 0.42), vec3(0.4, 0.36, 0.3), rnd);
  const boarded = cond.lessThan(0.5).and(rnd3.lessThan(0.45)).or(cond.lessThan(1.5).and(rnd3.lessThan(0.06)));
  const boardCol = vec3(0.32, 0.27, 0.2).mul(mx_noise_float(vec3(u.mul(4), v.mul(0.5), seed)).mul(0.2).add(0.8));
  const glassCol = select(boarded, boardCol, select(inStore, storeCol, select(shadeHere, shadeCol, glassDay)));

  // lit probability: residential evenings, offices emptier, derelict dark; storefronts lit at dusk/night
  const resid = isTenement.or(isPostwar);
  const litP = facadeUniforms.night.mul(select(resid, float(0.4), float(0.16))).mul(select(cond.lessThan(0.5), float(0.08), float(1)));
  const isLit = rnd.lessThan(litP).and(boarded.not());
  const office = style.equal(4).or(style.equal(5));
  // colour temperature spread (oversight: windows read as identical saturated orange): incandescent
  // (warm, the 1974 default at home), fluorescent tubes (green-white: most offices, some kitchens), TV blue
  // (flickering), and warm-tinted curtains with folds over some lit apartment windows
  const rnd4 = idHash(77);
  const tv = rnd3.lessThan(0.12).and(resid);
  const fluor = select(office, rnd4.lessThan(0.85), rnd4.lessThan(0.12));
  const flicker = sin(facadeUniforms.time.mul(7.0).add(rnd.mul(40))).mul(0.15).add(0.85);
  const curtain = resid.and(rnd4.greaterThan(0.6)).and(rnd4.lessThan(0.78));
  const folds = abs(sin(fu.mul(28))).mul(0.4).add(0.6);
  const lampCol = select(tv, vec3(0.42, 0.55, 1.0).mul(flicker), select(fluor, vec3(0.8, 0.93, 0.8), select(curtain, vec3(1.0, 0.6, 0.36).mul(folds), vec3(1.0, 0.8, 0.55))));
  const storeLit = groundFloor.and(hasStore).and(facadeUniforms.night.greaterThan(0.15)).and(rnd.lessThan(0.7)).and(gate.not()).and(frameHere.not()).and(beside.not());
  // Emission is modest: the Phase 3 post stack (filmic tonemap + bloom/halation) supplies the glow.
  // Lit windows are not flat panels: brightness varies per room (lamp wattage, distance), light falls off from
  // the ceiling lamp toward the sill, a drawn shade glows dimmer and warmer, storefronts are dimmer behind displays.
  const roomLevel = rnd2.mul(0.6).add(0.45);
  const falloff = mix(float(0.55), float(1.0), smoothstep(0.0, 1.0, fv.sub(sill).div(head.sub(sill)).clamp(0, 1)));
  const shadeGlow = select(shadeHere, float(0.55), float(1));
  const emissiveSharp = select(isLit.or(storeLit), select(storeLit, vec3(1.0, 0.86, 0.66), lampCol).mul(select(storeLit, float(0.3).mul(roomLevel).mul(facadeUniforms.storeScale), float(0.38).mul(roomLevel).mul(falloff).mul(shadeGlow))), vec3(0));
  const emissiveAvg = lampCol.mul(litP.mul(0.38));
  const emissiveWin = mix(emissiveSharp, emissiveAvg, lodFade);

  // ---------------------------------------------------------------- roofs
  const tar = vec3(0.13, 0.12, 0.115).mul(mx_noise_float(vec3(u.mul(0.4), v.mul(0.4), seed.mul(5))).mul(0.25).add(0.85)).mul(mix(vec3(1), pRatioL, pw));

  const spandrel = select(isDeco, inU.mul(float(1).sub(inV)).mul(float(1).sub(lodFade.mul(0.5))), float(0));
  const aluminium = vec3(0.42, 0.42, 0.4);
  const wallDeco = mix(wall, aluminium, spandrel);
  // ---------------------------------------------------------------- window depth (facade pass, 2026-12-03)
  // Upper windows sit in a masonry recess: trace the view ray into it (parallax) and where it misses the glass it
  // hits the reveal: the jambs, the soffit above (darkest) or the sill below (lit from the sky). No geometry; fades
  // out with the distance LOD. Depth by construction: masonry and cast iron ~18 cm, post-war curtain wall ~6 cm.
  const revDepth = select(isPostwar, float(0.06), select(isDeco, float(0.12), float(0.18)));
  const tR = normalize(cross(vec3(0, 1, 0), normalWorld));
  const tRs = sign(dot(dFdx(positionWorld), tR).mul(dFdx(u)).add(dot(dFdy(positionWorld), tR).mul(dFdy(u))).add(1e-9));
  const Vw = normalize(toCam);
  const vn = dot(Vw, normalWorld).max(0.15);
  const du = dot(Vw, tR).mul(tRs).div(vn).mul(revDepth), dv = Vw.y.div(vn).mul(revDepth);
  const fu2 = fu.sub(du.div(bay)), fv2 = fv.sub(dv.div(floorH));
  const inU2 = edge(float(0.5).sub(halfW), fu2, aa.div(bay)).mul(float(1).sub(edge(float(0.5).add(halfW), fu2, aa.div(bay))));
  const inV2 = edge(sill, fv2, aa.div(floorH)).mul(float(1).sub(edge(head, fv2, aa.div(floorH))));
  const reveal = upperMask.mul(float(1).sub(inU2.mul(inV2))).mul(float(1).sub(lodFade)).mul(select(isRoof, float(0), float(1)));
  // which face of the recess: soffit (ray above the head), sill (below the sill), else a jamb
  const revShade = select(fv2.greaterThan(head), float(0.32), select(fv2.lessThan(sill), float(0.85), float(0.55)));
  const revealCol = wall.mul(revShade);
  // a stone sill proud of the wall under each upper window (lighter, catches the sky)
  const sillBand = fv.greaterThan(sill.sub(0.035)).and(fv.lessThan(sill)).and(inU.greaterThan(0.5)).and(groundFloor.not());
  const wallSill = select(sillBand.and(isPostwar.not()), wall.mul(1.25).add(0.03), wallDeco);
  const color = select(isRoof, tar, mix(mix(wallSill, glassCol, winMask), revealCol, reveal));
  m.colorNode = color;
  const wallRough = mix(float(0.9), clamp(pOrm.g, 0.35, 1.0), pw.mul(0.85));
  m.roughnessNode = select(isRoof, mix(float(0.95), pOrm.g, pw.mul(0.6)), mix(wallRough, select(boarded.or(shadeHere).or(gate).or(inStore.and(frameHere.or(beside))), float(0.7), float(0.12)), winMask));
  m.metalnessNode = spandrel.mul(0.6);
  m.emissiveNode = select(isRoof, vec3(0), emissiveWin.mul(winMask).mul(float(1).sub(reveal)).mul(facadeUniforms.litScale));
  // ---------------------------------------------------------------- baked canyon occlusion (indirect light only)
  // wallAO = (distance to the facing wall, its height). The facing skyline's elevation angle seen from this
  // point blocks that share of the sky: deep side-street canyons go dim at the bottom, avenues stay open.
  const wao = attribute('wallAO', 'vec2');
  const rise = wao.y.sub(v).max(0).div(wao.x.max(1)); // tan(elevation)
  const blocked = rise.div(rise.mul(rise).add(1).sqrt()); // sin(elevation)
  const contact = mix(float(0.55), float(1), smoothstep(-0.3, 3.0, v)); // sidewalk contact darkening
  const pAo = mix(float(1), pOrm.r, pw.mul(float(1).sub(winMask)));
  m.aoNode = select(isRoof, pAo, unlessBaked(float(1).sub(blocked.mul(facadeUniforms.aoStrength)).mul(contact)).mul(pAo)) as never;
  // wall normal map: B = +Y (v is height), T = Y × N, flipped where u runs the other way along this wall
  // (sign from screen derivatives, a one-axis cotangent frame). Off on roofs and glass.
  const nW = normalWorld;
  const tW0 = normalize(cross(vec3(0, 1, 0), nW));
  const pWd = positionWorld;
  const tSign = sign(dot(dFdx(pWd), tW0).mul(dFdx(u)).add(dot(dFdy(pWd), tW0).mul(dFdy(u))).add(1e-9));
  const nStr = pw.mul(float(1).sub(winMask)).mul(select(isRoof, float(0), float(1)));
  const nWall = normalize(tW0.mul(tSign).mul(pN.x.mul(nStr)).add(vec3(0, 1, 0).mul(pN.y.mul(nStr))).add(nW.mul(pN.z)));
  m.normalNode = select(nStr.greaterThan(0.001), transformNormalToView(nWall), normalView);
  void vec2;
  return m;
}
