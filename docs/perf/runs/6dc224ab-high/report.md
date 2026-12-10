# Perf run 6dc224ab · high · webgl2

2026-12-10T04:46:23.353Z · seed 1974 · SwiftShader (relative numbers only)

| phase | s | frames | loop CPU p50 / p95 / p99 / worst ms | CPU hitches | long tasks (n / worst ms, effective) | shader link waits (n / ms) | GC n / total / worst ms | heap MB start→end (max) | rAF interval p50 / worst ms |
|---|---|---|---|---|---|---|---|---|---|
| boot | 18.1 | 49 | 685.8 / 4189.2 / 4189.2 / **4189.2** | 2 | 11 / 4197.6 | 63 / 6994.4 | 30 / 245.5 / 40.3 | 194.98→543.6 (544.93) | 16.7 / 6616.5 |
| intro | 108.8 | 84 | 29.5 / 174.5 / 6176.1 / **8982.9** | 12 | 38 / 8984.3 | 49 / 13911.8 | 116 / 604.8 / 39 | 597.71→837.21 (1054.7) | 866.6 / 13882.9 |
| dialogue | 26 | 28 | 50.4 / 113.7 / 178.6 / **178.6** | 1 | 14 / 287.3 | 0 / 0 | 20 / 30.7 / 3.7 | 840.76→907.1 (907.1) | 966.6 / 1200 |
| walk | 27.8 | 30 | 44.6 / 72.2 / 93.7 / **93.7** | 0 | 11 / 321.9 | 0 / 0 | 16 / 24.4 / 3.2 | 901.42→902.47 (912.28) | 933.2 / 1316.6 |
| diner | 49.9 | 67 | 44.5 / 103.6 / 132.8 / **1965.2** | 1 | 30 / 1973 | 7 / 1580.3 | 44 / 138.9 / 17.8 | 896.88→1026.78 (1028.76) | 683.3 / 3983.1 |
| corwin | 22.2 | 25 | 61.3 / 552.2 / 952.9 / **952.9** | 3 | 19 / 957.1 | 11 / 654.8 | 25 / 160 / 46.5 | 1003.29→1034.41 (1072.23) | 783.4 / 2199.8 |
| car-enter | 79.3 | 6 | 235.4 / 66942.1 / 66942.1 / **66942.1** | 1 | 8 / 66945.1 | 89 / 64585.3 | 24 / 334.7 / 22.9 | 1059.03→911.31 (1059.03) | 1583.3 / 74163.8 |
| drive | 40.7 | 24 | 52 / 3413.9 / 11609.6 / **11609.6** | 2 | 17 / 11616.1 | 25 / 10870.6 | 41 / 615.8 / 31.4 | 910.27→1034.68 (1266.72) | 1000 / 14382.7 |
| crowd | 26.2 | 29 | 44.3 / 59.8 / 71.9 / **71.9** | 0 | 9 / 101.4 | 0 / 0 | 6 / 13.6 / 2.8 | 1031.81→1073.19 (1079.91) | 916.7 / 1266.6 |

## boot

Loop sections (mean ms/frame): render submit 1226.3 · player+physics+gameplay 41.8 · sim 21.8 · atmosphere+env 4.5 · audio 2.3 · missions+companions+parked 1.8 · input+ui 1.6 · combat bodies+fx+crowd 0.4 · world streaming 0.3 · traffic 0.1

Worst hitches (t s into phase, rAF interval ms, loop CPU ms, top loop sections):
- t=17.4 s · 6616.5 ms · cpu 4189.2 · render submit 4056.8, sim 114.3, missions+companions+parked 12
- t=6.9 s · 2733.2 ms · cpu 2647.3 · render submit 2635.5, input+ui 5.9, audio 4.5

Blocking shader program links (getProgramParameter > 2 ms), by object [material]:
- 2860.4 ms ×2 Scene/world/chunk_-1_-1/Group/plugs [MeshStandardNodeMaterial]
- 814.4 ms ×2 Scene/streetLights/Mesh [MeshStandardNodeMaterial]
- 795 ms ×1 Scene/world/chunk##/Group/spill [MeshBasicNodeMaterial]
- 517.4 ms ×1 Shadow Map [ ID: 89 ]/world/chunk#_-1/Group/props [MeshStandardNodeMaterial]
- 359.3 ms ×2 Scene/world/chunk_-1_-1/Group/buildings [MeshStandardNodeMaterial]
- 260 ms ×1 Scene/streetFurniture/signPoles [MeshStandardMaterial]
- 216 ms ×6 Scene/parks/Mesh [MeshStandardNodeMaterial]
- 139.5 ms ×2 Scene/signalHeads/pedPanel [MeshBasicNodeMaterial]
- 127.4 ms ×2 Scene/world/chunk_-1_-1/Group/ground [MeshStandardNodeMaterial]
- 120.9 ms ×2 Scene/parks/Group/Mesh [MeshStandardNodeMaterial]

