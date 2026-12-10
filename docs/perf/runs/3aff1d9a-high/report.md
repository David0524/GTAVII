# Perf run 3aff1d9a · high · webgl2

2026-12-10T05:34:42.271Z · seed 1974 · SwiftShader (relative numbers only)

| phase | s | frames | loop CPU p50 / p95 / p99 / worst ms | CPU hitches | long tasks (n / worst ms, effective) | shader link waits (n / ms) | GC n / total / worst ms | heap MB start→end (max) | rAF interval p50 / worst ms |
|---|---|---|---|---|---|---|---|---|---|
| boot | 26.3 | 64 | 64.5 / 2780.4 / 2796.3 / **2796.3** | 4 | 14 / 2798 | 66 / 5998.3 | 39 / 326.6 / 49.3 | 207.22→723.36 (732.23) | 33.3 / 5099.8 |
| intro | 103.7 | 97 | 21 / 123.3 / 3066.3 / **9354.3** | 11 | 27 / 9356.2 | 50 / 10715.4 | 111 / 439.5 / 30.8 | 787.81→959.15 (980.38) | 750 / 11949.5 |
| dialogue | 26.8 | 26 | 46.4 / 149.4 / 189.3 / **189.3** | 2 | 10 / 246.7 | 2 / 37.2 | 11 / 33.4 / 9.6 | 944.88→964.31 (987.05) | 1033.2 / 1716.6 |
| walk | 28.3 | 31 | 43.4 / 61.6 / 62.2 / **62.2** | 0 | 12 / 324.7 | 1 / 2.9 | 8 / 20.4 / 7.3 | 968.61→988.83 (1001.24) | 949.9 / 1566.6 |
| diner | 19.9 | 28 | 38.7 / 117.3 / 1772.1 / **1772.1** | 2 | 11 / 1777.8 | 9 / 1206.2 | 8 / 123.8 / 66.3 | 1004.39→934.4 (1004.39) | 566.7 / 3399.8 |
| corwin | 18.2 | 23 | 40.4 / 170.6 / 671.5 / **671.5** | 3 | 11 / 673.5 | 6 / 33.9 | 19 / 97.9 / 32.4 | 942.14→1093.6 (1094.17) | 750 / 1883.3 |
| car-enter | 86.5 | 7 | 91 / 69090.4 / 69090.4 / **69090.4** | 2 | 10 / 69096.1 | 90 / 67117.1 | 28 / 346.1 / 30.9 | 1088.84→953.71 (1088.84) | 1150 / 79046.8 |
| drive | 140.3 | 23 | 66.3 / 50285.5 / 52297.9 / **52297.9** | 2 | 20 / 52300.7 | 92 / 97848.8 | 39 / 635.6 / 32.5 | 942.71→1094.97 (1094.97) | 1183.3 / 59847.6 |
| crowd | 26.5 | 23 | 45.3 / 131.8 / 180.3 / **180.3** | 1 | 11 / 182.4 | 4 / 78.1 | 7 / 55 / 23.9 | 1098.32→1087.12 (1125.13) | 1149.9 / 1666.6 |

## boot

Loop sections (mean ms/frame): render submit 383.1 · player+physics+gameplay 21.8 · sim 14.1 · atmosphere+env 2.6 · missions+companions+parked 1 · input+ui 0.7 · world streaming 0.2 · interiors 0.2 · combat bodies+fx+crowd 0.1 · traffic 0

Worst hitches (t s into phase, rAF interval ms, loop CPU ms, top loop sections):
- t=23.5 s · 5099.8 ms · cpu 2796.3 · render submit 2767.9, sim 11.9, player+physics+gameplay 7.6
- t=7.4 s · 2866.5 ms · cpu 2780.4 · render submit 2774.5, input+ui 3.9, player+physics+gameplay 1.4
- t=4.5 s · 2933.3 ms · cpu 1407.9 · render submit 1274.4, player+physics+gameplay 122.6, atmosphere+env 7.6
- t=9.1 s · 1716.6 ms · cpu 627.4 · render submit 491.8, player+physics+gameplay 134.4, input+ui 0.5

Blocking shader program links (getProgramParameter > 2 ms), by object [material]:
- 2396.2 ms ×2 Scene/world/chunk_-1_-1/Group/plugs [MeshStandardNodeMaterial]
- 905.9 ms ×1 Scene/world/chunk##/Group/spill [MeshBasicNodeMaterial]
- 588.3 ms ×2 Scene/streetLights/Mesh [MeshStandardNodeMaterial]
- 389.6 ms ×1 Shadow Map [ ID: 91 ]/world/chunk#_-1/Group/props [MeshStandardNodeMaterial]
- 323.1 ms ×2 Scene/world/chunk_-1_-1/Group/buildings [MeshStandardNodeMaterial]
- 228.4 ms ×6 Scene/parks/Mesh [MeshStandardNodeMaterial]
- 143.2 ms ×4 Scene/signalHeads/pedPanel [MeshBasicNodeMaterial]
- 111.9 ms ×1 Scene/streetFurniture/osmSignals/signalPoles [MeshStandardMaterial]
- 109.2 ms ×2 Scene/world/chunk_-1_-1/Group/ground [MeshStandardNodeMaterial]
- 99.5 ms ×1 Scene/streetFurniture/signPoles [MeshStandardMaterial]

