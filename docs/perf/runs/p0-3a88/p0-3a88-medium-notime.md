# Perf run 3a883d02 · medium · webgl2

2026-12-17T04:06:03.155Z · seed 1974 · SwiftShader (relative numbers only)

| phase | s | frames | loop CPU p50 / p95 / p99 / worst ms | CPU hitches | long tasks (n / worst ms, effective) | shader link waits (n / ms) | GC n / total / worst ms | heap MB start→end (max) | rAF interval p50 / worst ms |
|---|---|---|---|---|---|---|---|---|---|
| boot | 20.8 | 291 | 28.9 / 1097.8 / 1653.7 / **1653.7** | 5 | 12 / 1658.6 | 48 / 2575.5 | 35 / 134.6 / 12.4 | 46.09→467.33 (467.33) | 16.7 / 2066.7 |
| intro | 267.1 | 249 | 24 / 364.2 / 12125.5 / **36679.2** | 38 | 68 / 36680.2 | 184 / 85654.5 | 296 / 1472.8 / 67.6 | 491.25→477.82 (944.17) | 583.3 / 42465.1 |
| dialogue | 22.9 | 35 | 25.4 / 43.2 / 78.3 / **78.3** | 1 | 2 / 79.7 | 4 / 36.2 | 21 / 20.4 / 2 | 477.01→524.16 (524.16) | 650 / 950 |

## boot

Loop sections (mean ms/frame): render submit 173.2 · player+physics+gameplay 16.8 · sim 8.3 · atmosphere+env 0.9 · input+ui 0.6 · world streaming 0.3 · missions+companions+parked 0.3 · interiors 0.1 · combat bodies+fx+crowd 0.1 · traffic 0

Draw calls p50 143 (max 145), triangles p50 2.44 M

Worst hitches (t s into phase, rAF interval ms, loop CPU ms, top loop sections):
- t=8.8 s · 1733.2 ms · cpu 1653.7 · render submit 1638.3, player+physics+gameplay 10.2, input+ui 3.7
- t=7.0 s · 2066.7 ms · cpu 1097.8 · render submit 1011.3, player+physics+gameplay 78.8, atmosphere+env 5.5
- t=10.5 s · 1699.9 ms · cpu 602.6 · render submit 523.9, player+physics+gameplay 74.5, atmosphere+env 3.7
- t=17.1 s · 649.9 ms · cpu 151.8 · sim 106.7, render submit 36.4, player+physics+gameplay 5.9
- t=12.0 s · 1049.9 ms · cpu 112.5 · player+physics+gameplay 58.1, render submit 53.8, input+ui 0.4

Blocking shader program links (getProgramParameter > 2 ms), by object [material]:
- 929.8 ms ×1 Scene/world/chunk_-1_-1/Group/plugs [MeshStandardNodeMaterial]
- 449.7 ms ×1 Scene/world/chunk_-1_-1/Group/spill [MeshBasicNodeMaterial]
- 365 ms ×1 Shadow Map [ ID: 86 ]/world/chunk#_-1/Group/props [MeshStandardNodeMaterial]
- 177.9 ms ×1 Scene/streetFurniture/osmSignals/signalPoles [MeshStandardMaterial]
- 120.7 ms ×3 Scene/parks/Mesh [MeshStandardNodeMaterial]
- 102.7 ms ×3 Scene/streetFurniture/osmSignals/Mesh [MeshBasicNodeMaterial]
- 51.6 ms ×1 Shadow Map [ ID: 86 ]/world/chunk#_-1/Group/buildings [MeshStandardNodeMaterial]
- 47.7 ms ×1 Scene/parks/Mesh [MeshStandardMaterial]
- 36.5 ms ×2 Scene/Mesh [MeshBasicNodeMaterial]
- 34.5 ms ×1 Scene/world/chunk_-1_-1/Group/buildings [MeshStandardNodeMaterial]

Worst main-thread task: 1658.6 ms at t=7.1 s. By src/ owner:
- 1654 ms r.renderObject @ src/render/vertexBuffers.ts:68
- 5.4 ms (anonymous) @ src/main.ts:1444
- 5.4 ms compactPieces @ src/physics/Physics.ts:29
- 4.3 ms vert @ src/physics/Physics.ts:36
- 2.2 ms update @ src/physics/Physics.ts:92
- 1.1 ms frame @ src/ui/LoadingSkyline.ts:81
- 1.1 ms compact @ src/physics/Physics.ts:103
- 1.1 ms update @ src/world/World.ts:177

