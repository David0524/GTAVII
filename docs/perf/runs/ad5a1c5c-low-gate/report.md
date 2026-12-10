# Perf run ad5a1c5c · low · webgl2

2026-12-10T04:57:02.979Z · seed 1974 · SwiftShader (relative numbers only)

| phase | s | frames | loop CPU p50 / p95 / p99 / worst ms | CPU hitches | long tasks (n / worst ms, effective) | shader link waits (n / ms) | GC n / total / worst ms | heap MB start→end (max) | rAF interval p50 / worst ms |
|---|---|---|---|---|---|---|---|---|---|
| boot | 15.5 | 48 | 139.8 / 2228.5 / 2228.5 / **2228.5** | 4 | 10 / 2233.3 | 40 / 3954.1 | 73 / 234.8 / 23.6 | 117.76→417.9 (417.9) | 16.7 / 4083.2 |
| intro | 92.5 | 332 | 11.6 / 31.4 / 94.5 / **162.6** | 17 | 15 / 184.3 | 2 / 52.8 | 25 / 161.3 / 42.2 | 321.43→299.01 (414.55) | 249.9 / 4916.4 |
| dialogue | 22.9 | 88 | 21.9 / 39.4 / 108.6 / **110.5** | 2 | 3 / 260.1 | 0 / 0 | 37 / 42.7 / 3.7 | 304.94→317.2 (341.38) | 266.6 / 449.9 |
| walk | 22.2 | 86 | 22.1 / 34.3 / 36.9 / **78.3** | 1 | 2 / 243.5 | 0 / 0 | 35 / 30.6 / 1.7 | 340.49→333.29 (347.77) | 266.6 / 516.6 |
| diner | 18.4 | 63 | 26.9 / 52.7 / 59 / **1317.2** | 1 | 7 / 1321.8 | 9 / 1181 | 22 / 51.4 / 14.6 | 332.97→339.73 (363.15) | 250 / 2699.9 |
| corwin | 14.3 | 53 | 28.4 / 102.5 / 249.8 / **418.5** | 5 | 11 / 420.1 | 7 / 43.9 | 26 / 110.9 / 38.9 | 351.12→440.58 (440.58) | 250 / 650.1 |
| car-enter | 13.4 | 12 | 59.6 / 204.1 / 8372.2 / **8372.2** | 2 | 12 / 8383 | 35 / 7730.4 | 12 / 57.4 / 18.2 | 420.53→525.03 (525.03) | 383.4 / 9549.6 |
| drive | 24.9 | 74 | 24.8 / 48 / 71.8 / **3124.5** | 1 | 9 / 3132.7 | 18 / 2595.4 | 14 / 87.2 / 35.6 | 522.71→624.3 (635.99) | 283.3 / 3966.5 |
| crowd | 20.9 | 70 | 33.7 / 117.4 / 189.3 / **255.1** | 4 | 10 / 256.1 | 6 / 29.1 | 42 / 115.8 / 45.9 | 645.36→510.7 (645.36) | 299.9 / 600.1 |

## boot

Loop sections (mean ms/frame): render submit 536.7 · traffic 210.6 · player+physics+gameplay 25.2 · missions+companions+parked 16.8 · sim 10.3 · combat bodies+fx+crowd 4.7 · input+ui 1.2 · atmosphere+env 1.1 · audio 1 · traffic: car lights 0.5

Worst hitches (t s into phase, rAF interval ms, loop CPU ms, top loop sections):
- t=11.1 s · 3383.3 ms · cpu 2228.5 · traffic 1894, render submit 161.5, missions+companions+parked 136.5
- t=5.1 s · 2083.3 ms · cpu 2012.8 · render submit 2005.5, input+ui 3.8, audio 1.8
- t=15.6 s · 4083.2 ms · cpu 1897.5 · render submit 1823.4, combat bodies+fx+crowd 38.5, player+physics+gameplay 29
- t=3.0 s · 1683.3 ms · cpu 749.8 · render submit 672.6, player+physics+gameplay 66.6, atmosphere+env 5

Blocking shader program links (getProgramParameter > 2 ms), by object [material]:
- 1731.1 ms ×1 Scene/combatants/character:npc.beat_cop:11475/hair [MeshPhysicalNodeMaterial]
- 1244.7 ms ×1 Scene/world/chunk_-1_-1/Group/plugs [MeshStandardNodeMaterial]
- 555.2 ms ×1 Scene/world/chunk_-1_-1/Group/spill [MeshBasicNodeMaterial]
- 82.2 ms ×3 Scene/parks/Mesh [MeshStandardNodeMaterial]
- 41.2 ms ×1 Scene/streetFurniture/osmSignals/signalPoles [MeshStandardMaterial]
- 34.5 ms ×2 Scene/vehicle-traffic/Mesh [MeshStandardNodeMaterial]
- 21.7 ms ×1 Scene/Mesh [NodeMaterial]
- 19.2 ms ×2 RTT [RTT]
- 18.7 ms ×1 Scene/world/chunk_-1_-1/Group/buildings [MeshStandardNodeMaterial]
- 18 ms ×1 Scene/world/chunk_-1_-1/Group/detail [MeshStandardNodeMaterial]