Worst main-thread task: 2798 ms at t=18.6 s. By src/ owner:

All long tasks (> 50 ms), CPU samples by src/ owner:
- 4511.7 ms r.renderObject @ src/render/vertexBuffers.ts:68
- 133.9 ms (anonymous) @ src/physics/Physics.ts:138
- 114.3 ms update @ src/physics/Physics.ts:57
- 68.6 ms loadSurfaceTextures @ src/interiors/runtime/surfaceTextures.ts:52
- 58.8 ms wideOf @ src/sim/traffic.ts:475
- 33.8 ms blank$1 @ src/interiors/runtime/surfaceTextures.ts:23
- 27.2 ms create @ src/physics/Physics.ts:20
- 20.7 ms frame @ src/ui/LoadingSkyline.ts:81
- 17.4 ms createRenderer @ src/engine/renderer.ts:6
- 13.1 ms walk @ src/sim/peds.ts:900
- 12 ms (no src/ frame) (anonymous) @ main-D1P0Cu9Z.js
- 10.9 ms (anonymous) @ src/main.ts:1214

by leaf:
- 3387.9 ms WebGL2RenderingContext.getProgramParameter @ probe.js
- 126.3 ms updateTexture @ node_modules/three/build/three.webgpu.js:33727
- 98 ms removeChain @ node_modules/three/build/three.webgpu.js:13405
- 94.7 ms build @ node_modules/three/build/three.tsl.js:1851
- 91.5 ms wasm-function[297] @ 00bc1dde
- 76.2 ms get @ node_modules/three/build/three.webgpu.js:34710
- 67.5 ms loadSurfaceTextures @ src/interiors/runtime/surfaceTextures.ts:52
- 63.2 ms wasm-function[96] @ 00bc1dde

Long animation frames, script time:
- 5511.5 ms update @ node_modules/three/build/three.webgpu.js:5083 [user-callback]
- 229.5 ms (anon) @ src/world/World.ts:147 [event-listener]
- 136.9 ms (anon) @ src/main.ts:153 [resolve-promise]
- 136.3 ms (anon) @ src/audio/index.ts:183 [resolve-promise]
- 135.3 ms (anon) http://localhost:40559/assets/main-D1P0Cu9Z.js:0
- 127 ms (anon) @ src/sim/index.ts:137 [resolve-promise]

## intro

Loop sections (mean ms/frame): render submit 147.7 · traffic 13 · traffic: car lights 5.4 · missions+companions+parked 4.2 · audio 3.4 · sim 2.6 · player+physics+gameplay 2.2 · combat bodies+fx+crowd 2 · input+ui 0.7 · atmosphere+env 0.5

Worst hitches (t s into phase, rAF interval ms, loop CPU ms, top loop sections):
- t=15.7 s · 11949.5 ms · cpu 9354.3 · render submit 7304.4, traffic 1221.2, traffic: car lights 517.9
- t=101.4 s · 9716.2 ms · cpu 3066.3 · render submit 2937.6, player+physics+gameplay 48.6, missions+companions+parked 38.4
- t=39.1 s · 6749.7 ms · cpu 1795.6 · render submit 1655.8, combat bodies+fx+crowd 124.1, audio 7.8
- t=3.1 s · 1399.9 ms · cpu 695.7 · render submit 650.8, player+physics+gameplay 30.4, sim 10.3
- t=29.1 s · 1016.7 ms · cpu 155.7 · render submit 135, missions+companions+parked 6, audio 5.7
- t=89.4 s · 4249.9 ms · cpu 123.3 · render submit 117.9, combat bodies+fx+crowd 2, player+physics+gameplay 1.2
- t=16.6 s · 849.9 ms · cpu 108 · audio 56.2, render submit 21.5, sim 19.6
- t=102.5 s · 1016.6 ms · cpu 99.5 · render submit 52, input+ui 14.9, sim 10.5

Blocking shader program links (getProgramParameter > 2 ms), by object [material]:
- 2668.7 ms ×1 Shadow Map [ ID: 91 ]/character:char.teddy_arce:74/SkinnedMesh [MeshSSSNodeMaterial]
- 2267.9 ms ×1 Scene/world/chunk_-4_-4/lod1 [MeshStandardNodeMaterial]
- 734.1 ms ×1 Scene/Mesh [MeshBasicNodeMaterial]
- 733.5 ms ×1 Scene/combatants/character:npc.beat_cop:11475/SkinnedMesh [MeshSSSNodeMaterial]
- 653.5 ms ×1 Scene/world/chunk##/Group/props [MeshStandardNodeMaterial]
- 512.2 ms ×1 Scene/combatants/character:npc.beat_cop:11475/hair [MeshPhysicalNodeMaterial]
- 450.5 ms ×3 Scene/parks/Mesh [MeshStandardNodeMaterial]
- 330.6 ms ×1 Scene/world/chunk_-1_-1/Group/ground [MeshStandardNodeMaterial]
- 246.1 ms ×1 Scene/world/chunk_-1_-1/Group/plugs [MeshStandardNodeMaterial]
- 216.6 ms ×1 Scene/streetLights/Mesh [MeshStandardNodeMaterial]

