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
- 24 are blur passes: the bloom pyramid's 12 passes, twice a frame (first written here as 22, a miscount). One set is bloom, the other halation: src/render/PostFX.ts:147-148 runs the same three.js bloom node on the same input twice, with radius 0.45 and 0.08 and threshold 1.2 and 1.0.
- the rest: scene, shadow map, output, plus vehicle shadow layers and head textures made while loading
- One shared pyramid for both effects would save 12. What these cost on the main thread is not measured.

**Ultra, 640x360, standing, 90 s (about 8 frames):** GPU process 3.03 -> 3.05 GB, buffers 195 -> 202 MB, textures 708 MB, no errors, no refused pipelines.

**Pictures at 14:00, start view, 640x360:** img/webgpu-6037f1df-high-14h.png and img/webgpu-6037f1df-ultra-14h.png. Building and tree shade falls across the street in both. The near people stand in or at the edge of that shade, so these do not show whether people cast shadows. The man with his arms straight out in both is most likely the player character, left at the spawn while the free camera is used (street crowd, 12-23: same clothes, same spot, in every free-camera shot on both backends; not seen in on-foot shots). Not a pedestrian and not a WebGPU fault.

## Clothing fix from characters (12-23)
`claude/characters-74-varyings` @ bfb69c3d8, one commit on f4bbefd1: garmentMaterial goes from 16 to 14 inputs plus front_facing. Owner's figures, not re-measured: failed pipelines 4 -> 0 on WebGPU High with the default device limit, the highest of 123 fragment layouts is 14, pixel-identical on WebGL2 in two test shots. The opening cutscene was not run. `tools/characters/varyings.ts` (on characters' main) fails above 15.
- PERF check on the next 9.4 head, if it includes this: 0 failed pipelines and 0 validation errors on WebGPU, title through play, **without** `--wgpu-limits`.

## Textures on a desktop card: BC only (6037f1df, 12-23)
ETC2 and ASTC hidden from the game (`wgpumem.ts --bc-only`), WebGPU, start view, one run each on High and Ultra. BC support stays on, as on nearly every desktop card.
- **No compressed texture falls back to plain pixels.** All 96 come out as BC7. None use BC5 or BC1.
- **They take 281 MB, against 217 MB with ETC2 and ASTC.** The 28 opaque colour textures double, 65 -> 129 MB: BC7 is 1 byte a pixel, ETC2 RGB half a byte. `gpuBytes` in src/render/textureTiers.ts assumes half a byte for them, so it reads low on desktop.
- **No texture ships as ASTC or ETC2 only.** All 847 .ktx2 files in the build are universal (381 ETC1S, 466 UASTC), with sides that are multiples of 4.
- BC1 would give the 65 MB back. three never picks it on WebGPU: the loader asks for `texture-compression-s3tc`, which is not a WebGPU feature name, and prefers BC7 anyway.
- WebGL2 was not run this way. The loader has the same order there, so BC7 is expected where the card offers BPTC.

**What is not compressed is what the game draws or bakes itself, or loads from other formats: 142 MB on High and 135 MB on Ultra, without shadow maps and screen targets.** It does not come from missing ETC2 and ASTC: the plain formats totalled about the same with them on (the difference is how many heads were near). Largest on High, MB: the crowd's animation atlas 34.5 (half float, 39 on Ultra), two unnamed 2048x1536 textures 32, character heads 22, characters:skins_hi 13.5, interiors.goodsAtlas 9.1, storefronts:lettering 8, streetSigns:names 5.5, an unnamed 512x1664 4.3, sky 4. Shadow maps are separate: 60 MB on High, 320 MB on Ultra (4 cascades at 4096).

## Lamp light on WebGPU: no difference (6037f1df, 12-23)
The street lamp's pool of light that WebGPU seemed to lack was timing. At 20:00 the lamps are still coming on one by one, and the first WebGL2 picture lacked it too. At 22:00, with every lamp on, the pools, lamp glare and lit windows match on both backends in two views (two pictures each). img/webgl2-over-webgpu-6037f1df-22h-13h.png: WebGL2 above, WebGPU below.
- **Still open: at 13:00, WebGL2 shows strips of sunlight inside the building shadow on the left, and WebGPU does not**, on the same build, in all pictures of both. WebGPU had drawn 48-84 frames by then, WebGL2 230-339, so something may simply not have finished. It is not known which one is right: even strips can also be light leaking through a building. Being checked with more frames (noon-webgpu, noon-webgl).

**Closed: WebGPU is right, WebGL2 leaks light through the Flatiron (6037f1df).** From three points in and beside the strips, looking straight at the sun, the building stands in front of it on both backends: there is no gap for sunlight to come through. The strips stay on WebGL2 after 375 frames and never appear on WebGPU after 131, 5 minutes a picture. img/noon-strips-webgl2-over-webgpu.png: the street, then the view from a strip to the sun; WebGL2 above, WebGPU below. Cause not known. **9.3.4 (ea523d31) does not have it** at the same view, hour and backend: solid shadow, one run (noon-934-webgl). Same after 3 minutes a picture (noon-934-long), so the scene had finished loading. **83fe5015, f4bbefd1 and 6037f1df all have it, so it is new in the 9.4 line and came in between 9.3.4 and 83fe5015.** The Flatiron's shadow outline changes at the same step. img/noon-leak-934-83fe-f4bb-6037.png, left to right.

**Every pass of a High frame by name (noon runs, 12 frames, 320x180, same list on both backends): 28.** 24 bloom and halation blur passes, 1 shadow map (2048, one cascade a frame on average), the scene (4x MSAA), one unnamed full-screen pass, and the output to the canvas. **Baked lighting's 55 and 31 are the same frames counted twice over** (af370214, `look=hdr&gi=1`, WebGL2, 12-24): by name there are 28 passes with `daylook=0` and 16 with `daylook=1`, which skips halation. 55 = 2 x 28 - 1 and 31 = 2 x 16 - 1, so their counter most likely counts framebuffer switches, two a pass. The HDR look itself adds no pass. With halation skipped, sharing one blur has nothing left to save.

**Most likely source: the detailed Flatiron (`ExteriorHeroes`), new in 9.4.** 9.3.4 has no detailed hero buildings; its Flatiron is a plain closed shape. Seen from a strip toward the sun, the new one shows thin bright slits beside its windows (img/flatiron-toward-sun-934-6037.png, 9.3.4 left), so sky is visible through the model. That fits engine's window-glass idea. Two switch tests are queued to confirm: `heroes=0` (noon-noheroes) and `shadowcolor=1`, three's own shadow programs (noon-shadowcolor). Why WebGPU shows no strips is not known.