Worst main-thread task: 4197.6 ms at t=10.8 s. By src/ owner:
- 3810.9 ms r.renderObject @ src/render/vertexBuffers.ts:68
- 80.7 ms wideOf @ src/sim/traffic.ts:475
- 9.8 ms step @ src/sim/index.ts:241
- 6.5 ms spawnVehicles @ src/sim/traffic.ts:206
- 5.5 ms spawnPeds @ src/sim/peds.ts:275
- 5.5 ms stepVehicles @ src/sim/traffic.ts:1039
- 5.5 ms walk @ src/sim/peds.ts:836
- 4.4 ms hyp @ src/sim/geom.ts:173

All long tasks (> 50 ms), CPU samples by src/ owner:
- 8033 ms r.renderObject @ src/render/vertexBuffers.ts:68
- 115.6 ms update @ src/physics/Physics.ts:49
- 80.7 ms wideOf @ src/sim/traffic.ts:475
- 74.2 ms build @ src/physics/Physics.ts:87
- 63.3 ms loadSurfaceTextures @ src/interiors/runtime/surfaceTextures.ts:42
- 31.6 ms blank$1 @ src/interiors/runtime/surfaceTextures.ts:19
- 22.9 ms create @ src/physics/Physics.ts:18
- 15.3 ms frame @ src/ui/LoadingSkyline.ts:81
- 13.1 ms createRenderer @ src/engine/renderer.ts:6
- 10.9 ms (anonymous) @ src/main.ts:1150
- 10.9 ms cross @ src/mission/places.ts:72
- 9.8 ms checkSize @ src/main.ts:697

by leaf:
- 6685.6 ms WebGL2RenderingContext.getProgramParameter @ probe.js
- 126.6 ms updateTexture @ node_modules/three/build/three.webgpu.js:33727
- 110.2 ms build @ node_modules/three/build/three.tsl.js:1851
- 102.6 ms removeChain @ node_modules/three/build/three.webgpu.js:13405
- 94.9 ms wasm-function[297] @ 00bc1dde
- 80.7 ms wideOf @ src/sim/traffic.ts:475
- 65.5 ms get @ node_modules/three/build/three.webgpu.js:34710
- 62.2 ms loadSurfaceTextures @ src/interiors/runtime/surfaceTextures.ts:42

Long animation frames, script time:
- 4971.8 ms update @ node_modules/three/build/three.webgpu.js:5083 [user-callback]
- 153.6 ms (anon) @ src/world/World.ts:147 [event-listener]
- 132.7 ms (anon) @ src/main.ts:150 [resolve-promise]
- 121.3 ms (anon) @ src/audio/index.ts:182 [resolve-promise]
- 112.3 ms (anon) @ src/world/Storefronts.ts:37 [resolve-promise]
- 110.8 ms (anon) http://localhost:45845/assets/main-BLtGweeH.js:0

## intro

Loop sections (mean ms/frame): render submit 209.8 · traffic 15.2 · traffic: car lights 8.3 · player+physics+gameplay 4.5 · sim 4.1 · missions+companions+parked 4 · audio 3.5 · combat bodies+fx+crowd 2.9 · input+ui 1.3 · atmosphere+env 0.8

Worst hitches (t s into phase, rAF interval ms, loop CPU ms, top loop sections):
- t=25.2 s · 12799.5 ms · cpu 8982.9 · render submit 6829.7, traffic 1239.8, traffic: car lights 684.1
- t=106.5 s · 13882.9 ms · cpu 6176.1 · render submit 6008.1, player+physics+gameplay 82.1, missions+companions+parked 46.1
- t=55.1 s · 8916.3 ms · cpu 2635.6 · render submit 2443.9, combat bodies+fx+crowd 165.8, input+ui 18.3
- t=33.0 s · 1399.9 ms · cpu 282.8 · render submit 257.5, audio 13.2, traffic 7.9
- t=4.4 s · 1716.6 ms · cpu 174.5 · render submit 133.5, player+physics+gameplay 22.6, sim 11.2
- t=107.7 s · 1199.9 ms · cpu 140.6 · render submit 53.4, audio 41.9, sim 26.4
- t=108.8 s · 1099.9 ms · cpu 125.7 · render submit 48.4, input+ui 30.4, sim 16.2
- t=36.5 s · 999.9 ms · cpu 115.7 · render submit 81.6, audio 29.1, input+ui 2