Worst main-thread task: 9356.2 ms at t=4.0 s. By src/ owner:
- 6853.1 ms r.renderObject @ src/render/vertexBuffers.ts:68
- 388.8 ms hash3 @ src/vehicles/gen/morphs.ts:8
- 349.6 ms splitAtPlanes @ src/vehicles/gen/builder.ts:466
- 275.5 ms addDamageMorphs @ src/vehicles/gen/morphs.ts:57
- 150.3 ms make @ src/vehicles/gen/builder.ts:385
- 132.9 ms splitForInstancing @ src/vehicles/traffic.ts:20
- 90.4 ms weldNormals @ src/vehicles/gen/builder.ts:233
- 80.6 ms build @ src/vehicles/gen/builder.ts:183

All long tasks (> 50 ms), CPU samples by src/ owner:
- 12374.3 ms r.renderObject @ src/render/vertexBuffers.ts:68
- 479.2 ms (anonymous) @ src/characters/heads/rocketbox.ts:349
- 388.8 ms hash3 @ src/vehicles/gen/morphs.ts:8
- 349.6 ms splitAtPlanes @ src/vehicles/gen/builder.ts:466
- 275.5 ms addDamageMorphs @ src/vehicles/gen/morphs.ts:57
- 150.3 ms make @ src/vehicles/gen/builder.ts:385
- 132.9 ms splitForInstancing @ src/vehicles/traffic.ts:20
- 131.8 ms taubin @ src/characters/build/garments.ts:49
- 123.1 ms (no src/ frame) getProgramParameter @ (native)
- 113.3 ms (no src/ frame) texSubImage2D @ (native)
- 98 ms evaluate @ src/characters/body/BodyModel.ts:103
- 90.4 ms weldNormals @ src/vehicles/gen/builder.ts:233

by leaf:
- 10274.7 ms getProgramParameter @ (native)
- 561.9 ms bufferData @ (native)
- 479.2 ms (anonymous) @ src/characters/heads/rocketbox.ts:349
- 388.8 ms hash3 @ src/vehicles/gen/morphs.ts:8
- 338.7 ms splitAtPlanes @ src/vehicles/gen/builder.ts:466
- 198.2 ms texSubImage2D @ (native)
- 189.5 ms build @ node_modules/three/build/three.tsl.js:1851
- 132.9 ms splitForInstancing @ src/vehicles/traffic.ts:20

Long animation frames, script time:
- 19771 ms update @ node_modules/three/build/three.webgpu.js:5083 [user-callback]
- 1307.8 ms _onMessage @ node_modules/three/examples/jsm/utils/WorkerPool.js:81 [event-listener]
- 637.6 ms done @ node_modules/three/build/three.webgpu.js:22331 [user-callback]
- 541.3 ms (anon) @ src/interiors/runtime/surfaceTextures.ts:41 [resolve-promise]
- 434.5 ms onImageLoad @ node_modules/three/build/three.core.js:46178 [event-listener]
- 433.2 ms (anon) @ src/characters/crowd/CrowdRenderer.ts:261 [event-listener]

## dialogue

Loop sections (mean ms/frame): render submit 26.6 · sim 8.8 · audio 5.8 · traffic 5.3 · missions+companions+parked 3.9 · player+physics+gameplay 2.6 · combat bodies+fx+crowd 1.9 · input+ui 1.2 · atmosphere+env 0.4 · world streaming 0.3

Worst hitches (t s into phase, rAF interval ms, loop CPU ms, top loop sections):
- t=17.8 s · 1633.3 ms · cpu 189.3 · traffic 128.4, render submit 38.1, sim 11.1
- t=2.7 s · 1716.6 ms · cpu 149.4 · render submit 117.7, sim 15.8, audio 7.8

Blocking shader program links (getProgramParameter > 2 ms), by object [material]:
- 30.9 ms ×1 Scene/crowd/character:ped:2335145982/SkinnedMesh [MeshSSSNodeMaterial]
- 6.3 ms ×1 Shadow Map [ ID: 91 ]/crowd/character:ped:2335145982/SkinnedMesh [MeshSSSNodeMaterial]

Worst main-thread task: 246.7 ms at t=26.8 s. By src/ owner:

All long tasks (> 50 ms), CPU samples by src/ owner:
- 292.9 ms r.renderObject @ src/render/vertexBuffers.ts:68
- 45.7 ms addDamageMorphs @ src/vehicles/gen/morphs.ts:57
- 40.3 ms extractRegions @ src/vehicles/gen/builder.ts:371
- 37 ms make @ src/vehicles/gen/builder.ts:385
- 25 ms cross @ src/mission/places.ts:72
- 22.9 ms hash3 @ src/vehicles/gen/morphs.ts:8
- 21.8 ms build @ src/vehicles/gen/builder.ts:183
- 17.4 ms filter @ src/audio/synth/live.ts:37
- 15.2 ms closestOnPoly @ src/mission/places.ts:128
- 15.2 ms segX @ src/mission/places.ts:121
- 14.2 ms walk @ src/sim/peds.ts:900
- 9.8 ms lookAhead @ src/sim/traffic.ts:586

