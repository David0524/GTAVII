# Baked GI v1: design note (Madison Square block)

Status: DESIGN, not started. Requested by oversight 2026-12-17 as "the user's decision" (stay on three.js, add baked GI,
reference: OpenAI's Afterlight write-up). Implementation waits for the user's direct go-ahead (major architecture change).
Comes after the 9.4 gate and its increment; must not block them.

## What Afterlight does, and what we can't copy

Afterlight bakes one lighting state (offline path tracer, ~768 spp, 5 bounces) into lightmaps and probes, keeps direct sky
apart from bounce, and adds a real-time sun shadow map, reflection probes, planar reflections, tone mapping and auto
exposure. Its scene has one sun angle. Ours has a 24-hour clock, weather (overcast eases the sun to a quarter and lifts the
sky by a third) and a night with ~2,000 lamps and lit windows. So the bake must not hold a sun angle, a sky colour or a
lamp level: it stores **transfer** (how much of a unit light arrives), and the runtime multiplies by the current light.

## The split

Runtime light = real-time direct + baked transfer x current light:

| term | today | Baked GI v1 |
|---|---|---|
| sun / moon direct + CSM shadows | real-time | unchanged |
| street lamps direct (lamp field, lamp spots) | real-time | unchanged |
| sky fill (HemisphereLight, groundSkyView hack) | analytic, no occlusion | **sky visibility, SH L1 per texel**, x the live sky SH |
| sun bounce (the `bounce` directional fake) | one anti-sun light, everywhere | **sun-bounce transfer at K sun keyframes**, blended by sun direction, x sun colour/intensity |
| night bounce (lamps + windows onto walls/ground) | none (emissive only) | **one night layer**: unit lamps + unit windows, x lightsOn |
| AO | per-material ORM only | falls out of the sky visibility term |

- **Sky:** 4 coefficients per texel (SH L1 of the cosine-weighted visible sky). The runtime projects the Atmosphere's sky
  (zenith, horizon and ground colours, overcast) to SH each frame (a few uniforms); irradiance = dot(texel SH, sky SH).
  It's correct for any time and weather, and it replaces the hemisphere light and the groundSkyView factor on baked meshes.
- **Sun bounce:** the sun path on the game date is a 1-D curve, so K = 6 keyframes along it (sunrise+20 min, 09:00, 12:00,
  15:00, 18:00, sunset-20 min), with a white unit sun and up to 3 bounces. RGB transfer per texel, linear blend of the two
  nearest keyframes by solar time. (Bounce changes slowly with sun angle; 6 keys is the usual count.)
- **Night:** one RGB layer with every lamp at unit intensity and windows at their lit fraction, scaled at runtime by
  `lightsOn` (the dusk wave) and the late-night window thinning.
- **Probes for movers** (cars, people, props without UV2): a 3-D grid of SH L1 probes over the block (2 m horizontal,
  1 m vertical near the ground, coarser above 12 m) holding the same three terms. Sampled per object (trilinear on its
  centre), not per pixel.

## Bake tool

A custom CPU path tracer in TypeScript (Node, `worker_threads` on 4 cores), BVH from `three-mesh-bvh` (MIT). No Blender
(not installed; GPL). Reproducible: `node tools/gi/bake.mts --block madison --seed 1974` rebuilds every layer from the
chunk data and the exteriors/vegetation builders. Output: KTX2 (UASTC HDR where supported, RGBM8 fallback) under
`public/data/gi/`. Raw float output stays out of git.

- **Rays:** sky visibility, 256 per texel; bounce, 3 passes of texel-to-texel gather at 128 rays per pass. Afterlight's
  768 spp / 5 bounces isn't affordable on 4 cores. A joint bilateral denoise on the atlas (normal + position guided)
  makes up the difference.
- **Rough size** (to confirm with the UV2 counts): about 1 M texels on High. About 1.5e9 rays in total; at roughly 2 M
  rays/s/core that's about 3 to 4 h per full bake.

## UV2 (lightmap UVs)

- **Engine meshes** (chunk buildings, ground, kerbs): the chunk worker emits UV2. Each wall is a planar chart already, so
  it's a shelf pack, with charts padded 2 texels.
  - Texel size: facades 0.5 m, ground 0.5 m, rooftops 1 m.
- **Exteriors heroes and street props:** asks to exteriors.
  - UV2 per merged kit key, or charts I can pack.
  - Texel size: hero facades 0.25 m; props get probes only.
- **Vegetation:** asks to vegetation.
  - Lawn and walk overlays: sample the ground's lightmap by world xz. No UV2 of their own.
  - Trees: probes only.
- **Interiors:** already baked by their own tool. Only the shop fronts that face the street take the exterior bounce, by
  probe.

## Tiers and budgets

| tier | baked data | GPU (est.) | notes |
|---|---|---|---|
| Ultra / High (WebGPU desktop) | full: sky SH + 6 sun + night, 0.5 m (heroes 0.25 m) | ~32 MB | |
| Medium | sky SH + 2 sun keys + night at 1 m | ~8 MB | |
| Low (iPhone) | probes only (sky + night), or sky SH at 2 m as KTX2 | <= 2 MB | must not regress heap (600 MB gate) or frame time |

- Every tier: if the bake is missing, the current analytic lighting stays (kill switch `?gi=0`).

## Evidence for done

- **Board:** before/after, day (15:00 clear and overcast) and night (20:50, 23:00), at the same Madison Square cameras
  (prow plaza, the 23rd St well, an awning row, a doorway), held to VISUAL_BAR.
  - No flat or black faces.
  - Bounce visible under awnings, in doorways and in the subway well.
- **PERF A/B:** Low / High frame time, live heap after GC, and GPU memory.

## Plan and ETA (after the 9.4 increment lands)

1. Engine UV2 on chunk meshes, plus the asks sent to exteriors and vegetation. About 1 session.
2. Sky-SH bake, runtime plumbing, the `?gi=` switch, and a first board. This alone fixes most flat shading. About 1 to 2
   sessions.
3. Sun keyframes and the night layer, the probe grid for movers, and tier packaging (KTX2). About 2 sessions.
4. Full board and the PERF A/B. About 1 session.

## Lamp light on people, cars and posts (`?peoplelamps=0` turns it off)

Real spot lights exist only for the nearest lamps (Medium 4, High 6, Ultra 8). Everything beyond them takes the lamps from the same field as the ground. Boards with the spots switched off, so the field stands alone: `shots/gi/lamps_gl.jpg` (WebGL2) and `lamps_gpu.jpg` (WebGPU, d5ed9544c). The clothes match the spots within 2 levels of 255 and the lamp posts are lit in both.

Limit: the field is plain light from all sides of the normal. Skin and hair get none of the extra terms they have under a real spot (wrap, light through the skin, shine), so dark skin and hair stay nearly black where a spot shows them brown. It concerns only people beyond the nearest lamps. The own renderer's lamps replace this field.

## Hourly sun positions (2026-12-30)

The bake kept the sun's bounced light for six moments, three hours apart, and blended between them. Exact at those moments, wrong in between: a patch of road that is sunlit at 13:00 but not at 12:00 or 15:00 gave nothing. Ten points on and around Fifth and W 23rd, 1.6 m up, path trace against bake (average error, sign ignored):

| Time | Facing | Six positions | Hourly (15) |
|---|---|---|---|
| 13:30 | all sides | 21% | 8% |
| 13:30 | down | 109% | 47% |
| 16:30 | all sides | 12% | 5% |
| 16:30 | down | 74% | 35% |

Both times lie midway between hourly positions, so they are the worst case for them. A block's file doubles (Madison 3.3 to 6.4 MB, boot file 0.25 to 0.49 MB). In the game nothing changes: the relight worker still unpacks only the two positions round the clock, and the texture is the same size. The file says which positions it has, so old and new files work side by side.

## The eye by day, lamps between their posts, signs on the wall behind them (2026-12-30)

- **Eye by day** (`src/render/dayEye.ts`, every tier, with or without baked light): over shaded ground ahead it opens by up to one stop on top of what it does anyway, with the sun from 15 to 40 degrees; down to 0.4 at 65, under half a stop at 19:40 in June, nothing under cloud or at night. Six rays toward the sun, 4 to 45 m ahead, five times a second; it follows over about 2 seconds. `?dayeye=0` turns it off.
- **Lamps reach 34 m** instead of 20 (`LAMP_RANGE`, `?lamprange=20`). The middle of the crossing at Fifth and W 23rd got 0.00 lux; the lamps' own distribution gives 1.9. The nearest lamps are real spots, cones that end 69 degrees out; what they throw farther now stays in the field.
- **Direct light of signs** leaked onto the wall behind them. The file fades out the direction of weak light to hide ray noise, by a share of the layer's peak; right at a sign's glass that peak is huge. Now next to nothing for this layer (`calmOf`). At six points over the neon on W 23rd the wall got 71 to 337% too much, now 25 to 40%.
- **A face up close in shade** (`closeFace`, `?facestop=0` off): up to one stop more when the player's or a companion's head fills more than a sixth of the picture's height and stands in open shade by day; eased over about a second. Not for passers-by, never in cutscenes.
- **Small things on the sidewalk** (bags, cans, cartons, hydrants, mailboxes, meters, post feet) get the contact shade that people and cars have, up to 90 within 30 m, in the same draw (`?contact=movers` without them).
- `tools/gi/outliers.mts` lists cells far brighter than all their neighbors. Run it after every bake. On 2026-12-31 the four KIT blocks have none under 3 m but one weak cell of late sun on W 23rd; the few above sit right at a sign.