Blocking shader program links (getProgramParameter > 2 ms), by object [material]:
- 3476.7 ms ×2 Scene/crowd/Mesh [MeshStandardNodeMaterial]
- 2201.9 ms ×1 Shadow Map [ ID: 89 ]/character:char.teddy_arce:74/SkinnedMesh [MeshSSSNodeMaterial]
- 1580.6 ms ×1 Scene/world/chunk_-4_-4/lod1 [MeshStandardNodeMaterial]
- 1120.2 ms ×1 Scene/combatants/character:npc.beat_cop:11475/SkinnedMesh [MeshSSSNodeMaterial]
- 769.4 ms ×1 Scene/combatants/character:npc.beat_cop:11475/hair [MeshPhysicalNodeMaterial]
- 739.2 ms ×1 Scene/Mesh [MeshBasicNodeMaterial]
- 736.8 ms ×1 Scene/world/chunk##/Group/props [MeshStandardNodeMaterial]
- 356.3 ms ×1 Scene/streetFurniture/mailbox [MeshStandardMaterial]
- 314.7 ms ×3 Scene/parks/Mesh [MeshStandardNodeMaterial]
- 250 ms ×3 Scene/signalHeads/signalLens [MeshBasicNodeMaterial]

Worst main-thread task: 8984.3 ms at t=12.6 s. By src/ owner:
- 6410.7 ms r.renderObject @ src/render/vertexBuffers.ts:68
- 418.9 ms hash3 @ src/vehicles/gen/morphs.ts:8
- 345.8 ms splitAtPlanes @ src/vehicles/gen/builder.ts:466
- 295.7 ms addDamageMorphs @ src/vehicles/gen/morphs.ts:57
- 218.2 ms make @ src/vehicles/gen/builder.ts:385
- 151.6 ms extractRegions @ src/vehicles/gen/builder.ts:371
- 111.3 ms build @ src/vehicles/gen/builder.ts:183
- 104.7 ms weldNormals @ src/vehicles/gen/builder.ts:233

All long tasks (> 50 ms), CPU samples by src/ owner:
- 14936.9 ms r.renderObject @ src/render/vertexBuffers.ts:68
- 517.1 ms (anonymous) @ src/characters/heads/rocketbox.ts:349
- 418.9 ms hash3 @ src/vehicles/gen/morphs.ts:8
- 345.8 ms splitAtPlanes @ src/vehicles/gen/builder.ts:466
- 295.7 ms addDamageMorphs @ src/vehicles/gen/morphs.ts:57
- 218.2 ms make @ src/vehicles/gen/builder.ts:385
- 156 ms (no src/ frame) getProgramParameter @ (native)
- 151.6 ms extractRegions @ src/vehicles/gen/builder.ts:371
- 151.6 ms taubin @ src/characters/build/garments.ts:49
- 130.9 ms evaluate @ src/characters/body/BodyModel.ts:103
- 122.2 ms assemble @ src/characters/build/assemble.ts:45
- 116.7 ms (no src/ frame) texSubImage2D @ (native)

by leaf:
- 13004.7 ms getProgramParameter @ (native)
- 517.1 ms (anonymous) @ src/characters/heads/rocketbox.ts:349
- 418.9 ms hash3 @ src/vehicles/gen/morphs.ts:8
- 327.3 ms splitAtPlanes @ src/vehicles/gen/builder.ts:466
- 244.4 ms texSubImage2D @ (native)
- 222.6 ms build @ node_modules/three/build/three.tsl.js:1851
- 188.7 ms make @ src/vehicles/gen/builder.ts:385
- 151.6 ms taubin @ src/characters/build/garments.ts:49

Long animation frames, script time:
- 25341.6 ms update @ node_modules/three/build/three.webgpu.js:5083 [user-callback]
- 2004 ms _onMessage @ node_modules/three/examples/jsm/utils/WorkerPool.js:81 [event-listener]
- 875.9 ms done @ node_modules/three/build/three.webgpu.js:22331 [user-callback]
- 734.9 ms (anon) @ src/interiors/runtime/surfaceTextures.ts:31 [resolve-promise]
- 600 ms (anon) @ src/characters/crowd/CrowdRenderer.ts:261 [event-listener]
- 521.6 ms onImageLoad @ node_modules/three/build/three.core.js:46178 [event-listener]

## dialogue

Loop sections (mean ms/frame): render submit 28.4 · player+physics+gameplay 6.6 · input+ui 6.1 · sim 5.9 · audio 5.9 · traffic 4.8 · missions+companions+parked 3.3 · combat bodies+fx+crowd 1.4 · atmosphere+env 0.3 · interiors 0.3

Worst hitches (t s into phase, rAF interval ms, loop CPU ms, top loop sections):
- t=24.1 s · 1000 ms · cpu 178.6 · traffic 123.8, render submit 25.5, sim 11.9

Worst main-thread task: 287.3 ms at t=26.0 s. By src/ owner:

All long tasks (> 50 ms), CPU samples by src/ owner:
- 324 ms r.renderObject @ src/render/vertexBuffers.ts:68
- 46.9 ms slabs @ src/gameplay/core/boxworld.ts:57
- 42.5 ms extractRegions @ src/vehicles/gen/builder.ts:371
- 42.5 ms addDamageMorphs @ src/vehicles/gen/morphs.ts:57
- 38.2 ms ray @ src/gameplay/scene/RapierWorldQuery.ts:17
- 34.9 ms make @ src/vehicles/gen/builder.ts:385
- 26.2 ms cross @ src/mission/places.ts:72
- 26.2 ms build @ src/vehicles/gen/builder.ts:183
- 20.7 ms filter @ src/audio/synth/live.ts:37
- 17.5 ms hash3 @ src/vehicles/gen/morphs.ts:8
- 13.1 ms walk @ src/sim/peds.ts:836
- 12 ms segX @ src/mission/places.ts:121

