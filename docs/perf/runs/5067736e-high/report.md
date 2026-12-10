# Perf run 5067736e · high · webgl2

2026-12-10T09:05:18.027Z · seed 1974 · SwiftShader (relative numbers only)

| phase | s | frames | loop CPU p50 / p95 / p99 / worst ms | CPU hitches | long tasks (n / worst ms, effective) | shader link waits (n / ms) | GC n / total / worst ms | heap MB start→end (max) | rAF interval p50 / worst ms |
|---|---|---|---|---|---|---|---|---|---|
| boot | 41.2 | 77 | 66.6 / 2880.5 / 5937.5 / **5937.5** | 6 | 23 / 5942.1 | 74 / 10486.4 | 45 / 457.5 / 42.4 | 57.23→679.93 (679.93) | 33.3 / 10599.6 |
| intro | 101.4 | 62 | 62.3 / 1236.9 / 6679.5 / **13099.8** | 9 | 52 / 13102.2 | 53 / 17257 | 154 / 835 / 52.5 | 714.04→815.39 (843.99) | 933.2 / 18365.9 |
| dialogue | 27.4 | 25 | 64.7 / 117.7 / 137.3 / **137.3** | 0 | 21 / 344.7 | 0 / 0 | 5 / 13.9 / 4.1 | 809.42→884.91 (895.98) | 1133.3 / 1566.6 |
| walk | 27.5 | 25 | 53.3 / 82.4 / 98.2 / **98.2** | 0 | 17 / 345.9 | 1 / 2.6 | 5 / 17.5 / 5.6 | 876.07→886.72 (897.69) | 1083.3 / 1966.6 |
| diner | 20.2 | 24 | 56.2 / 195.8 / 585.1 / **585.1** | 2 | 20 / 592.8 | 2 / 47.6 | 10 / 130.2 / 36.7 | 893.97→844.97 (956.88) | 833.3 / 2016.6 |
| corwin | 21.1 | 23 | 64 / 252.4 / 360 / **360** | 3 | 24 / 376.6 | 0 / 0 | 14 / 57.5 / 8 | 846.76→1088.31 (1093.44) | 866.7 / 1683.3 |
| car-enter | 85.1 | 8 | 73.5 / 67118.2 / 67118.2 / **67118.2** | 2 | 11 / 67126.4 | 88 / 64416.7 | 24 / 397.8 / 52 | 1097.38→922.45 (1097.38) | 1250 / 77147 |
| drive | 79.5 | 23 | 69.6 / 270.8 / 45835.5 / **45835.5** | 3 | 27 / 45840.6 | 51 / 43296.2 | 23 / 444.5 / 52.5 | 862.87→1021.5 (1021.5) | 1166.7 / 55131.1 |
| crowd | 27.5 | 28 | 46.8 / 76.4 / 82.2 / **82.2** | 0 | 15 / 111.7 | 0 / 0 | 5 / 29.6 / 19.3 | 1001.72→975.64 (1047.78) | 999.9 / 1366.7 |

## boot

Loop sections (mean ms/frame): render submit 537.6 · player+physics+gameplay 17.9 · sim 15.4 · atmosphere+env 2.5 · input+ui 1 · audio 0.8 · missions+companions+parked 0.7 · world streaming 0.5 · interiors 0.3 · combat bodies+fx+crowd 0.3

Worst hitches (t s into phase, rAF interval ms, loop CPU ms, top loop sections):
- t=41.3 s · 10599.6 ms · cpu 5937.5 · render submit 5902, missions+companions+parked 11.3, sim 8.6
- t=8.4 s · 2999.9 ms · cpu 2880.5 · render submit 2845.7, player+physics+gameplay 22.7, input+ui 10.5
- t=23.6 s · 3833.2 ms · cpu 1729.2 · render submit 1706.5, sim 10.6, player+physics+gameplay 8.4
- t=5.4 s · 3549.9 ms · cpu 1681.1 · render submit 1580.5, player+physics+gameplay 88.4, atmosphere+env 8.9
- t=10.6 s · 2233.3 ms · cpu 804 · render submit 658.6, player+physics+gameplay 137.9, atmosphere+env 6.9
- t=29.9 s · 999.9 ms · cpu 227.5 · render submit 211.8, sim 9.5, player+physics+gameplay 5.3

