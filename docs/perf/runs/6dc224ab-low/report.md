# Perf run 6dc224ab · low · webgl2

2026-12-10T04:38:37.405Z · seed 1974 · SwiftShader (relative numbers only)

| phase | s | frames | loop CPU p50 / p95 / p99 / worst ms | CPU hitches | long tasks (n / worst ms, effective) | shader link waits (n / ms) | GC n / total / worst ms | heap MB start→end (max) | rAF interval p50 / worst ms |
|---|---|---|---|---|---|---|---|---|---|
| boot | 12.3 | 53 | 215.4 / 2757 / 2757 / **2757** | 3 | 10 / 2762.8 | 43 / 4050.2 | 71 / 225.5 / 53 | 123.29→288.62 (288.62) | 16.7 / 3333.1 |
| intro | 92.4 | 365 | 10.1 / 32 / 100.2 / **1272.6** | 20 | 13 / 279.2 | 3 / 64.7 | 26 / 108.8 / 18.3 | 385.57→301.09 (477.83) | 233.2 / 4483.1 |
| dialogue | 23.3 | 83 | 25.9 / 49.8 / 69.1 / **135.2** | 1 | 5 / 223.5 | 0 / 0 | 33 / 56.9 / 13.5 | 332.88→304.85 (332.88) | 283.3 / 650.1 |
| walk | 22.2 | 78 | 27.9 / 47.5 / 50.5 / **90.4** | 1 | 5 / 272.2 | 0 / 0 | 32 / 45.3 / 4.9 | 327.8→352.36 (353.91) | 283.4 / 483.3 |
| diner | 46.6 | 178 | 24.6 / 45.8 / 58.7 / **1455.7** | 1 | 8 / 1461.6 | 8 / 1242.3 | 74 / 105.9 / 11.1 | 347.32→352.11 (371.28) | 250 / 2949.9 |
| corwin | 14.2 | 54 | 25.6 / 95.9 / 126.7 / **264.2** | 4 | 10 / 268.7 | 7 / 33.2 | 25 / 107.7 / 27.3 | 369.93→384.02 (412.4) | 250 / 533.3 |
| car-enter | 10.1 | 14 | 42.1 / 186.4 / 5699.4 / **5699.4** | 2 | 7 / 5708.5 | 30 / 5254.4 | 12 / 51.5 / 29.5 | 385.12→480.5 (480.5) | 316.7 / 6249.7 |
| drive | 24.4 | 95 | 19.9 / 39 / 315.3 / **340.7** | 2 | 5 / 343.4 | 5 / 142.4 | 18 / 73.2 / 14.9 | 515.57→611.72 (621.57) | 250 / 599.9 |
| crowd | 21 | 71 | 32.7 / 100.9 / 167.2 / **283.4** | 4 | 14 / 286.4 | 6 / 66.2 | 43 / 101.3 / 28.5 | 662.07→525.25 (662.07) | 299.9 / 616.5 |

## boot

Loop sections (mean ms/frame): render submit 494.9 · traffic 210.9 · player+physics+gameplay 33.9 · missions+companions+parked 16.9 · sim 11.2 · atmosphere+env 1.4 · audio 1.4 · combat bodies+fx+crowd 1.2 · input+ui 1 · traffic: car lights 0.9

Worst hitches (t s into phase, rAF interval ms, loop CPU ms, top loop sections):
- t=6.5 s · 2849.9 ms · cpu 2757 · render submit 2749.4, audio 3.1, input+ui 2.7
- t=11.7 s · 3333.1 ms · cpu 2101.8 · traffic 1684.1, render submit 204.8, missions+companions+parked 133.3
- t=3.6 s · 2049.9 ms · cpu 955.8 · render submit 863.3, player+physics+gameplay 80.3, atmosphere+env 6.1

Blocking shader program links (getProgramParameter > 2 ms), by object [material]:
- 1498.9 ms ×1 Scene/world/chunk_-1_-1/Group/plugs [MeshStandardNodeMaterial]
- 1145.2 ms ×1 Scene/combatants/character:npc.beat_cop:11475/hair [MeshPhysicalNodeMaterial]
- 882.7 ms ×1 Scene/world/chunk_-1_-1/Group/spill [MeshBasicNodeMaterial]
- 110.8 ms ×1 Scene/world/chunk_-1_-1/Group/buildings [MeshStandardNodeMaterial]
- 65.8 ms ×3 Scene/parks/Mesh [MeshStandardNodeMaterial]
- 46.8 ms ×1 Scene/streetFurniture/osmSignals/signalPoles [MeshStandardMaterial]
- 43 ms ×3 Scene/signalHeads/signalLens [MeshBasicNodeMaterial]
- 29.3 ms ×2 RTT [RTT]
- 26.2 ms ×2 Scene/Mesh [MeshBasicNodeMaterial]
- 18.5 ms ×1 Render Pipeline [RenderPipeline]

