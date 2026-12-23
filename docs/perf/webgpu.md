# WebGPU: the desktop default, first checked 12-23

The game asks for WebGPU first (`src/engine/renderer.ts`). Every PERF gate and oversight's New Game test had used `?webgl=1`.

## Running it in this container
- `run.ts --webgpu`, or `wgpuCheck.cjs` for a quick title-screen check. Chromium on SwiftShader.
- **The device loss 2 s into loading is the container, not the game.** Chromium cannot create the canvas surface here (`SharedImageBackingFactory ... WebgpuSwapChainTexture: could not create backing`) and drops the WebGPU instance. `wgpuProbe.js` hands the game a plain texture instead. Everything renders; nothing is shown on the page. With that, no build lost the device in the title checks below.
- So this setup cannot say anything about real canvas presentation or GPU speed.

## Bug: character clothing fails to build
Title screen only, about 95-110 s per run, one run each.

| build | tier | failed async pipelines | validation errors |
|---|---|---|---|
| live 3a883d02 | High | 2 | 14 |
| live 3a883d02 | Medium | 2 | 10 |
| 9.3.4 (ea523d31) | High | 3 | 0 |
| 9.4 (83fe5015) | High | 6 | 0 |

- **Error:** `Total fragment input variables count (17 = 16 (user-defined) + 1 (front_facing) exceeds the maximum (16)`.
- **Material:** `garmentMaterial` in `src/characters/build/rbGarment.ts` (MeshPhysicalNodeMaterial, two-sided garment kits). Its shader reads gcol, gpat, gfab, gcrease, gaxis and gslot on top of the usual inputs.
- **Why 16:** the game requests no limits, so the device gets the WebGPU default of 16 whatever the graphics card offers. The adapter here offers 28.
- **Effect:** where the pipeline is built asynchronously, three marks it failed and that clothing is not drawn. On the live build some are also built synchronously: the invalid pipeline then makes WebGPU reject the whole command buffer for that render context ("Invalid CommandBuffer from CommandEncoder renderContext_2"), so everything in that pass is lost for that frame. How often that happens in play is not measured.
- **Fix tested:** requesting `maxInterStageShaderVariables` at the adapter's own limit, injected from outside the game, gave 0 failures on 9.3.4 and on 83fe5015. Not tested on the live build. In the game: pass `requiredLimits` to `WebGPURenderer`, capped at what the adapter reports, since the request fails if it asks for more.
- An adapter that offers only 16 would still fail, so the garment shader should also lose at least one input.
- **Not known:** whether every desktop browser counts `front_facing` toward the limit. The Chromium used here does.