Blocking shader program links (getProgramParameter > 2 ms), by object [material]:
- 3022.7 ms ×2 Scene/world/chunk_-1_-1/Group/plugs [MeshStandardNodeMaterial]
- 1565.7 ms ×7 Scene/interiors_warmup/Mesh [MeshBasicNodeMaterial]
- 1508.2 ms ×2 Scene/world/chunk_-1_-1/Group/detail [MeshStandardNodeMaterial]
- 897.2 ms ×1 Scene/world/chunk_-2#/Group/spill [MeshBasicNodeMaterial]
- 848.4 ms ×2 Scene/streetLights/Mesh [MeshStandardNodeMaterial]
- 548.4 ms ×1 Shadow Map [ ID: 91 ]/world/chunk#_-1/Group/props [MeshStandardNodeMaterial]
- 282.9 ms ×6 Scene/parks/Mesh [MeshStandardNodeMaterial]
- 248.7 ms ×2 Scene/world/chunk_-1_-1/Group/buildings [MeshStandardNodeMaterial]
- 184.2 ms ×3 Scene/signalHeads/pedPanel [MeshBasicNodeMaterial]
- 145.4 ms ×2 Scene/world/chunk_-1_-1/Group/ground [MeshStandardNodeMaterial]

Worst main-thread task: 5942.1 ms at t=30.8 s. By src/ owner:
- 5289.3 ms r.renderObject @ src/render/vertexBuffers.ts:68
- 6.6 ms cross @ src/mission/places.ts:80
- 5.5 ms (anonymous) @ src/interiors/runtime/material.ts:32
- 4.4 ms (anonymous) @ src/main.ts:1245
- 3.3 ms vert @ src/physics/Physics.ts:36
- 2.2 ms lookAhead @ src/sim/traffic.ts:586
- 2.2 ms createGunplayFx @ src/engine/GunplayFx.ts:140
- 2.2 ms (anonymous) @ src/interiors/runtime/material.ts:37

All long tasks (> 50 ms), CPU samples by src/ owner:
- 11689.9 ms r.renderObject @ src/render/vertexBuffers.ts:68
- 99.7 ms (anonymous) @ src/physics/Physics.ts:184
- 91 ms update @ src/physics/Physics.ts:92
- 78.9 ms loadSurfaceTextures @ src/interiors/runtime/surfaceTextures.ts:52
- 63.6 ms wideOf @ src/sim/traffic.ts:475
- 44.9 ms vert @ src/physics/Physics.ts:36
- 30.7 ms compactPieces @ src/physics/Physics.ts:29
- 26.3 ms create @ src/physics/Physics.ts:55
- 26.3 ms walk @ src/sim/peds.ts:900
- 20.8 ms frame @ src/ui/LoadingSkyline.ts:81
- 17.5 ms createRenderer @ src/engine/renderer.ts:6
- 16.4 ms step @ src/sim/index.ts:241

by leaf:
- 4888.2 ms WebGL2RenderingContext.getProgramParameter @ probe.js
- 4728.1 ms getProgramParameter @ (native)
- 222.5 ms build @ node_modules/three/build/three.tsl.js:1851
- 213.7 ms removeChain @ node_modules/three/build/three.webgpu.js:13405
- 127.1 ms updateTexture @ node_modules/three/build/three.webgpu.js:33727
- 78.9 ms loadSurfaceTextures @ src/interiors/runtime/surfaceTextures.ts:52
- 75.6 ms get @ node_modules/three/build/three.webgpu.js:34710
- 73.4 ms wasm-function[96] @ 00bc1dde

Long animation frames, script time:
- 8168.6 ms update @ node_modules/three/build/three.webgpu.js:5083 [user-callback]
- 341.5 ms (anon) @ src/world/World.ts:146 [event-listener]
- 155.6 ms (anon) @ src/audio/index.ts:183 [resolve-promise]
- 148 ms (anon) @ src/main.ts:154 [resolve-promise]
- 117.6 ms (anon) @ src/interiors/runtime/Interiors.ts:82 [resolve-promise]
- 117.5 ms (anon) @ src/world/Storefronts.ts:37 [resolve-promise]

## intro

Loop sections (mean ms/frame): render submit 367.3 · traffic 36.9 · traffic: car lights 15.6 · sim 9.3 · player+physics+gameplay 8.3 · missions+companions+parked 8 · audio 7.1 · combat bodies+fx+crowd 5.3 · input+ui 0.6 · atmosphere+env 0.4

