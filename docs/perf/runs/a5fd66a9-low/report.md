# Perf run a5fd66a9 · low · webgl2

2026-12-10T09:44:29.167Z · seed 1974 · SwiftShader (relative numbers only)

| phase | s | frames | loop CPU p50 / p95 / p99 / worst ms | CPU hitches | long tasks (n / worst ms, effective) | shader link waits (n / ms) | GC n / total / worst ms | heap MB start→end (max) | rAF interval p50 / worst ms |
|---|---|---|---|---|---|---|---|---|---|
| boot | 11.9 | 53 | 67.1 / 1130.2 / 1704.4 / **1704.4** | 4 | 12 / 1713.8 | 38 / 1911.1 | 56 / 207.5 / 36.9 | 98.87→342.02 (370.16) | 16.7 / 2266.6 |
| intro | 93.5 | 216 | 12.7 / 53.4 / 155.4 / **21572.5** | 18 | 18 / 21575 | 68 / 14607.7 | 96 / 995.5 / 27 | 375.59→436.55 (584.36) | 250 / 31998.8 |
| dialogue | 23.4 | 82 | 21.6 / 38.2 / 44.9 / **45.7** | 0 | 2 / 371.2 | 0 / 0 | 8 / 14.9 / 3.3 | 417.96→434.41 (450.93) | 283.3 / 616.7 |
| walk | 22.5 | 77 | 18.6 / 32.8 / 56.5 / **80.8** | 2 | 3 / 395.1 | 1 / 4.5 | 6 / 30.4 / 21.1 | 441.59→439.61 (454.6) | 299.9 / 666.6 |
| diner | 15.9 | 56 | 28.8 / 65.6 / 76.3 / **95.3** | 1 | 6 / 368.2 | 0 / 0 | 7 / 43.4 / 16.9 | 447.3→550.67 (563.35) | 283.3 / 683.4 |
| corwin | 14.7 | 42 | 36.5 / 85.8 / 179.7 / **179.7** | 2 | 13 / 471.4 | 0 / 0 | 13 / 123.5 / 33.6 | 575.98→739.7 (851.42) | 333.3 / 766.6 |
| car-enter | 5 | 15 | 29.8 / 80.2 / 518.7 / **518.7** | 1 | 6 / 523.4 | 0 / 0 | 7 / 50.6 / 23 | 752.83→551.7 (799.17) | 316.7 / 899.9 |
| drive | 24.6 | 88 | 22.9 / 41.6 / 351.9 / **355.9** | 2 | 4 / 406.2 | 0 / 0 | 14 / 105.7 / 17.1 | 572.48→705.51 (728.77) | 266.8 / 650.1 |
| crowd | 21 | 70 | 22.4 / 32 / 35.7 / **37.8** | 0 | 0 / 0 | 0 / 0 | 6 / 8.3 / 1.7 | 711.43→738.05 (738.05) | 300 / 749.9 |

## boot

Loop sections (mean ms/frame): render submit 198.3 · traffic 59.3 · player+physics+gameplay 25.3 · sim 10.3 · missions+companions+parked 9.7 · atmosphere+env 1.5 · input+ui 1 · traffic: car lights 0.9 · combat bodies+fx+crowd 0.8 · world streaming 0.6

Draw calls p50 199 (max 199), triangles p50 1.49 M

Worst hitches (t s into phase, rAF interval ms, loop CPU ms, top loop sections):
- t=4.6 s · 1766.7 ms · cpu 1704.4 · render submit 1686.5, player+physics+gameplay 14.3, input+ui 3.2
- t=10.2 s · 2266.6 ms · cpu 1130.2 · traffic 824.5, render submit 156.6, missions+companions+parked 122.8
- t=2.9 s · 1599.9 ms · cpu 713.4 · render submit 636.1, player+physics+gameplay 69.7, atmosphere+env 5
- t=5.9 s · 1233.2 ms · cpu 236.1 · player+physics+gameplay 188.4, render submit 41.1, world streaming 5.8