Worst main-thread task: 2233.3 ms at t=7.8 s. By src/ owner:
- 439.7 ms splitAtPlanes @ src/vehicles/gen/builder.ts:466
- 380.8 ms hash3 @ src/vehicles/gen/morphs.ts:8
- 282.6 ms addDamageMorphs @ src/vehicles/gen/morphs.ts:57
- 184.4 ms make @ src/vehicles/gen/builder.ts:385
- 156 ms r.renderObject @ src/render/vertexBuffers.ts:68
- 146.2 ms extractRegions @ src/vehicles/gen/builder.ts:371
- 92.7 ms weldNormals @ src/vehicles/gen/builder.ts:233
- 77.5 ms generate @ src/vehicles/gen/body.ts:66

All long tasks (> 50 ms), CPU samples by src/ owner:
- 2890.1 ms r.renderObject @ src/render/vertexBuffers.ts:68
- 439.7 ms splitAtPlanes @ src/vehicles/gen/builder.ts:466
- 380.8 ms hash3 @ src/vehicles/gen/morphs.ts:8
- 282.6 ms addDamageMorphs @ src/vehicles/gen/morphs.ts:57
- 184.4 ms make @ src/vehicles/gen/builder.ts:385
- 146.2 ms extractRegions @ src/vehicles/gen/builder.ts:371
- 100.4 ms build @ src/physics/Physics.ts:87
- 92.7 ms weldNormals @ src/vehicles/gen/builder.ts:233
- 77.5 ms generate @ src/vehicles/gen/body.ts:66
- 65.5 ms update @ src/physics/Physics.ts:49
- 65.5 ms splitForInstancing @ src/vehicles/traffic.ts:20
- 60 ms build @ src/vehicles/gen/builder.ts:183

by leaf:
- 2086 ms WebGL2RenderingContext.getProgramParameter @ probe.js
- 416.8 ms splitAtPlanes @ src/vehicles/gen/builder.ts:466
- 380.8 ms hash3 @ src/vehicles/gen/morphs.ts:8
- 158.2 ms make @ src/vehicles/gen/builder.ts:385
- 126.6 ms extractRegions @ src/vehicles/gen/builder.ts:371
- 115.6 ms removeChain @ node_modules/three/build/three.webgpu.js:13405
- 92.7 ms weldNormals @ src/vehicles/gen/builder.ts:233
- 78.6 ms addDamageMorphs @ src/vehicles/gen/morphs.ts:57

Long animation frames, script time:
- 3196 ms update @ node_modules/three/build/three.webgpu.js:5083 [user-callback]
- 138.7 ms (anon) @ src/audio/index.ts:182 [resolve-promise]
- 138.4 ms (anon) @ src/world/World.ts:147 [event-listener]
- 130.8 ms (anon) @ src/main.ts:150 [resolve-promise]
- 118 ms (anon) http://localhost:36097/assets/main-korJwxVD.js:0
- 79.3 ms (anon) @ src/audio/core/runtime.ts:39 [resolve-promise]

## intro

Loop sections (mean ms/frame): render submit 8.7 · player+physics+gameplay 1.7 · audio 1.5 · input+ui 0.7 · atmosphere+env 0.7 · missions+companions+parked 0.5 · combat bodies+fx+crowd 0.5 · sim 0.3 · traffic 0.3 · interiors 0.3

Worst hitches (t s into phase, rAF interval ms, loop CPU ms, top loop sections):
- t=8.1 s · 4916.4 ms · cpu 162.6 · render submit 115.8, player+physics+gameplay 21.8, sim 11.6
- t=2.0 s · 533.3 ms · cpu 160.5 · player+physics+gameplay 81.7, render submit 52.8, sim 13.9
- t=39.7 s · 4133.1 ms · cpu 104.7 · render submit 95.1, audio 5.3, combat bodies+fx+crowd 1.1
- t=91.6 s · 333.4 ms · cpu 94.5 · player+physics+gameplay 40.5, missions+companions+parked 37, render submit 9.1
- t=0.3 s · 333.3 ms · cpu 88 · player+physics+gameplay 48.6, render submit 21.7, sim 10.1
- t=1.5 s · 466.6 ms · cpu 66.2 · player+physics+gameplay 43.4, render submit 12.1, sim 5.1
- t=92.4 s · 333.3 ms · cpu 58.5 · input+ui 25.3, sim 9.4, player+physics+gameplay 8.3
- t=1.0 s · 450.1 ms · cpu 56.9 · render submit 25.6, player+physics+gameplay 16.2, sim 4.9

Blocking shader program links (getProgramParameter > 2 ms), by object [material]:
- 52.8 ms ×2 Scene/crowd/Mesh [MeshStandardNodeMaterial]

