# Perf run 3aff1d9a · low · webgl2

2026-12-10T05:25:28.020Z · seed 1974 · SwiftShader (relative numbers only)

| phase | s | frames | loop CPU p50 / p95 / p99 / worst ms | CPU hitches | long tasks (n / worst ms, effective) | shader link waits (n / ms) | GC n / total / worst ms | heap MB start→end (max) | rAF interval p50 / worst ms |
|---|---|---|---|---|---|---|---|---|---|
| boot | 13.8 | 51 | 80.3 / 2050.9 / 2334.6 / **2334.6** | 3 | 12 / 2345.2 | 39 / 2262.6 | 72 / 250.8 / 22.9 | 164.98→421.25 (421.25) | 16.7 / 3716.5 |
| intro | 92.4 | 335 | 11.7 / 42.8 / 211.4 / **2823** | 19 | 18 / 2826 | 8 / 3174.2 | 31 / 169 / 54.7 | 460.31→494.25 (578.82) | 233.4 / 7133 |
| dialogue | 22.7 | 85 | 18.6 / 29.3 / 66.6 / **108.1** | 2 | 4 / 236.4 | 0 / 0 | 16 / 23.8 / 5.5 | 520→509.2 (532.16) | 266.7 / 516.6 |
| walk | 22.3 | 83 | 17.5 / 26.6 / 44.4 / **47.6** | 0 | 3 / 205.2 | 1 / 2.2 | 28 / 91.1 / 61.9 | 531.3→358.48 (537.09) | 266.7 / 500 |
| diner | 18.6 | 62 | 25.9 / 56.2 / 62.2 / **1491.2** | 1 | 6 / 1497.1 | 9 / 1245.7 | 31 / 102.9 / 12 | 361.35→399.86 (405.63) | 266.6 / 2816.5 |
| corwin | 14 | 53 | 24.3 / 81 / 154.2 / **158.9** | 5 | 7 / 291.8 | 8 / 51.2 | 13 / 66.4 / 12.6 | 405.5→445.45 (569.55) | 250.1 / 483.3 |
| car-enter | 9.9 | 13 | 36.3 / 200.1 / 5660 / **5660** | 2 | 7 / 5664.6 | 37 / 5129.6 | 11 / 86.6 / 28.7 | 462.59→471.42 (471.42) | 333.3 / 6283.1 |
| drive | 25.2 | 58 | 32.2 / 60.5 / 2145.6 / **2412.1** | 2 | 10 / 2414.5 | 36 / 3754.6 | 14 / 133 / 21.5 | 474.57→557.92 (557.92) | 349.9 / 3283.1 |
| crowd | 21.2 | 68 | 29.1 / 51 / 56.7 / **69.1** | 0 | 5 / 72.6 | 13 / 54.6 | 12 / 50.4 / 12.4 | 547.58→639.94 (645.42) | 300 / 733.3 |

## boot

Loop sections (mean ms/frame): render submit 266.2 · traffic 159.4 · player+physics+gameplay 25.5 · missions+companions+parked 15.9 · sim 10.5 · input+ui 1.7 · atmosphere+env 1 · traffic: car lights 0.4 · world streaming 0.3 · audio 0.2

Worst hitches (t s into phase, rAF interval ms, loop CPU ms, top loop sections):
- t=12.8 s · 3716.5 ms · cpu 2334.6 · traffic 1910.9, render submit 214, missions+companions+parked 184.1
- t=5.4 s · 2133.3 ms · cpu 2050.9 · render submit 2037.9, input+ui 9.2, player+physics+gameplay 3.5
- t=3.3 s · 1933.3 ms · cpu 816.7 · render submit 728.7, player+physics+gameplay 77.1, atmosphere+env 6.2

Blocking shader program links (getProgramParameter > 2 ms), by object [material]:
- 1267.8 ms ×1 Scene/world/chunk_-1_-1/Group/plugs [MeshStandardNodeMaterial]
- 557.2 ms ×1 Scene/world/chunk_-1_-1/Group/spill [MeshBasicNodeMaterial]
- 65.2 ms ×1 Scene/streetFurniture/osmSignals/signalPoles [MeshStandardMaterial]
- 64.9 ms ×2 Scene/vehicle-traffic/Mesh [MeshStandardNodeMaterial]
- 48.9 ms ×3 Scene/parks/Mesh [MeshStandardNodeMaterial]
- 28.9 ms ×3 Scene/streetFurniture/osmSignals/Mesh [MeshBasicNodeMaterial]
- 22.9 ms ×2 Scene/Mesh [MeshBasicNodeMaterial]
- 21.8 ms ×2 RTT [RTT]
- 18.7 ms ×1 Scene/world/chunk_-1_-1/Group/buildings [MeshStandardNodeMaterial]
- 15.2 ms ×1 Render Pipeline [RenderPipeline]