All long tasks (> 50 ms), CPU samples by src/ owner:
- 3251.5 ms r.renderObject @ src/render/vertexBuffers.ts:68
- 79.3 ms update @ src/physics/Physics.ts:92
- 74.9 ms unpackGeometry @ src/vehicles/geoTransfer.ts:31
- 59.7 ms (anonymous) @ src/physics/Physics.ts:184
- 52.1 ms wideOf @ src/sim/traffic.ts:476
- 23.9 ms vert @ src/physics/Physics.ts:36
- 21.7 ms create @ src/physics/Physics.ts:55
- 17.4 ms frame @ src/ui/LoadingSkyline.ts:81
- 17.4 ms compact @ src/physics/Physics.ts:103
- 16.3 ms compactPieces @ src/physics/Physics.ts:29
- 14.1 ms loadSurfaceTextures @ src/interiors/runtime/surfaceTextures.ts:52
- 13 ms createRenderer @ src/engine/renderer.ts:6

by leaf:
- 2427.2 ms WebGL2RenderingContext.getProgramParameter @ probe.js
- 116.2 ms removeChain @ node_modules/three/build/three.webgpu.js:13405
- 110.8 ms updateTexture @ node_modules/three/build/three.webgpu.js:33727
- 58.6 ms wasm-function[297] @ 00bc1dde
- 55.4 ms get @ node_modules/three/build/three.webgpu.js:34710
- 55.4 ms build @ node_modules/three/build/three.tsl.js:1851
- 52.1 ms wideOf @ src/sim/traffic.ts:476
- 50 ms wasm-function[96] @ 00bc1dde

Long animation frames, script time:
- 4013 ms update @ node_modules/three/build/three.webgpu.js:5083 [user-callback]
- 251.6 ms (anon) @ src/world/StreetFurniture.ts:78 [resolve-promise]
- 117.6 ms (anon) @ src/main.ts:174 [resolve-promise]
- 108.7 ms (anon) @ src/audio/index.ts:183 [resolve-promise]
- 87.5 ms (anon) @ src/world/Storefronts.ts:37 [resolve-promise]
- 75.2 ms (anon) http://localhost:42783/assets/main-BCJqjGiq.js:0

## intro

Loop sections (mean ms/frame): render submit 391.5 · traffic 3.5 · sim 2.8 · audio 2.5 · player+physics+gameplay 2.1 · missions+companions+parked 1.4 · combat bodies+fx+crowd 0.9 · input+ui 0.7 · atmosphere+env 0.4 · interiors 0.3

Draw calls p50 491 (max 788), triangles p50 3.15 M

Worst hitches (t s into phase, rAF interval ms, loop CPU ms, top loop sections):
- t=143.1 s · 42465.1 ms · cpu 36679.2 · render submit 36669.7, sim 2.9, audio 2.5
- t=100.6 s · 21415.8 ms · cpu 17558 · render submit 17547.4, audio 3.3, sim 3.2
- t=73.2 s · 17182.6 ms · cpu 12125.5 · render submit 12113.2, sim 5.2, audio 2.4
- t=170.0 s · 13549.5 ms · cpu 11481.4 · render submit 11470.4, sim 4.7, audio 2.3
- t=150.7 s · 7583 ms · cpu 6343 · render submit 6329.7, sim 3.5, player+physics+gameplay 3.2
- t=189.8 s · 2433.2 ms · cpu 1623.6 · render submit 1614.9, sim 3, audio 2.3
- t=78.5 s · 2616.6 ms · cpu 1198.3 · render submit 1186.2, sim 3.7, audio 2.6
- t=44.8 s · 4516.5 ms · cpu 1141.6 · render submit 1106, sim 10.1, combat bodies+fx+crowd 8.8