by leaf:
- 110.2 ms texSubImage2D @ (native)
- 46.9 ms slabs @ src/gameplay/core/boxworld.ts:57
- 42.5 ms extractRegions @ src/vehicles/gen/builder.ts:371
- 33.8 ms make @ src/vehicles/gen/builder.ts:385
- 29.5 ms bufferSubData @ (native)
- 28.4 ms getX @ node_modules/three/build/three.core.js:17348
- 26.2 ms cross @ src/mission/places.ts:72
- 20.7 ms build @ src/vehicles/gen/builder.ts:183

Long animation frames, script time:
- 1250.3 ms update @ node_modules/three/build/three.webgpu.js:5083 [user-callback]
- 189.6 ms (anon) @ src/characters/crowd/CrowdRenderer.ts:261 [event-listener]

## walk

Loop sections (mean ms/frame): render submit 18.7 · player+physics+gameplay 7.2 · audio 5.9 · input+ui 5.3 · sim 5.1 · missions+companions+parked 2 · traffic 1.5 · combat bodies+fx+crowd 1.1 · atmosphere+env 0.3 · interiors 0.3

Worst main-thread task: 321.9 ms at t=27.8 s. By src/ owner:

All long tasks (> 50 ms), CPU samples by src/ owner:
- 169.1 ms r.renderObject @ src/render/vertexBuffers.ts:68
- 64.4 ms slabs @ src/gameplay/core/boxworld.ts:57
- 28.4 ms ray @ src/gameplay/scene/RapierWorldQuery.ts:17
- 16.4 ms closestOnPoly @ src/mission/places.ts:128
- 14.2 ms promote @ src/audio/core/voices.ts:228
- 10.9 ms nearestGreetable @ src/gameplay/index.ts:3477
- 10.9 ms filter @ src/audio/synth/live.ts:37
- 7.6 ms checkSize @ src/main.ts:697
- 6.5 ms ray @ src/gameplay/core/boxworld.ts:21
- 6.5 ms walk @ src/sim/peds.ts:836
- 6.5 ms step @ src/sim/index.ts:241
- 6.5 ms fixedUpdate @ src/player/PlayerController.ts:75

by leaf:
- 64.4 ms slabs @ src/gameplay/core/boxworld.ts:57
- 21.8 ms bufferSubData @ (native)
- 16.4 ms closestOnPoly @ src/mission/places.ts:128
- 13.1 ms _renderObjectDirect @ node_modules/three/build/three.webgpu.js:26288
- 10.9 ms nearestGreetable @ src/gameplay/index.ts:3477
- 10.9 ms createBiquadFilter @ (native)
- 9.8 ms bindBuffer @ (native)
- 9.8 ms wasm-function[635] @ 00bc1dde

Long animation frames, script time:
- 681.7 ms update @ node_modules/three/build/three.webgpu.js:5083 [user-callback]

## diner

Loop sections (mean ms/frame): render submit 48.5 · player+physics+gameplay 9.5 · input+ui 7.2 · audio 6.3 · sim 5.3 · missions+companions+parked 1.7 · combat bodies+fx+crowd 1.1 · interiors 0.8 · traffic 0.4 · atmosphere+env 0.3

Worst hitches (t s into phase, rAF interval ms, loop CPU ms, top loop sections):
- t=6.3 s · 3983.1 ms · cpu 1965.2 · render submit 1932.2, sim 10.6, input+ui 9.3

Blocking shader program links (getProgramParameter > 2 ms), by object [material]:
- 1260.4 ms ×1 Scene/interiors/interior_b3742u4/cell_shop/Mesh [MeshBasicNodeMaterial]
- 263.4 ms ×3 Scene/interiors/interior_b3742u4/door_b3742u4:street/Mesh [MeshBasicNodeMaterial]
- 42 ms ×1 Scene/interiors/interior_b3742u3/cell_shop/Mesh [MeshBasicNodeMaterial]
- 11.2 ms ×1 Scene/interiors/interior_b3742u2/cell_shop/Mesh [MeshBasicNodeMaterial]
- 3.3 ms ×1 Scene/interiors/interior_b3665/cell_floor1/Mesh [MeshBasicNodeMaterial]