Worst main-thread task: 2345.2 ms at t=9.2 s. By src/ owner:
- 358.6 ms splitAtPlanes @ src/vehicles/gen/builder.ts:466
- 348.8 ms hash3 @ src/vehicles/gen/morphs.ts:8
- 282.3 ms addDamageMorphs @ src/vehicles/gen/morphs.ts:57
- 207.1 ms make @ src/vehicles/gen/builder.ts:385
- 177.7 ms r.renderObject @ src/render/vertexBuffers.ts:68
- 176.6 ms extractRegions @ src/vehicles/gen/builder.ts:371
- 106.8 ms weldNormals @ src/vehicles/gen/builder.ts:233
- 69.8 ms build @ src/vehicles/gen/builder.ts:183

All long tasks (> 50 ms), CPU samples by src/ owner:
- 2955 ms r.renderObject @ src/render/vertexBuffers.ts:68
- 358.6 ms splitAtPlanes @ src/vehicles/gen/builder.ts:466
- 348.8 ms hash3 @ src/vehicles/gen/morphs.ts:8
- 282.3 ms addDamageMorphs @ src/vehicles/gen/morphs.ts:57
- 207.1 ms make @ src/vehicles/gen/builder.ts:385
- 176.6 ms extractRegions @ src/vehicles/gen/builder.ts:371
- 138.4 ms (anonymous) @ src/physics/Physics.ts:138
- 106.8 ms weldNormals @ src/vehicles/gen/builder.ts:233
- 79.6 ms update @ src/physics/Physics.ts:57
- 73 ms wideOf @ src/sim/traffic.ts:475
- 69.8 ms build @ src/vehicles/gen/builder.ts:183
- 62.1 ms generate @ src/vehicles/gen/body.ts:66

by leaf:
- 2138.6 ms WebGL2RenderingContext.getProgramParameter @ probe.js
- 348.8 ms hash3 @ src/vehicles/gen/morphs.ts:8
- 342.3 ms splitAtPlanes @ src/vehicles/gen/builder.ts:466
- 178.8 ms make @ src/vehicles/gen/builder.ts:385
- 153.7 ms extractRegions @ src/vehicles/gen/builder.ts:371
- 106.8 ms weldNormals @ src/vehicles/gen/builder.ts:233
- 95.9 ms addDamageMorphs @ src/vehicles/gen/morphs.ts:57
- 81.7 ms removeChain @ node_modules/three/build/three.webgpu.js:13405

Long animation frames, script time:
- 3384.6 ms update @ node_modules/three/build/three.webgpu.js:5083 [user-callback]
- 188.1 ms (anon) @ src/world/World.ts:147 [event-listener]
- 149.2 ms (anon) @ src/main.ts:153 [resolve-promise]
- 143.1 ms (anon) @ src/audio/index.ts:183 [resolve-promise]
- 130.8 ms (anon) http://localhost:34515/assets/main-D1P0Cu9Z.js:0
- 79.3 ms (anon) @ src/audio/core/runtime.ts:39 [resolve-promise]

## intro

Loop sections (mean ms/frame): render submit 18.9 · player+physics+gameplay 1.7 · missions+companions+parked 1.2 · audio 1.2 · combat bodies+fx+crowd 0.8 · traffic 0.7 · input+ui 0.6 · atmosphere+env 0.6 · sim 0.5 · interiors 0.3

Worst hitches (t s into phase, rAF interval ms, loop CPU ms, top loop sections):
- t=12.3 s · 7133 ms · cpu 2823 · render submit 2788.2, player+physics+gameplay 18.6, sim 10
- t=4.7 s · 1950 ms · cpu 721 · render submit 539.8, traffic 71.9, combat bodies+fx+crowd 63.5
- t=2.3 s · 733.3 ms · cpu 292.2 · missions+companions+parked 198.5, player+physics+gameplay 45.3, render submit 32.9
- t=1.0 s · 583.4 ms · cpu 211.4 · render submit 119.1, sim 36.1, player+physics+gameplay 33.3
- t=13.6 s · 466.6 ms · cpu 135.3 · traffic 68.8, render submit 46.7, player+physics+gameplay 8.9
- t=12.7 s · 450 ms · cpu 118.5 · render submit 59.1, player+physics+gameplay 39.6, combat bodies+fx+crowd 11.1
- t=1.6 s · 583.3 ms · cpu 114.7 · render submit 46.5, player+physics+gameplay 39.5, sim 13.7
- t=14.2 s · 583.3 ms · cpu 97.7 · audio 70.4, render submit 14.7, player+physics+gameplay 7.2

Blocking shader program links (getProgramParameter > 2 ms), by object [material]:
- 2679.4 ms ×2 Scene/crowd/Mesh [MeshStandardNodeMaterial]
- 451.4 ms ×1 Scene/gunplay-fx/fx-decals [MeshBasicNodeMaterial]
- 33.2 ms ×2 (outside renderObject)
- 4.1 ms ×1 Scene/vehicle-traffic/Mesh [MeshBasicNodeMaterial]
- 4 ms ×1 Scene/gunplay-fx/fx-glow [MeshBasicNodeMaterial]
- 2.1 ms ×1 Scene/gunplay-fx/fx-dust [MeshBasicNodeMaterial]