Worst main-thread task: 2762.8 ms at t=3.7 s. By src/ owner:
- 2619 ms r.renderObject @ src/render/vertexBuffers.ts:68
- 3.3 ms checkSize @ src/main.ts:697
- 2.2 ms (anonymous) @ src/main.ts:1150
- 2.2 ms (anonymous) @ src/render/lampLight.ts:56
- 1.1 ms frame @ src/ui/LoadingSkyline.ts:81
- 1.1 ms mark @ src/engine/debug/FrameProfile.ts:13
- 1.1 ms update @ src/world/World.ts:178
- 1.1 ms (anonymous) @ src/render/lampLight.ts:52

All long tasks (> 50 ms), CPU samples by src/ owner:
- 4875.5 ms r.renderObject @ src/render/vertexBuffers.ts:68
- 396.4 ms splitAtPlanes @ src/vehicles/gen/builder.ts:466
- 375.7 ms hash3 @ src/vehicles/gen/morphs.ts:8
- 289.7 ms addDamageMorphs @ src/vehicles/gen/morphs.ts:57
- 212.4 ms make @ src/vehicles/gen/builder.ts:385
- 192.8 ms extractRegions @ src/vehicles/gen/builder.ts:371
- 82.8 ms weldNormals @ src/vehicles/gen/builder.ts:233
- 78.4 ms generate @ src/vehicles/gen/body.ts:66
- 75.1 ms update @ src/physics/Physics.ts:49
- 75.1 ms build @ src/physics/Physics.ts:87
- 73 ms build @ src/vehicles/gen/builder.ts:183
- 71.9 ms wideOf @ src/sim/traffic.ts:475

by leaf:
- 2672.4 ms WebGL2RenderingContext.getProgramParameter @ probe.js
- 1155.4 ms getProgramParameter @ (native)
- 375.7 ms hash3 @ src/vehicles/gen/morphs.ts:8
- 374.6 ms splitAtPlanes @ src/vehicles/gen/builder.ts:466
- 184 ms make @ src/vehicles/gen/builder.ts:385
- 179.7 ms extractRegions @ src/vehicles/gen/builder.ts:371
- 103.5 ms removeChain @ node_modules/three/build/three.webgpu.js:13405
- 102.4 ms getX @ node_modules/three/build/three.core.js:17348

Long animation frames, script time:
- 4068.2 ms update @ node_modules/three/build/three.webgpu.js:5083 [user-callback]
- 163.4 ms (anon) @ src/main.ts:150 [resolve-promise]
- 143.4 ms (anon) http://localhost:45801/assets/main-BLtGweeH.js:0
- 133.9 ms (anon) @ src/audio/index.ts:182 [resolve-promise]
- 127.2 ms (anon) @ src/world/World.ts:147 [event-listener]
- 72.3 ms (anon) @ src/world/Storefronts.ts:37 [resolve-promise]

## intro

Loop sections (mean ms/frame): render submit 10.7 · player+physics+gameplay 1.4 · audio 1.2 · input+ui 0.6 · atmosphere+env 0.6 · combat bodies+fx+crowd 0.5 · traffic 0.4 · missions+companions+parked 0.4 · sim 0.3 · interiors 0.3

Worst hitches (t s into phase, rAF interval ms, loop CPU ms, top loop sections):
- t=-0.0 s · 2983.2 ms · cpu 1272.6 · render submit 1226, combat bodies+fx+crowd 23.1, player+physics+gameplay 18.3
- t=91.7 s · 366.6 ms · cpu 111.4 · traffic 74, render submit 12.8, input+ui 7.1
- t=6.9 s · 3799.8 ms · cpu 110.9 · render submit 69, player+physics+gameplay 26.7, sim 6.3
- t=91.4 s · 366.7 ms · cpu 101.1 · player+physics+gameplay 50, missions+companions+parked 28.3, render submit 10
- t=1.7 s · 399.9 ms · cpu 100.2 · player+physics+gameplay 28.2, render submit 28, sim 21
- t=1.3 s · 433.3 ms · cpu 91.4 · player+physics+gameplay 38.1, atmosphere+env 19.8, sim 11.3
- t=2.1 s · 400.1 ms · cpu 83.7 · render submit 40.4, player+physics+gameplay 30.6, sim 9
- t=36.7 s · 4483.1 ms · cpu 72.9 · render submit 62.5, audio 6.4, combat bodies+fx+crowd 0.9

Blocking shader program links (getProgramParameter > 2 ms), by object [material]:
- 43.3 ms ×2 Scene/crowd/Mesh [MeshStandardNodeMaterial]
- 21.4 ms ×1 (outside renderObject)

