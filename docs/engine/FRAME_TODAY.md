# How a frame is built today, and where a new renderer can take over

For the chat "GTAVII own engine", from the engine chat, December 25, 2026. Line numbers are on claude/integration-74 at d4fec54a6; its `src/render` is ahead of mine.

## One frame, in order (`src/main.ts`, `renderer.setAnimationLoop`, lines 2,150 to 2,640)

1. **Clock and size.** Real time `dt`; world time `wdt` = dt x gameplay's slow motion. A wished canvas size is set here and nowhere else (my branch, 1f28867a0).
2. **Input, UI, physics.** Rapier in fixed steps; player and driven car follow, drawn between two steps (`physics.alpha`).
3. **Simulation.** `sim.update`: cars, people, vendors, signals. Pure data, no three.js. Then gameplay, missions, audio.
4. **What is drawn is told about it.** Traffic, crowd, props and carts write instance matrices; `world.update` brings tiles in and out; `Atmosphere` sets sun, sky and fog; `BakedLight.update` moves its window; lamps, wetness, steam.
5. **Camera.** `ThirdPersonCamera`, a cutscene or a free camera writes one `PerspectiveCamera`.
6. **Draw.** `builds.frame(ms, () => frameState.draw(() => links.run(draw)))`, and `draw` is `postfx.render()`.

## What step 6 draws

| Order | Pass | Tiers | Where |
|---|---|---|---|
| 1 | Sun shadows: 2 to 4 cascades, the far ones kept for 30 to 90 frames | Medium 2 x 1024, High 3 x 2048, Ultra 4 x 4096 | `render/CachedCSM.ts` |
| 2 | Normals and depth, then ambient occlusion at half size | Ultra | `render/PostFX.ts` |
| 3 | The scene, HDR; Ultra writes velocity as a second target | all | three's `pass()` |
| 4 | Temporal antialiasing (Ultra), wet reflections (High, Ultra), steam, hot air | as noted | `PostFX.ts`, `WetReflections.ts`, `Steam.ts` |
| 5 | Glow, tone curve, color, FXAA | by tier | `PostFX.ts`, `look.ts` |

There is no light pass: every world material sums the lamps itself (the nearest four per pixel, `lampLight.ts`) and reads the baked light itself.

## Five layers over three, all of which a new renderer makes unnecessary

They wrap three's private methods, in this order. Each cures a stall or a hole: three builds and links a shader on the first draw, on the main thread.

- `shaderOutputs.ts`: no shader is built outside its pass (Ultra went black near shops).
- `buildBudget.ts`: shader builds per frame are limited, people and houses appear whole or not at all.
- `asyncLinks.ts`: programs link in the background, nearest first.
- `keepShaders.ts` (`__T74.kept`): keeps built shaders of things that left.
- `frameState.ts`: puts render target and MRT back if a pass threw.

**So the first aim of our own renderer: a fixed, small list of pipelines, all made behind the loading card.** Then these five, the warm-up passes and the near-street wait can go.

## Where to take over, easiest first

1. **After the scene pass** (rows 4 and 5). Input: HDR color, depth, velocity. Output: the picture. No world code is touched.
2. **Sun shadows** (row 1). Input: the casters and the camera. Output: depth maps and matrices, which every material reads through three's shadow node; that node is the seam to replace.
3. **Houses.** `world/meshBuilder.ts` makes plain arrays in a worker (`ChunkMeshes`: position, normal, `facade` = x, y, z, w per vertex, index), without three. The look lives in `render/FacadeMaterial.ts`, computed in the shader: brick, windows, dirt, night windows. `facade.y` packs condition + 8 x wall kind + 128 x stone floors (`shared/wallKinds.ts`).
4. **Exteriors' fronts, props, glass.** Plain arrays too, merged per material in a worker (`world/ExteriorHeroes.ts`).
5. **People, cars, interiors.** Last: they build three materials of their own, and their owners know them.

Points 3 to 5 hang on one thing: light. Whoever draws houses must have sun, shadow, lamps, baked light, fog and wetness exactly as the old materials do as long as both stand in one picture. I would start with 1, then a light and shadow library both sides use, then 3.

## What stays with me, and what I promise

- World, map, streaming, physics, saves, the camera, the frame's order.
- Tiles stay plain arrays in meters, x east, y up, z south, one tile 200 m, made without three.
- One call to draw: if you give me `draw(camera, scene lists)`, I put it behind a switch in `main.ts`, so old and new can be compared from one camera.
- Test tools that stay useful: `__T74.setCamera(x, y, z, yaw, pitch)`, `whenIdle()`, `drawnFrames`; `tools/integration/six.ts` for pictures on WebGPU.

## Traps we paid for

- Setting a canvas's size empties it. A full-screen pass whose program isn't ready is skipped silently: empty picture.
- WebGPU refuses a wrong pipeline without throwing. Count errors (`tools/perf/wgpuProbe.js`).
- WebGPU can't copy a 4-sample depth buffer into a single-sample one.
- A program counted as "linked" too early opens the loading card on a half-drawn street. Count pictures as well as seconds.
- Software rendering here says whether a picture is right, not how fast it is on a real card.