Worst main-thread task: 184.3 ms at t=92.4 s. By src/ owner:

All long tasks (> 50 ms), CPU samples by src/ owner:
- 281.5 ms r.renderObject @ src/render/vertexBuffers.ts:68
- 64.4 ms build @ src/physics/Physics.ts:87
- 33.8 ms sync @ src/physics/Physics.ts:60
- 26.2 ms walkPath @ src/sim/peds.ts:1129
- 12 ms checkSize @ src/main.ts:697
- 10.9 ms separatePeds @ src/sim/peds.ts:93
- 7.6 ms walk @ src/sim/peds.ts:836
- 7.6 ms fixedUpdate @ src/player/PlayerController.ts:75
- 7.6 ms setAgents @ src/characters/crowd/CrowdRenderer.ts:527
- 7.6 ms cross @ src/mission/places.ts:72
- 7.6 ms book @ src/gameplay/meta/notebook.ts:66
- 6.5 ms step @ src/sim/index.ts:241

by leaf:
- 63.3 ms wasm-function[96] @ 00bc1dde
- 33.8 ms getProgramParameter @ (native)
- 26.2 ms walkPath @ src/sim/peds.ts:1129
- 17.5 ms bufferSubData @ (native)
- 16.4 ms texSubImage2D @ (native)
- 13.1 ms build @ src/physics/Physics.ts:87
- 12 ms get clientWidth @ (native)
- 10.9 ms separatePeds @ src/sim/peds.ts:93

Long animation frames, script time:
- 5489.9 ms update @ node_modules/three/build/three.webgpu.js:5083 [user-callback]
- 437.6 ms (anon) @ src/characters/crowd/CrowdRenderer.ts:261 [event-listener]
- 435.4 ms (anon) @ src/characters/anim/AnimLibrary.ts:48 [resolve-promise]
- 113 ms done @ node_modules/three/build/three.webgpu.js:22331 [user-callback]
- 109.9 ms (anon) @ src/cinematics/content.ts:11 [resolve-promise]
- 94.9 ms (anon) @ src/vehicles/gen/decals.ts:21 [resolve-promise]

## dialogue

Loop sections (mean ms/frame): render submit 7.9 · player+physics+gameplay 4.6 · input+ui 3.6 · sim 3.2 · traffic 1.9 · missions+companions+parked 1.9 · audio 1 · combat bodies+fx+crowd 0.6 · interiors 0.3 · atmosphere+env 0.2

Worst hitches (t s into phase, rAF interval ms, loop CPU ms, top loop sections):
- t=0.6 s · 349.9 ms · cpu 110.5 · traffic 60, missions+companions+parked 17.4, render submit 12.5
- t=8.2 s · 350 ms · cpu 108.6 · traffic 82.9, render submit 10.4, input+ui 5.5

Worst main-thread task: 260.1 ms at t=23.0 s. By src/ owner:

All long tasks (> 50 ms), CPU samples by src/ owner:
- 41.5 ms extractRegions @ src/vehicles/gen/builder.ts:371
- 34.9 ms make @ src/vehicles/gen/builder.ts:385
- 26.2 ms hash3 @ src/vehicles/gen/morphs.ts:8
- 25.1 ms addDamageMorphs @ src/vehicles/gen/morphs.ts:57
- 20.7 ms r.renderObject @ src/render/vertexBuffers.ts:68
- 8.7 ms weldNormals @ src/vehicles/gen/builder.ts:233
- 5.5 ms cross @ src/mission/places.ts:72
- 5.5 ms closestOnPoly @ src/mission/places.ts:128
- 4.4 ms ray @ src/gameplay/scene/RapierWorldQuery.ts:17
- 4.4 ms generate @ src/vehicles/gen/body.ts:66
- 3.3 ms stepVehicles @ src/sim/traffic.ts:1039
- 3.3 ms section @ src/vehicles/gen/body.ts:166

by leaf:
- 41.5 ms extractRegions @ src/vehicles/gen/builder.ts:371
- 34.9 ms make @ src/vehicles/gen/builder.ts:385
- 26.2 ms hash3 @ src/vehicles/gen/morphs.ts:8
- 8.7 ms weldNormals @ src/vehicles/gen/builder.ts:233
- 6.5 ms addDamageMorphs @ src/vehicles/gen/morphs.ts:57
- 5.5 ms cross @ src/mission/places.ts:72
- 5.5 ms closestOnPoly @ src/mission/places.ts:128
- 5.5 ms setXYZ @ node_modules/three/build/three.core.js:17509

Long animation frames, script time:
- 352.1 ms update @ node_modules/three/build/three.webgpu.js:5083 [user-callback]

## walk

Loop sections (mean ms/frame): render submit 7.5 · player+physics+gameplay 5.4 · input+ui 4.1 · sim 2.4 · audio 1.6 · missions+companions+parked 1.3 · traffic 0.8 · combat bodies+fx+crowd 0.5 · atmosphere+env 0.2 · interiors 0.2