by leaf:
- 40.3 ms extractRegions @ src/vehicles/gen/builder.ts:371
- 34.8 ms make @ src/vehicles/gen/builder.ts:385
- 32.7 ms getProgramParameter @ (native)
- 29.4 ms getX @ node_modules/three/build/three.core.js:17348
- 25 ms cross @ src/mission/places.ts:72
- 24 ms bufferSubData @ (native)
- 22.9 ms hash3 @ src/vehicles/gen/morphs.ts:8
- 20.7 ms build @ src/vehicles/gen/builder.ts:183

Long animation frames, script time:
- 1154.6 ms update @ node_modules/three/build/three.webgpu.js:5083 [user-callback]
- 17 ms (anon) @ src/characters/crowd/CrowdRenderer.ts:261 [event-listener]
- 7.3 ms (anon) @ src/audio/dialogue/dialogue.ts:205 [resolve-promise]

## walk

Loop sections (mean ms/frame): render submit 21 · sim 7.9 · audio 5.2 · player+physics+gameplay 3.2 · missions+companions+parked 2 · combat bodies+fx+crowd 2 · input+ui 1.6 · traffic 0.5 · interiors 0.3 · atmosphere+env 0.2

Blocking shader program links (getProgramParameter > 2 ms), by object [material]:
- 2.9 ms ×1 Scene/groundItems/item:flower_stand.a_dozen_roses/contactShadow [MeshBasicNodeMaterial]

Worst main-thread task: 324.7 ms at t=28.3 s. By src/ owner:

All long tasks (> 50 ms), CPU samples by src/ owner:
- 226.5 ms r.renderObject @ src/render/vertexBuffers.ts:68
- 18.5 ms stepPeds @ src/sim/peds.ts:773
- 17.4 ms walk @ src/sim/peds.ts:900
- 10.9 ms filter @ src/audio/synth/live.ts:37
- 7.6 ms setAgents @ src/characters/crowd/CrowdRenderer.ts:527
- 7.6 ms promote @ src/audio/core/voices.ts:228
- 6.5 ms closestOnPoly @ src/mission/places.ts:128
- 6.5 ms step @ src/sim/index.ts:241
- 6.5 ms (anonymous) @ src/main.ts:1490
- 5.4 ms project @ src/main.ts:966
- 5.4 ms query @ src/sim/network.ts:150
- 5.4 ms dispose @ src/audio/synth/live.ts:44

by leaf:
- 20.7 ms bufferSubData @ (native)
- 18.5 ms stepPeds @ src/sim/peds.ts:773
- 17.4 ms walk @ src/sim/peds.ts:900
- 13.1 ms _renderObjectDirect @ node_modules/three/build/three.webgpu.js:26288
- 10.9 ms bindVertexArray @ (native)
- 9.8 ms createBiquadFilter @ (native)
- 8.7 ms bindBuffer @ (native)
- 7.6 ms setAgents @ src/characters/crowd/CrowdRenderer.ts:527

Long animation frames, script time:
- 751 ms update @ node_modules/three/build/three.webgpu.js:5083 [user-callback]

## diner

Loop sections (mean ms/frame): render submit 80.4 · sim 9.8 · audio 7.3 · player+physics+gameplay 4.8 · missions+companions+parked 2.8 · combat bodies+fx+crowd 1.6 · input+ui 1.4 · interiors 1 · atmosphere+env 0.3 · traffic 0.3

Worst hitches (t s into phase, rAF interval ms, loop CPU ms, top loop sections):
- t=5.8 s · 3399.8 ms · cpu 1772.1 · render submit 1644.8, sim 70.9, audio 22
- t=7.4 s · 750 ms · cpu 117.3 · render submit 48.6, missions+companions+parked 28.4, audio 13

Blocking shader program links (getProgramParameter > 2 ms), by object [material]:
- 904.3 ms ×1 Scene/interiors/interior_b3742u4/cell_shop/Mesh [MeshBasicNodeMaterial]
- 186.3 ms ×1 Scene/interiors/interior_b3742u4/door_b3742u4:street/Mesh [MeshBasicNodeMaterial]
- 71.2 ms ×2 Scene/interiors/interior_b3742/door_b3742:street/Mesh [MeshBasicNodeMaterial]
- 20.3 ms ×1 Scene/interiors/interior_b3665u1/cell_shop/Mesh [MeshBasicNodeMaterial]
- 7.8 ms ×1 Scene/interiors/interior_b3367/cell_floor1/Mesh [MeshBasicNodeMaterial]
- 6.8 ms ×1 Scene/interiors/interior_b3554u1/cell_shop/Mesh [MeshBasicNodeMaterial]
- 6.5 ms ×1 Scene/interiors/interior_b3665/cell_floor1/Mesh [MeshBasicNodeMaterial]
- 3 ms ×1 Scene/interiors/interior_b3554/cell_floor1/Mesh [MeshBasicNodeMaterial]