Worst main-thread task: 279.2 ms at t=92.4 s. By src/ owner:

All long tasks (> 50 ms), CPU samples by src/ owner:
- 222.2 ms r.renderObject @ src/render/vertexBuffers.ts:68
- 56.6 ms build @ src/physics/Physics.ts:87
- 26.1 ms walkPath @ src/sim/peds.ts:1129
- 17.4 ms checkSize @ src/main.ts:697
- 10.9 ms fixedUpdate @ src/player/PlayerController.ts:75
- 10.9 ms hash3 @ src/vehicles/gen/morphs.ts:8
- 10.9 ms addDamageMorphs @ src/vehicles/gen/morphs.ts:57
- 8.7 ms segX @ src/mission/places.ts:121
- 8.7 ms ray @ src/gameplay/scene/RapierWorldQuery.ts:17
- 7.6 ms update @ src/physics/Physics.ts:49
- 7.6 ms walk @ src/sim/peds.ts:836
- 7.6 ms step @ src/sim/index.ts:241

by leaf:
- 37 ms wasm-function[96] @ 00bc1dde
- 29.4 ms getProgramParameter @ (native)
- 26.1 ms walkPath @ src/sim/peds.ts:1129
- 17.4 ms get clientWidth @ (native)
- 14.2 ms bufferSubData @ (native)
- 12 ms build @ src/physics/Physics.ts:87
- 10.9 ms hash3 @ src/vehicles/gen/morphs.ts:8
- 9.8 ms texSubImage2D @ (native)

Long animation frames, script time:
- 4647.5 ms update @ node_modules/three/build/three.webgpu.js:5083 [user-callback]
- 395.7 ms (anon) @ src/characters/anim/AnimLibrary.ts:48 [resolve-promise]
- 197.6 ms (anon) @ src/characters/crowd/CrowdRenderer.ts:261 [event-listener]
- 148.2 ms done @ node_modules/three/build/three.webgpu.js:22331 [user-callback]
- 120.1 ms (anon) @ src/vehicles/gen/decals.ts:21 [resolve-promise]
- 114.3 ms (anon) @ src/cinematics/content.ts:11 [resolve-promise]

## dialogue

Loop sections (mean ms/frame): render submit 9.1 · player+physics+gameplay 5.3 · input+ui 4.2 · sim 4 · traffic 2.1 · missions+companions+parked 2.1 · audio 1.4 · combat bodies+fx+crowd 0.7 · atmosphere+env 0.2 · interiors 0.2

Worst hitches (t s into phase, rAF interval ms, loop CPU ms, top loop sections):
- t=8.7 s · 383.3 ms · cpu 135.2 · traffic 106.1, render submit 10.8, sim 7.2

Worst main-thread task: 223.5 ms at t=23.3 s. By src/ owner:

All long tasks (> 50 ms), CPU samples by src/ owner:
- 39.2 ms make @ src/vehicles/gen/builder.ts:385
- 32.7 ms r.renderObject @ src/render/vertexBuffers.ts:68
- 30.5 ms addDamageMorphs @ src/vehicles/gen/morphs.ts:57
- 24 ms hash3 @ src/vehicles/gen/morphs.ts:8
- 12 ms slabs @ src/gameplay/core/boxworld.ts:57
- 8.7 ms ray @ src/gameplay/scene/RapierWorldQuery.ts:17
- 6.5 ms cross @ src/mission/places.ts:72
- 6.5 ms splitAtPlanes @ src/vehicles/gen/builder.ts:466
- 4.4 ms walk @ src/sim/peds.ts:836
- 4.4 ms segX @ src/mission/places.ts:121
- 4.4 ms tubePath @ src/vehicles/gen/builder.ts:156
- 4.4 ms angleWeightedNormals @ src/vehicles/gen/builder.ts:331

by leaf:
- 38.1 ms make @ src/vehicles/gen/builder.ts:385
- 24 ms hash3 @ src/vehicles/gen/morphs.ts:8
- 13.1 ms getX @ node_modules/three/build/three.core.js:17348
- 12 ms slabs @ src/gameplay/core/boxworld.ts:57
- 6.5 ms cross @ src/mission/places.ts:72
- 6.5 ms bufferSubData @ (native)
- 6.5 ms addDamageMorphs @ src/vehicles/gen/morphs.ts:57
- 5.4 ms splitAtPlanes @ src/vehicles/gen/builder.ts:466

Long animation frames, script time:
- 387.2 ms update @ node_modules/three/build/three.webgpu.js:5083 [user-callback]

## walk