Worst hitches (t s into phase, rAF interval ms, loop CPU ms, top loop sections):
- t=21.9 s · 316.7 ms · cpu 78.3 · traffic 46.8, render submit 16.6, player+physics+gameplay 4.4

Worst main-thread task: 243.5 ms at t=22.2 s. By src/ owner:

All long tasks (> 50 ms), CPU samples by src/ owner:
- 17.5 ms splitForInstancing @ src/vehicles/traffic.ts:20
- 12 ms hash3 @ src/vehicles/gen/morphs.ts:8
- 10.9 ms r.renderObject @ src/render/vertexBuffers.ts:68
- 8.7 ms addDamageMorphs @ src/vehicles/gen/morphs.ts:57
- 6.5 ms slabs @ src/gameplay/core/boxworld.ts:57
- 3.3 ms build @ src/vehicles/gen/builder.ts:183
- 3.3 ms angleWeightedNormals @ src/vehicles/gen/builder.ts:331
- 2.2 ms box @ src/vehicles/gen/builder.ts:126
- 2.2 ms weldNormals @ src/vehicles/gen/builder.ts:233
- 1.1 ms drawWorldOverlay @ src/ui/map/MiniMap.ts:249
- 1.1 ms armFree @ src/camera/ThirdPersonCamera.ts:275
- 1.1 ms (anonymous) @ src/sim/peds.ts:941

by leaf:
- 17.5 ms splitForInstancing @ src/vehicles/traffic.ts:20
- 12 ms hash3 @ src/vehicles/gen/morphs.ts:8
- 6.5 ms slabs @ src/gameplay/core/boxworld.ts:57
- 3.3 ms angleWeightedNormals @ src/vehicles/gen/builder.ts:331
- 2.2 ms Float32BufferAttribute @ node_modules/three/build/three.core.js:17991
- 2.2 ms build @ src/vehicles/gen/builder.ts:183
- 2.2 ms weldNormals @ src/vehicles/gen/builder.ts:233
- 2.2 ms setXYZ @ node_modules/three/build/three.core.js:17509

Long animation frames, script time:
- 22.7 ms update @ node_modules/three/build/three.webgpu.js:5083 [user-callback]

## diner

Loop sections (mean ms/frame): render submit 31.4 · player+physics+gameplay 5.3 · input+ui 3.7 · sim 3.3 · audio 2.4 · missions+companions+parked 1.8 · combat bodies+fx+crowd 1 · interiors 0.6 · traffic 0.3 · atmosphere+env 0.2

Worst hitches (t s into phase, rAF interval ms, loop CPU ms, top loop sections):
- t=3.3 s · 2699.9 ms · cpu 1317.2 · render submit 1300.4, combat bodies+fx+crowd 3.9, sim 3.8

Blocking shader program links (getProgramParameter > 2 ms), by object [material]:
- 1137 ms ×3 Scene/interiors/interior_b3742/door_b3742:street/Mesh [MeshBasicNodeMaterial]
- 24.2 ms ×1 Scene/interiors/interior_b3742u4/cell_shop/Mesh [MeshBasicNodeMaterial]
- 4.1 ms ×1 Scene/interiors/interior_b3665/cell_floor1/Mesh [MeshBasicNodeMaterial]
- 4 ms ×1 Scene/interiors/interior_b3665u1/cell_shop/Mesh [MeshBasicNodeMaterial]
- 4 ms ×1 Scene/interiors/interior_b3367/cell_floor1/Mesh [MeshBasicNodeMaterial]
- 3.9 ms ×1 Scene/interiors/interior_b3554/cell_floor1/Mesh [MeshBasicNodeMaterial]
- 3.8 ms ×1 Scene/interiors/interior_b3554u1/cell_shop/Mesh [MeshBasicNodeMaterial]

Worst main-thread task: 1321.8 ms at t=0.6 s. By src/ owner:
- 1262.3 ms r.renderObject @ src/render/vertexBuffers.ts:68
- 7.6 ms (anonymous) @ src/interiors/runtime/Interiors.ts:578
- 5.5 ms (anonymous) @ src/interiors/runtime/material.ts:30
- 3.3 ms (anonymous) @ src/interiors/runtime/material.ts:35
- 2.2 ms draw @ src/vehicles/traffic.ts:248
- 1.1 ms tackleTarget @ src/gameplay/index.ts:3752
- 1.1 ms update @ src/ui/hud/ContextPrompt.ts:48
- 1.1 ms update @ src/ui/hud/GameHud.ts:189