Worst main-thread task: 2826 ms at t=5.2 s. By src/ owner:
- 2503.7 ms r.renderObject @ src/render/vertexBuffers.ts:68
- 5.4 ms (anonymous) @ src/physics/Physics.ts:138
- 4.4 ms (anonymous) @ src/physics/Physics.ts:83
- 1.1 ms finish @ src/physics/Physics.ts:105
- 1.1 ms ray @ src/physics/Physics.ts:154
- 1.1 ms stepVehicles @ src/sim/traffic.ts:1039
- 1.1 ms walk @ src/sim/peds.ts:900
- 1.1 ms step @ src/sim/index.ts:241

All long tasks (> 50 ms), CPU samples by src/ owner:
- 3252.6 ms r.renderObject @ src/render/vertexBuffers.ts:68
- 69.8 ms (anonymous) @ src/physics/Physics.ts:138
- 63.2 ms make @ src/vehicles/gen/builder.ts:385
- 50.1 ms loadFamily @ src/audio/assets/bank.ts:87
- 44.7 ms hash3 @ src/vehicles/gen/morphs.ts:8
- 32.7 ms addDamageMorphs @ src/vehicles/gen/morphs.ts:57
- 28.3 ms extractRegions @ src/vehicles/gen/builder.ts:371
- 25.1 ms walkPath @ src/sim/peds.ts:1193
- 18.5 ms layerPieces @ src/characters/build/layering.ts:16
- 14.2 ms cross @ src/mission/places.ts:72
- 13.1 ms (anonymous) @ src/main.ts:1214
- 12 ms fixedUpdate @ src/player/PlayerController.ts:75

by leaf:
- 2818.7 ms getProgramParameter @ (native)
- 61 ms make @ src/vehicles/gen/builder.ts:385
- 49 ms fetch @ (native)
- 44.7 ms hash3 @ src/vehicles/gen/morphs.ts:8
- 40.3 ms wasm-function[96] @ 00bc1dde
- 37.1 ms bufferSubData @ (native)
- 25.1 ms extractRegions @ src/vehicles/gen/builder.ts:371
- 25.1 ms walkPath @ src/sim/peds.ts:1193

Long animation frames, script time:
- 7769.7 ms update @ node_modules/three/build/three.webgpu.js:5083 [user-callback]
- 639.4 ms (anon) @ src/characters/anim/AnimLibrary.ts:48 [resolve-promise]
- 312.4 ms (anon) @ src/characters/crowd/CrowdRenderer.ts:261 [event-listener]
- 209.3 ms done @ node_modules/three/build/three.webgpu.js:22331 [user-callback]
- 102.1 ms (anon) @ src/vehicles/gen/decals.ts:21 [resolve-promise]
- 66.2 ms (anon) @ src/gameplay/scene/narrativeContent.ts:47 [resolve-promise]

## dialogue

Loop sections (mean ms/frame): render submit 8.7 · sim 3.7 · missions+companions+parked 2.1 · player+physics+gameplay 1.8 · traffic 1.4 · audio 1.2 · input+ui 0.9 · combat bodies+fx+crowd 0.8 · interiors 0.3 · atmosphere+env 0.2

Worst hitches (t s into phase, rAF interval ms, loop CPU ms, top loop sections):
- t=8.3 s · 333.3 ms · cpu 108.1 · traffic 88.2, render submit 10.4, sim 4.1
- t=2.3 s · 316.7 ms · cpu 66.6 · missions+companions+parked 40.5, render submit 9.8, sim 8.1

Worst main-thread task: 236.4 ms at t=22.7 s. By src/ owner:

All long tasks (> 50 ms), CPU samples by src/ owner:
- 623.5 ms intersection @ src/mission/places.ts:65
- 69.8 ms cross @ src/mission/places.ts:72
- 55.6 ms make @ src/vehicles/gen/builder.ts:385
- 26.2 ms r.renderObject @ src/render/vertexBuffers.ts:68
- 16.3 ms hash3 @ src/vehicles/gen/morphs.ts:8
- 10.9 ms addDamageMorphs @ src/vehicles/gen/morphs.ts:57
- 9.8 ms segX @ src/mission/places.ts:121
- 8.7 ms closestOnPoly @ src/mission/places.ts:128
- 7.6 ms splitAtPlanes @ src/vehicles/gen/builder.ts:466
- 5.4 ms splitForInstancing @ src/vehicles/traffic.ts:20
- 3.3 ms lookAhead @ src/sim/traffic.ts:586
- 3.3 ms walk @ src/sim/peds.ts:900