Loop sections (mean ms/frame): render submit 10 · player+physics+gameplay 6.1 · input+ui 4.6 · sim 3.4 · audio 1.8 · missions+companions+parked 1.5 · traffic 1.1 · combat bodies+fx+crowd 0.6 · atmosphere+env 0.3 · interiors 0.2

Worst hitches (t s into phase, rAF interval ms, loop CPU ms, top loop sections):
- t=13.4 s · 366.7 ms · cpu 90.4 · traffic 58.3, render submit 15.1, sim 6.2

Worst main-thread task: 272.2 ms at t=22.2 s. By src/ owner:

All long tasks (> 50 ms), CPU samples by src/ owner:
- 44.6 ms r.renderObject @ src/render/vertexBuffers.ts:68
- 28.3 ms slabs @ src/gameplay/core/boxworld.ts:57
- 10.9 ms closestOnPoly @ src/mission/places.ts:128
- 10.9 ms hash3 @ src/vehicles/gen/morphs.ts:8
- 9.8 ms addDamageMorphs @ src/vehicles/gen/morphs.ts:57
- 6.5 ms ray @ src/gameplay/scene/RapierWorldQuery.ts:17
- 5.4 ms step @ src/sim/index.ts:241
- 4.4 ms angleWeightedNormals @ src/vehicles/gen/builder.ts:331
- 3.3 ms stepPeds @ src/sim/peds.ts:709
- 3.3 ms cross @ src/mission/places.ts:72
- 3.3 ms build @ src/vehicles/gen/builder.ts:183
- 2.2 ms update @ src/physics/Physics.ts:49

by leaf:
- 28.3 ms slabs @ src/gameplay/core/boxworld.ts:57
- 10.9 ms closestOnPoly @ src/mission/places.ts:128
- 10.9 ms hash3 @ src/vehicles/gen/morphs.ts:8
- 5.4 ms step @ src/sim/index.ts:241
- 5.4 ms bindBuffer @ (native)
- 5.4 ms bufferSubData @ (native)
- 5.4 ms updateByType @ node_modules/three/build/three.webgpu.js:27090
- 4.4 ms angleWeightedNormals @ src/vehicles/gen/builder.ts:331

Long animation frames, script time:
- 405.2 ms update @ node_modules/three/build/three.webgpu.js:5083 [user-callback]

## diner

Loop sections (mean ms/frame): render submit 16.3 · player+physics+gameplay 6.1 · input+ui 5 · sim 2.7 · audio 1.5 · missions+companions+parked 1.3 · combat bodies+fx+crowd 0.6 · interiors 0.5 · traffic 0.4 · atmosphere+env 0.2

Worst hitches (t s into phase, rAF interval ms, loop CPU ms, top loop sections):
- t=4.0 s · 2949.9 ms · cpu 1455.7 · render submit 1431.6, player+physics+gameplay 7.3, input+ui 6.7

Blocking shader program links (getProgramParameter > 2 ms), by object [material]:
- 1011.1 ms ×1 Scene/interiors/interior_b3742u4/cell_shop/Mesh [MeshBasicNodeMaterial]
- 214.5 ms ×3 Scene/interiors/interior_b3742u4/door_b3742u4:street/Mesh [MeshBasicNodeMaterial]
- 4.8 ms ×1 Scene/interiors/interior_b3742u3/cell_shop/Mesh [MeshBasicNodeMaterial]
- 4.2 ms ×1 Scene/interiors/interior_b3665/cell_floor1/Mesh [MeshBasicNodeMaterial]
- 4 ms ×1 Scene/interiors/interior_b3742u2/cell_shop/Mesh [MeshBasicNodeMaterial]
- 3.7 ms ×1 Scene/interiors/interior_b4914u7/cell_shop/Mesh [MeshBasicNodeMaterial]

Worst main-thread task: 1461.6 ms at t=1.0 s. By src/ owner:
- 1361.2 ms r.renderObject @ src/render/vertexBuffers.ts:68
- 8.7 ms (anonymous) @ src/interiors/runtime/Interiors.ts:578
- 4.4 ms slabs @ src/gameplay/core/boxworld.ts:57
- 3.3 ms (anonymous) @ src/interiors/runtime/material.ts:35
- 3.3 ms (anonymous) @ src/interiors/runtime/material.ts:30
- 2.2 ms ray @ src/gameplay/scene/RapierWorldQuery.ts:17
- 2.2 ms checkSize @ src/main.ts:697
- 2.2 ms (anonymous) @ src/interiors/runtime/material.ts:40