Worst main-thread task: 1777.8 ms at t=2.5 s. By src/ owner:
- 1480 ms r.renderObject @ src/render/vertexBuffers.ts:68
- 16.3 ms stepVehicles @ src/sim/traffic.ts:1039
- 10.9 ms (anonymous) @ src/interiors/runtime/material.ts:32
- 7.6 ms refill @ src/sim/occupancy.ts:181
- 7.6 ms (anonymous) @ src/interiors/runtime/Interiors.ts:601
- 5.4 ms walk @ src/sim/peds.ts:900
- 4.4 ms dispose @ src/audio/synth/live.ts:44
- 3.3 ms byId @ src/gameplay/integration/simAdapter.ts:85

All long tasks (> 50 ms), CPU samples by src/ owner:
- 1658.5 ms r.renderObject @ src/render/vertexBuffers.ts:68
- 18.5 ms stepVehicles @ src/sim/traffic.ts:1039
- 17.4 ms walk @ src/sim/peds.ts:900
- 12 ms dispose @ src/audio/synth/live.ts:44
- 12 ms (anonymous) @ src/interiors/runtime/Interiors.ts:601
- 10.9 ms filter @ src/audio/synth/live.ts:37
- 10.9 ms (anonymous) @ src/interiors/runtime/material.ts:32
- 9.8 ms setAgents @ src/characters/crowd/CrowdRenderer.ts:527
- 9.8 ms promote @ src/audio/core/voices.ts:228
- 9.8 ms worklet @ src/audio/synth/live.ts:41
- 8.7 ms update @ src/physics/Physics.ts:57
- 7.6 ms refill @ src/sim/occupancy.ts:181

by leaf:
- 1144.5 ms getProgramParameter @ (native)
- 184 ms texSubImage3D @ (native)
- 32.7 ms bufferSubData @ (native)
- 30.5 ms build @ node_modules/three/build/three.tsl.js:1851
- 18.5 ms stepVehicles @ src/sim/traffic.ts:1039
- 17.4 ms walk @ src/sim/peds.ts:900
- 10.9 ms _renderObjectDirect @ node_modules/three/build/three.webgpu.js:26288
- 9.8 ms _update @ node_modules/three/build/three.webgpu.js:8906

Long animation frames, script time:
- 2623.6 ms update @ node_modules/three/build/three.webgpu.js:5083 [user-callback]
- 35.8 ms (anon) @ src/characters/crowd/CrowdRenderer.ts:261 [event-listener]
- 35.1 ms (anon) @ src/interiors/runtime/Interiors.ts:89 [event-listener]
- 14.5 ms (anon) @ src/world/World.ts:147 [event-listener]
- 9.2 ms (anon) @ src/characters/heads/rocketbox.ts:139 [resolve-promise]

## corwin

Loop sections (mean ms/frame): render submit 29.2 · missions+companions+parked 22.8 · player+physics+gameplay 10.1 · audio 7.2 · sim 6.1 · combat bodies+fx+crowd 1.9 · interiors 1.2 · input+ui 1.1 · world streaming 0.3 · traffic 0.3

Worst hitches (t s into phase, rAF interval ms, loop CPU ms, top loop sections):
- t=2.4 s · 1883.3 ms · cpu 671.5 · missions+companions+parked 479.6, render submit 93, player+physics+gameplay 38.6
- t=5.3 s · 1050 ms · cpu 170.6 · render submit 103.1, audio 35.7, player+physics+gameplay 19.4
- t=7.0 s · 883.3 ms · cpu 146.7 · render submit 77.8, audio 22.3, player+physics+gameplay 16

Blocking shader program links (getProgramParameter > 2 ms), by object [material]:
- 10.2 ms ×1 Scene/interiors/interior_b499u0/cell_bulkhead/Mesh [MeshBasicNodeMaterial]
- 5.6 ms ×1 Scene/interiors/interior_b3978/cell_bulkhead/Mesh [MeshBasicNodeMaterial]
- 5.5 ms ×1 Scene/interiors/interior_interior.corwin_lobby/cell_room#F/Mesh [MeshBasicNodeMaterial]
- 5.4 ms ×1 Scene/interiors/interior_b3979u1/cell_shop/Mesh [MeshBasicNodeMaterial]
- 3.6 ms ×1 Scene/interiors/interior_b3978u1/cell_shop/Mesh [MeshBasicNodeMaterial]
- 3.6 ms ×1 Scene/interiors/interior_b2989u0/cell_bulkhead/Mesh [MeshBasicNodeMaterial]

Worst main-thread task: 673.5 ms at t=0.5 s. By src/ owner:
- 83.9 ms evaluate @ src/characters/body/BodyModel.ts:103
- 67.5 ms r.renderObject @ src/render/vertexBuffers.ts:68
- 56.6 ms fitMh @ src/characters/build/garmentFit.ts:242
- 28.3 ms (anonymous) @ src/physics/Physics.ts:138
- 24 ms (anonymous) @ src/characters/build/garmentFit.ts:290
- 20.7 ms computeFields @ src/characters/build/fields.ts:29
- 17.4 ms taubin @ src/characters/build/garments.ts:49
- 16.3 ms (anonymous) @ src/characters/build/shoes.ts:343