by leaf:
- 623.5 ms intersection @ src/mission/places.ts:65
- 69.8 ms cross @ src/mission/places.ts:72
- 55.6 ms make @ src/vehicles/gen/builder.ts:385
- 16.3 ms hash3 @ src/vehicles/gen/morphs.ts:8
- 9.8 ms segX @ src/mission/places.ts:121
- 8.7 ms closestOnPoly @ src/mission/places.ts:128
- 6.5 ms splitAtPlanes @ src/vehicles/gen/builder.ts:466
- 5.4 ms splitForInstancing @ src/vehicles/traffic.ts:20

Long animation frames, script time:
- 271.4 ms update @ node_modules/three/build/three.webgpu.js:5083 [user-callback]

## walk

Loop sections (mean ms/frame): render submit 8.4 · sim 3 · player+physics+gameplay 2.2 · missions+companions+parked 1.7 · audio 1.4 · input+ui 1.1 · combat bodies+fx+crowd 0.8 · traffic 0.3 · interiors 0.3 · atmosphere+env 0.2

Blocking shader program links (getProgramParameter > 2 ms), by object [material]:
- 2.2 ms ×1 Scene/groundItems/item:flower_stand.bunch_of_daisies/contactShadow [MeshBasicNodeMaterial]

Worst main-thread task: 205.2 ms at t=22.3 s. By src/ owner:

All long tasks (> 50 ms), CPU samples by src/ owner:
- 9.8 ms r.renderObject @ src/render/vertexBuffers.ts:68
- 4.4 ms closestOnPoly @ src/mission/places.ts:128
- 2.2 ms segX @ src/mission/places.ts:121
- 2.2 ms cross @ src/mission/places.ts:72
- 1.1 ms streetAt @ src/ui/map/grid.ts:159
- 1.1 ms fixedUpdate @ src/player/PlayerController.ts:75
- 1.1 ms nearestGreetable @ src/gameplay/index.ts:3528
- 1.1 ms sampleAt @ src/sim/geom.ts:22
- 1.1 ms stepVehicles @ src/sim/traffic.ts:1039
- 1.1 ms setAgents @ src/characters/crowd/CrowdRenderer.ts:527
- 1.1 ms update @ src/audio/world/footsteps.ts:62
- 1.1 ms acUnitSource @ src/audio/synth/live.ts:329

by leaf:
- 4.4 ms closestOnPoly @ src/mission/places.ts:128
- 2.2 ms segX @ src/mission/places.ts:121
- 2.2 ms cross @ src/mission/places.ts:72
- 2.2 ms bufferSubData @ (native)
- 1.1 ms streetAt @ src/ui/map/grid.ts:159
- 1.1 ms wasm-function[155] @ 00bc1dde
- 1.1 ms nearestGreetable @ src/gameplay/index.ts:3528
- 1.1 ms sampleAt @ src/sim/geom.ts:22

Long animation frames, script time:
- 107.8 ms update @ node_modules/three/build/three.webgpu.js:5083 [user-callback]
- 62.8 ms (anon) @ src/audio/assets/bank.ts:70 [event-listener]

## diner

Loop sections (mean ms/frame): render submit 36.3 · sim 3.9 · player+physics+gameplay 2.9 · missions+companions+parked 2 · audio 1.9 · input+ui 1.6 · interiors 1.1 · combat bodies+fx+crowd 1.1 · traffic 0.4 · atmosphere+env 0.2

Worst hitches (t s into phase, rAF interval ms, loop CPU ms, top loop sections):
- t=3.3 s · 2816.5 ms · cpu 1491.2 · render submit 1469.2, sim 7.6, input+ui 5.9

Blocking shader program links (getProgramParameter > 2 ms), by object [material]:
- 1184.2 ms ×3 Scene/interiors/interior_b3742/door_b3742:street/Mesh [MeshBasicNodeMaterial]
- 22 ms ×1 Scene/interiors/interior_b3554/cell_floor1/Mesh [MeshBasicNodeMaterial]
- 15.8 ms ×1 Scene/interiors/interior_b3742u4/cell_shop/Mesh [MeshBasicNodeMaterial]
- 12.2 ms ×1 Scene/interiors/interior_b3554u1/cell_shop/Mesh [MeshBasicNodeMaterial]
- 4.8 ms ×1 Scene/interiors/interior_b3665u1/cell_shop/Mesh [MeshBasicNodeMaterial]
- 3.5 ms ×1 Scene/interiors/interior_b3665/cell_floor1/Mesh [MeshBasicNodeMaterial]
- 3.2 ms ×1 Scene/interiors/interior_b3367/cell_floor1/Mesh [MeshBasicNodeMaterial]