Worst main-thread task: 1973 ms at t=2.4 s. By src/ owner:
- 1768.5 ms r.renderObject @ src/render/vertexBuffers.ts:68
- 7.6 ms (anonymous) @ src/interiors/runtime/Interiors.ts:578
- 3.3 ms slabs @ src/gameplay/core/boxworld.ts:57
- 3.3 ms (anonymous) @ src/interiors/runtime/material.ts:30
- 2.2 ms stepPeds @ src/sim/peds.ts:709
- 2.2 ms update @ src/sim/index.ts:219
- 2.2 ms (anonymous) @ src/interiors/runtime/material.ts:35
- 1.1 ms draw @ src/ui/map/MiniMap.ts:158

All long tasks (> 50 ms), CPU samples by src/ owner:
- 2307.5 ms r.renderObject @ src/render/vertexBuffers.ts:68
- 232.4 ms slabs @ src/gameplay/core/boxworld.ts:57
- 105.8 ms ray @ src/gameplay/scene/RapierWorldQuery.ts:17
- 37.1 ms filter @ src/audio/synth/live.ts:37
- 36 ms closestOnPoly @ src/mission/places.ts:128
- 34.9 ms promote @ src/audio/core/voices.ts:228
- 32.7 ms walk @ src/sim/peds.ts:836
- 25.1 ms ray @ src/gameplay/core/boxworld.ts:21
- 20.7 ms worklet @ src/audio/synth/live.ts:41
- 20.7 ms update @ src/physics/Physics.ts:49
- 19.6 ms checkSize @ src/main.ts:697
- 19.6 ms step @ src/sim/index.ts:241

by leaf:
- 1464.1 ms getProgramParameter @ (native)
- 232.4 ms slabs @ src/gameplay/core/boxworld.ts:57
- 201.8 ms texSubImage3D @ (native)
- 64.4 ms bufferSubData @ (native)
- 48 ms wasm-function[635] @ 00bc1dde
- 38.2 ms createBiquadFilter @ (native)
- 36 ms _renderObjectDirect @ node_modules/three/build/three.webgpu.js:26288
- 36 ms closestOnPoly @ src/mission/places.ts:128

Long animation frames, script time:
- 4074 ms update @ node_modules/three/build/three.webgpu.js:5083 [user-callback]
- 28.9 ms (anon) @ src/interiors/runtime/Interiors.ts:87 [event-listener]
- 23.2 ms (anon) @ src/characters/crowd/CrowdRenderer.ts:261 [event-listener]
- 13.9 ms (anon) @ src/world/World.ts:147 [event-listener]
- 5.2 ms (anon) @ src/audio/assets/bank.ts:70 [event-listener]

## corwin

Loop sections (mean ms/frame): render submit 64.4 · player+physics+gameplay 19.2 · missions+companions+parked 18.1 · sim 6.9 · audio 6.8 · input+ui 5.5 · traffic 3.7 · combat bodies+fx+crowd 2 · interiors 1.6 · atmosphere+env 0.3

Worst hitches (t s into phase, rAF interval ms, loop CPU ms, top loop sections):
- t=5.2 s · 2199.8 ms · cpu 952.9 · render submit 447.3, missions+companions+parked 363, player+physics+gameplay 101.6
- t=8.8 s · 1716.7 ms · cpu 552.2 · render submit 475.4, input+ui 21.3, sim 20.5
- t=2.2 s · 1483.3 ms · cpu 341.3 · render submit 117.4, traffic 76.9, sim 41

Blocking shader program links (getProgramParameter > 2 ms), by object [material]:
- 262.9 ms ×1 Scene/interiors/interior_b3978u1/cell_shop/Mesh [MeshBasicNodeMaterial]
- 256.2 ms ×1 Scene/interiors/interior_b2989u0/cell_bulkhead/Mesh [MeshBasicNodeMaterial]
- 48.4 ms ×1 Scene/crowd/character:ped:1075603253/SkinnedMesh [MeshSSSNodeMaterial]
- 37.4 ms ×1 Scene/crowd/character:ped:1129607583/SkinnedMesh [MeshSSSNodeMaterial]
- 13.7 ms ×1 Scene/interiors/interior_b3979u1/cell_shop/Mesh [MeshBasicNodeMaterial]
- 10.1 ms ×1 Scene/interiors/interior_b3978/cell_bulkhead/Mesh [MeshBasicNodeMaterial]
- 8 ms ×1 Scene/interiors/interior_b499u0/cell_bulkhead/Mesh [MeshBasicNodeMaterial]
- 6.5 ms ×1 Shadow Map [ ID: 89 ]/crowd/character:ped:1075603253/SkinnedMesh [MeshSSSNodeMaterial]
- 5.1 ms ×1 Shadow Map [ ID: 89 ]/crowd/character:ped:1129607583/SkinnedMesh [MeshSSSNodeMaterial]
- 3.3 ms ×1 Scene/interiors/interior_interior.corwin_lobby/cell_room#F/Mesh [MeshBasicNodeMaterial]