Worst hitches (t s into phase, rAF interval ms, loop CPU ms, top loop sections):
- t=22.8 s · 18365.9 ms · cpu 13099.8 · render submit 9529.5, traffic 2142.7, traffic: car lights 956.9
- t=69.5 s · 12749.5 ms · cpu 6679.5 · render submit 6627.7, combat bodies+fx+crowd 20.5, audio 12.3
- t=48.4 s · 8283.1 ms · cpu 2513.6 · render submit 2297.1, combat bodies+fx+crowd 203.1, sim 5.5
- t=4.5 s · 2249.9 ms · cpu 1236.9 · render submit 1132, sim 57.2, player+physics+gameplay 38.7
- t=90.4 s · 3616.5 ms · cpu 957 · render submit 946.7, audio 4.1, combat bodies+fx+crowd 2.5
- t=77.5 s · 2749.9 ms · cpu 263.7 · render submit 237.3, sim 12.4, audio 7.6
- t=98.9 s · 1783.2 ms · cpu 216.3 · render submit 72.2, player+physics+gameplay 59.3, missions+companions+parked 30.3
- t=52.2 s · 1200 ms · cpu 198.2 · traffic 109.9, render submit 65.7, sim 9

Blocking shader program links (getProgramParameter > 2 ms), by object [material]:
- 6307.1 ms ×2 Scene/crowd/Mesh [MeshStandardNodeMaterial]
- 2182.3 ms ×1 Scene/world/chunk_-4_-3/lod1 [MeshStandardNodeMaterial]
- 1181.5 ms ×1 Scene/Mesh [MeshBasicNodeMaterial]
- 1011.8 ms ×1 Scene/world/chunk##/Group/props [MeshStandardNodeMaterial]
- 989.3 ms ×1 Scene/combatants/character:npc.beat_cop:11475/SkinnedMesh [MeshSSSNodeMaterial]
- 734.4 ms ×1 Scene/combatants/character:npc.beat_cop:11475/hair [MeshPhysicalNodeMaterial]
- 670.4 ms ×3 Scene/parks/Mesh [MeshStandardNodeMaterial]
- 551.9 ms ×1 Scene/world/chunk##/Group/plugs [MeshStandardNodeMaterial]
- 526.6 ms ×3 Scene/vehicle-traffic/Mesh [MeshBasicNodeMaterial]
- 407 ms ×1 Scene/Mesh [NodeMaterial]

Worst main-thread task: 13102.2 ms at t=4.8 s. By src/ owner:
- 8266 ms r.renderObject @ src/render/vertexBuffers.ts:68
- 508.5 ms splitAtPlanes @ src/vehicles/gen/builder.ts:466
- 484.4 ms hash3 @ src/vehicles/gen/morphs.ts:8
- 388 ms addDamageMorphs @ src/vehicles/gen/morphs.ts:57
- 246.6 ms make @ src/vehicles/gen/builder.ts:385
- 172.1 ms splitForInstancing @ src/vehicles/traffic.ts:20
- 142.5 ms extractRegions @ src/vehicles/gen/builder.ts:371
- 127.1 ms weldNormals @ src/vehicles/gen/builder.ts:233

All long tasks (> 50 ms), CPU samples by src/ owner:
- 19570.2 ms r.renderObject @ src/render/vertexBuffers.ts:68
- 517.3 ms splitAtPlanes @ src/vehicles/gen/builder.ts:466
- 497.6 ms hash3 @ src/vehicles/gen/morphs.ts:8
- 397.8 ms addDamageMorphs @ src/vehicles/gen/morphs.ts:57
- 302.5 ms make @ src/vehicles/gen/builder.ts:385
- 194 ms evaluate @ src/characters/body/BodyModel.ts:103
- 188.5 ms taubin @ src/characters/build/garments.ts:49
- 183 ms extractRegions @ src/vehicles/gen/builder.ts:371
- 172.1 ms splitForInstancing @ src/vehicles/traffic.ts:20
- 142.5 ms computeFields @ src/characters/build/fields.ts:29
- 140.3 ms fitMh @ src/characters/build/garmentFit.ts:242
- 131.5 ms weldNormals @ src/vehicles/gen/builder.ts:233

by leaf:
- 15774.7 ms getProgramParameter @ (native)
- 909.7 ms bufferData @ (native)
- 497.6 ms hash3 @ src/vehicles/gen/morphs.ts:8
- 485.5 ms splitAtPlanes @ src/vehicles/gen/builder.ts:466
- 451.6 ms texSubImage2D @ (native)
- 274 ms build @ node_modules/three/build/three.tsl.js:1851
- 265.2 ms make @ src/vehicles/gen/builder.ts:385
- 194 ms evaluate @ src/characters/body/BodyModel.ts:103

Long animation frames, script time:
- 35699.3 ms update @ node_modules/three/build/three.webgpu.js:5083 [user-callback]
- 1922.5 ms _onMessage @ node_modules/three/examples/jsm/utils/WorkerPool.js:81 [event-listener]
- 980.3 ms onImageLoad @ node_modules/three/build/three.core.js:46178 [event-listener]
- 645.6 ms (anon) @ src/interiors/runtime/surfaceTextures.ts:41 [resolve-promise]
- 641.2 ms done @ node_modules/three/build/three.webgpu.js:22331 [user-callback]
- 592.5 ms (anon) @ src/cinematics/content.ts:11 [resolve-promise]