All long tasks (> 50 ms), CPU samples by src/ owner:
- 1325.6 ms r.renderObject @ src/render/vertexBuffers.ts:68
- 15.3 ms slabs @ src/gameplay/core/boxworld.ts:57
- 13.1 ms ray @ src/gameplay/scene/RapierWorldQuery.ts:17
- 7.6 ms (anonymous) @ src/interiors/runtime/Interiors.ts:578
- 6.5 ms airUpdate @ src/audio/world/roomTone.ts:80
- 5.5 ms checkSize @ src/main.ts:697
- 5.5 ms (anonymous) @ src/interiors/runtime/material.ts:30
- 4.4 ms update @ src/physics/Physics.ts:49
- 3.3 ms step @ src/sim/index.ts:241
- 3.3 ms (anonymous) @ src/interiors/runtime/material.ts:35
- 3.3 ms fixedUpdate @ src/player/PlayerController.ts:75
- 3.3 ms update @ src/interiors/runtime/Interiors.ts:119

by leaf:
- 1117.2 ms getProgramParameter @ (native)
- 17.5 ms build @ node_modules/three/build/three.tsl.js:1851
- 15.3 ms slabs @ src/gameplay/core/boxworld.ts:57
- 7.6 ms setData @ node_modules/three/build/three.webgpu.js:11639
- 7.6 ms wasm-function[635] @ 00bc1dde
- 7.6 ms bufferSubData @ (native)
- 6.5 ms call @ node_modules/three/build/three.tsl.js:3792
- 6.5 ms _getChildren @ node_modules/three/build/three.tsl.js:1356

Long animation frames, script time:
- 1841.8 ms update @ node_modules/three/build/three.webgpu.js:5083 [user-callback]
- 23.9 ms (anon) @ src/interiors/runtime/Interiors.ts:87 [event-listener]

## corwin

Loop sections (mean ms/frame): render submit 12.5 · player+physics+gameplay 11.5 · input+ui 5.3 · sim 4.2 · missions+companions+parked 4 · traffic 3.8 · audio 2.6 · interiors 1 · combat bodies+fx+crowd 0.7 · atmosphere+env 0.2

Worst hitches (t s into phase, rAF interval ms, loop CPU ms, top loop sections):
- t=0.9 s · 650.1 ms · cpu 418.5 · traffic 186.3, player+physics+gameplay 62.6, sim 61.8
- t=2.0 s · 500 ms · cpu 249.8 · missions+companions+parked 121.6, player+physics+gameplay 50.6, render submit 31.4
- t=2.8 s · 450 ms · cpu 153.7 · player+physics+gameplay 44.3, render submit 44.2, input+ui 40.4
- t=3.9 s · 433.3 ms · cpu 102.5 · render submit 40.2, player+physics+gameplay 26.4, audio 17
- t=3.2 s · 366.6 ms · cpu 89.8 · player+physics+gameplay 41.6, audio 17, input+ui 15

Blocking shader program links (getProgramParameter > 2 ms), by object [material]:
- 9.3 ms ×1 Scene/interiors/interior_b3978u1/cell_shop/Mesh [MeshBasicNodeMaterial]
- 7.6 ms ×1 Scene/interiors/interior_b3979u1/cell_shop/Mesh [MeshBasicNodeMaterial]
- 6.3 ms ×1 Scene/interiors/interior_b499u0/cell_bulkhead/Mesh [MeshBasicNodeMaterial]
- 6 ms ×1 Scene/interiors/interior_b3978/cell_bulkhead/Mesh [MeshBasicNodeMaterial]
- 5.8 ms ×1 Scene/interiors/interior_b2449u2/cell_shop/Mesh [MeshBasicNodeMaterial]
- 5.2 ms ×1 Scene/interiors/interior_interior.corwin_lobby/cell_room#F/Mesh [MeshBasicNodeMaterial]
- 3.7 ms ×1 Scene/interiors/interior_b2989u0/cell_bulkhead/Mesh [MeshBasicNodeMaterial]

Worst main-thread task: 420.1 ms at t=0.3 s. By src/ owner:
- 26.2 ms build @ src/physics/Physics.ts:87
- 21.8 ms r.renderObject @ src/render/vertexBuffers.ts:68
- 16.4 ms (anonymous) @ src/interiors/runtime/Interiors.ts:407
- 15.3 ms addDamageMorphs @ src/vehicles/gen/morphs.ts:57
- 9.8 ms hash3 @ src/vehicles/gen/morphs.ts:8
- 5.5 ms slabs @ src/gameplay/core/boxworld.ts:57
- 5.5 ms (anonymous) @ src/vehicles/gen/body.ts:181
- 5.5 ms ring @ src/vehicles/gen/body.ts:423

All long tasks (> 50 ms), CPU samples by src/ owner:
- 157.1 ms r.renderObject @ src/render/vertexBuffers.ts:68
- 134.2 ms build @ src/physics/Physics.ts:87
- 56.7 ms slabs @ src/gameplay/core/boxworld.ts:57
- 25.1 ms ray @ src/gameplay/scene/RapierWorldQuery.ts:17
- 16.4 ms (anonymous) @ src/interiors/runtime/Interiors.ts:407
- 15.3 ms addDamageMorphs @ src/vehicles/gen/morphs.ts:57
- 9.8 ms hash3 @ src/vehicles/gen/morphs.ts:8
- 9.8 ms closestOnPoly @ src/mission/places.ts:128
- 8.7 ms ray @ src/gameplay/core/boxworld.ts:21
- 6.5 ms step @ src/sim/index.ts:241
- 6.5 ms checkSize @ src/main.ts:697
- 6.5 ms (anonymous) @ src/main.ts:1150