All long tasks (> 50 ms), CPU samples by src/ owner:
- 1434.2 ms r.renderObject @ src/render/vertexBuffers.ts:68
- 49 ms slabs @ src/gameplay/core/boxworld.ts:57
- 25 ms ray @ src/gameplay/scene/RapierWorldQuery.ts:17
- 16.3 ms closestOnPoly @ src/mission/places.ts:128
- 9.8 ms (anonymous) @ src/interiors/runtime/Interiors.ts:578
- 5.4 ms checkSize @ src/main.ts:697
- 5.4 ms walk @ src/sim/peds.ts:836
- 4.4 ms update @ src/physics/Physics.ts:49
- 4.4 ms tickInterior @ src/interiors/runtime/Interiors.ts:440
- 4.4 ms nearestGreetable @ src/gameplay/index.ts:3477
- 3.3 ms (anonymous) @ src/interiors/runtime/material.ts:35
- 3.3 ms (anonymous) @ src/interiors/runtime/material.ts:30

by leaf:
- 1192.5 ms getProgramParameter @ (native)
- 49 ms slabs @ src/gameplay/core/boxworld.ts:57
- 39.2 ms build @ node_modules/three/build/three.tsl.js:1851
- 16.3 ms closestOnPoly @ src/mission/places.ts:128
- 10.9 ms generate @ node_modules/three/build/three.tsl.js:7041
- 8.7 ms wasm-function[635] @ 00bc1dde
- 6.5 ms getHash @ node_modules/three/build/three.tsl.js:1488
- 5.4 ms get clientWidth @ (native)

Long animation frames, script time:
- 2002.8 ms update @ node_modules/three/build/three.webgpu.js:5083 [user-callback]
- 7.1 ms step @ src/ui/map/MiniMap.ts:244 [user-callback]

## corwin

Loop sections (mean ms/frame): render submit 12.1 · player+physics+gameplay 10 · missions+companions+parked 4 · input+ui 3.9 · sim 3.3 · audio 2.1 · interiors 1.1 · combat bodies+fx+crowd 0.8 · atmosphere+env 0.4 · traffic 0.3

Worst hitches (t s into phase, rAF interval ms, loop CPU ms, top loop sections):
- t=0.8 s · 533.3 ms · cpu 264.2 · player+physics+gameplay 61.6, missions+companions+parked 55.5, sim 45.3
- t=1.7 s · 350 ms · cpu 126.7 · missions+companions+parked 64.4, player+physics+gameplay 28.5, render submit 16.2
- t=2.8 s · 366.6 ms · cpu 112.7 · player+physics+gameplay 44.1, input+ui 32.3, atmosphere+env 13.6
- t=3.7 s · 333.3 ms · cpu 95.9 · render submit 48.4, audio 12.8, missions+companions+parked 11.9

Blocking shader program links (getProgramParameter > 2 ms), by object [material]:
- 5.9 ms ×1 Scene/interiors/interior_b3979u1/cell_shop/Mesh [MeshBasicNodeMaterial]
- 5.9 ms ×1 Scene/interiors/interior_b499u0/cell_bulkhead/Mesh [MeshBasicNodeMaterial]
- 5.3 ms ×1 Scene/interiors/interior_b2449u2/cell_shop/Mesh [MeshBasicNodeMaterial]
- 5.2 ms ×1 Scene/interiors/interior_b2989u0/cell_bulkhead/Mesh [MeshBasicNodeMaterial]
- 4.2 ms ×1 Scene/interiors/interior_b3978/cell_bulkhead/Mesh [MeshBasicNodeMaterial]
- 3.6 ms ×1 Scene/interiors/interior_interior.corwin_lobby/cell_room#F/Mesh [MeshBasicNodeMaterial]
- 3.1 ms ×1 Scene/interiors/interior_b3978u1/cell_shop/Mesh [MeshBasicNodeMaterial]

Worst main-thread task: 268.7 ms at t=0.3 s. By src/ owner:
- 29.4 ms build @ src/physics/Physics.ts:87
- 19.6 ms r.renderObject @ src/render/vertexBuffers.ts:68
- 9.8 ms unload @ src/interiors/runtime/Interiors.ts:403
- 9.8 ms (anonymous) @ src/interiors/runtime/Interiors.ts:407
- 4.4 ms ray @ src/gameplay/scene/RapierWorldQuery.ts:17
- 4.4 ms (anonymous) @ src/physics/Physics.ts:43
- 4.4 ms slabs @ src/gameplay/core/boxworld.ts:57
- 3.3 ms spawnVehicles @ src/sim/traffic.ts:206