## dialogue

Loop sections (mean ms/frame): render submit 45.4 · audio 7.6 · sim 7.4 · player+physics+gameplay 3.4 · combat bodies+fx+crowd 2.6 · input+ui 1.5 · missions+companions+parked 0.9 · traffic 0.5 · atmosphere+env 0.3 · interiors 0.3

Worst main-thread task: 344.7 ms at t=27.4 s. By src/ owner:

All long tasks (> 50 ms), CPU samples by src/ owner:
- 651 ms r.renderObject @ src/render/vertexBuffers.ts:68
- 30.7 ms walk @ src/sim/peds.ts:900
- 24.1 ms filter @ src/audio/synth/live.ts:37
- 17.5 ms promote @ src/audio/core/voices.ts:228
- 13.2 ms step @ src/sim/index.ts:241
- 13.2 ms setAgents @ src/characters/crowd/CrowdRenderer.ts:562
- 12.1 ms stepPeds @ src/sim/peds.ts:773
- 12.1 ms worklet @ src/audio/synth/live.ts:41
- 12.1 ms (anonymous) @ src/main.ts:1524
- 11 ms draw @ src/vehicles/traffic.ts:248
- 11 ms gain @ src/audio/synth/live.ts:36
- 11 ms fixedUpdate @ src/player/PlayerController.ts:75

by leaf:
- 268.5 ms texSubImage2D @ (native)
- 52.6 ms bufferSubData @ (native)
- 30.7 ms walk @ src/sim/peds.ts:900
- 26.3 ms _renderObjectDirect @ node_modules/three/build/three.webgpu.js:26288
- 25.2 ms createBiquadFilter @ (native)
- 14.2 ms createGain @ (native)
- 13.2 ms step @ src/sim/index.ts:241
- 12.1 ms stepPeds @ src/sim/peds.ts:773

Long animation frames, script time:
- 1645 ms update @ node_modules/three/build/three.webgpu.js:5083 [user-callback]
- 123.2 ms (anon) @ src/characters/crowd/CrowdRenderer.ts:280 [event-listener]

## walk

Loop sections (mean ms/frame): render submit 26.4 · sim 9.2 · audio 7.2 · player+physics+gameplay 4 · combat bodies+fx+crowd 2.3 · input+ui 1.8 · missions+companions+parked 1.2 · traffic 0.5 · interiors 0.5 · atmosphere+env 0.4

Blocking shader program links (getProgramParameter > 2 ms), by object [material]:
- 2.6 ms ×1 Scene/groundItems/item:flower_stand.carnation/contactShadow [MeshBasicNodeMaterial]

Worst main-thread task: 345.9 ms at t=27.6 s. By src/ owner:

All long tasks (> 50 ms), CPU samples by src/ owner:
- 370.4 ms r.renderObject @ src/render/vertexBuffers.ts:68
- 27.4 ms walk @ src/sim/peds.ts:900
- 23 ms stepPeds @ src/sim/peds.ts:773
- 16.4 ms gain @ src/audio/synth/live.ts:36
- 14.2 ms promote @ src/audio/core/voices.ts:228
- 14.2 ms filter @ src/audio/synth/live.ts:37
- 13.2 ms step @ src/sim/index.ts:241
- 9.9 ms (anonymous) @ src/main.ts:1524
- 8.8 ms setAgents @ src/characters/crowd/CrowdRenderer.ts:562
- 8.8 ms dispose @ src/audio/synth/live.ts:44
- 7.7 ms lookAhead @ src/sim/traffic.ts:586
- 7.7 ms worklet @ src/audio/synth/live.ts:41

by leaf:
- 35.1 ms _renderObjectDirect @ node_modules/three/build/three.webgpu.js:26288
- 34 ms bufferSubData @ (native)
- 27.4 ms walk @ src/sim/peds.ts:900
- 23 ms stepPeds @ src/sim/peds.ts:773
- 19.7 ms createGain @ (native)
- 16.4 ms updateForRender @ node_modules/three/build/three.webgpu.js:6969
- 15.3 ms createBiquadFilter @ (native)
- 13.2 ms step @ src/sim/index.ts:241

Long animation frames, script time:
- 1153.3 ms update @ node_modules/three/build/three.webgpu.js:5083 [user-callback]

## diner

Loop sections (mean ms/frame): render submit 56 · sim 11.7 · audio 8.7 · player+physics+gameplay 7.7 · input+ui 3.5 · combat bodies+fx+crowd 2.3 · interiors 1.3 · missions+companions+parked 0.9 · world streaming 0.6 · traffic 0.5