All long tasks (> 50 ms), CPU samples by src/ owner:
- 286.4 ms r.renderObject @ src/render/vertexBuffers.ts:68
- 83.9 ms evaluate @ src/characters/body/BodyModel.ts:103
- 64.3 ms (anonymous) @ src/physics/Physics.ts:138
- 56.6 ms fitMh @ src/characters/build/garmentFit.ts:242
- 46.8 ms (anonymous) @ src/characters/heads/rocketbox.ts:384
- 24 ms (anonymous) @ src/characters/build/garmentFit.ts:290
- 20.7 ms computeFields @ src/characters/build/fields.ts:29
- 18.5 ms build @ src/characters/Character.ts:145
- 17.4 ms taubin @ src/characters/build/garments.ts:49
- 16.3 ms (anonymous) @ src/characters/build/shoes.ts:343
- 15.2 ms headMesh @ src/characters/heads/rocketbox.ts:451
- 13.1 ms walk @ src/sim/peds.ts:900

by leaf:
- 83.9 ms evaluate @ src/characters/body/BodyModel.ts:103
- 56.6 ms fitMh @ src/characters/build/garmentFit.ts:242
- 46.8 ms (anonymous) @ src/characters/heads/rocketbox.ts:384
- 37 ms wasm-function[96] @ 00bc1dde
- 24 ms (anonymous) @ src/characters/build/garmentFit.ts:290
- 24 ms bufferSubData @ (native)
- 21.8 ms (anonymous) @ src/physics/Physics.ts:138
- 20.7 ms computeFields @ src/characters/build/fields.ts:29

Long animation frames, script time:
- 1446.3 ms update @ node_modules/three/build/three.webgpu.js:5083 [user-callback]
- 405.3 ms (anon) @ src/characters/crowd/CrowdRenderer.ts:261 [event-listener]
- 42.4 ms (anon) @ src/world/World.ts:147 [event-listener]
- 13.7 ms (anon) @ src/characters/heads/rocketbox.ts:139 [resolve-promise]
- 12 ms (anon) @ src/interiors/runtime/Interiors.ts:89 [event-listener]

## car-enter

Loop sections (mean ms/frame): render submit 9971.1 · player+physics+gameplay 26.2 · combat bodies+fx+crowd 23.6 · sim 11.9 · audio 4.6 · missions+companions+parked 3.7 · interiors 1.3 · world streaming 1.1 · input+ui 1 · traffic 0.8

Worst hitches (t s into phase, rAF interval ms, loop CPU ms, top loop sections):
- t=84.2 s · 79046.8 ms · cpu 69090.4 · render submit 69015.1, player+physics+gameplay 42.8, sim 15.8
- t=5.1 s · 2766.5 ms · cpu 733.8 · render submit 631.1, player+physics+gameplay 77.6, missions+companions+parked 11.7

Blocking shader program links (getProgramParameter > 2 ms), by object [material]:
- 41637.3 ms ×19 Scene/vehicle:bancroft/LOD/Group/Group/Mesh [MeshStandardNodeMaterial]
- 8767.8 ms ×7 Scene/vehicle:bancroft/LOD/Group/Mesh [MeshStandardNodeMaterial]
- 7818 ms ×18 Shadow Map [ ID: 91 ]/vehicle:bancroft/LOD/Group/Group/Mesh [MeshStandardNodeMaterial]
- 1746.2 ms ×8 Scene/vehicle:bancroft/LOD/Group/Group/Mesh [MeshPhysicalNodeMaterial]
- 1673.9 ms ×5 Shadow Map [ ID: 91 ]/vehicle:bancroft/LOD/Group/Mesh [MeshStandardNodeMaterial]
- 1671.1 ms ×4 Scene/vehicle:bancroft/LOD/Group/Mesh [MeshPhysicalNodeMaterial]
- 1456.3 ms ×1 Scene/vehicle:bancroft/LOD/Group/plate [MeshStandardNodeMaterial]
- 859.1 ms ×6 vehicle:bancroft/Object3D/Object3D/LOD/Group/Mesh [MeshStandardNodeMaterial]
- 429.8 ms ×8 Shadow Map [ ID: 91 ]/vehicle:bancroft/LOD/Group/Group/Mesh [MeshPhysicalNodeMaterial]
- 425.6 ms ×4 Shadow Map [ ID: 91 ]/vehicle:bancroft/LOD/Group/Mesh [MeshPhysicalNodeMaterial]

Worst main-thread task: 69096.1 ms at t=5.3 s. By src/ owner:
- 67043.2 ms r.renderObject @ src/render/vertexBuffers.ts:68
- 30.5 ms (anonymous) @ src/physics/Physics.ts:138
- 5.4 ms walk @ src/sim/peds.ts:900
- 3.3 ms updateParts @ src/vehicles/Vehicle.ts:1767
- 3.3 ms ShardSystem @ src/vehicles/shards.ts:30
- 3.3 ms update @ src/characters/Character.ts:597
- 3.3 ms batch @ src/vehicles/traffic.ts:166
- 2.2 ms fixed @ src/engine/Driving.ts:169