Blocking shader program links (getProgramParameter > 2 ms), by object [material]:
- 1050.8 ms ×1 Scene/world/chunk_-1_-1/Group/plugs [MeshStandardNodeMaterial]
- 440.7 ms ×1 Scene/world/chunk_-1_-1/Group/spill [MeshBasicNodeMaterial]
- 59.9 ms ×1 Scene/streetFurniture/osmSignals/signalPoles [MeshStandardMaterial]
- 50.7 ms ×2 Scene/vehicle-traffic/Mesh [MeshBasicNodeMaterial]
- 49.9 ms ×3 Scene/parks/Mesh [MeshStandardNodeMaterial]
- 28.8 ms ×1 Scene/storefronts/storefrontSigns [MeshStandardNodeMaterial]
- 24.4 ms ×1 Scene/streetLights/Mesh [MeshStandardNodeMaterial]
- 22.5 ms ×1 Scene/world/chunk_-1_-1/Group/buildings [MeshStandardNodeMaterial]
- 18 ms ×1 Scene/parks/Group/Mesh [MeshStandardNodeMaterial]
- 14.8 ms ×1 (outside renderObject)

Worst main-thread task: 1713.8 ms at t=2.9 s. By src/ owner:
- 1671.4 ms r.renderObject @ src/render/vertexBuffers.ts:68
- 9.8 ms compactPieces @ src/physics/Physics.ts:29
- 6.5 ms vert @ src/physics/Physics.ts:36
- 2.2 ms (anonymous) @ src/main.ts:1285
- 1.1 ms frame @ src/ui/LoadingSkyline.ts:81
- 1.1 ms update @ src/render/HdriSky.ts:104
- 1.1 ms compact @ src/physics/Physics.ts:103
- 1.1 ms render @ src/render/PostFX.ts:203

All long tasks (> 50 ms), CPU samples by src/ owner:
- 2595.5 ms r.renderObject @ src/render/vertexBuffers.ts:68
- 201.8 ms splitAtPlanes @ src/vehicles/gen/builder.ts:467
- 134.2 ms make @ src/vehicles/gen/builder.ts:386
- 130.9 ms extractRegions @ src/vehicles/gen/builder.ts:372
- 105.8 ms (anonymous) @ src/physics/Physics.ts:184
- 82.9 ms weldNormals @ src/vehicles/gen/builder.ts:233
- 81.8 ms splitForInstancing @ src/vehicles/traffic.ts:20
- 77.5 ms build @ src/vehicles/gen/builder.ts:183
- 70.9 ms update @ src/physics/Physics.ts:92
- 64.4 ms generate @ src/vehicles/gen/body.ts:66
- 54.6 ms wideOf @ src/sim/traffic.ts:475
- 39.3 ms tri @ src/vehicles/gen/builder.ts:339

by leaf:
- 1800.2 ms WebGL2RenderingContext.getProgramParameter @ probe.js
- 197.5 ms splitAtPlanes @ src/vehicles/gen/builder.ts:467
- 115.6 ms make @ src/vehicles/gen/builder.ts:386
- 114.6 ms extractRegions @ src/vehicles/gen/builder.ts:372
- 82.9 ms weldNormals @ src/vehicles/gen/builder.ts:233
- 79.6 ms splitForInstancing @ src/vehicles/traffic.ts:20
- 76.4 ms wasm-function[96] @ 00bc1dde
- 72 ms removeChain @ node_modules/three/build/three.webgpu.js:13405

Long animation frames, script time:
- 4378.7 ms update @ node_modules/three/build/three.webgpu.js:5083 [user-callback]
- 537.4 ms (anon) @ src/characters/anim/AnimLibrary.ts:48 [resolve-promise]
- 146.9 ms (anon) @ src/world/World.ts:146 [event-listener]
- 126 ms (anon) @ src/main.ts:154 [resolve-promise]
- 125.5 ms (anon) @ src/audio/index.ts:183 [resolve-promise]
- 106.6 ms (anon) @ src/vehicles/gen/decals.ts:21 [resolve-promise]