Worst main-thread task: 957.1 ms at t=3.2 s. By src/ owner:
- 493.1 ms r.renderObject @ src/render/vertexBuffers.ts:68
- 40.4 ms build @ src/physics/Physics.ts:87
- 33.8 ms fitMh @ src/characters/build/garmentFit.ts:242
- 17.5 ms pullSpotOnAPath @ src/sim/traffic.ts:1005
- 16.4 ms slabs @ src/gameplay/core/boxworld.ts:57
- 13.1 ms taubin @ src/characters/build/garments.ts:49
- 12 ms garmentPieces @ src/characters/build/garments.ts:84
- 12 ms weldedNormals @ src/characters/build/garmentFit.ts:616

All long tasks (> 50 ms), CPU samples by src/ owner:
- 1180.5 ms r.renderObject @ src/render/vertexBuffers.ts:68
- 146.2 ms build @ src/physics/Physics.ts:87
- 90.6 ms slabs @ src/gameplay/core/boxworld.ts:57
- 45.8 ms ray @ src/gameplay/scene/RapierWorldQuery.ts:17
- 44.7 ms (anonymous) @ src/characters/heads/rocketbox.ts:384
- 33.8 ms fitMh @ src/characters/build/garmentFit.ts:242
- 27.3 ms build @ src/characters/Character.ts:145
- 19.6 ms promote @ src/audio/core/voices.ts:228
- 18.5 ms scalpHairMesh @ src/characters/heads/scalpHair.ts:29
- 17.5 ms headMesh @ src/characters/heads/rocketbox.ts:451
- 17.5 ms pullSpotOnAPath @ src/sim/traffic.ts:1005
- 17.5 ms closestOnPoly @ src/mission/places.ts:128

by leaf:
- 551 ms getProgramParameter @ (native)
- 108 ms wasm-function[96] @ 00bc1dde
- 90.6 ms slabs @ src/gameplay/core/boxworld.ts:57
- 82.9 ms removeChain @ node_modules/three/build/three.webgpu.js:13405
- 44.7 ms (anonymous) @ src/characters/heads/rocketbox.ts:384
- 40.4 ms bufferSubData @ (native)
- 34.9 ms build @ node_modules/three/build/three.tsl.js:1851
- 33.8 ms fitMh @ src/characters/build/garmentFit.ts:242

Long animation frames, script time:
- 3071.3 ms update @ node_modules/three/build/three.webgpu.js:5083 [user-callback]
- 214.5 ms (anon) @ src/characters/crowd/CrowdRenderer.ts:261 [event-listener]
- 43.4 ms (anon) @ src/world/World.ts:147 [event-listener]
- 26.9 ms (anon) @ src/interiors/runtime/Interiors.ts:87 [event-listener]
- 19.2 ms (anon) @ src/characters/heads/rocketbox.ts:139 [resolve-promise]
- 8.8 ms step @ src/ui/map/MiniMap.ts:244 [user-callback]

## car-enter

Loop sections (mean ms/frame): render submit 11192.3 · combat bodies+fx+crowd 35.8 · player+physics+gameplay 24.5 · sim 13.3 · audio 8.9 · missions+companions+parked 2 · interiors 1.1 · world streaming 1 · input+ui 0.8 · traffic 0.5

Worst hitches (t s into phase, rAF interval ms, loop CPU ms, top loop sections):
- t=78.2 s · 74163.8 ms · cpu 66942.1 · render submit 66898.2, sim 16.9, player+physics+gameplay 14.3

Blocking shader program links (getProgramParameter > 2 ms), by object [material]:
- 39978.8 ms ×20 Scene/vehicle:ferris/LOD/Group/Group/Mesh [MeshStandardNodeMaterial]
- 9780.2 ms ×8 Scene/vehicle:ferris/LOD/Group/Mesh [MeshStandardNodeMaterial]
- 7918.1 ms ×20 Shadow Map [ ID: 89 ]/vehicle:ferris/LOD/Group/Group/Mesh [MeshStandardNodeMaterial]
- 1861.1 ms ×6 Shadow Map [ ID: 89 ]/vehicle:ferris/LOD/Group/Mesh [MeshStandardNodeMaterial]
- 1654.4 ms ×8 Scene/vehicle:ferris/LOD/Group/Group/Mesh [MeshPhysicalNodeMaterial]
- 905.6 ms ×4 Scene/vehicle:ferris/LOD/Group/Mesh [MeshPhysicalNodeMaterial]
- 821.3 ms ×6 vehicle:ferris/Object3D/Object3D/LOD/Group/Mesh [MeshStandardNodeMaterial]
- 471 ms ×4 Shadow Map [ ID: 89 ]/vehicle:ferris/LOD/Group/Mesh [MeshPhysicalNodeMaterial]
- 453.7 ms ×1 Scene/glass-shards [MeshStandardNodeMaterial]
- 446.2 ms ×7 Shadow Map [ ID: 89 ]/vehicle:ferris/LOD/Group/Group/Mesh [MeshPhysicalNodeMaterial]