All long tasks (> 50 ms), CPU samples by src/ owner:
- 67761.9 ms r.renderObject @ src/render/vertexBuffers.ts:68
- 116.5 ms (anonymous) @ src/physics/Physics.ts:138
- 54.5 ms make @ src/vehicles/gen/builder.ts:385
- 22.9 ms hash3 @ src/vehicles/gen/morphs.ts:8
- 16.3 ms addDamageMorphs @ src/vehicles/gen/morphs.ts:57
- 13.1 ms splitAtPlanes @ src/vehicles/gen/builder.ts:466
- 10.9 ms finish @ src/physics/Physics.ts:105
- 10.9 ms Vehicle @ src/vehicles/Vehicle.ts:244
- 9.8 ms (anonymous) @ src/characters/build/shoes.ts:343
- 8.7 ms update @ src/physics/Physics.ts:57
- 8.7 ms walk @ src/sim/peds.ts:900
- 8.7 ms build @ src/characters/Character.ts:145

by leaf:
- 65521.9 ms getProgramParameter @ (native)
- 380.1 ms build @ node_modules/three/build/three.tsl.js:1851
- 98 ms analyze @ node_modules/three/build/three.tsl.js:1729
- 90.4 ms getDataFromNode @ node_modules/three/build/three.webgpu.js:14596
- 75.1 ms removeChain @ node_modules/three/build/three.webgpu.js:13405
- 68.6 ms wasm-function[96] @ 00bc1dde
- 62.1 ms _getChildren @ node_modules/three/build/three.tsl.js:1356
- 58.8 ms getUniformBlockIndex @ (native)

Long animation frames, script time:
- 70151.8 ms update @ node_modules/three/build/three.webgpu.js:5083 [user-callback]
- 12.1 ms (anon) @ src/characters/crowd/CrowdRenderer.ts:261 [event-listener]

## drive

Loop sections (mean ms/frame): render submit 4492.6 · player+physics+gameplay 10.6 · sim 7.5 · audio 6 · missions+companions+parked 2.3 · combat bodies+fx+crowd 2.3 · interiors 1.2 · input+ui 1.1 · traffic 0.6 · atmosphere+env 0.3

Worst hitches (t s into phase, rAF interval ms, loop CPU ms, top loop sections):
- t=62.0 s · 59847.6 ms · cpu 52297.9 · render submit 52258.7, audio 17.7, player+physics+gameplay 11.4
- t=119.2 s · 57164.4 ms · cpu 50285.5 · render submit 50203.6, player+physics+gameplay 43.3, combat bodies+fx+crowd 20.9

Blocking shader program links (getProgramParameter > 2 ms), by object [material]:
- 55216.7 ms ×25 Scene/vehicle:bancroft/LOD/Group/Group/Mesh [MeshStandardNodeMaterial]
- 19072.1 ms ×11 Scene/vehicle:bancroft/LOD/Group/Mesh [MeshStandardNodeMaterial]
- 8863.7 ms ×21 Shadow Map [ ID: 91 ]/vehicle:bancroft/LOD/Group/Group/Mesh [MeshStandardNodeMaterial]
- 8299 ms ×5 Scene/vehicle:bancroft/LOD/Group/Mesh [MeshPhysicalNodeMaterial]
- 3865.3 ms ×10 Shadow Map [ ID: 91 ]/vehicle:bancroft/LOD/Group/Group/Mesh [MeshPhysicalNodeMaterial]
- 2337.4 ms ×12 Scene/vehicle:bancroft/LOD/Group/Group/Mesh [MeshPhysicalNodeMaterial]
- 106.3 ms ×2 vehicle:bancroft/Object3D/Object3D/LOD/Group/Mesh [MeshStandardNodeMaterial]
- 82.4 ms ×5 Shadow Map [ ID: 91 ]/vehicle:bancroft/LOD/Group/Mesh [MeshStandardNodeMaterial]
- 5.9 ms ×1 Scene/interiors/interior_b2814u6/cell_shop/Mesh [MeshBasicNodeMaterial]

Worst main-thread task: 52300.7 ms at t=2.2 s. By src/ owner:
- 50336.8 ms r.renderObject @ src/render/vertexBuffers.ts:68
- 7.6 ms promote @ src/audio/core/voices.ts:228
- 5.4 ms (anonymous) @ src/physics/Physics.ts:138
- 2.2 ms update @ src/physics/Physics.ts:57
- 2.2 ms walk @ src/sim/peds.ts:900
- 2.2 ms worklet @ src/audio/synth/live.ts:41
- 2.2 ms gain @ src/audio/synth/live.ts:36
- 1.1 ms (no src/ frame) raf @ probe.js

All long tasks (> 50 ms), CPU samples by src/ owner:
- 98478.3 ms r.renderObject @ src/render/vertexBuffers.ts:68
- 42.5 ms (anonymous) @ src/physics/Physics.ts:138
- 25 ms update @ src/physics/Physics.ts:57
- 21.8 ms walk @ src/sim/peds.ts:900
- 19.6 ms gain @ src/audio/synth/live.ts:36
- 19.6 ms promote @ src/audio/core/voices.ts:228
- 17.4 ms step @ src/vehicles/physics.ts:143
- 15.2 ms closestOnPoly @ src/mission/places.ts:128
- 14.2 ms worklet @ src/audio/synth/live.ts:41
- 13.1 ms step @ src/sim/index.ts:241
- 13.1 ms ensureDentGeo @ src/vehicles/Vehicle.ts:1386
- 12 ms filter @ src/audio/synth/live.ts:37