All long tasks (> 50 ms), CPU samples by src/ owner:
- 145.9 ms r.renderObject @ src/render/vertexBuffers.ts:68
- 78.4 ms build @ src/physics/Physics.ts:87
- 40.3 ms slabs @ src/gameplay/core/boxworld.ts:57
- 25 ms ray @ src/gameplay/scene/RapierWorldQuery.ts:17
- 9.8 ms unload @ src/interiors/runtime/Interiors.ts:403
- 9.8 ms (anonymous) @ src/interiors/runtime/Interiors.ts:407
- 9.8 ms closestOnPoly @ src/mission/places.ts:128
- 8.7 ms update @ src/physics/Physics.ts:49
- 7.6 ms airUpdate @ src/audio/world/roomTone.ts:80
- 6.5 ms layerPieces @ src/characters/build/layering.ts:16
- 5.4 ms ray @ src/gameplay/core/boxworld.ts:21
- 5.4 ms sampleAt @ src/sim/geom.ts:22

by leaf:
- 57.7 ms wasm-function[96] @ 00bc1dde
- 40.3 ms slabs @ src/gameplay/core/boxworld.ts:57
- 17.4 ms getProgramParameter @ (native)
- 12 ms build @ src/physics/Physics.ts:87
- 10.9 ms bufferSubData @ (native)
- 9.8 ms wasm-function[635] @ 00bc1dde
- 9.8 ms closestOnPoly @ src/mission/places.ts:128
- 7.6 ms airUpdate @ src/audio/world/roomTone.ts:80

Long animation frames, script time:
- 1086.2 ms update @ node_modules/three/build/three.webgpu.js:5083 [user-callback]
- 39.3 ms (anon) @ src/world/World.ts:147 [event-listener]
- 16.7 ms (anon) @ src/interiors/runtime/Interiors.ts:87 [event-listener]
- 5.7 ms (anon) @ src/characters/crowd/CrowdRenderer.ts:261 [event-listener]

## car-enter

Loop sections (mean ms/frame): render submit 413.2 · player+physics+gameplay 15.4 · combat bodies+fx+crowd 7.4 · input+ui 5.6 · audio 3.8 · sim 3.7 · missions+companions+parked 1.3 · world streaming 0.5 · interiors 0.4 · traffic 0.3

Worst hitches (t s into phase, rAF interval ms, loop CPU ms, top loop sections):
- t=9.7 s · 6249.7 ms · cpu 5699.4 · render submit 5647.6, player+physics+gameplay 32, sim 9.2
- t=0.7 s · 500 ms · cpu 186.4 · combat bodies+fx+crowd 86.5, player+physics+gameplay 33, render submit 31.2

Blocking shader program links (getProgramParameter > 2 ms), by object [material]:
- 3068.7 ms ×15 Scene/vehicle:tiverton/LOD/Group/Group/Mesh [MeshStandardNodeMaterial]
- 861.5 ms ×5 Scene/vehicle:tiverton/LOD/Group/Mesh [MeshStandardNodeMaterial]
- 630.6 ms ×2 Scene/vehicle:tiverton/LOD/Group/Group/Mesh [MeshPhysicalNodeMaterial]
- 348.7 ms ×2 Scene/vehicle:tiverton/LOD/Group/Mesh [MeshPhysicalNodeMaterial]
- 313.6 ms ×1 Scene/glass-shards [MeshStandardNodeMaterial]
- 18.9 ms ×2 vehicle:tiverton/Object3D/Object3D/LOD/Group/Mesh [MeshStandardNodeMaterial]
- 6.3 ms ×1 Scene/vehicle:tiverton/LOD/Group/plate [MeshStandardNodeMaterial]
- 3.6 ms ×1 Scene/vehicle-ground/contact-shadow [MeshBasicNodeMaterial]
- 2.5 ms ×1 Scene/vehicle:tiverton/LOD/Group/Mesh [MeshBasicNodeMaterial]

Worst main-thread task: 5708.5 ms at t=3.7 s. By src/ owner:
- 5156.4 ms r.renderObject @ src/render/vertexBuffers.ts:68
- 20.7 ms build @ src/physics/Physics.ts:87
- 3.3 ms step @ src/vehicles/physics.ts:143
- 3.3 ms ShardSystem @ src/vehicles/shards.ts:30
- 3.3 ms update @ src/characters/Character.ts:597
- 3.3 ms step @ src/sim/index.ts:241
- 2.2 ms fixed @ src/engine/Driving.ts:169
- 2.2 ms (anonymous) @ src/vehicles/physics.ts:246

All long tasks (> 50 ms), CPU samples by src/ owner:
- 5200 ms r.renderObject @ src/render/vertexBuffers.ts:68
- 68.6 ms make @ src/vehicles/gen/builder.ts:385
- 61 ms build @ src/physics/Physics.ts:87
- 29.4 ms slabs @ src/gameplay/core/boxworld.ts:57
- 28.3 ms ray @ src/gameplay/scene/RapierWorldQuery.ts:17
- 24 ms hash3 @ src/vehicles/gen/morphs.ts:8
- 18.5 ms addDamageMorphs @ src/vehicles/gen/morphs.ts:57
- 9.8 ms one @ src/vehicles/Vehicle.ts:1439
- 9.8 ms vertexTriangles @ src/vehicles/gen/builder.ts:513
- 8.7 ms Vehicle @ src/vehicles/Vehicle.ts:244
- 5.4 ms update @ src/characters/Character.ts:597
- 4.4 ms walk @ src/sim/peds.ts:836