by leaf:
- 102.6 ms wasm-function[96] @ 00bc1dde
- 56.7 ms slabs @ src/gameplay/core/boxworld.ts:57
- 22.9 ms getProgramParameter @ (native)
- 16.4 ms build @ src/physics/Physics.ts:87
- 9.8 ms wasm-function[635] @ 00bc1dde
- 9.8 ms hash3 @ src/vehicles/gen/morphs.ts:8
- 9.8 ms bufferSubData @ (native)
- 9.8 ms closestOnPoly @ src/mission/places.ts:128

Long animation frames, script time:
- 1397 ms update @ node_modules/three/build/three.webgpu.js:5083 [user-callback]
- 52.3 ms (anon) @ src/world/World.ts:147 [event-listener]
- 11.4 ms (anon) @ src/interiors/runtime/Interiors.ts:87 [event-listener]
- 6.8 ms (anon) @ src/characters/crowd/CrowdRenderer.ts:261 [event-listener]

## car-enter

Loop sections (mean ms/frame): render submit 710.6 · player+physics+gameplay 22.4 · combat bodies+fx+crowd 9.3 · input+ui 7 · sim 6.1 · audio 4.9 · missions+companions+parked 1.9 · world streaming 0.7 · interiors 0.6 · traffic 0.4

Worst hitches (t s into phase, rAF interval ms, loop CPU ms, top loop sections):
- t=13.0 s · 9549.6 ms · cpu 8372.2 · render submit 8343.3, player+physics+gameplay 13.1, audio 6.4
- t=0.8 s · 616.6 ms · cpu 204.1 · combat bodies+fx+crowd 91, render submit 47.7, sim 22.7

Blocking shader program links (getProgramParameter > 2 ms), by object [material]:
- 5320.9 ms ×19 Scene/vehicle:bancroft/LOD/Group/Group/Mesh [MeshStandardNodeMaterial]
- 992.3 ms ×5 Scene/vehicle:bancroft/LOD/Group/Mesh [MeshStandardNodeMaterial]
- 520.7 ms ×3 Scene/vehicle:bancroft/LOD/Group/Group/Mesh [MeshPhysicalNodeMaterial]
- 516.7 ms ×2 Scene/vehicle:bancroft/LOD/Group/Mesh [MeshPhysicalNodeMaterial]
- 282.3 ms ×1 Scene/glass-shards [MeshStandardNodeMaterial]
- 42 ms ×2 vehicle:bancroft/Object3D/Object3D/LOD/Group/Mesh [MeshStandardNodeMaterial]
- 27.9 ms ×1 Scene/vehicle-ground/contact-shadow [MeshBasicNodeMaterial]
- 14.1 ms ×1 Scene/vehicle:bancroft/LOD/Group/Mesh [MeshBasicNodeMaterial]
- 13.5 ms ×1 Scene/vehicle:bancroft/LOD/Group/plate [MeshStandardNodeMaterial]

Worst main-thread task: 8383 ms at t=3.7 s. By src/ owner:
- 7369.7 ms r.renderObject @ src/render/vertexBuffers.ts:68
- 4.4 ms step @ src/vehicles/physics.ts:143
- 3.3 ms ShardSystem @ src/vehicles/shards.ts:30
- 3.3 ms update @ src/characters/Character.ts:597
- 2.2 ms updateLightsAndFx @ src/vehicles/Vehicle.ts:1872
- 2.2 ms update @ src/physics/Physics.ts:49
- 2.2 ms stepVehicles @ src/sim/traffic.ts:1039
- 2.2 ms stepPeds @ src/sim/peds.ts:709

All long tasks (> 50 ms), CPU samples by src/ owner:
- 7461.3 ms r.renderObject @ src/render/vertexBuffers.ts:68
- 85.1 ms build @ src/physics/Physics.ts:87
- 39.3 ms slabs @ src/gameplay/core/boxworld.ts:57
- 34.9 ms make @ src/vehicles/gen/builder.ts:385
- 29.5 ms ray @ src/gameplay/scene/RapierWorldQuery.ts:17
- 29.5 ms hash3 @ src/vehicles/gen/morphs.ts:8
- 14.2 ms splitAtPlanes @ src/vehicles/gen/builder.ts:466
- 13.1 ms addDamageMorphs @ src/vehicles/gen/morphs.ts:57
- 9.8 ms Vehicle @ src/vehicles/Vehicle.ts:244
- 8.7 ms walk @ src/sim/peds.ts:836
- 8.7 ms stepPeds @ src/sim/peds.ts:709
- 7.6 ms update @ src/physics/Physics.ts:49