## intro

Loop sections (mean ms/frame): render submit 109.9 · player+physics+gameplay 2.6 · audio 1.3 · sim 1.2 · traffic 1.1 · missions+companions+parked 1 · combat bodies+fx+crowd 0.8 · atmosphere+env 0.7 · input+ui 0.6 · world streaming 0.4

Draw calls p50 202 (max 4988), triangles p50 1.49 M

Worst hitches (t s into phase, rAF interval ms, loop CPU ms, top loop sections):
- t=45.1 s · 31998.8 ms · cpu 21572.5 · render submit 21543.2, traffic 10.6, player+physics+gameplay 8.9
- t=2.9 s · 649.9 ms · cpu 332.2 · traffic 120, missions+companions+parked 101.2, render submit 48.1
- t=45.6 s · 550 ms · cpu 155.4 · render submit 121.8, player+physics+gameplay 12.5, sim 8.4
- t=10.3 s · 4133.1 ms · cpu 141 · render submit 79.8, sim 40.8, player+physics+gameplay 9.5
- t=93.0 s · 400 ms · cpu 99.5 · render submit 55.8, sim 20.6, input+ui 6.8
- t=92.2 s · 366.6 ms · cpu 84 · player+physics+gameplay 35.5, missions+companions+parked 22.6, render submit 10.3
- t=46.6 s · 333.3 ms · cpu 79.2 · atmosphere+env 32.3, render submit 31.3, player+physics+gameplay 7.5
- t=1.8 s · 350 ms · cpu 74.6 · player+physics+gameplay 28.8, world streaming 23.5, render submit 14.8

Blocking shader program links (getProgramParameter > 2 ms), by object [material]:
- 3209.6 ms ×1 Scene/signalHeads/signalHousings [MeshStandardMaterial]
- 2941.9 ms ×2 Scene/crowd/Mesh [MeshStandardNodeMaterial]
- 1337.7 ms ×1 Scene/warmup/interiors_warmup/cell_warm [MeshBasicNodeMaterial]
- 1193.6 ms ×1 Scene/warmup/vehicle-warmup/vehicle:promenade/LOD/Mesh [veh-paint-met-worn-shaped-cab-see-trimlow]
- 902.8 ms ×1 Scene/Mesh [MeshBasicNodeMaterial]
- 744.5 ms ×1 Scene/warmup/vehicle-warmup/vehicle:promenade/LOD/Mesh [veh-vinyl-flat-worn-shaped-cab-see-trimlow]
- 642 ms ×1 vehicle-warmup/vehicle:promenade/LOD/Group/Group/veh-morph [veh-shut-met-worn-shaped-cab-see-trimlow]
- 592.8 ms ×1 Scene/warmup/vehicle-warmup/vehicle:stakebed/LOD/Mesh [veh-chrome-met-worn-shaped-cab-see-trimlow]
- 563.2 ms ×1 warmup/vehicle-warmup/vehicle:stakebed/LOD/Group/veh-morph [veh-wood-met-worn-shaped-cab-see-trimlow]
- 524.7 ms ×1 Scene/character:char.teddy_arce:74/SkinnedMesh [MeshSSSNodeMaterial]

Worst main-thread task: 21575 ms at t=15.0 s. By src/ owner:
- 19564.9 ms r.renderObject @ src/render/vertexBuffers.ts:68
- 6.5 ms vert @ src/physics/Physics.ts:36
- 3.3 ms (anonymous) @ src/interiors/runtime/material.ts:37
- 2.2 ms (anonymous) @ src/main.ts:1285
- 2.2 ms (anonymous) @ src/render/lampLight.ts:56
- 2.2 ms (no src/ frame) getHash @ node_modules/three/build/three.tsl.js:1488
- 1.1 ms (no src/ frame) raf @ probe.js
- 1.1 ms footIK @ src/characters/Character.ts:777