by leaf:
- 4787.2 ms getProgramParameter @ (native)
- 65.3 ms make @ src/vehicles/gen/builder.ts:385
- 50.1 ms wasm-function[96] @ 00bc1dde
- 29.4 ms slabs @ src/gameplay/core/boxworld.ts:57
- 28.3 ms build @ node_modules/three/build/three.tsl.js:1851
- 24 ms hash3 @ src/vehicles/gen/morphs.ts:8
- 18.5 ms wasm-function[635] @ 00bc1dde
- 13.1 ms getUniformBlockIndex @ (native)

Long animation frames, script time:
- 499.1 ms update @ node_modules/three/build/three.webgpu.js:5083 [user-callback]
- 32.4 ms (anon) @ src/world/World.ts:147 [event-listener]

## drive

Loop sections (mean ms/frame): render submit 15.2 · player+physics+gameplay 3.6 · sim 2.8 · audio 2 · missions+companions+parked 1.6 · input+ui 1.1 · combat bodies+fx+crowd 0.7 · traffic 0.3 · atmosphere+env 0.2 · interiors 0.2

Worst hitches (t s into phase, rAF interval ms, loop CPU ms, top loop sections):
- t=1.9 s · 550 ms · cpu 340.7 · render submit 300.1, player+physics+gameplay 31.9, audio 4.2
- t=1.4 s · 599.9 ms · cpu 315.3 · render submit 294.6, audio 11, sim 3.9

Blocking shader program links (getProgramParameter > 2 ms), by object [material]:
- 139.9 ms ×4 Scene/vehicle:tiverton/LOD/Group/Mesh [MeshStandardNodeMaterial]
- 2.5 ms ×1 Scene/vehicle:tiverton/LOD/Group/Group/Mesh [MeshStandardNodeMaterial]

Worst main-thread task: 343.4 ms at t=1.4 s. By src/ owner:
- 279.9 ms r.renderObject @ src/render/vertexBuffers.ts:68
- 10.9 ms ensureDentGeo @ src/vehicles/Vehicle.ts:1386
- 8.7 ms partialNormals @ src/vehicles/gen/builder.ts:532
- 8.7 ms vertexTriangles @ src/vehicles/gen/builder.ts:513
- 2.2 ms update @ src/physics/Physics.ts:49
- 2.2 ms loop @ src/audio/synth/live.ts:38
- 1.1 ms slowUpdate @ src/ui/hud/GameHud.ts:243
- 1.1 ms displaceDent @ src/vehicles/Vehicle.ts:1420

All long tasks (> 50 ms), CPU samples by src/ owner:
- 557.6 ms r.renderObject @ src/render/vertexBuffers.ts:68
- 10.9 ms ensureDentGeo @ src/vehicles/Vehicle.ts:1386
- 8.7 ms partialNormals @ src/vehicles/gen/builder.ts:532
- 8.7 ms vertexTriangles @ src/vehicles/gen/builder.ts:513
- 5.4 ms slabs @ src/gameplay/core/boxworld.ts:57
- 4.4 ms draw @ src/ui/map/MiniMap.ts:158
- 4.4 ms update @ src/physics/Physics.ts:49
- 4.4 ms closestOnPoly @ src/mission/places.ts:128
- 3.3 ms cross @ src/mission/places.ts:72
- 3.3 ms checkSize @ src/main.ts:697
- 3.3 ms ray @ src/gameplay/scene/RapierWorldQuery.ts:17
- 2.2 ms stepVehicles @ src/sim/traffic.ts:1039

by leaf:
- 140.5 ms getProgramParameter @ (native)
- 74.1 ms build @ node_modules/three/build/three.tsl.js:1851
- 31.6 ms (anonymous) @ node_modules/three/build/three.tsl.js:25251
- 26.1 ms getDataFromNode @ node_modules/three/build/three.webgpu.js:14596
- 9.8 ms _getChildren @ node_modules/three/build/three.tsl.js:1356
- 8.7 ms setData @ node_modules/three/build/three.webgpu.js:11639
- 8.7 ms getNodeFromHash @ node_modules/three/build/three.webgpu.js:13471
- 8.7 ms copy @ node_modules/three/build/three.core.js:17129