by leaf:
- 6883.1 ms getProgramParameter @ (native)
- 70.9 ms wasm-function[96] @ 00bc1dde
- 68.7 ms build @ node_modules/three/build/three.tsl.js:1851
- 39.3 ms slabs @ src/gameplay/core/boxworld.ts:57
- 31.6 ms make @ src/vehicles/gen/builder.ts:385
- 29.5 ms hash3 @ src/vehicles/gen/morphs.ts:8
- 19.6 ms getUniformBlockIndex @ (native)
- 17.5 ms analyze @ node_modules/three/build/three.tsl.js:1729

Long animation frames, script time:
- 732.4 ms update @ node_modules/three/build/three.webgpu.js:5083 [user-callback]
- 35 ms (anon) @ src/world/World.ts:147 [event-listener]
- 9.5 ms (anon) @ src/characters/crowd/CrowdRenderer.ts:261 [event-listener]

## drive

Loop sections (mean ms/frame): render submit 54.9 · player+physics+gameplay 4.6 · sim 2.8 · audio 2.5 · missions+companions+parked 1.9 · input+ui 1.2 · combat bodies+fx+crowd 0.7 · traffic 0.3 · interiors 0.3 · atmosphere+env 0.2

Worst hitches (t s into phase, rAF interval ms, loop CPU ms, top loop sections):
- t=5.5 s · 3966.5 ms · cpu 3124.5 · render submit 3096.8, player+physics+gameplay 16.5, sim 6.2

Blocking shader program links (getProgramParameter > 2 ms), by object [material]:
- 2019.5 ms ×7 Scene/vehicle:bancroft/LOD/Group/Group/Mesh [MeshStandardNodeMaterial]
- 453.1 ms ×2 Scene/vehicle:bancroft/LOD/Group/Group/Mesh [MeshPhysicalNodeMaterial]
- 101.3 ms ×3 Scene/vehicle:bancroft/LOD/Group/Mesh [MeshStandardNodeMaterial]
- 4.9 ms ×1 Scene/interiors/interior_b2814u6/cell_shop/Mesh [MeshBasicNodeMaterial]
- 4.1 ms ×1 Scene/interiors/interior_b2814u5/cell_shop/Mesh [MeshBasicNodeMaterial]
- 3.6 ms ×1 Scene/interiors/interior_b2814u4/cell_shop/Mesh [MeshBasicNodeMaterial]
- 3 ms ×1 Scene/interiors/interior_b2814/cell_floor1/Mesh [MeshBasicNodeMaterial]
- 3 ms ×1 Scene/interiors/interior_b2814u3/cell_shop/Mesh [MeshBasicNodeMaterial]
- 2.9 ms ×1 Scene/interiors/interior_b2814u7/cell_shop/Mesh [MeshBasicNodeMaterial]

Worst main-thread task: 3132.7 ms at t=1.6 s. By src/ owner:
- 2596.6 ms r.renderObject @ src/render/vertexBuffers.ts:68
- 2.2 ms step @ src/vehicles/physics.ts:143
- 2.2 ms walk @ src/sim/peds.ts:836
- 1.1 ms update @ src/ui/hud/MissionCard.ts:71
- 1.1 ms update @ src/world/Storefronts.ts:126
- 1.1 ms updateParts @ src/vehicles/Vehicle.ts:1767
- 1.1 ms update @ src/physics/Physics.ts:49
- 1.1 ms update @ src/vehicles/Vehicle.ts:974

All long tasks (> 50 ms), CPU samples by src/ owner:
- 2663.1 ms r.renderObject @ src/render/vertexBuffers.ts:68
- 61.1 ms unpackGeometry @ src/vehicles/geoTransfer.ts:31
- 12 ms sync @ src/physics/Physics.ts:60
- 10.9 ms update @ src/physics/Physics.ts:49
- 9.8 ms slabs @ src/gameplay/core/boxworld.ts:57
- 7.6 ms build @ src/physics/Physics.ts:87
- 7.6 ms draw @ src/ui/map/MiniMap.ts:158
- 6.5 ms walk @ src/sim/peds.ts:836
- 6.5 ms checkSize @ src/main.ts:697
- 5.5 ms tile @ src/ui/map/MiniMap.ts:105
- 5.5 ms ray @ src/gameplay/scene/RapierWorldQuery.ts:17
- 4.4 ms step @ src/vehicles/physics.ts:143

by leaf:
- 2304.2 ms getProgramParameter @ (native)
- 39.3 ms build @ node_modules/three/build/three.tsl.js:1851
- 25.1 ms computeBoundingSphere @ node_modules/three/build/three.core.js:19120
- 22.9 ms (anonymous) @ node_modules/three/build/three.tsl.js:25251
- 19.6 ms getDataFromNode @ node_modules/three/build/three.webgpu.js:14596
- 13.1 ms wasm-function[96] @ 00bc1dde
- 10.9 ms fromBufferAttribute @ node_modules/three/build/three.core.js:5975
- 9.8 ms analyze @ node_modules/three/build/three.tsl.js:1729