Worst main-thread task: 1497.1 ms at t=0.5 s. By src/ owner:
- 1325.4 ms r.renderObject @ src/render/vertexBuffers.ts:68
- 9.8 ms (anonymous) @ src/interiors/runtime/material.ts:32
- 6.5 ms (anonymous) @ src/interiors/runtime/Interiors.ts:601
- 3.3 ms (anonymous) @ src/interiors/runtime/material.ts:37
- 2.2 ms fixedUpdate @ src/player/PlayerController.ts:75
- 1.1 ms project @ src/main.ts:966
- 1.1 ms place @ src/ui/hud/Onboarding.ts:172
- 1.1 ms update @ src/physics/Physics.ts:57

All long tasks (> 50 ms), CPU samples by src/ owner:
- 1387.6 ms r.renderObject @ src/render/vertexBuffers.ts:68
- 9.8 ms (anonymous) @ src/interiors/runtime/material.ts:32
- 7.6 ms (anonymous) @ src/interiors/runtime/Interiors.ts:601
- 4.4 ms update @ src/physics/Physics.ts:57
- 3.3 ms closestOnPoly @ src/mission/places.ts:128
- 3.3 ms project @ src/main.ts:966
- 3.3 ms fixedUpdate @ src/player/PlayerController.ts:75
- 3.3 ms (anonymous) @ src/interiors/runtime/material.ts:37
- 3.3 ms (anonymous) @ src/main.ts:1214
- 3.3 ms osc @ src/audio/synth/live.ts:39
- 2.2 ms nearestDoor @ src/gameplay/index.ts:408
- 2.2 ms canEnter @ src/sim/traffic.ts:495

by leaf:
- 1167.4 ms getProgramParameter @ (native)
- 28.3 ms build @ node_modules/three/build/three.tsl.js:1851
- 10.9 ms getDataFromNode @ node_modules/three/build/three.webgpu.js:14596
- 8.7 ms analyze @ node_modules/three/build/three.tsl.js:1729
- 7.6 ms Node @ node_modules/three/build/three.tsl.js:757
- 7.6 ms getUniformBlockIndex @ (native)
- 5.4 ms project @ node_modules/three/build/three.webgpu.js:22111
- 5.4 ms removeChain @ node_modules/three/build/three.webgpu.js:13405

Long animation frames, script time:
- 1781.5 ms update @ node_modules/three/build/three.webgpu.js:5083 [user-callback]

## corwin

Loop sections (mean ms/frame): render submit 12.8 · player+physics+gameplay 6.8 · missions+companions+parked 4.1 · sim 3.8 · audio 1.6 · interiors 1.1 · combat bodies+fx+crowd 0.9 · input+ui 0.8 · traffic 0.3 · atmosphere+env 0.2

Worst hitches (t s into phase, rAF interval ms, loop CPU ms, top loop sections):
- t=0.7 s · 466.6 ms · cpu 158.9 · sim 43, render submit 38.8, missions+companions+parked 27.5
- t=2.2 s · 449.9 ms · cpu 154.2 · missions+companions+parked 105.7, render submit 31.1, player+physics+gameplay 8.2
- t=3.6 s · 383.4 ms · cpu 87.3 · render submit 60.2, player+physics+gameplay 10.9, audio 6.4
- t=1.7 s · 400 ms · cpu 81 · player+physics+gameplay 44.7, render submit 25.5, sim 4.5
- t=1.0 s · 300 ms · cpu 74.7 · sim 30.5, player+physics+gameplay 23.4, render submit 8.2

Blocking shader program links (getProgramParameter > 2 ms), by object [material]:
- 15.7 ms ×1 Scene/interiors/interior_b3978/cell_bulkhead/Mesh [MeshBasicNodeMaterial]
- 11.9 ms ×1 Scene/interiors/interior_b3979u1/cell_shop/Mesh [MeshBasicNodeMaterial]
- 5.9 ms ×1 Scene/interiors/interior_b2989u0/cell_bulkhead/Mesh [MeshBasicNodeMaterial]
- 5.7 ms ×1 Scene/interiors/interior_b3979u0/cell_shop/Mesh [MeshBasicNodeMaterial]
- 3.6 ms ×1 Scene/interiors/interior_interior.corwin_lobby/cell_room#F/Mesh [MeshBasicNodeMaterial]
- 3.2 ms ×1 Scene/interiors/interior_b499u0/cell_bulkhead/Mesh [MeshBasicNodeMaterial]
- 2.6 ms ×1 Scene/interiors/interior_b3978u1/cell_shop/Mesh [MeshBasicNodeMaterial]
- 2.6 ms ×1 Scene/interiors/interior_b2449u2/cell_shop/Mesh [MeshBasicNodeMaterial]

Worst main-thread task: 291.8 ms at t=14.0 s. By src/ owner:

All long tasks (> 50 ms), CPU samples by src/ owner:
- 116.6 ms r.renderObject @ src/render/vertexBuffers.ts:68
- 48 ms (anonymous) @ src/physics/Physics.ts:138
- 7.6 ms (anonymous) @ src/interiors/runtime/Interiors.ts:430
- 7.6 ms assemble @ src/characters/build/assemble.ts:45
- 6.5 ms walk @ src/sim/peds.ts:900
- 6.5 ms update @ src/interiors/runtime/Interiors.ts:121
- 5.4 ms (anonymous) @ src/physics/Physics.ts:51
- 5.4 ms finish @ src/physics/Physics.ts:105
- 5.4 ms update @ src/physics/Physics.ts:57
- 5.4 ms (anonymous) @ src/main.ts:1490
- 5.4 ms closestOnPoly @ src/mission/places.ts:128
- 5.4 ms computeFields @ src/characters/build/fields.ts:29

by leaf:
- 31.6 ms wasm-function[96] @ 00bc1dde
- 24 ms getProgramParameter @ (native)
- 15.3 ms (anonymous) @ src/physics/Physics.ts:138
- 12 ms bufferSubData @ (native)
- 7.6 ms assemble @ src/characters/build/assemble.ts:45
- 6.5 ms walk @ src/sim/peds.ts:900
- 6.5 ms update @ src/interiors/runtime/Interiors.ts:121
- 5.4 ms (anonymous) @ src/main.ts:1490

Long animation frames, script time:
- 802.3 ms update @ node_modules/three/build/three.webgpu.js:5083 [user-callback]
- 43.4 ms (anon) @ src/world/World.ts:147 [event-listener]
- 7.4 ms (anon) @ src/characters/crowd/CrowdRenderer.ts:261 [event-listener]

## car-enter

Loop sections (mean ms/frame): render submit 442.8 · player+physics+gameplay 16.6 · combat bodies+fx+crowd 8.1 · sim 5.3 · missions+companions+parked 2.4 · audio 1.9 · input+ui 1.3 · traffic 0.6 · interiors 0.5 · world streaming 0.4

Worst hitches (t s into phase, rAF interval ms, loop CPU ms, top loop sections):
- t=9.5 s · 6283.1 ms · cpu 5660 · render submit 5609.9, player+physics+gameplay 37.7, audio 4.3
- t=0.7 s · 450 ms · cpu 200.1 · combat bodies+fx+crowd 92.2, render submit 37.9, player+physics+gameplay 27.7

Blocking shader program links (getProgramParameter > 2 ms), by object [material]:
- 3217.8 ms ×21 Scene/vehicle:homestead/LOD/Group/Group/Mesh [MeshStandardNodeMaterial]
- 723.3 ms ×2 Scene/vehicle:homestead/LOD/Group/Mesh [MeshPhysicalNodeMaterial]
- 599.9 ms ×5 Scene/vehicle:homestead/LOD/Group/Mesh [MeshStandardNodeMaterial]
- 500.6 ms ×3 Scene/vehicle:homestead/LOD/Group/Group/Mesh [MeshPhysicalNodeMaterial]
- 32.4 ms ×1 Scene/vehicle-ground/contact-shadow [MeshBasicNodeMaterial]
- 20.2 ms ×2 vehicle:homestead/Object3D/Object3D/LOD/Group/Mesh [MeshStandardNodeMaterial]
- 20.1 ms ×1 Scene/vehicle:homestead/LOD/Group/Mesh [MeshBasicNodeMaterial]
- 11 ms ×1 Scene/glass-shards [MeshStandardNodeMaterial]
- 4.3 ms ×1 Scene/vehicle:homestead/LOD/Group/plate [MeshStandardNodeMaterial]

Worst main-thread task: 5664.6 ms at t=3.4 s. By src/ owner:
- 4954 ms r.renderObject @ src/render/vertexBuffers.ts:68
- 25.1 ms (anonymous) @ src/physics/Physics.ts:138
- 4.4 ms ShardSystem @ src/vehicles/shards.ts:30
- 3.3 ms update @ src/characters/Character.ts:597
- 2.2 ms fixed @ src/engine/Driving.ts:169
- 2.2 ms sampleContacts @ src/vehicles/physics.ts:338
- 2.2 ms step @ src/vehicles/physics.ts:143
- 2.2 ms update @ src/engine/Driving.ts:181

All long tasks (> 50 ms), CPU samples by src/ owner:
- 5000.9 ms r.renderObject @ src/render/vertexBuffers.ts:68
- 109 ms (anonymous) @ src/physics/Physics.ts:138
- 52.3 ms make @ src/vehicles/gen/builder.ts:385
- 22.9 ms build @ src/vehicles/gen/builder.ts:183
- 20.7 ms hash3 @ src/vehicles/gen/morphs.ts:8
- 13.1 ms vertexTriangles @ src/vehicles/gen/builder.ts:513
- 12 ms Vehicle @ src/vehicles/Vehicle.ts:244
- 10.9 ms addDamageMorphs @ src/vehicles/gen/morphs.ts:57
- 8.7 ms splitAtPlanes @ src/vehicles/gen/builder.ts:466
- 5.4 ms assemble @ src/characters/build/assemble.ts:45
- 4.4 ms step @ src/sim/index.ts:241
- 4.4 ms build @ src/characters/Character.ts:145

