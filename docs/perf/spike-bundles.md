# Spike: render bundles and `static` for the city

Asked for by oversight, 12-23. **Order: after the next 9.4 head passes High and Medium. Not for 9.4.** Only the reading below is done; nothing has been measured yet.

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