Long animation frames, script time:
- 11926.3 ms update @ node_modules/three/build/three.webgpu.js:5083 [user-callback]
- 59.9 ms (anon) @ src/vehicles/assets.ts:121 [event-listener]
- 26.1 ms (anon) @ src/audio/vehicles/engineGrains.ts:48 [resolve-promise]
- 5.1 ms (anon) @ src/characters/crowd/CrowdRenderer.ts:261 [event-listener]

## crowd

Loop sections (mean ms/frame): player+physics+gameplay 11.3 · render submit 11.2 · input+ui 6.9 · missions+companions+parked 5.3 · sim 2.7 · combat bodies+fx+crowd 2.3 · audio 2 · interiors 0.4 · traffic 0.3 · atmosphere+env 0.2

Worst hitches (t s into phase, rAF interval ms, loop CPU ms, top loop sections):
- t=0.7 s · 450 ms · cpu 255.1 · missions+companions+parked 210.1, render submit 11.2, player+physics+gameplay 11.1
- t=4.1 s · 433.4 ms · cpu 189.3 · combat bodies+fx+crowd 85.1, render submit 51.8, player+physics+gameplay 30.8
- t=1.7 s · 333.3 ms · cpu 133.8 · player+physics+gameplay 84.9, input+ui 22.7, render submit 12
- t=1.3 s · 333.3 ms · cpu 117.4 · missions+companions+parked 59.5, render submit 21.4, player+physics+gameplay 21.2

Blocking shader program links (getProgramParameter > 2 ms), by object [material]:
- 7.7 ms ×1 Scene/interiors/interior_b4387u3/cell_shop/Mesh [MeshBasicNodeMaterial]
- 6.5 ms ×1 Scene/interiors/interior_b4387u1/cell_shop/Mesh [MeshBasicNodeMaterial]
- 4.7 ms ×1 Scene/interiors/interior_b4387u0/cell_shop/Mesh [MeshBasicNodeMaterial]
- 3.9 ms ×1 Scene/interiors/interior_b4387u4/cell_shop/Mesh [MeshBasicNodeMaterial]
- 3.2 ms ×1 Scene/interiors/interior_b4387u5/cell_shop/Mesh [MeshBasicNodeMaterial]
- 3.1 ms ×1 Scene/interiors/interior_b4387u2/cell_shop/Mesh [MeshBasicNodeMaterial]

Worst main-thread task: 256.1 ms at t=0.3 s. By src/ owner:
- 42.5 ms addDamageMorphs @ src/vehicles/gen/morphs.ts:57
- 16.4 ms splitAtPlanes @ src/vehicles/gen/builder.ts:466
- 14.2 ms hash3 @ src/vehicles/gen/morphs.ts:8
- 9.8 ms extractRegions @ src/vehicles/gen/builder.ts:371
- 9.8 ms r.renderObject @ src/render/vertexBuffers.ts:68
- 5.5 ms (anonymous) @ src/vehicles/gen/builder.ts:470
- 4.4 ms dispose @ src/vehicles/Vehicle.ts:1984
- 4.4 ms build @ src/vehicles/gen/builder.ts:183

All long tasks (> 50 ms), CPU samples by src/ owner:
- 126.6 ms r.renderObject @ src/render/vertexBuffers.ts:68
- 110.2 ms slabs @ src/gameplay/core/boxworld.ts:57
- 92.7 ms build @ src/physics/Physics.ts:87
- 42.5 ms addDamageMorphs @ src/vehicles/gen/morphs.ts:57
- 25.1 ms ray @ src/gameplay/scene/RapierWorldQuery.ts:17
- 16.4 ms splitAtPlanes @ src/vehicles/gen/builder.ts:466
- 14.2 ms hash3 @ src/vehicles/gen/morphs.ts:8
- 13.1 ms closestOnPoly @ src/mission/places.ts:128
- 9.8 ms extractRegions @ src/vehicles/gen/builder.ts:371
- 6.5 ms walk @ src/sim/peds.ts:836
- 6.5 ms evaluate @ src/characters/body/BodyModel.ts:103
- 6.5 ms update @ src/physics/Physics.ts:49

by leaf:
- 110.2 ms slabs @ src/gameplay/core/boxworld.ts:57
- 74.2 ms wasm-function[96] @ 00bc1dde
- 16.4 ms bufferSubData @ (native)
- 14.2 ms splitAtPlanes @ src/vehicles/gen/builder.ts:466
- 14.2 ms hash3 @ src/vehicles/gen/morphs.ts:8
- 13.1 ms closestOnPoly @ src/mission/places.ts:128
- 9.8 ms addDamageMorphs @ src/vehicles/gen/morphs.ts:57
- 8.7 ms extractRegions @ src/vehicles/gen/builder.ts:371

Long animation frames, script time:
- 1389.8 ms update @ node_modules/three/build/three.webgpu.js:5083 [user-callback]
- 29.7 ms (anon) @ src/world/World.ts:147 [event-listener]