Worst hitches (t s into phase, rAF interval ms, loop CPU ms, top loop sections):
- t=4.6 s · 2016.6 ms · cpu 585.1 · render submit 526.1, audio 27, sim 12.7
- t=9.6 s · 966.6 ms · cpu 195.8 · render submit 80.7, player+physics+gameplay 31.2, sim 27.8

Blocking shader program links (getProgramParameter > 2 ms), by object [material]:
- 43.5 ms ×1 Scene/crowd/character:ped:356804934/SkinnedMesh [MeshSSSNodeMaterial]
- 4.1 ms ×1 Shadow Map [ ID: 91 ]/crowd/character:ped:356804934/SkinnedMesh [MeshSSSNodeMaterial]

Worst main-thread task: 592.8 ms at t=2.7 s. By src/ owner:
- 281.7 ms r.renderObject @ src/render/vertexBuffers.ts:68
- 36.2 ms stepVehicles @ src/sim/traffic.ts:1039
- 8.8 ms (anonymous) @ src/interiors/runtime/Interiors.ts:649
- 5.5 ms (anonymous) @ src/interiors/runtime/material.ts:32
- 4.4 ms filter @ src/audio/synth/live.ts:37
- 3.3 ms vert @ src/physics/Physics.ts:36
- 3.3 ms compact @ src/physics/Physics.ts:103
- 2.2 ms update @ src/physics/Physics.ts:92

All long tasks (> 50 ms), CPU samples by src/ owner:
- 729.9 ms r.renderObject @ src/render/vertexBuffers.ts:68
- 148 ms packVertexBuffers @ src/characters/render/meshes.ts:52
- 80 ms strandTangents @ src/characters/render/meshes.ts:28
- 42.7 ms stepVehicles @ src/sim/traffic.ts:1039
- 37.3 ms CrowdRenderer.worker.onmessage @ src/characters/crowd/CrowdRenderer.ts:280
- 30.7 ms walk @ src/sim/peds.ts:900
- 28.5 ms filter @ src/audio/synth/live.ts:37
- 25.2 ms step @ src/sim/index.ts:241
- 20.8 ms promote @ src/audio/core/voices.ts:228
- 15.3 ms update @ src/physics/Physics.ts:92
- 14.2 ms project @ src/main.ts:990
- 14.2 ms fixedUpdate @ src/player/PlayerController.ts:75

by leaf:
- 148 ms packVertexBuffers @ src/characters/render/meshes.ts:52
- 80 ms strandTangents @ src/characters/render/meshes.ts:28
- 66.9 ms bufferSubData @ (native)
- 46 ms build @ node_modules/three/build/three.tsl.js:1851
- 42.7 ms stepVehicles @ src/sim/traffic.ts:1039
- 39.5 ms getProgramParameter @ (native)
- 37.3 ms CrowdRenderer.worker.onmessage @ src/characters/crowd/CrowdRenderer.ts:280
- 30.7 ms walk @ src/sim/peds.ts:900

Long animation frames, script time:
- 2200.5 ms update @ node_modules/three/build/three.webgpu.js:5083 [user-callback]
- 384 ms (anon) @ src/characters/crowd/CrowdRenderer.ts:280 [event-listener]
- 112.7 ms (anon) @ src/interiors/runtime/Interiors.ts:92 [event-listener]
- 10.9 ms (anon) @ src/ui/screens/Outcomes.ts:92 [user-callback]
- 6.4 ms (anon) @ src/audio/core/mixer.ts:52 [event-listener]
- 5.2 ms (anon) @ src/world/World.ts:146 [event-listener]

## corwin

Loop sections (mean ms/frame): render submit 48.8 · player+physics+gameplay 11.3 · sim 11.1 · audio 9.9 · missions+companions+parked 7.9 · combat bodies+fx+crowd 3.5 · input+ui 2.1 · interiors 1.5 · atmosphere+env 0.5 · world streaming 0.4

Worst hitches (t s into phase, rAF interval ms, loop CPU ms, top loop sections):
- t=2.3 s · 1683.3 ms · cpu 360 · render submit 156.6, sim 80.5, audio 46.5
- t=6.6 s · 1283.3 ms · cpu 252.4 · render submit 216.8, combat bodies+fx+crowd 11, player+physics+gameplay 9.1
- t=7.9 s · 1283.3 ms · cpu 245.3 · missions+companions+parked 121, render submit 59, player+physics+gameplay 21.2

Worst main-thread task: 376.6 ms at t=21.1 s. By src/ owner:

All long tasks (> 50 ms), CPU samples by src/ owner:
- 753 ms r.renderObject @ src/render/vertexBuffers.ts:68
- 93.2 ms (anonymous) @ src/physics/Physics.ts:184
- 41.6 ms evaluate @ src/characters/body/BodyModel.ts:103
- 30.7 ms filter @ src/audio/synth/live.ts:37
- 30.7 ms (anonymous) @ src/characters/heads/rocketbox.ts:384
- 26.3 ms walk @ src/sim/peds.ts:900
- 24.1 ms promote @ src/audio/core/voices.ts:228
- 23 ms update @ src/physics/Physics.ts:92
- 20.8 ms setAgents @ src/characters/crowd/CrowdRenderer.ts:562
- 18.6 ms scalpHairMesh @ src/characters/heads/scalpHair.ts:32
- 16.4 ms (anonymous) @ src/characters/heads/rocketbox.ts:349
- 14.2 ms loop @ src/audio/synth/live.ts:38

by leaf:
- 78.9 ms bufferSubData @ (native)
- 78.9 ms wasm-function[96] @ 00bc1dde
- 41.6 ms evaluate @ src/characters/body/BodyModel.ts:103
- 39.5 ms bindBuffer @ (native)
- 34 ms removeChain @ node_modules/three/build/three.webgpu.js:13405
- 32.9 ms _renderObjectDirect @ node_modules/three/build/three.webgpu.js:26288
- 30.7 ms project @ node_modules/three/build/three.webgpu.js:22111
- 30.7 ms (anonymous) @ src/characters/heads/rocketbox.ts:384

Long animation frames, script time:
- 2172.4 ms update @ node_modules/three/build/three.webgpu.js:5083 [user-callback]
- 191.6 ms (anon) @ src/characters/crowd/CrowdRenderer.ts:280 [event-listener]
- 66.2 ms (anon) @ src/world/World.ts:146 [event-listener]
- 53 ms (anon) :-1
- 24.6 ms (anon) @ src/characters/heads/rocketbox.ts:139 [resolve-promise]
- 6.8 ms (anon) @ src/interiors/runtime/Interiors.ts:92 [event-listener]

## car-enter

Loop sections (mean ms/frame): render submit 8421.2 · combat bodies+fx+crowd 34.5 · player+physics+gameplay 18.8 · audio 12.5 · sim 10.6 · missions+companions+parked 2.9 · world streaming 2.4 · interiors 2.2 · input+ui 1.3 · traffic 0.7

Worst hitches (t s into phase, rAF interval ms, loop CPU ms, top loop sections):
- t=82.0 s · 77147 ms · cpu 67118.2 · render submit 67021.1, audio 44.3, player+physics+gameplay 19.3
- t=3.3 s · 2400 ms · cpu 489.6 · combat bodies+fx+crowd 259.7, render submit 87, player+physics+gameplay 70.7

Blocking shader program links (getProgramParameter > 2 ms), by object [material]:
- 39220.7 ms ×21 Scene/vehicle:homestead/LOD/Group/Group/Mesh [MeshStandardNodeMaterial]
- 9945 ms ×8 Scene/vehicle:homestead/LOD/Group/Mesh [MeshStandardNodeMaterial]
- 7236.4 ms ×20 Shadow Map [ ID: 91 ]/vehicle:homestead/LOD/Group/Group/Mesh [MeshStandardNodeMaterial]
- 2050.8 ms ×7 Shadow Map [ ID: 91 ]/vehicle:homestead/LOD/Group/Mesh [MeshStandardNodeMaterial]
- 1848.8 ms ×4 Scene/vehicle:homestead/LOD/Group/Mesh [MeshPhysicalNodeMaterial]
- 1814.9 ms ×7 Scene/vehicle:homestead/LOD/Group/Group/Mesh [MeshPhysicalNodeMaterial]
- 1016.2 ms ×6 vehicle:homestead/Object3D/Object3D/LOD/Group/Mesh [MeshStandardNodeMaterial]
- 550.8 ms ×4 Shadow Map [ ID: 91 ]/vehicle:homestead/LOD/Group/Mesh [MeshPhysicalNodeMaterial]
- 503 ms ×7 Shadow Map [ ID: 91 ]/vehicle:homestead/LOD/Group/Group/Mesh [MeshPhysicalNodeMaterial]
- 98.8 ms ×1 Scene/vehicle:homestead/LOD/Group/Mesh [MeshBasicNodeMaterial]

Worst main-thread task: 67126.4 ms at t=5.1 s. By src/ owner:
- 63757.6 ms r.renderObject @ src/render/vertexBuffers.ts:68
- 4.4 ms (anonymous) @ src/physics/Physics.ts:184
- 4.4 ms filter @ src/audio/synth/live.ts:37
- 3.3 ms step @ src/vehicles/physics.ts:143
- 3.3 ms ShardSystem @ src/vehicles/shards.ts:30
- 3.3 ms update @ src/characters/Character.ts:631
- 3.3 ms promote @ src/audio/core/voices.ts:228
- 3.3 ms gain @ src/audio/synth/live.ts:36