Worst main-thread task: 66945.1 ms at t=4.1 s. By src/ owner:
- 65029.1 ms r.renderObject @ src/render/vertexBuffers.ts:68
- 4.4 ms step @ src/vehicles/physics.ts:143
- 4.4 ms ShardSystem @ src/vehicles/shards.ts:30
- 3.3 ms update @ src/characters/Character.ts:597
- 3.3 ms stepPeds @ src/sim/peds.ts:709
- 2.2 ms update @ src/vehicles/Vehicle.ts:974
- 2.2 ms stepVehicles @ src/sim/traffic.ts:1039
- 2.2 ms filter @ src/audio/synth/live.ts:37

All long tasks (> 50 ms), CPU samples by src/ owner:
- 65266.9 ms r.renderObject @ src/render/vertexBuffers.ts:68
- 24 ms build @ src/physics/Physics.ts:87
- 13.1 ms slabs @ src/gameplay/core/boxworld.ts:57
- 10.9 ms evaluate @ src/characters/body/BodyModel.ts:103
- 10.9 ms headMap @ src/characters/build/hairCards.ts:45
- 9.8 ms computeFields @ src/characters/build/fields.ts:29
- 9.8 ms buildHair @ src/characters/build/hair.ts:99
- 8.7 ms filter @ src/audio/synth/live.ts:37
- 7.6 ms ray @ src/gameplay/scene/RapierWorldQuery.ts:17
- 7.6 ms chainCoord @ src/characters/build/fields.ts:48
- 6.5 ms torsoRadius @ src/characters/build/garments.ts:407
- 5.5 ms loadFamily @ src/audio/assets/bank.ts:87

by leaf:
- 63104.5 ms getProgramParameter @ (native)
- 349.1 ms build @ node_modules/three/build/three.tsl.js:1851
- 134.2 ms getDataFromNode @ node_modules/three/build/three.webgpu.js:14596
- 117.8 ms analyze @ node_modules/three/build/three.tsl.js:1729
- 81.8 ms _getChildren @ node_modules/three/build/three.tsl.js:1356
- 51.3 ms getUniformBlockIndex @ (native)
- 44.7 ms generate @ node_modules/three/build/three.tsl.js:6286
- 39.3 ms ShaderNodeObjects @ node_modules/three/build/three.tsl.js:3625

Long animation frames, script time:
- 67614.9 ms update @ node_modules/three/build/three.webgpu.js:5083 [user-callback]
- 34 ms (anon) @ src/characters/crowd/CrowdRenderer.ts:261 [event-listener]

## drive

Loop sections (mean ms/frame): render submit 653.3 · player+physics+gameplay 7.7 · audio 5.3 · sim 4 · combat bodies+fx+crowd 2 · input+ui 1.9 · missions+companions+parked 1.6 · atmosphere+env 0.3 · traffic 0.3 · world streaming 0.2

Worst hitches (t s into phase, rAF interval ms, loop CPU ms, top loop sections):
- t=15.9 s · 14382.7 ms · cpu 11609.6 · render submit 11554.9, player+physics+gameplay 26.3, missions+companions+parked 8.6
- t=21.7 s · 5716.4 ms · cpu 3413.9 · render submit 3372.8, player+physics+gameplay 29.7, sim 3.8

Blocking shader program links (getProgramParameter > 2 ms), by object [material]:
- 7995.8 ms ×5 Scene/vehicle:ferris/LOD/Group/Group/Mesh [MeshStandardNodeMaterial]
- 1747.9 ms ×10 Scene/vehicle:ferris/LOD/Group/Mesh [MeshStandardNodeMaterial]
- 1060.6 ms ×4 Scene/vehicle:ferris/LOD/Group/Mesh [MeshPhysicalNodeMaterial]
- 53 ms ×5 Shadow Map [ ID: 89 ]/vehicle:ferris/LOD/Group/Mesh [MeshStandardNodeMaterial]
- 13.3 ms ×1 Scene/vehicle:ferris/LOD/Group/Group/Mesh [MeshPhysicalNodeMaterial]

Worst main-thread task: 11616.1 ms at t=1.6 s. By src/ owner:
- 10607.8 ms r.renderObject @ src/render/vertexBuffers.ts:68
- 18.5 ms build @ src/physics/Physics.ts:87
- 4.4 ms tile @ src/ui/map/MiniMap.ts:105
- 3.3 ms closestOnPoly @ src/mission/places.ts:128
- 3.3 ms cross @ src/mission/places.ts:72
- 2.2 ms draw @ src/ui/map/MiniMap.ts:158
- 1.1 ms drawWorldOverlay @ src/ui/map/MiniMap.ts:249
- 1.1 ms updateLightsAndFx @ src/vehicles/Vehicle.ts:1872