All long tasks (> 50 ms), CPU samples by src/ owner:
- 19910.8 ms r.renderObject @ src/render/vertexBuffers.ts:68
- 615.3 ms hash3 @ src/vehicles/gen/morphs.ts:8
- 380.8 ms addDamageMorphs @ src/vehicles/gen/morphs.ts:78
- 74.2 ms extractRegions @ src/vehicles/gen/builder.ts:372
- 49.1 ms weldNormals @ src/vehicles/gen/builder.ts:233
- 46.9 ms zoneDisplacement @ src/vehicles/gen/morphs.ts:25
- 43.6 ms tri @ src/vehicles/gen/builder.ts:339
- 41.5 ms build @ src/vehicles/gen/builder.ts:183
- 38.2 ms vertexTriangles @ src/vehicles/gen/builder.ts:529
- 32.7 ms vnoise @ src/vehicles/gen/morphs.ts:13
- 31.6 ms ensureDentGeo @ src/vehicles/Vehicle.ts:1398
- 30.5 ms l @ src/vehicles/gen/morphs.ts:17

by leaf:
- 13684.4 ms getProgramParameter @ (native)
- 1146.6 ms build @ node_modules/three/build/three.tsl.js:1851
- 615.3 ms hash3 @ src/vehicles/gen/morphs.ts:8
- 297.8 ms getDataFromNode @ node_modules/three/build/three.webgpu.js:14596
- 202.9 ms analyze @ node_modules/three/build/three.tsl.js:1729
- 198.6 ms _getChildren @ node_modules/three/build/three.tsl.js:1356
- 152.7 ms addDamageMorphs @ src/vehicles/gen/morphs.ts:78
- 122.2 ms getNodeType @ node_modules/three/build/three.tsl.js:1567

Long animation frames, script time:
- 23350.4 ms update @ node_modules/three/build/three.webgpu.js:5083 [user-callback]
- 1927.1 ms (anon) :-1
- 276.5 ms done @ node_modules/three/build/three.webgpu.js:22331 [user-callback]
- 130.1 ms (anon) @ src/cinematics/content.ts:11 [resolve-promise]
- 120.7 ms (anon) @ src/characters/crowd/CrowdRenderer.ts:280 [event-listener]
- 47.9 ms (anon) @ src/audio/assets/bank.ts:70 [event-listener]

## dialogue

Loop sections (mean ms/frame): render submit 10.8 · sim 4.5 · player+physics+gameplay 2.2 · audio 1.8 · combat bodies+fx+crowd 1.2 · input+ui 1.1 · traffic 0.5 · missions+companions+parked 0.5 · atmosphere+env 0.3 · interiors 0.3

Draw calls p50 277 (max 282), triangles p50 1.60 M

Worst main-thread task: 371.2 ms at t=23.4 s. By src/ owner:

All long tasks (> 50 ms), CPU samples by src/ owner:
- 9.8 ms r.renderObject @ src/render/vertexBuffers.ts:68
- 2.2 ms stepVehicles @ src/sim/traffic.ts:1039
- 2.2 ms step @ src/sim/index.ts:241
- 2.2 ms nearestOn @ src/audio/world/foreshadow.ts:110
- 1.1 ms project @ src/main.ts:1030
- 1.1 ms update @ src/world/Atmosphere.ts:146
- 1.1 ms (anonymous) @ src/main.ts:1450
- 1.1 ms policePedTick @ src/sim/police.ts:374
- 1.1 ms idm @ src/sim/traffic.ts:575
- 1.1 ms cellsNear @ src/sim/network.ts:144
- 1.1 ms writeViews @ src/sim/vendors.ts:550
- 1.1 ms draw @ src/vehicles/traffic.ts:257

by leaf:
- 3.3 ms bufferSubData @ (native)
- 2.2 ms stepVehicles @ src/sim/traffic.ts:1039
- 2.2 ms step @ src/sim/index.ts:241
- 2.2 ms nearestOn @ src/audio/world/foreshadow.ts:110
- 1.1 ms getBoundingClientRect @ (native)
- 1.1 ms update @ src/world/Atmosphere.ts:146
- 1.1 ms (anonymous) @ src/main.ts:1450
- 1.1 ms policePedTick @ src/sim/police.ts:374