by leaf:
- 4534.4 ms getProgramParameter @ (native)
- 65.4 ms wasm-function[96] @ 00bc1dde
- 50.1 ms make @ src/vehicles/gen/builder.ts:385
- 44.7 ms build @ node_modules/three/build/three.tsl.js:1851
- 32.7 ms (anonymous) @ src/physics/Physics.ts:138
- 20.7 ms hash3 @ src/vehicles/gen/morphs.ts:8
- 20.7 ms analyze @ node_modules/three/build/three.tsl.js:1729
- 19.6 ms build @ src/vehicles/gen/builder.ts:183

Long animation frames, script time:
- 397.6 ms update @ node_modules/three/build/three.webgpu.js:5083 [user-callback]
- 28.8 ms (anon) @ src/world/World.ts:147 [event-listener]

## drive

Loop sections (mean ms/frame): render submit 95 · player+physics+gameplay 4.6 · sim 3.8 · audio 2.4 · missions+companions+parked 2.2 · combat bodies+fx+crowd 1.2 · input+ui 0.9 · interiors 0.6 · traffic 0.5 · atmosphere+env 0.3

Worst hitches (t s into phase, rAF interval ms, loop CPU ms, top loop sections):
- t=7.5 s · 3150 ms · cpu 2412.1 · render submit 2354.7, player+physics+gameplay 33.9, sim 10.1
- t=4.3 s · 3283.1 ms · cpu 2145.6 · render submit 2125.2, audio 7.8, player+physics+gameplay 5.8

Blocking shader program links (getProgramParameter > 2 ms), by object [material]:
- 3189.1 ms ×19 Scene/vehicle:homestead/LOD/Group/Group/Mesh [MeshStandardNodeMaterial]
- 465 ms ×4 Scene/vehicle:homestead/LOD/Group/Group/Mesh [MeshPhysicalNodeMaterial]
- 47.5 ms ×2 Scene/vehicle:homestead/LOD/Group/Mesh [MeshStandardNodeMaterial]
- 8.1 ms ×1 Scene/interiors/interior_b669u1/cell_shop/Mesh [MeshBasicNodeMaterial]
- 7.5 ms ×1 Scene/interiors/interior_b4914u22/cell_shop/Mesh [MeshBasicNodeMaterial]
- 6.2 ms ×1 Scene/interiors/interior_b3742u2/cell_shop/Mesh [MeshBasicNodeMaterial]
- 5.4 ms ×1 Scene/interiors/interior_b4914u24/cell_shop/Mesh [MeshBasicNodeMaterial]
- 5.4 ms ×1 Scene/interiors/interior_b669/cell_floor1/Mesh [MeshBasicNodeMaterial]
- 4 ms ×1 Scene/interiors/interior_b4914u6/cell_shop/Mesh [MeshBasicNodeMaterial]
- 3.6 ms ×1 Scene/interiors/interior_b4914u23/cell_shop/Mesh [MeshBasicNodeMaterial]

Worst main-thread task: 2414.5 ms at t=4.4 s. By src/ owner:
- 2063.4 ms r.renderObject @ src/render/vertexBuffers.ts:68
- 19.6 ms vertexTriangles @ src/vehicles/gen/builder.ts:513
- 12 ms ensureDentGeo @ src/vehicles/Vehicle.ts:1386
- 5.4 ms one @ src/vehicles/Vehicle.ts:1439
- 3.3 ms partialNormals @ src/vehicles/gen/builder.ts:532
- 2.2 ms knownNear @ src/ui/map/MapModel.ts:53
- 2.2 ms promote @ src/audio/core/voices.ts:228
- 1.1 ms update @ src/world/Storefronts.ts:126

All long tasks (> 50 ms), CPU samples by src/ owner:
- 4115.8 ms r.renderObject @ src/render/vertexBuffers.ts:68
- 19.6 ms vertexTriangles @ src/vehicles/gen/builder.ts:513
- 12 ms ensureDentGeo @ src/vehicles/Vehicle.ts:1386
- 6.5 ms update @ src/physics/Physics.ts:57
- 5.4 ms step @ src/vehicles/physics.ts:143
- 5.4 ms one @ src/vehicles/Vehicle.ts:1439
- 4.4 ms walk @ src/sim/peds.ts:900
- 3.3 ms dropDentGeo @ src/vehicles/Vehicle.ts:1404
- 3.3 ms partialNormals @ src/vehicles/gen/builder.ts:532
- 2.2 ms (anonymous) @ src/vehicles/physics.ts:346
- 2.2 ms (anonymous) @ src/main.ts:1393
- 2.2 ms rebuildOcc @ src/sim/traffic.ts:61