All long tasks (> 50 ms), CPU samples by src/ owner:
- 13939.7 ms r.renderObject @ src/render/vertexBuffers.ts:68
- 60 ms build @ src/physics/Physics.ts:87
- 60 ms cavitySteps @ src/vehicles/gen/cavity.ts:32
- 10.9 ms filter @ src/audio/synth/live.ts:37
- 10.9 ms ensureDentGeo @ src/vehicles/Vehicle.ts:1386
- 9.8 ms update @ src/physics/Physics.ts:49
- 9.8 ms vertexTriangles @ src/vehicles/gen/builder.ts:513
- 6.5 ms closestOnPoly @ src/mission/places.ts:128
- 6.5 ms gain @ src/audio/synth/live.ts:36
- 5.5 ms checkSize @ src/main.ts:697
- 5.5 ms partialNormals @ src/vehicles/gen/builder.ts:532
- 5.5 ms query @ src/sim/network.ts:150

by leaf:
- 10419.1 ms getProgramParameter @ (native)
- 690.6 ms build @ node_modules/three/build/three.tsl.js:1851
- 187.7 ms getDataFromNode @ node_modules/three/build/three.webgpu.js:14596
- 136.4 ms _getChildren @ node_modules/three/build/three.tsl.js:1356
- 116.7 ms analyze @ node_modules/three/build/three.tsl.js:1729
- 77.5 ms getNodeType @ node_modules/three/build/three.tsl.js:1567
- 67.6 ms setHashNode @ node_modules/three/build/three.webgpu.js:13252
- 63.3 ms removeChain @ node_modules/three/build/three.webgpu.js:13405

Long animation frames, script time:
- 16236.3 ms update @ node_modules/three/build/three.webgpu.js:5083 [user-callback]
- 184.2 ms pump @ src/vehicles/gen/cavity.ts:156 [user-callback]
- 42.5 ms (anon) @ src/vehicles/assets.ts:121 [event-listener]
- 17.5 ms (anon) @ src/characters/crowd/CrowdRenderer.ts:261 [event-listener]
- 12.8 ms (anon) @ src/characters/heads/rocketbox.ts:139 [resolve-promise]

## crowd

Loop sections (mean ms/frame): render submit 26.4 · audio 5.7 · sim 4.4 · player+physics+gameplay 2.8 · missions+companions+parked 2.2 · combat bodies+fx+crowd 1.2 · input+ui 0.6 · traffic 0.5 · atmosphere+env 0.3 · traffic: car lights 0.2

Worst main-thread task: 101.4 ms at t=0.0 s. By src/ owner:
- 43.6 ms (anonymous) @ src/characters/heads/rocketbox.ts:384
- 9.8 ms (anonymous) @ src/characters/heads/rocketbox.ts:349
- 7.6 ms scalpHairMesh @ src/characters/heads/scalpHair.ts:29
- 5.5 ms build @ src/characters/Character.ts:145
- 5.5 ms headMesh @ src/characters/heads/rocketbox.ts:451
- 3.3 ms ringY @ src/characters/heads/rocketbox.ts:219
- 3.3 ms packVertexBuffers @ src/characters/render/meshes.ts:52
- 1.1 ms garmentNeckSampler @ src/characters/heads/rocketbox.ts:375

All long tasks (> 50 ms), CPU samples by src/ owner:
- 212.7 ms r.renderObject @ src/render/vertexBuffers.ts:68
- 43.6 ms (anonymous) @ src/characters/heads/rocketbox.ts:384
- 17.5 ms closestOnPoly @ src/mission/places.ts:128
- 9.8 ms (anonymous) @ src/characters/heads/rocketbox.ts:349
- 8.7 ms filter @ src/audio/synth/live.ts:37
- 7.6 ms scalpHairMesh @ src/characters/heads/scalpHair.ts:29
- 6.5 ms walk @ src/sim/peds.ts:836
- 5.5 ms build @ src/characters/Character.ts:145
- 5.5 ms headMesh @ src/characters/heads/rocketbox.ts:451
- 5.5 ms update @ src/physics/Physics.ts:49
- 5.5 ms promote @ src/audio/core/voices.ts:228
- 4.4 ms update @ src/sim/index.ts:219

by leaf:
- 43.6 ms (anonymous) @ src/characters/heads/rocketbox.ts:384
- 22.9 ms bufferSubData @ (native)
- 17.5 ms closestOnPoly @ src/mission/places.ts:128
- 13.1 ms _renderObjectDirect @ node_modules/three/build/three.webgpu.js:26288
- 10.9 ms createBiquadFilter @ (native)
- 10.9 ms _update @ node_modules/three/build/three.webgpu.js:8906
- 9.8 ms (anonymous) @ src/characters/heads/rocketbox.ts:349
- 8.7 ms updateNode @ node_modules/three/build/three.webgpu.js:16571

Long animation frames, script time:
- 747.6 ms update @ node_modules/three/build/three.webgpu.js:5083 [user-callback]
- 138.4 ms (anon) @ src/characters/crowd/CrowdRenderer.ts:261 [event-listener]
- 9.4 ms (anon) @ src/characters/heads/rocketbox.ts:139 [resolve-promise]
- 8.3 ms pump @ src/vehicles/gen/cavity.ts:156 [user-callback]