by leaf:
- 94481.6 ms getProgramParameter @ (native)
- 776.5 ms build @ node_modules/three/build/three.tsl.js:1851
- 198.2 ms getDataFromNode @ node_modules/three/build/three.webgpu.js:14596
- 164.4 ms _getChildren @ node_modules/three/build/three.tsl.js:1356
- 104.5 ms analyze @ node_modules/three/build/three.tsl.js:1729
- 70.8 ms getNodeType @ node_modules/three/build/three.tsl.js:1567
- 62.1 ms generateNodeType @ node_modules/three/build/three.tsl.js:6200
- 61 ms bufferSubData @ (native)

Long animation frames, script time:
- 103999.9 ms update @ node_modules/three/build/three.webgpu.js:5083 [user-callback]
- 105.2 ms pump @ src/vehicles/gen/cavity.ts:156 [user-callback]
- 49.5 ms (anon) @ src/vehicles/assets.ts:121 [event-listener]
- 28.7 ms (anon) @ src/audio/vehicles/engineGrains.ts:48 [resolve-promise]
- 26 ms (anon) @ src/characters/heads/rocketbox.ts:139 [resolve-promise]
- 24.5 ms step @ src/ui/map/MiniMap.ts:263 [user-callback]

## crowd

Loop sections (mean ms/frame): render submit 36.8 · sim 6.1 · audio 4.2 · player+physics+gameplay 3.9 · input+ui 2.2 · missions+companions+parked 2.2 · combat bodies+fx+crowd 1.7 · traffic 0.5 · interiors 0.5 · atmosphere+env 0.2

Worst hitches (t s into phase, rAF interval ms, loop CPU ms, top loop sections):
- t=2.9 s · 1666.6 ms · cpu 180.3 · render submit 161.2, player+physics+gameplay 6.4, sim 5.2

Blocking shader program links (getProgramParameter > 2 ms), by object [material]:
- 35.6 ms ×1 Scene/crowd/character:ped:1085892575/SkinnedMesh [MeshSSSNodeMaterial]
- 29.7 ms ×1 Scene/crowd/character:ped:2385294750/SkinnedMesh [MeshSSSNodeMaterial]
- 9.4 ms ×1 Shadow Map [ ID: 91 ]/crowd/character:ped:2385294750/SkinnedMesh [MeshSSSNodeMaterial]
- 3.4 ms ×1 Shadow Map [ ID: 91 ]/crowd/character:ped:1085892575/SkinnedMesh [MeshSSSNodeMaterial]

Worst main-thread task: 182.4 ms at t=1.2 s. By src/ owner:
- 148.1 ms r.renderObject @ src/render/vertexBuffers.ts:68
- 2.2 ms walk @ src/sim/peds.ts:900
- 2.2 ms direct @ src/characters/render/skinLighting.ts:54
- 1.1 ms draw @ src/ui/map/MiniMap.ts:163
- 1.1 ms update @ src/physics/Physics.ts:57
- 1.1 ms step @ src/vehicles/physics.ts:143
- 1.1 ms update @ src/vehicles/Vehicle.ts:974
- 1.1 ms normalizePose @ src/characters/anim/AnimLibrary.ts:110

All long tasks (> 50 ms), CPU samples by src/ owner:
- 453 ms r.renderObject @ src/render/vertexBuffers.ts:68
- 15.2 ms walk @ src/sim/peds.ts:900
- 14.2 ms closestOnPoly @ src/mission/places.ts:128
- 9.8 ms filter @ src/audio/synth/live.ts:37
- 8.7 ms promote @ src/audio/core/voices.ts:228
- 6.5 ms update @ src/physics/Physics.ts:57
- 6.5 ms setAgents @ src/characters/crowd/CrowdRenderer.ts:527
- 5.4 ms lookAhead @ src/sim/traffic.ts:586
- 5.4 ms query @ src/sim/network.ts:150
- 5.4 ms step @ src/sim/index.ts:241
- 4.4 ms draw @ src/vehicles/traffic.ts:248
- 4.4 ms ensurePed @ src/gameplay/index.ts:1122

by leaf:
- 77.3 ms getProgramParameter @ (native)
- 25 ms bufferSubData @ (native)
- 25 ms build @ node_modules/three/build/three.tsl.js:1851
- 20.7 ms texSubImage2D @ (native)
- 18.5 ms _update @ node_modules/three/build/three.webgpu.js:8906
- 18.5 ms _renderObjectDirect @ node_modules/three/build/three.webgpu.js:26288
- 15.2 ms walk @ src/sim/peds.ts:900
- 14.2 ms closestOnPoly @ src/mission/places.ts:128

Long animation frames, script time:
- 1317.8 ms update @ node_modules/three/build/three.webgpu.js:5083 [user-callback]
- 32.7 ms pump @ src/vehicles/gen/cavity.ts:156 [user-callback]
- 5.1 ms (anon) @ src/characters/crowd/CrowdRenderer.ts:261 [event-listener]