by leaf:
- 3417.1 ms getProgramParameter @ (native)
- 88.3 ms build @ node_modules/three/build/three.tsl.js:1851
- 36 ms getDataFromNode @ node_modules/three/build/three.webgpu.js:14596
- 28.3 ms (anonymous) @ node_modules/three/build/three.tsl.js:25251
- 19.6 ms vertexTriangles @ src/vehicles/gen/builder.ts:513
- 17.4 ms getEntry @ node_modules/three/build/three.tsl.js:25117
- 16.3 ms analyze @ node_modules/three/build/three.tsl.js:1729
- 15.3 ms texSubImage3D @ (native)

Long animation frames, script time:
- 10813.3 ms update @ node_modules/three/build/three.webgpu.js:5083 [user-callback]
- 35.4 ms (anon) @ src/vehicles/assets.ts:121 [event-listener]
- 22.2 ms (anon) @ src/audio/assets/bank.ts:70 [event-listener]
- 10.4 ms (anon) @ src/audio/vehicles/engineGrains.ts:48 [resolve-promise]

## crowd

Loop sections (mean ms/frame): render submit 16.8 · player+physics+gameplay 5.9 · sim 2.9 · audio 1.8 · missions+companions+parked 1.7 · interiors 0.9 · input+ui 0.8 · combat bodies+fx+crowd 0.7 · traffic 0.3 · atmosphere+env 0.2

Blocking shader program links (getProgramParameter > 2 ms), by object [material]:
- 7.2 ms ×1 Scene/interiors/interior_b3905u2/cell_shop/Mesh [MeshBasicNodeMaterial]
- 6.2 ms ×1 Scene/interiors/interior_b3715/cell_floor1/Mesh [MeshBasicNodeMaterial]
- 6.2 ms ×1 Scene/interiors/interior_b3905u1/cell_shop/Mesh [MeshBasicNodeMaterial]
- 5.9 ms ×1 Scene/interiors/interior_b1197/cell_floor1/Mesh [MeshBasicNodeMaterial]
- 3.8 ms ×1 Scene/interiors/interior_b4914u26/cell_shop/Mesh [MeshBasicNodeMaterial]
- 3.8 ms ×1 Scene/interiors/interior_b3432/cell_floor1/Mesh [MeshBasicNodeMaterial]
- 3.4 ms ×1 Scene/interiors/interior_b3409u1/cell_shop/Mesh [MeshBasicNodeMaterial]
- 3.3 ms ×1 Scene/interiors/interior_b4914u27/cell_shop/Mesh [MeshBasicNodeMaterial]
- 3.3 ms ×1 Scene/interiors/interior_b3272/cell_floor1/Mesh [MeshBasicNodeMaterial]
- 3.1 ms ×1 Scene/interiors/interior_b3587/cell_floor1/Mesh [MeshBasicNodeMaterial]

Worst main-thread task: 72.6 ms at t=1.3 s. By src/ owner:
- 26.2 ms r.renderObject @ src/render/vertexBuffers.ts:68
- 1.1 ms fixed @ src/engine/Driving.ts:169
- 1.1 ms update @ src/physics/Physics.ts:57
- 1.1 ms updateFrame @ src/gameplay/index.ts:2314
- 1.1 ms firstOn @ src/sim/traffic.ts:564
- 1.1 ms query @ src/sim/network.ts:150
- 1.1 ms bandAt @ src/sim/peds.ts:64
- 1.1 ms stepPeds @ src/sim/peds.ts:773

All long tasks (> 50 ms), CPU samples by src/ owner:
- 100.3 ms r.renderObject @ src/render/vertexBuffers.ts:68
- 13.1 ms update @ src/physics/Physics.ts:57
- 7.6 ms (anonymous) @ src/physics/Physics.ts:138
- 5.4 ms loadFamily @ src/audio/assets/bank.ts:87
- 4.4 ms query @ src/sim/network.ts:150
- 3.3 ms update @ src/interiors/runtime/Interiors.ts:121
- 3.3 ms update @ src/vehicles/Vehicle.ts:974
- 2.2 ms vehicleContacts @ src/sim/traffic.ts:1187
- 2.2 ms ix @ src/sim/network.ts:135
- 2.2 ms (anonymous) @ src/interiors/runtime/Interiors.ts:601
- 2.2 ms updateLightsAndFx @ src/vehicles/Vehicle.ts:1872
- 2.2 ms step @ src/sim/index.ts:241

by leaf:
- 8.7 ms getProgramParameter @ (native)
- 5.4 ms wasm-function[96] @ 00bc1dde
- 4.4 ms query @ src/sim/network.ts:150
- 4.4 ms get needsGeometryUpdate @ node_modules/three/build/three.webgpu.js:6118
- 4.4 ms bufferSubData @ (native)
- 4.4 ms fetch @ (native)
- 3.3 ms update @ src/interiors/runtime/Interiors.ts:121
- 3.3 ms updateMatrix @ node_modules/three/build/three.core.js:13039

Long animation frames, script time:
- 560.6 ms update @ node_modules/three/build/three.webgpu.js:5083 [user-callback]