Blocking shader program links (getProgramParameter > 2 ms), by object [material]:
- 7167.5 ms ×2 vehicle-warmup/vehicle:bancroft/LOD/Group/Group/Mesh [veh-shut-met-worn-shaped-cab-see-trimmedium]
- 7073.3 ms ×2 warmup/vehicle-warmup/vehicle:bancroft/LOD/Group/Mesh [veh-vinyl-met-worn-shaped-cab-see-trimmedium]
- 6815.3 ms ×2 vehicle-warmup/vehicle:butterfly/LOD/Group/Group/veh-morph [veh-shut-flat-worn-shaped-cab-see-trimmedium]
- 5748.6 ms ×1 vehicle-warmup/vehicle:bancroft_patrol/LOD/Group/Group/Mesh [veh-anon-map-tr-po]
- 5603.8 ms ×2 vehicle:butterfly/Object3D/Object3D/LOD/Group/Mesh [veh-wheeltrim-flat-worn-shaped-cab-see-trimmedium]
- 5603.5 ms ×2 warmup/vehicle-warmup/vehicle:butterfly/LOD/Group/veh-morph [veh-vinyl-met-worn-shaped-cab-see-trimmedium]
- 5559.4 ms ×2 warmup/vehicle-warmup/vehicle:bancroft/LOD/Group/Mesh [veh-paint-flat-worn-shaped-cab-see-trimmedium]
- 5510.4 ms ×1 warmup/vehicle-warmup/vehicle:butterfly/LOD/Group/veh-morph [veh-paint-flat-worn-shaped-cab-see-trimmedium]
- 4808.4 ms ×1 warmup/vehicle-warmup/vehicle:ct40/LOD/Group/Mesh [veh-glass-flat-worn-shaped-trimmedium]
- 4668.3 ms ×2 warmup/vehicle-warmup/vehicle:ct40/LOD/Group/Mesh [veh-paint-flat-worn-shaped-trimmedium]

Worst main-thread task: 36680.2 ms at t=100.7 s. By src/ owner:
- 36137.7 ms r.renderObject @ src/render/vertexBuffers.ts:68
- 1.1 ms update @ src/physics/Physics.ts:92
- 1.1 ms step @ src/sim/index.ts:244
- 1.1 ms stepRats @ src/sim/wildlife.ts:317
- 1.1 ms walk @ src/sim/peds.ts:928
- 1.1 ms streamRank @ src/interiors/runtime/locate.ts:39
- 1.1 ms ray @ src/physics/Physics.ts:194
- 1.1 ms nearestPark @ src/audio/world/ambience.ts:178

All long tasks (> 50 ms), CPU samples by src/ owner:
- 91679 ms r.renderObject @ src/render/vertexBuffers.ts:68
- 211.8 ms extractRegions @ src/vehicles/gen/builder.ts:372
- 200.9 ms make @ src/vehicles/gen/builder.ts:386
- 197.7 ms taubin @ src/characters/build/garments.ts:49
- 196.6 ms splitAtPlanes @ src/vehicles/gen/builder.ts:467
- 181.4 ms fitMhSteps @ src/characters/build/garmentFit.ts:246
- 161.8 ms (no src/ frame) texSubImage2D @ (native)
- 143.4 ms splitForInstancing @ src/vehicles/traffic.ts:21
- 132.5 ms computeFields @ src/characters/build/fields.ts:29
- 126 ms build @ src/vehicles/gen/builder.ts:183
- 121.6 ms evaluate @ src/characters/body/BodyModel.ts:103
- 107.5 ms weldNormals @ src/vehicles/gen/builder.ts:233

by leaf:
- 83639.4 ms getProgramParameter @ (native)
- 1319.5 ms build @ node_modules/three/build/three.tsl.js:1851
- 371.4 ms getDataFromNode @ node_modules/three/build/three.webgpu.js:14596
- 316 ms _getChildren @ node_modules/three/build/three.tsl.js:1356
- 300.8 ms analyze @ node_modules/three/build/three.tsl.js:1729
- 287.8 ms removeChain @ node_modules/three/build/three.webgpu.js:13405
- 217.2 ms texSubImage2D @ (native)
- 197.7 ms taubin @ src/characters/build/garments.ts:49

Long animation frames, script time:
- 98063 ms update @ node_modules/three/build/three.webgpu.js:5083 [user-callback]
- 1525.8 ms (anon) :-1
- 1267.7 ms _onMessage @ node_modules/three/examples/jsm/utils/WorkerPool.js:81 [event-listener]
- 794.6 ms onImageLoad @ node_modules/three/build/three.core.js:46178 [event-listener]
- 598.9 ms done @ node_modules/three/build/three.webgpu.js:22331 [user-callback]
- 473.9 ms (anon) @ src/cinematics/content.ts:11 [resolve-promise]