All long tasks (> 50 ms), CPU samples by src/ owner:
- 63928.6 ms r.renderObject @ src/render/vertexBuffers.ts:68
- 69 ms (anonymous) @ src/physics/Physics.ts:184
- 55.9 ms make @ src/vehicles/gen/builder.ts:385
- 27.4 ms build @ src/vehicles/gen/builder.ts:183
- 27.4 ms hash3 @ src/vehicles/gen/morphs.ts:8
- 18.6 ms buildSteps @ src/characters/Character.ts:175
- 17.5 ms addDamageMorphs @ src/vehicles/gen/morphs.ts:57
- 11 ms buildHair @ src/characters/build/hair.ts:99
- 11 ms splitAtPlanes @ src/vehicles/gen/builder.ts:466
- 9.9 ms promote @ src/audio/core/voices.ts:228
- 9.9 ms Vehicle @ src/vehicles/Vehicle.ts:244
- 8.8 ms update @ src/physics/Physics.ts:92

by leaf:
- 61653.3 ms getProgramParameter @ (native)
- 370.4 ms build @ node_modules/three/build/three.tsl.js:1851
- 130.4 ms analyze @ node_modules/three/build/three.tsl.js:1729
- 85.5 ms getDataFromNode @ node_modules/three/build/three.webgpu.js:14596
- 78.9 ms removeChain @ node_modules/three/build/three.webgpu.js:13405
- 76.7 ms getHash @ node_modules/three/build/three.tsl.js:1488
- 68 ms _getChildren @ node_modules/three/build/three.tsl.js:1356
- 57 ms wasm-function[96] @ 00bc1dde

Long animation frames, script time:
- 68001.8 ms update @ node_modules/three/build/three.webgpu.js:5083 [user-callback]
- 34.3 ms (anon) @ src/characters/crowd/CrowdRenderer.ts:280 [event-listener]

## drive

Loop sections (mean ms/frame): render submit 2043.1 · player+physics+gameplay 12.5 · sim 11.1 · audio 9.5 · combat bodies+fx+crowd 2.8 · missions+companions+parked 1.8 · interiors 1.7 · input+ui 0.8 · traffic 0.7 · atmosphere+env 0.4

Worst hitches (t s into phase, rAF interval ms, loop CPU ms, top loop sections):
- t=57.3 s · 55131.1 ms · cpu 45835.5 · render submit 45801.5, player+physics+gameplay 17.3, audio 6.4
- t=1.2 s · 1233.3 ms · cpu 270.8 · sim 89.1, audio 55.9, render submit 54.6
- t=67.4 s · 1699.9 ms · cpu 219 · render submit 187.4, audio 9.6, sim 9.5

Blocking shader program links (getProgramParameter > 2 ms), by object [material]:
- 27566 ms ×15 Scene/vehicle:homestead/LOD/Group/Group/Mesh [MeshStandardNodeMaterial]
- 9465.4 ms ×7 Scene/vehicle:homestead/LOD/Group/Mesh [MeshStandardNodeMaterial]
- 4193 ms ×13 Shadow Map [ ID: 91 ]/vehicle:homestead/LOD/Group/Group/Mesh [MeshStandardNodeMaterial]
- 1108 ms ×5 Scene/vehicle:homestead/LOD/Group/Group/Mesh [MeshPhysicalNodeMaterial]
- 699.2 ms ×3 Scene/vehicle:homestead/LOD/Group/Mesh [MeshPhysicalNodeMaterial]
- 168.2 ms ×4 Shadow Map [ ID: 91 ]/vehicle:homestead/LOD/Group/Group/Mesh [MeshPhysicalNodeMaterial]
- 74.8 ms ×2 vehicle:homestead/Object3D/Object3D/LOD/Group/Mesh [MeshStandardNodeMaterial]
- 21.6 ms ×2 Shadow Map [ ID: 91 ]/vehicle:homestead/LOD/Group/Mesh [MeshStandardNodeMaterial]

Worst main-thread task: 45840.6 ms at t=2.3 s. By src/ owner:
- 43442.2 ms r.renderObject @ src/render/vertexBuffers.ts:68
- 6.6 ms step @ src/vehicles/physics.ts:143
- 4.4 ms (anonymous) @ src/physics/Physics.ts:184
- 2.2 ms update @ src/physics/Physics.ts:92
- 2.2 ms (no src/ frame) getNodeType @ node_modules/three/build/three.tsl.js:1567
- 1.1 ms update @ src/ui/hud/GameHud.ts:189
- 1.1 ms (anonymous) @ src/vehicles/physics.ts:246
- 1.1 ms setHero @ src/vehicles/Vehicle.ts:1546