Long animation frames, script time:
- 107.3 ms update @ node_modules/three/build/three.webgpu.js:5083 [user-callback]

## walk

Loop sections (mean ms/frame): render submit 9.6 · sim 3.3 · player+physics+gameplay 2.6 · audio 1.8 · input+ui 1.4 · combat bodies+fx+crowd 1.2 · missions+companions+parked 0.5 · traffic 0.4 · atmosphere+env 0.3 · interiors 0.3

Draw calls p50 277 (max 318), triangles p50 1.63 M

Worst hitches (t s into phase, rAF interval ms, loop CPU ms, top loop sections):
- t=1.8 s · 366.7 ms · cpu 80.8 · render submit 42.1, combat bodies+fx+crowd 13.5, player+physics+gameplay 11.3
- t=4.8 s · 316.6 ms · cpu 56.5 · input+ui 23.8, render submit 18.7, sim 5.8

Blocking shader program links (getProgramParameter > 2 ms), by object [material]:
- 4.5 ms ×1 Scene/groundItems/item:flower_stand.carnation/contactShadow [MeshBasicNodeMaterial]

Worst main-thread task: 395.1 ms at t=22.5 s. By src/ owner:

All long tasks (> 50 ms), CPU samples by src/ owner:
- 40.4 ms r.renderObject @ src/render/vertexBuffers.ts:68
- 4.4 ms stepPeds @ src/sim/peds.ts:773
- 2.2 ms ray @ src/gameplay/scene/RapierWorldQuery.ts:17
- 2.2 ms rested @ src/render/itemModels.ts:161
- 2.2 ms setAgents @ src/characters/crowd/CrowdRenderer.ts:562
- 2.2 ms walk @ src/sim/peds.ts:900
- 1.1 ms byId @ src/gameplay/integration/simAdapter.ts:85
- 1.1 ms update @ src/world/StreetFurniture.ts:180
- 1.1 ms alignToNormal @ src/characters/anim/IK.ts:62
- 1.1 ms cartHit @ src/gameplay/index.ts:3499
- 1.1 ms emit @ src/gameplay/core/events.ts:12
- 1.1 ms conf @ src/gameplay/police/description.ts:67

by leaf:
- 4.4 ms stepPeds @ src/sim/peds.ts:773
- 4.4 ms getProgramParameter @ (native)
- 3.3 ms bindBuffer @ (native)
- 3.3 ms bufferSubData @ (native)
- 2.2 ms setAgents @ src/characters/crowd/CrowdRenderer.ts:562
- 2.2 ms walk @ src/sim/peds.ts:900
- 2.2 ms draw @ node_modules/three/build/three.webgpu.js:36607
- 2.2 ms getForRender @ node_modules/three/build/three.webgpu.js:8113

Long animation frames, script time:
- 252.9 ms update @ node_modules/three/build/three.webgpu.js:5083 [user-callback]

## diner

Loop sections (mean ms/frame): render submit 14 · sim 5.1 · player+physics+gameplay 4 · audio 3 · input+ui 1.9 · combat bodies+fx+crowd 1.4 · interiors 0.9 · traffic 0.6 · missions+companions+parked 0.6 · atmosphere+env 0.3

Draw calls p50 289 (max 354), triangles p50 1.54 M

Worst hitches (t s into phase, rAF interval ms, loop CPU ms, top loop sections):
- t=6.2 s · 316.7 ms · cpu 95.3 · render submit 51.2, player+physics+gameplay 25.2, sim 8.7

Worst main-thread task: 368.2 ms at t=15.9 s. By src/ owner:

All long tasks (> 50 ms), CPU samples by src/ owner:
- 104.7 ms packVertexBuffersSteps @ src/characters/render/meshes.ts:65
- 69.8 ms r.renderObject @ src/render/vertexBuffers.ts:68
- 50.2 ms strandTangentsSteps @ src/characters/render/meshes.ts:31
- 34.9 ms CrowdRenderer.worker.onmessage @ src/characters/crowd/CrowdRenderer.ts:280
- 18.5 ms toGeometry @ src/characters/render/meshes.ts:6
- 5.5 ms update @ src/physics/Physics.ts:92
- 5.5 ms airUpdate @ src/audio/world/roomTone.ts:80
- 4.4 ms fixedUpdate @ src/player/PlayerController.ts:75
- 4.4 ms acUnitSource @ src/audio/synth/live.ts:329
- 4.4 ms add @ src/sim/network.ts:137
- 3.3 ms project @ src/main.ts:1030
- 3.3 ms ray @ src/physics/Physics.ts:194

by leaf:
- 104.7 ms packVertexBuffersSteps @ src/characters/render/meshes.ts:65
- 50.2 ms strandTangentsSteps @ src/characters/render/meshes.ts:31
- 34.9 ms CrowdRenderer.worker.onmessage @ src/characters/crowd/CrowdRenderer.ts:280
- 8.7 ms getY @ node_modules/three/build/three.core.js:17381
- 5.5 ms bufferSubData @ (native)
- 5.5 ms airUpdate @ src/audio/world/roomTone.ts:80
- 5.5 ms bindBuffer @ (native)
- 4.4 ms multiplyMatrices @ node_modules/three/build/three.core.js:10564

Long animation frames, script time:
- 402.7 ms update @ node_modules/three/build/three.webgpu.js:5083 [user-callback]
- 332.9 ms (anon) @ src/characters/crowd/CrowdRenderer.ts:280 [event-listener]
- 33 ms (anon) @ src/interiors/runtime/Interiors.ts:92 [event-listener]

## corwin

Loop sections (mean ms/frame): render submit 17.7 · player+physics+gameplay 11.3 · sim 4.6 · audio 2.9 · missions+companions+parked 2.2 · input+ui 2 · interiors 1.4 · combat bodies+fx+crowd 1.4 · atmosphere+env 0.9 · traffic 0.6

Draw calls p50 300 (max 329), triangles p50 1.57 M

Worst hitches (t s into phase, rAF interval ms, loop CPU ms, top loop sections):
- t=0.9 s · 600 ms · cpu 179.7 · render submit 49.8, sim 34.3, missions+companions+parked 30.2
- t=2.1 s · 516.7 ms · cpu 165.4 · render submit 42, sim 26.3, input+ui 25.7

Worst main-thread task: 471.4 ms at t=13.3 s. By src/ owner:
- 210.6 ms packVertexBuffersSteps @ src/characters/render/meshes.ts:65
- 33.8 ms strandTangentsSteps @ src/characters/render/meshes.ts:31
- 29.5 ms CrowdRenderer.worker.onmessage @ src/characters/crowd/CrowdRenderer.ts:280
- 12 ms toGeometry @ src/characters/render/meshes.ts:6
- 1.1 ms hairSkinnedMeshSteps @ src/characters/render/meshes.ts:103

All long tasks (> 50 ms), CPU samples by src/ owner:
- 488.8 ms packVertexBuffersSteps @ src/characters/render/meshes.ts:65
- 166.9 ms strandTangentsSteps @ src/characters/render/meshes.ts:31
- 140.7 ms r.renderObject @ src/render/vertexBuffers.ts:68
- 108 ms CrowdRenderer.worker.onmessage @ src/characters/crowd/CrowdRenderer.ts:280
- 44.7 ms (anonymous) @ src/physics/Physics.ts:184
- 43.6 ms toGeometry @ src/characters/render/meshes.ts:6
- 17.5 ms vert @ src/physics/Physics.ts:36
- 12 ms update @ src/physics/Physics.ts:92
- 7.6 ms setInstances @ src/vehicles/traffic.ts:246
- 7.6 ms walk @ src/sim/peds.ts:900
- 6.5 ms (anonymous) @ src/interiors/runtime/Interiors.ts:501
- 6.5 ms loadFamily @ src/audio/assets/bank.ts:87

