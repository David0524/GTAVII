# Spike: render bundles and `static` for the city

Asked for by oversight, 12-23. **Not for 9.4.** **The first trial's timings are not valid; see the second trial.** Full runs on both backends are queued.

## What three r187 does (read in node_modules/three/src, 12-23)
1. **WebGL2: no effect.** `StandardDrawingPipeline.project` uses bundles only if the backend has `beginBundle`. Only WebGPUBackend has it; on WebGL2 a BundleGroup is a plain group.
2. **A bundle is re-recorded when** its `version` changes (`needsUpdate`), the drawing pipeline changes, a buffer it uses was disposed, or a pipeline was not ready when it was recorded. Hiding or adding a child does not trigger it: the old recording keeps drawing.
3. **No culling inside.** `isCulled` returns false inside a bundle, so everything in a bundle draws every frame it is shown. We must cull whole bundles ourselves with `group.visible`.
4. **One recording per camera and render context,** so each shadow cascade and the Ultra pre-pass would hold its own.
5. **Replay still walks every object.** `_renderBundle` calls `needsRefresh` on each recorded object. Bundles remove sorting, culling and draw encoding, not that check.
6. **The catch.** `NodeMaterialObserver.needsRefresh` returns a full refresh before it looks at `static` or the bundle when any of these holds:
   - the material has any node property (`colorNode`, `normalNode`, ...), as the exteriors, facade, ground, vegetation and vehicle materials do;
   - the pass writes velocity, as Ultra's TRAA pass does, for every object;
   - an AO, shadow or GI function is set on the node context when the material is built. Ultra's AO uses `builtinAOContext`; whether it takes this path is to be checked.
   For those objects, bundles and `static` save none of the uniform and node work.

**What it means.** On High, uniforms/nodes are about 10 of the 22 ms per frame spent in three's draw loop, and they grew the most in 9.4 (+5.5 ms). Out of the box, bundles can only help with the rest, and only on WebGPU. Merging objects cuts both parts on both backends.

## WebGPU in this container
It works in Chromium on SwiftShader with `--enable-unsafe-webgpu --enable-features=Vulkan --use-webgpu-adapter=swiftshader --use-vulkan=swiftshader`: adapter, device and an empty render bundle all succeed. The game itself has not been tried on it. Without the flags there is no adapter.

**Gap this exposes:** the game picks WebGPU first (`src/engine/renderer.ts`), so most desktop players run it, but every PERF gate so far ran WebGL2 (`?webgl=1`). Desktop CPU figures need a WebGPU run too.

## Plan
1. Boot the game on WebGPU here. If it runs, take a High baseline of main-loop CPU next to the WebGL2 one.
2. Upper bound first: in the walk about 348 main and 182 shadow draws of 895 belong to static groups (83fe5015, warmer off, one run). Measure those draws with `static = true`, then in bundles per chunk with our own culling, same view, interleaved off/on.
3. Third variant, a local patch of three: let `static` objects take the shared refresh when their nodes hold no per-object uniforms. Check first which of our materials do.
4. `matrixAutoUpdate = false` separately: matrices are about 2.4 ms per frame on High.
5. Ultra last, since its velocity pass forces full refreshes.
6. Read about, not build: compute culling with `setIndirect`, and three-virtual-geometry.

## First trial, TIMINGS NOT VALID, f4bbefd1 High, WebGPU, 12-23 (spike-smoke: ONE round of 20 frames, 640x360, sim off, one view up 5th Ave at 20:00)
**Do not use these times.** The page was not waiting for the software GPU yet, so a backlog of drawing was most likely still taking the processor while the main thread was timed. The same view costs 9.6 ms in the second trial, not 36. Only the refresh and write counts stand.

`tools/perf/bundlespike.ts`, unmodified build, switched at run time, GPU work dropped so only main-thread time is counted. 1041 static city meshes in 147 groups. **Not a result yet:** one round, and no pictures (the picture step hung and hit the 80-minute limit), so nothing here shows that a variant still draws correctly.

| variant | loop CPU ms | refresh none / shared / full per frame | writeBuffer per frame |
|---|---|---|---|
| base | 36.1 | 7 / 4 / 480 | 256 |
| city hidden (the most any of this could save) | 2.8 | 1 / 0 / 95 | 50 |
| `static` alone | 48.8 | 7 / 4 / 473 | 255 |
| `static` + patched refresh check | **6.7** | 300 / 83 / 94 | 102 |
| bundles alone | 72.1 | 10 / 4 / 711 | 339 |
| bundles + patch | 6.0 | 542 / 89 / 102 | 115 |
| bundles + patch + fixed matrices | 5.3 | 549 / 89 / 102 | 116 |
| fixed matrices alone | 79.0 | 7 / 4 / 480 | 257 |

- The reading holds: `static` and bundles alone leave the full refreshes in place and save nothing. Fixed matrices and bundles alone coming out slower than base is not explained; with one round it may be noise or recompiling.
- Nearly all of the city's cost in this view is the full refresh of every object. Skipping it saves about 29 of 36 ms, and bundles add little on top. The patch does not need bundles, so it could work on WebGL2 too (to be measured).
- The risk is stale values. The skipped nodes include per-object shadow and light values (`_cascades`, `camera.near`, shadow bias and map size, light colour), so shadows and lamps may be wrong when the camera or the hour changes. The pictures from a second pose and a second hour are there to show that.
- The tool now takes the pictures first, with a time limit on each step. Queued as spike-smoke2.

## Second trial, f4bbefd1 High, WebGPU, 12-23 (spike-smoke2: same setup, page waits for the GPU; still ONE round of 20 frames)

| variant | loop CPU ms | refresh none / shared / full per frame | writeBuffer per frame | pictures |
|---|---|---|---|---|
| base | 9.6 | 7 / 4 / 448 | 246 | |
| city hidden (the most any of this could save) | 3.6 | 1 / 0 / 94 | 52 | |
| `static` alone | 9.9 | 7 / 4 / 450 | 249 | same as base |
| `static` + patched refresh check | 8.2 | 277 / 83 / 93 | 104 | same as base |
| bundles alone | 10.7 | 10 / 4 / 716 | 325 | **shop glass wrong** |
| bundles + patch | 5.9 | 549 / 89 / 101 | 118 | **shop glass wrong** |
| bundles + patch + fixed matrices | 5.3 | 543 / 89 / 100 | 117 | not looked at closely |
| fixed matrices alone | 10.4 | 7 / 4 / 448 | 246 | same as base |

- **The saving is much smaller than the first trial suggested:** the patch alone saves 1.4 of 9.6 ms here, and with bundles 3.7. The most possible is 6.0. With one round, differences of about 1 ms may be noise.
- **Bundles save more than the patch alone in this trial** (the first suggested they add little), but they lose the glass and reflections on several shop windows (img/spike-bundles-shopfronts.png). Most likely transparent parts are drawn in the wrong order. See-through objects would have to stay out of the bundles.
- **The patch alone shows no visible fault** in three views (north 20:00, south 20:00, north 13:00), and shadows follow the hour. Two unmodified pictures already differ by 5-8 levels on average because the sky's brightness changes, so small faults could be hidden. Movement, streaming and rain are not tested.
- **The gate's CPU figures are inflated by the software GPU.** This view costs 9.6 ms with drawing dropped and the sim off, against 34-52 ms per frame in play on WebGL2. How much of the gap is the sim and the crowd, and how much is SwiftShader taking the processor, is not separated.