All long tasks (> 50 ms), CPU samples by src/ owner:
- 44249.9 ms r.renderObject @ src/render/vertexBuffers.ts:68
- 62.5 ms unpackGeometry @ src/vehicles/geoTransfer.ts:31
- 47.1 ms cavitySteps @ src/vehicles/gen/cavity.ts:32
- 42.7 ms (anonymous) @ src/physics/Physics.ts:184
- 37.3 ms walk @ src/sim/peds.ts:900
- 36.2 ms filter @ src/audio/synth/live.ts:37
- 27.4 ms update @ src/physics/Physics.ts:92
- 20.8 ms vert @ src/physics/Physics.ts:36
- 17.5 ms setAgents @ src/characters/crowd/CrowdRenderer.ts:562
- 15.3 ms step @ src/vehicles/physics.ts:143
- 15.3 ms step @ src/sim/index.ts:241
- 11 ms promote @ src/audio/core/voices.ts:228

by leaf:
- 41568 ms getProgramParameter @ (native)
- 390.2 ms build @ node_modules/three/build/three.tsl.js:1851
- 107.4 ms bufferSubData @ (native)
- 95.4 ms getDataFromNode @ node_modules/three/build/three.webgpu.js:14596
- 82.2 ms analyze @ node_modules/three/build/three.tsl.js:1729
- 81.1 ms _getChildren @ node_modules/three/build/three.tsl.js:1356
- 47.1 ms build @ node_modules/three/build/three.tsl.js:3962
- 44.9 ms cavitySteps @ src/vehicles/gen/cavity.ts:32

Long animation frames, script time:
- 48063.4 ms update @ node_modules/three/build/three.webgpu.js:5083 [user-callback]
- 162.8 ms pump @ src/vehicles/gen/cavity.ts:156 [user-callback]
- 81.1 ms (anon) @ src/vehicles/assets.ts:121 [event-listener]
- 67.2 ms (anon) @ src/interiors/runtime/Interiors.ts:92 [event-listener]
- 14.9 ms (anon) @ src/characters/crowd/CrowdRenderer.ts:280 [event-listener]
- 11.8 ms (anon) @ src/audio/assets/bank.ts:40 [resolve-promise]

## crowd

Loop sections (mean ms/frame): render submit 30.1 · sim 4.7 · player+physics+gameplay 4.6 · audio 4.1 · input+ui 2.4 · missions+companions+parked 1.2 · combat bodies+fx+crowd 1 · interiors 0.6 · traffic 0.3 · atmosphere+env 0.2

Worst main-thread task: 111.7 ms at t=26.4 s. By src/ owner:

All long tasks (> 50 ms), CPU samples by src/ owner:
- 382.5 ms r.renderObject @ src/render/vertexBuffers.ts:68
- 16.4 ms walk @ src/sim/peds.ts:900
- 14.2 ms update @ src/physics/Physics.ts:92
- 12.1 ms filter @ src/audio/synth/live.ts:37
- 8.8 ms step @ src/vehicles/physics.ts:143
- 7.7 ms setAgents @ src/characters/crowd/CrowdRenderer.ts:562
- 7.7 ms promote @ src/audio/core/voices.ts:228
- 7.7 ms (anonymous) @ src/physics/Physics.ts:184
- 5.5 ms (anonymous) @ src/interiors/runtime/Interiors.ts:649
- 4.4 ms update @ src/interiors/runtime/Interiors.ts:124
- 4.4 ms (anonymous) @ src/vehicles/traffic.ts:282
- 4.4 ms dispose @ src/audio/synth/live.ts:44

by leaf:
- 54.8 ms bufferSubData @ (native)
- 36.2 ms _renderObjectDirect @ node_modules/three/build/three.webgpu.js:26288
- 17.5 ms updateNode @ node_modules/three/build/three.webgpu.js:16571
- 17.5 ms _update @ node_modules/three/build/three.webgpu.js:8906
- 17.5 ms get value @ node_modules/three/build/three.webgpu.js:11364
- 16.4 ms walk @ src/sim/peds.ts:900
- 12.1 ms bindVertexArray @ (native)
- 12.1 ms createBiquadFilter @ (native)

Long animation frames, script time:
- 921.8 ms update @ node_modules/three/build/three.webgpu.js:5083 [user-callback]
- 26.2 ms pump @ src/vehicles/gen/cavity.ts:156 [user-callback]