by leaf:
- 487.7 ms packVertexBuffersSteps @ src/characters/render/meshes.ts:65
- 166.9 ms strandTangentsSteps @ src/characters/render/meshes.ts:31
- 108 ms CrowdRenderer.worker.onmessage @ src/characters/crowd/CrowdRenderer.ts:280
- 33.8 ms wasm-function[96] @ 00bc1dde
- 20.7 ms bufferSubData @ (native)
- 17.5 ms vert @ src/physics/Physics.ts:36
- 14.2 ms bindBuffer @ (native)
- 8.7 ms fromBufferAttribute @ node_modules/three/build/three.core.js:5975

Long animation frames, script time:
- 1149.9 ms update @ node_modules/three/build/three.webgpu.js:5083 [user-callback]
- 1119.5 ms (anon) @ src/characters/crowd/CrowdRenderer.ts:280 [event-listener]
- 69.8 ms (anon) @ src/world/World.ts:146 [event-listener]
- 46.5 ms (anon) @ src/interiors/runtime/Interiors.ts:92 [event-listener]
- 6 ms (anon) @ src/audio/assets/bank.ts:70 [event-listener]
- 5.3 ms (anon) @ src/audio/assets/bank.ts:40 [resolve-promise]

## car-enter

Loop sections (mean ms/frame): render submit 43 · player+physics+gameplay 13.9 · sim 4.5 · audio 2.4 · combat bodies+fx+crowd 1.8 · input+ui 1.1 · world streaming 0.6 · interiors 0.6 · missions+companions+parked 0.6 · atmosphere+env 0.4

Draw calls p50 317 (max 317), triangles p50 1.64 M

Worst hitches (t s into phase, rAF interval ms, loop CPU ms, top loop sections):
- t=4.2 s · 899.9 ms · cpu 518.7 · render submit 477.5, player+physics+gameplay 19.7, audio 5.7

Worst main-thread task: 523.4 ms at t=3.5 s. By src/ owner:
- 306.6 ms r.renderObject @ src/render/vertexBuffers.ts:68
- 3.3 ms update @ src/physics/Physics.ts:92
- 2.2 ms vert @ src/physics/Physics.ts:36
- 2.2 ms (anonymous) @ src/physics/Physics.ts:184
- 2.2 ms fixed @ src/engine/Driving.ts:169
- 2.2 ms step @ src/vehicles/physics.ts:143
- 2.2 ms update @ src/vehicles/Vehicle.ts:986
- 2.2 ms sampleContacts @ src/vehicles/physics.ts:338

All long tasks (> 50 ms), CPU samples by src/ owner:
- 357.8 ms r.renderObject @ src/render/vertexBuffers.ts:68
- 52.4 ms make @ src/vehicles/gen/builder.ts:386
- 45.8 ms (anonymous) @ src/physics/Physics.ts:184
- 43.6 ms addDamageMorphs @ src/vehicles/gen/morphs.ts:78
- 37.1 ms hash3 @ src/vehicles/gen/morphs.ts:8
- 27.3 ms build @ src/vehicles/gen/builder.ts:183
- 20.7 ms vert @ src/physics/Physics.ts:36
- 5.5 ms extractRegions @ src/vehicles/gen/builder.ts:372
- 5.5 ms withInnerSkin @ src/vehicles/gen/builder.ts:410
- 4.4 ms update @ src/physics/Physics.ts:92
- 4.4 ms walk @ src/sim/peds.ts:900
- 4.4 ms weldNormals @ src/vehicles/gen/builder.ts:233

by leaf:
- 63.3 ms build @ node_modules/three/build/three.tsl.js:1851
- 49.1 ms make @ src/vehicles/gen/builder.ts:386
- 39.3 ms wasm-function[96] @ 00bc1dde
- 37.1 ms hash3 @ src/vehicles/gen/morphs.ts:8
- 24 ms build @ src/vehicles/gen/builder.ts:183
- 20.7 ms vert @ src/physics/Physics.ts:36
- 20.7 ms getX @ node_modules/three/build/three.core.js:17348
- 16.4 ms getDataFromNode @ node_modules/three/build/three.webgpu.js:14596