## dialogue

Loop sections (mean ms/frame): render submit 16.1 · sim 3.9 · audio 2.8 · player+physics+gameplay 2.1 · combat bodies+fx+crowd 1.1 · missions+companions+parked 0.9 · input+ui 0.8 · traffic 0.3 · atmosphere+env 0.2 · interiors 0.2

Draw calls p50 569 (max 712), triangles p50 3.76 M

Worst hitches (t s into phase, rAF interval ms, loop CPU ms, top loop sections):
- t=22.9 s · 950 ms · cpu 78.3 · render submit 65.5, sim 3.1, audio 3.1

Node-material setup() calls in play (node graphs rebuilt after the first frame): 4
- ×2 Shadow Map [ ID: 86 ]/crowd/character:ped#/SkinnedMesh [ShadowMaterial]
- ×2 Scene/crowd/character:ped#/SkinnedMesh [MeshSSSNodeMaterial]

Blocking shader program links (getProgramParameter > 2 ms), by object [material]:
- 14.1 ms ×1 Scene/crowd/character:ped:1085553426/SkinnedMesh [MeshSSSNodeMaterial]
- 11.6 ms ×1 Scene/crowd/character:ped:2216523333/SkinnedMesh [MeshSSSNodeMaterial]
- 7.1 ms ×1 Shadow Map [ ID: 86 ]/crowd/character:ped:1085553426/SkinnedMesh [MeshSSSNodeMaterial]
- 3.4 ms ×1 Shadow Map [ ID: 86 ]/crowd/character:ped:2216523333/SkinnedMesh [MeshSSSNodeMaterial]

Worst main-thread task: 79.7 ms at t=22.0 s. By src/ owner:
- 63 ms r.renderObject @ src/render/vertexBuffers.ts:68
- 1.1 ms advance @ src/world/Clock.ts:42
- 1.1 ms ensurePed @ src/gameplay/index.ts:1122
- 1.1 ms walk @ src/sim/peds.ts:928
- 1.1 ms stepPeds @ src/sim/peds.ts:800
- 1.1 ms ix @ src/sim/network.ts:143
- 1.1 ms resolved @ src/vehicles/traffic.ts:241
- 1.1 ms update @ src/characters/anim/Animator.ts:189

All long tasks (> 50 ms), CPU samples by src/ owner:
- 152 ms r.renderObject @ src/render/vertexBuffers.ts:68
- 3.3 ms setAgents @ src/characters/crowd/CrowdRenderer.ts:574
- 2.2 ms ensurePed @ src/gameplay/index.ts:1122
- 2.2 ms ix @ src/sim/network.ts:143
- 2.2 ms filter @ src/audio/synth/live.ts:37
- 2.2 ms direct @ src/characters/render/skinLighting.ts:54
- 1.1 ms (no src/ frame) update @ node_modules/three/build/three.webgpu.js:5083
- 1.1 ms update @ src/physics/Physics.ts:92
- 1.1 ms fixedUpdate @ src/player/PlayerController.ts:75
- 1.1 ms lookAhead @ src/sim/traffic.ts:587
- 1.1 ms step @ src/sim/index.ts:244
- 1.1 ms update @ src/world/SignalHeads.ts:96

by leaf:
- 33.7 ms removeChain @ node_modules/three/build/three.webgpu.js:13405
- 31.5 ms getProgramParameter @ (native)
- 21.7 ms texSubImage2D @ (native)
- 5.4 ms bufferSubData @ (native)
- 3.3 ms setAgents @ src/characters/crowd/CrowdRenderer.ts:574
- 3.3 ms getDataFromNode @ node_modules/three/build/three.webgpu.js:14596
- 3.3 ms build @ node_modules/three/build/three.tsl.js:1851
- 3.3 ms _renderObjectDirect @ node_modules/three/build/three.webgpu.js:26288

Long animation frames, script time:
- 221.5 ms update @ node_modules/three/build/three.webgpu.js:5083 [user-callback]
- 21.8 ms (anon) @ src/characters/crowd/CrowdRenderer.ts:286 [event-listener]

