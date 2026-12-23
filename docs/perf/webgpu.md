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

## First play run on WebGPU: 9.3.4, High (12-23)
Local 9.3.4 (ea523d31), New Game, dialogue, walk, then 5 minutes of play. SwiftShader, one run.
- **Reaches play and stays alive.** No device loss, no validation errors. 4 failed clothing pipelines, all before play.
- **Main-loop CPU is far higher than on WebGL2:** 498 ms per frame at play start, 794 ms six minutes later. WebGL2 on the same build: about 40 ms. Cause unknown. It may be the main thread waiting on SwiftShader's slow GPU process, so it is not yet evidence about real desktops. A profiled run is queued.
- **It climbs while draws fall** (607 -> 442 per frame).
- **GPU process memory climbs:** 7.0 -> 8.9 GB in 4 minutes, about 460 MB a minute, with the game's geometries (about 830) and textures (about 155) flat and the page process swinging without a trend. WebGL2 High uses about 2.0 GB there. Cause unknown; `wgpuProbe.js` now samples buffers, textures, bind groups and uploads every 10 s.
- Measured by oversight, New Game on WebGPU High: the live build's scene pass was rejected at least 151 times by the opening; 9.3.5 rejected none, with the clothing missing; 9.3.5 plus the adapter limit ran with 0 errors into play.

## The memory climb: unfinished GPU work piling up here (12-23)
**The CPU and frame times above are not valid.** Those runs let the page run far ahead of SwiftShader.

The stand-in canvas never presents, so nothing makes the page wait. Control: a plain three.js scene (`wgpuControl.ts`: 600 moving meshes with their own node materials, a shadow map, 24 small passes; no game code), 90 s per step in one page, `wgpumem.ts --control`, one run:

| step | GPU process MB | slope MB/min | submits unfinished | oldest unfinished work |
|---|---|---|---|---|
| free-running | 423 -> 738 | +197 | 10,800 -> 21,519 | 8 -> 66 s |
| each frame waits for the GPU | 745 -> 370 | falling | 20,385 -> 216 | none left |
| free-running again | 457 -> 768 | +204 | 7,776 -> 21,006 | 4 -> 64 s |

- Buffers, textures and their sizes did not change in any step. The free-running slope fell within each step (about 75 MB per 10 s at first, about 20 at the end).
- It also explains read-backs that never return (engine's, and the bundle spike's first pictures): `mapAsync` waits for the queue.
- `wgpuProbe.js` now holds each frame until the GPU has finished all but the last one, so every `--webgpu` run waits. `W.wait = false` runs free.

**The game itself: no leak found (6037f1df, 320x180, camera moving up and down 200 m of 5th Ave at 3 m/s, wait on, one run each).**

| tier | time | frames drawn | GPU process MB | game's own buffers MB | textures MB (estimated) | submits unfinished |
|---|---|---|---|---|---|---|
| Low | 602 s | 245 | 530 -> 637 | 52 -> 144 | 54 -> 54 | 6 -> 6 |
| High | 1200 s | about 110 | 2180 -> 2250 | 135 -> 206 | 415 -> 422 | 57 -> 57 |

- The GPU process grew by about as much as the game's own buffers (Low +107 against +92 MB, High +70 against +71). The buffers slow down as the street fills in; whether they settle was not reached here.
- No device loss, no errors, no refused pipelines, frame state all 0. High at 960x540 drew only about 5 frames per 2 minutes, which is why the canvas is tiny.
- Read-back works with the wait on: 2 s on Low, 20 s on High.
- **High holds 2.1-2.2 GB in the GPU process, and about 0.9 GB of that is probably this container's.** By my count buffers are 0.14 GB and textures 0.42 GB; the plain control scene needs about 0.34 GB. Of the textures, 217 MB are compressed (ETC2, ASTC). Kept as plain pixels they would take 1,123 MB, 906 MB more. That SwiftShader unpacks them is a likely reading, not proven. It would leave about 0.3 GB unexplained. A real card that supports these formats keeps them compressed; what the browser does where a card lacks them was not looked at.

**What the 29 submits per frame are (6037f1df High, 5 frames, three submits once per render call):**
- 22 are blur passes: the bloom pyramid's 11 passes, twice a frame. One set is bloom, the other halation: src/render/PostFX.ts:147-148 runs the same three.js bloom node on the same input twice, with radius 0.45 and 0.08 and threshold 1.2 and 1.0.
- the rest: scene, shadow map, output, plus vehicle shadow layers and head textures made while loading
- One shared pyramid for both effects would save 11. What these cost on the main thread is not measured.

**Ultra, 640x360, standing, 90 s (about 8 frames):** GPU process 3.03 -> 3.05 GB, buffers 195 -> 202 MB, textures 708 MB, no errors, no refused pipelines.

**Pictures at 14:00, start view, 640x360:** img/webgpu-6037f1df-high-14h.png and img/webgpu-6037f1df-ultra-14h.png. Building and tree shade falls across the street in both. The near people stand in or at the edge of that shade, so these do not show whether people cast shadows. The man with his arms straight out in both is most likely the player character, left at the spawn while the free camera is used (street crowd, 12-23: same clothes, same spot, in every free-camera shot on both backends; not seen in on-foot shots). Not a pedestrian and not a WebGPU fault.

## Clothing fix from characters (12-23)
`claude/characters-74-varyings` @ bfb69c3d8, one commit on f4bbefd1: garmentMaterial goes from 16 to 14 inputs plus front_facing. Owner's figures, not re-measured: failed pipelines 4 -> 0 on WebGPU High with the default device limit, the highest of 123 fragment layouts is 14, pixel-identical on WebGL2 in two test shots. The opening cutscene was not run. `tools/characters/varyings.ts` (on characters' main) fails above 15.
- PERF check on the next 9.4 head, if it includes this: 0 failed pipelines and 0 validation errors on WebGPU, title through play, **without** `--wgpu-limits`.