Long animation frames, script time:
- 830.4 ms update @ node_modules/three/build/three.webgpu.js:5083 [user-callback]
- 55.5 ms (anon) @ src/world/World.ts:146 [event-listener]

## drive

Loop sections (mean ms/frame): render submit 18.9 · player+physics+gameplay 5.4 · sim 2.9 · audio 1.4 · input+ui 0.8 · interiors 0.6 · missions+companions+parked 0.4 · combat bodies+fx+crowd 0.4 · traffic 0.3 · atmosphere+env 0.2

Draw calls p50 383 (max 427), triangles p50 1.63 M

Worst hitches (t s into phase, rAF interval ms, loop CPU ms, top loop sections):
- t=1.1 s · 483.3 ms · cpu 355.9 · render submit 308.6, player+physics+gameplay 39.1, audio 2.5
- t=0.6 s · 616.6 ms · cpu 351.9 · render submit 326, player+physics+gameplay 10, audio 9.1

Worst main-thread task: 406.2 ms at t=24.6 s. By src/ owner:

All long tasks (> 50 ms), CPU samples by src/ owner:
- 566.2 ms r.renderObject @ src/render/vertexBuffers.ts:68
- 8.7 ms (anonymous) @ src/physics/Physics.ts:184
- 8.7 ms ensureDentGeo @ src/vehicles/Vehicle.ts:1398
- 8.7 ms vertexTriangles @ src/vehicles/gen/builder.ts:529
- 4.4 ms loadFamily @ src/audio/assets/bank.ts:87
- 3.3 ms vert @ src/physics/Physics.ts:36
- 3.3 ms partialNormals @ src/vehicles/gen/builder.ts:548
- 3.3 ms step @ src/vehicles/physics.ts:143
- 2.2 ms update @ src/physics/Physics.ts:92
- 2.2 ms dropDentGeo @ src/vehicles/Vehicle.ts:1416
- 2.2 ms upload @ src/main.ts:1471
- 2.2 ms update @ src/interiors/runtime/Interiors.ts:124

by leaf:
- 103.6 ms build @ node_modules/three/build/three.tsl.js:1851
- 33.8 ms getEntry @ node_modules/three/build/three.tsl.js:25117
- 30.5 ms getDataFromNode @ node_modules/three/build/three.webgpu.js:14596
- 18.5 ms texSubImage3D @ (native)
- 17.5 ms _getChildren @ node_modules/three/build/three.tsl.js:1356
- 15.3 ms analyze @ node_modules/three/build/three.tsl.js:1729
- 10.9 ms generateNodeType @ node_modules/three/build/three.tsl.js:6200
- 10.9 ms generate @ node_modules/three/build/three.tsl.js:6286

Long animation frames, script time:
- 927.2 ms update @ node_modules/three/build/three.webgpu.js:5083 [user-callback]
- 41.9 ms (anon) @ src/vehicles/assets.ts:148 [event-listener]
- 34.9 ms (anon) @ src/audio/vehicles/engineGrains.ts:48 [resolve-promise]
- 12.3 ms (anon) @ src/audio/assets/bank.ts:40 [resolve-promise]
- 7.9 ms (anon) @ src/audio/vehicles/engineGrains.ts:43 [resolve-promise]
- 6.5 ms step @ src/ui/map/MiniMap.ts:263 [user-callback]

## crowd

Loop sections (mean ms/frame): render submit 11.7 · player+physics+gameplay 5.2 · sim 2.6 · audio 1.1 · input+ui 0.9 · interiors 0.5 · combat bodies+fx+crowd 0.4 · traffic 0.3 · missions+companions+parked 0.3 · atmosphere+env 0.2

Draw calls p50 389 (max 406), triangles p50 1.74 M

Long animation frames, script time:
- 49.5 ms update @ node_modules/three/build/three.webgpu.js:5083 [user-callback]