Long animation frames, script time:
- 6486.7 ms update @ node_modules/three/build/three.webgpu.js:5083 [user-callback]
- 32.4 ms (anon) @ src/vehicles/assets.ts:121 [event-listener]
- 31.6 ms (anon) @ src/audio/vehicles/engineGrains.ts:48 [resolve-promise]

## crowd

Loop sections (mean ms/frame): render submit 11.4 · player+physics+gameplay 10.8 · input+ui 7.3 · missions+companions+parked 5.1 · sim 2.4 · combat bodies+fx+crowd 1.9 · audio 1.8 · interiors 0.3 · atmosphere+env 0.2 · traffic 0.2

Worst hitches (t s into phase, rAF interval ms, loop CPU ms, top loop sections):
- t=0.8 s · 483.3 ms · cpu 283.4 · missions+companions+parked 204.8, render submit 25.4, player+physics+gameplay 13.7
- t=4.1 s · 399.9 ms · cpu 167.2 · combat bodies+fx+crowd 60.4, render submit 47.3, player+physics+gameplay 32.9
- t=6.2 s · 450 ms · cpu 123.8 · render submit 59.8, player+physics+gameplay 43.1, input+ui 8.5
- t=1.5 s · 366.7 ms · cpu 100.9 · missions+companions+parked 57.9, player+physics+gameplay 21.8, render submit 9.1

Blocking shader program links (getProgramParameter > 2 ms), by object [material]:
- 42.3 ms ×1 Scene/interiors/interior_b4387u3/cell_shop/Mesh [MeshBasicNodeMaterial]
- 7.9 ms ×1 Scene/interiors/interior_b4387u0/cell_shop/Mesh [MeshBasicNodeMaterial]
- 5.2 ms ×1 Scene/interiors/interior_b4387u5/cell_shop/Mesh [MeshBasicNodeMaterial]
- 4 ms ×1 Scene/interiors/interior_b4387u4/cell_shop/Mesh [MeshBasicNodeMaterial]
- 3.6 ms ×1 Scene/interiors/interior_b4387u2/cell_shop/Mesh [MeshBasicNodeMaterial]
- 3.2 ms ×1 Scene/interiors/interior_b4387u1/cell_shop/Mesh [MeshBasicNodeMaterial]

Worst main-thread task: 286.4 ms at t=0.3 s. By src/ owner:
- 65.3 ms addDamageMorphs @ src/vehicles/gen/morphs.ts:57
- 16.3 ms extractRegions @ src/vehicles/gen/builder.ts:371
- 12 ms r.renderObject @ src/render/vertexBuffers.ts:68
- 8.7 ms splitAtPlanes @ src/vehicles/gen/builder.ts:466
- 5.4 ms hash3 @ src/vehicles/gen/morphs.ts:8
- 5.4 ms setAgents @ src/characters/crowd/CrowdRenderer.ts:527
- 4.4 ms grid @ src/vehicles/gen/builder.ts:63
- 3.3 ms slabs @ src/gameplay/core/boxworld.ts:57

All long tasks (> 50 ms), CPU samples by src/ owner:
- 209.1 ms r.renderObject @ src/render/vertexBuffers.ts:68
- 145.9 ms slabs @ src/gameplay/core/boxworld.ts:57
- 110 ms build @ src/physics/Physics.ts:87
- 65.3 ms addDamageMorphs @ src/vehicles/gen/morphs.ts:57
- 38.1 ms ray @ src/gameplay/scene/RapierWorldQuery.ts:17
- 16.3 ms extractRegions @ src/vehicles/gen/builder.ts:371
- 13.1 ms ray @ src/gameplay/core/boxworld.ts:21
- 10.9 ms assemble @ src/characters/build/assemble.ts:45
- 9.8 ms closestOnPoly @ src/mission/places.ts:128
- 8.7 ms splitAtPlanes @ src/vehicles/gen/builder.ts:466
- 8.7 ms evaluate @ src/characters/body/BodyModel.ts:103
- 8.7 ms emitPiece @ src/characters/build/garments.ts:683

by leaf:
- 145.9 ms slabs @ src/gameplay/core/boxworld.ts:57
- 90.4 ms wasm-function[96] @ 00bc1dde
- 55.5 ms getProgramParameter @ (native)
- 41.4 ms getX @ node_modules/three/build/three.core.js:17348
- 18.5 ms bufferSubData @ (native)
- 16.3 ms wasm-function[635] @ 00bc1dde
- 16.3 ms extractRegions @ src/vehicles/gen/builder.ts:371
- 13.1 ms ray @ src/gameplay/core/boxworld.ts:21

Long animation frames, script time:
- 1444.2 ms update @ node_modules/three/build/three.webgpu.js:5083 [user-callback]
- 51.6 ms (anon) @ src/world/World.ts:147 [event-listener]

